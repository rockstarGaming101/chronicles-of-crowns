package com.chronicleofcrowns.game.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.chronicleofcrowns.game.model.Character
import com.chronicleofcrowns.game.model.CoatOfArmsData
import com.chronicleofcrowns.game.ui.theme.ChronicleColors

fun parseComposeHex(hex: String, fallback: Color = ChronicleColors.Crimson): Color {
    val clean = hex.removePrefix("#")
    if (clean.length != 6) return fallback
    return try {
        Color(0xFF000000L or clean.toLong(16))
    } catch (_: Exception) {
        fallback
    }
}

@Composable
fun CoatOfArmsBadge(
    coa: CoatOfArmsData,
    size: Dp = 36.dp,
    modifier: Modifier = Modifier
) {
    val c1 = parseComposeHex(coa.primaryColor, Color(0xFF8E2920))
    val c2 = parseComposeHex(coa.secondaryColor, Color(0xFFDFBE6F))
    val ch = parseComposeHex(coa.chargeColor, Color(0xFFFBF4E2))

    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val shield = Path().apply {
            moveTo(w * 0.08f, h * 0.06f)
            lineTo(w * 0.92f, h * 0.06f)
            lineTo(w * 0.92f, h * 0.56f)
            quadraticTo(w * 0.90f, h * 0.84f, w * 0.50f, h * 0.95f)
            quadraticTo(w * 0.10f, h * 0.84f, w * 0.08f, h * 0.56f)
            close()
        }

        clipPath(shield) {
            drawRect(color = c1)
            when (coa.pattern) {
                "quartered" -> {
                    drawRect(c2, topLeft = Offset(w * 0.5f, 0f), size = Size(w * 0.5f, h * 0.5f))
                    drawRect(c2, topLeft = Offset(0f, h * 0.5f), size = Size(w * 0.5f, h * 0.5f))
                }
                "per_pale" -> drawRect(c2, topLeft = Offset(w * 0.5f, 0f), size = Size(w * 0.5f, h))
                "per_fess" -> drawRect(c2, topLeft = Offset(0f, h * 0.5f), size = Size(w, h * 0.5f))
                "chevron" -> {
                    val chev = Path().apply {
                        moveTo(0f, h * 0.72f)
                        lineTo(w * 0.5f, h * 0.34f)
                        lineTo(w, h * 0.72f)
                        lineTo(w, h * 0.92f)
                        lineTo(w * 0.5f, h * 0.54f)
                        lineTo(0f, h * 0.92f)
                        close()
                    }
                    drawPath(chev, c2)
                }
                else -> {
                    val bend = Path().apply {
                        moveTo(0f, 0f)
                        lineTo(w * 0.25f, 0f)
                        lineTo(w, h * 0.75f)
                        lineTo(w, h)
                        lineTo(w * 0.75f, h)
                        lineTo(0f, h * 0.25f)
                        close()
                    }
                    drawPath(bend, c2)
                }
            }

            // Heraldic charge
            when (coa.charge) {
                "cross" -> {
                    drawRect(ch, Offset(w * 0.43f, h * 0.22f), Size(w * 0.14f, h * 0.54f))
                    drawRect(ch, Offset(w * 0.26f, h * 0.38f), Size(w * 0.48f, h * 0.13f))
                }
                "crescent", "star" -> {
                    drawCircle(ch, radius = w * 0.18f, center = Offset(w * 0.50f, h * 0.48f))
                    drawCircle(c1, radius = w * 0.12f, center = Offset(w * 0.56f, h * 0.45f))
                }
                "eagle", "lion", "fleur" -> {
                    val diamond = Path().apply {
                        moveTo(w * 0.50f, h * 0.23f)
                        lineTo(w * 0.68f, h * 0.48f)
                        lineTo(w * 0.50f, h * 0.73f)
                        lineTo(w * 0.32f, h * 0.48f)
                        close()
                    }
                    drawPath(diamond, ch)
                    drawCircle(ch, radius = w * 0.09f, center = Offset(w * 0.50f, h * 0.48f))
                }
                else -> {
                    // Imperial Crown
                    val crown = Path().apply {
                        moveTo(w * 0.28f, h * 0.58f)
                        lineTo(w * 0.26f, h * 0.33f)
                        lineTo(w * 0.38f, h * 0.44f)
                        lineTo(w * 0.50f, h * 0.27f)
                        lineTo(w * 0.62f, h * 0.44f)
                        lineTo(w * 0.74f, h * 0.33f)
                        lineTo(w * 0.72f, h * 0.58f)
                        close()
                    }
                    drawPath(crown, ch)
                }
            }
        }
        drawPath(shield, ChronicleColors.GoldBright, style = Stroke(width = w * 0.06f))
    }
}

@Composable
fun CharacterPortrait(
    character: Character?,
    size: Dp = 54.dp,
    modifier: Modifier = Modifier
) {
    val skin = parseComposeHex(character?.appearance?.skinTone ?: "#E5BC93", Color(0xFFE5BC93))
    val hair = parseComposeHex(character?.appearance?.hairColor ?: "#3B281B", Color(0xFF3B281B))
    val outfit = parseComposeHex(character?.appearance?.outfitColor ?: "#7A3528", Color(0xFF7A3528))
    val trim = parseComposeHex(character?.appearance?.accentTrim ?: "#C89B3C", Color(0xFFC89B3C))
    val dead = character?.isAlive == false
    val imprisoned = character?.imprisonedById != null
    val rank = character?.rank ?: "Count"
    val beardStyle = character?.appearance?.beardStyle ?: "none"
    val isFemale = character?.gender == "female"

    Box(
        modifier = modifier
            .size(size)
            .clip(RoundedCornerShape(10.dp))
            .background(
                Brush.verticalGradient(
                    if (dead) listOf(Color(0xFF282422), Color(0xFF171412))
                    else listOf(Color(0xFF3B2819), Color(0xFF1E130B))
                )
            )
            .border(1.5.dp, if (imprisoned) ChronicleColors.CrimsonBright else ChronicleColors.GoldRich, RoundedCornerShape(10.dp)),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.size(size)) {
            val w = this.size.width
            val h = this.size.height

            // Back hair for female / wavy
            if (isFemale || character?.appearance?.hairStyle == "wavy") {
                drawCircle(hair, radius = w * 0.25f, center = Offset(w * 0.50f, h * 0.44f))
            }

            // Robes / Shoulders
            val torso = Path().apply {
                moveTo(w * 0.14f, h * 1.0f)
                quadraticTo(w * 0.20f, h * 0.64f, w * 0.50f, h * 0.62f)
                quadraticTo(w * 0.80f, h * 0.64f, w * 0.86f, h * 1.0f)
                close()
            }
            drawPath(torso, outfit)
            drawPath(
                Path().apply {
                    moveTo(w * 0.34f, h * 0.68f)
                    lineTo(w * 0.50f, h * 0.82f)
                    lineTo(w * 0.66f, h * 0.68f)
                },
                trim,
                style = Stroke(width = w * 0.055f)
            )

            // Neck & Head
            drawRect(skin, Offset(w * 0.43f, h * 0.54f), Size(w * 0.14f, h * 0.14f))
            drawCircle(skin, radius = w * 0.19f, center = Offset(w * 0.50f, h * 0.40f))

            // Eyes
            drawCircle(Color(0xFF261810), radius = w * 0.022f, center = Offset(w * 0.43f, h * 0.39f))
            drawCircle(Color(0xFF261810), radius = w * 0.022f, center = Offset(w * 0.57f, h * 0.39f))

            // Hair crown
            drawArc(
                color = hair,
                startAngle = 180f,
                sweepAngle = 180f,
                useCenter = true,
                topLeft = Offset(w * 0.30f, h * 0.20f),
                size = Size(w * 0.40f, h * 0.28f)
            )

            // Beard if male & bearded
            if (!isFemale && beardStyle != "none") {
                drawArc(
                    color = hair,
                    startAngle = 15f,
                    sweepAngle = 150f,
                    useCenter = true,
                    topLeft = Offset(w * 0.34f, h * 0.41f),
                    size = Size(w * 0.32f, h * 0.22f)
                )
            }

            // Crown / Circlet for Dukes, Kings, Emperors
            if (rank == "Emperor" || rank == "King" || rank == "Duke") {
                val crownColor = if (rank == "Emperor") Color(0xFFFFD86E) else if (rank == "King") Color(0xFFE3B146) else Color(0xFFBFCCD9)
                val crown = Path().apply {
                    moveTo(w * 0.32f, h * 0.24f)
                    lineTo(w * 0.34f, h * 0.12f)
                    lineTo(w * 0.42f, h * 0.19f)
                    lineTo(w * 0.50f, h * 0.09f)
                    lineTo(w * 0.58f, h * 0.19f)
                    lineTo(w * 0.66f, h * 0.12f)
                    lineTo(w * 0.68f, h * 0.24f)
                    close()
                }
                drawPath(crown, crownColor)
                drawCircle(ChronicleColors.CrimsonBright, radius = w * 0.025f, center = Offset(w * 0.50f, h * 0.18f))
            }

            // Prison bars overlay if imprisoned
            if (imprisoned) {
                for (i in 1..3) {
                    val bx = w * (0.25f * i)
                    drawLine(Color(0xBB8A8A8A), Offset(bx, 0f), Offset(bx, h), strokeWidth = 2.5f)
                }
            }
            if (dead) {
                drawRect(Color(0x66000000))
            }
        }
    }
}
