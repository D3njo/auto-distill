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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.destille.auslauf.components.BeerBotBrick
import de.destille.auslauf.components.DualHistoryChart
import de.destille.auslauf.model.DestilleViewModel
import de.destille.auslauf.theme.BeerBotColors

@Composable
fun HistoryScreen(vm: DestilleViewModel) {
    var windowLimit by remember { mutableIntStateOf(1800) } // 300 = 5 Min, 1800 = 30 Min, 3600 = Gesamt
    val all = vm.samples.toList()
    val windowed = if (all.size > windowLimit) all.takeLast(windowLimit) else all

    val abvValues = windowed.mapNotNull { it.abv }
    val peakAbv = abvValues.maxOrNull()
    val minAbv = abvValues.minOrNull()
    val avgWatts = if (windowed.isNotEmpty()) windowed.map { it.watts }.average().toInt() else 0

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BeerBotBrick {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        "DESTILLATIONS-KURVE",
                        color = BeerBotColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                    Text(
                        "Finger ziehen zum exakten Ablesen einzelner Messpunkte",
                        color = BeerBotColors.TextDim,
                        fontSize = 11.sp,
                    )
                }
            }

            Spacer(Modifier.height(10.dp))

            // Zeitraum-Pills
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(300 to "5 Min", 1800 to "30 Min", 3600 to "Gesamt").forEach { (limit, label) ->
                        val active = windowLimit == limit
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(50))
                                .background(if (active) BeerBotColors.CopperAmber else BeerBotColors.BrickElevated)
                                .border(
                                    1.dp,
                                    if (active) BeerBotColors.CopperAmber else BeerBotColors.BrickBorder,
                                    RoundedCornerShape(50),
                                )
                                .clickable { windowLimit = limit }
                                .padding(horizontal = 12.dp, vertical = 5.dp),
                        ) {
                            Text(
                                label,
                                color = if (active) BeerBotColors.BgCanvas else BeerBotColors.TextPrimary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                                fontFamily = FontFamily.Monospace,
                            )
                        }
                    }
                }

                if (all.isNotEmpty()) {
                    Text(
                        "Leeren",
                        color = BeerBotColors.TextSecondary,
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        modifier = Modifier
                            .clip(RoundedCornerShape(6.dp))
                            .clickable { vm.clearHistory() }
                            .padding(horizontal = 8.dp, vertical = 4.dp),
                    )
                }
            }

            Spacer(Modifier.height(12.dp))
            DualHistoryChart(samples = windowed, height = 260.dp, interactive = true)
        }

        // Statistik-Reihe
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text("SPITZE", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                Text(
                    peakAbv?.let { "%.1f %%".format(it) } ?: "—",
                    color = BeerBotColors.CopperAmber,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text("MINIMUM", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                Text(
                    minAbv?.let { "%.1f %%".format(it) } ?: "—",
                    color = BeerBotColors.CoolCyan,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text("Ø LEISTUNG", color = BeerBotColors.TextDim, fontSize = 10.sp, fontFamily = FontFamily.Monospace)
                Text(
                    "$avgWatts W",
                    color = BeerBotColors.EmeraldRun,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        // Leistungsstufen-Referenzkachel
        BeerBotBrick {
            Text(
                "AUTOMATISCHE LEISTUNGSKURVE (VEVOR 800 W)",
                color = BeerBotColors.TextSecondary,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Spacer(Modifier.height(8.dp))
            listOf(
                "Aufheizen (bis Becher voll & Temp stabil)" to "800 W (100 %)",
                "Mittellauf > 50,0 % vol" to "480 W (60 %)",
                "Übergang 30,0 – 50,0 % vol" to "360 W (45 %)",
                "Feinlauf 15,1 – 29,9 % vol" to "240 W (30 %)",
                "Abschaltschwelle ≤ 15,0 % vol (30s Median)" to "0 W + Relais AUS",
            ).forEach { (stage, power) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(stage, color = BeerBotColors.TextSecondary, fontSize = 12.sp)
                    Text(
                        power,
                        color = if (power.startsWith("0 W")) BeerBotColors.CoralFault else BeerBotColors.TextPrimary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                }
            }
        }
    }
}
