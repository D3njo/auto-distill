#include "control.hpp"

#include <cmath>
#include <cstdlib>
#include <iostream>
#include <string>

namespace {
int failed = 0;

void expect(bool cond, const std::string& name) {
    if (!cond) {
        std::cerr << "FAIL " << name << "\n";
        ++failed;
    }
}

void expect_eq(const std::string& got, const char* want, const std::string& name) {
    if (got != want) {
        std::cerr << "FAIL " << name << " got '" << got << "' want '" << want << "'\n";
        ++failed;
    }
}

void expect_near(float got, float want, float tol, const std::string& name) {
    if (std::fabs(got - want) > tol) {
        std::cerr << "FAIL " << name << " got " << got << " want " << want << "\n";
        ++failed;
    }
}

Calibration sample_cal() {
    Calibration cal;
    cal.calibrated = true;
    cal.has_air = true;
    cal.air_raw = 1000000.f;
    cal.has_water = true;
    cal.water_raw = 500000.f;
    cal.has_water_temp = true;
    cal.water_temp_c = 20.f;
    cal.ref_temp_c = 20.f;
    cal.points = {{0.9982f, 0}, {0.9819f, 10}, {0.9750f, 15}, {0.9686f, 20},
                  {0.9538f, 30}, {0.9350f, 50}, {0.8910f, 60}};
    return cal;
}

struct Sim {
    Calibration cal = sample_cal();
    Controller ctrl;
    uint32_t t = 0;
    bool start = false;
    bool stop = false;
    bool has_temp = true;
    float temp = 20;
    bool has_raw = true;
    float raw;
    bool wd = true;
    Output out{};

    Sim() : ctrl(&cal), raw(cal.air_raw) {}
    explicit Sim(Calibration c) : cal(std::move(c)), ctrl(&cal), raw(cal.air_raw) {}

    Output step(uint32_t ms) {
        t += ms;
        out = ctrl.update(t, start, stop, has_temp, temp, has_raw, raw, wd);
        return out;
    }
    Output settle() {
        step(5);
        return step(40);
    }
    Output hold_start(uint32_t ms) {
        start = true;
        settle();
        if (ms) {
            return step(ms);
        }
        return out;
    }
    Output release_start() {
        start = false;
        return settle();
    }
};

void enter_run(Sim& sim, float rho) {
    sim.raw = raw_for_density(sim.cal, rho);
    sim.has_raw = true;
    sim.hold_start(1200);
    sim.release_start();
    expect_eq(sim.out.state, STATE_HEAT, "enter heat");
    for (int i = 0; i < 70; ++i) {
        sim.step(1000);
        if (std::string(sim.out.state) == STATE_RUN) {
            break;
        }
    }
    expect_eq(sim.out.state, STATE_RUN, "enter run");
}
}  // namespace

int main() {
    expect_near(rho_water(20), 0.998207f, 0.0002f, "rho20");
    expect(rho_water(4) > rho_water(20), "rho colder");
    {
        Calibration cal = sample_cal();
        for (const Point& point : cal.points) {
            const float raw = raw_for_density(cal, point.density);
            float rho = 0, abv = 0;
            bool has_rho = false, has_abv = false;
            measure(cal, true, raw, true, 20, &rho, &has_rho, &abv, &has_abv);
            expect_near(rho, point.density, 0.001f, "rho point");
            expect(has_abv, "abv present");
            expect_near(abv, point.abv, 0.2f, "abv point");
        }
    }
    expect(correct_to_ref(0.9700f, 40, 20, 20) > 0.9700f, "hot correction");
    {
        Calibration cal = sample_cal();
        float rho = 0, abv = 0;
        bool has_rho = false, has_abv = false;
        measure(cal, true, raw_for_density(cal, 0.50f), true, 20, &rho, &has_rho, &abv, &has_abv);
        expect(!has_abv, "outside curve");
        expect(!is_liquid(cal, true, cal.air_raw), "air not liquid");
        expect(is_liquid(cal, true, raw_for_density(cal, 0.9982f)), "water is liquid");
    }
    expect(target_duty(55.1f) == 0.35f, "band 55.1");
    expect(target_duty(55.0f) == 0.50f, "band 55");
    expect(target_duty(25.0f) == 0.50f, "band 25");
    expect(target_duty(24.9f) == 0.60f, "band 24.9");
    expect(watts_from_duty(1) == 800, "w100");
    expect(watts_from_duty(0.60f) == 480, "w60");
    expect(watts_from_duty(0.50f) == 400, "w50");
    expect(watts_from_duty(0.35f) == 280, "w35");
    expect(watts_from_duty(0.30f) == 240, "w30");
    expect(burst_on(599, 0.30f) && !burst_on(600, 0.30f), "burst");
    expect(!heat_allowed(Calibration{}), "unarmed");

    {
        Sim sim;
        expect_eq(sim.settle().state, STATE_READY, "boot");
        expect(!sim.out.relay && sim.out.pet, "boot off");
    }
    {
        Sim sim;
        sim.hold_start(400);
        expect_eq(sim.release_start().state, STATE_READY, "short start");
    }
    {
        Calibration cal = sample_cal();
        cal.calibrated = false;
        Sim sim(cal);
        sim.hold_start(1200);
        expect_eq(sim.release_start().state, STATE_READY, "no cal");
        expect(sim.out.message.find("Kalibrierung") != std::string::npos, "cal message");
    }
    {
        Sim sim;
        sim.wd = false;
        sim.hold_start(1200);
        expect_eq(sim.release_start().message, "Watchdog aus", "jumper blocks");
        expect_eq(sim.hold_start(5000).state, STATE_READY, "jumper blocks test");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        auto out = sim.release_start();
        expect_eq(out.state, STATE_HEAT, "heat");
        expect(out.relay && out.watts == 800, "800W");
    }
    {
        Calibration cal = sample_cal();
        cal.calibrated = false;
        Sim sim(cal);
        auto out = sim.hold_start(5000);
        expect_eq(out.state, STATE_TEST, "test");
        expect(out.watts == 240 && out.relay, "test 30");
        sim.release_start();
        sim.hold_start(200);
        expect(sim.release_start().watts == 480, "test 60");
        sim.hold_start(200);
        expect(sim.release_start().watts == 800, "test 100");
        sim.hold_start(200);
        out = sim.release_start();
        expect(out.watts == 0 && !out.relay, "test 0");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.stop = true;
        auto out = sim.settle();
        expect_eq(out.state, STATE_FAULT, "stop");
        expect(out.reason == "Stop" && !out.relay && out.alarm, "stop latch");
        sim.stop = false;
        sim.settle();
        sim.step(500);
        expect_eq(sim.out.state, STATE_FAULT, "still latched");
        sim.stop = true;
        sim.settle();
        sim.stop = false;
        expect_eq(sim.settle().state, STATE_READY, "quit");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.stop = true;
        sim.settle();
        sim.stop = false;
        sim.settle();
        sim.hold_start(1500);
        expect_eq(sim.release_start().state, STATE_FAULT, "start ignored");
    }
    {
        Sim sim;
        enter_run(sim, 0.8910f);
        expect(sim.out.watts == 800, "run starts full");
        expect(sim.step(10000).watts == 720, "slew 1");
        expect(sim.step(10000).watts == 640, "slew 2");
        Output out{};
        for (int i = 0; i < 6; ++i) {
            out = sim.step(10000);
        }
        expect(out.watts == 280 && out.relay, "slew floor 280W");
    }
    {
        Sim sim;
        enter_run(sim, 0.9350f);
        const float low = raw_for_density(sim.cal, 0.9819f);
        const float high = raw_for_density(sim.cal, 0.9350f);
        Output out{};
        for (int i = 0; i < 30; ++i) {
            sim.raw = (i == 10) ? low : high;
            out = sim.step(1000);
        }
        expect_eq(out.state, STATE_RUN, "spike stays");
    }
    {
        Sim sim;
        enter_run(sim, 0.9350f);
        sim.raw = raw_for_density(sim.cal, 0.9750f);
        Output out{};
        for (int i = 0; i < 30; ++i) {
            out = sim.step(1000);
        }
        expect_eq(out.state, STATE_OFF, "15%");
        expect(out.reason == "15%" && !out.relay && out.watts == 0 && out.pet, "15% off");
        expect_eq(sim.step(5000).state, STATE_OFF, "stays off");
    }
    {
        Sim sim;
        enter_run(sim, 0.8910f);
        sim.stop = true;
        auto out = sim.settle();
        expect(out.watts == 0 && !out.relay, "stop skips slew");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.raw = sim.cal.air_raw;
        sim.temp = 25;
        auto out = sim.step(NO_FLOW_MS);
        expect_eq(out.state, STATE_FAULT, "no flow");
        expect(out.reason == "Kein Destillat" && !out.relay, "no flow reason");
    }
    {
        Sim sim;
        enter_run(sim, 0.8910f);
        auto out = sim.step(MAX_RUN_MS);
        expect_eq(out.state, STATE_FAULT, "4h");
        expect(out.reason == "Zeit", "zeit");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.temp = 85;
        auto out = sim.step(1000);
        expect_eq(out.state, STATE_FAULT, "cool");
        expect(out.reason == "Kuehlung", "kuehlung");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.has_temp = false;
        sim.step(1000);
        auto out = sim.step(SENSOR_FAULT_MS);
        expect(out.reason == "DS18B20", "ds");
        Sim sim2;
        sim2.hold_start(1200);
        sim2.release_start();
        sim2.has_raw = false;
        sim2.step(1000);
        expect(sim2.step(SENSOR_FAULT_MS).reason == "HX711", "hx");
    }
    {
        Sim sim;
        enter_run(sim, 0.9350f);
        sim.raw = sim.cal.air_raw;
        auto out = sim.step(EMPTY_RUN_MS);
        expect(out.reason == "Becher leer", "empty");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.raw = raw_for_density(sim.cal, 0.50f);
        for (int i = 0; i < 70; ++i) {
            sim.step(1000);
        }
        auto out = sim.step(CURVE_FAULT_MS);
        expect(out.reason == "Kennlinie", "curve");
    }
    {
        Sim sim;
        sim.hold_start(1200);
        sim.release_start();
        sim.wd = false;
        auto out = sim.step(1000);
        expect(out.reason == "Watchdog" && !out.relay && out.pet, "jumper pull");
    }
    {
        Sim sim;
        sim.hold_start(5000);
        expect_eq(sim.out.state, STATE_TEST, "wd gesture state");
        sim.release_start();
        sim.start = true;
        sim.stop = true;
        sim.settle();
        auto out = sim.step(BOTH_HOLD_MS);
        expect(!out.pet && std::string(out.state) == STATE_TEST && out.relay, "wd gesture");
    }
    {
        Sim sim;
        sim.hold_start(5000);
        auto out = sim.step(MAX_TEST_MS);
        expect(out.reason == "Testzeit" && !out.relay, "testzeit");
    }
    {
        Sim sim;
        sim.ctrl.request_start();
        auto out = sim.step(50);
        expect_eq(out.state, STATE_HEAT, "remote start");
        sim.ctrl.request_stop();
        out = sim.step(50);
        expect_eq(out.state, STATE_FAULT, "remote stop");
        sim.ctrl.request_stop();
        out = sim.step(50);
        expect_eq(out.state, STATE_FAULT, "double remote stop stays latched");
        sim.ctrl.request_quit();
        out = sim.step(50);
        expect_eq(out.state, STATE_READY, "remote quit");
    }
    {
        Sim sim;
        sim.ctrl.request_start();
        auto out = sim.step(50);
        expect_eq(out.state, STATE_HEAT, "start before disarm");
        sim.cal.calibrated = false;
        out = sim.step(50);
        expect_eq(out.state, STATE_FAULT, "disarm mid-run faults immediately");
        expect(!out.relay && out.watts == 0 && out.reason == "Kalibrierung", "disarm shuts off relay");
    }
    {
        Sim sim;
        sim.ctrl.request_test();
        expect(sim.step(50).watts == 240, "remote test 30%");
        sim.ctrl.request_test();
        expect(sim.step(50).watts == 480, "remote test 60%");
        sim.ctrl.request_test();
        expect(sim.step(50).watts == 800, "remote test 100%");
        sim.ctrl.request_test();
        expect(sim.step(50).watts == 0, "remote test 0%");
    }
    {
        Output out;
        out.state = STATE_FAULT;
        out.message = "Kuehlung";
        out.reason = "Kuehlung";
        out.runtime_s = 4 * 3600;
        std::string rows[6];
        format_display(out, true, 85, true, 1234567, rows);
        for (const auto& row : rows) {
            expect(row.size() <= 16, "oled width " + row);
        }
    }

    if (failed) {
        std::cerr << failed << " failed\n";
        return 1;
    }
    std::cout << "ok\n";
    return 0;
}
