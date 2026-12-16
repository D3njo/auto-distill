package de.destille.auslauf.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object BeerBotColors {
    val BgCanvas = Color(0xFF0B0E13)
    val BrickSurface = Color(0xFF141922)
    val BrickElevated = Color(0xFF1C2330)
    val BrickBorder = Color(0xFF253042)
    val BrickBorderSubtle = Color(0xFF1D2634)

    val CopperAmber = Color(0xFFE59A3C)
    val CopperSoft = Color(0xFF2D2012)
    val EmeraldRun = Color(0xFF22C55E)
    val EmeraldSoft = Color(0xFF102A1E)
    val CoolCyan = Color(0xFF38BDF8)
    val CyanSoft = Color(0xFF102536)
    val CoralFault = Color(0xFFEF4444)
    val CoralSoft = Color(0xFF2E1418)
    val WarnGold = Color(0xFFF59E0B)

    val TextPrimary = Color(0xFFF1F5F9)
    val TextSecondary = Color(0xFF94A3B8)
    val TextDim = Color(0xFF64748B)
}

private val BeerBotColorScheme = darkColorScheme(
    primary = BeerBotColors.CopperAmber,
    onPrimary = Color(0xFF161008),
    secondary = BeerBotColors.EmeraldRun,
    tertiary = BeerBotColors.CoolCyan,
    background = BeerBotColors.BgCanvas,
    surface = BeerBotColors.BrickSurface,
    surfaceVariant = BeerBotColors.BrickElevated,
    onBackground = BeerBotColors.TextPrimary,
    onSurface = BeerBotColors.TextPrimary,
    error = BeerBotColors.CoralFault,
)

private val TabularTypography = Typography(
    headlineLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 32.sp,
        fontFeatureSettings = "tnum",
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        fontFeatureSettings = "tnum",
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        fontFeatureSettings = "tnum",
    ),
    labelSmall = TextStyle(
        fontFamily = FontFamily.Monospace,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        fontFeatureSettings = "tnum",
    ),
)

@Composable
fun BeerBotTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = BeerBotColorScheme,
        typography = TabularTypography,
        content = content,
    )
}

fun formatDuration(seconds: Int): String {
    val s = seconds.coerceAtLeast(0)
    val h = s / 3600
    val m = (s % 3600) / 60
    val sec = s % 60
    return if (h > 0) "%d:%02d:%02d".format(h, m, sec) else "%02d:%02d".format(m, sec)
}
