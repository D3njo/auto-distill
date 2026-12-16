#include "sensors.hpp"

#include <freertos/FreeRTOS.h>
#include <freertos/portmacro.h>

namespace {
portMUX_TYPE kMux = portMUX_INITIALIZER_UNLOCKED;

uint8_t crc8(const uint8_t* data, int len) {
    uint8_t crc = 0;
    for (int i = 0; i < len; ++i) {
        crc ^= data[i];
        for (int bit = 0; bit < 8; ++bit) {
            if (crc & 1) {
                crc = (crc >> 1) ^ 0x8C;
            } else {
                crc >>= 1;
            }
        }
    }
    return crc;
}
}  // namespace

void Hx711::begin(int dt, int sck) {
    dt_ = dt;
    sck_ = sck;
    pinMode(sck_, OUTPUT);
    digitalWrite(sck_, LOW);
    pinMode(dt_, INPUT);
}

bool Hx711::read(long* value) {
    if (digitalRead(dt_) != LOW) {
        return false;
    }
    long raw = 0;
    portENTER_CRITICAL(&kMux);
    for (int i = 0; i < 24; ++i) {
        digitalWrite(sck_, HIGH);
        delayMicroseconds(1);
        raw = (raw << 1) | (digitalRead(dt_) ? 1 : 0);
        digitalWrite(sck_, LOW);
        delayMicroseconds(1);
    }
    digitalWrite(sck_, HIGH);
    delayMicroseconds(1);
    digitalWrite(sck_, LOW);
    portEXIT_CRITICAL(&kMux);
    if (raw & 0x800000) {
        raw -= 0x1000000;
    }
    if (raw == -1 || raw == -0x800000 || raw == 0x7FFFFF) {
        return false;
    }
    *value = raw;
    return true;
}

void Ds18::begin(int pin) {
    pin_ = pin;
    pinMode(pin_, INPUT_PULLUP);
}

bool Ds18::poll(uint32_t now, float* celsius) {
    if (!waiting_) {
        if (convert()) {
            waiting_ = true;
            since_ = now;
        } else {
            ok_ = false;
        }
        if (!ok_) {
            return false;
        }
        *celsius = last_;
        return true;
    }
    if (now - since_ < 750) {
        if (!ok_) {
            return false;
        }
        *celsius = last_;
        return true;
    }
    waiting_ = false;
    float value = 0;
    if (!read_scratch(&value)) {
        ok_ = false;
        return false;
    }
    ok_ = true;
    last_ = value;
    *celsius = last_;
    return true;
}

bool Ds18::convert() {
    if (!reset()) {
        return false;
    }
    write_byte(0xCC);
    write_byte(0x44);
    return true;
}

bool Ds18::read_scratch(float* celsius) {
    if (!reset()) {
        return false;
    }
    write_byte(0xCC);
    write_byte(0xBE);
    uint8_t data[9];
    for (int i = 0; i < 9; ++i) {
        data[i] = read_byte();
    }
    if (crc8(data, 8) != data[8]) {
        return false;
    }
    int raw = data[0] | (data[1] << 8);
    if (raw & 0x8000) {
        raw -= 0x10000;
    }
    // 0x0550 (+85.0 °C) ist der DS18B20 Power-On-Reset-Default nach Kontaktwackler.
    if (raw == 0x0550 && (!ok_ || last_ < 75.0f)) {
        return false;
    }
    const float c = raw / 16.0f;
    if (c < -25.0f || c > 125.0f) {
        return false;
    }
    *celsius = c;
    return true;
}

bool Ds18::reset() {
    portENTER_CRITICAL(&kMux);
    pinMode(pin_, OUTPUT);
    digitalWrite(pin_, LOW);
    delayMicroseconds(480);
    pinMode(pin_, INPUT_PULLUP);
    delayMicroseconds(70);
    const bool present = digitalRead(pin_) == LOW;
    delayMicroseconds(410);
    portEXIT_CRITICAL(&kMux);
    return present;
}

void Ds18::write_byte(uint8_t value) {
    for (int bit = 0; bit < 8; ++bit) {
        write_bit(value & 1);
        value >>= 1;
    }
}

void Ds18::write_bit(int bit) {
    portENTER_CRITICAL(&kMux);
    pinMode(pin_, OUTPUT);
    digitalWrite(pin_, LOW);
    delayMicroseconds(bit ? 6 : 60);
    pinMode(pin_, INPUT_PULLUP);
    delayMicroseconds(bit ? 64 : 10);
    portEXIT_CRITICAL(&kMux);
}

uint8_t Ds18::read_byte() {
    uint8_t value = 0;
    for (int bit = 0; bit < 8; ++bit) {
        if (read_bit()) {
            value |= 1 << bit;
        }
    }
    return value;
}

int Ds18::read_bit() {
    portENTER_CRITICAL(&kMux);
    pinMode(pin_, OUTPUT);
    digitalWrite(pin_, LOW);
    delayMicroseconds(3);
    pinMode(pin_, INPUT_PULLUP);
    delayMicroseconds(8);
    const int value = digitalRead(pin_);
    delayMicroseconds(50);
    portEXIT_CRITICAL(&kMux);
    return value;
}
