package de.destille.auslauf.screens

import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.destille.auslauf.components.BeerBotBrick
import de.destille.auslauf.model.DestilleViewModel
import de.destille.auslauf.theme.BeerBotColors

@Composable
fun CalibrationScreen(vm: DestilleViewModel) {
    val cal = vm.calibration
    val tele = vm.telemetry
    val jitter = vm.rawJitter
    val isStable = jitter != null && jitter < 350L

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Live-Sensor- & Rückmeldungs-Brick
        BeerBotBrick(
            borderColor = if (cal.calibrated) BeerBotColors.EmeraldRun else BeerBotColors.CopperAmber,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        "KALIBRIER-ASSISTENT",
                        color = BeerBotColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                    Text(
                        if (cal.calibrated) "Kennlinie vollständig & scharfgeschaltet" else "Geführte 4-Schritt-Einmessung am Auslaufbecher",
                        color = if (cal.calibrated) BeerBotColors.EmeraldRun else BeerBotColors.TextSecondary,
                        fontSize = 11.sp,
                    )
                }
                ActionChip("Aktualisieren") { vm.send("show") }
            }

            Spacer(Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column {
                    Text("ROHWERT HX711", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                    Text(
                        tele.raw?.toString() ?: "—",
                        color = BeerBotColors.TextPrimary,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                }
                Column {
                    Text("STABILITÄT", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                    Text(
                        when {
                            jitter == null -> "Warte …"
                            isStable -> "RUHIG (±$jitter)"
                            else -> "SCHWANKT (±$jitter)"
                        },
                        color = if (isStable) BeerBotColors.EmeraldRun else BeerBotColors.WarnGold,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                }
                Column(horizontalAlignment = Alignment.End) {
                    Text("BECHER-TEMP", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                    Text(
                        tele.temp?.let { "%.1f °C".format(it) } ?: "—",
                        color = BeerBotColors.CoolCyan,
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                }
            }

            if (cal.lastAck.isNotBlank()) {
                Spacer(Modifier.height(8.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(BeerBotColors.BrickElevated)
                        .padding(horizontal = 10.dp, vertical = 7.dp),
                ) {
                    Text(
                        "Regler: ${cal.lastAck}",
                        color = BeerBotColors.CopperAmber,
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                    )
                }
            }
        }

        // Schritt 1 & 2: Luftwert & Wasserwert
        BeerBotBrick {
            Text(
                "SCHRITT 1 & 2 · LUFT- UND WASSER-REFERENZ",
                color = BeerBotColors.CopperAmber,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                "1. Trockenen Glassenkkörper frei im leeren Überlaufbecher hängen lassen → 'Luft speichern'.\n" +
                    "2. Becher mit destilliertem Wasser (~20 °C) bis zum Überlauf füllen, Luftblasen abklopfen → 'Wasser speichern'.",
                color = BeerBotColors.TextSecondary,
                fontSize = 12.sp,
            )
            Spacer(Modifier.height(10.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                WizardButton(
                    modifier = Modifier.weight(1f),
                    title = "1. Luft speichern",
                    subtitle = cal.air?.let { "Gespeichert: $it" } ?: "Noch offen",
                    accent = BeerBotColors.CopperAmber,
                ) { vm.send("air") }

                WizardButton(
                    modifier = Modifier.weight(1f),
                    title = "2. Wasser speichern",
                    subtitle = cal.water?.let { "Gespeichert: $it" } ?: "Noch offen",
                    accent = BeerBotColors.CoolCyan,
                ) { vm.send("water") }
            }
        }

        // Schritt 3: Stützstellen 0–60 % vol + Kennlinien-Vorschau
        BeerBotBrick {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    "SCHRITT 3 · STÜTZSTELLEN (INKL. 15,0 % PRÜFPUNKT)",
                    color = BeerBotColors.CopperAmber,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = FontFamily.Monospace,
                    modifier = Modifier.weight(1f),
                )
                if (cal.points.isNotEmpty()) {
                    ActionChip("Punkte löschen") { vm.send("clear") }
                }
            }
            Spacer(Modifier.height(6.dp))
            Text(
                "Prüflösung (mit Alkoholmeter bei 20 °C gemessen, z. B. 0 %, 15 %, 30 %, 45 %, 60 % vol) einfüllen, warten bis die Anzeige 'RUHIG' zeigt, und Stützstelle übernehmen.",
                color = BeerBotColors.TextSecondary,
                fontSize = 12.sp,
            )
            Spacer(Modifier.height(8.dp))

            // Schnellwahl-Chips für typische Stützstellen
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("0.0", "15.0", "30.0", "45.0", "60.0").forEach { preset ->
                    ActionChip("$preset %") { vm.pointAbvInput = preset }
                }
            }

            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = vm.pointAbvInput,
                    onValueChange = { vm.pointAbvInput = it },
                    label = { Text("Referenzwert (% vol)") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                    modifier = Modifier.weight(1f),
                )
                WizardButton(
                    modifier = Modifier.weight(1f),
                    title = "Punkt übernehmen",
                    subtitle = "Aktuelle Dichte zuordnen",
                    accent = BeerBotColors.CopperAmber,
                ) {
                    vm.pointAbvInput.replace(',', '.').toFloatOrNull()?.let { abv ->
                        vm.send("point", mapOf("abv" to abv))
                    }
                }
            }

            // Kennlinien-Kurvenvorschau wenn Punkte vorhanden
            if (cal.points.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                Canvas(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(92.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(BeerBotColors.BgCanvas)
                        .border(1.dp, BeerBotColors.BrickBorderSubtle, RoundedCornerShape(10.dp))
                        .padding(12.dp),
                ) {
                    val minD = 0.89f
                    val maxD = 1.002f
                    val path = Path()
                    cal.points.forEachIndexed { i, p ->
                        val x = ((p.density - minD) / (maxD - minD)).coerceIn(0f, 1f) * size.width
                        val y = size.height - (p.abv.coerceIn(0f, 70f) / 70f) * size.height
                        if (i == 0) path.moveTo(x, y) else path.lineTo(x, y)
                        drawCircle(BeerBotColors.CopperAmber, radius = 4.dp.toPx(), center = Offset(x, y))
                    }
                    if (cal.points.size >= 2) {
                        drawPath(path, BeerBotColors.CopperAmber, style = Stroke(width = 2.dp.toPx(), cap = StrokeCap.Round))
                    }
                }

                Spacer(Modifier.height(6.dp))
                cal.points.forEach { pt ->
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text("%.4f g/cm³".format(pt.density), color = BeerBotColors.TextSecondary, fontSize = 11.sp, fontFamily = FontFamily.Monospace)
                        Text("→  %.1f %% vol".format(pt.abv), color = BeerBotColors.TextPrimary, fontSize = 11.sp, fontWeight = FontWeight.Bold, fontFamily = FontFamily.Monospace)
                    }
                }
            }
        }

        // Schritt 4: Prüfen, 2s-Relais-Selbsttest & Scharfschalten
        BeerBotBrick {
            Text(
                "SCHRITT 4 · PRÜFUNG & SCHARFSCHALTEN",
                color = BeerBotColors.EmeraldRun,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Spacer(Modifier.height(6.dp))
            if (cal.issues.isNotEmpty()) {
                cal.issues.forEach { issue ->
                    Text("• $issue", color = BeerBotColors.WarnGold, fontSize = 12.sp)
                }
                Spacer(Modifier.height(8.dp))
            }
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                WizardButton(
                    modifier = Modifier.weight(1f),
                    title = "Scharfschalten",
                    subtitle = "Heizung freigeben",
                    accent = BeerBotColors.EmeraldRun,
                ) { vm.send("arm") }

                WizardButton(
                    modifier = Modifier.weight(1f),
                    title = "Sperren",
                    subtitle = "Freigabe entziehen",
                    accent = BeerBotColors.CoralFault,
                ) { vm.send("disarm") }

                WizardButton(
                    modifier = Modifier.weight(1f),
                    title = "Test-Stufen",
                    subtitle = "30→60→100→0 %",
                    accent = BeerBotColors.CoolCyan,
                ) { vm.send("test") }
            }
        }
    }
}

@Composable
private fun ActionChip(label: String, onClick: () -> Unit) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(50))
            .background(BeerBotColors.BrickElevated)
            .border(1.dp, BeerBotColors.BrickBorder, RoundedCornerShape(50))
            .clickable { onClick() }
            .padding(horizontal = 10.dp, vertical = 5.dp),
    ) {
        Text(
            label,
            color = BeerBotColors.TextPrimary,
            fontSize = 11.sp,
            fontFamily = FontFamily.Monospace,
        )
    }
}

@Composable
private fun WizardButton(
    modifier: Modifier = Modifier,
    title: String,
    subtitle: String,
    accent: androidx.compose.ui.graphics.Color,
    onClick: () -> Unit,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(accent.copy(alpha = 0.14f))
            .border(1.dp, accent.copy(alpha = 0.65f), RoundedCornerShape(12.dp))
            .clickable { onClick() }
            .padding(horizontal = 10.dp, vertical = 10.dp),
    ) {
        Text(
            title,
            color = accent,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace,
        )
        Text(
            subtitle,
            color = BeerBotColors.TextSecondary,
            fontSize = 10.sp,
        )
    }
}
