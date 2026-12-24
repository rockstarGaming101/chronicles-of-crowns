package com.chronicleofcrowns.game.ui.components

import android.graphics.Paint
import android.graphics.Typeface
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CenterFocusStrong
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.FilterCenterFocus
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Tune
import androidx.compose.material.icons.filled.ZoomInMap
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.map.MapGeometry
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.model.MapMode
import com.chronicleofcrowns.game.ui.theme.ChronicleColors
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

@Composable
fun RealmMapCanvas(
    state: GameState,
    mapMode: MapMode,
    onMapModeChange: (MapMode) -> Unit,
    selectedCountyId: String?,
    onSelectCounty: (String) -> Unit,
    onMarchArmyTo: ((String) -> Unit)? = null,
    isTitleExplorer: Boolean = false,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val isWesteros = state.eraId == "agot"
    val activeMapW = if (isWesteros) MapGeometry.WESTEROS_MAP_W else MapGeometry.MAP_W
    val activeMapH = if (isWesteros) MapGeometry.WESTEROS_MAP_H else MapGeometry.MAP_H
    val staticOverlay = remember(context, state.eraId) { MapGeometry.getStaticOverlay(context, state.eraId) }
    val atlas = remember(state.eraId, state.counties.size, state.counties.keys.firstOrNull()) {
        MapGeometry.getOrBuildAtlas(state.counties, isWesteros)
    }

    var viewportSize by remember { mutableStateOf(IntSize.Zero) }
    var hasInitializedCamera by remember(state.eraId, isTitleExplorer) { mutableStateOf(false) }
    var zoom by remember { mutableFloatStateOf(1.12f) }
    var pan by remember { mutableStateOf(Offset.Zero) }
    var showSearch by remember { mutableStateOf(false) }
    var searchQuery by remember { mutableStateOf("") }
    var showMapMenu by remember { mutableStateOf(false) }
    var showZoomTools by remember { mutableStateOf(false) }
    var selectedPresetZoom by remember { mutableFloatStateOf(2.8f) }
    var focusMode by remember(isTitleExplorer) { mutableStateOf(!isTitleExplorer) }

    fun baseScale(): Float {
        if (viewportSize.width <= 0 || viewportSize.height <= 0) return 1f
        return min(
            viewportSize.width / activeMapW,
            viewportSize.height / activeMapH
        ).coerceAtLeast(0.5f)
    }

    fun focusOnXY(mapPt: Offset, targetZoom: Float) {
        if (viewportSize.width <= 0 || viewportSize.height <= 0) return
        val clampedZoom = targetZoom.coerceIn(0.95f, 7.5f)
        val effScale = baseScale() * clampedZoom
        val targetPan = Offset(
            viewportSize.width * 0.5f - mapPt.x * effScale,
            viewportSize.height * 0.5f - mapPt.y * effScale
        )
        zoom = clampedZoom
        pan = clampPan(targetPan, viewportSize, effScale, activeMapW, activeMapH)
    }

    fun resetToWorld() {
        if (viewportSize.width <= 0 || viewportSize.height <= 0) return
        if (isWesteros) {
            focusOnXY(Offset(495f, 315f), 1.32f)
            return
        }
        val effScale = baseScale() * 1.0f
        zoom = 1.0f
        val targetPan = Offset(
            (viewportSize.width - activeMapW * effScale) * 0.5f,
            (viewportSize.height - activeMapH * effScale) * 0.5f
        )
        pan = clampPan(targetPan, viewportSize, effScale, activeMapW, activeMapH)
    }

    fun focusOnTerritoryAndNeighbors(padFactor: Float = 1.08f) {
        if (viewportSize.width <= 0 || viewportSize.height <= 0) return
        val realmIds = HashSet<String>()
        for ((cid, c) in state.counties) {
            if (SimulationEngine.getTopLiegeId(state, c.holderId) == state.playerId || c.holderId == state.playerId) {
                realmIds.add(cid)
            }
        }
        val hoodIds = HashSet<String>(realmIds)
        for (cid in realmIds) {
            state.counties[cid]?.neighbors?.let { hoodIds.addAll(it) }
        }
        if (hoodIds.isEmpty()) {
            val cap = state.characters[state.playerId]?.capitalCountyId?.let { atlas.counties[it]?.capXY }
            if (cap != null) focusOnXY(cap, selectedPresetZoom) else resetToWorld()
            return
        }
        var minX = Float.MAX_VALUE
        var minY = Float.MAX_VALUE
        var maxX = -Float.MAX_VALUE
        var maxY = -Float.MAX_VALUE
        for (id in hoodIds) {
            val g = atlas.counties[id] ?: continue
            if (g.minX < minX) minX = g.minX
            if (g.minY < minY) minY = g.minY
            if (g.maxX > maxX) maxX = g.maxX
            if (g.maxY > maxY) maxY = g.maxY
        }
        if (minX >= maxX || minY >= maxY) {
            resetToWorld()
            return
        }
        val boxW = (maxX - minX).coerceAtLeast(70f) * padFactor
        val boxH = (maxY - minY).coerceAtLeast(70f) * padFactor
        val fitScale = min(viewportSize.width / boxW, viewportSize.height / boxH)
        // Guarantee portrait viewport stays rich and filled instead of shrinking to a thin horizontal ribbon
        val minCoverZoom = (max(viewportSize.width / activeMapW, viewportSize.height / activeMapH) / baseScale()).coerceIn(1.35f, 3.2f)
        val targetZoom = (fitScale / baseScale()).coerceIn(minCoverZoom, 4.8f)
        val center = Offset((minX + maxX) * 0.5f, (minY + maxY) * 0.5f)
        focusOnXY(center, targetZoom)
    }

    LaunchedEffect(viewportSize, state.playerId, hasInitializedCamera) {
        if (viewportSize.width > 0 && viewportSize.height > 0 && !hasInitializedCamera) {
            if (!isTitleExplorer) {
                focusOnTerritoryAndNeighbors(1.25f)
            } else {
                resetToWorld()
            }
            hasInitializedCamera = true
        }
    }

    // Cache top-liege map & fill colors on structural state updates ONLY (ignore daily supplyCutDays/scorchedUntilDays ticks!)
    val holderSig = remember(state.counties) {
        var h = state.counties.size
        for (c in state.counties.values) {
            h = h * 31 + c.holderId.hashCode()
        }
        h
    }
    val liegeSig = remember(state.characters) {
        var h = state.characters.size
        for (ch in state.characters.values) {
            if (ch.isAlive) {
                h = h * 31 + (ch.liegeId?.hashCode() ?: 0) + ch.dynastyId.hashCode()
            }
        }
        h
    }
    val fillSig = remember(state.counties, mapMode) {
        var h = mapMode.ordinal * 997
        for (c in state.counties.values) {
            h = h * 31 + c.holderId.hashCode() + c.faith.hashCode() + c.culture.hashCode() + c.development * 17 + c.control * 3
        }
        h
    }
    val topLiegeByCounty = remember(holderSig, liegeSig) {
        val res = HashMap<String, String>(state.counties.size)
        for ((cid, c) in state.counties) {
            res[cid] = SimulationEngine.getTopLiegeId(state, c.holderId)
        }
        res
    }
    val countyFillColors = remember(topLiegeByCounty, state.dynasties, fillSig) {
        MapGeometry.computeCountyFillColors(state, mapMode, topLiegeByCounty)
    }
    val sameRealmEdges = remember(topLiegeByCounty, atlas) {
        val set = HashSet<String>(atlas.sharedEdges.size)
        for (edge in atlas.sharedEdges) {
            if (topLiegeByCounty[edge.aId] == topLiegeByCounty[edge.bId]) {
                set.add(edge.key)
            }
        }
        set
    }
    val focusCountyIds = remember(topLiegeByCounty, state.playerId, state.counties) {
        val realmIds = HashSet<String>()
        for ((cid, topId) in topLiegeByCounty) {
            if (topId == state.playerId || state.counties[cid]?.holderId == state.playerId) {
                realmIds.add(cid)
            }
        }
        val hood = HashSet<String>(realmIds)
        for (cid in realmIds) {
            state.counties[cid]?.neighbors?.let { hood.addAll(it) }
        }
        hood
    }
    val neighborDashEffect = remember { PathEffect.dashPathEffect(floatArrayOf(4f, 4f)) }
    val tradeDashEffect = remember { PathEffect.dashPathEffect(floatArrayOf(5f, 4f)) }

    val latestState by rememberUpdatedState(state)
    val latestAtlas by rememberUpdatedState(atlas)
    val latestMapMode by rememberUpdatedState(mapMode)
    val latestSelected by rememberUpdatedState(selectedCountyId)
    val latestIsExplorer by rememberUpdatedState(isTitleExplorer)
    val latestFills by rememberUpdatedState(countyFillColors)
    val latestSameRealmEdges by rememberUpdatedState(sameRealmEdges)
    val latestFocusMode by rememberUpdatedState(focusMode)
    val latestFocusIds by rememberUpdatedState(focusCountyIds)

    // Pre-allocated Paints for nativeCanvas typography (zero allocation per frame)
    val kingdomPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            color = 0xFF1F160E.toInt()
        }
    }
    val labelHaloPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            style = Paint.Style.STROKE
            color = 0xDDF4E8CA.toInt()
        }
    }
    val countyPaint = remember {
        Paint(Paint.ANTI_ALIAS_FLAG).apply {
            textAlign = Paint.Align.CENTER
            typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            color = 0xFF1D150E.toInt()
        }
    }

    val playerRaisedArmy = remember(state.armies, state.playerId) {
        state.armies.values.find { it.ownerId == state.playerId && it.isRaised && !it.isMercenary && !it.isHolyOrder }
            ?: state.armies.values.find { it.ownerId == state.playerId && it.isRaised }
    }
    val playerArmyNeighbors = remember(playerRaisedArmy, state.counties) {
        playerRaisedArmy?.countyId?.let { state.counties[it]?.neighbors?.toSet() } ?: emptySet()
    }

    // Full-bleed Interactive Map Canvas (all controls tucked into compact corner toggles)
    Box(
        modifier = modifier
            .fillMaxSize()
            .background(ChronicleColors.BgObsidian)
            .clipToBounds()
            .onSizeChanged { viewportSize = it }
    ) {
            Canvas(
                modifier = Modifier
                    .fillMaxSize()
                    .pointerInput(Unit) {
                        detectTransformGestures { centroid, gesturePan, gestureZoom, _ ->
                            val oldBase = baseScale()
                            val newZoom = (zoom * gestureZoom).coerceIn(0.95f, 7.5f)
                            val zoomFactor = newZoom / zoom
                            val nextPan = Offset(
                                centroid.x - (centroid.x - pan.x) * zoomFactor + gesturePan.x,
                                centroid.y - (centroid.y - pan.y) * zoomFactor + gesturePan.y
                            )
                            zoom = newZoom
                            pan = clampPan(nextPan, viewportSize, oldBase * newZoom, activeMapW, activeMapH)
                        }
                    }
                    .pointerInput(Unit) {
                        detectTapGestures { tapOffset ->
                            val effScale = baseScale() * zoom
                            val mapPt = Offset(
                                (tapOffset.x - pan.x) / effScale,
                                (tapOffset.y - pan.y) / effScale
                            )
                            var hitId: String? = null
                            for ((cid, geo) in latestAtlas.counties) {
                                if (mapPt.x !in geo.minX..geo.maxX || mapPt.y !in geo.minY..geo.maxY) continue
                                if (MapGeometry.pointInPolygon(mapPt, geo.points)) {
                                    hitId = cid
                                    break
                                }
                            }
                            if (hitId == null) {
                                var bestDist = 32f
                                for ((cid, geo) in latestAtlas.counties) {
                                    val d = hypot(geo.capXY.x - mapPt.x, geo.capXY.y - mapPt.y)
                                    if (d < bestDist) {
                                        bestDist = d
                                        hitId = cid
                                    }
                                }
                            }
                            if (hitId != null) {
                                onSelectCounty(hitId)
                            }
                        }
                    }
            ) {
                // Seamless portolan ocean backdrop
                drawRect(
                    brush = Brush.radialGradient(
                        colors = listOf(Color(0xFF5D7C80), Color(0xFF425C61), Color(0xFF2E4348)),
                        center = Offset(size.width * 0.44f, size.height * 0.46f),
                        radius = max(size.width, size.height) * 0.85f
                    )
                )

                val effScale = baseScale() * zoom
                val visLeft = (-pan.x / effScale) - 35f
                val visTop = (-pan.y / effScale) - 35f
                val visRight = ((size.width - pan.x) / effScale) + 35f
                val visBottom = ((size.height - pan.y) / effScale) + 35f

                withTransform({
                    translate(pan.x, pan.y)
                    scale(effScale, effScale, Offset.Zero)
                }) {
                    // Decorative western Essos coastline across the Narrow Sea (AGOT)
                    staticOverlay.essosPath?.let { ep ->
                        drawPath(ep, Color(0xFF8A7A5D))
                        drawPath(ep, Color(0xAA1F170F), style = Stroke(width = 1.1f / zoom.coerceAtLeast(1f)))
                    }

                    // Uninhabited land tint
                    drawPath(staticOverlay.landPath, Color(0xFF8C7D60))

                    // Clipped political/cultural fills inside real European/Mediterranean coastline
                    clipPath(staticOverlay.landPath) {
                        val fills = latestFills
                        val plagueIds = latestState.plague?.countyIds
                        val seamStroke = Stroke(width = 0.85f / zoom.coerceAtLeast(1f), join = StrokeJoin.Round)
                        val inFocusMode = latestFocusMode && !latestIsExplorer && latestFocusIds.isNotEmpty()
                        for ((cid, c) in latestState.counties) {
                            val geo = latestAtlas.counties[cid] ?: continue
                            if (geo.maxX < visLeft || geo.minX > visRight || geo.maxY < visTop || geo.minY > visBottom) continue
                            val rawFill = fills[cid] ?: Color(0xFF8E2920)
                            val fillColor = if (inFocusMode && cid !in latestFocusIds) rawFill.copy(alpha = 0.72f) else rawFill
                            drawPath(geo.path, fillColor)
                            drawPath(geo.path, fillColor, style = seamStroke)

                            if (c.occupiedByWarId != null) {
                                drawPath(geo.path, Color(0x45B01818))
                            }
                            if (c.supplyCutDays > 0) {
                                drawPath(geo.path, Color(0x38FF8F00))
                                drawPath(geo.path, Color(0xCCFF9800), style = Stroke(width = 1.6f / zoom.coerceAtLeast(1f), pathEffect = neighborDashEffect))
                            }
                            if (c.scorchedUntilDays > 0) {
                                drawPath(geo.path, Color(0x401E1610))
                            }
                            if (plagueIds != null && cid in plagueIds) {
                                drawPath(geo.path, Color(0x553B1042))
                            }
                        }

                        // Historical rivers
                        val riverStroke = max(0.5f, 1.35f / zoom)
                        for (rp in staticOverlay.riverPaths) {
                            drawPath(rp, Color(0xAA437CA3), style = Stroke(width = riverStroke))
                        }

                        // Subtle terrain peaks (viewport culled)
                        if (zoom >= 1.4f) {
                            val mSize = max(1.2f, 2.2f / zoom)
                            for (pt in staticOverlay.mountainNodes) {
                                if (pt.x < visLeft || pt.x > visRight || pt.y < visTop || pt.y > visBottom) continue
                                drawCircle(Color(0x553E2F1E), radius = mSize, center = pt)
                            }
                        }

                        // 4-tier Borders: County / Duchy / Kingdom / Empire (viewport culled & cached realm check)
                        val invZ = 1f / zoom.coerceAtLeast(1f)
                        val sameRealmSet = latestSameRealmEdges
                        val dashFx = if (zoom >= 2.3f) PathEffect.dashPathEffect(floatArrayOf(3f * invZ, 3f * invZ)) else null
                        val countyStroke = Stroke(width = 1.25f * invZ)
                        val duchyOuterStroke = Stroke(width = 2.6f * invZ)
                        val duchyHighlightStroke = Stroke(width = 2.9f * invZ)
                        val duchyInnerStroke = Stroke(width = 0.55f * invZ)
                        val kingOuterStroke = Stroke(width = 2.6f * invZ)
                        val kingInnerStroke = Stroke(width = 1.0f * invZ)
                        val empOuterStroke = Stroke(width = 3.1f * invZ)
                        val realmStroke = Stroke(width = 2.2f * invZ)
                        val subDuchyStroke = Stroke(width = 1.35f * invZ)
                        val subCountyStroke = if (dashFx != null) Stroke(width = 0.55f * invZ, pathEffect = dashFx) else null
                        val selectedDuchyId = latestSelected?.let { latestState.counties[it]?.duchyId }

                        for (edge in latestAtlas.sharedEdges) {
                            if (edge.maxX < visLeft || edge.minX > visRight || edge.maxY < visTop || edge.minY > visBottom) continue
                            val touchesSelDuchy = selectedDuchyId != null && !edge.sameDuchy &&
                                (latestState.counties[edge.aId]?.duchyId == selectedDuchyId ||
                                    latestState.counties[edge.bId]?.duchyId == selectedDuchyId)
                            when (latestMapMode) {
                                MapMode.COUNTY -> {
                                    if (!edge.sameDuchy) drawPath(edge.path, Color(0xEE181008), style = duchyOuterStroke)
                                    else drawPath(edge.path, Color(0xBB24180E), style = countyStroke)
                                }
                                MapMode.DUCHY -> {
                                    if (touchesSelDuchy) drawPath(edge.path, Color(0xCCFFE28A), style = duchyHighlightStroke)
                                    else if (!edge.sameDuchy) drawPath(edge.path, Color(0xEE160E06), style = duchyOuterStroke)
                                    else if (zoom >= 1.8f) drawPath(edge.path, Color(0x4422160C), style = duchyInnerStroke)
                                }
                                MapMode.KINGDOM -> {
                                    if (!edge.sameKingdom) drawPath(edge.path, Color(0xEE181008), style = kingOuterStroke)
                                    else if (touchesSelDuchy) drawPath(edge.path, Color(0xAAFFE28A), style = duchyHighlightStroke)
                                    else if (!edge.sameDuchy && zoom >= 1.6f) drawPath(edge.path, Color(0x8824190E), style = kingInnerStroke)
                                }
                                MapMode.EMPIRE -> {
                                    if (!edge.sameEmpire) drawPath(edge.path, Color(0xFF140C05), style = empOuterStroke)
                                    else if (!edge.sameKingdom && zoom >= 1.5f) drawPath(edge.path, Color(0x8824190E), style = subDuchyStroke)
                                }
                                else -> {
                                    if (edge.key !in sameRealmSet) {
                                        drawPath(edge.path, Color(0xEE1A1008), style = realmStroke)
                                    } else if (touchesSelDuchy) {
                                        drawPath(edge.path, Color(0xAAFFE28A), style = duchyHighlightStroke)
                                    } else if (!edge.sameDuchy && zoom >= 1.5f) {
                                        drawPath(edge.path, Color(0x77291D10), style = subDuchyStroke)
                                    } else if (subCountyStroke != null) {
                                        drawPath(edge.path, Color(0x442E2012), style = subCountyStroke)
                                    }
                                }
                            }
                        }

                        // Highlight selected county + marchable neighbor indicator
                        latestSelected?.let { selId ->
                            latestAtlas.counties[selId]?.let { selGeo ->
                                drawPath(selGeo.path, Color(0x45FFE27A))
                                drawPath(selGeo.path, ChronicleColors.GoldBright, style = Stroke(width = 2.6f / zoom.coerceAtLeast(1f)))
                            }
                        }
                        if (!latestIsExplorer && playerRaisedArmy != null) {
                            val neighborStroke = Stroke(width = 1.6f / zoom.coerceAtLeast(1f), pathEffect = neighborDashEffect)
                            for (nid in playerArmyNeighbors) {
                                latestAtlas.counties[nid]?.let { nGeo ->
                                    drawPath(nGeo.path, Color(0xCC6CE89D), style = neighborStroke)
                                }
                            }
                        }
                    }

                    // Coastline crisp outline
                    drawPath(staticOverlay.landPath, Color(0xBB19120A), style = Stroke(width = 1.2f / zoom.coerceAtLeast(1f)))

                    // The Wall — icy blue-white glacial barrier across the far North (AGOT)
                    staticOverlay.wallPath?.let { wp ->
                        val invZWall = 1f / zoom.coerceAtLeast(1f)
                        drawPath(wp, Color(0x998BE6FF), style = Stroke(width = 6.2f * invZWall))
                        drawPath(wp, Color(0xFFD8F6FF), style = Stroke(width = 3.0f * invZWall))
                        drawPath(wp, Color(0xFF2B607A), style = Stroke(width = 0.8f * invZWall))
                    }

                    // Sea labels for Westeros waters
                    if (staticOverlay.isWesteros && staticOverlay.seaLabels.isNotEmpty()) {
                        val seaNc = drawContext.canvas.nativeCanvas
                        val seaPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            textAlign = Paint.Align.CENTER
                            typeface = Typeface.create(Typeface.SERIF, Typeface.ITALIC)
                            color = 0xAA1C2E36.toInt()
                        }
                        for (sl in staticOverlay.seaLabels) {
                            if (sl.x < visLeft || sl.x > visRight || sl.y < visTop || sl.y > visBottom) continue
                            seaPaint.textSize = (sl.size * 1.1f / zoom.coerceAtLeast(1f)).coerceIn(3.5f, 11f)
                            seaNc.drawText(sl.label, sl.x, sl.y, seaPaint)
                        }
                    }

                    // Trade Corridors & Active Player Trade Routes (historical eras only; AGOT uses Westeros routes)
                    if (!staticOverlay.isWesteros && (latestMapMode == MapMode.TRADE || zoom >= 2.6f)) {
                        val invZ = 1f / zoom.coerceAtLeast(1f)
                        for (corr in GameCatalogs.TRADE_CORRIDORS) {
                            val pts = corr.stops.mapNotNull { latestAtlas.counties[it]?.capXY }
                            for (i in 0 until pts.size - 1) {
                                drawLine(
                                    color = Color(corr.color).copy(alpha = if (latestMapMode == MapMode.TRADE) 0.78f else 0.35f),
                                    start = pts[i],
                                    end = pts[i + 1],
                                    strokeWidth = (if (latestMapMode == MapMode.TRADE) 2.2f else 1.2f) * invZ,
                                    pathEffect = if (corr.mode == "sea") PathEffect.dashPathEffect(floatArrayOf(5f * invZ, 4f * invZ)) else null
                                )
                            }
                        }
                        for (r in latestState.tradeRoutes.values) {
                            val o = latestAtlas.counties[r.originCountyId]?.capXY
                            val d = latestAtlas.counties[r.destCountyId]?.capXY
                            if (o != null && d != null) {
                                if (max(o.x, d.x) < visLeft || min(o.x, d.x) > visRight || max(o.y, d.y) < visTop || min(o.y, d.y) > visBottom) continue
                                val rColor = when {
                                    r.disrupted -> ChronicleColors.CrimsonBright
                                    r.isSmuggling -> Color(0xFFE05248)
                                    else -> Color(0xFFFFE57F)
                                }
                                drawLine(
                                    color = rColor,
                                    start = o,
                                    end = d,
                                    strokeWidth = (1.8f + r.volumeLevel * 0.7f) * invZ,
                                    pathEffect = if (r.isSmuggling) tradeDashEffect else null
                                )
                            }
                        }
                        for (tp in latestState.tradePosts.values) {
                            val pos = latestAtlas.counties[tp.countyId]?.capXY ?: continue
                            if (pos.x < visLeft || pos.x > visRight || pos.y < visTop || pos.y > visBottom) continue
                            drawCircle(Color(0xFFFFD859), radius = (3.0f + tp.level * 0.6f) * invZ, center = pos)
                            drawCircle(Color(0xFF1F140A), radius = (3.0f + tp.level * 0.6f) * invZ, center = pos, style = Stroke(1.0f * invZ))
                        }
                        latestState.activeTradeFair?.let { fair ->
                            latestAtlas.counties[fair.countyId]?.capXY?.let { fPos ->
                                if (fPos.x in visLeft..visRight && fPos.y in visTop..visBottom) {
                                    drawCircle(Color(0xFFFFEA70), radius = 9.0f * invZ, center = fPos, style = Stroke(1.8f * invZ))
                                    drawCircle(ChronicleColors.Emerald, radius = 6.2f * invZ, center = fPos, style = Stroke(1.2f * invZ))
                                }
                            }
                        }
                    }

                    // Permanent Diplomatic Embassies indicators (viewport culled)
                    if (latestMapMode == MapMode.REALM || latestMapMode == MapMode.KINGDOM || zoom >= 2.4f) {
                        val invZ = 1f / zoom.coerceAtLeast(1f)
                        for (emb in latestState.embassies.values) {
                            val hostCap = latestState.characters[emb.hostRulerId]?.capitalCountyId ?: continue
                            val pos = latestAtlas.counties[hostCap]?.capXY ?: continue
                            if (pos.x < visLeft || pos.x > visRight || pos.y < visTop || pos.y > visBottom) continue
                            drawCircle(Color(0xFF4BA3E3), radius = (3.5f + emb.level * 0.5f) * invZ, center = pos, style = Stroke(1.3f * invZ))
                        }
                    }

                    // Army banners, siege rings, capital markers (viewport culled)
                    val invZ = 1f / zoom.coerceAtLeast(1f)
                    val playerCapId = latestState.characters[latestState.playerId]?.capitalCountyId
                    for ((cid, c) in latestState.counties) {
                        val pos = latestAtlas.counties[cid]?.capXY ?: continue
                        if (pos.x < visLeft || pos.x > visRight || pos.y < visTop || pos.y > visBottom) continue
                        val holder = latestState.characters[c.holderId]
                        if (holder?.capitalCountyId == cid && (holder.rank == "Emperor" || holder.rank == "King" || c.id == playerCapId)) {
                            val r = if (c.id == playerCapId) 3.4f * invZ else 2.2f * invZ
                            drawCircle(ChronicleColors.GoldBright, radius = r, center = pos)
                            drawCircle(Color(0xFF1A1109), radius = r, center = pos, style = Stroke(0.9f * invZ))
                        }
                    }

                    for (army in latestState.armies.values) {
                        if (!army.isRaised) continue
                        val pos = latestAtlas.counties[army.countyId]?.capXY ?: continue
                        if (pos.x < visLeft || pos.x > visRight || pos.y < visTop || pos.y > visBottom) continue
                        val isPlayer = army.ownerId == latestState.playerId
                        val boxW = 14f * invZ
                        val boxH = 9f * invZ
                        drawRect(
                            color = if (isPlayer) Color(0xFF286942) else Color(0xFF9C2920),
                            topLeft = Offset(pos.x - boxW * 0.5f, pos.y - boxH * 1.4f),
                            size = Size(boxW, boxH)
                        )
                        drawRect(
                            color = ChronicleColors.GoldBright,
                            topLeft = Offset(pos.x - boxW * 0.5f, pos.y - boxH * 1.4f),
                            size = Size(boxW, boxH),
                            style = Stroke(1.2f * invZ)
                        )
                        if (army.siegingCountyId != null) {
                            drawCircle(
                                color = Color(0xFFE86A2E),
                                radius = 7f * invZ,
                                center = pos,
                                style = Stroke(1.5f * invZ)
                            )
                            for (bIdx in 0 until army.wallBreach.coerceIn(0, 3)) {
                                drawCircle(
                                    color = Color(0xFFFFD54F),
                                    radius = 1.8f * invZ,
                                    center = Offset(pos.x - 4f * invZ + bIdx * 4f * invZ, pos.y + 8.5f * invZ)
                                )
                            }
                        }
                    }

                    // Active Skirmish Detachments (Horse Archers / Peltasts / Outriders / Ambushes)
                    for (sk in latestState.skirmishMissions.values) {
                        val oPos = latestAtlas.counties[sk.originCountyId]?.capXY ?: continue
                        val dPos = latestAtlas.counties[sk.targetCountyId]?.capXY ?: continue
                        val t = if (sk.resolved) 1.0f else (sk.progress / 100f).coerceIn(0.12f, 0.95f)
                        val curX = oPos.x + (dPos.x - oPos.x) * t
                        val curY = oPos.y + (dPos.y - oPos.y) * t
                        val curPt = Offset(curX, curY)
                        val isPlayerSk = sk.ownerId == latestState.playerId
                        val skColor = if (isPlayerSk) Color(0xFFFFCA28) else Color(0xFFFF5252)
                        drawLine(
                            color = skColor.copy(alpha = 0.6f),
                            start = oPos,
                            end = curPt,
                            strokeWidth = 1.2f * invZ,
                            pathEffect = PathEffect.dashPathEffect(floatArrayOf(3f * invZ, 3f * invZ))
                        )
                        drawCircle(color = skColor, radius = 3.2f * invZ, center = curPt)
                        drawCircle(color = Color(0xFF1A1109), radius = 3.2f * invZ, center = curPt, style = Stroke(0.9f * invZ))
                        if (sk.resolved && sk.missionType == "ambush_scouts") {
                            drawCircle(color = skColor.copy(alpha = 0.7f), radius = 6.5f * invZ, center = curPt, style = Stroke(1.0f * invZ))
                        }
                    }

                    // Active Naval Ports, Blockades & Armadas (viewport culled)
                    for ((cid, c) in latestState.counties) {
                        if (!c.isCoastal) continue
                        val pos = latestAtlas.counties[cid]?.capXY ?: continue
                        if (pos.x < visLeft || pos.x > visRight || pos.y < visTop || pos.y > visBottom) continue
                        if (c.portLevel > 0) {
                            val harborPt = Offset(pos.x + 5.5f * invZ, pos.y + 4.0f * invZ)
                            drawCircle(color = Color(0xFF1F7A8C), radius = (2.0f + c.portLevel * 0.5f) * invZ, center = harborPt)
                            drawCircle(color = ChronicleColors.GoldBright, radius = (2.0f + c.portLevel * 0.5f) * invZ, center = harborPt, style = Stroke(0.8f * invZ))
                        }
                        if (c.navalBlockadedById != null) {
                            drawCircle(
                                color = Color(0xFFE53935),
                                radius = 8.8f * invZ,
                                center = pos,
                                style = Stroke(
                                    width = 1.4f * invZ,
                                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(2.5f * invZ, 2.5f * invZ))
                                )
                            )
                        }
                    }

                    for (fl in latestState.fleets.values) {
                        val shipCount = fl.galleys + fl.dromons + fl.cogs
                        if (shipCount <= 0) continue
                        val cid = fl.targetCountyId ?: fl.portCountyId
                        val pos = latestAtlas.counties[cid]?.capXY ?: continue
                        if (pos.x < visLeft || pos.x > visRight || pos.y < visTop || pos.y > visBottom) continue
                        val isPlayerFl = fl.ownerId == latestState.playerId
                        val fBoxW = 10.5f * invZ
                        val fBoxH = 6.5f * invZ
                        val flTopLeft = Offset(pos.x + 6.5f * invZ, pos.y - 10.5f * invZ)
                        val fleetColor = when {
                            fl.mission == "piracy" -> Color(0xFF6A1B9A)
                            fl.mission == "blockade" -> Color(0xFFB71C1C)
                            isPlayerFl -> Color(0xFF1565C0)
                            else -> Color(0xFF455A64)
                        }
                        drawRect(color = fleetColor, topLeft = flTopLeft, size = Size(fBoxW, fBoxH))
                        drawRect(color = ChronicleColors.GoldBright, topLeft = flTopLeft, size = Size(fBoxW, fBoxH), style = Stroke(0.9f * invZ))
                    }

                    // Dynamic Cartographic Labels based on zoom level & map mode (viewport culled)
                    val nc = drawContext.canvas.nativeCanvas
                    val activeMode = latestMapMode
                    if (activeMode == MapMode.DUCHY && zoom < 3.4f) {
                        val textSize = (9.8f * invZ).coerceIn(4.8f, 10.5f)
                        kingdomPaint.textSize = textSize
                        labelHaloPaint.textSize = textSize
                        labelHaloPaint.strokeWidth = textSize * 0.28f
                        for (d in latestAtlas.duchyCentroids) {
                            if (d.x < visLeft || d.x > visRight || d.y < visTop || d.y > visBottom) continue
                            nc.drawText(d.name, d.x, d.y + textSize * 0.35f, labelHaloPaint)
                            nc.drawText(d.name, d.x, d.y + textSize * 0.35f, kingdomPaint)
                        }
                    } else if (zoom < 1.85f && activeMode != MapMode.COUNTY) {
                        val list = if (activeMode == MapMode.EMPIRE) latestAtlas.empireCentroids else latestAtlas.kingdomCentroids
                        val textSize = (11.5f * invZ).coerceIn(5.5f, 13f)
                        kingdomPaint.textSize = textSize
                        labelHaloPaint.textSize = textSize
                        labelHaloPaint.strokeWidth = textSize * 0.28f
                        for (reg in list) {
                            if (reg.countyCount < 2 && activeMode != MapMode.EMPIRE) continue
                            if (reg.x < visLeft || reg.x > visRight || reg.y < visTop || reg.y > visBottom) continue
                            nc.drawText(reg.name, reg.x, reg.y + textSize * 0.35f, labelHaloPaint)
                            nc.drawText(reg.name, reg.x, reg.y + textSize * 0.35f, kingdomPaint)
                        }
                    } else if (zoom < 3.1f && activeMode != MapMode.COUNTY) {
                        val textSize = (9.8f * invZ).coerceIn(4.6f, 9.6f)
                        kingdomPaint.textSize = textSize
                        labelHaloPaint.textSize = textSize
                        labelHaloPaint.strokeWidth = textSize * 0.28f
                        for (d in latestAtlas.duchyCentroids) {
                            if (d.x < visLeft || d.x > visRight || d.y < visTop || d.y > visBottom) continue
                            nc.drawText(d.name, d.x, d.y + textSize * 0.35f, labelHaloPaint)
                            nc.drawText(d.name, d.x, d.y + textSize * 0.35f, kingdomPaint)
                        }
                    } else {
                        val textSize = (6.6f * invZ).coerceIn(2.4f, 5.8f)
                        countyPaint.textSize = textSize
                        labelHaloPaint.textSize = textSize
                        labelHaloPaint.strokeWidth = textSize * 0.26f
                        for ((cid, c) in latestState.counties) {
                            val pt = latestAtlas.counties[cid]?.capXY ?: continue
                            if (pt.x < visLeft || pt.x > visRight || pt.y < visTop || pt.y > visBottom) continue
                            nc.drawText(c.name, pt.x, pt.y + textSize * 1.1f, labelHaloPaint)
                            nc.drawText(c.name, pt.x, pt.y + textSize * 1.1f, countyPaint)
                        }
                    }
                }
            }

            // Top-Left Collapsible Map Modes & Regions Pill
            Column(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = ChronicleColors.BgPanel.copy(alpha = 0.86f),
                    border = BorderStroke(1.dp, if (showMapMenu) ChronicleColors.GoldBright else ChronicleColors.GoldRich),
                    modifier = Modifier.clickable {
                        showMapMenu = !showMapMenu
                        if (showMapMenu) showZoomTools = false
                    }
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 9.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Icon(
                            Icons.Default.Layers,
                            contentDescription = "Map Modes",
                            tint = ChronicleColors.GoldBright,
                            modifier = Modifier.size(15.dp)
                        )
                        Text(
                            text = mapMode.label,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = ChronicleColors.TextIvory
                        )
                        Icon(
                            if (showMapMenu) Icons.Default.KeyboardArrowUp else Icons.Default.KeyboardArrowDown,
                            contentDescription = null,
                            tint = ChronicleColors.GoldBright,
                            modifier = Modifier.size(15.dp)
                        )
                    }
                }

                if (showMapMenu) {
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = ChronicleColors.BgPanel.copy(alpha = 0.96f),
                        border = BorderStroke(1.2.dp, ChronicleColors.GoldRich),
                        modifier = Modifier.widthIn(max = 260.dp)
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(
                                "Map Mode",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = ChronicleColors.GoldBright
                            )
                            val modeRows = remember(state.noFaithSystem) {
                                MapMode.entries.filter { !(state.noFaithSystem && it == MapMode.RELIGION) }.chunked(2)
                            }
                            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                modeRows.forEach { pair ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                                    ) {
                                        pair.forEach { m ->
                                            val active = m == mapMode
                                            Surface(
                                                shape = RoundedCornerShape(6.dp),
                                                color = if (active) ChronicleColors.GoldRich else ChronicleColors.BgPanelElevated,
                                                border = BorderStroke(0.8.dp, if (active) ChronicleColors.GoldBright else ChronicleColors.GoldBorder),
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .clickable {
                                                        onMapModeChange(m)
                                                        showMapMenu = false
                                                    }
                                            ) {
                                                Box(
                                                    contentAlignment = Alignment.Center,
                                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 5.dp)
                                                ) {
                                                    Text(
                                                        text = m.label,
                                                        fontSize = 10.sp,
                                                        fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                                                        color = if (active) ChronicleColors.BgObsidian else ChronicleColors.TextIvory,
                                                        maxLines = 1
                                                    )
                                                }
                                            }
                                        }
                                        if (pair.size == 1) Spacer(modifier = Modifier.weight(1f))
                                    }
                                }
                            }

                            HorizontalDivider(color = ChronicleColors.GoldBorder.copy(alpha = 0.5f))
                            Text(
                                "Jump to Region",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = ChronicleColors.GoldBright
                            )
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .horizontalScroll(rememberScrollState()),
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                if (isWesteros && staticOverlay.westerosPresets.isNotEmpty()) {
                                    staticOverlay.westerosPresets.forEach { preset ->
                                        Surface(
                                            shape = RoundedCornerShape(5.dp),
                                            color = ChronicleColors.BgPanelElevated,
                                            border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder),
                                            modifier = Modifier.clickable {
                                                focusOnXY(Offset(preset.centerX.toFloat(), preset.centerY.toFloat()), preset.zoom)
                                                showMapMenu = false
                                            }
                                        ) {
                                            Text(
                                                text = preset.label,
                                                fontSize = 10.sp,
                                                color = ChronicleColors.TextIvory,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                            )
                                        }
                                    }
                                } else {
                                    GameCatalogs.MAP_REGION_PRESETS.forEach { preset ->
                                        Surface(
                                            shape = RoundedCornerShape(5.dp),
                                            color = ChronicleColors.BgPanelElevated,
                                            border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder),
                                            modifier = Modifier.clickable {
                                                val pt = MapGeometry.lonLatToXY(preset.centerLon, preset.centerLat)
                                                focusOnXY(pt, preset.zoom)
                                                showMapMenu = false
                                            }
                                        ) {
                                            Text(
                                                text = preset.label,
                                                fontSize = 10.sp,
                                                color = ChronicleColors.TextIvory,
                                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Top-Right Compact Search, 1-Tap Focus Mode, 1-Tap Preset Zoom & Controls
            Column(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(8.dp),
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.spacedBy(5.dp)
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    if (!isTitleExplorer) {
                        MapControlIconButton(
                            Icons.Default.FilterCenterFocus,
                            if (focusMode) "Exit Focus Mode" else "Focus My Realm & Neighbors",
                            highlighted = focusMode
                        ) {
                            val nextFocus = !focusMode
                            focusMode = nextFocus
                            if (nextFocus) focusOnTerritoryAndNeighbors(1.25f) else resetToWorld()
                        }
                        MapControlIconButton(
                            Icons.Default.ZoomInMap,
                            "Snap to ${selectedPresetZoom}x"
                        ) {
                            val targetId = selectedCountyId ?: state.characters[state.playerId]?.capitalCountyId
                            val pt = targetId?.let { atlas.counties[it]?.capXY }
                            if (pt != null) focusOnXY(pt, selectedPresetZoom) else focusOnTerritoryAndNeighbors(1.25f)
                        }
                    }
                    MapControlIconButton(Icons.Default.Search, "Search County") {
                        showMapMenu = false
                        showSearch = true
                    }
                    MapControlIconButton(
                        if (showZoomTools) Icons.Default.Close else Icons.Default.Tune,
                        "Map Controls"
                    ) {
                        showZoomTools = !showZoomTools
                        if (showZoomTools) showMapMenu = false
                    }
                }
                if (showZoomTools) {
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = ChronicleColors.BgPanel.copy(alpha = 0.94f),
                        border = BorderStroke(1.dp, ChronicleColors.GoldRich)
                    ) {
                        Column(
                            modifier = Modifier.padding(6.dp),
                            horizontalAlignment = Alignment.End,
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            Text("Preset Zoom", fontSize = 9.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                listOf(1.8f, 2.8f, 3.8f, 5.0f).forEach { pz ->
                                    val active = kotlin.math.abs(selectedPresetZoom - pz) < 0.05f
                                    Surface(
                                        shape = RoundedCornerShape(5.dp),
                                        color = if (active) ChronicleColors.GoldRich else ChronicleColors.BgPanelElevated,
                                        border = BorderStroke(0.8.dp, if (active) ChronicleColors.GoldBright else ChronicleColors.GoldBorder),
                                        modifier = Modifier.clickable {
                                            selectedPresetZoom = pz
                                            val targetId = selectedCountyId ?: state.characters[state.playerId]?.capitalCountyId
                                            val pt = targetId?.let { atlas.counties[it]?.capXY }
                                            if (pt != null) focusOnXY(pt, pz)
                                        }
                                    ) {
                                        Text(
                                            "${pz}x",
                                            fontSize = 9.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (active) ChronicleColors.BgObsidian else ChronicleColors.TextIvory,
                                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 3.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                    MapControlIconButton(Icons.Default.Add, "Zoom In") {
                        val center = Offset(viewportSize.width * 0.5f, viewportSize.height * 0.5f)
                        val nz = (zoom * 1.38f).coerceIn(0.95f, 7.5f)
                        val f = nz / zoom
                        val np = Offset(center.x - (center.x - pan.x) * f, center.y - (center.y - pan.y) * f)
                        zoom = nz
                        pan = clampPan(np, viewportSize, baseScale() * nz, activeMapW, activeMapH)
                    }
                    MapControlIconButton(Icons.Default.Remove, "Zoom Out") {
                        val center = Offset(viewportSize.width * 0.5f, viewportSize.height * 0.5f)
                        val nz = (zoom / 1.38f).coerceIn(0.95f, 7.5f)
                        val f = nz / zoom
                        val np = Offset(center.x - (center.x - pan.x) * f, center.y - (center.y - pan.y) * f)
                        zoom = nz
                        pan = clampPan(np, viewportSize, baseScale() * nz, activeMapW, activeMapH)
                    }
                    MapControlIconButton(Icons.Default.MyLocation, "Capital") {
                        val cap = state.characters[state.playerId]?.capitalCountyId?.let { atlas.counties[it]?.capXY }
                        if (cap != null) focusOnXY(cap, selectedPresetZoom) else resetToWorld()
                        showZoomTools = false
                    }
                    MapControlIconButton(Icons.Default.CenterFocusStrong, "Show Full Map") {
                        focusMode = false
                        resetToWorld()
                        showZoomTools = false
                    }
                }
            }

            // Quick Army March floating hint if selected county is an adjacent march target
            if (!isTitleExplorer && selectedCountyId != null && selectedCountyId in playerArmyNeighbors && playerRaisedArmy != null && onMarchArmyTo != null) {
                val tgtName = state.counties[selectedCountyId]?.name ?: "Target"
                Button(
                    onClick = { onMarchArmyTo(selectedCountyId) },
                    colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.Emerald, contentColor = ChronicleColors.TextIvory),
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .padding(bottom = 10.dp)
                ) {
                    Text("March Army to $tgtName", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                }
            }
        }

    if (showSearch) {
        val matches = remember(searchQuery, state.counties) {
            val q = searchQuery.trim().lowercase()
            state.counties.values
                .filter { q.isEmpty() || it.name.lowercase().contains(q) || it.duchyName.lowercase().contains(q) || it.deJureKingdom.lowercase().contains(q) }
                .sortedBy { it.name }
                .take(40)
        }
        Dialog(onDismissRequest = { showSearch = false }) {
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = ChronicleColors.BgPanel,
                border = BorderStroke(1.5.dp, ChronicleColors.GoldRich),
                modifier = Modifier.fillMaxWidth().heightIn(max = 460.dp)
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Locate Province or Duchy", style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { showSearch = false }, modifier = Modifier.size(28.dp)) {
                            Icon(Icons.Default.Close, contentDescription = "Close", tint = ChronicleColors.GoldBright)
                        }
                    }
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        placeholder = { Text("Search Constantinople, Alexandria, Rome...", fontSize = 12.sp) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)
                    )
                    LazyColumn(modifier = Modifier.weight(1f)) {
                        items(matches, key = { it.id }) { c ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        atlas.counties[c.id]?.let { focusOnXY(it.capXY, 3.3f) }
                                        onSelectCounty(c.id)
                                        showSearch = false
                                    }
                                    .padding(vertical = 7.dp, horizontal = 6.dp),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column {
                                    Text(c.name, fontWeight = FontWeight.SemiBold, color = ChronicleColors.TextIvory, fontSize = 13.sp)
                                    Text(
                                        if (state.noFaithSystem) "${c.duchyName} · ${c.culture}" else "${c.duchyName} · ${c.faith}",
                                        fontSize = 11.sp,
                                        color = ChronicleColors.TextWarmMuted
                                    )
                                }
                                Text("Dev ${c.development}", fontSize = 11.sp, color = ChronicleColors.GoldBright)
                            }
                            HorizontalDivider(color = ChronicleColors.GoldBorder.copy(alpha = 0.4f))
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MapControlIconButton(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    contentDescription: String,
    highlighted: Boolean = false,
    onClick: () -> Unit
) {
    Surface(
        shape = RoundedCornerShape(8.dp),
        color = if (highlighted) ChronicleColors.GoldRich else ChronicleColors.BgPanel.copy(alpha = 0.88f),
        border = BorderStroke(1.dp, if (highlighted) ChronicleColors.GoldBright else ChronicleColors.GoldRich),
        modifier = Modifier.size(32.dp).clickable(onClick = onClick)
    ) {
        Box(contentAlignment = Alignment.Center) {
            Icon(
                icon,
                contentDescription = contentDescription,
                tint = if (highlighted) ChronicleColors.BgObsidian else ChronicleColors.GoldBright,
                modifier = Modifier.size(16.dp)
            )
        }
    }
}

private fun clampPan(
    pan: Offset,
    viewport: IntSize,
    effScale: Float,
    mapW: Float = MapGeometry.MAP_W,
    mapH: Float = MapGeometry.MAP_H
): Offset {
    if (viewport.width <= 0 || viewport.height <= 0) return pan
    // Real bounds of landmass inside map_land.json or map_westeros.json
    val landMinX = -20f
    val landMaxX = mapW + 20f
    val landMinY = -20f
    val landMaxY = mapH + 20f
    val scaledW = (landMaxX - landMinX) * effScale
    val scaledH = (landMaxY - landMinY) * effScale

    val clampedX = if (scaledW <= viewport.width) {
        (viewport.width - (landMinX + landMaxX) * effScale) * 0.5f
    } else {
        val minX = viewport.width - landMaxX * effScale
        val maxX = -landMinX * effScale
        pan.x.coerceIn(minX, maxX)
    }

    val clampedY = if (scaledH <= viewport.height) {
        (viewport.height - (landMinY + landMaxY) * effScale) * 0.5f
    } else {
        val minY = viewport.height - landMaxY * effScale
        val maxY = -landMinY * effScale
        pan.y.coerceIn(minY, maxY)
    }

    return Offset(clampedX, clampedY)
}
