package de.destille.auslauf

import android.Manifest
import android.annotation.SuppressLint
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
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import org.json.JSONObject
import java.util.UUID

private val ServiceUuid = UUID.fromString("6f4e0001-8b3a-4c1e-9d20-5a1e0d351001")
private val TxUuid = UUID.fromString("6f4e0002-8b3a-4c1e-9d20-5a1e0d351001")
private val RxUuid = UUID.fromString("6f4e0003-8b3a-4c1e-9d20-5a1e0d351001")
private val CccdUuid = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")

private val Ink = Color(0xFF121417)
private val Card = Color(0xFF1C2128)
private val Amber = Color(0xFFE0A050)
private val Paper = Color(0xFFF2F0EA)
private val Muted = Color(0xFFA7A094)
private val Danger = Color(0xFFE15A4A)

data class Telemetry(
    val state: String = "—",
    val abv: Float? = null,
    val watts: Int = 0,
    val temp: Float? = null,
    val message: String = "",
    val runtime: Int = 0,
    val relay: Boolean = false,
)

class DestilleModel : ViewModel() {
    var linkName by mutableStateOf("getrennt")
    var telemetry by mutableStateOf(Telemetry())
    var host by mutableStateOf("192.168.4.1")
    var ssid by mutableStateOf("")
    var wifiPass by mutableStateOf("")
    var pointAbv by mutableStateOf("15")
    var useBle by mutableStateOf(true)
    var calNote by mutableStateOf("Noch kein Stand vom Gerät.")
    val abvHistory = mutableListOf<Float>()
    val wattHistory = mutableListOf<Float>()
    var revision by mutableStateOf(0)
    private var socket: WebSocket? = null
    private var gatt: BluetoothGatt? = null
    private var scanner: BluetoothLeScanner? = null
    private var scanCallback: ScanCallback? = null
    private val main = Handler(Looper.getMainLooper())
    private val http = OkHttpClient()

    fun onText(text: String) {
        main.post { applyText(text) }
    }

    private fun applyText(text: String) {
        val json = runCatching { JSONObject(text) }.getOrNull() ?: return
        when (json.optString("t")) {
            "cal", "ack" -> {
                calNote = formatCal(json)
                return
            }
            "tele" -> Unit
            else -> return
        }
        telemetry = Telemetry(
            state = json.optString("state", "—"),
            abv = json.optDouble("abv").takeIf { !json.isNull("abv") }?.toFloat(),
            watts = json.optInt("watts"),
            temp = json.optDouble("temp").takeIf { !json.isNull("temp") }?.toFloat(),
            message = json.optString("msg"),
            runtime = json.optInt("runtime"),
            relay = json.optBoolean("relay"),
        )
        wattHistory.add(telemetry.watts.toFloat())
        telemetry.abv?.let { abvHistory.add(it) }
        while (wattHistory.size > 360) wattHistory.removeAt(0)
        while (abvHistory.size > 360) abvHistory.removeAt(0)
        revision++
    }

    private fun formatCal(json: JSONObject): String {
        if (json.optString("t") == "ack") return json.optString("msg")
        val issues = json.optJSONArray("issues")
        val points = json.optJSONArray("points")
        val issueText = buildString {
            if (issues == null || issues.length() == 0) append("Kennlinie vollständig")
            else for (i in 0 until issues.length()) append(issues.optString(i)).append('\n')
        }
        val pointText = buildString {
            if (points != null) {
                for (i in 0 until points.length()) {
                    val row = points.optJSONArray(i) ?: continue
                    append("%.4f → %.1f %%\n".format(row.optDouble(0), row.optDouble(1)))
                }
            }
        }
        return issueText + pointText
    }

    fun send(command: String, extras: Map<String, Any> = emptyMap()) {
        val json = JSONObject().put("cmd", command)
        extras.forEach { (key, value) -> json.put(key, value) }
        val text = json.toString()
        socket?.send(text)
        gatt?.let { link -> writeBle(link, text) }
    }

    fun connectWifi() {
        stopScan()
        close()
        useBle = false
        linkName = "WLAN …"
        val request = Request.Builder().url("ws://${host.trim()}:81").build()
        socket = http.newWebSocket(request, object : WebSocketListener() {
            override fun onOpen(webSocket: WebSocket, response: Response) {
                linkName = "WLAN $host"
                send("show")
            }
            override fun onMessage(webSocket: WebSocket, text: String) = onText(text)
            override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                linkName = "WLAN fehlgeschlagen"
            }
            override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                if (socket == webSocket) linkName = "getrennt"
            }
        })
    }

    @SuppressLint("MissingPermission")
    fun connectBle(context: Context) {
        val needed = if (Build.VERSION.SDK_INT >= 31) {
            arrayOf(android.Manifest.permission.BLUETOOTH_SCAN, android.Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            arrayOf(android.Manifest.permission.ACCESS_FINE_LOCATION)
        }
        if (needed.any { context.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }) {
            linkName = "Bluetooth-Recht fehlt"
            return
        }
        stopScan()
        close()
        useBle = true
        linkName = "Bluetooth …"
        val manager = context.getSystemService(BluetoothManager::class.java)
        val adapter = manager.adapter ?: run {
            linkName = "kein Bluetooth"
            return
        }
        val bleScanner = adapter.bluetoothLeScanner ?: return
        scanner = bleScanner
        val callback = object : ScanCallback() {
            override fun onScanResult(callbackType: Int, result: ScanResult) {
                val known = result.scanRecord?.serviceUuids?.any { it.uuid == ServiceUuid } == true ||
                    result.device.name == "Destille"
                if (!known) return
                stopScan()
                gatt = result.device.connectGatt(context, false, gattCallback)
            }

            override fun onScanFailed(errorCode: Int) {
                linkName = "Suche fehlgeschlagen"
            }
        }
        scanCallback = callback
        bleScanner.startScan(callback)
    }

    @SuppressLint("MissingPermission")
    fun stopScan() {
        scanCallback?.let { callback -> scanner?.stopScan(callback) }
        scanCallback = null
    }

    fun close() {
        socket?.close(1000, "bye")
        socket = null
        gatt?.close()
        gatt = null
    }

    private val gattCallback = object : BluetoothGattCallback() {
        @SuppressLint("MissingPermission")
        override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
            if (newState == BluetoothProfile.STATE_CONNECTED) {
                linkName = "Bluetooth"
                if (!gatt.requestMtu(247)) gatt.discoverServices()
            } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                linkName = "getrennt"
            }
        }

        override fun onMtuChanged(gatt: BluetoothGatt, mtu: Int, status: Int) {
            gatt.discoverServices()
        }

        @SuppressLint("MissingPermission")
        override fun onServicesDiscovered(gatt: BluetoothGatt, status: Int) {
            val tx = gatt.getService(ServiceUuid)?.getCharacteristic(TxUuid) ?: return
            gatt.setCharacteristicNotification(tx, true)
            val descriptor = tx.getDescriptor(CccdUuid) ?: return
            if (Build.VERSION.SDK_INT >= 33) {
                gatt.writeDescriptor(descriptor, BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)
            } else {
                @Suppress("DEPRECATION")
                descriptor.value = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                @Suppress("DEPRECATION")
                gatt.writeDescriptor(descriptor)
            }
            send("show")
        }

        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
            value: ByteArray,
        ) {
            onText(value.toString(Charsets.UTF_8))
        }

        @Deprecated("API 32")
        override fun onCharacteristicChanged(
            gatt: BluetoothGatt,
            characteristic: BluetoothGattCharacteristic,
        ) {
            @Suppress("DEPRECATION")
            onText(characteristic.value?.toString(Charsets.UTF_8) ?: return)
        }
    }

    @SuppressLint("MissingPermission")
    private fun writeBle(gatt: BluetoothGatt, text: String) {
        val rx = gatt.getService(ServiceUuid)?.getCharacteristic(RxUuid) ?: return
        val bytes = text.toByteArray()
        if (Build.VERSION.SDK_INT >= 33) {
            gatt.writeCharacteristic(rx, bytes, BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT)
        } else {
            rx.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
            @Suppress("DEPRECATION")
            rx.value = bytes
            @Suppress("DEPRECATION")
            gatt.writeCharacteristic(rx)
        }
    }
}

class MainActivity : ComponentActivity() {
    private val model: DestilleModel by viewModels()
    private val permissions = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) {}

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        permissions.launch(neededPermissions())
        setContent {
            MaterialTheme(colorScheme = darkColorScheme(background = Ink, surface = Card, primary = Amber)) {
                Surface(modifier = Modifier.fillMaxSize(), color = Ink) {
                    DestilleScreen(model, this)
                }
            }
        }
    }

    private fun neededPermissions(): Array<String> {
        return if (Build.VERSION.SDK_INT >= 31) {
            arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            arrayOf(Manifest.permission.BLUETOOTH, Manifest.permission.ACCESS_FINE_LOCATION)
        }
    }
}

@Composable
private fun DestilleScreen(model: DestilleModel, activity: ComponentActivity) {
    var page by androidx.compose.runtime.remember { mutableStateOf("live") }
    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text("Destille", color = Paper, fontSize = 28.sp, fontWeight = FontWeight.SemiBold)
        Text(model.linkName, color = Muted)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { page = "live" }) { Text("Lauf") }
            Button(onClick = { page = "cal" }) { Text("Kalibrierung") }
            Button(onClick = {
                if (model.useBle) model.connectBle(activity) else model.connectWifi()
            }) { Text(if (model.useBle) "Bluetooth" else "WLAN") }
        }
        if (page == "live") LivePage(model, activity) else CalPage(model)
    }
}

@Composable
private fun LivePage(model: DestilleModel, activity: ComponentActivity) {
    val tele = model.telemetry
    val tick = model.revision
    val scope = rememberCoroutineScope()
    Brick {
        Text("Alkohol", color = Muted)
        Text(
            tele.abv?.let { "%.1f %%".format(it) } ?: "—",
            color = Amber,
            fontSize = 64.sp,
            fontWeight = FontWeight.Bold,
        )
        Text(tele.state + "  " + clock(tele.runtime), color = Paper)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
        Brick(Modifier.weight(1f)) {
            Text("Leistung", color = Muted)
            Text("${tele.watts} W", color = Paper, fontSize = 28.sp)
        }
        Brick(Modifier.weight(1f)) {
            Text("Temperatur", color = Muted)
            Text(tele.temp?.let { "%.1f °C".format(it) } ?: "—", color = Paper, fontSize = 28.sp)
        }
    }
    Brick {
        Text(tele.message.ifBlank { " " }, color = Muted)
        Chart(if (tick >= 0) model.abvHistory.toList() else emptyList(), Amber)
        Chart(model.wattHistory.toList(), Color(0xFF7DCEA0))
    }
    OutlinedTextField(
        value = model.host,
        onValueChange = { model.host = it },
        label = { Text("WLAN-Ziel") },
        modifier = Modifier.fillMaxWidth(),
    )
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = { model.connectBle(activity) }) { Text("Bluetooth verbinden") }
        Button(onClick = { model.connectWifi() }) { Text("WLAN verbinden") }
    }
    Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
        Surface(
            modifier = Modifier
                .weight(1f)
                .pointerInput(Unit) {
                    detectTapGestures(onPress = {
                        val job = scope.launch {
                            delay(1000)
                            model.send("start")
                        }
                        tryAwaitRelease()
                        job.cancel()
                    })
                },
            color = Amber,
            shape = RoundedCornerShape(12.dp),
        ) {
            Text("Start halten", modifier = Modifier.padding(16.dp), color = Ink)
        }
        Button(onClick = { model.send("stop") }, modifier = Modifier.weight(1f)) { Text("Stop") }
    }
}

@Composable
private fun CalPage(model: DestilleModel) {
    Brick {
        Text(model.calNote, color = Paper)
        Text("Punkte entstehen am Auslaufbecher. Scharf erst nach der Glasprobe.", color = Muted)
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { model.send("air") }) { Text("Luft") }
            Button(onClick = { model.send("water") }) { Text("Wasser") }
            Button(onClick = { model.send("show") }) { Text("Stand") }
        }
        OutlinedTextField(model.pointAbv, { model.pointAbv = it }, label = { Text("Volumenprozent") })
        Button(onClick = {
            model.pointAbv.toFloatOrNull()?.let { model.send("point", mapOf("abv" to it)) }
        }) { Text("Punkt übernehmen") }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { model.send("arm") }) { Text("Scharf") }
            Button(onClick = { model.send("disarm") }) { Text("Sperren") }
            Button(onClick = { model.send("test") }) { Text("Test") }
        }
    }
    Brick {
        Text("Heim-WLAN, der Access Point Destille bleibt dabei an.", color = Muted)
        OutlinedTextField(model.ssid, { model.ssid = it }, label = { Text("SSID") }, modifier = Modifier.fillMaxWidth())
        OutlinedTextField(model.wifiPass, { model.wifiPass = it }, label = { Text("Passwort") }, modifier = Modifier.fillMaxWidth())
        Button(onClick = { model.send("wlan", mapOf("ssid" to model.ssid, "pass" to model.wifiPass)) }) {
            Text("WLAN speichern")
        }
    }
}

@Composable
private fun Brick(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Column(
        modifier
            .fillMaxWidth()
            .background(Card, RoundedCornerShape(16.dp))
            .padding(16.dp),
    ) { content() }
}

@Composable
private fun Chart(values: List<Float>, color: Color) {
    Canvas(Modifier.fillMaxWidth().height(72.dp).padding(top = 8.dp)) {
        if (values.size < 2) return@Canvas
        val min = values.min()
        val max = values.max().coerceAtLeast(min + 1f)
        val path = Path()
        values.forEachIndexed { index, value ->
            val x = size.width * index / (values.size - 1)
            val y = size.height - size.height * ((value - min) / (max - min))
            if (index == 0) path.moveTo(x, y) else path.lineTo(x, y)
        }
        drawPath(path, color, style = Stroke(width = 4f))
    }
}

private fun clock(seconds: Int): String {
    val h = seconds / 3600
    val m = (seconds % 3600) / 60
    val s = seconds % 60
    return if (h > 0) "%d:%02d:%02d".format(h, m, s) else "%02d:%02d".format(m, s)
}
