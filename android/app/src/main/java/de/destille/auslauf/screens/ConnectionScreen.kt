package de.destille.auslauf.screens

import android.content.Context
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
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.destille.auslauf.components.BeerBotBrick
import de.destille.auslauf.model.DestilleViewModel
import de.destille.auslauf.model.LinkMode
import de.destille.auslauf.theme.BeerBotColors

@Composable
fun ConnectionScreen(
    vm: DestilleViewModel,
    context: Context,
    onRequestBlePermissions: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 6.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Aktueller Verbindungsstatus
        BeerBotBrick {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        "AKTIVE VERBINDUNG",
                        color = BeerBotColors.TextDim,
                        fontSize = 10.sp,
                        fontFamily = FontFamily.Monospace,
                    )
                    Text(
                        vm.linkLabel,
                        color = BeerBotColors.TextPrimary,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
                if (vm.linkMode != LinkMode.DISCONNECTED) {
                    ConnectButton("Trennen", BeerBotColors.CoralFault) { vm.disconnectAll() }
                }
            }
        }

        // 1. Bluetooth Low Energy (BLE)
        BeerBotBrick {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        "1 · BLUETOOTH LOW ENERGY (DIREKT)",
                        color = BeerBotColors.CopperAmber,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                    Text(
                        "Koppelt ohne WLAN-Wechsel direkt mit ESP32-S3 'Destille'",
                        color = BeerBotColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }
                ConnectButton(
                    label = if (vm.scanningBle) "Stopp" else "BLE suchen",
                    accent = BeerBotColors.CopperAmber,
                ) {
                    if (vm.scanningBle) {
                        vm.stopBleScan()
                    } else if (vm.hasBlePermissions(context)) {
                        vm.startBleScan(context, autoConnectDestille = true)
                    } else {
                        onRequestBlePermissions()
                    }
                }
            }

            if (vm.bleDevices.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                vm.bleDevices.forEach { cand ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 4.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(BeerBotColors.BrickElevated)
                            .border(
                                1.dp,
                                if (cand.isDestille) BeerBotColors.EmeraldRun else BeerBotColors.BrickBorder,
                                RoundedCornerShape(10.dp),
                            )
                            .clickable { vm.connectBleDevice(context, cand) }
                            .padding(horizontal = 12.dp, vertical = 9.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column {
                            Text(
                                cand.name,
                                color = BeerBotColors.TextPrimary,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                cand.address,
                                color = BeerBotColors.TextDim,
                                fontSize = 10.sp,
                                fontFamily = FontFamily.Monospace,
                            )
                        }
                        Text(
                            "${cand.rssi} dBm · Verbinden →",
                            color = if (cand.isDestille) BeerBotColors.EmeraldRun else BeerBotColors.CopperAmber,
                            fontSize = 11.sp,
                            fontFamily = FontFamily.Monospace,
                        )
                    }
                }
            }
        }

        // 2. WLAN WebSocket (Access Point 192.168.4.1 oder Heimnetz destille.local)
        BeerBotBrick {
            Text(
                "2 · WLAN WEBSOCKET (PORT 81)",
                color = BeerBotColors.CoolCyan,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                "Direkt-WLAN des Reglers: SSID 'Destille', Passwort 'auslauf-800' → 192.168.4.1",
                color = BeerBotColors.TextSecondary,
                fontSize = 12.sp,
            )
            Spacer(Modifier.height(10.dp))

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                ConnectButton("AP 192.168.4.1", BeerBotColors.CoolCyan) {
                    vm.connectWifi("192.168.4.1")
                }
                ConnectButton("destille.local", BeerBotColors.EmeraldRun) {
                    vm.connectWifi("destille.local")
                }
            }

            Spacer(Modifier.height(8.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = vm.host,
                    onValueChange = { vm.host = it },
                    label = { Text("IP / Hostname") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                ConnectButton("Verbinden", BeerBotColors.CoolCyan) {
                    vm.connectWifi(vm.host)
                }
            }
        }

        // 3. Heim-WLAN auf dem ESP32-S3 hinterlegen
        BeerBotBrick {
            Text(
                "3 · HEIM-WLAN IM REGLER SPEICHERN",
                color = BeerBotColors.TextSecondary,
                fontSize = 11.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = FontFamily.Monospace,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                "Der eigene Notfall-Access-Point 'Destille' bleibt parallel immer aktiv.",
                color = BeerBotColors.TextDim,
                fontSize = 11.sp,
            )
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(
                value = vm.ssid,
                onValueChange = { vm.ssid = it },
                label = { Text("Router-SSID (2,4 GHz)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(6.dp))
            OutlinedTextField(
                value = vm.wifiPass,
                onValueChange = { vm.wifiPass = it },
                label = { Text("WLAN-Passwort") },
                singleLine = true,
                visualTransformation = PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth(),
            )
            Spacer(Modifier.height(10.dp))
            ConnectButton("Im ESP32 speichern", BeerBotColors.EmeraldRun) {
                if (vm.ssid.isNotBlank()) {
                    vm.send("wlan", mapOf("ssid" to vm.ssid.trim(), "pass" to vm.wifiPass))
                }
            }
        }

        // 4. Interaktiver Demo-Simulator
        BeerBotBrick(
            borderColor = if (vm.linkMode == LinkMode.DEMO) BeerBotColors.CopperAmber else BeerBotColors.BrickBorder,
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        "VEVOR 800 W DEMO-SIMULATOR",
                        color = BeerBotColors.CopperAmber,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = FontFamily.Monospace,
                    )
                    Text(
                        "Simuliert Aufheizen, Leistungsstufen (480/360/240 W) und die automatische 15,0-%-Abschaltung ohne angeschlossene Hardware.",
                        color = BeerBotColors.TextSecondary,
                        fontSize = 12.sp,
                    )
                }
                Spacer(Modifier.padding(4.dp))
                ConnectButton(
                    label = if (vm.linkMode == LinkMode.DEMO) "Demo beenden" else "Demo aktivieren",
                    accent = BeerBotColors.CopperAmber,
                ) {
                    if (vm.linkMode == LinkMode.DEMO) vm.disconnectAll() else vm.startDemo()
                }
            }
        }
    }
}

@Composable
private fun ConnectButton(
    label: String,
    accent: androidx.compose.ui.graphics.Color,
    onClick: () -> Unit,
) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(10.dp))
            .background(accent.copy(alpha = 0.16f))
            .border(1.dp, accent.copy(alpha = 0.7f), RoundedCornerShape(10.dp))
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 9.dp),
    ) {
        Text(
            label,
            color = accent,
            fontSize = 12.sp,
            fontWeight = FontWeight.Bold,
            fontFamily = FontFamily.Monospace,
        )
    }
}
