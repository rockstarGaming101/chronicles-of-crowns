
package com.chronicleofcrowns.game.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Save
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.data.SaveSlotMeta
import com.chronicleofcrowns.game.data.SeedRepository
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.BookmarkScenario
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.model.MapMode
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.components.CoatOfArmsBadge
import com.chronicleofcrowns.game.ui.components.RealmMapCanvas
import com.chronicleofcrowns.game.ui.theme.CardBorder
import com.chronicleofcrowns.game.ui.theme.CardShape
import com.chronicleofcrowns.game.ui.theme.ChronicleColors
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

@Composable
fun TitleScreen(
    saveSlots: List<SaveSlotMeta>,
    onLoadSlot: (slotId: String) -> Unit,
    onDeleteSlot: (slotId: String) -> Unit,
    onStartBookmark: (bookmarkId: String) -> Unit,
    onStartCustomRuler: (eraId: String, rulerId: String) -> Unit
) {
    val context = LocalContext.current
    var selectedEra by remember { mutableStateOf("452ad") }
    var explorerOpen by remember { mutableStateOf(false) }
    var showGuideModal by remember { mutableStateOf(false) }
    var explorerMapMode by remember { mutableStateOf(MapMode.REALM) }
    var selectedCountyId by remember { mutableStateOf<String?>(null) }

    val previewState by produceState<GameState?>(initialValue = null, selectedEra) {
        value = withContext(Dispatchers.IO) {
            SeedRepository.getCampaignPreview(context, selectedEra)
        }
    }

    val eraBookmarks = remember(selectedEra) {
        GameCatalogs.BOOKMARK_SCENARIOS.filter { it.eraId == selectedEra }
    }

    val throneBmp by produceState<androidx.compose.ui.graphics.ImageBitmap?>(
        initialValue = null,
        context
    ) {
        value = withContext(Dispatchers.IO) {
            SeedRepository.loadIllustrationBitmap(context, "throne")
        }
    }

    val anySaveExists = remember(saveSlots) {
        saveSlots.any { it.exists }
    }

    // Fix: use a local value instead of smart-casting a delegated property.
    val loadedThroneBitmap = throneBmp

    BackHandler(enabled = showGuideModal || explorerOpen) {
        if (showGuideModal) showGuideModal = false else explorerOpen = false
    }

    if (showGuideModal) {
        GameGuideDialog(onClose = { showGuideModal = false })
    }

    if (explorerOpen) {
        val loadedPreview = previewState
        val pickedCounty = loadedPreview?.let { ps ->
            selectedCountyId?.let { ps.counties[it] }
        }
        val pickedHolder = pickedCounty?.let {
            loadedPreview.characters[it.holderId]
        }
        val pickedTop = pickedCounty?.let {
            val topId = SimulationEngine.getTopLiegeId(loadedPreview, it.holderId)
            loadedPreview.characters[topId]
        }
        val activeRuler = pickedTop ?: pickedHolder

        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(ChronicleColors.BgObsidian)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(ChronicleColors.BgPanel)
                    .border(0.5.dp, ChronicleColors.GoldBorder)
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        when (selectedEra) {
                            "agot" -> "298 AC · Westeros Atlas Explorer"
                            "1066ad" -> "1066 AD · World Atlas Explorer"
                            else -> "452 AD · World Atlas Explorer"
                        },
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        if (selectedEra == "agot") {
                            "Tap any hold across the Seven Kingdoms or Beyond the Wall"
                        } else {
                            "Tap any county across Europe, North Africa, or Persia"
                        },
                        style = MaterialTheme.typography.bodySmall
                    )
                }

                OutlinedButton(
                    onClick = { explorerOpen = false },
                    border = BorderStroke(1.dp, ChronicleColors.GoldRich)
                ) {
                    Text(
                        "Back",
                        color = ChronicleColors.GoldBright,
                        fontSize = 12.sp
                    )
                }
            }

            Box(
                modifier = Modifier.weight(1f),
                contentAlignment = Alignment.Center
            ) {
                if (loadedPreview != null) {
                    RealmMapCanvas(
                        state = loadedPreview,
                        mapMode = explorerMapMode,
                        onMapModeChange = { explorerMapMode = it },
                        selectedCountyId = selectedCountyId,
                        onSelectCounty = { selectedCountyId = it },
                        isTitleExplorer = true
                    )
                } else {
                    CircularProgressIndicator(
                        color = ChronicleColors.GoldBright
                    )
                }
            }

            Surface(
                color = ChronicleColors.BgPanel,
                border = BorderStroke(1.dp, ChronicleColors.GoldRich),
                modifier = Modifier.fillMaxWidth()
            ) {
                if (loadedPreview != null && pickedCounty != null && activeRuler != null) {
                    val dyn = loadedPreview.dynasties[activeRuler.dynastyId]
                    val realmCount = SimulationEngine.getRealmCounties(
                        loadedPreview,
                        activeRuler.id
                    ).size

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        CharacterPortrait(activeRuler, size = 50.dp)

                        if (dyn != null) {
                            CoatOfArmsBadge(dyn.coatOfArms, size = 32.dp)
                        }

                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "${activeRuler.titlePrefix} ${activeRuler.firstName} of ${activeRuler.primaryTitle}",
                                style = MaterialTheme.typography.titleSmall,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                if (selectedEra == "agot") {
                                    "${pickedCounty.name} (${pickedCounty.duchyName}) · ${activeRuler.culture} · $realmCount Holds"
                                } else {
                                    "${pickedCounty.name} (${pickedCounty.duchyName}) · ${activeRuler.faith} · $realmCount Counties"
                                },
                                style = MaterialTheme.typography.bodySmall,
                                maxLines = 2
                            )
                        }

                        Button(
                            onClick = {
                                onStartCustomRuler(selectedEra, activeRuler.id)
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = ChronicleColors.GoldRich,
                                contentColor = ChronicleColors.BgObsidian
                            )
                        ) {
                            Text(
                                "Play Ruler",
                                fontWeight = FontWeight.Bold,
                                fontSize = 12.sp
                            )
                        }
                    }
                } else {
                    Text(
                        if (selectedEra == "agot") {
                            "Tap any hold on the Westeros map to inspect its house, lord, and kingdom."
                        } else {
                            "Tap any territory on the campaign map to inspect its county, duchy, faith, and sovereign."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.padding(14.dp)
                    )
                }
            }
        }
        return
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(ChronicleColors.BgObsidian),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Surface(
                shape = RoundedCornerShape(14.dp),
                border = BorderStroke(1.5.dp, ChronicleColors.GoldRich),
                color = ChronicleColors.BgPanel,
                modifier = Modifier.fillMaxWidth()
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(175.dp)
                ) {
                    if (loadedThroneBitmap != null) {
                        Image(
                            bitmap = loadedThroneBitmap,
                            contentDescription = null,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.verticalGradient(
                                    listOf(
                                        Color(0x66140F0B),
                                        Color(0xCC140F0B),
                                        Color(0xF5140F0B)
                                    )
                                )
                            )
                    )

                    Column(
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .padding(16.dp)
                    ) {
                        Text(
                            "CHRONICLE OF CROWNS",
                            style = MaterialTheme.typography.displaySmall
                        )
                        Text(
                            "Late Antiquity & Medieval Grand Strategy (452 – 1453 AD)",
                            style = MaterialTheme.typography.bodyMedium,
                            color = ChronicleColors.TextIvory
                        )
                        Text(
                            "Demesne & Gavelkind · Plots & Favors · Classic Dynasty Strategy · Offline Portrait Engine",
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }
        }

        if (anySaveExists) {
            item {
                Surface(
                    shape = CardShape,
                    color = ChronicleColors.BgPanel,
                    border = BorderStroke(1.dp, ChronicleColors.GoldRich),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                Icons.Default.Save,
                                contentDescription = null,
                                tint = ChronicleColors.GoldBright,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                "Saved Chronicles",
                                style = MaterialTheme.typography.titleSmall,
                                color = ChronicleColors.GoldBright
                            )
                        }

                        saveSlots.forEach { slot ->
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = if (slot.exists) {
                                    ChronicleColors.BgPanelElevated
                                } else {
                                    ChronicleColors.BgObsidian.copy(alpha = 0.6f)
                                },
                                border = BorderStroke(
                                    0.8.dp,
                                    if (slot.exists) {
                                        ChronicleColors.GoldBorder
                                    } else {
                                        ChronicleColors.GoldBorder.copy(alpha = 0.4f)
                                    }
                                ),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 10.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            if (slot.exists) {
                                                "${slot.label} · ${slot.rulerName}"
                                            } else {
                                                "${slot.label} · Empty Slot"
                                            },
                                            fontSize = 12.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (slot.exists) {
                                                ChronicleColors.TextIvory
                                            } else {
                                                ChronicleColors.TextWarmMuted
                                            },
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis
                                        )

                                        if (slot.exists) {
                                            Text(
                                                "${slot.primaryTitle} · ${slot.day}/${slot.month}/${slot.year} ${if (slot.eraId == "agot") "AC" else "AD"} · ${slot.countyCount} counties",
                                                fontSize = 10.sp,
                                                color = ChronicleColors.TextWarmMuted,
                                                maxLines = 1,
                                                overflow = TextOverflow.Ellipsis
                                            )
                                        }
                                    }

                                    if (slot.exists) {
                                        Row(
                                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                                            verticalAlignment = Alignment.CenterVertically
                                        ) {
                                            Button(
                                                onClick = { onLoadSlot(slot.slotId) },
                                                colors = ButtonDefaults.buttonColors(
                                                    containerColor = ChronicleColors.Crimson,
                                                    contentColor = ChronicleColors.TextIvory
                                                ),
                                                contentPadding = PaddingValues(
                                                    horizontal = 10.dp,
                                                    vertical = 4.dp
                                                ),
                                                modifier = Modifier.height(30.dp)
                                            ) {
                                                Icon(
                                                    Icons.Default.PlayArrow,
                                                    contentDescription = null,
                                                    modifier = Modifier.size(14.dp)
                                                )
                                                Spacer(Modifier.width(2.dp))
                                                Text(
                                                    "Load",
                                                    fontSize = 10.sp,
                                                    fontWeight = FontWeight.Bold
                                                )
                                            }

                                            IconButton(
                                                onClick = { onDeleteSlot(slot.slotId) },
                                                modifier = Modifier.size(30.dp)
                                            ) {
                                                Icon(
                                                    Icons.Default.Delete,
                                                    contentDescription = "Delete Save",
                                                    tint = ChronicleColors.TextWarmMuted,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    EraSelectorCard(
                        title = "452 AD · Fall & Faith",
                        subtitle = "Post-Chalcedon, Attila, Marcian & Persia",
                        selected = selectedEra == "452ad",
                        onClick = {
                            selectedEra = "452ad"
                            if (explorerMapMode == MapMode.KINGDOM) {
                                explorerMapMode = MapMode.REALM
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )

                    EraSelectorCard(
                        title = "1066 AD · Fate of Kingdoms",
                        subtitle = "Normans, Byzantium, Seljuks & Capets",
                        selected = selectedEra == "1066ad",
                        onClick = {
                            selectedEra = "1066ad"
                            if (explorerMapMode == MapMode.KINGDOM) {
                                explorerMapMode = MapMode.REALM
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }

                EraSelectorCard(
                    title = "298 AC · Game of Thrones · Westeros",
                    subtitle = "Seven Kingdoms, The Wall & 23 Houses · No Faith System",
                    selected = selectedEra == "agot",
                    onClick = {
                        selectedEra = "agot"
                        explorerMapMode = MapMode.KINGDOM
                    },
                    modifier = Modifier.fillMaxWidth()
                )
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(
                    onClick = {
                        explorerOpen = true
                        selectedCountyId = null
                    },
                    enabled = previewState != null,
                    border = BorderStroke(1.dp, ChronicleColors.GoldRich),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    val countLabel = previewState?.counties?.size
                        ?.let { "($it Counties)" }
                        ?: "(Loading Map...)"

                    Text(
                        "Pick Any Ruler on Interactive Map $countLabel",
                        color = ChronicleColors.GoldBright,
                        fontWeight = FontWeight.SemiBold
                    )
                }

                OutlinedButton(
                    onClick = { showGuideModal = true },
                    border = BorderStroke(1.dp, ChronicleColors.GoldBorder),
                    shape = RoundedCornerShape(10.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(
                        Icons.Default.MenuBook,
                        contentDescription = null,
                        tint = ChronicleColors.GoldBright,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(
                        "Royal Codex: How to Play & All Systems Guide",
                        color = ChronicleColors.TextIvory,
                        fontWeight = FontWeight.SemiBold
                    )
                }
            }
        }

        items(eraBookmarks, key = { it.id }) { bm ->
            BookmarkCard(
                bookmark = bm,
                previewState = previewState,
                onPlay = { onStartBookmark(bm.id) }
            )
        }
    }
}

@Composable
private fun EraSelectorCard(
    title: String,
    subtitle: String,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = CardShape,
        color = if (selected) {
            ChronicleColors.BgPanelElevated
        } else {
            ChronicleColors.BgPanel
        },
        border = BorderStroke(
            if (selected) 1.8.dp else 1.dp,
            if (selected) ChronicleColors.GoldBright else ChronicleColors.GoldBorder
        ),
        modifier = modifier.clickable(onClick = onClick)
    ) {
        Column(modifier = Modifier.padding(10.dp)) {
            Text(
                title,
                style = MaterialTheme.typography.titleSmall,
                color = if (selected) {
                    ChronicleColors.GoldBright
                } else {
                    ChronicleColors.TextIvory
                }
            )
            Spacer(Modifier.height(2.dp))
            Text(
                subtitle,
                style = MaterialTheme.typography.bodySmall,
                maxLines = 2
            )
        }
    }
}

@Composable
private fun BookmarkCard(
    bookmark: BookmarkScenario,
    previewState: GameState?,
    onPlay: () -> Unit
) {
    val ruler = previewState?.characters?.get(bookmark.playerId)
    val dyn = ruler?.let {
        previewState?.dynasties?.get(it.dynastyId)
    }
    val stats = if (previewState != null && ruler != null) {
        SimulationEngine.getEffectiveStats(previewState, ruler.id)
    } else {
        null
    }

    Surface(
        shape = CardShape,
        color = ChronicleColors.BgPanel,
        border = CardBorder,
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onPlay)
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                CharacterPortrait(ruler, size = 58.dp)

                if (dyn != null) {
                    CoatOfArmsBadge(dyn.coatOfArms, size = 34.dp)
                }

                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        bookmark.title,
                        style = MaterialTheme.typography.titleMedium
                    )
                    Text(
                        bookmark.subtitle,
                        style = MaterialTheme.typography.bodySmall,
                        color = ChronicleColors.GoldRich
                    )

                    if (ruler != null && stats != null) {
                        val meta = if (bookmark.eraId == "agot") {
                            "${ruler.culture} · DIP ${stats.diplomacy} MAR ${stats.martial} STE ${stats.stewardship} INT ${stats.intrigue} LRN ${stats.learning}"
                        } else {
                            "${ruler.faith} · ${ruler.culture} · DIP ${stats.diplomacy} MAR ${stats.martial} STE ${stats.stewardship} INT ${stats.intrigue} LRN ${stats.learning}"
                        }

                        Text(
                            meta,
                            fontSize = 10.sp,
                            color = ChronicleColors.TextWarmMuted
                        )
                    }
                }
            }

            Spacer(Modifier.height(8.dp))

            Text(
                bookmark.summary,
                style = MaterialTheme.typography.bodyMedium
            )

            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    "Difficulty: ${bookmark.difficulty}",
                    style = MaterialTheme.typography.labelMedium
                )

                Button(
                    onClick = onPlay,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = ChronicleColors.GoldRich,
                        contentColor = ChronicleColors.BgObsidian
                    ),
                    contentPadding = PaddingValues(
                        horizontal = 16.dp,
                        vertical = 6.dp
                    )
                ) {
                    Text(
                        "Begin Chronicle",
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp
                    )
                }
            }
        }
    }
}
