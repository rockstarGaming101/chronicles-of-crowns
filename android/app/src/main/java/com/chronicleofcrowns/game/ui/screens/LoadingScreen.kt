package com.chronicleofcrowns.game.ui.screens

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chronicleofcrowns.game.data.SeedRepository
import com.chronicleofcrowns.game.ui.theme.ChronicleColors
import kotlin.math.cos
import kotlin.math.sin

private val CHRONICLE_EPIGRAPHS = listOf(
    "\"Heavy lies the iron crown; heavier still the oaths of unruly dukes.\"",
    "\"By gavelkind a realm is shattered; by primogeniture an empire endures.\"",
    "\"Keep your demesne rich, your chancellor busy, and your spymaster close.\"",
    "\"A wise sovereign weighs every treaty twice and every sword thrice.\"",
    "\"Dynasties outlast kings—secure the line before winter takes the hall.\""
)

@Composable
fun LoadingScreen(
    headline: String,
    stageText: String,
    progress: Float,
    illustrationKey: String = "throne"
) {
    val context = LocalContext.current
    val artBmp = remember(illustrationKey) { SeedRepository.loadIllustrationBitmap(context, illustrationKey) }
    val quote = remember(headline) {
        CHRONICLE_EPIGRAPHS[(headline.hashCode().let { if (it < 0) -it else it }) % CHRONICLE_EPIGRAPHS.size]
    }

    // Lightweight GPU-friendly infinite animations; stopped completely when LoadingScreen unmounts
    val infinite = rememberInfiniteTransition(label = "chronicle_loading")
    val compassAngle by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 12000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "compass_spin"
    )
    val sealPulse by infinite.animateFloat(
        initialValue = 0.78f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1100, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "seal_pulse"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(ChronicleColors.BgObsidian)
    ) {
        // Subtle portrait manuscript backdrop
        if (artBmp != null) {
            Image(
                bitmap = artBmp,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxSize()
                    .alpha(0.28f)
            )
        }
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color(0xE8140F0B),
                            Color(0xC81A120C),
                            Color(0xF5140F0B)
                        )
                    )
                )
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 28.dp, vertical = 48.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween
        ) {
            // Top Title Crest
            Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    "CHRONICLE OF CROWNS",
                    style = MaterialTheme.typography.headlineMedium,
                    color = ChronicleColors.GoldBright,
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 2.sp,
                    textAlign = TextAlign.Center
                )
                Text(
                    "452 AD · 1066 AD · 298 AC · PORTRAIT EDITION",
                    fontSize = 10.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = ChronicleColors.TextWarmMuted,
                    letterSpacing = 1.8.sp
                )
            }

            // Animated Heraldic Compass Rose & Wax Seal
            Box(
                modifier = Modifier.size(168.dp),
                contentAlignment = Alignment.Center
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val center = Offset(size.width * 0.5f, size.height * 0.5f)
                    val outerR = size.minDimension * 0.46f
                    val innerR = size.minDimension * 0.34f

                    drawCircle(
                        color = ChronicleColors.GoldRich.copy(alpha = 0.25f * sealPulse),
                        radius = outerR,
                        center = center,
                        style = Stroke(width = 3f)
                    )
                    drawCircle(
                        color = ChronicleColors.GoldBright.copy(alpha = 0.55f),
                        radius = innerR,
                        center = center,
                        style = Stroke(width = 1.5f)
                    )

                    rotate(degrees = compassAngle, pivot = center) {
                        for (i in 0 until 8) {
                            val angle = Math.toRadians(i * 45.0)
                            val tipR = if (i % 2 == 0) outerR else outerR * 0.72f
                            val wingR = innerR * 0.46f
                            val leftA = Math.toRadians(i * 45.0 - 14.0)
                            val rightA = Math.toRadians(i * 45.0 + 14.0)
                            val p = Path().apply {
                                moveTo(center.x + (cos(angle) * tipR).toFloat(), center.y + (sin(angle) * tipR).toFloat())
                                lineTo(center.x + (cos(leftA) * wingR).toFloat(), center.y + (sin(leftA) * wingR).toFloat())
                                lineTo(center.x + (cos(rightA) * wingR).toFloat(), center.y + (sin(rightA) * wingR).toFloat())
                                close()
                            }
                            drawPath(
                                path = p,
                                color = if (i % 2 == 0) ChronicleColors.GoldBright.copy(alpha = 0.85f) else ChronicleColors.GoldRich.copy(alpha = 0.55f)
                            )
                        }
                    }

                    // Center crimson wax seal
                    drawCircle(
                        color = ChronicleColors.Crimson.copy(alpha = sealPulse),
                        radius = innerR * 0.56f,
                        center = center
                    )
                    drawCircle(
                        color = ChronicleColors.GoldBright,
                        radius = innerR * 0.56f,
                        center = center,
                        style = Stroke(width = 2.4f)
                    )
                    drawCircle(
                        color = ChronicleColors.GoldBright.copy(alpha = 0.7f),
                        radius = innerR * 0.42f,
                        center = center,
                        style = Stroke(width = 1.1f)
                    )
                }
                Text(
                    "I",
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    color = ChronicleColors.GoldBright,
                    modifier = Modifier.alpha(sealPulse)
                )
            }

            // Campaign Headline, Progress Bar & Epigraph
            Surface(
                shape = RoundedCornerShape(14.dp),
                color = ChronicleColors.BgPanel.copy(alpha = 0.92f),
                border = BorderStroke(1.2.dp, ChronicleColors.GoldRich),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        headline,
                        style = MaterialTheme.typography.titleMedium,
                        color = ChronicleColors.GoldBright,
                        fontWeight = FontWeight.Bold,
                        textAlign = TextAlign.Center
                    )
                    LinearProgressIndicator(
                        progress = { progress.coerceIn(0f, 1f) },
                        color = ChronicleColors.GoldBright,
                        trackColor = ChronicleColors.BgPanelElevated,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .clip(RoundedCornerShape(4.dp))
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            stageText,
                            fontSize = 11.sp,
                            color = ChronicleColors.TextIvory
                        )
                        Text(
                            "${(progress.coerceIn(0f, 1f) * 100).toInt()}%",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = ChronicleColors.GoldBright
                        )
                    }
                    Text(
                        quote,
                        fontSize = 11.sp,
                        fontStyle = FontStyle.Italic,
                        color = ChronicleColors.TextWarmMuted,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(top = 4.dp)
                    )
                }
            }
        }
    }
}
