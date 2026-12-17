package de.destille.auslauf.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object BeerBotColors {
    val BgCanvas = Color(0xFFF4F6F8)
    val BrickSurface = Color(0xFFFFFFFF)
    val BrickElevated = Color(0xFFF4F6F8)
    val BrickBorder = Color(0xFFE6E8EC)
    val BrickBorderSubtle = Color(0xFFE6E8EC)

    val ActionBlue = Color(0xFF2F80ED)
    val ActionBlueSoft = Color(0xFFE8F2FC)
    val BrandOrange = Color(0xFFF5A623)
    val BrandOrangeSoft = Color(0xFFFFF6E8)
    val OnAction = Color(0xFFFFFFFF)

    // Aktionen und Auswahl. Diagramm-%-vol nutzt BrandOrange.
    val CopperAmber = ActionBlue
    val CopperSoft = ActionBlueSoft

    val EmeraldRun = Color(0xFF2EAD67)
    val EmeraldSoft = Color(0xFFE7F6EE)
    val CoolCyan = Color(0xFF2F80ED)
    val CyanSoft = Color(0xFFE8F2FC)
    val CoralFault = Color(0xFFE24B4B)
    val CoralSoft = Color(0xFFFDECEC)
    val WarnGold = Color(0xFFC47D09)

    val TextPrimary = Color(0xFF1B2430)
    val TextSecondary = Color(0xFF5C6B7A)
    val TextDim = Color(0xFF8A97A6)
}

private val BeerBotColorScheme = lightColorScheme(
    primary = BeerBotColors.ActionBlue,
    onPrimary = BeerBotColors.OnAction,
    secondary = BeerBotColors.EmeraldRun,
    tertiary = BeerBotColors.BrandOrange,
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
        fontFamily = FontFamily.SansSerif,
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
