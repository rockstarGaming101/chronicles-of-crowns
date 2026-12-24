package com.chronicleofcrowns.game.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object ChronicleColors {
    val BgObsidian = Color(0xFF140F0B)
    val BgPanel = Color(0xFF1E1610)
    val BgPanelElevated = Color(0xFF281D15)
    val BgParchment = Color(0xFFF3E6C9)
    val BgParchmentDark = Color(0xFFE3D0A8)
    val GoldBright = Color(0xFFE8BF68)
    val GoldRich = Color(0xFFC89B3C)
    val GoldMuted = Color(0xFF8C6B2A)
    val GoldBorder = Color(0xFF5A4424)
    val Crimson = Color(0xFF9E2B20)
    val CrimsonDark = Color(0xFF5E1913)
    val CrimsonBright = Color(0xFFD64B3A)
    val Emerald = Color(0xFF3E8C5B)
    val Sapphire = Color(0xFF3F6FA8)
    val Amethyst = Color(0xFF8C469E)
    val TextIvory = Color(0xFFF7EBD2)
    val TextWarmMuted = Color(0xFFBFA986)
    val TextDarkInk = Color(0xFF2A1D12)
}

private val ChronicleColorScheme = darkColorScheme(
    primary = ChronicleColors.GoldRich,
    onPrimary = ChronicleColors.BgObsidian,
    secondary = ChronicleColors.Crimson,
    onSecondary = ChronicleColors.TextIvory,
    tertiary = ChronicleColors.Sapphire,
    background = ChronicleColors.BgObsidian,
    onBackground = ChronicleColors.TextIvory,
    surface = ChronicleColors.BgPanel,
    onSurface = ChronicleColors.TextIvory,
    surfaceVariant = ChronicleColors.BgPanelElevated,
    onSurfaceVariant = ChronicleColors.TextWarmMuted,
    outline = ChronicleColors.GoldBorder,
    error = ChronicleColors.CrimsonBright
)

val ChronicleTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 26.sp,
        lineHeight = 32.sp,
        color = ChronicleColors.GoldBright
    ),
    headlineSmall = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
        lineHeight = 26.sp,
        color = ChronicleColors.TextIvory
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 20.sp,
        color = ChronicleColors.GoldBright
    ),
    titleSmall = TextStyle(
        fontFamily = FontFamily.Serif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp,
        color = ChronicleColors.TextIvory
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 18.sp,
        color = ChronicleColors.TextIvory
    ),
    bodySmall = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 11.sp,
        lineHeight = 15.sp,
        color = ChronicleColors.TextWarmMuted
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp,
        color = ChronicleColors.GoldBright
    )
)

val CardBorder = BorderStroke(1.dp, ChronicleColors.GoldBorder)
val CardShape = RoundedCornerShape(10.dp)

@Composable
fun ChronicleTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = ChronicleColorScheme,
        typography = ChronicleTypography,
        content = content
    )
}
