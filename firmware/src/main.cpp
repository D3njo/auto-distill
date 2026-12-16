#include <Arduino.h>
#include <ArduinoJson.h>
#include <BLE.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <WebSocketsServer.h>
#include <WiFi.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

#include <freertos/FreeRTOS.h>
#include <freertos/portmacro.h>

#include <algorithm>
#include <cmath>
#include <cstring>
#include <vector>

#include "control.hpp"
#include "pins.hpp"
#include "sensors.hpp"

namespace {
constexpr char kService[] = "6f4e0001-8b3a-4c1e-9d20-5a1e0d351001";
constexpr char kTx[] = "6f4e0002-8b3a-4c1e-9d20-5a1e0d351001";
constexpr char kRx[] = "6f4e0003-8b3a-4c1e-9d20-5a1e0d351001";

Calibration g_cal;
Controller g_ctrl(&g_cal);
Preferences g_prefs;
Hx711 g_scale;
Ds18 g_probe;
Adafruit_SSD1306 g_oled(128, 64, &Wire, -1);
WebSocketsServer g_ws(81);
BLECharacteristic g_tx;
bool g_oled_ok = false;
bool g_ble_up = false;

char g_cmd[240];
volatile bool g_cmd_ready = false;
portMUX_TYPE g_cmd_mux = portMUX_INITIALIZER_UNLOCKED;

bool g_has_temp = false;
bool g_has_raw = false;
float g_temp = 0;
float g_raw = 0;
String g_sta_ssid;
String g_sta_pass;

long g_raws[21];
int g_raw_count = 0;
uint32_t g_last_raw_ok = 0;
bool g_saw_raw = false;

uint32_t g_window = 0;
uint32_t g_last_hx = 0;
uint32_t g_last_pet = 0;
uint32_t g_pet_lost = 0;
uint32_t g_last_push = 0;
uint32_t g_last_draw = 0;
uint32_t g_beep_until = 0;
int g_beep_step = -1;
bool g_wdi_level = false;

const uint16_t kBeep[] = {150, 120, 150, 120, 150, 1};

void safe_outputs() {
    digitalWrite(PIN_SSR, LOW);
    digitalWrite(PIN_RELAY, LOW);
    digitalWrite(PIN_BUZZER, LOW);
}

void queue_cmd(const char* text, size_t len) {
    if (text == nullptr || len == 0) {
        return;
    }
    if (len > sizeof(g_cmd) - 1) {
        len = sizeof(g_cmd) - 1;
    }
    portENTER_CRITICAL(&g_cmd_mux);
    if (!g_cmd_ready) {
        memcpy(g_cmd, text, len);
        g_cmd[len] = 0;
        g_cmd_ready = true;
    }
    portEXIT_CRITICAL(&g_cmd_mux);
}

void publish(const char* text) {
    Serial.println(text);
    g_ws.broadcastTXT(text);
    if (g_ble_up && g_tx) {
        // Newline-Framing + sichere BLE-Pakete <= 180 Bytes verhindert Abschneiden großer cal-Pakete.
        const size_t total = strlen(text);
        constexpr size_t kChunk = 180;
        size_t offset = 0;
        while (offset < total) {
            const size_t rem = total - offset;
            if (rem < kChunk) {
                char pkt[kChunk + 2];
                memcpy(pkt, text + offset, rem);
                pkt[rem] = '\n';
                g_tx.notify(reinterpret_cast<const uint8_t*>(pkt), rem + 1);
                offset = total;
            } else {
                g_tx.notify(reinterpret_cast<const uint8_t*>(text + offset), kChunk);
                offset += kChunk;
            }
        }
    }
}

void save_cal() {
    JsonDocument doc;
    doc["calibrated"] = g_cal.calibrated;
    if (g_cal.has_air) {
        doc["air_raw"] = g_cal.air_raw;
    } else {
        doc["air_raw"] = nullptr;
    }
    if (g_cal.has_water) {
        doc["water_raw"] = g_cal.water_raw;
    } else {
        doc["water_raw"] = nullptr;
    }
    if (g_cal.has_water_temp) {
        doc["water_temp_c"] = g_cal.water_temp_c;
    } else {
        doc["water_temp_c"] = nullptr;
    }
    doc["ref_temp_c"] = g_cal.ref_temp_c;
    JsonArray points = doc["points"].to<JsonArray>();
    for (const Point& point : g_cal.points) {
        JsonArray row = points.add<JsonArray>();
        row.add(point.density);
        row.add(point.abv);
    }
    String text;
    serializeJson(doc, text);
    g_prefs.putString("cal", text);
}

void load_cal() {
    const String text = g_prefs.getString("cal", "");
    if (text.isEmpty()) {
        return;
    }
    JsonDocument doc;
    if (deserializeJson(doc, text)) {
        return;
    }
    g_cal.calibrated = doc["calibrated"] | false;
    g_cal.has_air = !doc["air_raw"].isNull();
    g_cal.air_raw = g_cal.has_air ? doc["air_raw"].as<float>() : 0;
    g_cal.has_water = !doc["water_raw"].isNull();
    g_cal.water_raw = g_cal.has_water ? doc["water_raw"].as<float>() : 0;
    g_cal.has_water_temp = !doc["water_temp_c"].isNull();
    g_cal.water_temp_c = g_cal.has_water_temp ? doc["water_temp_c"].as<float>() : 0;
    g_cal.ref_temp_c = doc["ref_temp_c"] | 20.0f;
    g_cal.points.clear();
    for (JsonArray row : doc["points"].as<JsonArray>()) {
        if (row.size() >= 2) {
            g_cal.points.push_back(Point{row[0].as<float>(), row[1].as<float>()});
        }
    }
}

void send_cal() {
    JsonDocument doc;
    doc["t"] = "cal";
    doc["calibrated"] = g_cal.calibrated;
    if (g_cal.has_air) {
        doc["air"] = g_cal.air_raw;
    } else {
        doc["air"] = nullptr;
    }
    if (g_cal.has_water) {
        doc["water"] = g_cal.water_raw;
    } else {
        doc["water"] = nullptr;
    }
    if (g_cal.has_water_temp) {
        doc["water_temp"] = g_cal.water_temp_c;
    } else {
        doc["water_temp"] = nullptr;
    }
    doc["ref"] = g_cal.ref_temp_c;
    JsonArray points = doc["points"].to<JsonArray>();
    for (const Point& point : g_cal.points) {
        JsonArray row = points.add<JsonArray>();
        row.add(point.density);
        row.add(point.abv);
    }
    JsonArray issues = doc["issues"].to<JsonArray>();
    for (const auto& issue : problems(g_cal)) {
        issues.add(issue);
    }
    char buf[700];
    serializeJson(doc, buf, sizeof(buf));
    publish(buf);
}

void add_point(float abv, bool has_density, float density) {
    if (std::string(g_ctrl.state()) != STATE_READY) {
        publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
        return;
    }
    if (abv < 0.0f || abv > 98.0f) {
        publish("{\"t\":\"ack\",\"msg\":\"ABV unplausibel\"}");
        return;
    }
    if (!has_density) {
        float rho_t = 0;
        if (!g_has_raw || !g_has_temp) {
            publish("{\"t\":\"ack\",\"msg\":\"Messung fehlt\"}");
            return;
        }
        if (!g_cal.has_air || !g_cal.has_water || !g_cal.has_water_temp) {
            publish("{\"t\":\"ack\",\"msg\":\"erst air und water\"}");
            return;
        }
        const float span = g_cal.air_raw - g_cal.water_raw;
        if (fabsf(span) < MIN_SPAN) {
            publish("{\"t\":\"ack\",\"msg\":\"Spanne zu klein\"}");
            return;
        }
        const float frac = (g_cal.air_raw - g_raw) / span;
        rho_t = AIR_DENSITY + (rho_water(g_cal.water_temp_c) - AIR_DENSITY) * frac;
        density = correct_to_ref(rho_t, g_temp, g_cal.ref_temp_c, abv);
    }
    std::vector<Point> kept;
    for (const Point& point : g_cal.points) {
        if (fabsf(point.abv - abv) > 0.05f) {
            kept.push_back(point);
        }
    }
    kept.push_back(Point{density, abv});
    std::sort(kept.begin(), kept.end(), [](const Point& a, const Point& b) { return a.density < b.density; });
    g_cal.points.swap(kept);
    save_cal();
    send_cal();
}

void apply_sta() {
    if (g_sta_ssid.length() == 0) {
        WiFi.disconnect(false);
        return;
    }
    WiFi.begin(g_sta_ssid.c_str(), g_sta_pass.c_str());
}

void handle_words(const String& line) {
    if (line == "air") {
        if (std::string(g_ctrl.state()) != STATE_READY) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        if (!g_has_raw) {
            publish("{\"t\":\"ack\",\"msg\":\"kein Rohwert\"}");
            return;
        }
        g_cal.has_air = true;
        g_cal.air_raw = g_raw;
        save_cal();
        send_cal();
        return;
    }
    if (line == "water") {
        if (std::string(g_ctrl.state()) != STATE_READY) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        if (!g_has_raw || !g_has_temp) {
            publish("{\"t\":\"ack\",\"msg\":\"Rohwert oder Temperatur fehlt\"}");
            return;
        }
        g_cal.has_water = true;
        g_cal.water_raw = g_raw;
        g_cal.has_water_temp = true;
        g_cal.water_temp_c = g_temp;
        save_cal();
        send_cal();
        return;
    }
    if (line == "clear") {
        if (std::string(g_ctrl.state()) != STATE_READY) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        g_cal.calibrated = false;
        g_cal.points.clear();
        save_cal();
        send_cal();
        return;
    }
    if (line == "arm") {
        const auto issues = structure_problems(g_cal);
        if (!issues.empty()) {
            String msg = "{\"t\":\"ack\",\"msg\":\"nicht scharf: ";
            msg += issues[0].c_str();
            msg += "\"}";
            publish(msg.c_str());
            return;
        }
        g_cal.calibrated = true;
        save_cal();
        send_cal();
        return;
    }
    if (line == "disarm") {
        g_cal.calibrated = false;
        save_cal();
        send_cal();
        return;
    }
    if (line == "show") {
        send_cal();
        return;
    }
    if (line == "start") {
        if (std::string(g_ctrl.state()) != STATE_READY) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        g_ctrl.request_start();
        return;
    }
    if (line == "stop") {
        g_ctrl.request_stop();
        return;
    }
    if (line == "quit") {
        g_ctrl.request_quit();
        return;
    }
    if (line == "test") {
        const std::string st = g_ctrl.state();
        if (st != STATE_READY && st != STATE_TEST) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        g_ctrl.request_test();
        return;
    }
    if (line.startsWith("point ")) {
        float abv = 0;
        float density = 0;
        if (sscanf(line.c_str(), "point %f %f", &abv, &density) == 2) {
            add_point(abv, true, density);
        } else if (sscanf(line.c_str(), "point %f", &abv) == 1) {
            add_point(abv, false, 0);
        }
        return;
    }
    if (line.startsWith("ref ")) {
        if (std::string(g_ctrl.state()) != STATE_READY) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        g_cal.ref_temp_c = line.substring(4).toFloat();
        save_cal();
        send_cal();
        return;
    }
    if (line.startsWith("wlan ")) {
        const int gap = line.indexOf(' ', 5);
        if (gap < 0) {
            g_sta_ssid = line.substring(5);
            g_sta_pass = "";
        } else {
            g_sta_ssid = line.substring(5, gap);
            g_sta_pass = line.substring(gap + 1);
        }
        g_prefs.putString("ssid", g_sta_ssid);
        g_prefs.putString("pass", g_sta_pass);
        apply_sta();
        publish("{\"t\":\"ack\",\"msg\":\"wlan\"}");
        return;
    }
    publish("{\"t\":\"ack\",\"msg\":\"unbekannt\"}");
}

void handle_command(const char* text) {
    if (text == nullptr || text[0] == 0) {
        return;
    }
    String line(text);
    line.trim();
    if (line.length() == 0) {
        return;
    }
    if (line[0] != '{') {
        handle_words(line);
        return;
    }
    JsonDocument doc;
    if (deserializeJson(doc, line)) {
        publish("{\"t\":\"ack\",\"msg\":\"json\"}");
        return;
    }
    const char* cmd = doc["cmd"] | "";
    if (strcmp(cmd, "start") == 0) {
        handle_words("start");
    } else if (strcmp(cmd, "stop") == 0) {
        handle_words("stop");
    } else if (strcmp(cmd, "quit") == 0) {
        handle_words("quit");
    } else if (strcmp(cmd, "test") == 0) {
        handle_words("test");
    } else if (strcmp(cmd, "air") == 0) {
        handle_words("air");
    } else if (strcmp(cmd, "water") == 0) {
        handle_words("water");
    } else if (strcmp(cmd, "clear") == 0) {
        handle_words("clear");
    } else if (strcmp(cmd, "arm") == 0) {
        handle_words("arm");
    } else if (strcmp(cmd, "disarm") == 0) {
        handle_words("disarm");
    } else if (strcmp(cmd, "show") == 0) {
        handle_words("show");
    } else if (strcmp(cmd, "point") == 0) {
        const float abv = doc["abv"] | 0.0f;
        if (doc["density"].isNull()) {
            add_point(abv, false, 0);
        } else {
            add_point(abv, true, doc["density"].as<float>());
        }
    } else if (strcmp(cmd, "ref") == 0) {
        if (std::string(g_ctrl.state()) != STATE_READY) {
            publish("{\"t\":\"ack\",\"msg\":\"nur in BEREIT\"}");
            return;
        }
        g_cal.ref_temp_c = doc["temp"] | 20.0f;
        save_cal();
        send_cal();
    } else if (strcmp(cmd, "wlan") == 0) {
        g_sta_ssid = doc["ssid"] | "";
        g_sta_pass = doc["pass"] | "";
        g_prefs.putString("ssid", g_sta_ssid);
        g_prefs.putString("pass", g_sta_pass);
        apply_sta();
        publish("{\"t\":\"ack\",\"msg\":\"wlan\"}");
    } else {
        publish("{\"t\":\"ack\",\"msg\":\"unbekannt\"}");
    }
}

void on_ws(uint8_t, WStype_t type, uint8_t* payload, size_t length) {
    if (type == WStype_TEXT && payload != nullptr) {
        queue_cmd(reinterpret_cast<const char*>(payload), length);
    }
}

void start_radio() {
    WiFi.mode(WIFI_AP_STA);
    WiFi.softAP(AP_SSID, AP_PASS);
    g_sta_ssid = g_prefs.getString("ssid", "");
    g_sta_pass = g_prefs.getString("pass", "");
    if (g_sta_ssid.length()) {
        WiFi.begin(g_sta_ssid.c_str(), g_sta_pass.c_str());
    }
    MDNS.begin("destille");
    g_ws.begin();
    g_ws.onEvent(on_ws);

    if (!BLE.begin("Destille")) {
        Serial.println("BLE fehlgeschlagen");
        return;
    }
    BLE.setMTU(517);
    BLEServer server = BLE.createServer();
    server.onConnect([](BLEServer, const BLEConnInfo&) { g_ble_up = true; });
    server.onDisconnect([](BLEServer live, const BLEConnInfo&, uint8_t) {
        g_ble_up = false;
        live.startAdvertising();
    });
    BLEService service = server.createService(kService);
    g_tx = service.createCharacteristic(kTx, BLEProperty::Notify, BLEPermission::ReadOpen);
    BLECharacteristic rx = service.createCharacteristic(kRx, BLEProperty::Write, BLEPermission::WriteOpen);
    rx.onWrite([](BLECharacteristic characteristic, const BLEConnInfo&) {
        const String value = characteristic.getStringValue();
        queue_cmd(value.c_str(), value.length());
    });
    server.start();
    BLEAdvertising advertising = BLE.getAdvertising();
    advertising.addServiceUUID(kService);
    advertising.start();
}

void draw(const Output& out) {
    if (!g_oled_ok) {
        return;
    }
    std::string rows[6];
    format_display(out, g_has_temp, g_temp, g_has_raw, g_raw, rows);
    if ((millis() / 3000) % 2 == 0 && std::string(out.state) == STATE_READY) {
        rows[4] = "AP auslauf-800";
    }
    g_oled.clearDisplay();
    g_oled.setTextSize(1);
    g_oled.setTextColor(SSD1306_WHITE);
    for (int i = 0; i < 6; ++i) {
        g_oled.setCursor(0, i * 10);
        g_oled.print(rows[i].c_str());
    }
    g_oled.display();
}

void beep(const Output& out, uint32_t now) {
    if (out.alarm) {
        g_beep_step = 0;
        g_beep_until = now;
        digitalWrite(PIN_BUZZER, HIGH);
    }
    if (g_beep_step < 0) {
        return;
    }
    if (static_cast<int32_t>(now - g_beep_until) < kBeep[g_beep_step]) {
        return;
    }
    g_beep_until = now;
    ++g_beep_step;
    if (g_beep_step >= 6) {
        g_beep_step = -1;
        digitalWrite(PIN_BUZZER, LOW);
        return;
    }
    digitalWrite(PIN_BUZZER, (g_beep_step % 2) == 0 ? HIGH : LOW);
}

void push_tele(const Output& out) {
    JsonDocument doc;
    doc["t"] = "tele";
    doc["state"] = out.state;
    if (out.has_abv) {
        doc["abv"] = serialized(String(out.abv, 1));
    } else {
        doc["abv"] = nullptr;
    }
    doc["watts"] = out.watts;
    if (g_has_temp) {
        doc["temp"] = serialized(String(g_temp, 1));
    } else {
        doc["temp"] = nullptr;
    }
    if (g_has_raw) {
        doc["raw"] = static_cast<long>(g_raw);
    } else {
        doc["raw"] = nullptr;
    }
    doc["msg"] = out.message;
    doc["runtime"] = out.runtime_s;
    doc["relay"] = out.relay;
    if (out.has_density) {
        doc["density"] = serialized(String(out.density, 4));
    } else {
        doc["density"] = nullptr;
    }
    char buf[320];
    serializeJson(doc, buf, sizeof(buf));
    publish(buf);
}
}  // namespace

void setup() {
    pinMode(PIN_SSR, OUTPUT);
    pinMode(PIN_RELAY, OUTPUT);
    pinMode(PIN_BUZZER, OUTPUT);
    pinMode(PIN_WDI, OUTPUT);
    safe_outputs();
    digitalWrite(PIN_WDI, LOW);
    pinMode(PIN_START, INPUT_PULLUP);
    pinMode(PIN_STOP, INPUT_PULLUP);
    pinMode(PIN_WATCHDOG_EN, INPUT_PULLUP);
    Serial.begin(115200);
    Serial.setTimeout(10);
    g_prefs.begin("destille", false);
    load_cal();
    g_scale.begin(PIN_HX_DT, PIN_HX_SCK);
    g_probe.begin(PIN_ONEWIRE);
    Wire.begin(PIN_OLED_SDA, PIN_OLED_SCL);
    g_oled_ok = g_oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
    start_radio();
    digitalWrite(PIN_WDI, HIGH);
    g_wdi_level = true;
    g_window = millis();
    g_last_hx = millis();
    g_last_pet = millis();
    Serial.println("Destille bereit");
}

void loop() {
    const uint32_t now = millis();
    g_ws.loop();

    if (now - g_last_hx >= 200) {
        g_last_hx = now;
        long sample = 0;
        if (g_scale.read(&sample)) {
            if (g_raw_count < 21) {
                g_raws[g_raw_count++] = sample;
            } else {
                memmove(g_raws, g_raws + 1, 20 * sizeof(long));
                g_raws[20] = sample;
            }
            g_last_raw_ok = now;
            g_saw_raw = true;
        }
    }
    g_has_raw = false;
    if (g_saw_raw && g_raw_count >= 21 && now - g_last_raw_ok <= 2000) {
        std::vector<float> values;
        values.reserve(21);
        for (int i = 0; i < 21; ++i) {
            values.push_back(static_cast<float>(g_raws[i]));
        }
        g_raw = median_of(values);
        g_has_raw = true;
    }

    float temp = 0;
    g_has_temp = g_probe.poll(now, &temp);
    if (g_has_temp) {
        g_temp = temp;
    }

    const bool wd_armed = digitalRead(PIN_WATCHDOG_EN) == LOW;
    const Output out = g_ctrl.update(now, digitalRead(PIN_START) == LOW, digitalRead(PIN_STOP) == LOW, g_has_temp,
                                      g_temp, g_has_raw, g_raw, wd_armed);

    char local[240];
    bool has_cmd = false;
    portENTER_CRITICAL(&g_cmd_mux);
    if (g_cmd_ready) {
        memcpy(local, g_cmd, sizeof(local));
        g_cmd_ready = false;
        has_cmd = true;
    }
    portEXIT_CRITICAL(&g_cmd_mux);
    if (has_cmd) {
        handle_command(local);
    }

    uint32_t elapsed = now - g_window;
    while (elapsed >= WINDOW_MS) {
        g_window += WINDOW_MS;
        elapsed = now - g_window;
    }
    digitalWrite(PIN_SSR, (out.relay && burst_on(elapsed, out.duty)) ? HIGH : LOW);
    digitalWrite(PIN_RELAY, out.relay ? HIGH : LOW);

    if (out.pet) {
        g_pet_lost = 0;
        if (wd_armed && now - g_last_pet >= 200) {
            g_wdi_level = !g_wdi_level;
            digitalWrite(PIN_WDI, g_wdi_level ? HIGH : LOW);
            g_last_pet = now;
        }
    } else if (g_pet_lost == 0) {
        g_pet_lost = now;
    } else if (now - g_pet_lost > 2000) {
        safe_outputs();
        esp_restart();
    }

    beep(out, now);
    if (now - g_last_draw >= 250) {
        g_last_draw = now;
        draw(out);
    }
    if (now - g_last_push >= 1000) {
        g_last_push = now;
        push_tele(out);
    }
    if (Serial.available()) {
        const String line = Serial.readStringUntil('\n');
        queue_cmd(line.c_str(), line.length());
    }
    delay(20);
}
