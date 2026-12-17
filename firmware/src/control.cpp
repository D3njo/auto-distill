#include "control.hpp"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>

const char* STATE_READY = "BEREIT";
const char* STATE_HEAT = "HEIZEN";
const char* STATE_RUN = "LAUF";
const char* STATE_OFF = "AUS";
const char* STATE_FAULT = "STOERUNG";
const char* STATE_TEST = "TEST";

namespace {
constexpr float kTestDuties[] = {0.30f, 0.60f, 1.00f, 0.0f};

bool same(const char* a, const char* b) {
    return std::strcmp(a, b) == 0;
}

bool is_active(const char* state) {
    return same(state, STATE_HEAT) || same(state, STATE_RUN) || same(state, STATE_TEST);
}

bool is_latched(const char* state) {
    return same(state, STATE_OFF) || same(state, STATE_FAULT);
}
}  // namespace

uint32_t tdiff(uint32_t now, uint32_t then) {
    return (now - then) & (TICK_PERIOD - 1);
}

float median_of(const std::vector<float>& values) {
    if (values.empty()) {
        return 0;
    }
    std::vector<float> ordered = values;
    std::sort(ordered.begin(), ordered.end());
    const size_t n = ordered.size();
    const size_t mid = n / 2;
    if (n % 2) {
        return ordered[mid];
    }
    return 0.5f * (ordered[mid - 1] + ordered[mid]);
}

float rho_water(float temp_c) {
    const float t = temp_c;
    const float num = 999.83952f + 16.945176f * t - 7.9870401e-3f * t * t - 46.170461e-6f * t * t * t +
                      105.56302e-9f * t * t * t * t - 280.54253e-12f * t * t * t * t * t;
    const float den = 1.0f + 16.879850e-3f * t;
    return (num / den) / 1000.0f;
}

int quantize_steps(float duty) {
    if (duty <= 0) {
        return 0;
    }
    if (duty >= 1) {
        return SLOTS;
    }
    int steps = static_cast<int>(std::lround(duty * SLOTS));
    if (steps < 0) {
        return 0;
    }
    if (steps > SLOTS) {
        return SLOTS;
    }
    return steps;
}

int watts_from_duty(float duty) {
    return quantize_steps(duty) * (HEATER_W / SLOTS);
}

bool burst_on(uint32_t elapsed_ms, float duty) {
    const int steps = quantize_steps(duty);
    if (steps <= 0) {
        return false;
    }
    if (steps >= SLOTS) {
        return true;
    }
    return (elapsed_ms % WINDOW_MS) < static_cast<uint32_t>(steps * SLOT_MS);
}

// Laufkurve steigt, wenn der Auslauf alkoholärmer wird. Ein 800-W-Stab an 230 V
// liefert bei 140 / 160 / 180 V etwa 300 / 380 / 500 W (P ~ U²). Das
// Nullspannungs-SSR taktet in 40-W-Paketen, deshalb 280 / 400 / 480 W.
// Hoher Gehalt: langsam abnehmen. Nachlauf: mehr Dampf, der Kühler setzt die Grenze.
float target_duty(float abv) {
    if (abv > 55.0f) {
        return 0.35f;
    }
    if (abv >= 25.0f) {
        return 0.50f;
    }
    return 0.60f;
}

std::vector<std::string> structure_problems(const Calibration& cal) {
    std::vector<std::string> msgs;
    if (!cal.has_air || !cal.has_water || !cal.has_water_temp) {
        msgs.emplace_back("Luft/Wasser fehlt");
    } else if (std::fabs(cal.air_raw - cal.water_raw) < MIN_SPAN) {
        msgs.emplace_back("Spanne zu klein");
    }
    if (cal.points.size() < 4) {
        msgs.emplace_back("Zu wenige Stuetzstellen");
    } else {
        float lo = cal.points[0].abv;
        float hi = cal.points[0].abv;
        bool has_fifteen = false;
        for (const Point& point : cal.points) {
            lo = std::min(lo, point.abv);
            hi = std::max(hi, point.abv);
            if (point.abv >= 12.0f && point.abv <= 18.0f) {
                has_fifteen = true;
            }
        }
        if (lo > 5.0f) {
            msgs.emplace_back("Stuetzstelle 0% fehlt");
        }
        if (!has_fifteen) {
            msgs.emplace_back("Stuetzstelle 15% fehlt");
        }
        if (hi < 60.0f) {
            msgs.emplace_back("Stuetzstelle 60% fehlt");
        }
        std::vector<Point> ordered = cal.points;
        std::sort(ordered.begin(), ordered.end(),
                  [](const Point& a, const Point& b) { return a.density < b.density; });
        for (size_t i = 1; i < ordered.size(); ++i) {
            if (ordered[i].abv > ordered[i - 1].abv) {
                msgs.emplace_back("Kennlinie nicht monoton");
                break;
            }
        }
    }
    return msgs;
}

std::vector<std::string> problems(const Calibration& cal) {
    std::vector<std::string> msgs;
    if (!cal.calibrated) {
        msgs.emplace_back("Kalibrierung fehlt");
    }
    const auto extra = structure_problems(cal);
    msgs.insert(msgs.end(), extra.begin(), extra.end());
    return msgs;
}

std::string first_problem(const Calibration& cal) {
    const auto msgs = problems(cal);
    if (msgs.empty()) {
        return "";
    }
    return msgs[0];
}

bool heat_allowed(const Calibration& cal) {
    return cal.calibrated && structure_problems(cal).empty();
}

bool density_at_temp(const Calibration& cal, float raw, float* rho) {
    if (!cal.has_air || !cal.has_water || !cal.has_water_temp) {
        return false;
    }
    const float span = cal.air_raw - cal.water_raw;
    if (std::fabs(span) < MIN_SPAN) {
        return false;
    }
    const float rho_w = rho_water(cal.water_temp_c);
    const float frac = (cal.air_raw - raw) / span;
    *rho = AIR_DENSITY + (rho_w - AIR_DENSITY) * frac;
    return true;
}

float correct_to_ref(float rho_t, float temp_c, float ref_c, float abv_guess) {
    if (abv_guess < 0) {
        abv_guess = 0;
    }
    if (abv_guess > 100) {
        abv_guess = 100;
    }
    const float x = abv_guess / 100.0f;
    const float drho_dt = (-2.1e-4f) * (1.0f - x) + (-8.5e-4f) * x;
    return rho_t + drho_dt * (ref_c - temp_c);
}

bool abv_from_density(float rho, const std::vector<Point>& points, float* abv) {
    if (points.empty()) {
        return false;
    }
    std::vector<Point> pts = points;
    std::sort(pts.begin(), pts.end(), [](const Point& a, const Point& b) { return a.density < b.density; });
    if (rho < pts.front().density - DENSITY_MARGIN || rho > pts.back().density + DENSITY_MARGIN) {
        return false;
    }
    if (rho <= pts.front().density) {
        *abv = pts.front().abv;
        return true;
    }
    if (rho >= pts.back().density) {
        *abv = pts.back().abv;
        return true;
    }
    for (size_t i = 1; i < pts.size(); ++i) {
        const float d0 = pts[i - 1].density;
        const float a0 = pts[i - 1].abv;
        const float d1 = pts[i].density;
        const float a1 = pts[i].abv;
        if (d0 <= rho && rho <= d1) {
            const float span = d1 - d0;
            if (span == 0) {
                *abv = a0;
            } else {
                *abv = a0 + (a1 - a0) * ((rho - d0) / span);
            }
            return true;
        }
    }
    return false;
}

bool measure(const Calibration& cal, bool has_raw, float raw, bool has_temp, float temp_c, float* rho,
             bool* has_rho, float* abv, bool* has_abv) {
    *has_rho = false;
    *has_abv = false;
    *rho = 0;
    *abv = 0;
    if (!has_raw || !has_temp) {
        return false;
    }
    float rho_t = 0;
    if (!density_at_temp(cal, raw, &rho_t)) {
        return false;
    }
    *rho = rho_t;
    *has_rho = true;
    if (cal.points.empty()) {
        return true;
    }
    float guess = 0;
    if (!abv_from_density(rho_t, cal.points, &guess)) {
        guess = 0;
    }
    float rho_ref = rho_t;
    float vol = guess;
    for (int i = 0; i < 3; ++i) {
        rho_ref = correct_to_ref(rho_t, temp_c, cal.ref_temp_c, vol);
        float next = 0;
        if (!abv_from_density(rho_ref, cal.points, &next)) {
            *rho = rho_ref;
            *has_abv = false;
            return true;
        }
        vol = next;
    }
    *rho = rho_ref;
    *abv = vol;
    *has_abv = true;
    return true;
}

float raw_for_density(const Calibration& cal, float rho) {
    const float rho_w = rho_water(cal.water_temp_c);
    const float frac = (rho - AIR_DENSITY) / (rho_w - AIR_DENSITY);
    return cal.air_raw - frac * (cal.air_raw - cal.water_raw);
}

bool is_liquid(const Calibration& cal, bool has_raw, float raw) {
    if (!has_raw || !cal.has_air || !cal.has_water) {
        return false;
    }
    const float span = cal.water_raw - cal.air_raw;
    if (std::fabs(span) < MIN_SPAN) {
        return false;
    }
    const float frac = (raw - cal.air_raw) / span;
    return frac >= LIQUID_POS;
}

std::string format_clock(int runtime_s) {
    if (runtime_s < 0) {
        runtime_s = 0;
    }
    const int hours = runtime_s / 3600;
    const int minutes = (runtime_s % 3600) / 60;
    const int seconds = runtime_s % 60;
    char buf[16];
    if (hours) {
        std::snprintf(buf, sizeof(buf), "%d:%02d:%02d", hours, minutes, seconds);
    } else {
        std::snprintf(buf, sizeof(buf), "%02d:%02d", minutes, seconds);
    }
    return buf;
}

void format_display(const Output& out, bool has_temp, float temp_c, bool has_raw, float raw, std::string rows[6]) {
    auto clip = [](std::string text) {
        if (text.size() > 16) {
            text.resize(16);
        }
        return text;
    };
    char buf[32];
    rows[0] = clip(std::string(out.state) + " " + format_clock(out.runtime_s));
    if (!out.has_abv) {
        rows[1] = "ABV   -- %";
    } else {
        std::snprintf(buf, sizeof(buf), "ABV %5.1f %%", out.abv);
        rows[1] = clip(buf);
    }
    std::snprintf(buf, sizeof(buf), "P   %4d W", out.watts);
    rows[2] = clip(buf);
    if (!has_temp) {
        rows[3] = "T     -- C";
    } else {
        std::snprintf(buf, sizeof(buf), "T  %5.1f C", temp_c);
        rows[3] = clip(buf);
    }
    rows[4] = clip(out.message);
    if (!has_raw) {
        rows[5] = "raw ----";
    } else {
        std::snprintf(buf, sizeof(buf), "raw %d", static_cast<int>(raw));
        rows[5] = clip(buf);
    }
}

Controller::Controller(Calibration* cal) : cal_(cal), state_(STATE_READY), last_state_(STATE_READY) {}

void Controller::request_start() { req_start_ = true; }
void Controller::request_stop() { req_stop_ = true; }
void Controller::request_quit() { req_quit_ = true; }
void Controller::request_test() { req_test_ = true; }

Output Controller::update(uint32_t now, bool start_down, bool stop_down, bool has_temp, float temp_c, bool has_raw,
                          float raw, bool wd_armed) {
    debounce(now, start_down, stop_down);
    buttons(now, wd_armed);
    remote(now, wd_armed);
    watchdog_interlock(wd_armed);
    if ((same(state_, STATE_HEAT) || same(state_, STATE_RUN)) && !heat_allowed(*cal_)) {
        latch(STATE_FAULT, "Kalibrierung");
    }
    if (is_active(state_)) {
        sensor_timers(now, has_temp, temp_c, has_raw);
        temperature_limit(has_temp, temp_c);
        deadlines(now);
    }
    if (same(state_, STATE_HEAT) || same(state_, STATE_RUN) || same(state_, STATE_READY) || same(state_, STATE_TEST)) {
        sample(now, has_temp, temp_c, has_raw, raw);
    }
    if (same(state_, STATE_HEAT)) {
        heat_progress(now, has_temp, temp_c, has_raw, raw);
    }
    if (same(state_, STATE_RUN)) {
        run_progress(now, has_temp, temp_c, has_raw, raw);
    }
    return make_output(now, has_temp, temp_c, has_raw, raw, wd_armed);
}

void Controller::debounce(uint32_t now, bool start_down, bool stop_down) {
    const bool levels[2] = {start_down, stop_down};
    press_[0] = press_[1] = release_[0] = release_[1] = false;
    for (int name = 0; name < 2; ++name) {
        const bool level = levels[name];
        if (level != raw_level_[name] || !change_set_[name]) {
            if (level != raw_level_[name]) {
                raw_level_[name] = level;
                change_ms_[name] = now;
                change_set_[name] = true;
            } else if (!change_set_[name]) {
                change_ms_[name] = now;
                change_set_[name] = true;
            }
        }
        if (change_set_[name] && tdiff(now, change_ms_[name]) >= DEBOUNCE_MS) {
            if (level != stable_[name]) {
                stable_[name] = level;
                if (level) {
                    press_[name] = true;
                } else {
                    release_[name] = true;
                }
            }
        }
    }
}

void Controller::buttons(uint32_t now, bool wd_armed) {
    uint32_t held = 0;
    if (stable_[0]) {
        if (!start_press_set_) {
            start_press_ms_ = now;
            start_press_set_ = true;
        }
        held = tdiff(now, start_press_ms_);
    }
    if (release_[0]) {
        if (start_press_set_) {
            held_at_release_ = tdiff(now, start_press_ms_);
        }
        start_press_set_ = false;
    }
    if (stable_[0] && stable_[1]) {
        if (!both_set_) {
            both_from_ = now;
            both_set_ = true;
        } else if (same(state_, STATE_TEST) && tdiff(now, both_from_) >= BOTH_HOLD_MS) {
            pet_ = false;
            message_ = "WD aus";
        }
    } else {
        both_set_ = false;
    }
    if (press_[1]) {
        const bool both = stable_[0] && stable_[1];
        if (is_latched(state_) && !both) {
            to_ready();
        } else if (is_active(state_) && !(same(state_, STATE_TEST) && both)) {
            latch(STATE_FAULT, "Stop");
        }
    }
    if (same(state_, STATE_READY) && stable_[0] && !stable_[1] && held >= static_cast<uint32_t>(TEST_HOLD_MS) &&
        !ignore_start_release_) {
        if (wd_armed) {
            enter_test(now);
            ignore_start_release_ = true;
        } else {
            message_ = "Watchdog aus";
        }
    }
    if (release_[0]) {
        const uint32_t released_for = held_at_release_;
        const bool ignore = ignore_start_release_;
        ignore_start_release_ = false;
        if (!ignore && same(state_, STATE_READY) && released_for >= static_cast<uint32_t>(START_HOLD_MS) && !stable_[1]) {
            if (!wd_armed) {
                message_ = "Watchdog aus";
            } else if (!heat_allowed(*cal_)) {
                message_ = first_problem(*cal_);
            } else {
                enter_heat(now);
            }
        } else if (!ignore && same(state_, STATE_TEST) && released_for < static_cast<uint32_t>(BOTH_HOLD_MS)) {
            cycle_test();
        }
    }
}

void Controller::remote(uint32_t now, bool wd_armed) {
    const bool want_stop = req_stop_;
    const bool want_quit = req_quit_;
    const bool want_start = req_start_;
    const bool want_test = req_test_;
    req_stop_ = req_quit_ = req_start_ = req_test_ = false;
    if (want_stop) {
        if (is_active(state_)) {
            latch(STATE_FAULT, "Stop");
        }
    }
    if (want_quit && !want_stop) {
        if (is_latched(state_)) {
            to_ready();
        }
    }
    if (want_test) {
        if (same(state_, STATE_READY)) {
            if (wd_armed) {
                enter_test(now);
            } else {
                message_ = "Watchdog aus";
            }
        } else if (same(state_, STATE_TEST)) {
            cycle_test();
        }
    }
    if (want_start && same(state_, STATE_READY)) {
        if (!wd_armed) {
            message_ = "Watchdog aus";
        } else if (!heat_allowed(*cal_)) {
            message_ = first_problem(*cal_);
        } else {
            enter_heat(now);
        }
    }
}

void Controller::enter_heat(uint32_t now) {
    state_ = STATE_HEAT;
    reason_.clear();
    message_.clear();
    mode_set_ = true;
    mode_ms_ = now;
    applied_ = 1.0f;
    slew_set_ = true;
    slew_ms_ = now;
    temps_.clear();
    abv_window_.clear();
    temp_bad_set_ = false;
    raw_bad_set_ = false;
    last_liquid_set_ = false;
    curve_bad_set_ = false;
    last_sample_set_ = false;
}

void Controller::enter_test(uint32_t now) {
    state_ = STATE_TEST;
    reason_.clear();
    message_ = "Stufe 30";
    mode_set_ = true;
    mode_ms_ = now;
    test_i_ = 0;
    applied_ = kTestDuties[0];
    slew_set_ = true;
    slew_ms_ = now;
    temp_bad_set_ = false;
    raw_bad_set_ = false;
    last_sample_set_ = false;
}

void Controller::cycle_test() {
    test_i_ = (test_i_ + 1) % 4;
    applied_ = kTestDuties[test_i_];
    char buf[16];
    std::snprintf(buf, sizeof(buf), "Stufe %d", static_cast<int>(std::lround(applied_ * 100)));
    message_ = buf;
}

void Controller::to_ready() {
    state_ = STATE_READY;
    reason_.clear();
    message_.clear();
    applied_ = 0;
    mode_set_ = false;
    abv_window_.clear();
    pet_ = true;
}

void Controller::latch(const char* state, const char* reason) {
    if (same(state_, state) && reason_ == reason) {
        return;
    }
    state_ = state;
    reason_ = reason;
    message_.clear();
    applied_ = 0;
    abv_window_.clear();
}

void Controller::watchdog_interlock(bool wd_armed) {
    if (wd_armed) {
        return;
    }
    if (is_active(state_)) {
        latch(STATE_FAULT, "Watchdog");
        applied_ = 0;
    } else if (same(state_, STATE_READY)) {
        message_ = "Watchdog aus";
    }
}

void Controller::sensor_timers(uint32_t now, bool has_temp, float, bool has_raw) {
    if (!is_active(state_)) {
        return;
    }
    if (!has_temp) {
        if (!temp_bad_set_) {
            temp_bad_ = now;
            temp_bad_set_ = true;
        } else if (tdiff(now, temp_bad_) >= SENSOR_FAULT_MS) {
            latch(STATE_FAULT, "DS18B20");
        }
    } else {
        temp_bad_set_ = false;
    }
    if (!has_raw) {
        if (!raw_bad_set_) {
            raw_bad_ = now;
            raw_bad_set_ = true;
        } else if (tdiff(now, raw_bad_) >= SENSOR_FAULT_MS) {
            latch(STATE_FAULT, "HX711");
        }
    } else {
        raw_bad_set_ = false;
    }
}

void Controller::temperature_limit(bool has_temp, float temp_c) {
    if (has_temp && temp_c >= TEMP_FAULT_C && is_active(state_)) {
        latch(STATE_FAULT, "Kuehlung");
    }
}

void Controller::deadlines(uint32_t now) {
    if (!mode_set_ || !is_active(state_)) {
        return;
    }
    const uint32_t elapsed = tdiff(now, mode_ms_);
    if (same(state_, STATE_TEST) && elapsed >= static_cast<uint32_t>(MAX_TEST_MS)) {
        latch(STATE_FAULT, "Testzeit");
        return;
    }
    if ((same(state_, STATE_HEAT) || same(state_, STATE_RUN)) && elapsed >= static_cast<uint32_t>(MAX_RUN_MS)) {
        latch(STATE_FAULT, "Zeit");
        return;
    }
    if (same(state_, STATE_HEAT) && elapsed >= static_cast<uint32_t>(NO_FLOW_MS)) {
        latch(STATE_FAULT, "Kein Destillat");
    }
}

void Controller::sample(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw) {
    if (last_sample_set_ && tdiff(now, last_sample_) < SAMPLE_MS) {
        return;
    }
    last_sample_ = now;
    last_sample_set_ = true;
    if (has_temp) {
        temps_.emplace_back(now, temp_c);
        while (temps_.size() > 2 && tdiff(now, temps_.front().first) > static_cast<uint32_t>(STABLE_MS)) {
            temps_.erase(temps_.begin());
        }
    }
    if (same(state_, STATE_RUN)) {
        float rho = 0;
        float abv = 0;
        bool has_rho = false;
        bool has_abv = false;
        measure(*cal_, has_raw, raw, has_temp, temp_c, &rho, &has_rho, &abv, &has_abv);
        if (!has_abv || !is_liquid(*cal_, has_raw, raw)) {
            abv_window_.clear();
        } else {
            abv_window_.push_back(abv);
            if (static_cast<int>(abv_window_.size()) > ABV_WINDOW) {
                abv_window_.erase(abv_window_.begin());
            }
        }
    }
}

bool Controller::temp_stable(uint32_t now) const {
    if (temps_.size() < 2) {
        return false;
    }
    if (tdiff(now, temps_.front().first) < static_cast<uint32_t>(STABLE_MS)) {
        return false;
    }
    float lo = temps_[0].second;
    float hi = temps_[0].second;
    for (const auto& item : temps_) {
        lo = std::min(lo, item.second);
        hi = std::max(hi, item.second);
    }
    return (hi - lo) <= STABLE_BAND_C;
}

void Controller::heat_progress(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw) {
    if (state_ != STATE_HEAT) {
        return;
    }
    if (!(is_liquid(*cal_, has_raw, raw) && temp_stable(now) && has_temp)) {
        curve_bad_set_ = false;
        return;
    }
    float rho = 0;
    float abv = 0;
    bool has_rho = false;
    bool has_abv = false;
    measure(*cal_, has_raw, raw, has_temp, temp_c, &rho, &has_rho, &abv, &has_abv);
    if (!has_abv) {
        if (!curve_bad_set_) {
            curve_bad_ = now;
            curve_bad_set_ = true;
        } else if (tdiff(now, curve_bad_) >= CURVE_FAULT_MS) {
            latch(STATE_FAULT, "Kennlinie");
        }
        return;
    }
    curve_bad_set_ = false;
    state_ = STATE_RUN;
    applied_ = 1.0f;
    slew_set_ = true;
    slew_ms_ = now;
    abv_window_.clear();
    last_liquid_set_ = true;
    last_liquid_ = now;
}

void Controller::run_progress(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw) {
    if (state_ != STATE_RUN) {
        return;
    }
    if (!is_liquid(*cal_, has_raw, raw)) {
        curve_bad_set_ = false;
        if (last_liquid_set_ && tdiff(now, last_liquid_) >= static_cast<uint32_t>(EMPTY_RUN_MS)) {
            latch(STATE_FAULT, "Becher leer");
        }
        return;
    }
    last_liquid_ = now;
    last_liquid_set_ = true;
    float rho = 0;
    float abv = 0;
    bool has_rho = false;
    bool has_abv = false;
    measure(*cal_, has_raw, raw, has_temp, temp_c, &rho, &has_rho, &abv, &has_abv);
    if (!has_abv) {
        if (!curve_bad_set_) {
            curve_bad_ = now;
            curve_bad_set_ = true;
        } else if (tdiff(now, curve_bad_) >= CURVE_FAULT_MS) {
            latch(STATE_FAULT, "Kennlinie");
        }
        return;
    }
    curve_bad_set_ = false;
    if (static_cast<int>(abv_window_.size()) >= ABV_WINDOW && median_of(abv_window_) <= ABV_OFF) {
        latch(STATE_OFF, "15%");
    }
}

float Controller::target(bool has_temp, float temp_c, bool has_raw, float raw) {
    if (same(state_, STATE_HEAT)) {
        return 1.0f;
    }
    if (same(state_, STATE_TEST)) {
        return applied_;
    }
    if (same(state_, STATE_RUN)) {
        float rho = 0;
        float abv = 0;
        bool has_rho = false;
        bool has_abv = false;
        measure(*cal_, has_raw, raw, has_temp, temp_c, &rho, &has_rho, &abv, &has_abv);
        if (!has_abv) {
            return 0.35f;
        }
        return target_duty(abv);
    }
    return 0;
}

Output Controller::make_output(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw, bool wd_armed) {
    if (same(state_, STATE_RUN)) {
        const float goal = target(has_temp, temp_c, has_raw, raw);
        if (!slew_set_) {
            slew_ms_ = now;
            slew_set_ = true;
        }
        if (std::fabs(goal - applied_) > 1e-4f && tdiff(now, slew_ms_) >= SLEW_INTERVAL_MS) {
            const float delta = goal - applied_;
            if (std::fabs(delta) <= SLEW_STEP) {
                applied_ = goal;
            } else if (delta > 0) {
                applied_ += SLEW_STEP;
            } else {
                applied_ -= SLEW_STEP;
            }
            slew_ms_ = now;
        }
    } else if (same(state_, STATE_HEAT)) {
        applied_ = 1.0f;
    } else if (same(state_, STATE_TEST)) {
        // Stufe bleibt, bis der Taster weiterschaltet.
    } else {
        applied_ = 0;
    }

    bool relay = is_active(state_) && applied_ > 0 && wd_armed;
    if (is_latched(state_)) {
        relay = false;
    }
    const float duty_out = relay ? applied_ : 0;

    float rho = 0;
    float abv = 0;
    bool has_rho = false;
    bool has_abv = false;
    measure(*cal_, has_raw, raw, has_temp, temp_c, &rho, &has_rho, &abv, &has_abv);
    if (same(state_, STATE_READY)) {
        if (!wd_armed) {
            message_ = "Watchdog aus";
        } else if (!problems(*cal_).empty()) {
            message_ = first_problem(*cal_);
        } else if (message_.empty()) {
            message_ = "Start 1s halten";
        }
    }

    Output out;
    out.state = state_;
    out.reason = reason_;
    out.message = is_latched(state_) ? reason_ : message_;
    out.relay = relay;
    out.duty = duty_out;
    out.watts = watts_from_duty(duty_out);
    out.has_abv = has_abv;
    out.abv = abv;
    out.has_density = has_rho;
    out.density = rho;
    out.pet = pet_;
    out.alarm = is_latched(state_) && !is_latched(last_state_);
    out.runtime_s = 0;
    if (mode_set_ && (is_active(state_) || is_latched(state_))) {
        out.runtime_s = static_cast<int>(tdiff(now, mode_ms_) / 1000);
    }
    last_state_ = state_;
    return out;
}
