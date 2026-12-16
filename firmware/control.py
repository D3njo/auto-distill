"""Heizungsregelung: Dichte, Kennlinie, Zustände, Burst.

Reine Logik ohne Hardware, damit sie auf dem Pico und am PC läuft.
Anzeige-Texte sind ASCII, weil die OLED-Schrift keine Umlaute hat.
"""

HEATER_W = 800
WINDOW_MS = 2000
SLOT_MS = 100
SLOTS = WINDOW_MS // SLOT_MS

DEBOUNCE_MS = 30
START_HOLD_MS = 1000
TEST_HOLD_MS = 5000
BOTH_HOLD_MS = 3000

SAMPLE_MS = 1000
STABLE_MS = 60_000
STABLE_BAND_C = 2.0
LIQUID_POS = 0.40

NO_FLOW_MS = 40 * 60 * 1000
MAX_RUN_MS = 4 * 60 * 60 * 1000
MAX_TEST_MS = 30 * 60 * 1000
SENSOR_FAULT_MS = 10_000
EMPTY_RUN_MS = 15_000
CURVE_FAULT_MS = 3_000
ABV_WINDOW = 30
ABV_OFF = 15.0
TEMP_FAULT_C = 85.0

SLEW_STEP = 0.10
SLEW_INTERVAL_MS = 10_000

AIR_DENSITY = 0.0012
MIN_SPAN = 1000.0
DENSITY_MARGIN = 0.002

STATE_READY = "BEREIT"
STATE_HEAT = "HEIZEN"
STATE_RUN = "LAUF"
STATE_OFF = "AUS"
STATE_FAULT = "STOERUNG"
STATE_TEST = "TEST"

ACTIVE = (STATE_HEAT, STATE_RUN, STATE_TEST)
LATCHED = (STATE_OFF, STATE_FAULT)
TEST_DUTIES = (0.30, 0.60, 1.00, 0.0)

TICK_PERIOD = 1 << 30


def tdiff(now, then):
    return (now - then) & (TICK_PERIOD - 1)


def median(values):
    if not values:
        return None
    ordered = sorted(values)
    n = len(ordered)
    mid = n // 2
    if n % 2:
        return ordered[mid]
    return 0.5 * (ordered[mid - 1] + ordered[mid])


def rho_water(temp_c):
    """Dichte von Wasser in g/cm³ nach Kell (1975), nicht als Konstante 1."""
    t = temp_c
    num = (
        999.83952
        + 16.945176 * t
        - 7.9870401e-3 * t * t
        - 46.170461e-6 * t * t * t
        + 105.56302e-9 * t * t * t * t
        - 280.54253e-12 * t * t * t * t * t
    )
    den = 1.0 + 16.879850e-3 * t
    return (num / den) / 1000.0


def quantize_steps(duty):
    if duty <= 0:
        return 0
    if duty >= 1:
        return SLOTS
    steps = int(round(duty * SLOTS))
    if steps < 0:
        return 0
    if steps > SLOTS:
        return SLOTS
    return steps


def watts_from_duty(duty):
    return quantize_steps(duty) * (HEATER_W // SLOTS)


def burst_on(elapsed_ms, duty):
    steps = quantize_steps(duty)
    if steps <= 0:
        return False
    if steps >= SLOTS:
        return True
    return (elapsed_ms % WINDOW_MS) < (steps * SLOT_MS)


def target_duty(abv):
    """Tastverhältnis im Lauf. Unter 15 % bleibt der untere Wert, bis verriegelt wird."""
    if abv > 50.0:
        return 0.60
    if abv >= 30.0:
        return 0.45
    return 0.30


def liquid_fraction(raw, cal):
    if cal.air_raw is None or cal.water_raw is None:
        return None
    span = cal.water_raw - cal.air_raw
    if abs(span) < MIN_SPAN:
        return None
    return (raw - cal.air_raw) / span


def density_at_temp(raw, cal):
    """Dichte der Probe bei der gemessenen Temperatur, aus dem Auftrieb."""
    if cal.air_raw is None or cal.water_raw is None or cal.water_temp_c is None:
        return None
    span = cal.air_raw - cal.water_raw
    if abs(span) < MIN_SPAN:
        return None
    rho_w = rho_water(cal.water_temp_c)
    frac = (cal.air_raw - raw) / span
    return AIR_DENSITY + (rho_w - AIR_DENSITY) * frac


def correct_to_ref(rho_t, temp_c, ref_c, abv_guess):
    """Näherung der Wärmeausdehnung. Der Absolutwert kommt aus der Kennlinie."""
    if abv_guess is None:
        abv_guess = 0.0
    if abv_guess < 0.0:
        abv_guess = 0.0
    if abv_guess > 100.0:
        abv_guess = 100.0
    x = abv_guess / 100.0
    drho_dt = (-2.1e-4) * (1.0 - x) + (-8.5e-4) * x
    return rho_t + drho_dt * (ref_c - temp_c)


def abv_from_density(rho, points):
    if not points:
        return None
    pts = sorted(points, key=lambda p: p[0])
    if rho < pts[0][0] - DENSITY_MARGIN or rho > pts[-1][0] + DENSITY_MARGIN:
        return None
    if rho <= pts[0][0]:
        return pts[0][1]
    if rho >= pts[-1][0]:
        return pts[-1][1]
    for i in range(1, len(pts)):
        d0, a0 = pts[i - 1]
        d1, a1 = pts[i]
        if d0 <= rho <= d1:
            span = d1 - d0
            if span == 0:
                return a0
            return a0 + (a1 - a0) * ((rho - d0) / span)
    return None


def measure(raw, temp_c, cal):
    """Liefert (Dichte bei Bezugstemperatur, Volumenprozent) oder (None, None)."""
    if raw is None or temp_c is None:
        return None, None
    rho_t = density_at_temp(raw, cal)
    if rho_t is None or cal.ref_temp_c is None or not cal.points:
        return rho_t, None
    guess = abv_from_density(rho_t, cal.points)
    if guess is None:
        guess = 0.0
    rho_ref = rho_t
    abv = guess
    for _ in range(3):
        rho_ref = correct_to_ref(rho_t, temp_c, cal.ref_temp_c, abv)
        nxt = abv_from_density(rho_ref, cal.points)
        if nxt is None:
            return rho_ref, None
        abv = nxt
    return rho_ref, abv


def raw_for_density(cal, rho):
    """Umkehrfunktion für Prüfungen und zum Nachrechnen."""
    rho_w = rho_water(cal.water_temp_c)
    frac = (rho - AIR_DENSITY) / (rho_w - AIR_DENSITY)
    return cal.air_raw - frac * (cal.air_raw - cal.water_raw)


def is_liquid(raw, cal):
    if raw is None:
        return False
    frac = liquid_fraction(raw, cal)
    if frac is None:
        return False
    return frac >= LIQUID_POS


class Calibration(object):
    def __init__(
        self,
        calibrated=False,
        air_raw=None,
        water_raw=None,
        water_temp_c=None,
        ref_temp_c=20.0,
        points=(),
    ):
        self.calibrated = bool(calibrated)
        self.air_raw = air_raw
        self.water_raw = water_raw
        self.water_temp_c = water_temp_c
        self.ref_temp_c = ref_temp_c
        self.points = tuple((float(p[0]), float(p[1])) for p in points)

    def to_dict(self):
        return {
            "calibrated": self.calibrated,
            "air_raw": self.air_raw,
            "water_raw": self.water_raw,
            "water_temp_c": self.water_temp_c,
            "ref_temp_c": self.ref_temp_c,
            "points": [[p[0], p[1]] for p in self.points],
        }


def structure_problems(cal):
    msgs = []
    if cal.air_raw is None or cal.water_raw is None or cal.water_temp_c is None:
        msgs.append("Luft/Wasser fehlt")
    elif abs(cal.air_raw - cal.water_raw) < MIN_SPAN:
        msgs.append("Spanne zu klein")
    if cal.ref_temp_c is None:
        msgs.append("Bezugstemperatur fehlt")
    pts = cal.points
    if len(pts) < 4:
        msgs.append("Zu wenige Stuetzstellen")
    else:
        abvs = [p[1] for p in pts]
        if min(abvs) > 5.0:
            msgs.append("Stuetzstelle 0% fehlt")
        if not any(12.0 <= a <= 18.0 for a in abvs):
            msgs.append("Stuetzstelle 15% fehlt")
        if max(abvs) < 60.0:
            msgs.append("Stuetzstelle 60% fehlt")
        ordered = sorted(pts, key=lambda p: p[0])
        for i in range(1, len(ordered)):
            if ordered[i][1] > ordered[i - 1][1]:
                msgs.append("Kennlinie nicht monoton")
                break
    return msgs


def problems(cal):
    msgs = []
    if not cal.calibrated:
        msgs.append("Kalibrierung fehlt")
    msgs.extend(structure_problems(cal))
    return msgs


def heat_allowed(cal):
    return bool(cal.calibrated) and not structure_problems(cal)


def format_clock(runtime_s):
    total = int(runtime_s)
    if total < 0:
        total = 0
    hours, rem = divmod(total, 3600)
    minutes, seconds = divmod(rem, 60)
    if hours:
        return "%d:%02d:%02d" % (hours, minutes, seconds)
    return "%02d:%02d" % (minutes, seconds)


def format_display(out, temp_c, raw):
    """Sechs Zeilen à 16 Zeichen für die SSD1306."""
    clock = format_clock(out.runtime_s)
    title = (out.state + " " + clock)[:16]
    if out.abv is None:
        abv = "  --"
    else:
        abv = "%5.1f" % out.abv
    if temp_c is None:
        temp_s = "  --"
    else:
        temp_s = "%5.1f" % temp_c
    if raw is None:
        raw_s = "----"
    else:
        raw_s = str(int(raw))
    rows = [
        title,
        ("ABV " + abv + " %")[:16],
        ("P   %4d W" % out.watts)[:16],
        ("T  " + temp_s + " C")[:16],
        (out.message or "")[:16],
        ("raw " + raw_s)[:16],
    ]
    return rows


class Output(object):
    def __init__(self):
        self.state = STATE_READY
        self.reason = ""
        self.message = ""
        self.relay = False
        self.duty = 0.0
        self.watts = 0
        self.abv = None
        self.density = None
        self.pet = True
        self.alarm = False
        self.runtime_s = 0


class Controller(object):
    def __init__(self, cal):
        self.cal = cal
        self.state = STATE_READY
        self.reason = ""
        self.message = ""
        self.pet = True
        self._raw_level = {"start": False, "stop": False}
        self._stable = {"start": False, "stop": False}
        self._change_ms = {"start": None, "stop": None}
        self._ignore_start_release = False
        self._start_press_ms = None
        self._held_at_release = 0
        self._both_from = None
        self._mode_ms = None
        self._applied = 0.0
        self._slew_ms = None
        self._test_i = 0
        self._last_sample = None
        self._temps = []
        self._abv_window = []
        self._temp_bad = None
        self._raw_bad = None
        self._empty_from = None
        self._last_liquid = None
        self._curve_bad = None
        self._last_state = STATE_READY
        self._boot_ms = None

    def update(self, now, start_down, stop_down, temp_c, raw, wd_armed=True):
        if self._boot_ms is None:
            self._boot_ms = now
        self._debounce(now, start_down, stop_down)
        self._buttons(now, wd_armed)
        self._watchdog_interlock(wd_armed)
        if self.state in ACTIVE:
            self._sensor_timers(now, temp_c, raw)
            self._temperature_limit(temp_c)
            self._deadlines(now, raw)
        if self.state in (STATE_HEAT, STATE_RUN, STATE_READY, STATE_TEST):
            self._sample(now, temp_c, raw)
        if self.state == STATE_HEAT:
            self._heat_progress(now, temp_c, raw)
        if self.state == STATE_RUN:
            self._run_progress(now, temp_c, raw)
        return self._output(now, temp_c, raw, wd_armed)

    def _debounce(self, now, start_down, stop_down):
        levels = {"start": bool(start_down), "stop": bool(stop_down)}
        self._press = {"start": False, "stop": False}
        self._release = {"start": False, "stop": False}
        for name in ("start", "stop"):
            level = levels[name]
            if level != self._raw_level[name] or self._change_ms[name] is None:
                if level != self._raw_level[name]:
                    self._raw_level[name] = level
                    self._change_ms[name] = now
                elif self._change_ms[name] is None:
                    self._change_ms[name] = now
            if tdiff(now, self._change_ms[name]) >= DEBOUNCE_MS:
                if level != self._stable[name]:
                    self._stable[name] = level
                    if level:
                        self._press[name] = True
                    else:
                        self._release[name] = True

    def _buttons(self, now, wd_armed):
        if self._stable["start"]:
            if self._start_press_ms is None:
                self._start_press_ms = now
            held = tdiff(now, self._start_press_ms)
        else:
            held = 0

        if self._release["start"]:
            self._held_at_release = held if self._start_press_ms is not None else self._held_at_release
            # held is already 0 because stable is false; use time since press until this tick
            if self._start_press_ms is not None:
                self._held_at_release = tdiff(now, self._start_press_ms)
            self._start_press_ms = None

        if self._stable["start"] and self._stable["stop"]:
            if self._both_from is None:
                self._both_from = now
            elif (
                self.state == STATE_TEST
                and tdiff(now, self._both_from) >= BOTH_HOLD_MS
            ):
                self.pet = False
                self.message = "WD aus"
        else:
            self._both_from = None

        if self._press["stop"]:
            both = self._stable["start"] and self._stable["stop"]
            if self.state in LATCHED and not both:
                self._to_ready()
            elif self.state in ACTIVE and not (self.state == STATE_TEST and both):
                self._latch(STATE_FAULT, "Stop", now)

        if (
            self.state == STATE_READY
            and self._stable["start"]
            and not self._stable["stop"]
            and held >= TEST_HOLD_MS
            and not self._ignore_start_release
        ):
            if wd_armed:
                self._enter_test(now)
                self._ignore_start_release = True
            else:
                self.message = "Watchdog aus"

        if self._release["start"]:
            released_for = self._held_at_release
            ignore = self._ignore_start_release
            self._ignore_start_release = False
            if (
                not ignore
                and self.state == STATE_READY
                and released_for >= START_HOLD_MS
                and not self._stable["stop"]
            ):
                if not wd_armed:
                    self.message = "Watchdog aus"
                elif not heat_allowed(self.cal):
                    self.message = problems(self.cal)[0]
                else:
                    self._enter_heat(now)
            elif not ignore and self.state == STATE_TEST and released_for < BOTH_HOLD_MS:
                self._cycle_test()

    def _enter_heat(self, now):
        self.state = STATE_HEAT
        self.reason = ""
        self.message = ""
        self._mode_ms = now
        self._applied = 1.0
        self._slew_ms = now
        self._temps = []
        self._abv_window = []
        self._temp_bad = None
        self._raw_bad = None
        self._empty_from = None
        self._last_liquid = None
        self._curve_bad = None
        self._last_sample = None

    def _enter_test(self, now):
        self.state = STATE_TEST
        self.reason = ""
        self.message = "Stufe 30"
        self._mode_ms = now
        self._test_i = 0
        self._applied = TEST_DUTIES[0]
        self._slew_ms = now
        self._temp_bad = None
        self._raw_bad = None
        self._last_sample = None

    def _cycle_test(self):
        self._test_i = (self._test_i + 1) % len(TEST_DUTIES)
        self._applied = TEST_DUTIES[self._test_i]
        self.message = "Stufe %d" % int(round(self._applied * 100))

    def _to_ready(self):
        self.state = STATE_READY
        self.reason = ""
        self.message = ""
        self._applied = 0.0
        self._mode_ms = None
        self._abv_window = []
        self.pet = True

    def _latch(self, state, reason, now):
        if self.state == state and self.reason == reason:
            return
        self.state = state
        self.reason = reason
        self.message = ""
        self._applied = 0.0
        self._abv_window = []

    def _watchdog_interlock(self, wd_armed):
        if wd_armed:
            return
        if self.state in ACTIVE:
            self._latch(STATE_FAULT, "Watchdog", self._mode_ms or 0)
            self._applied = 0.0
        elif self.state == STATE_READY:
            self.message = "Watchdog aus"

    def _sensor_timers(self, now, temp_c, raw):
        if self.state not in ACTIVE:
            return
        if temp_c is None:
            if self._temp_bad is None:
                self._temp_bad = now
            elif tdiff(now, self._temp_bad) >= SENSOR_FAULT_MS:
                self._latch(STATE_FAULT, "DS18B20", now)
        else:
            self._temp_bad = None
        if raw is None:
            if self._raw_bad is None:
                self._raw_bad = now
            elif tdiff(now, self._raw_bad) >= SENSOR_FAULT_MS:
                self._latch(STATE_FAULT, "HX711", now)
        else:
            self._raw_bad = None

    def _temperature_limit(self, temp_c):
        if temp_c is not None and temp_c >= TEMP_FAULT_C and self.state in ACTIVE:
            self._latch(STATE_FAULT, "Kuehlung", self._mode_ms or 0)

    def _deadlines(self, now, raw):
        if self._mode_ms is None or self.state not in ACTIVE:
            return
        elapsed = tdiff(now, self._mode_ms)
        if self.state == STATE_TEST and elapsed >= MAX_TEST_MS:
            self._latch(STATE_FAULT, "Testzeit", now)
            return
        if self.state in (STATE_HEAT, STATE_RUN) and elapsed >= MAX_RUN_MS:
            self._latch(STATE_FAULT, "Zeit", now)
            return
        if self.state == STATE_HEAT and elapsed >= NO_FLOW_MS:
            self._latch(STATE_FAULT, "Kein Destillat", now)

    def _sample(self, now, temp_c, raw):
        if self._last_sample is not None and tdiff(now, self._last_sample) < SAMPLE_MS:
            return
        self._last_sample = now
        if temp_c is not None:
            self._temps.append((now, temp_c))
            while len(self._temps) > 2 and tdiff(now, self._temps[0][0]) > STABLE_MS:
                self._temps.pop(0)
        if self.state == STATE_RUN:
            _rho, abv = measure(raw, temp_c, self.cal)
            if abv is None or not is_liquid(raw, self.cal):
                self._abv_window = []
            else:
                self._abv_window.append(abv)
                if len(self._abv_window) > ABV_WINDOW:
                    self._abv_window.pop(0)

    def _temp_stable(self, now):
        if len(self._temps) < 2:
            return False
        if tdiff(now, self._temps[0][0]) < STABLE_MS:
            return False
        values = [item[1] for item in self._temps]
        return (max(values) - min(values)) <= STABLE_BAND_C

    def _heat_progress(self, now, temp_c, raw):
        if self.state != STATE_HEAT:
            return
        if not (is_liquid(raw, self.cal) and self._temp_stable(now) and temp_c is not None):
            self._curve_bad = None
            return
        _rho, abv = measure(raw, temp_c, self.cal)
        if abv is None:
            if self._curve_bad is None:
                self._curve_bad = now
            elif tdiff(now, self._curve_bad) >= CURVE_FAULT_MS:
                self._latch(STATE_FAULT, "Kennlinie", now)
            return
        self._curve_bad = None
        self.state = STATE_RUN
        self._applied = 1.0
        self._slew_ms = now
        self._abv_window = []
        self._last_liquid = now

    def _run_progress(self, now, temp_c, raw):
        if self.state != STATE_RUN:
            return
        if not is_liquid(raw, self.cal):
            self._curve_bad = None
            if self._last_liquid is not None and tdiff(now, self._last_liquid) >= EMPTY_RUN_MS:
                self._latch(STATE_FAULT, "Becher leer", now)
            return
        self._last_liquid = now
        _rho, abv = measure(raw, temp_c, self.cal)
        if abv is None:
            if self._curve_bad is None:
                self._curve_bad = now
            elif tdiff(now, self._curve_bad) >= CURVE_FAULT_MS:
                self._latch(STATE_FAULT, "Kennlinie", now)
            return
        self._curve_bad = None
        if len(self._abv_window) >= ABV_WINDOW and median(self._abv_window) <= ABV_OFF:
            self._latch(STATE_OFF, "15%", now)

    def _target(self, temp_c, raw):
        if self.state == STATE_HEAT:
            return 1.0
        if self.state == STATE_TEST:
            return self._applied
        if self.state == STATE_RUN:
            _rho, abv = measure(raw, temp_c, self.cal)
            if abv is None:
                return 0.30
            return target_duty(abv)
        return 0.0

    def _output(self, now, temp_c, raw, wd_armed):
        if self.state == STATE_RUN:
            target = self._target(temp_c, raw)
            if self._slew_ms is None:
                self._slew_ms = now
            if abs(target - self._applied) > 1e-9 and tdiff(now, self._slew_ms) >= SLEW_INTERVAL_MS:
                delta = target - self._applied
                if abs(delta) <= SLEW_STEP:
                    self._applied = target
                elif delta > 0:
                    self._applied += SLEW_STEP
                else:
                    self._applied -= SLEW_STEP
                self._slew_ms = now
        elif self.state == STATE_HEAT:
            self._applied = 1.0
        elif self.state == STATE_TEST:
            pass
        else:
            self._applied = 0.0

        relay = self.state in ACTIVE and self._applied > 0.0 and wd_armed
        if self.state in LATCHED:
            relay = False
        duty_out = self._applied if relay else 0.0

        rho, abv = measure(raw, temp_c, self.cal)
        if self.state == STATE_READY:
            if not wd_armed:
                self.message = "Watchdog aus"
            elif problems(self.cal):
                self.message = problems(self.cal)[0]
            elif not self.message:
                self.message = "Start 1s halten"

        out = Output()
        out.state = self.state
        out.reason = self.reason
        out.message = self.reason if self.state in LATCHED else self.message
        out.relay = relay
        out.duty = duty_out
        out.watts = watts_from_duty(duty_out)
        out.abv = abv
        out.density = rho
        # pet bleibt an, wenn nur die Brücke fehlt: sonst setzt der interne
        # Watchdog das Display zurück und der Hinweis verschwindet.
        # Die Geste im Test setzt self.pet auf False und stoppt das Füttern.
        out.pet = self.pet
        out.alarm = self.state in LATCHED and self._last_state not in LATCHED
        out.runtime_s = 0
        if self._mode_ms is not None and self.state in ACTIVE + LATCHED:
            out.runtime_s = tdiff(now, self._mode_ms) // 1000
        self._last_state = self.state
        return out
