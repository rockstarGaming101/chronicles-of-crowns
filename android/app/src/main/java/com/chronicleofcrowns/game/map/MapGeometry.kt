package com.chronicleofcrowns.game.map

import android.content.Context
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.County
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.model.MapMode
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.tan

data class CountyGeo(
    val id: String,
    val points: List<Offset>,
    val path: Path,
    val capXY: Offset,
    val duchyId: String,
    val minX: Float,
    val minY: Float,
    val maxX: Float,
    val maxY: Float
)

data class SharedBorderEdge(
    val key: String,
    val aId: String,
    val bId: String,
    val sameDuchy: Boolean,
    val sameKingdom: Boolean,
    val sameEmpire: Boolean,
    val path: Path,
    val minX: Float,
    val minY: Float,
    val maxX: Float,
    val maxY: Float
)

data class RegionCentroid(
    val id: String,
    val name: String,
    val x: Float,
    val y: Float,
    val countyCount: Int
)

data class AtlasGeometry(
    val counties: Map<String, CountyGeo>,
    val sharedEdges: List<SharedBorderEdge>,
    val duchyCentroids: List<RegionCentroid>,
    val kingdomCentroids: List<RegionCentroid>,
    val empireCentroids: List<RegionCentroid>
)

@Serializable
data class WesterosMountain(val x: Float, val y: Float)

@Serializable
data class WesterosSeaLabel(val label: String, val x: Float, val y: Float, val size: Float)

@Serializable
data class WesterosRegionPreset(val id: String, val label: String, val centerX: Double, val centerY: Double, val zoom: Float)

@Serializable
private data class WesterosMapData(
    val landRings: List<List<Float>> = emptyList(),
    val essosRings: List<List<Float>> = emptyList(),
    val wallLine: List<Float> = emptyList(),
    val rivers: List<List<List<Float>>> = emptyList(),
    val mountains: List<WesterosMountain> = emptyList(),
    val seaLabels: List<WesterosSeaLabel> = emptyList(),
    val regionPresets: List<WesterosRegionPreset> = emptyList()
)

data class StaticMapOverlay(
    val landPath: Path,
    val riverPaths: List<Path>,
    val mountainNodes: List<Offset>,
    val essosPath: Path? = null,
    val wallPath: Path? = null,
    val seaLabels: List<WesterosSeaLabel> = emptyList(),
    val westerosPresets: List<WesterosRegionPreset> = emptyList(),
    val isWesteros: Boolean = false
)

private data class PolyEdge(
    val p1: Offset,
    val p2: Offset,
    val neighborId: String?
)

object MapGeometry {
    const val MAP_W = 950f
    const val MAP_H = 610f

    private const val CENTER_LON = 21.5
    private const val CENTER_LAT = 44.5
    private const val SCALE = 600.0
    private const val TX = 475.0
    private const val TY = 305.0
    private val CENTER_Y_MERC = ln(tan(PI / 4.0 + Math.toRadians(CENTER_LAT) / 2.0))

    private val EMPIRE_COLORS = mapOf(
        "emp_britannia" to 0xFFB8332A,
        "emp_hispania" to 0xFFD4832A,
        "emp_francia" to 0xFF2A5C9E,
        "emp_italia" to 0xFF2C8A56,
        "emp_hre" to 0xFFD6A82E,
        "emp_wendish" to 0xFF8C3B5E,
        "emp_scandinavia" to 0xFF367A96,
        "emp_carpathia" to 0xFF70448A,
        "emp_russia" to 0xFF2D6B48,
        "emp_tartaria" to 0xFF855832,
        "emp_byzantium" to 0xFF82286C,
        "emp_maghreb" to 0xFFB86A28,
        "emp_arabia" to 0xFF1E7A5F,
        "emp_persia" to 0xFFC49222,
        "emp_iron_throne" to 0xFF8C2520,
        "emp_beyond_wall" to 0xFF476985
    )

    private val KINGDOM_COLORS = mapOf(
        "king_ireland" to 0xFF2D8A4E,
        "king_scotland" to 0xFF2E6299,
        "king_england" to 0xFFC4382B,
        "king_wales" to 0xFF9E2B42,
        "king_castile" to 0xFFD99226,
        "king_aragon" to 0xFFC94E28,
        "king_portugal" to 0xFF287868,
        "king_andalusia" to 0xFF1E7A50,
        "king_france" to 0xFF2B5699,
        "king_aquitaine" to 0xFF6B4894,
        "king_burgundy" to 0xFF943052,
        "king_italy" to 0xFF388E4A,
        "king_sicily" to 0xFFC27429,
        "king_germany" to 0xFFB89B34,
        "king_bavaria" to 0xFF3B7EA8,
        "king_bohemia" to 0xFF824678,
        "king_poland" to 0xFFB53848,
        "king_denmark" to 0xFFA62D38,
        "king_sweden" to 0xFF296FA3,
        "king_hungary" to 0xFF6B7E32,
        "king_rus" to 0xFF2E6E49,
        "king_khazaria" to 0xFF8C5B30,
        "king_croatia" to 0xFF99476A,
        "king_thrace" to 0xFF732968,
        "king_greece" to 0xFF455A9E,
        "king_maghreb" to 0xFFB56328,
        "king_africa" to 0xFF28756E,
        "king_egypt" to 0xFFC29427,
        "king_jerusalem" to 0xFFD9C05B,
        "king_syria" to 0xFF21704C,
        "king_anatolia" to 0xFF94294A,
        "king_armenia" to 0xFFA34832,
        "king_arabia" to 0xFF1B6644,
        "king_mesopotamia" to 0xFF3B7866,
        "king_persia" to 0xFFC48E24,
        "king_khorasan" to 0xFF784D8C,
        "ws_k_north" to 0xFF5D666E,
        "ws_k_riverlands" to 0xFF2B6894,
        "ws_k_vale" to 0xFF4A7DB8,
        "ws_k_iron_islands" to 0xFF3E444D,
        "ws_k_westerlands" to 0xFF9E2525,
        "ws_k_crownlands" to 0xFFC99B26,
        "ws_k_reach" to 0xFF3E7D42,
        "ws_k_stormlands" to 0xFFB08A22,
        "ws_k_dorne" to 0xFFD16D26,
        "ws_k_nights_watch" to 0xFF212429,
        "ws_k_free_folk" to 0xFF6B8499
    )

    private val FAITH_COLORS = mapOf(
        "Nicene Christianity" to 0xFFB8332A,
        "Oriental Orthodox" to 0xFFA8327D,
        "Catholic" to 0xFFC9442E,
        "Orthodox" to 0xFF8A2875,
        "Arian Christianity" to 0xFF3F72A8,
        "Sunni Islam" to 0xFF1D7856,
        "Ismaili Shia" to 0xFF3AA372,
        "Zoroastrianism" to 0xFFD99824,
        "Germanic Paganism" to 0xFF706038,
        "Celtic Paganism" to 0xFF2F8A4E,
        "Tengriism" to 0xFF7D4F30,
        "Arabian Monotheism" to 0xFF238C74,
        "Judaism" to 0xFF356BA6
    )

    private val CULTURE_COLORS = mapOf(
        "Roman" to 0xFFB8332A, "Roman-Greek" to 0xFF8C2D62, "Greek" to 0xFF993875,
        "Greek-Anatolian" to 0xFFA33E6B, "Syriac-Greek" to 0xFF8A4870, "Aramaic-Greek" to 0xFF7D4E7D,
        "Egyptian-Greek" to 0xFFAD6E32, "Gallo-Roman" to 0xFFBA5238, "Hispano-Roman" to 0xFFC4622B,
        "Romano-British" to 0xFFBF4A42, "Romano-African" to 0xFFC27430, "Romano-Berber" to 0xFFB5813A,
        "Roman-Illyrian" to 0xFFA15442, "Roman-Vandal" to 0xFF9C5C32, "Frankish-Roman" to 0xFF486C9E,
        "Gothic-Roman" to 0xFF756199, "Persian" to 0xFFD49824, "Visigothic" to 0xFF3C6EA3,
        "Ostrogothic" to 0xFF52809C, "Frankish" to 0xFF2D609E, "Burgundian" to 0xFF7C4D94,
        "Vandalic" to 0xFF9C5F2D, "Saxon" to 0xFF857834, "Suebic" to 0xFF598A48,
        "Norse-Geat" to 0xFF3A7D96, "Hunnic" to 0xFF7A4C2E, "Gaelic" to 0xFF2D8A4E,
        "Pictish" to 0xFF328A7A, "Armenian" to 0xFFB34832, "Armenian-Arab" to 0xFF9C5F46,
        "Georgian" to 0xFF85603F, "Arab" to 0xFF1E7A56, "Gothic-Slavic" to 0xFF588254,
        "Anglo-Saxon" to 0xFFC24632, "Norman" to 0xFF3668A3, "French" to 0xFF265399,
        "Occitan" to 0xFF75469E, "Breton" to 0xFF308575, "Dutch" to 0xFFCC7829,
        "German" to 0xFFB39232, "Czech" to 0xFF8C6842, "Italian" to 0xFF388E4A,
        "Castilian" to 0xFFD48A26, "Catalan" to 0xFFC44E2B, "Andalusian" to 0xFF238262,
        "Danish" to 0xFFAD343A, "Norwegian" to 0xFF3F76A6, "Swedish" to 0xFF2E6299,
        "Polish" to 0xFFB8394B, "Hungarian" to 0xFF638C3B, "Russian" to 0xFF2E7D4A,
        "Cuman" to 0xFF82552F, "Croatian" to 0xFF8C528A, "Serbian" to 0xFF9E4B42,
        "Bulgarian" to 0xFF6D7A3C, "Turkish" to 0xFF21857A, "Egyptian-Arab" to 0xFF227D58,
        "Berber" to 0xFFB0702D, "Berber-Arab" to 0xFF8C7235, "Irish" to 0xFF2D8A4E,
        "Scottish" to 0xFF306499, "Welsh" to 0xFF4B8A3B,
        "Northman" to 0xFF5B6770, "Riverlander" to 0xFF2D6C99, "Valeman" to 0xFF4980BA,
        "Ironborn" to 0xFF3D454F, "Westerman" to 0xFF9E2828, "Crownlander" to 0xFFC79B2A,
        "Reachman" to 0xFF3E8044, "Stormlander" to 0xFFB08B24, "Dornish" to 0xFFD16E28,
        "Free Folk" to 0xFF6D8AA3, "Black Brother" to 0xFF282D33
    )

    private val RICH_PALETTE = listOf(
        0xFFB8332A, 0xFF2B5C9E, 0xFFD49226, 0xFF2D8A4E, 0xFF7C4D94, 0xFF1E7A5F,
        0xFFC45232, 0xFF3A7D96, 0xFF993875, 0xFF6E8538, 0xFFC96828, 0xFF3F6EA8,
        0xFF8C5532, 0xFF2C8A78, 0xFFA67A28, 0xFF82286C, 0xFF4A8A45, 0xFFB8425E,
        0xFF2E6E8A, 0xFFAD5E2A, 0xFF60529E, 0xFF9C7B28, 0xFF348262, 0xFFBA3E3E
    )

    private var cachedStaticOverlay: StaticMapOverlay? = null
    private var cachedWesterosOverlay: StaticMapOverlay? = null
    private var cachedAtlasKey: String = ""
    private var cachedAtlas: AtlasGeometry? = null
    private val mapJson = Json { ignoreUnknownKeys = true }

    const val WESTEROS_MAP_W = 1000f
    const val WESTEROS_MAP_H = 620f

    fun lonLatToXY(lon: Double, lat: Double, isWesteros: Boolean = false): Offset {
        if (isWesteros) return Offset(lon.toFloat(), lat.toFloat())
        val x = SCALE * Math.toRadians(lon - CENTER_LON) + TX
        val clampedLat = lat.coerceIn(-85.0, 85.0)
        val mercY = ln(tan(PI / 4.0 + Math.toRadians(clampedLat) / 2.0))
        val y = SCALE * (CENTER_Y_MERC - mercY) + TY
        return Offset(x.toFloat(), y.toFloat())
    }

    private fun buildRingsPath(rings: List<List<Float>>): Path = Path().apply {
        fillType = PathFillType.EvenOdd
        for (ring in rings) {
            if (ring.size < 6) continue
            moveTo(ring[0], ring[1])
            var idx = 2
            while (idx + 1 < ring.size) {
                lineTo(ring[idx], ring[idx + 1])
                idx += 2
            }
            close()
        }
    }

    fun getStaticOverlay(context: Context, eraId: String = "452ad"): StaticMapOverlay {
        if (eraId == "agot") {
            cachedWesterosOverlay?.let { return it }
            return try {
                val raw = context.assets.open("map_westeros.json").bufferedReader().use { it.readText() }
                val data = mapJson.decodeFromString<WesterosMapData>(raw)
                val landPath = buildRingsPath(data.landRings)
                val essosPath = if (data.essosRings.isNotEmpty()) buildRingsPath(data.essosRings) else null
                val wallPath = if (data.wallLine.size >= 4) {
                    Path().apply {
                        moveTo(data.wallLine[0], data.wallLine[1])
                        var i = 2
                        while (i + 1 < data.wallLine.size) {
                            lineTo(data.wallLine[i], data.wallLine[i + 1])
                            i += 2
                        }
                    }
                } else null
                val riverPaths = data.rivers.mapNotNull { pts ->
                    if (pts.size < 2) null
                    else Path().apply {
                        moveTo(pts[0][0], pts[0][1])
                        for (i in 1 until pts.size) {
                            lineTo(pts[i][0], pts[i][1])
                        }
                    }
                }
                val mtnNodes = data.mountains.map { Offset(it.x, it.y) }
                StaticMapOverlay(
                    landPath = landPath,
                    riverPaths = riverPaths,
                    mountainNodes = mtnNodes,
                    essosPath = essosPath,
                    wallPath = wallPath,
                    seaLabels = data.seaLabels,
                    westerosPresets = data.regionPresets,
                    isWesteros = true
                ).also { cachedWesterosOverlay = it }
            } catch (_: Exception) {
                StaticMapOverlay(Path(), emptyList(), emptyList(), isWesteros = true)
            }
        }

        cachedStaticOverlay?.let { return it }
        val landPath = Path().apply { fillType = PathFillType.EvenOdd }
        try {
            val raw = context.assets.open("map_land.json").bufferedReader().use { it.readText() }
            val rings = mapJson.decodeFromString<List<List<Float>>>(raw)
            for (ring in rings) {
                if (ring.size < 6) continue
                landPath.moveTo(ring[0], ring[1])
                var idx = 2
                while (idx + 1 < ring.size) {
                    landPath.lineTo(ring[idx], ring[idx + 1])
                    idx += 2
                }
                landPath.close()
            }
        } catch (_: Exception) {
        }

        val riverPaths = GameCatalogs.HISTORICAL_RIVERS.mapNotNull { pts ->
            if (pts.size < 2) null
            else Path().apply {
                val first = lonLatToXY(pts[0].first, pts[0].second)
                moveTo(first.x, first.y)
                for (i in 1 until pts.size) {
                    val p = lonLatToXY(pts[i].first, pts[i].second)
                    lineTo(p.x, p.y)
                }
            }
        }

        val mtnNodes = GameCatalogs.MOUNTAIN_PEAKS.map { (lon, lat) -> lonLatToXY(lon, lat) }
        return StaticMapOverlay(landPath, riverPaths, mtnNodes).also { cachedStaticOverlay = it }
    }

    fun getOrBuildAtlas(counties: Map<String, County>, isWesteros: Boolean = false): AtlasGeometry {
        val key = "${if (isWesteros) "ws" else "eu"}_${counties.size}_${counties.keys.firstOrNull() ?: ""}"
        val existing = cachedAtlas
        if (existing != null && cachedAtlasKey == key) return existing
        val built = buildAtlasGeometry(counties, isWesteros)
        cachedAtlasKey = key
        cachedAtlas = built
        return built
    }

    private fun hashPair(a: String, b: String): Long {
        val key = if (a < b) "$a|$b" else "$b|$a"
        var h = 2166136261L
        for (ch in key) {
            h = h xor ch.code.toLong()
            h = (h * 16777619L) and 0xFFFFFFFFL
        }
        return h
    }

    private fun hashColor(key: String): Long {
        var h = 2166136261L
        for (ch in key) {
            h = h xor ch.code.toLong()
            h = (h * 16777619L) and 0xFFFFFFFFL
        }
        return RICH_PALETTE[(h % RICH_PALETTE.size).toInt()]
    }

    private fun parseHexColor(hex: String, fallback: Long = 0xFF8E2920): Long {
        val clean = hex.removePrefix("#")
        if (clean.length != 6) return fallback
        return try {
            0xFF000000L or clean.toLong(16)
        } catch (_: Exception) {
            fallback
        }
    }

    private fun adjustRgb(argb: Long, key: String, strength: Int): Color {
        var h = 0L
        for (ch in key) {
            h = (h * 37L + ch.code.toLong()) and 0xFFFFFFFFL
        }
        val rShift = (((h % 7L) - 3L) * strength).toInt()
        val gShift = ((((h shr 3) % 7L) - 3L) * strength).toInt()
        val bShift = ((((h shr 6) % 7L) - 3L) * strength).toInt()
        val r = (((argb shr 16) and 0xFF).toInt() + rShift).coerceIn(22, 242)
        val g = (((argb shr 8) and 0xFF).toInt() + gShift).coerceIn(22, 242)
        val b = ((argb and 0xFF).toInt() + bShift).coerceIn(22, 242)
        return Color(r, g, b)
    }

    fun getCountyFillColor(state: GameState, county: County, mode: MapMode, cachedTopLiegeId: String? = null): Color {
        return when (mode) {
            MapMode.REALM -> {
                val topId = cachedTopLiegeId ?: SimulationEngine.getTopLiegeId(state, county.holderId)
                val top = state.characters[topId]
                val dyn = top?.let { state.dynasties[it.dynastyId] }
                val base = parseHexColor(dyn?.color ?: "", hashColor(topId))
                adjustRgb(base, county.id, 4)
            }
            MapMode.EMPIRE -> adjustRgb(EMPIRE_COLORS[county.deJureEmpireId] ?: hashColor(county.deJureEmpireId), county.id, 3)
            MapMode.KINGDOM -> adjustRgb(KINGDOM_COLORS[county.deJureKingdomId] ?: hashColor(county.deJureKingdomId), county.id, 4)
            MapMode.DUCHY -> adjustRgb(hashColor(county.duchyId), county.id, 3)
            MapMode.COUNTY -> adjustRgb(hashColor(county.id), county.duchyId, 6)
            MapMode.TRADE -> {
                val commId = GameCatalogs.getCountyTradeCommodity(county)
                val base = GameCatalogs.TRADE_COMMODITIES[commId]?.color ?: 0xFFB89B34
                adjustRgb(base, county.id, 4)
            }
            MapMode.RELIGION -> Color(FAITH_COLORS[county.faith] ?: hashColor(county.faith))
            MapMode.CULTURE -> adjustRgb(CULTURE_COLORS[county.culture] ?: hashColor(county.culture), county.culture, 3)
            MapMode.DEVELOPMENT -> {
                val t = (county.development / 36f).coerceIn(0f, 1f)
                Color(
                    red = (140 + t * 90).toInt(),
                    green = (92 + t * 112).toInt(),
                    blue = (42 + t * 40).toInt()
                )
            }
            MapMode.CONTROL -> {
                val t = (county.control / 100f).coerceIn(0f, 1f)
                Color(
                    red = (195 - t * 145).toInt(),
                    green = (48 + t * 102).toInt(),
                    blue = (38 + t * 34).toInt()
                )
            }
        }
    }

    fun computeCountyFillColors(
        state: GameState,
        mode: MapMode,
        topLiegeByCounty: Map<String, String>
    ): Map<String, Color> {
        val result = HashMap<String, Color>(state.counties.size)
        for ((cid, c) in state.counties) {
            result[cid] = getCountyFillColor(state, c, mode, topLiegeByCounty[cid])
        }
        return result
    }

    private fun clipEdgesHalfPlane(
        edges: List<PolyEdge>,
        sa: Offset,
        sb: Offset,
        neighborId: String
    ): List<PolyEdge> {
        if (edges.isEmpty()) return edges
        val mx = (sa.x + sb.x) * 0.5f
        val my = (sa.y + sb.y) * 0.5f
        val nx = sb.x - sa.x
        val ny = sb.y - sa.y
        val normLen = hypot(nx, ny)
        if (normLen < 1e-5f) return edges
        val eps = 1e-4f * normLen

        val kept = ArrayList<PolyEdge>(edges.size + 2)
        var enterPt: Offset? = null
        var exitPt: Offset? = null
        var insertIdx = -1

        for (edge in edges) {
            val d1 = (edge.p1.x - mx) * nx + (edge.p1.y - my) * ny
            val d2 = (edge.p2.x - mx) * nx + (edge.p2.y - my) * ny
            val in1 = d1 <= eps
            val in2 = d2 <= eps

            when {
                in1 && in2 -> kept.add(edge)
                in1 && !in2 -> {
                    val denom = d1 - d2
                    val t = if (abs(denom) < 1e-7f) 0f else (d1 / denom).coerceIn(0f, 1f)
                    val cut = Offset(edge.p1.x + t * (edge.p2.x - edge.p1.x), edge.p1.y + t * (edge.p2.y - edge.p1.y))
                    if (hypot(cut.x - edge.p1.x, cut.y - edge.p1.y) > 1e-3f) {
                        kept.add(PolyEdge(edge.p1, cut, edge.neighborId))
                    }
                    exitPt = cut
                    insertIdx = kept.size
                }
                !in1 && in2 -> {
                    val denom = d1 - d2
                    val t = if (abs(denom) < 1e-7f) 0f else (d1 / denom).coerceIn(0f, 1f)
                    val cut = Offset(edge.p1.x + t * (edge.p2.x - edge.p1.x), edge.p1.y + t * (edge.p2.y - edge.p1.y))
                    enterPt = cut
                    if (hypot(edge.p2.x - cut.x, edge.p2.y - cut.y) > 1e-3f) {
                        kept.add(PolyEdge(cut, edge.p2, edge.neighborId))
                    }
                }
            }
        }

        if (exitPt != null && enterPt != null && insertIdx >= 0 && hypot(enterPt.x - exitPt.x, enterPt.y - exitPt.y) > 1e-3f) {
            kept.add(insertIdx, PolyEdge(exitPt, enterPt, neighborId))
        }
        return kept
    }

    private fun perturbSegment(p1: Offset, p2: Offset, aId: String, bId: String?): List<Offset> {
        val len = hypot(p2.x - p1.x, p2.y - p1.y)
        if (bId == null || len < 4f) return listOf(p1, p2)

        val canonicalForward = p1.x < p2.x || (abs(p1.x - p2.x) < 1e-3f && p1.y <= p2.y)
        val sA = if (canonicalForward) p1 else p2
        val sB = if (canonicalForward) p2 else p1

        val dx = sB.x - sA.x
        val dy = sB.y - sA.y
        val norm = max(1f, hypot(dx, dy))
        val px = -dy / norm
        val py = dx / norm

        val h = hashPair(aId, bId)
        val amp = min(1.6f, norm * 0.06f)
        val w1 = (((h % 101L).toFloat() / 100f) - 0.5f) * 2f * amp * 0.55f
        val w2 = ((((h shr 7) % 101L).toFloat() / 100f) - 0.5f) * 2f * amp
        val w3 = ((((h shr 14) % 101L).toFloat() / 100f) - 0.5f) * 2f * amp * 0.55f

        val q1 = Offset(sA.x + dx * 0.25f + px * w1, sA.y + dy * 0.25f + py * w1)
        val q2 = Offset(sA.x + dx * 0.50f + px * w2, sA.y + dy * 0.50f + py * w2)
        val q3 = Offset(sA.x + dx * 0.75f + px * w3, sA.y + dy * 0.75f + py * w3)
        val pts = listOf(sA, q1, q2, q3, sB)
        return if (canonicalForward) pts else pts.reversed()
    }

    private fun buildAtlasGeometry(counties: Map<String, County>, isWesteros: Boolean = false): AtlasGeometry {
        val list = counties.values.toList()
        val seeds = HashMap<String, Offset>(list.size)
        for (c in list) {
            val lon = c.capitalLonLat.getOrNull(0) ?: if (isWesteros) 495.0 else 15.0
            val lat = c.capitalLonLat.getOrNull(1) ?: if (isWesteros) 315.0 else 45.0
            seeds[c.id] = lonLatToXY(lon, lat, isWesteros)
        }

        val countyGeos = HashMap<String, CountyGeo>(list.size)
        val seenEdges = HashSet<String>()
        val sharedEdges = ArrayList<SharedBorderEdge>()

        for (i in list.indices) {
            val a = list[i]
            val sa = seeds[a.id]!!
            val radius = if (isWesteros) 118f else 42f
            val sides = 18
            var edges = ArrayList<PolyEdge>(sides)
            for (k in 0 until sides) {
                val ang1 = (k.toDouble() / sides) * Math.PI * 2.0
                val ang2 = ((k + 1).toDouble() / sides) * Math.PI * 2.0
                edges.add(
                    PolyEdge(
                        Offset((sa.x + cos(ang1) * radius).toFloat(), (sa.y + sin(ang1) * radius).toFloat()),
                        Offset((sa.x + cos(ang2) * radius).toFloat(), (sa.y + sin(ang2) * radius).toFloat()),
                        null
                    )
                )
            }

            val candidates = ArrayList<Pair<String, Float>>()
            for (j in list.indices) {
                if (i == j) continue
                val b = list[j]
                val sb = seeds[b.id]!!
                val dist = hypot(sb.x - sa.x, sb.y - sa.y)
                if (dist < radius * 2.1f) candidates.add(b.id to dist)
            }
            candidates.sortBy { it.second }

            var clippedEdges: List<PolyEdge> = edges
            for ((candId, _) in candidates) {
                clippedEdges = clipEdgesHalfPlane(clippedEdges, sa, seeds[candId]!!, candId)
            }

            val allPts = ArrayList<Offset>()
            for (e in clippedEdges) {
                val segPts = perturbSegment(e.p1, e.p2, a.id, e.neighborId)
                if (allPts.isEmpty()) allPts.addAll(segPts)
                else allPts.addAll(segPts.drop(1))

                if (e.neighborId != null && hypot(e.p2.x - e.p1.x, e.p2.y - e.p1.y) > 2.0f) {
                    val edgeKey = if (a.id < e.neighborId) "${a.id}|${e.neighborId}" else "${e.neighborId}|${a.id}"
                    if (seenEdges.add(edgeKey)) {
                        val b = counties[e.neighborId]
                        val sb = seeds[e.neighborId]
                        if (b != null && sb != null && (a.duchyId == b.duchyId || hypot(sb.x - sa.x, sb.y - sa.y) < (if (isWesteros) 190f else 88f))) {
                            var eMinX = Float.MAX_VALUE
                            var eMinY = Float.MAX_VALUE
                            var eMaxX = -Float.MAX_VALUE
                            var eMaxY = -Float.MAX_VALUE
                            val edgePath = Path().apply {
                                moveTo(segPts.first().x, segPts.first().y)
                                for (pt in segPts) {
                                    if (pt.x < eMinX) eMinX = pt.x
                                    if (pt.y < eMinY) eMinY = pt.y
                                    if (pt.x > eMaxX) eMaxX = pt.x
                                    if (pt.y > eMaxY) eMaxY = pt.y
                                }
                                for (idx in 1 until segPts.size) lineTo(segPts[idx].x, segPts[idx].y)
                            }
                            sharedEdges.add(
                                SharedBorderEdge(
                                    key = edgeKey,
                                    aId = a.id,
                                    bId = b.id,
                                    sameDuchy = a.duchyId == b.duchyId,
                                    sameKingdom = a.deJureKingdomId == b.deJureKingdomId,
                                    sameEmpire = a.deJureEmpireId == b.deJureEmpireId,
                                    path = edgePath,
                                    minX = eMinX,
                                    minY = eMinY,
                                    maxX = eMaxX,
                                    maxY = eMaxY
                                )
                            )
                        }
                    }
                }
            }

            if (allPts.size > 2 && hypot(allPts.last().x - allPts.first().x, allPts.last().y - allPts.first().y) < 1e-3f) {
                allPts.removeAt(allPts.lastIndex)
            }
            var pMinX = Float.MAX_VALUE
            var pMinY = Float.MAX_VALUE
            var pMaxX = -Float.MAX_VALUE
            var pMaxY = -Float.MAX_VALUE
            for (pt in allPts) {
                if (pt.x < pMinX) pMinX = pt.x
                if (pt.y < pMinY) pMinY = pt.y
                if (pt.x > pMaxX) pMaxX = pt.x
                if (pt.y > pMaxY) pMaxY = pt.y
            }
            val polyPath = Path().apply {
                fillType = PathFillType.NonZero
                if (allPts.size >= 3) {
                    moveTo(allPts[0].x, allPts[0].y)
                    for (idx in 1 until allPts.size) lineTo(allPts[idx].x, allPts[idx].y)
                    close()
                }
            }
            countyGeos[a.id] = CountyGeo(a.id, allPts, polyPath, sa, a.duchyId, pMinX, pMinY, pMaxX, pMaxY)
        }

        data class Accum(val name: String, var sx: Float = 0f, var sy: Float = 0f, var count: Int = 0)
        val duchyMap = HashMap<String, Accum>()
        val kingMap = HashMap<String, Accum>()
        val empMap = HashMap<String, Accum>()

        for (c in list) {
            val s = seeds[c.id]!!
            val d = duchyMap.getOrPut(c.duchyId) { Accum(c.duchyName.removePrefix("Duchy of ")) }
            d.sx += s.x; d.sy += s.y; d.count += 1

            val k = kingMap.getOrPut(c.deJureKingdomId) { Accum(c.deJureKingdom.removePrefix("Kingdom of ").uppercase()) }
            k.sx += s.x; k.sy += s.y; k.count += 1

            val e = empMap.getOrPut(c.deJureEmpireId) { Accum(c.deJureEmpireName.uppercase()) }
            e.sx += s.x; e.sy += s.y; e.count += 1
        }

        return AtlasGeometry(
            counties = countyGeos,
            sharedEdges = sharedEdges,
            duchyCentroids = duchyMap.map { (id, v) -> RegionCentroid(id, v.name, v.sx / v.count, v.sy / v.count, v.count) },
            kingdomCentroids = kingMap.map { (id, v) -> RegionCentroid(id, v.name, v.sx / v.count, v.sy / v.count, v.count) },
            empireCentroids = empMap.map { (id, v) -> RegionCentroid(id, v.name, v.sx / v.count, v.sy / v.count, v.count) }
        )
    }

    fun pointInPolygon(pt: Offset, poly: List<Offset>): Boolean {
        if (poly.size < 3) return false
        var inside = false
        var j = poly.size - 1
        for (i in poly.indices) {
            val xi = poly[i].x
            val yi = poly[i].y
            val xj = poly[j].x
            val yj = poly[j].y
            val intersect = ((yi > pt.y) != (yj > pt.y)) &&
                (pt.x < (xj - xi) * (pt.y - yi) / ((yj - yi).let { if (abs(it) < 1e-6f) 1e-6f else it }) + xi)
            if (intersect) inside = !inside
            j = i
        }
        return inside
    }
}
