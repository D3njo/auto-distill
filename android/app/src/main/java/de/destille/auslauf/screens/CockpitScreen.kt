package de.destille.auslauf.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.destille.auslauf.components.BeerBotBrick
import de.destille.auslauf.components.DualHistoryChart
import de.destille.auslauf.components.HeroAbvBrick
import de.destille.auslauf.components.HoldToStartControlBar
import de.destille.auslauf.model.DestilleViewModel
import de.destille.auslauf.model.LinkMode
import de.destille.auslauf.theme.BeerBotColors

@Composable
fun CockpitScreen(
    vm: DestilleViewModel,
    onOpenHistory: () -> Unit,
    onOpenConnection: () -> Unit,
) {
    val tele = vm.telemetry
    val dutyRatio = (tele.watts.coerceIn(0, 800) / 800f)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Wenn kein Regler verbunden ist: Ein-Klick-Banner für Verbindung oder Live-Demo
        if (vm.linkMode == LinkMode.DISCONNECTED) {
            BeerBotBrick(
                borderColor = BeerBotColors.CopperAmber.copy(alpha = 0.6f),
                bgColor = BeerBotColors.CopperSoft,
                padding = 14.dp,
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            "Noch kein ESP32-Regler gekoppelt",
                            color = BeerBotColors.TextPrimary,
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            "Verbinde per BLE/WLAN oder starte den VEVOR-Simulator.",
                            color = BeerBotColors.TextSecondary,
                            fontSize = 11.sp,
                        )
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(9.dp))
                                .background(BeerBotColors.CopperAmber)
                                .clickable { vm.startDemo() }
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                        ) {
                            Text(
                                "Demo starten",
                                color = BeerBotColors.BgCanvas,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                fontFamily = FontFamily.Monospace,
                            )
                        }
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(9.dp))
                                .background(BeerBotColors.BrickSurface)
                                .border(1.dp, BeerBotColors.BrickBorder, RoundedCornerShape(9.dp))
                                .clickable { onOpenConnection() }
                                .padding(horizontal = 10.dp, vertical = 7.dp),
                        ) {
                            Text(
                                "Koppeln",
                                color = BeerBotColors.TextPrimary,
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace,
                            )
                        }
                    }
                }
            }
        }

        // 1. Hero-Brick (% vol Radialbogen)
        HeroAbvBrick(telemetry = tele)

        // 2. Dreier-Metrik-Reihe (Heizleistung + 2s-SSR-Balken, Auslauftemperatur, Sicherheitskette)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text(
                    "HEIZLEISTUNG",
                    color = BeerBotColors.TextDim,
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace,
                )
                Spacer(Modifier.height(4.dp))
                Text(
                    "${tele.watts} W",
                    color = if (tele.watts > 0) BeerBotColors.EmeraldRun else BeerBotColors.TextPrimary,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Spacer(Modifier.height(6.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(RoundedCornerShape(50))
                        .background(BeerBotColors.BrickElevated),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth(dutyRatio)
                            .height(6.dp)
                            .background(BeerBotColors.EmeraldRun),
                    )
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    "2s SSR: ${(dutyRatio * 100).toInt()} %",
                    color = BeerBotColors.TextSecondary,
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }

            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text(
                    "AUSLAUF-TEMP",
                    color = BeerBotColors.TextDim,
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace,
                )
                Spacer(Modifier.height(4.dp))
                val tempHot = (tele.temp ?: 0f) >= 65f
                Text(
                    tele.temp?.let { "%.1f °C".format(it) } ?: "— °C",
                    color = if (tempHot) BeerBotColors.CoralFault else BeerBotColors.CoolCyan,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.ExtraBold,
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    if (tempHot) "WARNUNG >65 °C!" else "Wächter < 85 °C OK",
                    color = if (tempHot) BeerBotColors.CoralFault else BeerBotColors.TextSecondary,
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace,
                )
                Text(
                    "Lüfter: Dauer-230V",
                    color = BeerBotColors.TextDim,
                    fontSize = 10.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
        }

        // 3. Sicherheits- & Sensorstatus-Brick
        BeerBotBrick(padding = 13.dp) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    Text("KENNLINIE", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                    Text(
                        if (vm.calibration.calibrated) "SCHARF (${vm.calibration.points.size} Pkt)" else "GESPERRT",
                        color = if (vm.calibration.calibrated) BeerBotColors.EmeraldRun else BeerBotColors.WarnGold,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("WÄGEZELLE (HX711)", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                    Text(
                        tele.raw?.toString() ?: "—",
                        color = BeerBotColors.TextPrimary,
                        fontSize = 12.sp,
                        fontFamily = FontFamily.Monospace,
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text("WATCHDOG", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                    Text(
                        "STWD100 · 1,6 s",
                        color = BeerBotColors.EmeraldRun,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                }
            }
        }

        // 4. Kompakte Live-Verlaufskachel (antippen öffnet großen Verlaufs-Tab)
        BeerBotBrick(
            modifier = Modifier.clickable { onOpenHistory() },
            padding = 14.dp,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    "LIVE-VERLAUF",
                    color = BeerBotColors.TextSecondary,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Monospace,
                )
                Text(
                    "Großansicht & Fadenkreuz →",
                    color = BeerBotColors.CopperAmber,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                )
            }
            Spacer(Modifier.height(8.dp))
            val recent = vm.samples.takeLast(180)
            DualHistoryChart(samples = recent, height = 148.dp, interactive = false)
        }

        // 5. Sichere 1s-Hold-to-Start & Stop/Quittieren Steuerung
        HoldToStartControlBar(
            state = tele.state,
            onStartConfirmed = { vm.send("start") },
            onStopPressed = { vm.send("stop") },
            onQuitLatched = { vm.send("quit") },
        )

        Spacer(Modifier.height(8.dp))
    }
}
