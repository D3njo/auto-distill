package de.destille.auslauf.model

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.le.BluetoothLeScanner
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanResult
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.util.UUID
import java.util.concurrent.TimeUnit
import kotlin.math.cos
import kotlin.math.roundToInt

private val ServiceUuid: UUID = UUID.fromString("6f4e0001-8b3a-4c1e-9d20-5a1e0d351001")
private val TxUuid: UUID = UUID.fromString("6f4e0002-8b3a-4c1e-9d20-5a1e0d351001")
private val RxUuid: UUID = UUID.fromString("6f4e0003-8b3a-4c1e-9d20-5a1e0d351001")
private val CccdUuid: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

enum class LinkMode { DISCONNECTED, CONNECTING, BLE, WIFI, DEMO }

data class Telemetry(
    val state: String = "BEREIT",
    val abv: Float? = null,
    val watts: Int = 0,
    val temp: Float? = null,
    val raw: Long? = null,
    val density: Float? = null,
    val message: String = "Keine aktive Verbindung",
    val runtime: Int = 0,
    val relay: Boolean = false,
)

data class SamplePoint(
    val runtimeSec: Int,
    val abv: Float?,
    val watts: Int,
    val temp: Float?,
)

data class CurvePoint(
    val density: Float,
    val abv: Float,
)

data class CalibrationState(
    val calibrated: Boolean = false,
    val air: Long? = null,
    val water: Long? = null,
    val waterTemp: Float = 20f,
    val refTemp: Float = 20f,
    val points: List<CurvePoint> = emptyList(),
    val issues: List<String> = listOf("Noch kein Kalibrierstand vom Regler empfangen."),
    val lastAck: String = "",
)

data class BleCandidate(
    val name: String,
    val address: String,
    val rssi: Int,
    val isDestille: Boolean,
    val device: BluetoothDevice,
)

class DestilleViewModel : ViewModel() {
    var linkMode by mutableStateOf(LinkMode.DISCONNECTED)
    var linkLabel by mutableStateOf("Getrennt")
    var scanningBle by mutableStateOf(false)

    var telemetry by mutableStateOf(Telemetry())
    var calibration by mutableStateOf(CalibrationState())

    var host by mutableStateOf("192.168.4.1")
    var ssid by mutableStateOf("")
    var wifiPass by mutableStateOf("")
    var pointAbvInput by mutableStateOf("15.0")

    val samples = mutableStateListOf<SamplePoint>()
    val bleDevices = mutableStateListOf<BleCandidate>()
    private val rawWindow = ArrayDeque<Long>(12)
    var rawJitter by mutableStateOf<Long?>(null)
    var revision by mutableIntStateOf(0)

    private var socket: WebSocket? = null
    private var gatt: BluetoothGatt? = null
    private var scanner: BluetoothLeScanner? = null
    private var scanCallback: ScanCallback? = null
    private var demoJob: Job? = null
    private val bleRxBuffer = StringBuilder()
    private var demoTestStage = 0

    private val main = Handler(Looper.getMainLooper())
    private val http = OkHttpClient.Builder()
        .pingInterval(10, TimeUnit.SECONDS)
        .connectTimeout(5, TimeUnit.SECONDS)
        .build()

    val isConnectedOrDemo: Boolean
        get() = linkMode == LinkMode.BLE || linkMode == LinkMode.WIFI || linkMode == LinkMode.DEMO

    private fun onIncomingJson(text: String) {
        main.post { parseIncoming(text.trim()) }
    }

    private fun onBleChunk(chunk: String) {
        main.post {
            bleRxBuffer.append(chunk)
            while (true) {
                val nl = bleRxBuffer.indexOf('\n')
                if (nl < 0) break
                val line = bleRxBuffer.substring(0, nl).trim()
                bleRxBuffer.delete(0, nl + 1)
                if (line.isNotEmpty()) parseIncoming(line)
            }
            if (bleRxBuffer.length > 8192) {
                bleRxBuffer.clear()
            }
        }
    }

    private fun parseIncoming(text: String) {
        val json = runCatching { JSONObject(text) }.getOrNull() ?: return
        when (json.optString("t")) {
            "ack" -> {
                calibration = calibration.copy(lastAck = json.optString("msg"))
            }
            "cal" -> {
                val pts = mutableListOf<CurvePoint>()
                val pArr = json.optJSONArray("points")
                if (pArr != null) {
                    for (i in 0 until pArr.length()) {
                        val row = pArr.optJSONArray(i) ?: continue
                        pts.add(CurvePoint(row.optDouble(0).toFloat(), row.optDouble(1).toFloat()))
                    }
                }
                val iss = mutableListOf<String>()
                val iArr = json.optJSONArray("issues")
                if (iArr != null) {
                    for (i in 0 until iArr.length()) iss.add(iArr.optString(i))
                }
                calibration = calibration.copy(
                    calibrated = json.optBoolean("calibrated"),
                    air = if (json.has("air") && !json.isNull("air")) json.optLong("air") else null,
                    water = if (json.has("water") && !json.isNull("water")) json.optLong("water") else null,
                    waterTemp = json.optDouble("water_temp", 20.0).toFloat(),
                    refTemp = json.optDouble("ref", 20.0).toFloat(),
                    points = pts.sortedBy { it.density },
                    issues = iss,
                )
            }
            "tele" -> {
                val rawVal = if (json.has("raw") && !json.isNull("raw")) json.optLong("raw") else null
                if (rawVal != null) {
                    if (rawWindow.size >= 10) rawWindow.removeFirst()
                    rawWindow.addLast(rawVal)
                    rawJitter = if (rawWindow.size >= 3) (rawWindow.max() - rawWindow.min()) else null
                }
                val next = Telemetry(
                    state = json.optString("state", "BEREIT"),
                    abv = json.optDouble("abv").takeIf { !json.isNull("abv") && !it.isNaN() }?.toFloat(),
                    watts = json.optInt("watts", 0),
                    temp = json.optDouble("temp").takeIf { !json.isNull("temp") && !it.isNaN() }?.toFloat(),
                    raw = rawVal,
                    density = json.optDouble("density").takeIf { !json.isNull("density") && !it.isNaN() }?.toFloat(),
                    message = json.optString("msg", ""),
                    runtime = json.optInt("runtime", 0),
                    relay = json.optBoolean("relay", false),
                )
                recordTelemetry(next)
            }
        }
    }

    private fun recordTelemetry(next: Telemetry) {
        telemetry = next
        samples.add(
            SamplePoint(
                runtimeSec = next.runtime,
                abv = next.abv,
                watts = next.watts,
                temp = next.temp,
            )
        )
        while (samples.size > 3600) {
            samples.removeAt(0)
        }
        revision++
    }

    fun clearHistory() {
        samples.clear()
        revision++
    }

    fun send(command: String, extras: Map<String, Any> = emptyMap()) {
        if (linkMode == LinkMode.DEMO) {
            handleDemoCommand(command, extras)
            return
        }
        val json = JSONObject().put("cmd", command)
        extras.forEach { (k, v) -> json.put(k, v) }
        val payload = json.toString()
        socket?.send(payload)
        gatt?.let { writeBle(it, payload) }
    }

    fun connectWifi(targetHost: String = host) {
        host = targetHost.trim()
        if (host.isEmpty()) return
        stopDemo()
        stopBleScan()
        closeLinks()
        linkMode = LinkMode.CONNECTING
        linkLabel = "WLAN $host …"
        val req = Request.Builder().url("ws://$host:81").build()
        socket = http.newWebSocket(req, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                main.post {
                    linkMode = LinkMode.WIFI
                    linkLabel = "WLAN · $host"
                    send("show")
                }
            }

            override fun onMessage(webSocket: WebSocket, text: String) = onIncomingJson(text)

            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                main.post {
                    if (socket == webSocket) {
                        linkMode = LinkMode.DISCONNECTED
                        linkLabel = "WLAN nicht erreichbar ($host)"
                    }
                }
            }

            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                main.post {
                    if (socket == webSocket) {
                        linkMode = LinkMode.DISCONNECTED
                        linkLabel = "Getrennt"
                    }
                }
            }
        })
    }

    @SuppressLint("MissingPermission")
    fun startBleScan(context: Context, autoConnectDestille: Boolean = true) {
        if (!hasBlePermissions(context)) {
            linkLabel = "Bluetooth-Berechtigung fehlt"
            return
        }
        stopDemo()
        stopBleScan()
        bleDevices.clear()
        val manager = context.getSystemService(BluetoothManager::class.java)
        val adapter = manager?.adapter
        if (adapter == null || !adapter.isEnabled) {
            linkLabel = "Bluetooth deaktiviert"
            return
        }
        val bleScanner = adapter.bluetoothLeScanner ?: return
        scanner = bleScanner
        scanningBle = true
        if (linkMode == LinkMode.DISCONNECTED) {
            linkLabel = "Suche BLE-Geräte …"
        }

        val cb = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, result: ScanResult) {
                val dev = result.device ?: return
                val name = dev.name ?: result.scanRecord?.deviceName ?: "Unbekannt"
                val matches = result.scanRecord?.serviceUuids?.any { it.uuid == ServiceUuid } == true ||
                    name.contains("Destille", ignoreCase = true)
                if (!matches && dev.name.isNullOrBlank()) return

                main.post {
                    val idx = bleDevices.indexOfFirst { it.address == dev.address }
                    val entry = BleCandidate(name, dev.address, result.rssi, matches, dev)
                    if (idx >= 0) bleDevices[idx] = entry else bleDevices.add(entry)
                    if (matches && autoConnectDestille && gatt == null) {
                        connectBleDevice(context, entry)
                    }
                }
            }

            override fun onScanFailed(errorCode: Int) {
                main.post {
                    scanningBle = false
                    linkLabel = "BLE-Suche Fehler ($errorCode)"
                }
            }
        }
        scanCallback = cb
        bleScanner.startScan(cb)
        viewModelScope.launch {
            delay(10_000)
            if (scanningBle) stopBleScan()
        }
    }

    @SuppressLint("MissingPermission")
    fun connectBleDevice(context: Context, candidate: BleCandidate) {
        if (!hasBlePermissions(context)) return
        stopDemo()
        stopBleScan()
        closeLinks()
        linkMode = LinkMode.CONNECTING
        linkLabel = "BLE · ${candidate.name} …"
        gatt = candidate.device.connectGatt(context, false, gattCallback)
    }

    @SuppressLint("MissingPermission")
    fun stopBleScan() {
        scanCallback?.let { cb -> runCatching { scanner?.stopScan(cb) } }
        scanCallback = null
        scanningBle = false
    }

    fun disconnectAll() {
        stopDemo()
        stopBleScan()
        closeLinks()
        linkMode = LinkMode.DISCONNECTED
        linkLabel = "Getrennt"
    }

    @SuppressLint("MissingPermission")
    private fun closeLinks() {
        bleRxBuffer.clear()
        runCatching { socket?.close(1000, "disconnect") }
        socket = null
        runCatching { gatt?.close() }
        gatt = null
    }

    override fun onCleared() {
        stopDemo()
        stopBleScan()
        closeLinks()
        super.onCleared()
    }

    fun hasBlePermissions(context: Context): Boolean {
        val needed = if (Build.VERSION.SDK_INT >= 31) {
            arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        return needed.all { context.checkSelfPermission(it) == PackageManager.PERMISSION_GRANTED }
    }

    private val gattCallback = object : BluetoothGattCallback() {
        @SuppressLint("MissingPermission")
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                main.post {
                    bleRxBuffer.clear()
                    linkMode = LinkMode.BLE
                    linkLabel = "BLE · ${g.device.name ?: "Destille"}"
                }
                if (!g.requestMtu(517)) g.discoverServices()
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                main.post {
                    if (gatt == g) {
                        bleRxBuffer.clear()
                        linkMode = LinkMode.DISCONNECTED
                        linkLabel = "BLE getrennt"
                        gatt = null
                    }
                }
            }
        }

        @SuppressLint("MissingPermission")
        override fun onMtuChanged(g: BluetoothGatt, mtu: Int, status: Int) {
            g.discoverServices()
        }

        @SuppressLint("MissingPermission")
        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            val tx = g.getService(ServiceUuid)?.getCharacteristic(TxUuid) ?: return
            g.setCharacteristicNotification(tx, true)
            val desc = tx.getDescriptor(CccdUuid)
            if (desc != null) {
                if (Build.VERSION.SDK_INT >= 33) {
                    g.writeDescriptor(desc, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)
                } else {
                    @Suppress("DEPRECATION")
                    desc.value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                    @Suppress("DEPRECATION")
                    g.writeDescriptor(desc)
                }
            } else {
                main.postDelayed({ send("show") }, 150)
            }
        }

        override fun onDescriptorWrite(
            g: BluetoothGatt,
            descriptor: BluetoothGattDescriptor,
            status: Int,
        ) {
            if (descriptor.uuid == CccdUuid) {
                main.postDelayed({ send("show") }, 80)
            }
        }

        override fun onCharacteristicChanged(
            g: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray,
        ) {
            onBleChunk(value.toString(Charsets.UTF_8))
        }

        @Deprecated("API 32")
        override fun onCharacteristicChanged(
            g: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
        ) {
            @Suppress("DEPRECATION")
            onBleChunk(characteristic.value?.toString(Charsets.UTF_8) ?: return)
        }
    }

    @SuppressLint("MissingPermission")
    private fun writeBle(g: BluetoothGatt, text: String) {
        val rx = g.getService(ServiceUuid)?.getCharacteristic(RxUuid) ?: return
        val bytes = text.toByteArray(Charsets.UTF_8)
        if (Build.VERSION.SDK_INT >= 33) {
            g.writeCharacteristic(rx, bytes, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT)
        } else {
            rx.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
            @Suppress("DEPRECATION")
            rx.value = bytes
            @Suppress("DEPRECATION")
            g.writeCharacteristic(rx)
        }
    }

    // =========================================================================
    // Integrierter VEVOR-Demo-Simulator (ohne Hardware alle Funktionen testen!)
    // =========================================================================
    private var demoPhase = "BEREIT"
    private var demoRuntime = 0
    private var demoAbv = 64.5f

    fun startDemo() {
        stopBleScan()
        closeLinks()
        stopDemo()
        linkMode = LinkMode.DEMO
        linkLabel = "DEMO · VEVOR 800 W Simulator"
        samples.clear()
        demoPhase = "LAUF"
        demoRuntime = 180
        demoAbv = 62.4f

        calibration = CalibrationState(
            calibrated = true,
            air = 984_210L,
            water = 482_900L,
            waterTemp = 20.1f,
            refTemp = 20.0f,
            points = listOf(
                CurvePoint(0.9138f, 60.0f),
                CurvePoint(0.9511f, 40.0f),
                CurvePoint(0.9752f, 20.0f),
                CurvePoint(0.9811f, 15.0f),
                CurvePoint(0.9982f, 0.0f),
            ),
            issues = emptyList(),
            lastAck = "Demo-Kennlinie aktiv (0–60 % vol, scharf)",
        )

        // Vorab 45 historische Messpunkte, damit die steigende Kurve sofort sichtbar ist.
        for (i in 0 until 45) {
            val t = i * 4
            val abvHist = (66.0f - i * 1.05f).coerceAtLeast(16f)
            val wHist = when {
                i < 6 -> 800
                abvHist > 55f -> 280
                abvHist >= 25f -> 400
                else -> 480
            }
            samples.add(SamplePoint(t, abvHist, wHist, 21.2f + (i % 3) * 0.1f))
        }

        demoJob = viewModelScope.launch {
            while (isActive && linkMode == LinkMode.DEMO) {
                stepDemo()
                delay(1000)
            }
        }
    }

    fun stopDemo() {
        demoJob?.cancel()
        demoJob = null
    }

    private fun handleDemoCommand(cmd: String, extras: Map<String, Any>) {
        when (cmd) {
            "start" -> {
                if (!calibration.calibrated) {
                    calibration = calibration.copy(lastAck = "Erst Kennlinie scharfschalten!")
                    return
                }
                demoPhase = "HEIZEN"
                demoRuntime = 0
                demoAbv = 65.0f
                calibration = calibration.copy(lastAck = "Aufheizen mit 800 W gestartet")
            }
            "stop" -> {
                demoPhase = "STOERUNG"
                calibration = calibration.copy(lastAck = "Manueller Stopp ausgelöst")
                recordTelemetry(
                    telemetry.copy(
                        state = "STOERUNG",
                        watts = 0,
                        relay = false,
                        message = "Stop (verriegelt)",
                    )
                )
            }
            "quit" -> {
                demoPhase = "BEREIT"
                demoRuntime = 0
                recordTelemetry(
                    telemetry.copy(
                        state = "BEREIT",
                        watts = 0,
                        relay = false,
                        message = "Bereit für Start (1 s halten)",
                    )
                )
            }
            "air" -> {
                calibration = calibration.copy(air = 984_450L, lastAck = "Luftwert gespeichert: 984450")
            }
            "water" -> {
                calibration = calibration.copy(water = 483_120L, lastAck = "Wasserwert (20,2 °C) gespeichert: 483120")
            }
            "point" -> {
                val abv = (extras["abv"] as? Number)?.toFloat() ?: 15f
                val dens = (0.9982f - abv * 0.0014f).coerceIn(0.88f, 0.999f)
                val merged = (calibration.points.filterNot { kotlin.math.abs(it.abv - abv) < 1f } + CurvePoint(dens, abv))
                    .sortedBy { it.density }
                calibration = calibration.copy(points = merged, lastAck = "Stützstelle %.1f %% vol übernommen".format(abv))
            }
            "clear" -> {
                if (demoPhase != "BEREIT") {
                    calibration = calibration.copy(lastAck = "nur in BEREIT")
                    return
                }
                calibration = calibration.copy(
                    calibrated = false,
                    points = emptyList(),
                    issues = listOf("Mindestens zwei Punkte der Alkohol-Kennlinie fehlen."),
                    lastAck = "punkte geloescht",
                )
            }
            "arm" -> {
                calibration = calibration.copy(calibrated = true, issues = emptyList(), lastAck = "Kennlinie geprüft & scharfgeschaltet")
            }
            "disarm" -> {
                calibration = calibration.copy(calibrated = false, issues = listOf("Manuell gesperrt"), lastAck = "Heizfreigabe gesperrt")
                if (demoPhase == "HEIZEN" || demoPhase == "LAUF") {
                    demoPhase = "STOERUNG"
                    recordTelemetry(
                        telemetry.copy(state = "STOERUNG", watts = 0, relay = false, message = "Kalibrierung"),
                    )
                }
            }
            "test" -> {
                if (demoPhase != "BEREIT" && demoPhase != "TEST") {
                    calibration = calibration.copy(lastAck = "Test nur im Zustand BEREIT möglich")
                    return
                }
                demoTestStage = (demoTestStage + 1) % 4
                val duty = listOf(0, 30, 60, 100)[demoTestStage]
                if (duty == 0) {
                    demoPhase = "BEREIT"
                    calibration = calibration.copy(lastAck = "Test beendet · Relais offen")
                } else {
                    demoPhase = "TEST"
                    val watts = duty * 8
                    calibration = calibration.copy(lastAck = "Teststufe $duty % ($watts W)")
                    recordTelemetry(
                        telemetry.copy(
                            state = "TEST",
                            watts = watts,
                            relay = true,
                            message = "Test $duty %",
                        )
                    )
                }
            }
            "wlan" -> {
                val s = extras["ssid"]?.toString().orEmpty()
                calibration = calibration.copy(lastAck = "WLAN '$s' im NVS gespeichert")
            }
        }
    }

    private fun stepDemo() {
        val jitter = (cos(demoRuntime * 0.7) * 18).roundToInt().toLong()
        rawJitter = 28L
        when (demoPhase) {
            "BEREIT" -> {
                demoTestStage = 0
                recordTelemetry(
                    Telemetry(
                        state = "BEREIT",
                        abv = null,
                        watts = 0,
                        temp = 20.4f,
                        raw = 984_210L + jitter,
                        density = null,
                        message = "Bereit · Becher trocken",
                        runtime = 0,
                        relay = false,
                    )
                )
            }
            "HEIZEN" -> {
                demoRuntime += 5
                val temp = 20.5f + (demoRuntime * 0.08f).coerceAtMost(3.2f)
                if (demoRuntime >= 35) {
                    demoPhase = "LAUF"
                }
                recordTelemetry(
                    Telemetry(
                        state = "HEIZEN",
                        abv = if (demoRuntime > 20) 64.8f else null,
                        watts = 800,
                        temp = temp,
                        raw = 528_400L + jitter,
                        density = if (demoRuntime > 20) 0.9042f else null,
                        message = "Aufheizen 800 W · Warte auf stabilen Vorlauf",
                        runtime = demoRuntime,
                        relay = true,
                    )
                )
            }
            "LAUF" -> {
                demoRuntime += 6
                demoAbv = (demoAbv - 0.55f).coerceAtLeast(14.6f)
                val targetWatts = when {
                    demoAbv > 55f -> 280
                    demoAbv >= 25f -> 400
                    demoAbv > 15f -> 480
                    else -> 0
                }
                val dens = 0.9982f - demoAbv * 0.00142f
                val temp = 22.4f + (cos(demoRuntime * 0.15) * 0.4).toFloat()
                if (demoAbv <= 15.0f) {
                    demoPhase = "AUS"
                    recordTelemetry(
                        Telemetry(
                            state = "AUS",
                            abv = 14.9f,
                            watts = 0,
                            temp = temp,
                            raw = 491_800L + jitter,
                            density = 0.9812f,
                            message = "15,0 % Schwelle erreicht · Sicher abgeschaltet",
                            runtime = demoRuntime,
                            relay = false,
                        )
                    )
                } else {
                    recordTelemetry(
                        Telemetry(
                            state = "LAUF",
                            abv = demoAbv,
                            watts = targetWatts,
                            temp = temp,
                            raw = (483_000L + (demoAbv * 720).toLong()) + jitter,
                            density = dens,
                            message = "Regelung aktiv · Ziel ≤ 15,0 % vol",
                            runtime = demoRuntime,
                            relay = true,
                        )
                    )
                }
            }
            "AUS" -> {
                recordTelemetry(
                    telemetry.copy(
                        state = "AUS",
                        watts = 0,
                        relay = false,
                        message = "15,0 % Ende erreicht · Relais offen",
                    )
                )
            }
            "STOERUNG" -> {
                demoTestStage = 0
                recordTelemetry(
                    telemetry.copy(
                        state = "STOERUNG",
                        watts = 0,
                        relay = false,
                    )
                )
            }
            "TEST" -> {
                val duty = listOf(0, 30, 60, 100)[demoTestStage]
                recordTelemetry(
                    telemetry.copy(
                        state = "TEST",
                        watts = duty * 8,
                        relay = duty > 0,
                        message = "Test $duty %",
                    )
                )
            }
        }
    }
}
