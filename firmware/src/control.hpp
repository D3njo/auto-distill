#pragma once

#include <cstdint>
#include <string>
#include <utility>
#include <vector>

// Reine Regelung ohne Hardware. Dieselben Grenzen wie die frühere Pico-Fassung.

constexpr int HEATER_W = 800;
constexpr int WINDOW_MS = 2000;
constexpr int SLOT_MS = 100;
constexpr int SLOTS = WINDOW_MS / SLOT_MS;

constexpr int DEBOUNCE_MS = 30;
constexpr int START_HOLD_MS = 1000;
constexpr int TEST_HOLD_MS = 5000;
constexpr int BOTH_HOLD_MS = 3000;
constexpr int SAMPLE_MS = 1000;
constexpr int STABLE_MS = 60000;
constexpr float STABLE_BAND_C = 2.0f;
constexpr float LIQUID_POS = 0.40f;
constexpr int NO_FLOW_MS = 40 * 60 * 1000;
constexpr int MAX_RUN_MS = 4 * 60 * 60 * 1000;
constexpr int MAX_TEST_MS = 30 * 60 * 1000;
constexpr int SENSOR_FAULT_MS = 10000;
constexpr int EMPTY_RUN_MS = 15000;
constexpr int CURVE_FAULT_MS = 3000;
constexpr int ABV_WINDOW = 30;
constexpr float ABV_OFF = 15.0f;
constexpr float TEMP_FAULT_C = 85.0f;
constexpr float SLEW_STEP = 0.10f;
constexpr int SLEW_INTERVAL_MS = 10000;
constexpr float AIR_DENSITY = 0.0012f;
constexpr float MIN_SPAN = 1000.0f;
constexpr float DENSITY_MARGIN = 0.002f;
constexpr uint32_t TICK_PERIOD = 1u << 30;

extern const char* STATE_READY;
extern const char* STATE_HEAT;
extern const char* STATE_RUN;
extern const char* STATE_OFF;
extern const char* STATE_FAULT;
extern const char* STATE_TEST;

struct Point {
    float density;
    float abv;
};

struct Calibration {
    bool calibrated = false;
    bool has_air = false;
    float air_raw = 0;
    bool has_water = false;
    float water_raw = 0;
    bool has_water_temp = false;
    float water_temp_c = 0;
    float ref_temp_c = 20.0f;
    std::vector<Point> points;
};

struct Output {
    const char* state = "BEREIT";
    std::string reason;
    std::string message;
    bool relay = false;
    float duty = 0;
    int watts = 0;
    bool has_abv = false;
    float abv = 0;
    bool has_density = false;
    float density = 0;
    bool pet = true;
    bool alarm = false;
    int runtime_s = 0;
};

uint32_t tdiff(uint32_t now, uint32_t then);
float median_of(const std::vector<float>& values);
float rho_water(float temp_c);
float correct_to_ref(float rho_t, float temp_c, float ref_c, float abv_guess);
int quantize_steps(float duty);
int watts_from_duty(float duty);
bool burst_on(uint32_t elapsed_ms, float duty);
float target_duty(float abv);
bool heat_allowed(const Calibration& cal);
std::vector<std::string> structure_problems(const Calibration& cal);
std::vector<std::string> problems(const Calibration& cal);
std::string first_problem(const Calibration& cal);
bool measure(const Calibration& cal, bool has_raw, float raw, bool has_temp, float temp_c,
             float* rho, bool* has_rho, float* abv, bool* has_abv);
float raw_for_density(const Calibration& cal, float rho);
bool is_liquid(const Calibration& cal, bool has_raw, float raw);
std::string format_clock(int runtime_s);
void format_display(const Output& out, bool has_temp, float temp_c, bool has_raw, float raw,
                    std::string rows[6]);

class Controller {
public:
    explicit Controller(Calibration* cal);

    Output update(uint32_t now, bool start_down, bool stop_down, bool has_temp, float temp_c,
                  bool has_raw, float raw, bool wd_armed);

    void request_start();
    void request_stop();
    void request_quit();
    void request_test();

    const char* state() const { return state_; }

private:
    void debounce(uint32_t now, bool start_down, bool stop_down);
    void buttons(uint32_t now, bool wd_armed);
    void remote(uint32_t now, bool wd_armed);
    void enter_heat(uint32_t now);
    void enter_test(uint32_t now);
    void cycle_test();
    void to_ready();
    void latch(const char* state, const char* reason);
    void watchdog_interlock(bool wd_armed);
    void sensor_timers(uint32_t now, bool has_temp, float temp_c, bool has_raw);
    void temperature_limit(bool has_temp, float temp_c);
    void deadlines(uint32_t now);
    void sample(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw);
    bool temp_stable(uint32_t now) const;
    void heat_progress(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw);
    void run_progress(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw);
    float target(bool has_temp, float temp_c, bool has_raw, float raw);
    Output make_output(uint32_t now, bool has_temp, float temp_c, bool has_raw, float raw, bool wd_armed);

    Calibration* cal_;
    const char* state_ = "BEREIT";
    std::string reason_;
    std::string message_;
    bool pet_ = true;
    bool raw_level_[2] = {false, false};
    bool stable_[2] = {false, false};
    bool change_set_[2] = {false, false};
    uint32_t change_ms_[2] = {0, 0};
    bool press_[2] = {false, false};
    bool release_[2] = {false, false};
    bool ignore_start_release_ = false;
    bool start_press_set_ = false;
    uint32_t start_press_ms_ = 0;
    uint32_t held_at_release_ = 0;
    bool both_set_ = false;
    uint32_t both_from_ = 0;
    bool mode_set_ = false;
    uint32_t mode_ms_ = 0;
    float applied_ = 0;
    bool slew_set_ = false;
    uint32_t slew_ms_ = 0;
    int test_i_ = 0;
    bool last_sample_set_ = false;
    uint32_t last_sample_ = 0;
    std::vector<std::pair<uint32_t, float>> temps_;
    std::vector<float> abv_window_;
    bool temp_bad_set_ = false;
    uint32_t temp_bad_ = 0;
    bool raw_bad_set_ = false;
    uint32_t raw_bad_ = 0;
    bool last_liquid_set_ = false;
    uint32_t last_liquid_ = 0;
    bool curve_bad_set_ = false;
    uint32_t curve_bad_ = 0;
    const char* last_state_ = "BEREIT";
    bool req_start_ = false;
    bool req_stop_ = false;
    bool req_quit_ = false;
    bool req_test_ = false;
};
