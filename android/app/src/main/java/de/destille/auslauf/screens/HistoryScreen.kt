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
                        "Destillationskurve",
                        color = BeerBotColors.TextPrimary,
                        fontSize = 14.sp,
                        fontWeight = FontWeight.Bold,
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
                                color = if (active) BeerBotColors.OnAction else BeerBotColors.TextPrimary,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }

                if (all.isNotEmpty()) {
                    Text(
                        "Leeren",
                        color = BeerBotColors.TextSecondary,
                        fontSize = 11.sp,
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
                Text("Spitze", color = BeerBotColors.TextDim, fontSize = 10.sp)
                Text(
                    peakAbv?.let { "%.1f %%".format(it) } ?: "—",
                    color = BeerBotColors.BrandOrange,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text("Minimum", color = BeerBotColors.TextDim, fontSize = 10.sp)
                Text(
                    minAbv?.let { "%.1f %%".format(it) } ?: "—",
                    color = BeerBotColors.TextPrimary,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
            BeerBotBrick(modifier = Modifier.weight(1f), padding = 13.dp) {
                Text("Ø Leistung", color = BeerBotColors.TextDim, fontSize = 10.sp)
                Text(
                    "$avgWatts W",
                    color = BeerBotColors.ActionBlue,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        // Leistungsstufen-Referenzkachel
        BeerBotBrick {
            Text(
                "Automatische Leistungskurve",
                color = BeerBotColors.TextSecondary,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.height(8.dp))
            listOf(
                "Aufheizen (bis Becher voll und Temperatur stabil)" to "800 W",
                "Über 55 % vol" to "280 W (Soll ~300 W)",
                "25–55 % vol" to "400 W (Soll ~380 W)",
                "15–25 % vol" to "480 W (Soll ~500 W)",
                "Abschaltschwelle ≤ 15,0 % vol (30 s Median)" to "0 W + Relais aus",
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
                    )
                }
            }
        }
    }
}
