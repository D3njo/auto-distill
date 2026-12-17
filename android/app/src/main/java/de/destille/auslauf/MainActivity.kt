package de.destille.auslauf

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import de.destille.auslauf.components.StatusHeaderBar
import de.destille.auslauf.model.DestilleViewModel
import de.destille.auslauf.screens.CalibrationScreen
import de.destille.auslauf.screens.CockpitScreen
import de.destille.auslauf.screens.ConnectionScreen
import de.destille.auslauf.screens.HistoryScreen
import de.destille.auslauf.theme.BeerBotColors
import de.destille.auslauf.theme.BeerBotTheme

private enum class AppTab(val label: String, val glyph: String) {
    COCKPIT("Cockpit", "◉"),
    HISTORY("Verlauf", "∿"),
    CALIBRATION("Kalibrierung", "⚖"),
    CONNECTION("Verbindung", "⇄"),
}

class MainActivity : ComponentActivity() {
    private val viewModel: DestilleViewModel by viewModels()
    private var startScanOnGrant = false

    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { result ->
        if (startScanOnGrant && result.values.isNotEmpty() && result.values.all { it }) {
            startScanOnGrant = false
            viewModel.startBleScan(this, autoConnectDestille = true)
        } else {
            startScanOnGrant = false
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.light(
                BeerBotColors.BgCanvas.toArgb(),
                BeerBotColors.TextPrimary.toArgb(),
            ),
            navigationBarStyle = SystemBarStyle.light(
                BeerBotColors.BrickSurface.toArgb(),
                BeerBotColors.TextPrimary.toArgb(),
            ),
        )
        requestBlePermissions(autoScan = false)

        setContent {
            BeerBotTheme {
                Surface(modifier = Modifier.fillMaxSize(), color = BeerBotColors.BgCanvas) {
                    BeerBotAppShell(
                        vm = viewModel,
                        activity = this,
                        onRequestPermissions = { requestBlePermissions(autoScan = true) },
                    )
                }
            }
        }
    }

    private fun requestBlePermissions(autoScan: Boolean) {
        startScanOnGrant = autoScan
        val perms = if (Build.VERSION.SDK_INT >= 31) {
            arrayOf(Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            arrayOf(Manifest.permission.BLUETOOTH, Manifest.permission.ACCESS_FINE_LOCATION)
        }
        permissionLauncher.launch(perms)
    }
}

@Composable
private fun BeerBotAppShell(
    vm: DestilleViewModel,
    activity: ComponentActivity,
    onRequestPermissions: () -> Unit,
) {
    var activeTab by rememberSaveable { mutableStateOf(AppTab.COCKPIT) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BeerBotColors.BgCanvas)
            .statusBarsPadding(),
    ) {
        StatusHeaderBar(
            linkMode = vm.linkMode,
            linkLabel = vm.linkLabel,
            relayClosed = vm.telemetry.relay,
            onConnectionTap = { activeTab = AppTab.CONNECTION },
        )

        Box(modifier = Modifier.weight(1f)) {
            when (activeTab) {
                AppTab.COCKPIT -> CockpitScreen(
                    vm = vm,
                    onOpenHistory = { activeTab = AppTab.HISTORY },
                    onOpenConnection = { activeTab = AppTab.CONNECTION },
                )
                AppTab.HISTORY -> HistoryScreen(vm = vm)
                AppTab.CALIBRATION -> CalibrationScreen(vm = vm)
                AppTab.CONNECTION -> ConnectionScreen(
                    vm = vm,
                    context = activity,
                    onRequestBlePermissions = onRequestPermissions,
                )
            }
        }

        // BeerBot-Brick Bottom Navigation Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(BeerBotColors.BrickSurface)
                .border(1.dp, BeerBotColors.BrickBorder)
                .navigationBarsPadding()
                .padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceEvenly,
        ) {
            AppTab.entries.forEach { tab ->
                val selected = activeTab == tab
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(12.dp))
                        .background(if (selected) BeerBotColors.ActionBlueSoft else BeerBotColors.BrickSurface)
                        .clickable { activeTab = tab }
                        .padding(vertical = 7.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        tab.glyph,
                        color = if (selected) BeerBotColors.ActionBlue else BeerBotColors.TextDim,
                        fontSize = 15.sp,
                    )
                    Text(
                        tab.label,
                        color = if (selected) BeerBotColors.ActionBlue else BeerBotColors.TextSecondary,
                        fontSize = 11.sp,
                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                    )
                }
            }
        }
    }
}
