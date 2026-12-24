package com.chronicleofcrowns.game.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.chronicleofcrowns.game.ui.theme.CardBorder
import com.chronicleofcrowns.game.ui.theme.CardShape
import com.chronicleofcrowns.game.ui.theme.ChronicleColors

private data class GuideTopic(
    val id: String,
    val categoryId: String,
    val title: String,
    val whereToGo: String,
    val whatToDo: String,
    val howToDoIt: List<String>,
    val proTip: String
)

private data class GuideCategory(
    val id: String,
    val label: String
)

private val GUIDE_CATEGORIES = listOf(
    GuideCategory("all", "All Systems"),
    GuideCategory("basics", "Map & Start"),
    GuideCategory("realm", "Realm & Court"),
    GuideCategory("dynasty", "Dynasty & Heirs"),
    GuideCategory("diplomacy", "Diplomacy"),
    GuideCategory("trade", "Trade & Banks"),
    GuideCategory("military", "War & Sieges"),
    GuideCategory("faith", "Faith, Tech & Intrigue")
)

private val GUIDE_TOPICS = listOf(
    GuideTopic(
        id = "quick_start",
        categoryId = "basics",
        title = "Campaign Eras, Save Slots & Loading",
        whereToGo = "Title Screen -> Saved Chronicles / Era Cards / Interactive Map",
        whatToDo = "Choose between 452 AD (Fall of the West, Post-Chalcedon Faiths, Attila & Persia) or 1066 AD (Normans, Byzantium & Seljuks), or pick any historical ruler from the atlas. Manage multiple campaigns with Autosave and manual Save Slots I–III.",
        howToDoIt = listOf(
            "Select 452 AD or 1066 AD at the top of the Title Screen.",
            "Tap a featured Bookmark card to launch with the animated chronicle loading screen, or tap 'Pick Any Ruler on Interactive Map'.",
            "During any campaign, tap the Save icon in the top bar to save or load across Autosave, Slot I, Slot II, and Slot III.",
            "Autosave also runs quietly in the background on every new month and whenever you switch away from the app."
        ),
        proTip = "Keep a manual backup in Slot I–III before major succession changes or risky wars."
    ),
    GuideTopic(
        id = "map_navigation",
        categoryId = "basics",
        title = "Portrait Map, Focus Mode, Preset Zoom & Modes",
        whereToGo = "Map Tab -> Focus Button, Preset Zoom Strip & Bottom Mode Bar",
        whatToDo = "Designed for one-handed portrait play. Focus Mode frames only your realm and immediate neighbors so you never have to squint at the whole world, while Preset Zoom lets you snap instantly to your preferred zoom level.",
        howToDoIt = listOf(
            "Tap the Focus icon on the right rail to toggle Territory Focus Mode—distant counties dim and pause extra rendering to keep your phone cool and save battery.",
            "Choose a preset zoom level (1.8x, 2.8x, 3.8x, or 5.0x) and tap the Snap Zoom button once to jump straight to that scale.",
            "Drag with one finger to pan; pinch with two fingers (or tap + / -) to adjust zoom smoothly.",
            "Tap the Search icon (top-left of the map) to jump to any county, duchy, or kingdom, and switch bottom chips across Realms, Duchies, Kingdoms, Empires, Faiths, Cultures, Terrain, Economy, Trade Hubs, and Diplomacy."
        ),
        proTip = "Leaving Focus Mode enabled while playing improves readability on portrait screens and noticeably reduces GPU battery draw."
    ),
    GuideTopic(
        id = "county_domain",
        categoryId = "realm",
        title = "Counties, Holdings & Demesne Limit",
        whereToGo = "Map Tab -> Tap Any County -> County Detail Sheet",
        whatToDo = "Develop your capital and personal provinces to boost tax gold and levies while staying within your Demesne Limit.",
        howToDoIt = listOf(
            "Tap any owned county on the map to open the bottom County Detail Sheet.",
            "Construct or upgrade Tier 1-4 buildings: Fortifications (siege defense), Fields & Markets (gold & growth), Barracks (levies & retinues), or Town Hall (development).",
            "Watch your Top Bar 'Demesne X/Y' counter. Holding more direct counties than your Demesne Limit reduces tax income—open an extra county's sheet and tap 'Grant to Noble' to create a loyal vassal.",
            "With Crown Authority Tier 2+, tap a vassal's county sheet to Revoke Title if you want it back under your direct crown."
        ),
        proTip = "Prioritize upgrading Fields & Markets and Town Halls in your capital first—every point of Development compounds tax and technology spread."
    ),
    GuideTopic(
        id = "laws_decisions",
        categoryId = "realm",
        title = "Crown Authority, Succession Laws & Royal Decisions",
        whereToGo = "Realm Tab -> Laws & Decisions",
        whatToDo = "Centralize royal power, stop your realm from splitting on death, climb title ranks from Count to Duke, King, and Emperor, and hold ruler events.",
        howToDoIt = listOf(
            "Raise Crown Authority (Tiers 1-4, costs 100 Prestige) to unlock title revocation, higher taxes, and Heir Designation at Tier 4.",
            "Upgrade Succession Law (150 Prestige) from Gavelkind -> High Partition -> Primogeniture so your eldest inherits the entire realm.",
            "Use Major Royal Decisions (Feast, Grand Hunt, Pilgrimage, Audience Chamber, Tournament, Royal Progress) whenever cooldowns finish to earn Gold, Prestige, Piety, and Vassal Opinion.",
            "Hold 7+ counties + 300g to Crown a Kingdom, 16+ counties + 600g to Proclaim an Empire, or claim eligible De Jure Duchy/Kingdom titles listed below."
        ),
        proTip = "Move away from Gavelkind before your ruler grows old—otherwise younger sons can split off independent realms on succession."
    ),
    GuideTopic(
        id = "vassals_factions",
        categoryId = "realm",
        title = "Feudal Vassals, Obligations & Realm Factions",
        whereToGo = "Realm Tab -> Vassals & Factions",
        whatToDo = "Adjust feudal tax obligations and stop Liberty, Independence, or Claimant factions before they reach 100% discontent and send an ultimatum.",
        howToDoIt = listOf(
            "Check Faction Discontent bars and Threat Power Ratio at the top of the Vassals sub-tab.",
            "Lower Taxes to 'Low' or grant 'Title Protection' in a powerful vassal's Feudal Contract to boost Opinion immediately.",
            "Host Feasts, sway disgruntled dukes, marry children to their house, or use 'Convert' if they follow a rival faith.",
            "If an ultimatum fires, choose whether to concede (to avoid a losing civil war) or defy and crush them in the field."
        ),
        proTip = "Independence factions tear kingdoms apart—keep powerful frontier dukes above +20 Opinion or bound by marriage alliances."
    ),
    GuideTopic(
        id = "council_court",
        categoryId = "realm",
        title = "Council Jobs & Court Splendor",
        whereToGo = "Council Tab -> Council / Audience Court",
        whatToDo = "Appoint your highest-skill courtiers to the 5 Council seats, run ongoing missions, and raise Court Splendor with Artifacts and Minor Offices.",
        howToDoIt = listOf(
            "In Council, tap 'Appoint' on Chancellor, Marshal, Steward, Spymaster, and Court Chaplain to seat skilled nobles.",
            "Select an active job chip under each seat—especially Chaplain -> 'Fabricate Claim' for expansion or 'Convert County' after conquests.",
            "Switch to 'Court' to adjust Court Upkeep (Modest/Fine/Lavish), Commission Artifacts (75g) for permanent monthly prestige/opinion, or appoint Court Physicians and Antiquarians."
        ),
        proTip = "If a dangerous epidemic or assassination threat looms, 'Shut the Gates' (Seclude Court) temporarily shields your dynasty inside the keep."
    ),
    GuideTopic(
        id = "dynasty_heirs",
        categoryId = "dynasty",
        title = "Succession, Education, Way of Life & Tension",
        whereToGo = "Dynasty Tab -> Ruler & Family / Way of Life / Honors / Royal Marriage",
        whatToDo = "Secure an heir early, educate children before age 16, unlock permanent Way of Life traits and Dynasty Honors, and keep Tension low.",
        howToDoIt = listOf(
            "If unmarried, open 'Royal Marriage' immediately and wed a noble spouse—dying with no dynastic heir ends your chronicle!",
            "Under 'Ruler & Family', assign an Education Focus (Dip/Mar/Ste/Int/Lrn) to any heir under age 16, or manage succession via Designate Heir, Monastic Vows, or Disinherit.",
            "Open 'Way of Life' to set an active Focus; monthly XP unlocks permanent traits across Diplomacy, Martial, Stewardship, Intrigue, and Learning.",
            "Spend Dynasty Prestige under 'Dynasty Honors' to unlock generational bonuses. If Tension rises above 100, use relief actions (Journal/Exercise/Confide) or Hunts/Feasts."
        ),
        proTip = "Stewardship and Diplomacy focuses shine during early demesne building, while Martial excels during major conquests."
    ),
    GuideTopic(
        id = "diplomacy_treaties",
        categoryId = "diplomacy",
        title = "Chancery Treaties, Breakdowns, Concordats & Threat",
        whereToGo = "Diplomacy Tab -> Chancery & Treaties",
        whatToDo = "Forge Alliances, Sacred Concordats, Peace Accords, and Trade Charters, inspect Treaty & Opinion Breakdowns, revoke active pacts, and keep Threat below defensive pact thresholds.",
        howToDoIt = listOf(
            "Pick any Foreign Sovereign from the top horizontal strip (or tap their county -> Open Diplomacy on the map). Tap 'Treaty & Opinion Breakdown' to see every exact modifier and your Military Leverage ratio vs the 1.45x ultimatum threshold.",
            "Sign Alliances, Defensive Pacts, 10-Year Non-Aggression Pacts, Guarantees, Trade Charters, Sacred Concordats (same faith, 95 Piety), or extend Peace Accords (40g).",
            "Acquire foreign claims peacefully via 'Suborn Border Claim (80g)', buy land outright with 'Buy County (260g)', or push aggressively with 'Sovereign Ultimatums'.",
            "Scroll down to the 'Active Treaties & Truces Ledger' to monitor expiry dates across all realms and revoke any pact directly.",
            "Watch Threat at the top: conquering rapidly triggers Defensive Pacts! Run 'Host Royal Congress (75g)' or Cultural Symposiums to cool Threat and raise Reputation."
        ),
        proTip = "Toggle 'Call in Favor' when holding owed favors on a ruler to swing unwilling treaty scores straight into acceptance."
    ),
    GuideTopic(
        id = "diplomacy_envoys_leagues",
        categoryId = "diplomacy",
        title = "Envoys, Cultural Symposiums, Embassies & Leagues",
        whereToGo = "Diplomacy Tab -> Envoys & Embassies / Leagues & Mediation",
        whatToDo = "Maintain up to 4 concurrent multi-month diplomatic missions, upgrade Tier 1-3 Embassies to earn Favors, and lead multilateral Leagues.",
        howToDoIt = listOf(
            "In 'Envoys & Embassies', dispatch missions like Goodwill Tour, Cultural & Scholarly Exchange (+22 Opinion, +1 Favor, -4 Threat), Establish/Upgrade Embassy (Tier 1-3), Suborn Rival Border Magnate (+Claim & Favor), or Steal Ciphers.",
            "Once you bank 2-3 Favors on a ruler, spend them in Chancery to Compel Alliance, force them to Quit Coalition, Demand +60g, or Annul Truces.",
            "In 'Leagues & Mediation', found a Trade League (+2g/member) or Defense League (+Reputation), invite friendly foreign kings, and Broker Foreign Peace between warring neighbors."
        ),
        proTip = "Hostile moves like 'Fund Rebels (95g)' or 'Suborn Rival Border Magnate' weaken rival kingdoms internally before you ever declare war."
    ),
    GuideTopic(
        id = "court_events_guide",
        categoryId = "dynasty",
        title = "Courtly Drama, Skill Checks & Dynamic Events",
        whereToGo = "Automatic Event Popups / Realm Tab -> Major Decisions",
        whatToDo = "Navigate dramatic and comedic court, hunt, intrigue, family, rivalry, naval, and foreign envoy events where your ruler's Stats and Traits unlock special outcomes.",
        howToDoIt = listOf(
            "Watch the top-right portraits of every event banner to see which vassal, spouse, heir, rival, or foreign sovereign is involved.",
            "Look for green highlighted options labeled [Stat X+ · Met] or [Trait: Name · Active]—high Diplomacy, Martial, Stewardship, Intrigue, Learning, or Combat skill unlock superior outcomes (free knights, owed favors, tech boosts, or seized gold).",
            "Red-bordered options show requirements you do not yet meet. Balance Tension, Dread, Opinion, and Prestige—choosing bold or jovial options often relieves Tension fast!"
        ),
        proTip = "Events with sworn rivals let you reconcile peacefully or humiliate them for Prestige and Tension relief."
    ),
    GuideTopic(
        id = "trade_routes_smuggling",
        categoryId = "trade",
        title = "Trade Corridors, Sea Convoys & Contraband Smuggling",
        whereToGo = "Trade Tab -> Routes & Smuggling",
        whatToDo = "Connect your provinces to wealthy foreign emporiums for surging monthly gold using legal caravans, armored fleets, or high-profit smuggling.",
        howToDoIt = listOf(
            "Pick one of your Realm Counties as the Origin Hub and a high-score Foreign Emporium as Destination (preview shows Arbitrage profit and Sea vs Overland).",
            "Charter Legal routes for steady gold, or Smuggle for +55% profit (bypasses embargoes, but raises Customs Heat %).",
            "On each active route card: toggle Armed Escort, Upgrade Volume (Tier 1 -> Tier 3), add up to 3 War Galley Convoys on sea lanes, and Assign idle Merchant Factors."
        ),
        proTip = "Look for complementary goods (e.g., Silk/Spices into European capitals or Amber/Iron into Mediterranean ports) for maximum Arbitrage profit."
    ),
    GuideTopic(
        id = "trade_guilds_banking",
        categoryId = "trade",
        title = "Guilds, Monopolies, Merchant Factors & Sovereign Banking",
        whereToGo = "Trade Tab -> Guilds & Monopolies / Posts & Factors / Banking & Markets",
        whatToDo = "Corner commodity markets, sponsor regional guilds, train Merchant Factors, host Seasonal Trade Fairs, and lend gold to foreign kings.",
        howToDoIt = listOf(
            "In 'Guilds & Monopolies', launch a 6-month Royal Trade Fair (85g) during peace, sponsor any of the 5 Guilds (Venetian, Hanseatic, Maghrebi, Sogdian, Varangian), and claim Monopolies once you control 2+ Posts/Routes in a good.",
            "On claimed Monopolies, switch between Balanced, Hoard (drive price up), or Flood (crash rival prices).",
            "In 'Posts & Factors', recruit Merchant Factors (45g), found/upgrade Trade Posts with Free/Standard/Heavy Tolls, and run Commercial Espionage (35g) on wealthy foreign kings.",
            "In 'Banking & Markets', take Guild War Loans (150g/300g) in wartime crises, or Lend 100g to foreign rulers for monthly interest + Favors if they default."
        ),
        proTip = "Merchant Factors earn XP while stationed on active routes, boosting Stewardship and trade profit automatically over time."
    ),
    GuideTopic(
        id = "war_combat",
        categoryId = "military",
        title = "War Room, Commanders, Unit Orders & 2D Tactical Battles",
        whereToGo = "Military Tab -> Host & Tactics / Regiments & Mercs / Pitched Battle Dialog",
        whatToDo = "Recruit specialist Commanders, assign tactical orders to each unit, inspect live Army Action Logs, and fight collisions via Auto-Resolve or the 2D Tactical Battle canvas.",
        howToDoIt = listOf(
            "In Military -> Regiments & Mercs, recruit 9 specialized Retinue classes, hire Mercenary Companies, or Recruit Specialist Commanders (Siege Engineer, Steppe Tactician, Shieldmaster, Fleet Admiral, Quartermaster) and appoint your general.",
            "In Military -> Host & Tactics, assign per-unit Battlefield Orders to levies and each regiment: Hold Line (HOLD), Skirmish Screen (SKIR), Flank Left/Right (FL-L / FL-R), Shock Charge (CHRG), or Reserve Counter (RESV).",
            "When two warring armies clash, simulation pauses automatically: choose 'Auto-Resolve' for instant resolution, or command the live 2D Tactical Battle screen across 3 phases relying on wing tactics, terrain, braced pikes countering shock charges, and flank encirclements.",
            "Open Military -> Actions & Wars to watch real-time Army & Naval Action Logs showing every march, skirmish, ambush, piracy haul, and siege storm."
        ),
        proTip = "Never order Shock Charge straight into braced Pike Squares—send Skirmish Screens or Left/Right Flankers around exposed enemy wings instead!"
    ),
    GuideTopic(
        id = "naval_warfare_guide",
        categoryId = "military",
        title = "Active Naval Ports, Port Blockades, Sea Convoys & Piracy",
        whereToGo = "Military Tab -> Naval & Piracy / Coastal County Detail Sheet",
        whatToDo = "Upgrade coastal Naval Ports (Tier 1-3) for trade & ships, appoint an Admiral or Corsair officer, escort maritime commerce, blockade enemy coasts, or wage Maritime War.",
        howToDoIt = listOf(
            "Tap any owned coastal province on the map (or Military -> Naval & Piracy) to Upgrade Naval Ports (+Tax, +Coastal Trade, and higher Shipyard Tiers).",
            "Construct War Galleys, Greek-Fire Dromons (strongest in sea war & shore support), and Transport Cogs (unlock Sea Resupply Convoys +3 Supplies/day for coastal armies).",
            "Appoint an Admiral / Corsair Officer to unlock fleet missions: Fleet Patrol (+10% Trade), Trade Escort (+18% Trade), Naval Support (aids coastal battles), Port Blockade (halves target tax, severs sea trade & accelerates siege starvation), and Officer Piracy (steals monthly gold spoils & Dread).",
            "Tap any foreign coastal county on the map to launch a Port Blockade, Dispatch Officer Piracy Raid, or Declare Maritime War directly from the shore."
        ),
        proTip = "Pairing a coastal Port Blockade with 'Starve & Blockade' siege stance crushes heavily fortified sea cities without needing huge Mangonel trains."
    ),
    GuideTopic(
        id = "tactics_logistics",
        categoryId = "military",
        title = "Horse-Archer Skirmishers, Supply Lines & Deep Sieges",
        whereToGo = "Military Tab -> Host & Tactics / Foreign County Detail Sheet",
        whatToDo = "Starve rival hosts by cutting off supply corridors behind enemy lines, launch mobile skirmisher raids, scorch threatened counties, and breach castle walls.",
        howToDoIt = listOf(
            "Watch your Army Supply Line (BFS corridor up to 6 hops back to friendly/occupied depots or unblocked Cog Sea Convoys). Connected lines restore +2..+7 Supplies/day; Cut-Off or Scorched armies lose Supplies fast and suffer -35% combat power & attrition at 0 Supplies. Toggle Forage Mode to live off un-scorched land.",
            "With a raised host holding Horse-Archers, Peltasts, Outriders, or Cataphracts, open Military Tab or any foreign county sheet to dispatch Horse-Archer Harass (-men/-morale/-supplies), Cut Supply Line (severs roads for 45 days!), Set Ambush (-14% enemy strength entering province), or Forage Raid (+26 Supplies).",
            "During Sieges, switch between Bombard (maximizes Mangonels), Sap & Mine (uses Sappers to bypass high Fort Levels & open Wall Breaches 0-3), or Starve & Blockade (rapidly drains Garrison—massively boosted when province supplies are cut or blockaded by sea!). Once Breaches reach 1-3/3, tap 'Storm Breached Walls Now' to take the fortress immediately."
        ),
        proTip = "Use Scorch Earth (-10 Prestige) on an owned border county before retreating—invaders attempting to besiege it run out of supplies and suffer severe attrition!"
    ),
    GuideTopic(
        id = "faith_culture_intrigue",
        categoryId = "faith",
        title = "13 Faiths, Technology, Plots & Sovereign Console",
        whereToGo = "Realm Tab -> Faiths & Technology / Council Tab -> Plots & Dungeon / Top Sparkle Icon",
        whatToDo = "Adopt or spread Oriental Orthodox and 12 other faiths, advance medieval Technology, run covert Plots, and optionally use the Sovereign Console.",
        howToDoIt = listOf(
            "In Realm -> Faiths, inspect all 13 faiths (including Oriental Orthodox, Nicene, Catholic, Orthodox, Sunni, Shia, Zoroastrian, Norse, Tengri, etc.), adopt a State Faith with Piety, and click 'Convert All Crown Shrines' to align your homeland.",
            "In Realm -> Technology, focus your scholars on era advances, Adopt Capital Culture, or Diverge a custom hybrid culture.",
            "In Council -> Plots & Intrigue, launch Sway, Befriend, Seduce, Gather Leverage, or Assassination plots; force discovered Secrets into Owed Favors; manage Dungeon captives (Ransom, Force Faith, Banish, Execute).",
            "Need a sandbox boost? Tap the sparkle icon in the top bar for the Sovereign Console (Treasury Gold, Prestige, Piety, Instant Projects, Clear Threat/Heat)."
        ),
        proTip = "Controlling Holy Sites tied to your State Faith grants passive moral authority and devotion bonuses across your reign."
    )
)

@Composable
fun GameGuideDialog(onClose: () -> Unit) {
    var selectedCategory by remember { mutableStateOf("all") }
    var searchQuery by remember { mutableStateOf("") }
    var expandedId by remember { mutableStateOf<String?>(GUIDE_TOPICS.first().id) }

    val filteredTopics = remember(selectedCategory, searchQuery) {
        val q = searchQuery.trim().lowercase()
        GUIDE_TOPICS.filter { topic ->
            val matchesCat = selectedCategory == "all" || topic.categoryId == selectedCategory
            val matchesSearch = q.isBlank() ||
                topic.title.lowercase().contains(q) ||
                topic.whatToDo.lowercase().contains(q) ||
                topic.whereToGo.lowercase().contains(q) ||
                topic.howToDoIt.any { it.lowercase().contains(q) } ||
                topic.proTip.lowercase().contains(q)
            matchesCat && matchesSearch
        }
    }

    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            shape = RoundedCornerShape(14.dp),
            color = ChronicleColors.BgPanel,
            border = BorderStroke(1.5.dp, ChronicleColors.GoldRich),
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .fillMaxHeight(0.9f)
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(ChronicleColors.BgPanelElevated)
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Default.MenuBook, contentDescription = null, tint = ChronicleColors.GoldBright, modifier = Modifier.size(22.dp))
                        Column {
                            Text("ROYAL CODEX & STRATEGY GUIDE", style = MaterialTheme.typography.titleMedium, color = ChronicleColors.GoldBright)
                            Text("What every system does and step-by-step instructions", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                    IconButton(onClick = onClose, modifier = Modifier.size(32.dp)) {
                        Icon(Icons.Default.Close, contentDescription = "Close Guide", tint = ChronicleColors.GoldBright)
                    }
                }

                // Search bar + category filters
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        placeholder = { Text("Search any mechanic (e.g. gavelkind, focus mode, save slots, favors)...", fontSize = 11.sp) },
                        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null, tint = ChronicleColors.GoldRich, modifier = Modifier.size(18.dp)) },
                        trailingIcon = {
                            if (searchQuery.isNotEmpty()) {
                                IconButton(onClick = { searchQuery = "" }, modifier = Modifier.size(20.dp)) {
                                    Icon(Icons.Default.Close, contentDescription = "Clear", tint = ChronicleColors.TextWarmMuted, modifier = Modifier.size(16.dp))
                                }
                            }
                        },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        GUIDE_CATEGORIES.forEach { cat ->
                            SectionButton(cat.label, selectedCategory == cat.id) {
                                selectedCategory = cat.id
                            }
                        }
                    }
                }

                HorizontalDivider(color = ChronicleColors.GoldBorder)

                LazyColumn(
                    modifier = Modifier.weight(1f).fillMaxWidth(),
                    contentPadding = PaddingValues(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (filteredTopics.isEmpty()) {
                        item {
                            Text(
                                "No matching guide entries. Try another keyword or switch category to All Systems.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = ChronicleColors.TextWarmMuted,
                                modifier = Modifier.padding(12.dp)
                            )
                        }
                    }
                    items(filteredTopics, key = { it.id }) { topic ->
                        val expanded = expandedId == topic.id || searchQuery.isNotBlank()
                        Surface(
                            shape = CardShape,
                            color = ChronicleColors.BgObsidian,
                            border = BorderStroke(
                                if (expanded) 1.4.dp else 1.dp,
                                if (expanded) ChronicleColors.GoldRich else ChronicleColors.GoldBorder
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { expandedId = if (expandedId == topic.id) null else topic.id }
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(topic.title, style = MaterialTheme.typography.titleSmall, color = ChronicleColors.GoldBright)
                                        Text(topic.whereToGo, fontSize = 10.sp, color = ChronicleColors.GoldRich, fontWeight = FontWeight.SemiBold)
                                    }
                                    Text(
                                        if (expanded) "Hide" else "Read",
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = if (expanded) ChronicleColors.GoldBright else ChronicleColors.TextWarmMuted
                                    )
                                }

                                if (expanded) {
                                    HorizontalDivider(color = ChronicleColors.GoldBorder.copy(alpha = 0.5f))
                                    Text("WHAT IT DOES", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldRich)
                                    Text(topic.whatToDo, style = MaterialTheme.typography.bodySmall, color = ChronicleColors.TextIvory)

                                    Spacer(Modifier.height(2.dp))
                                    Text("HOW TO DO IT (STEP-BY-STEP)", fontSize = 10.sp, fontWeight = FontWeight.Bold, color = ChronicleColors.GoldRich)
                                    topic.howToDoIt.forEachIndexed { idx, step ->
                                        Text(
                                            "${idx + 1}. $step",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = ChronicleColors.TextIvory
                                        )
                                    }

                                    Surface(
                                        shape = RoundedCornerShape(6.dp),
                                        color = ChronicleColors.BgPanelElevated,
                                        border = CardBorder,
                                        modifier = Modifier.fillMaxWidth().padding(top = 4.dp)
                                    ) {
                                        Text(
                                            "Strategy Tip: ${topic.proTip}",
                                            fontSize = 11.sp,
                                            color = ChronicleColors.Emerald,
                                            fontWeight = FontWeight.Medium,
                                            modifier = Modifier.padding(8.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                // Bottom Close Footer
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(ChronicleColors.BgPanelElevated)
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.End
                ) {
                    Button(
                        onClick = onClose,
                        colors = ButtonDefaults.buttonColors(containerColor = ChronicleColors.GoldRich, contentColor = ChronicleColors.BgObsidian)
                    ) {
                        Text("Close Royal Codex", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}
