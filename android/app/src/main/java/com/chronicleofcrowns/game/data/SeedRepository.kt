package com.chronicleofcrowns.game.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.chronicleofcrowns.game.model.ChronicleEntry
import com.chronicleofcrowns.game.model.GameState
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.io.File

@Serializable
data class SaveSlotMeta(
    val slotId: String,
    val label: String = "",
    val exists: Boolean = false,
    val rulerName: String = "",
    val primaryTitle: String = "",
    val eraId: String = "452ad",
    val year: Int = 452,
    val month: Int = 1,
    val day: Int = 1,
    val countyCount: Int = 0,
    val savedAtMs: Long = 0L,
    val isAutosave: Boolean = false
)

object SeedRepository {
    const val SLOT_AUTO = "autosave"
    val MANUAL_SLOTS = listOf("slot_1", "slot_2", "slot_3")
    val ALL_SLOTS = listOf(SLOT_AUTO) + MANUAL_SLOTS

    private const val LEGACY_SAVE_FILE = "chronicle_save_v1.json"

    val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        coerceInputValues = true
    }

    private val eraPreviewCache = HashMap<String, GameState>()
    private val artBitmapCache = HashMap<String, ImageBitmap>()
    private val saveLock = Any()

    private fun slotFile(context: Context, slotId: String): File =
        File(context.filesDir, if (slotId == SLOT_AUTO) "chronicle_save_auto.json" else "chronicle_save_$slotId.json")

    private fun slotMetaFile(context: Context, slotId: String): File =
        File(context.filesDir, if (slotId == SLOT_AUTO) "chronicle_save_auto.meta.json" else "chronicle_save_$slotId.meta.json")

    private fun slotLabel(slotId: String): String = when (slotId) {
        SLOT_AUTO -> "Autosave"
        "slot_1" -> "Slot I"
        "slot_2" -> "Slot II"
        "slot_3" -> "Slot III"
        else -> slotId
    }

    private fun buildMeta(slotId: String, state: GameState): SaveSlotMeta {
        val player = state.characters[state.playerId]
        val realmCount = state.counties.values.count { it.holderId == state.playerId }
        return SaveSlotMeta(
            slotId = slotId,
            label = slotLabel(slotId),
            exists = true,
            rulerName = if (player != null) "${player.titlePrefix} ${player.firstName}" else "Unknown Sovereign",
            primaryTitle = player?.primaryTitle ?: "",
            eraId = state.eraId,
            year = state.year,
            month = state.month,
            day = state.day,
            countyCount = realmCount,
            savedAtMs = System.currentTimeMillis(),
            isAutosave = slotId == SLOT_AUTO
        )
    }

    fun loadInitialGameState(
        context: Context,
        bookmarkOrEraId: String,
        customPlayerId: String? = null
    ): GameState {
        val foundBookmark = GameCatalogs.BOOKMARK_SCENARIOS.find { it.id == bookmarkOrEraId }
        val eraId = when {
            bookmarkOrEraId == "452ad" || bookmarkOrEraId == "1066ad" || bookmarkOrEraId == "agot" -> bookmarkOrEraId
            foundBookmark != null -> foundBookmark.eraId
            else -> "452ad"
        }

        val assetName = when (eraId) {
            "1066ad" -> "seed_1066ad.json"
            "agot" -> "seed_agot.json"
            else -> "seed_452ad.json"
        }
        val raw = context.assets.open(assetName).bufferedReader().use { it.readText() }
        val base = json.decodeFromString<GameState>(raw)

        val desiredPlayerId = customPlayerId ?: foundBookmark?.playerId ?: base.playerId
        val targetPlayer = base.characters[desiredPlayerId]
        if (desiredPlayerId == base.playerId || targetPlayer == null) {
            return base
        }

        val yearSuffix = if (eraId == "agot") "AC" else "AD"
        val newChronicle = listOf(
            ChronicleEntry(
                id = "chr_start_$desiredPlayerId",
                year = base.year,
                month = base.month,
                text = "Chronicle commenced under ${targetPlayer.titlePrefix} ${targetPlayer.firstName} of ${targetPlayer.primaryTitle} (${base.year} $yearSuffix).",
                category = "dynasty"
            )
        ) + base.chronicle

        val updatedArmies = if (eraId == "agot") {
            val baseArmy = base.armies["army_player"]
            val capId = targetPlayer.capitalCountyId ?: base.counties.values.firstOrNull { it.holderId == desiredPlayerId }?.id
            if (baseArmy != null && capId != null) {
                base.armies + ("army_player" to baseArmy.copy(
                    ownerId = desiredPlayerId,
                    name = "${targetPlayer.firstName}’s Household Host",
                    countyId = capId,
                    commanderId = desiredPlayerId
                ))
            } else {
                base.armies
            }
        } else {
            base.armies
        }

        val updatedEvents = if (eraId == "agot" && base.pendingEvents.isNotEmpty()) {
            val first = base.pendingEvents.first()
            listOf(
                first.copy(
                    title = foundBookmark?.let { "${it.title} · ${base.year} AC" } ?: first.title,
                    illustration = foundBookmark?.illustration ?: first.illustration,
                    involvedCharacterIds = listOf(desiredPlayerId)
                )
            ) + base.pendingEvents.drop(1)
        } else {
            base.pendingEvents
        }

        return base.copy(
            playerId = desiredPlayerId,
            armies = updatedArmies,
            pendingEvents = updatedEvents,
            chronicle = newChronicle
        )
    }

    fun getCampaignPreview(context: Context, eraId: String): GameState {
        return eraPreviewCache.getOrPut(eraId) {
            loadInitialGameState(context, eraId)
        }
    }

    fun listSaveSlots(context: Context): List<SaveSlotMeta> {
        migrateLegacySaveIfNeeded(context)
        return ALL_SLOTS.map { getSaveSlotMeta(context, it) }
    }

    fun getSaveSlotMeta(context: Context, slotId: String): SaveSlotMeta {
        val metaF = slotMetaFile(context, slotId)
        val dataF = slotFile(context, slotId)
        if (!dataF.exists() || dataF.length() <= 100L) {
            return SaveSlotMeta(slotId = slotId, label = slotLabel(slotId), exists = false, isAutosave = slotId == SLOT_AUTO)
        }
        if (metaF.exists()) {
            try {
                val parsed = json.decodeFromString<SaveSlotMeta>(metaF.readText())
                return parsed.copy(exists = true, label = slotLabel(slotId), isAutosave = slotId == SLOT_AUTO)
            } catch (_: Exception) {
            }
        }
        return SaveSlotMeta(
            slotId = slotId,
            label = slotLabel(slotId),
            exists = true,
            rulerName = "Saved Chronicle",
            savedAtMs = dataF.lastModified(),
            isAutosave = slotId == SLOT_AUTO
        )
    }

    private fun migrateLegacySaveIfNeeded(context: Context) {
        synchronized(saveLock) {
            val legacy = File(context.filesDir, LEGACY_SAVE_FILE)
            val auto = slotFile(context, SLOT_AUTO)
            if (legacy.exists() && legacy.length() > 100L && !auto.exists()) {
                try {
                    legacy.copyTo(auto, overwrite = false)
                    val parsed = json.decodeFromString<GameState>(auto.readText())
                    val meta = buildMeta(SLOT_AUTO, parsed)
                    slotMetaFile(context, SLOT_AUTO).writeText(json.encodeToString(SaveSlotMeta.serializer(), meta))
                } catch (_: Exception) {
                }
            }
        }
    }

    fun hasSavedGame(context: Context): Boolean {
        migrateLegacySaveIfNeeded(context)
        return ALL_SLOTS.any {
            val f = slotFile(context, it)
            f.exists() && f.length() > 100L
        }
    }

    fun saveGameState(context: Context, state: GameState, slotId: String = SLOT_AUTO): SaveSlotMeta? {
        synchronized(saveLock) {
            return try {
                val file = slotFile(context, slotId)
                val tmp = File(context.filesDir, "${file.name}.tmp")
                tmp.writeText(json.encodeToString(GameState.serializer(), state))
                if (!tmp.renameTo(file)) {
                    tmp.copyTo(file, overwrite = true)
                    tmp.delete()
                }
                val meta = buildMeta(slotId, state)
                val metaFile = slotMetaFile(context, slotId)
                val metaTmp = File(context.filesDir, "${metaFile.name}.tmp")
                metaTmp.writeText(json.encodeToString(SaveSlotMeta.serializer(), meta))
                if (!metaTmp.renameTo(metaFile)) {
                    metaTmp.copyTo(metaFile, overwrite = true)
                    metaTmp.delete()
                }
                meta
            } catch (_: Exception) {
                null
            }
        }
    }

    fun loadSavedGame(context: Context, slotId: String = SLOT_AUTO): GameState? {
        migrateLegacySaveIfNeeded(context)
        return try {
            val file = slotFile(context, slotId).takeIf { it.exists() }
                ?: if (slotId == SLOT_AUTO) File(context.filesDir, LEGACY_SAVE_FILE) else null
                ?: return null
            if (!file.exists()) return null
            val parsed = json.decodeFromString<GameState>(file.readText())
            if (parsed.playerId.isBlank() || parsed.counties.isEmpty()) null else parsed
        } catch (_: Exception) {
            null
        }
    }

    fun deleteSaveSlot(context: Context, slotId: String) {
        synchronized(saveLock) {
            try {
                slotFile(context, slotId).delete()
                slotMetaFile(context, slotId).delete()
                if (slotId == SLOT_AUTO) {
                    File(context.filesDir, LEGACY_SAVE_FILE).delete()
                }
            } catch (_: Exception) {
            }
        }
    }

    fun clearSavedGame(context: Context) {
        deleteSaveSlot(context, SLOT_AUTO)
    }

    fun loadIllustrationBitmap(context: Context, key: String): ImageBitmap? {
        val fileName = when (key) {
            "birth" -> "art/birth.jpg"
            "throne" -> "art/throne.jpg"
            "battle" -> "art/battle.jpg"
            "intrigue" -> "art/intrigue.jpg"
            "feast" -> "art/feast.jpg"
            "hunt" -> "art/hunt.jpg"
            "plague" -> "art/plague.jpg"
            "crusade" -> "art/crusade.jpg"
            "trade" -> "art/trade.jpg"
            "tourney" -> "art/tourney.jpg"
            "omen" -> "art/omen.jpg"
            "coronation" -> "art/coronation.jpg"
            "iron_throne" -> "art/iron_throne.jpg"
            "dragon_fire" -> "art/dragon_fire.jpg"
            "winter_wall" -> "art/winter_wall.jpg"
            "dungeon_trial" -> "art/dungeon_trial.jpg"
            "storm_fleet" -> "art/storm_fleet.jpg"
            "war_council" -> "art/war_council.jpg"
            else -> "art/vellum.jpg"
        }
        artBitmapCache[fileName]?.let { return it }
        return try {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.assets.open(fileName).use { BitmapFactory.decodeStream(it, null, bounds) }
            var sample = 1
            while (bounds.outWidth / sample > 1024 || bounds.outHeight / sample > 1024) {
                sample *= 2
            }
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            val bmp: Bitmap? = context.assets.open(fileName).use { BitmapFactory.decodeStream(it, null, opts) }
            bmp?.asImageBitmap()?.also { artBitmapCache[fileName] = it }
        } catch (_: Exception) {
            null
        }
    }
}
