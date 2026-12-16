package de.destille.auslauf.components

import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.destille.auslauf.model.LinkMode
import de.destille.auslauf.model.SamplePoint
import de.destille.auslauf.model.Telemetry
import de.destille.auslauf.theme.BeerBotColors
import de.destille.auslauf.theme.formatDuration
import kotlinx.coroutines.launch

@Composable
fun BeerBotBrick(
    modifier: Modifier = Modifier,
    borderColor: Color = BeerBotColors.BrickBorder,
    bgColor: Color = BeerBotColors.BrickSurface,
    padding: Dp = 16.dp,
    content: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(18.dp))
            .background(bgColor)
            .border(1.dp, borderColor, RoundedCornerShape(18.dp))
            .padding(padding),
        content = content,
    )
}

@Composable
fun StatusHeaderBar(
    linkMode: LinkMode,
    linkLabel: String,
    relayClosed: Boolean,
    onConnectionTap: () -> Unit,
) {
    val dotColor = when (linkMode) {
        LinkMode.BLE, LinkMode.WIFI -> BeerBotColors.EmeraldRun
        LinkMode.DEMO -> BeerBotColors.CopperAmber
        LinkMode.CONNECTING -> BeerBotColors.WarnGold
        LinkMode.DISCONNECTED -> BeerBotColors.CoralFault
    }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .clip(RoundedCornerShape(9.dp))
                    .background(BeerBotColors.CopperSoft)
                    .border(1.dp, BeerBotColors.CopperAmber.copy(alpha = 0.6f), RoundedCornerShape(9.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    "AD",
                    color = BeerBotColors.CopperAmber,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.ExtraBold,
                    fontFamily = FontFamily.Monospace,
                )
            }
            Spacer(Modifier.width(10.dp))
            Column {
                Text(
                    "Auto-Distill",
                    color = BeerBotColors.TextPrimary,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                )
                Text(
                    "VEVOR 800 W Cockpit",
                    color = BeerBotColors.TextDim,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            // Sicherheitsrelais-Pill
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(if (relayClosed) BeerBotColors.EmeraldSoft else BeerBotColors.BrickElevated)
                    .border(
                        1.dp,
                        if (relayClosed) BeerBotColors.EmeraldRun else BeerBotColors.BrickBorder,
                        RoundedCornerShape(50),
                    )
                    .padding(horizontal = 9.dp, vertical = 5.dp),
            ) {
                Text(
                    if (relayClosed) "RELAIS EIN" else "SICHER AUS",
                    color = if (relayClosed) BeerBotColors.EmeraldRun else BeerBotColors.TextSecondary,
                    fontSize = 10.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Monospace,
                )
            }

            // Verbindungs-Pill
            Row(
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(BeerBotColors.BrickSurface)
                    .border(1.dp, BeerBotColors.BrickBorder, RoundedCornerShape(50))
                    .clickable { onConnectionTap() }
                    .padding(horizontal = 10.dp, vertical = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .clip(CircleShape)
                        .background(dotColor),
                )
                Spacer(Modifier.width(6.dp))
                Text(
                    linkLabel.take(18),
                    color = BeerBotColors.TextPrimary,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
        }
    }
}

@Composable
fun HeroAbvBrick(telemetry: Telemetry) {
    val stateAccent = when (telemetry.state) {
        "LAUF" -> BeerBotColors.EmeraldRun
        "HEIZEN" -> BeerBotColors.CopperAmber
        "STOERUNG" -> BeerBotColors.CoralFault
        "AUS" -> BeerBotColors.CoolCyan
        else -> BeerBotColors.TextSecondary
    }
    val stateLabel = when (telemetry.state) {
        "LAUF" -> "DESTILLATION AKTIV"
        "HEIZEN" -> "AUFHEIZEN 800 W"
        "AUS" -> "BEENDET ≤ 15,0 %"
        "STOERUNG" -> "VERRIEGELT / STÖRUNG"
        "TEST" -> "RELAIS-SELBSTTEST"
        else -> "BEREIT"
    }

    BeerBotBrick(
        borderColor = if (telemetry.state == "STOERUNG") BeerBotColors.CoralFault else BeerBotColors.BrickBorder,
        padding = 18.dp,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(6.dp))
                    .background(stateAccent.copy(alpha = 0.16f))
                    .border(1.dp, stateAccent.copy(alpha = 0.5f), RoundedCornerShape(6.dp))
                    .padding(horizontal = 8.dp, vertical = 3.dp),
            ) {
                Text(
                    stateLabel,
                    color = stateAccent,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Monospace,
                )
            }

            Text(
                "Laufzeit ${formatDuration(telemetry.runtime)}",
                color = BeerBotColors.TextSecondary,
                fontSize = 12.sp,
                fontFamily = FontFamily.Monospace,
            )
        }

        Spacer(Modifier.height(10.dp))

        // Radialer BeerBot-Bogen (75 % vol -> 15 % vol Abschaltmarke)
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(178.dp),
            contentAlignment = Alignment.Center,
        ) {
            val abv = telemetry.abv
            Canvas(modifier = Modifier.size(210.dp, 172.dp)) {
                val stroke = 14.dp.toPx()
                val arcDiameter = size.minDimension - stroke
                val topLeft = Offset((size.width - arcDiameter) / 2f, stroke / 2f + 6.dp.toPx())
                val arcSize = Size(arcDiameter, arcDiameter)

                // Hintergrundbogen (150° bis +240°)
                drawArc(
                    color = BeerBotColors.BrickElevated,
                    startAngle = 150f,
                    sweepAngle = 240f,
                    useCenter = false,
                    topLeft = topLeft,
                    size = arcSize,
                    style = Stroke(width = stroke, cap = StrokeCap.Round),
                )

                // Rote Sicherheitszone unterhalb 15 % vol (0..15 von 0..75 = erste 20 % des Bogens)
                drawArc(
                    color = BeerBotColors.CoralFault.copy(alpha = 0.38f),
                    startAngle = 150f,
                    sweepAngle = 240f * (15f / 75f),
                    useCenter = false,
                    topLeft = topLeft,
                    size = arcSize,
                    style = Stroke(width = stroke, cap = StrokeCap.Butt),
                )

                if (abv != null) {
                    val ratio = (abv.coerceIn(0f, 75f) / 75f)
                    val activeColor = if (abv <= 15.2f) BeerBotColors.CoralFault else BeerBotColors.CopperAmber
                    drawArc(
                        color = activeColor,
                        startAngle = 150f,
                        sweepAngle = 240f * ratio,
                        useCenter = false,
                        topLeft = topLeft,
                        size = arcSize,
                        style = Stroke(width = stroke, cap = StrokeCap.Round),
                    )
                }
            }

            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    "AUSLAUF-ALKOHOL",
                    color = BeerBotColors.TextDim,
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace,
                )
                Text(
                    text = telemetry.abv?.let { "%.1f".format(it) } ?: "—.—",
                    color = BeerBotColors.CopperAmber,
                    fontSize = 52.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Text(
                    text = "% vol  ·  Stopp bei 15,0 %",
                    color = BeerBotColors.TextSecondary,
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace,
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    text = telemetry.density?.let { "Dichte (20 °C): %.4f g/cm³".format(it) }
                        ?: "Warte auf gefüllten Überlaufbecher",
                    color = BeerBotColors.TextDim,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
        }

        if (telemetry.message.isNotBlank()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(BeerBotColors.BrickElevated)
                    .padding(horizontal = 12.dp, vertical = 8.dp),
            ) {
                Text(
                    telemetry.message,
                    color = BeerBotColors.TextPrimary,
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
        }
    }
}

@Composable
fun HoldToStartControlBar(
    state: String,
    onStartConfirmed: () -> Unit,
    onStopPressed: () -> Unit,
    onQuitLatched: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val progress = remember { Animatable(0f) }
    var holding by remember { mutableStateOf(false) }

    val currentOnStart by rememberUpdatedState(onStartConfirmed)
    val isLatched = state == "STOERUNG" || state == "AUS"
    val isRunning = state == "HEIZEN" || state == "LAUF" || state == "TEST"

    fun vibrate(ms: Long) {
        runCatching {
            val vib: Vibrator? = if (Build.VERSION.SDK_INT >= 31) {
                context.getSystemService(VibratorManager::class.java)?.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                context.getSystemService(Vibrator::class.java)
            }
            vib?.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE))
        }
    }

    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Links: 1,0-Sekunden Hold-to-Start mit sichtbarem Füllbalken & Ring
        Box(
            modifier = Modifier
                .weight(1.25f)
                .height(60.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(if (isRunning) BeerBotColors.EmeraldSoft else BeerBotColors.BrickElevated)
                .border(
                    1.5.dp,
                    if (holding) BeerBotColors.CopperAmber
                    else if (isRunning) BeerBotColors.EmeraldRun
                    else BeerBotColors.CopperAmber.copy(alpha = 0.75f),
                    RoundedCornerShape(14.dp),
                )
                .pointerInput(isRunning, isLatched) {
                    if (isRunning || isLatched) return@pointerInput
                    detectTapGestures(
                        onPress = {
                            holding = true
                            vibrate(18)
                            val animJob = scope.launch {
                                progress.snapTo(0f)
                                progress.animateTo(
                                    targetValue = 1f,
                                    animationSpec = tween(durationMillis = 1000, easing = LinearEasing),
                                )
                                if (progress.value >= 0.99f) {
                                    vibrate(70)
                                    currentOnStart()
                                    progress.snapTo(0f)
                                }
                            }
                            tryAwaitRelease()
                            holding = false
                            animJob.cancel()
                            scope.launch { progress.snapTo(0f) }
                        }
                    )
                },
            contentAlignment = Alignment.Center,
        ) {
            if (progress.value > 0f) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(progress.value)
                            .height(60.dp)
                            .background(BeerBotColors.CopperAmber.copy(alpha = 0.35f)),
                    )
                }
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                Canvas(modifier = Modifier.size(22.dp)) {
                    drawCircle(
                        color = BeerBotColors.CopperAmber.copy(alpha = 0.25f),
                        style = Stroke(width = 3.dp.toPx()),
                    )
                    drawArc(
                        color = if (isRunning) BeerBotColors.EmeraldRun else BeerBotColors.CopperAmber,
                        startAngle = -90f,
                        sweepAngle = 360f * (if (isRunning) 1f else progress.value),
                        useCenter = false,
                        style = Stroke(width = 3.dp.toPx(), cap = StrokeCap.Round),
                    )
                }
                Spacer(Modifier.width(10.dp))
                Column {
                    Text(
                        when {
                            state == "TEST" -> "TESTLAUF AKTIV"
                            isRunning -> "LÄUFT AKTIV"
                            isLatched -> "ERST QUITTIEREN"
                            holding -> "HALTEN … ${(progress.value * 100).toInt()} %"
                            else -> "START (1 s HALTEN)"
                        },
                        color = if (isRunning) BeerBotColors.EmeraldRun else BeerBotColors.TextPrimary,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                    Text(
                        if (isRunning) "Überwachung aktiv" else "Schutz gegen Fehltipp",
                        color = BeerBotColors.TextDim,
                        fontSize = 10.sp,
                    )
                }
            }
        }

        // Rechts: Sofort-STOP bzw. Verriegelung quittieren
        Box(
            modifier = Modifier
                .weight(1f)
                .height(60.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(if (isLatched) BeerBotColors.CopperSoft else BeerBotColors.CoralSoft)
                .border(
                    1.5.dp,
                    if (isLatched) BeerBotColors.CopperAmber else BeerBotColors.CoralFault,
                    RoundedCornerShape(14.dp),
                )
                .clickable {
                    vibrate(35)
                    if (isLatched) onQuitLatched() else onStopPressed()
                },
            contentAlignment = Alignment.Center,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text(
                    if (isLatched) "QUITTIEREN" else "NOT-AUS / STOP",
                    color = if (isLatched) BeerBotColors.CopperAmber else BeerBotColors.CoralFault,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.ExtraBold,
                    fontFamily = FontFamily.Monospace,
                )
                Text(
                    if (isLatched) "Verriegelung lösen" else "Relais sofort öffnen",
                    color = BeerBotColors.TextSecondary,
                    fontSize = 10.sp,
                )
            }
        }
    }
}

@Composable
fun DualHistoryChart(
    samples: List<SamplePoint>,
    height: Dp = 210.dp,
    interactive: Boolean = true,
) {
    var scrubFraction by remember { mutableStateOf<Float?>(null) }

    if (samples.size < 2) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(height)
                .clip(RoundedCornerShape(12.dp))
                .background(BeerBotColors.BgCanvas)
                .border(1.dp, BeerBotColors.BrickBorderSubtle, RoundedCornerShape(12.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                "Noch keine Verlaufspunkte — verbinde den Regler oder starte den Demo-Modus.",
                color = BeerBotColors.TextDim,
                fontSize = 12.sp,
                modifier = Modifier.padding(16.dp),
            )
        }
        return
    }

    val selectedIdx = scrubFraction?.let {
        (it * (samples.size - 1)).toInt().coerceIn(0, samples.size - 1)
    } ?: (samples.size - 1)
    val focusSample = samples[selectedIdx]

    Column {
        // Live-Ableseleiste über dem Diagramm
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                "t = ${formatDuration(focusSample.runtimeSec)}",
                color = BeerBotColors.TextSecondary,
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
            )
            Text(
                focusSample.abv?.let { "%.1f %% vol".format(it) } ?: "— % vol",
                color = BeerBotColors.CopperAmber,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Text(
                "${focusSample.watts} W",
                color = BeerBotColors.EmeraldRun,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Text(
                focusSample.temp?.let { "%.1f °C".format(it) } ?: "— °C",
                color = BeerBotColors.CoolCyan,
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
            )
        }

        val gestureMod = if (interactive) {
            Modifier
                .pointerInput(samples.size) {
                    detectTapGestures { offset ->
                        scrubFraction = (offset.x / size.width).coerceIn(0f, 1f)
                    }
                }
                .pointerInput(samples.size) {
                    detectDragGestures(
                        onDragEnd = { scrubFraction = null },
                        onDragCancel = { scrubFraction = null },
                    ) { change, _ ->
                        change.consume()
                        scrubFraction = (change.position.x / size.width).coerceIn(0f, 1f)
                    }
                }
        } else Modifier

        Canvas(
            modifier = Modifier
                .fillMaxWidth()
                .height(height)
                .clip(RoundedCornerShape(12.dp))
                .background(BeerBotColors.BgCanvas)
                .border(1.dp, BeerBotColors.BrickBorderSubtle, RoundedCornerShape(12.dp))
                .then(gestureMod)
                .padding(horizontal = 10.dp, vertical = 12.dp),
        ) {
            val w = size.width
            val h = size.height
            val maxAbv = 75f
            val maxWatts = 850f

            // Horizontale Hilfslinien (25 %, 50 %, 75 %)
            for (pct in listOf(25f, 50f, 75f)) {
                val y = h - (pct / maxAbv) * h
                drawLine(
                    color = BeerBotColors.BrickBorderSubtle,
                    start = Offset(0f, y),
                    end = Offset(w, y),
                    strokeWidth = 1.dp.toPx(),
                )
            }

            // Gestrichelte 15,0-%-Sicherheits-Abschaltlinie
            val cutoffY = h - (15f / maxAbv) * h
            drawLine(
                color = BeerBotColors.CoralFault.copy(alpha = 0.85f),
                start = Offset(0f, cutoffY),
                end = Offset(w, cutoffY),
                strokeWidth = 1.5.dp.toPx(),
                pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 8f), 0f),
            )

            // Watt-Fläche + Stufenkurve (grün)
            val wattArea = Path()
            val wattStroke = Path()
            samples.forEachIndexed { idx, pt ->
                val x = w * idx / (samples.size - 1).coerceAtLeast(1)
                val y = h - (pt.watts.coerceIn(0, 850) / maxWatts) * h
                if (idx == 0) {
                    wattArea.moveTo(x, h)
                    wattArea.lineTo(x, y)
                    wattStroke.moveTo(x, y)
                } else {
                    wattArea.lineTo(x, y)
                    wattStroke.lineTo(x, y)
                }
                if (idx == samples.lastIndex) {
                    wattArea.lineTo(x, h)
                    wattArea.close()
                }
            }
            drawPath(
                wattArea,
                brush = Brush.verticalGradient(
                    listOf(BeerBotColors.EmeraldRun.copy(alpha = 0.22f), Color.Transparent)
                ),
            )
            drawPath(wattStroke, color = BeerBotColors.EmeraldRun.copy(alpha = 0.85f), style = Stroke(width = 2.dp.toPx()))

            // % vol Hauptkurve (Kupfer-Amber)
            val abvPath = Path()
            var started = false
            samples.forEachIndexed { idx, pt ->
                val v = pt.abv ?: return@forEachIndexed
                val x = w * idx / (samples.size - 1).coerceAtLeast(1)
                val y = h - (v.coerceIn(0f, maxAbv) / maxAbv) * h
                if (!started) {
                    abvPath.moveTo(x, y)
                    started = true
                } else {
                    abvPath.lineTo(x, y)
                }
            }
            if (started) {
                drawPath(
                    abvPath,
                    color = BeerBotColors.CopperAmber,
                    style = Stroke(width = 3.dp.toPx(), cap = StrokeCap.Round),
                )
            }

            // Touch-Fadenkreuz
            if (scrubFraction != null) {
                val sx = w * selectedIdx / (samples.size - 1).coerceAtLeast(1)
                drawLine(
                    color = BeerBotColors.TextSecondary,
                    start = Offset(sx, 0f),
                    end = Offset(sx, h),
                    strokeWidth = 1.dp.toPx(),
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(6f, 6f), 0f),
                )
                focusSample.abv?.let { v ->
                    val sy = h - (v.coerceIn(0f, maxAbv) / maxAbv) * h
                    drawCircle(color = BeerBotColors.CopperAmber, radius = 5.dp.toPx(), center = Offset(sx, sy))
                }
            }
        }

        // Legende unter dem Graphen
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 6.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text("━ Alkohol (% vol, Skala 0–75 %)", color = BeerBotColors.CopperAmber, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
            Text("━ Leistung (0–800 W)", color = BeerBotColors.EmeraldRun, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
            Text("┅ 15 % Stopp", color = BeerBotColors.CoralFault, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
        }
    }
}
