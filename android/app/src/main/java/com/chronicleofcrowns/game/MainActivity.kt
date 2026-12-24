package com.chronicleofcrowns.game

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Gavel
import androidx.compose.material.icons.filled.Handshake
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material.icons.filled.WorkspacePremium
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.LifecycleOwner
import com.chronicleofcrowns.game.audio.SoundEngine
import com.chronicleofcrowns.game.data.GameCatalogs
import com.chronicleofcrowns.game.data.SaveSlotMeta
import com.chronicleofcrowns.game.data.SeedRepository
import com.chronicleofcrowns.game.engine.RealmMilitaryActions
import com.chronicleofcrowns.game.engine.SimulationEngine
import com.chronicleofcrowns.game.model.GameState
import com.chronicleofcrowns.game.model.MainTab
import com.chronicleofcrowns.game.model.MapMode
import com.chronicleofcrowns.game.ui.components.CharacterPortrait
import com.chronicleofcrowns.game.ui.components.CoatOfArmsBadge
import com.chronicleofcrowns.game.ui.components.RealmMapCanvas
import com.chronicleofcrowns.game.ui.screens.*
import com.chronicleofcrowns.game.ui.theme.ChronicleColors
import com.chronicleofcrowns.game.ui.theme.ChronicleTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = 0xFF140F0B.toInt()
        window.navigationBarColor = 0xFF140F0B.toInt()

        setContent {
            ChronicleTheme {
                ChronicleOfCrownsApp(lifecycleOwner = this@MainActivity)
            }
        }
    }
}

private data class LoadingBanner(
    val headline: String,
    val stageText: String,
    val progress: Float,
    val illustrationKey: String = "throne"
)

@Composable
fun ChronicleOfCrownsApp(lifecycleOwner: LifecycleOwner) {
    val context = LocalContext.current
    val ioScope = rememberCoroutineScope()
    val soundEngine = remember { SoundEngine() }

    var saveSlots by remember { mutableStateOf<List<SaveSlotMeta>>(emptyList()) }
    var loadingBanner by remember { mutableStateOf<LoadingBanner?>(LoadingBanner("Preparing the Realm", "Consulting royal annals...", 0.18f, "throne")) }
    var gameState by remember { mutableStateOf<GameState?>(null) }
    var activeTab by remember { mutableStateOf(MainTab.MAP) }
    var mapMode by remember { mutableStateOf(MapMode.REALM) }
    var selectedCountyId by remember { mutableStateOf<String?>(null) }
    var diplomacyTargetId by remember { mutableStateOf<String?>(null) }
    var showCheatModal by remember { mutableStateOf(false) }
    var showGuideModal by remember { mutableStateOf(false) }
    var showSaveSlotsModal by remember { mutableStateOf(false) }
    var saveFeedback by remember { mutableStateOf<String?>(null) }
    var soundMuted by remember { mutableStateOf(false) }
    var isAppForeground by remember { mutableStateOf(true) }

    fun updateGameState(next: GameState) {
        gameState = next
    }

    fun refreshSaveSlots() {
        ioScope.launch(Dispatchers.IO) {
            val list = SeedRepository.listSaveSlots(context)
            withContext(Dispatchers.Main) { saveSlots = list }
        }
    }

    fun persistSlotAsync(stateToSave: GameState, slotId: String, feedbackText: String? = null) {
        ioScope.launch(Dispatchers.IO) {
            val meta = SeedRepository.saveGameState(context, stateToSave, slotId)
            val list = SeedRepository.listSaveSlots(context)
            withContext(Dispatchers.Main) {
                saveSlots = list
                if (feedbackText != null) {
                    saveFeedback = if (meta != null) feedbackText else "Failed to write save slot."
                }
            }
        }
    }

    fun launchWithLoading(
        headline: String,
        illustrationKey: String,
        loader: suspend () -> GameState?,
        onLoaded: (GameState) -> Unit,
        onFailed: (() -> Unit)? = null
    ) {
        ioScope.launch {
            loadingBanner = LoadingBanner(headline, "Opening parchment archive...", 0.2f, illustrationKey)
            delay(140L)
            loadingBanner = LoadingBanner(headline, "Loading dynasties, titles & provinces...", 0.52f, illustrationKey)
            val loaded = withContext(Dispatchers.IO) { loader() }
            if (loaded != null) {
                loadingBanner = LoadingBanner(headline, "Plotting borders & armies...", 0.84f, illustrationKey)
                delay(180L)
                loadingBanner = LoadingBanner(headline, "Entering audience hall...", 1.0f, illustrationKey)
                delay(120L)
                onLoaded(loaded)
            } else {
                onFailed?.invoke()
            }
            loadingBanner = null
        }
    }

    // Initial animated Android entry boot sequence
    LaunchedEffect(Unit) {
        loadingBanner = LoadingBanner("Chronicle of Crowns", "Checking saved chronicles...", 0.35f, "throne")
        val slots = withContext(Dispatchers.IO) { SeedRepository.listSaveSlots(context) }
        delay(220L)
        loadingBanner = LoadingBanner("Chronicle of Crowns", "Illuminating realm maps...", 0.75f, "throne")
        withContext(Dispatchers.IO) { SeedRepository.getCampaignPreview(context, "452ad") }
        delay(180L)
        saveSlots = slots
        loadingBanner = LoadingBanner("Chronicle of Crowns", "Ready for the throne", 1.0f, "throne")
        delay(140L)
        loadingBanner = null
    }

    // Lifecycle & Battery Optimization: Pause simulation + audio + async autosave when backgrounded
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_PAUSE, Lifecycle.Event.ON_STOP -> {
                    isAppForeground = false
                    soundEngine.setBackgroundPaused(true)
                    gameState?.let { st ->
                        persistSlotAsync(st.copy(isPaused = true), SeedRepository.SLOT_AUTO)
                    }
                }
                Lifecycle.Event.ON_RESUME -> {
                    isAppForeground = true
                    soundEngine.setBackgroundPaused(false)
                }
                else -> {}
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            soundEngine.setBackgroundPaused(true)
        }
    }

    // Battery-tuned daily simulation heartbeat
    val activeState = gameState
    LaunchedEffect(
        activeState != null,
        activeState?.isPaused,
        activeState?.speed,
        activeState?.pendingEvents?.size,
        activeState?.pendingBattle != null,
        activeState?.gameOver != null,
        isAppForeground,
        loadingBanner != null
    ) {
        val st = gameState ?: return@LaunchedEffect
        if (!isAppForeground || loadingBanner != null || st.isPaused || st.pendingEvents.isNotEmpty() || st.pendingBattle != null || st.gameOver != null) {
            return@LaunchedEffect
        }
        while (true) {
            val delayMs = when (gameState?.speed ?: 1) {
                3 -> 260L
                2 -> 520L
                else -> 1000L
            }
            delay(delayMs)
            val current = gameState ?: break
            if (!isAppForeground || loadingBanner != null || current.isPaused || current.pendingEvents.isNotEmpty() || current.pendingBattle != null || current.gameOver != null) break
            val prevMonth = current.month
            val stepped = SimulationEngine.advanceSimulationDay(current)
            if (stepped.month != prevMonth) {
                persistSlotAsync(stepped, SeedRepository.SLOT_AUTO)
            }
            updateGameState(stepped)
        }
    }

    BackHandler(enabled = gameState != null && loadingBanner == null) {
        when {
            showSaveSlotsModal -> showSaveSlotsModal = false
            showGuideModal -> showGuideModal = false
            showCheatModal -> showCheatModal = false
            selectedCountyId != null -> selectedCountyId = null
            activeTab != MainTab.MAP -> activeTab = MainTab.MAP
            else -> {
                gameState?.let { persistSlotAsync(it.copy(isPaused = true), SeedRepository.SLOT_AUTO) }
                gameState = null
            }
        }
    }

    // Animated portrait loading screen unmounts completely once ready
    loadingBanner?.let { banner ->
        LoadingScreen(
            headline = banner.headline,
            stageText = banner.stageText,
            progress = banner.progress,
            illustrationKey = banner.illustrationKey
        )
        return
    }

    if (activeState == null) {
        TitleScreen(
            saveSlots = saveSlots,
            onLoadSlot = { slotId ->
                val label = saveSlots.find { it.slotId == slotId }?.label ?: "Saved Chronicle"
                launchWithLoading(
                    headline = "Resuming $label",
                    illustrationKey = "throne",
                    loader = { SeedRepository.loadSavedGame(context, slotId) },
                    onLoaded = { loaded ->
                        soundEngine.playSeal()
                        activeTab = MainTab.MAP
                        selectedCountyId = null
                        updateGameState(loaded.copy(isPaused = true))
                    }
                )
            },
            onDeleteSlot = { slotId ->
                ioScope.launch(Dispatchers.IO) {
                    SeedRepository.deleteSaveSlot(context, slotId)
                    val list = SeedRepository.listSaveSlots(context)
                    withContext(Dispatchers.Main) { saveSlots = list }
                }
            },
            onStartBookmark = { bookmarkId ->
                val bm = GameCatalogs.BOOKMARK_SCENARIOS.find { it.id == bookmarkId }
                launchWithLoading(
                    headline = bm?.title ?: "Starting New Chronicle",
                    illustrationKey = bm?.illustration ?: "hunt",
                    loader = {
                        val fresh = SeedRepository.loadInitialGameState(context, bookmarkId)
                        SeedRepository.saveGameState(context, fresh, SeedRepository.SLOT_AUTO)
                        fresh
                    },
                    onLoaded = { fresh ->
                        soundEngine.playHorn()
                        activeTab = MainTab.MAP
                        if (fresh.noFaithSystem && mapMode == MapMode.RELIGION) mapMode = MapMode.REALM
                        if (fresh.eraId == "agot") mapMode = MapMode.KINGDOM
                        selectedCountyId = null
                        refreshSaveSlots()
                        updateGameState(fresh)
                    }
                )
            },
            onStartCustomRuler = { eraId, rulerId ->
                launchWithLoading(
                    headline = when (eraId) {
                        "agot" -> "298 AC · Game of Thrones"
                        "1066ad" -> "1066 AD · Fate of Kingdoms"
                        else -> "452 AD · Fall & Faith"
                    },
                    illustrationKey = if (eraId == "agot") "iron_throne" else "feast",
                    loader = {
                        val fresh = SeedRepository.loadInitialGameState(context, eraId, rulerId)
                        SeedRepository.saveGameState(context, fresh, SeedRepository.SLOT_AUTO)
                        fresh
                    },
                    onLoaded = { fresh ->
                        soundEngine.playHorn()
                        activeTab = MainTab.MAP
                        if (fresh.noFaithSystem && mapMode == MapMode.RELIGION) mapMode = MapMode.REALM
                        if (fresh.eraId == "agot") mapMode = MapMode.KINGDOM
                        selectedCountyId = null
                        refreshSaveSlots()
                        updateGameState(fresh)
                    }
                )
            }
        )
        return
    }

    val player = activeState.characters[activeState.playerId]
    val dyn = player?.let { activeState.dynasties[it.dynastyId] }
    val armySig = remember(activeState.armies) {
        var sig = activeState.armies.size * 31
        activeState.armies.values.forEach { a ->
            sig = sig * 17 + (if (a.isRaised) 1 else 0) + a.menAtArms.sumOf { it.size } * 7
        }
        sig
    }
    val countySig = remember(activeState.counties) {
        var sig = activeState.counties.size * 31
        for (c in activeState.counties.values) {
            sig = sig * 17 + c.holderId.hashCode() + c.development * 13 + c.control * 3 +
                c.portLevel * 29 + (if (c.occupiedByWarId != null) 7 else 0) +
                (if (c.navalBlockadedById != null) 11 else 0) + c.buildings.size * 5
        }
        sig
    }
    val charSig = remember(activeState.characters) {
        var sig = activeState.characters.size * 31
        for (ch in activeState.characters.values) {
            if (!ch.isAlive) continue
            sig = sig * 17 + ch.id.hashCode() + (ch.liegeId?.hashCode() ?: 0) +
                ch.traits.size * 7 + ch.unlockedPerks.size * 11
        }
        sig
    }
    val summary = remember(
        activeState.year, activeState.month, activeState.playerId,
        activeState.crownAuthority, activeState.diplomaticStance, activeState.courtAmenitiesLevel,
        countySig, charSig, activeState.dynasties,
        armySig, activeState.tradeRoutes, activeState.tradePosts,
        activeState.courtPositions, activeState.leagues, activeState.loans,
        activeState.tradeMonopolies, activeState.guildInfluence, activeState.activeTradeFair,
        activeState.factions, activeState.tributaries, activeState.alliances,
        activeState.tradeEmbargoes, activeState.unlockedInnovations, activeState.artifacts,
        activeState.fleets
    ) {
        SimulationEngine.getRealmSummary(activeState, activeState.playerId)
    }
    val monthName = GameCatalogs.MONTH_NAMES.getOrElse(activeState.month - 1) { "Jan" }.take(3)

    Scaffold(
        containerColor = ChronicleColors.BgObsidian,
        topBar = {
            Surface(
                color = ChronicleColors.BgPanel,
                border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    // Row 1: Ruler, Treasury Resources & Action Icons
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        CharacterPortrait(player, size = 36.dp, modifier = Modifier.clickable { activeTab = MainTab.DYNASTY })
                        if (dyn != null) CoatOfArmsBadge(dyn.coatOfArms, size = 26.dp)
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "${player?.titlePrefix ?: ""} ${player?.firstName ?: ""}",
                                fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright,
                                maxLines = 1, overflow = TextOverflow.Ellipsis
                            )
                            Text(
                                "${player?.primaryTitle ?: ""} · Demesne ${summary.domainCount}/${summary.domainLimit}",
                                fontSize = 10.sp, color = ChronicleColors.TextWarmMuted,
                                maxLines = 1, overflow = TextOverflow.Ellipsis
                            )
                        }

                        // Resources
                        HudPill("G", "${player?.gold?.toInt() ?: 0}", if (summary.netMonthlyGold >= 0) "+${summary.netMonthlyGold}" else "${summary.netMonthlyGold}")
                        HudPill("P", "${player?.prestige?.toInt() ?: 0}", "+${summary.monthlyPrestige}")
                        if (!activeState.noFaithSystem) {
                            HudPill("†", "${player?.piety?.toInt() ?: 0}", "+${summary.monthlyPiety}")
                        }

                        IconButton(
                            onClick = {
                                saveFeedback = null
                                refreshSaveSlots()
                                showSaveSlotsModal = true
                                soundEngine.playTap()
                            },
                            modifier = Modifier.size(26.dp)
                        ) {
                            Icon(Icons.Default.Save, contentDescription = "Save Slots", tint = ChronicleColors.GoldBright, modifier = Modifier.size(17.dp))
                        }
                        IconButton(
                            onClick = { showGuideModal = true; soundEngine.playTap() },
                            modifier = Modifier.size(26.dp)
                        ) {
                            Icon(Icons.Default.MenuBook, contentDescription = "Strategy Guide", tint = ChronicleColors.GoldBright, modifier = Modifier.size(17.dp))
                        }
                        IconButton(
                            onClick = { showCheatModal = true; soundEngine.playTap() },
                            modifier = Modifier.size(26.dp)
                        ) {
                            Icon(Icons.Default.AutoAwesome, contentDescription = "Sovereign Console", tint = ChronicleColors.GoldBright, modifier = Modifier.size(17.dp))
                        }
                        IconButton(
                            onClick = {
                                soundMuted = !soundMuted
                                soundEngine.setMuted(soundMuted)
                            },
                            modifier = Modifier.size(26.dp)
                        ) {
                            Icon(if (soundMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp, contentDescription = "Audio", tint = ChronicleColors.GoldBright, modifier = Modifier.size(17.dp))
                        }
                        IconButton(
                            onClick = {
                                persistSlotAsync(activeState.copy(isPaused = true), SeedRepository.SLOT_AUTO)
                                gameState = null
                            },
                            modifier = Modifier.size(26.dp)
                        ) {
                            Icon(Icons.Default.Home, contentDescription = "Title", tint = ChronicleColors.TextWarmMuted, modifier = Modifier.size(17.dp))
                        }
                    }

                    // Row 2: Calendar & Speed Controls + Alerts
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            "${activeState.day} $monthName ${activeState.year} ${if (activeState.eraId == "agot") "AC" else "AD"}  ·  Levies ${summary.maxLevies}  ·  Trade +${summary.monthlyTradeIncome}g",
                            fontSize = 11.sp, fontWeight = FontWeight.SemiBold, color = ChronicleColors.TextIvory
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                shape = RoundedCornerShape(6.dp),
                                color = if (activeState.isPaused) ChronicleColors.Crimson else ChronicleColors.Emerald,
                                border = BorderStroke(1.dp, ChronicleColors.GoldRich),
                                modifier = Modifier.clickable {
                                    soundEngine.playTap()
                                    updateGameState(activeState.copy(isPaused = !activeState.isPaused))
                                }
                            ) {
                                Row(modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        if (activeState.isPaused) Icons.Default.PlayArrow else Icons.Default.Pause,
                                        contentDescription = "Play/Pause",
                                        tint = ChronicleColors.TextIvory,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Text(if (activeState.isPaused) "Paused" else "Live", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.TextIvory)
                                }
                            }
                            listOf(1, 2, 3).forEach { spd ->
                                val active = activeState.speed == spd
                                Surface(
                                    shape = RoundedCornerShape(5.dp),
                                    color = if (active) ChronicleColors.GoldRich else ChronicleColors.BgPanelElevated,
                                    border = BorderStroke(1.dp, ChronicleColors.GoldBorder),
                                    modifier = Modifier.clickable {
                                        soundEngine.playTap()
                                        updateGameState(activeState.copy(speed = spd, isPaused = false))
                                    }
                                ) {
                                    Text("${spd}x", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = if (active) ChronicleColors.BgObsidian else ChronicleColors.TextIvory, modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp))
                                }
                            }
                        }
                    }
                }
            }
        },
        bottomBar = {
            NavigationBar(
                containerColor = ChronicleColors.BgPanel,
                tonalElevation = 0.dp,
                modifier = Modifier.height(60.dp).border(0.5.dp, ChronicleColors.GoldBorder)
            ) {
                MainTab.entries.forEach { tab ->
                    val selected = activeTab == tab
                    NavigationBarItem(
                        selected = selected,
                        onClick = {
                            soundEngine.playTap()
                            activeTab = tab
                        },
                        icon = { Icon(tabIcon(tab), contentDescription = tab.label, modifier = Modifier.size(19.dp)) },
                        label = { Text(tab.label, fontSize = 9.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = ChronicleColors.GoldBright,
                            selectedTextColor = ChronicleColors.GoldBright,
                            unselectedIconColor = ChronicleColors.TextWarmMuted,
                            unselectedTextColor = ChronicleColors.TextWarmMuted,
                            indicatorColor = ChronicleColors.BgPanelElevated
                        )
                    )
                }
            }
        }
    ) { innerPadding ->
        Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
            when (activeTab) {
                MainTab.MAP -> {
                    RealmMapCanvas(
                        state = activeState,
                        mapMode = mapMode,
                        onMapModeChange = { mapMode = it; soundEngine.playTap() },
                        selectedCountyId = selectedCountyId,
                        onSelectCounty = { selectedCountyId = it; soundEngine.playTap() },
                        onMarchArmyTo = { targetId ->
                            soundEngine.playHorn()
                            updateGameState(RealmMilitaryActions.orderArmyMove(activeState, targetId))
                        }
                    )
                    val selCounty = selectedCountyId?.let { activeState.counties[it] }
                    if (selCounty != null) {
                        Box(modifier = Modifier.align(Alignment.BottomCenter)) {
                            CountyDetailSheet(
                                state = activeState,
                                county = selCounty,
                                onClose = { selectedCountyId = null },
                                onUpdateState = { next -> soundEngine.playSeal(); updateGameState(next) },
                                onOpenDiplomacyWith = { rulerId ->
                                    diplomacyTargetId = rulerId
                                    selectedCountyId = null
                                    activeTab = MainTab.DIPLOMACY
                                }
                            )
                        }
                    }
                }
                MainTab.DYNASTY -> DynastyTab(activeState) { soundEngine.playSeal(); updateGameState(it) }
                MainTab.DIPLOMACY -> DiplomacyTab(activeState, diplomacyTargetId) { soundEngine.playSeal(); updateGameState(it) }
                MainTab.TRADE -> TradeTab(activeState) { soundEngine.playGold(); updateGameState(it) }
                MainTab.COUNCIL -> CouncilIntrigueTab(activeState) { soundEngine.playSeal(); updateGameState(it) }
                MainTab.MILITARY -> MilitaryTab(activeState) { soundEngine.playSword(); updateGameState(it) }
                MainTab.REALM -> RealmLawsTab(activeState) { soundEngine.playSeal(); updateGameState(it) }
            }
        }
    }

    // 2D Tactical Battle Resolution vs Auto-Resolve Dialog
    activeState.pendingBattle?.let { pb ->
        TacticalBattleDialog(
            state = activeState,
            pendingBattle = pb,
            onAutoResolve = {
                soundEngine.playSword()
                updateGameState(SimulationEngine.resolveBattleAuto(activeState, pb))
            },
            onCompleteManualBattle = { orders, aLoss, dLoss, aMor, dMor, aWon, sum, notes, mb ->
                soundEngine.playHorn()
                updateGameState(
                    SimulationEngine.applyManualTacticalBattle(
                        activeState, pb, orders, aLoss, dLoss, aMor, dMor, aWon, sum, notes, mb
                    )
                )
            }
        )
    }

    // Event Decision Dialog
    activeState.pendingEvents.firstOrNull()?.let { evt ->
        LaunchedEffect(evt.id) {
            soundEngine.playEventStinger(evt.illustration)
        }
        EventDialog(
            state = activeState,
            event = evt,
            onSelectOption = { opt ->
                soundEngine.playBell()
                updateGameState(SimulationEngine.resolveEventOption(activeState, evt.id, opt))
            }
        )
    }

    // Royal Codex & Strategy Guide
    if (showGuideModal) {
        GameGuideDialog(onClose = { showGuideModal = false })
    }

    // Sovereign Console (Cheats - No Immortality)
    if (showCheatModal) {
        CheatDialog(
            state = activeState,
            selectedCountyId = selectedCountyId,
            onClose = { showCheatModal = false },
            onUpdateState = { next -> soundEngine.playGold(); updateGameState(next) }
        )
    }

    // Save Slots Dialog (Autosave + Manual Slots I–III)
    if (showSaveSlotsModal) {
        AlertDialog(
            onDismissRequest = { showSaveSlotsModal = false },
            containerColor = ChronicleColors.BgPanel,
            title = {
                Text("Saved Chronicles", color = ChronicleColors.GoldBright, fontWeight = FontWeight.Bold)
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    saveFeedback?.let { msg ->
                        Text(msg, fontSize = 11.sp, color = ChronicleColors.Emerald, fontWeight = FontWeight.SemiBold)
                    }
                    saveSlots.forEach { slot ->
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = ChronicleColors.BgPanelElevated,
                            border = BorderStroke(0.9.dp, if (slot.exists) ChronicleColors.GoldRich else ChronicleColors.GoldBorder),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(slot.label, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
                                    Text(
                                        if (slot.exists) "${slot.day}/${slot.month}/${slot.year} ${if (slot.eraId == "agot") "AC" else "AD"}" else "Empty",
                                        fontSize = 10.sp,
                                        color = ChronicleColors.TextWarmMuted
                                    )
                                }
                                if (slot.exists) {
                                    Text(
                                        "${slot.rulerName} · ${slot.primaryTitle} (${slot.countyCount} counties)",
                                        fontSize = 10.sp,
                                        color = ChronicleColors.TextIvory,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    if (!slot.isAutosave) {
                                        Button(
                                            onClick = {
                                                soundEngine.playSeal()
                                                persistSlotAsync(activeState.copy(isPaused = true), slot.slotId, "Saved to ${slot.label}.")
                                            },
                                            colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian),
                                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                            modifier = Modifier.height(30.dp)
                                        ) {
                                            Text("Save", fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                        }
                                    }
                                    if (slot.exists) {
                                        OutlinedButton(
                                            onClick = {
                                                showSaveSlotsModal = false
                                                launchWithLoading(
                                                    headline = "Loading ${slot.label}",
                                                    illustrationKey = "throne",
                                                    loader = { SeedRepository.loadSavedGame(context, slot.slotId) },
                                                    onLoaded = { loaded ->
                                                        soundEngine.playSeal()
                                                        selectedCountyId = null
                                                        activeTab = MainTab.MAP
                                                        updateGameState(loaded.copy(isPaused = true))
                                                    }
                                                )
                                            },
                                            border = BorderStroke(1.dp, ChronicleColors.GoldRich),
                                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                                            modifier = Modifier.height(30.dp)
                                        ) {
                                            Text("Load", fontSize = 10.sp, color = ChronicleColors.GoldBright)
                                        }
                                        IconButton(
                                            onClick = {
                                                ioScope.launch(Dispatchers.IO) {
                                                    SeedRepository.deleteSaveSlot(context, slot.slotId)
                                                    val list = SeedRepository.listSaveSlots(context)
                                                    withContext(Dispatchers.Main) {
                                                        saveSlots = list
                                                        saveFeedback = "Deleted ${slot.label}."
                                                    }
                                                }
                                            },
                                            modifier = Modifier.size(30.dp)
                                        ) {
                                            Icon(Icons.Default.Delete, contentDescription = "Delete", tint = ChronicleColors.Crimson, modifier = Modifier.size(16.dp))
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showSaveSlotsModal = false }) {
                    Text("Close", color = ChronicleColors.GoldBright)
                }
            }
        )
    }

    // Game Over / 1453 Victory Dialog
    activeState.gameOver?.let { go ->
        GameOverDialog(
            info = go,
            onReturnToTitle = {
                ioScope.launch(Dispatchers.IO) {
                    SeedRepository.clearSavedGame(context)
                    val list = SeedRepository.listSaveSlots(context)
                    withContext(Dispatchers.Main) { saveSlots = list }
                }
                gameState = null
            }
        )
    }
}

@Composable
private fun HudPill(symbol: String, value: String, delta: String) {
    Surface(
        shape = RoundedCornerShape(5.dp),
        color = ChronicleColors.BgPanelElevated,
        border = BorderStroke(0.8.dp, ChronicleColors.GoldBorder)
    ) {
        Column(modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$symbol $value", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldBright)
            Text(delta, fontSize = 8.sp, color = ChronicleColors.TextWarmMuted)
        }
    }
}

private fun tabIcon(tab: MainTab): ImageVector = when (tab) {
    MainTab.MAP -> Icons.Default.Map
    MainTab.DYNASTY -> Icons.Default.WorkspacePremium
    MainTab.DIPLOMACY -> Icons.Default.Handshake
    MainTab.TRADE -> Icons.Default.Storefront
    MainTab.COUNCIL -> Icons.Default.AccountBalance
    MainTab.MILITARY -> Icons.Default.Shield
    MainTab.REALM -> Icons.Default.Gavel
}
