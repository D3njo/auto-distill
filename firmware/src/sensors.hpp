#pragma once

#include <Arduino.h>

class Hx711 {
public:
    void begin(int dt, int sck);
    bool read(long* value);

private:
    int dt_ = -1;
    int sck_ = -1;
};

class Ds18 {
public:
    void begin(int pin);
    // true, wenn ein gültiger letzter Wert vorliegt.
    bool poll(uint32_t now, float* celsius);

private:
    bool reset();
    void write_byte(uint8_t value);
    void write_bit(int bit);
    uint8_t read_byte();
    int read_bit();
    bool convert();
    bool read_scratch(float* celsius);

    int pin_ = -1;
    bool waiting_ = false;
    uint32_t since_ = 0;
    bool ok_ = false;
    float last_ = 0;
};
