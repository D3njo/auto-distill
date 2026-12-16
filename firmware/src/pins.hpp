#pragma once

// GPIO-Nummern am ESP32-S3-DevKitC-1, Quad-Flash N8.
// Nicht die Stift-Nummer der Leiste, sondern die aufgedruckte GPIO-Zahl.
// Strap-Pins 0, 3, 45 und 46 bleiben frei.

constexpr int PIN_SSR = 1;
constexpr int PIN_RELAY = 2;
constexpr int PIN_HX_SCK = 4;
constexpr int PIN_HX_DT = 5;
constexpr int PIN_ONEWIRE = 6;
constexpr int PIN_WDI = 7;
constexpr int PIN_OLED_SDA = 8;
constexpr int PIN_OLED_SCL = 9;
constexpr int PIN_START = 10;
constexpr int PIN_STOP = 11;
constexpr int PIN_BUZZER = 12;
constexpr int PIN_WATCHDOG_EN = 13;

constexpr const char* AP_SSID = "Destille";
constexpr const char* AP_PASS = "auslauf-800";
