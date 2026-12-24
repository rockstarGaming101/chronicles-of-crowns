import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapIcon,
  Crown,
  Scroll,
  Swords,
  Landmark,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Coins,
  Sparkles,
  Sun,
  Users,
  Handshake,
  Store,
  Wand2,
  Save,
} from 'lucide-react';
import { createInitialGameState } from './data/worldSeed';
import {
  MONTH_NAMES,
  adoptLocalCulture,
  advanceSimulationDay,
  appointCourtPosition,
  arrangeMarriage,
  assignArmyCommander,
  assignCouncilor,
  assignGuardian,
  assignMerchantToRoute,
  attemptImprisonment,
  breakAlliance,
  brokerForeignPeace,
  buildInCounty,
  buildOrUpgradeTradePost,
  callAllyToWar,
  changeCrownAuthority,
  changeSuccessionLaw,
  cheatAnnexCounty,
  cheatGrantResources,
  cheatInstantComplete,
  cheatMaxCounty,
  cheatMaxRulerStats,
  cheatRestoreVitals,
  cheatSpawnRetinue,
  cheatToggleFlag,
  cheatWinAllWars,
  commissionArtifact,
  concludeWar,
  convertPlayerFaith,
  copeWithStress,
  createOrUsurpTitle,
  declareIndependence,
  declareWar,
  demandHostage,
  demandTribute,
  demandVassalConversion,
  designateHeir,
  disinheritChild,
  dissolveTradeRoute,
  divergeCulture,
  enforceRealmFaithDecree,
  establishTradeRoute,
  exchangeWards,
  grantLandedTitle,
  setPrimaryTitle,
  excommunicateRival,
  formAlliance,
  formDefensivePact,
  getRealmSummary,
  grantCountyTitle,
  guaranteeIndependence,
  handlePrisoner,
  handleSecretAction,
  hireMercenaryCompany,
  hostDiplomaticCongress,
  inviteKnight,
  moveRealmCapital,
  negotiateBorderCountyPurchase,
  offerVassalization,
  orderArmyMove,
  payHomageToLiege,
  pledgeToGreatHolyWar,
  proposeDiplomaticMarriage,
  raidNeighborCounty,
  raiseHolyOrder,
  recruitMenAtArms,
  recruitMerchantAgent,
  requestHeadOfFaithAid,
  resolveEventOption,
  revokeCountyTitle,
  sanctionFaithClaim,
  secludeCourt,
  sendDiplomaticInsult,
  sendGift,
  sendToMonastery,
  sendWarSubsidies,
  setCountyCulture,
  setCountyFaith,
  setCourtAmenities,
  setCulturalFascination,
  setDiplomaticStance,
  setLifestyleFocus,
  setTradePostPolicy,
  signNonAggressionPact,
  signTradeCharter,
  sponsorRivalRebels,
  startScheme,
  toggleRaiseArmy,
  toggleRouteEscort,
  toggleTradeEmbargo,
  triggerMajorDecision,
  unlockDynastyLegacy,
  unlockLifestylePerk,
  updateCouncilTask,
  updateVassalContract,
  usurpOrCreateDeJureTitle,
} from './engine/simulation';
import { GameState, MapMode } from './types/game';
import { gameAudio } from './utils/audio';
import {
  SaveSlotId,
  deleteSaveSlot,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
} from './utils/saveSlots';
import { IntroAnimation } from './components/panels/IntroAnimation';
import { MainMenu } from './components/panels/MainMenu';
import { SaveSlotsModal } from './components/panels/SaveSlotsModal';
import { TitleScreen } from './components/panels/TitleScreen';
import { EventModal } from './components/panels/EventModal';
import { CountyDrawer } from './components/panels/CountyDrawer';
import { DynastyPanel } from './components/panels/DynastyPanel';
import { DiplomacyPanel } from './components/panels/DiplomacyPanel';
import { CouncilIntriguePanel } from './components/panels/CouncilIntriguePanel';
import { MilitaryPanel } from './components/panels/MilitaryPanel';
import { RealmLawsPanel } from './components/panels/RealmLawsPanel';
import { TradePanel } from './components/panels/TradePanel';
import { CheatModal } from './components/panels/CheatModal';
import { RealmMap } from './components/visuals/RealmMap';
import { CharacterPortrait } from './components/visuals/CharacterPortrait';
import { CoatOfArms } from './components/visuals/CoatOfArms';

type ActiveTab = 'map' | 'dynasty' | 'diplomacy' | 'trade' | 'council' | 'military' | 'realm';
type ScreenPhase = 'intro' | 'menu' | 'new_game';

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [screenPhase, setScreenPhase] = useState<ScreenPhase>('intro');
  const [saveSlots, setSaveSlots] = useState(() => listSaveSlots());
  const [showSaveSlots, setShowSaveSlots] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [mapMode, setMapMode] = useState<MapMode>('realm');
  const [selectedCountyId, setSelectedCountyId] = useState<string | null>(null);
  const [inspectedCharId, setInspectedCharId] = useState<string | null>(null);
  const [focusedDipRulerId, setFocusedDipRulerId] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [showCheats, setShowCheats] = useState<boolean>(false);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(
    typeof document === 'undefined' ? true : !document.hidden
  );

  const hasSavedGame = saveSlots.some((s) => s.meta !== null);

  const latestStateRef = useRef<GameState | null>(null);
  latestStateRef.current = gameState;
  const lastSavedAtRef = useRef<number>(0);

  const refreshSaveSlots = () => {
    setSaveSlots(listSaveSlots());
  };

  const persistSaveNow = (st: GameState | null) => {
    if (!st) return;
    const saved = saveToSlot('auto', st);
    if (saved) {
      lastSavedAtRef.current = Date.now();
      refreshSaveSlots();
    }
  };

  // Migrate legacy save & refresh slot metadata on boot
  useEffect(() => {
    refreshSaveSlots();
  }, []);

  // Pause simulation & audio immediately when mobile browser/tab goes to background, and flush save
  useEffect(() => {
    const onVisibilityChange = () => {
      const visible = !document.hidden;
      setIsPageVisible(visible);
      gameAudio.setBackgroundPaused(!visible);
      if (!visible && latestStateRef.current) {
        persistSaveNow(latestStateRef.current);
      }
    };
    const onPageHide = () => {
      if (latestStateRef.current) persistSaveNow(latestStateRef.current);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  // Auto-save cleanly on month rollover, pause, pending event, or gameOver (avoids heavy JSON stringify churn every few seconds during fast speed ticks)
  useEffect(() => {
    if (!gameState) return;
    const urgent = gameState.isPaused || Boolean(gameState.gameOver) || gameState.pendingEvents.length > 0;
    const isMonthStart = gameState.day === 1;
    const elapsed = Date.now() - lastSavedAtRef.current;
    if (urgent || (isMonthStart && elapsed >= 12000)) {
      persistSaveNow(gameState);
    }
  }, [gameState?.year, gameState?.month, gameState?.isPaused, gameState?.gameOver, gameState?.pendingEvents.length]);

  const activeWarsCount = useMemo(() => {
    if (!gameState) return 0;
    return Object.values(gameState.wars).filter(
      (w) => w.attackerId === gameState.playerId || w.defenderId === gameState.playerId
    ).length;
  }, [gameState?.wars, gameState?.playerId]);

  // Prevent utility modals from stacking underneath or overlapping urgent event / game-over dialogs
  const hasPendingEvent = Boolean(gameState && gameState.pendingEvents.length > 0);
  const hasGameOver = Boolean(gameState?.gameOver);
  useEffect(() => {
    if (hasPendingEvent || hasGameOver) {
      setShowCheats(false);
      setShowSaveSlots(false);
    }
  }, [hasPendingEvent, hasGameOver]);

  // Victory / End-of-Chronicle Fanfare
  const isVictoryGameOver = Boolean(gameState?.gameOver?.isVictory);
  useEffect(() => {
    if (isVictoryGameOver) {
      gameAudio.playHornFanfare();
      gameAudio.playBellChime();
    }
  }, [isVictoryGameOver]);

  // Simulation Ticker (automatically halts when paused, event open, game over, or tab hidden)
  useEffect(() => {
    if (
      !isPageVisible ||
      !gameState ||
      gameState.isPaused ||
      gameState.gameOver ||
      gameState.pendingEvents.length > 0
    ) {
      return;
    }
    const intervalMs = gameState.speed === 3 ? 175 : gameState.speed === 2 ? 350 : 660;
    const timer = window.setInterval(() => {
      setGameState((prev) => (prev ? advanceSimulationDay(prev) : prev));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPageVisible, gameState?.isPaused, gameState?.speed, gameState?.gameOver, gameState?.pendingEvents.length]);

  const handleStartNewGame = (bookmarkOrEraId: string, customPlayerId?: string) => {
    gameAudio.unlock();
    gameAudio.playHornFanfare();
    const initial = createInitialGameState(bookmarkOrEraId, customPlayerId);
    setGameState(initial);
    setSelectedCountyId(null);
    setInspectedCharId(initial.playerId);
    setActiveTab('map');
    saveToSlot('auto', initial);
    refreshSaveSlots();
  };

  const handleLoadFromSlot = (slotId: SaveSlotId) => {
    const loaded = loadFromSlot(slotId);
    if (!loaded) {
      handleStartNewGame('william_1066');
      return;
    }
    gameAudio.unlock();
    gameAudio.playParchmentTap();
    setGameState(loaded);
    setSelectedCountyId(null);
    setInspectedCharId(loaded.playerId);
    setActiveTab('map');
  };

  const handleSaveToSlot = (slotId: SaveSlotId) => {
    if (!gameState) return;
    saveToSlot(slotId, gameState);
    lastSavedAtRef.current = Date.now();
    refreshSaveSlots();
  };

  const handleDeleteSlot = (slotId: SaveSlotId) => {
    deleteSaveSlot(slotId);
    refreshSaveSlots();
  };

  const handleContinueGame = () => {
    const latest = saveSlots
      .filter((s) => s.meta !== null)
      .sort((a, b) => (b.meta?.savedAt || 0) - (a.meta?.savedAt || 0))[0];
    if (latest) {
      handleLoadFromSlot(latest.def.id);
      return;
    }
    handleStartNewGame('william_1066');
  };

  const summary = useMemo(
    () => (gameState ? getRealmSummary(gameState, gameState.playerId) : null),
    [
      gameState?.playerId,
      gameState?.year,
      gameState?.month,
      gameState?.counties,
      gameState?.characters,
      gameState?.wars,
      gameState?.factions,
      gameState?.dynasties,
      gameState?.tradeRoutes,
      gameState?.tradePosts,
      gameState?.crownAuthority,
      gameState?.vassalContracts,
    ]
  );

  if (!gameState || !summary) {
    if (screenPhase === 'intro') {
      return <IntroAnimation onComplete={() => setScreenPhase('menu')} />;
    }
    if (screenPhase === 'menu') {
      return (
        <MainMenu
          slots={saveSlots}
          onNewGame={() => setScreenPhase('new_game')}
          onLoadSlot={handleLoadFromSlot}
          onDeleteSlot={handleDeleteSlot}
          onReplayIntro={() => setScreenPhase('intro')}
        />
      );
    }
    return (
      <TitleScreen
        hasSavedGame={hasSavedGame}
        onContinueGame={handleContinueGame}
        onStartNewGame={handleStartNewGame}
        onBack={() => setScreenPhase('menu')}
      />
    );
  }

  const player = gameState.characters[gameState.playerId];
  const dynasty = gameState.dynasties[player.dynastyId];
  const activeEvent = gameState.pendingEvents[0] || null;

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    gameAudio.setMuted(next);
    if (!next) {
      gameAudio.unlock();
      gameAudio.playParchmentTap();
    }
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'map', label: 'Map', icon: MapIcon },
    { id: 'dynasty', label: 'Dynasty', icon: Crown },
    { id: 'diplomacy', label: 'Diplomacy', icon: Handshake },
    { id: 'trade', label: 'Trade', icon: Store },
    { id: 'council', label: 'Council', icon: Scroll },
    { id: 'military', label: 'Military', icon: Swords, badge: activeWarsCount || undefined },
    { id: 'realm', label: 'Realm', icon: Landmark },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[#18110C] text-[#26190F]">
      {/* Compact Top Resource & Date HUD */}
      <header className="sticky top-0 z-40 h-12 vellum-dark-bar border-b text-[#FBF4E2] px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* Left: Mini Ruler & Realm */}
        <button
          onClick={() => {
            setInspectedCharId(player.id);
            setActiveTab('dynasty');
          }}
          className="flex items-center gap-1.5 min-w-0 shrink-0 cursor-pointer hover:opacity-90"
        >
          <CharacterPortrait character={player} size={32} showFrame={false} className="rounded-md shrink-0" />
          <div className="hidden sm:block text-left min-w-0">
            <div className="text-xs font-bold text-[#FBF4E2] truncate max-w-[140px]">
              {player.titlePrefix} {player.firstName}
            </div>
            <div className="text-[10px] text-[#DFBE6F] truncate max-w-[140px]">{player.primaryTitle}</div>
          </div>
        </button>

        {/* Center: Core Meters */}
        <div className="flex items-center gap-2.5 sm:gap-4 text-xs font-mono-num overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1 whitespace-nowrap" title="Treasury Gold">
            <Coins className="w-3.5 h-3.5 text-[#DFBE6F]" />
            <span>{Math.floor(player.gold)}</span>
            <span className={`hidden md:inline text-[10px] ${summary.netMonthlyGold >= 0 ? 'text-[#7EC489]' : 'text-[#E57368]'}`}>
              ({summary.netMonthlyGold >= 0 ? `+${summary.netMonthlyGold}` : summary.netMonthlyGold})
            </span>
          </div>

          <div className="flex items-center gap-1 whitespace-nowrap" title="Prestige">
            <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
            <span>{Math.floor(player.prestige)}</span>
          </div>

          {!gameState.noFaithSystem && (
            <div className="flex items-center gap-1 whitespace-nowrap" title="Piety">
              <Sun className="w-3.5 h-3.5 text-[#CBB88A]" />
              <span>{Math.floor(player.piety)}</span>
            </div>
          )}

          <div className="hidden sm:flex items-center gap-1 whitespace-nowrap" title="Max Realm Levies">
            <Users className="w-3.5 h-3.5 text-[#D88274]" />
            <span>{summary.maxLevies + summary.maaCount}</span>
          </div>
        </div>

        {/* Right: Date & Speed Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <span className="hidden md:inline text-xs font-mono-num text-[#EBDCC0] mr-1 whitespace-nowrap">
            {gameState.day} {MONTH_NAMES[gameState.month - 1].slice(0, 3)} {gameState.year} {gameState.eraId === 'agot' ? 'AC' : 'AD'}
          </span>
          <span className="hidden min-[410px]:inline md:hidden text-[10px] font-mono-num text-[#EBDCC0] whitespace-nowrap">
            {gameState.month}/{gameState.year}{gameState.eraId === 'agot' ? ' AC' : ''}
          </span>

          <button
            onClick={() => {
              gameAudio.playParchmentTap();
              setGameState((p) => (p ? { ...p, isPaused: !p.isPaused } : p));
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-[#3A271B] hover:bg-[#4D3424] border border-[#8D6838] text-[#DFBE6F] cursor-pointer"
            aria-label={gameState.isPaused ? 'Resume Chronicle' : 'Pause Chronicle'}
          >
            {gameState.isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => {
              gameAudio.playParchmentTap();
              setGameState((p) =>
                p ? { ...p, speed: p.speed === 1 ? 2 : p.speed === 2 ? 3 : 1, isPaused: false } : p
              );
            }}
            className="px-1.5 sm:px-2 h-8 sm:h-9 rounded-lg bg-[#3A271B] hover:bg-[#4D3424] border border-[#8D6838] text-[10px] sm:text-[11px] font-mono-num font-bold text-[#FBF4E2] cursor-pointer"
            aria-label="Cycle Simulation Speed"
          >
            {gameState.speed}x
          </button>

          <button
            onClick={toggleMute}
            className="flex w-8 h-8 sm:w-9 sm:h-9 items-center justify-center rounded-lg bg-[#2C1E14] hover:bg-[#3A271B] text-[#CBB794] cursor-pointer"
            aria-label={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            title={muted ? 'Sound Effects Muted' : 'Sound Effects On'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => {
              gameAudio.playParchmentTap();
              setShowSaveSlots(false);
              setShowCheats(true);
            }}
            className="px-2 sm:px-2.5 h-8 sm:h-9 flex items-center gap-1 rounded-lg bg-[#4F355C] hover:bg-[#614270] border border-[#C89B3C] text-[#DFBE6F] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            aria-label="Open Sovereign Cheats"
            title="Sovereign Cheats & Console"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Cheats</span>
          </button>

          <button
            onClick={() => {
              gameAudio.playParchmentTap();
              refreshSaveSlots();
              setShowCheats(false);
              setShowSaveSlots(true);
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-[#2C1E14] hover:bg-[#3A271B] text-[#DFBE6F] cursor-pointer"
            aria-label="Open Save & Load Slots"
            title="Save & Load Slots"
          >
            <Save className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => {
              gameAudio.playParchmentTap();
              if (gameState) persistSaveNow(gameState);
              setScreenPhase('menu');
              setGameState(null);
            }}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg bg-[#2C1E14] hover:bg-[#3A271B] text-[#CBB794] cursor-pointer"
            aria-label="Return to Main Menu"
            title="Return to Main Menu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content Workspace */}
      <div className="flex-1 flex max-w-[1480px] w-full mx-auto">
        {/* Desktop Left Illuminated Navigation Rail */}
        <aside className="hidden lg:flex flex-col w-56 shrink-0 p-3 gap-2 border-r border-[#4B3420] bg-[#21160F] text-[#FBF4E2]">
          <div className="p-3 rounded-xl bg-[#2D1F15] border border-[#6B4D2B] flex items-center gap-2.5 mb-2">
            {dynasty && <CoatOfArms coa={dynasty.coatOfArms} size={30} />}
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#DFBE6F] wrap-cell leading-snug">{dynasty?.name}</div>
              <div className="text-[11px] text-[#CBB794] font-mono-num">
                Domain {summary.domainCount}/{summary.domainLimit}
              </div>
            </div>
          </div>

          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  gameAudio.playParchmentTap();
                  setActiveTab(item.id);
                }}
                className={`w-full px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium flex items-center justify-between cursor-pointer transition-colors ${
                  active
                    ? 'royal-crimson-btn font-semibold shadow-md'
                    : 'text-[#EBDCC0] hover:bg-[#332317]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4 text-[#DFBE6F]" />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-bold rounded bg-[#DFBE6F] text-[#1D120B]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Quick Status Card */}
          <div className="mt-auto p-3 rounded-xl bg-[#291C13] border border-[#5D4126] text-xs space-y-1.5 text-[#DECBA9]">
            <div className="flex justify-between">
              <span>Renown</span>
              <span className="font-mono-num text-[#DFBE6F]">{Math.floor(dynasty?.renown || 0)}</span>
            </div>
            <div className="flex justify-between">
              <span>Stress</span>
              <span className={`font-mono-num ${player.stress >= 200 ? 'text-[#E57368] font-bold' : ''}`}>
                {player.stress}/300
              </span>
            </div>
            <div className="flex justify-between">
              <span>Authority</span>
              <span className="font-mono-num">Level {gameState.crownAuthority}</span>
            </div>
            <div className="flex justify-between">
              <span>Faction Risk</span>
              <span className={`font-mono-num ${summary.factionPowerRatio >= 75 ? 'text-[#E57368]' : ''}`}>
                {summary.factionPowerRatio}%
              </span>
            </div>
          </div>
        </aside>

        {/* Active Canvas Area */}
        <main
          className={`flex-1 min-w-0 parchment-surface ${
            activeTab === 'map'
              ? 'overflow-hidden overscroll-none p-1 sm:p-2 lg:p-3 pb-[calc(3.5rem+0.25rem)] lg:pb-3'
              : 'overflow-y-auto p-3 sm:p-4 lg:p-5 pb-20 lg:pb-6'
          }`}
        >
          {activeTab === 'map' && (
            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-2.5 lg:gap-3 items-stretch h-[calc(100dvh-7rem)] lg:h-[calc(100dvh-3.75rem)]">
              <div
                className={`relative z-0 min-h-0 h-full ${
                  selectedCountyId ? 'lg:col-span-8' : 'lg:col-span-12'
                }`}
              >
                <RealmMap
                  state={gameState}
                  mapMode={mapMode}
                  onChangeMapMode={(mode) => {
                    gameAudio.playParchmentTap();
                    setMapMode(mode);
                  }}
                  selectedCountyId={selectedCountyId}
                  onSelectCounty={(cid) => {
                    gameAudio.playParchmentTap();
                    setSelectedCountyId(cid);
                  }}
                  onOrderArmyMove={(cid) => {
                    gameAudio.playMarchStep();
                    setGameState((p) => (p ? orderArmyMove(p, cid) : p));
                  }}
                />
              </div>

              {selectedCountyId && (
                <div className="fixed inset-x-0 bottom-14 z-30 max-h-[50dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t-2 border-[#C89B3C] shadow-2xl bg-[#FBF4E2] lg:static lg:inset-auto lg:z-auto lg:col-span-4 lg:max-h-full lg:h-full lg:rounded-2xl lg:border-t-0 lg:shadow-none lg:bg-transparent">
                  <CountyDrawer
                    state={gameState}
                    countyId={selectedCountyId}
                    onClose={() => {
                      gameAudio.playParchmentTap();
                      setSelectedCountyId(null);
                    }}
                    onSelectCounty={(cid) => {
                      gameAudio.playParchmentTap();
                      setSelectedCountyId(cid);
                    }}
                    onBuild={(cid, bType) => {
                      gameAudio.playSealStamp();
                      setGameState((p) => (p ? buildInCounty(p, cid, bType) : p));
                    }}
                    onDeclareWar={(tgtId, cb, cntId) => {
                      gameAudio.playHornFanfare();
                      setGameState((p) => (p ? declareWar(p, tgtId, cb, cntId) : p));
                    }}
                    onStartScheme={(type, tgtId) => {
                      gameAudio.playSealStamp();
                      setGameState((p) => (p ? startScheme(p, type, tgtId) : p));
                    }}
                    onSendGift={(tgtId) => {
                      gameAudio.playGoldChime();
                      setGameState((p) => (p ? sendGift(p, tgtId) : p));
                    }}
                    onFormAlliance={(tgtId) => {
                      gameAudio.playSealStamp();
                      setGameState((p) => (p ? formAlliance(p, tgtId) : p));
                    }}
                    onOfferVassalization={(tgtId) => {
                      gameAudio.playHornFanfare();
                      setGameState((p) => (p ? offerVassalization(p, tgtId) : p));
                    }}
                    onDemandTribute={(tgtId) => {
                      gameAudio.playGoldChime();
                      setGameState((p) => (p ? demandTribute(p, tgtId) : p));
                    }}
                    onSanctionClaim={(cntId) => {
                      gameAudio.playSealStamp();
                      setGameState((p) => (p ? sanctionFaithClaim(p, cntId) : p));
                    }}
                    onGrantCounty={(cntId, recId) => {
                      gameAudio.playSealStamp();
                      setGameState((p) => (p ? grantCountyTitle(p, cntId, recId) : p));
                    }}
                    onRevokeCounty={(cntId) => {
                      gameAudio.playSwordClash();
                      setGameState((p) => (p ? revokeCountyTitle(p, cntId) : p));
                    }}
                    onMoveCapital={(cntId) => {
                      gameAudio.playHornFanfare();
                      setGameState((p) => (p ? moveRealmCapital(p, cntId) : p));
                    }}
                    onCreateTitleHere={(rank, cntId) => {
                      gameAudio.playHornFanfare();
                      setGameState((p) => (p ? createOrUsurpTitle(p, rank, cntId) : p));
                    }}
                    onOpenDiplomacy={(rulerId) => {
                      gameAudio.playParchmentTap();
                      setFocusedDipRulerId(rulerId);
                      setActiveTab('diplomacy');
                    }}
                    onInspectCharacter={(cid) => {
                      gameAudio.playParchmentTap();
                      setInspectedCharId(cid);
                      setActiveTab('dynasty');
                    }}
                    onAttemptImprison={(tgtId) => {
                      gameAudio.playSwordClash();
                      setGameState((p) => (p ? attemptImprisonment(p, tgtId) : p));
                    }}
                    onSetCountyFaith={(cntId, fName) => {
                      gameAudio.playBellChime();
                      setGameState((p) => (p ? setCountyFaith(p, cntId, fName) : p));
                    }}
                    onSetCountyCulture={(cntId) => {
                      gameAudio.playSealStamp();
                      setGameState((p) => (p ? setCountyCulture(p, cntId) : p));
                    }}
                    onRaidCounty={(cntId) => {
                      gameAudio.playSwordClash();
                      setGameState((p) => (p ? raidNeighborCounty(p, cntId) : p));
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'dynasty' && (
            <DynastyPanel
              state={gameState}
              focusedCharId={inspectedCharId || player.id}
              onSelectChar={(cid) => {
                gameAudio.playParchmentTap();
                setInspectedCharId(cid);
              }}
              onSetFocus={(br) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? setLifestyleFocus(p, br) : p));
              }}
              onUnlockPerk={(pid) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? unlockLifestylePerk(p, pid) : p));
              }}
              onUnlockLegacy={(br) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? unlockDynastyLegacy(p, br) : p));
              }}
              onArrangeMarriage={(aId, bId) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? arrangeMarriage(p, aId, bId) : p));
              }}
              onDisinheritChild={(childId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? disinheritChild(p, childId) : p));
              }}
              onSendToMonastery={(childId) => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? sendToMonastery(p, childId) : p));
              }}
              onDesignateHeir={(childId) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? designateHeir(p, childId) : p));
              }}
              onCopeWithStress={(method) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? copeWithStress(p, method) : p));
              }}
              onImprisonCharacter={(tgtId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? attemptImprisonment(p, tgtId) : p));
              }}
              onAssignGuardian={(childId, guardId, focus) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? assignGuardian(p, childId, guardId, focus) : p));
              }}
              onOpenDiplomacy={(rid) => {
                gameAudio.playParchmentTap();
                setFocusedDipRulerId(rid);
                setActiveTab('diplomacy');
              }}
            />
          )}

          {activeTab === 'diplomacy' && (
            <DiplomacyPanel
              state={gameState}
              focusedRulerId={focusedDipRulerId}
              onSelectRuler={(rid) => {
                gameAudio.playParchmentTap();
                setFocusedDipRulerId(rid);
              }}
              onSetStance={(stance) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? setDiplomaticStance(p, stance) : p));
              }}
              onHostCongress={() => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? hostDiplomaticCongress(p) : p));
              }}
              onFormAlliance={(tgtId, useHook) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? formAlliance(p, tgtId, useHook) : p));
              }}
              onBreakAlliance={(tgtId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? breakAlliance(p, tgtId) : p));
              }}
              onSignNAP={(tgtId, useHook) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? signNonAggressionPact(p, tgtId, useHook) : p));
              }}
              onFormDefensivePact={(tgtId, useHook) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? formDefensivePact(p, tgtId, useHook) : p));
              }}
              onGuaranteeIndependence={(tgtId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? guaranteeIndependence(p, tgtId) : p));
              }}
              onSignTradeCharter={(tgtId, useHook) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? signTradeCharter(p, tgtId, useHook) : p));
              }}
              onToggleEmbargo={(tgtId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? toggleTradeEmbargo(p, tgtId) : p));
              }}
              onDemandHostage={(tgtId, useHook) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? demandHostage(p, tgtId, useHook) : p));
              }}
              onPurchaseCounty={(cntId, useHook) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? negotiateBorderCountyPurchase(p, cntId, useHook) : p));
              }}
              onBrokerPeace={(warId) => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? brokerForeignPeace(p, warId) : p));
              }}
              onSponsorRebels={(tgtId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? sponsorRivalRebels(p, tgtId) : p));
              }}
              onExchangeWards={(tgtId, useHook) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? exchangeWards(p, tgtId, useHook) : p));
              }}
              onOfferVassalization={(tgtId, useHook) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? offerVassalization(p, tgtId, useHook) : p));
              }}
              onDemandTribute={(tgtId, useHook) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? demandTribute(p, tgtId, useHook) : p));
              }}
              onSendGift={(tgtId) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? sendGift(p, tgtId) : p));
              }}
              onSendSubsidies={(tgtId, amt) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? sendWarSubsidies(p, tgtId, amt) : p));
              }}
              onSendInsult={(tgtId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? sendDiplomaticInsult(p, tgtId) : p));
              }}
              onExcommunicate={(tgtId) => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? excommunicateRival(p, tgtId) : p));
              }}
              onStartScheme={(type, tgtId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? startScheme(p, type, tgtId) : p));
              }}
              onProposeMarriage={(myId, theirId, rulerId, useHook) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? proposeDiplomaticMarriage(p, myId, theirId, rulerId, useHook) : p));
              }}
              onInspectCharacter={(cid) => {
                gameAudio.playParchmentTap();
                setInspectedCharId(cid);
                setActiveTab('dynasty');
              }}
              onJumpToCounty={(cntId) => {
                gameAudio.playParchmentTap();
                setSelectedCountyId(cntId);
                setActiveTab('map');
              }}
              onDemandConversion={(vId, useHook) => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? demandVassalConversion(p, vId, useHook) : p));
              }}
            />
          )}

          {activeTab === 'trade' && (
            <TradePanel
              state={gameState}
              onBuildTradePost={(cntId) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? buildOrUpgradeTradePost(p, cntId) : p));
              }}
              onSetTradePostPolicy={(cntId, pol) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? setTradePostPolicy(p, cntId, pol) : p));
              }}
              onRecruitMerchant={(tplIdx) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? recruitMerchantAgent(p, tplIdx) : p));
              }}
              onEstablishRoute={(origId, destId, merchId, escort) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? establishTradeRoute(p, origId, destId, merchId, escort) : p));
              }}
              onAssignMerchant={(rId, mId) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? assignMerchantToRoute(p, rId, mId) : p));
              }}
              onToggleEscort={(rId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? toggleRouteEscort(p, rId) : p));
              }}
              onDissolveRoute={(rId) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? dissolveTradeRoute(p, rId) : p));
              }}
              onJumpToCounty={(cntId) => {
                gameAudio.playParchmentTap();
                setSelectedCountyId(cntId);
                setMapMode('trade');
                setActiveTab('map');
              }}
            />
          )}

          {activeTab === 'council' && (
            <CouncilIntriguePanel
              state={gameState}
              onAssignCouncilor={(seat, cid) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? assignCouncilor(p, seat, cid) : p));
              }}
              onChangeTask={(seat, taskId, targetCountyId, targetCharacterId) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? updateCouncilTask(p, seat, taskId, targetCountyId, targetCharacterId) : p));
              }}
              onHandleSecret={(secId, act) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? handleSecretAction(p, secId, act) : p));
              }}
              onHandlePrisoner={(pId, act) => {
                if (act === 'execute' || act === 'torture') gameAudio.playSwordClash();
                else if (act === 'convert') gameAudio.playBellChime();
                else if (act === 'banish') gameAudio.playSealStamp();
                else gameAudio.playGoldChime();
                setGameState((p) => (p ? handlePrisoner(p, pId, act) : p));
              }}
              onImprisonTarget={(tgtId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? attemptImprisonment(p, tgtId) : p));
              }}
            />
          )}

          {activeTab === 'military' && (
            <MilitaryPanel
              state={gameState}
              onToggleRaiseArmy={() => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? toggleRaiseArmy(p) : p));
              }}
              onOrderArmyMove={(cid) => {
                gameAudio.playMarchStep();
                setGameState((p) => (p ? orderArmyMove(p, cid) : p));
              }}
              onRecruitMAA={(type) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? recruitMenAtArms(p, type) : p));
              }}
              onConcludeWar={(warId, mode) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? concludeWar(p, warId, mode) : p));
              }}
              onCallAllyToWar={(warId, allyId) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? callAllyToWar(p, warId, allyId) : p));
              }}
              onAssignCommander={(armyId, charId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? assignArmyCommander(p, armyId, charId) : p));
              }}
              onHireMercenary={(companyId) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? hireMercenaryCompany(p, companyId) : p));
              }}
              onRaiseHolyOrder={() => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? raiseHolyOrder(p) : p));
              }}
              onPledgeGreatHolyWar={() => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? pledgeToGreatHolyWar(p) : p));
              }}
              onInviteKnight={() => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? inviteKnight(p) : p));
              }}
              onRaidCounty={(cntId) => {
                gameAudio.playSwordClash();
                setGameState((p) => (p ? raidNeighborCounty(p, cntId) : p));
              }}
            />
          )}

          {activeTab === 'realm' && (
            <RealmLawsPanel
              state={gameState}
              onChangeAuthority={(lvl) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? changeCrownAuthority(p, lvl) : p));
              }}
              onChangeSuccession={(law) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? changeSuccessionLaw(p, law) : p));
              }}
              onTriggerDecision={(dec) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? triggerMajorDecision(p, dec) : p));
              }}
              onCreateOrUsurpTitle={(rank) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? createOrUsurpTitle(p, rank) : p));
              }}
              onRequestHeadOfFaithAid={() => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? requestHeadOfFaithAid(p) : p));
              }}
              onUpdateVassalContract={(vId, patch) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? updateVassalContract(p, vId, patch) : p));
              }}
              onPayHomageToLiege={() => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? payHomageToLiege(p) : p));
              }}
              onDeclareIndependence={() => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? declareIndependence(p) : p));
              }}
              onInspectCharacter={(cid) => {
                gameAudio.playParchmentTap();
                setInspectedCharId(cid);
                setActiveTab('dynasty');
              }}
              onSetFascination={(innovationId) => {
                gameAudio.playParchmentTap();
                setGameState((p) => (p ? setCulturalFascination(p, innovationId) : p));
              }}
              onSetCourtAmenities={(level) => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? setCourtAmenities(p, level) : p));
              }}
              onAppointCourtPosition={(posId, charId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? appointCourtPosition(p, posId, charId) : p));
              }}
              onCommissionArtifact={() => {
                gameAudio.playGoldChime();
                setGameState((p) => (p ? commissionArtifact(p) : p));
              }}
              onSecludeCourt={() => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? secludeCourt(p) : p));
              }}
              onConvertPlayerFaith={(fName) => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? convertPlayerFaith(p, fName) : p));
              }}
              onEnforceRealmFaithDecree={() => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? enforceRealmFaithDecree(p) : p));
              }}
              onDemandVassalConversion={(vId) => {
                gameAudio.playBellChime();
                setGameState((p) => (p ? demandVassalConversion(p, vId, false) : p));
              }}
              onAdoptLocalCulture={() => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? adoptLocalCulture(p) : p));
              }}
              onDivergeCulture={(name) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? divergeCulture(p, name) : p));
              }}
              onUsurpOrCreateDeJureTitle={(tier, tId) => {
                gameAudio.playHornFanfare();
                setGameState((p) => (p ? usurpOrCreateDeJureTitle(p, tier, tId) : p));
              }}
              onSetPrimaryTitle={(tId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? setPrimaryTitle(p, tId) : p));
              }}
              onGrantLandedTitle={(tId, recId) => {
                gameAudio.playSealStamp();
                setGameState((p) => (p ? grantLandedTitle(p, tId, recId) : p));
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation Bar (56px height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 vellum-dark-bar border-t grid grid-cols-7 items-center">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                gameAudio.playParchmentTap();
                setActiveTab(item.id);
              }}
              className={`relative h-full flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? 'text-[#DFBE6F]' : 'text-[#B9A484]'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span className="text-[9px] font-medium whitespace-nowrap">{item.label}</span>
              {item.badge && (
                <span className="absolute top-1.5 right-2 w-4 h-4 rounded-full bg-[#8E2920] border border-[#DFBE6F] text-[9px] font-mono-num font-bold text-[#FBF4E2] flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Single Active Global Modal (strict priority prevents overlapping windows) */}
      {showCheats && !activeEvent && !showSaveSlots && !gameState.gameOver && (
        <CheatModal
          state={gameState}
          selectedCountyId={selectedCountyId}
          onClose={() => {
            gameAudio.playParchmentTap();
            setShowCheats(false);
          }}
          onGrantResources={(deltas) => {
            gameAudio.playGoldChime();
            setGameState((p) => (p ? cheatGrantResources(p, deltas) : p));
          }}
          onMaxStats={(mode) => {
            gameAudio.playHornFanfare();
            setGameState((p) => (p ? cheatMaxRulerStats(p, mode) : p));
          }}
          onRestoreVitals={(ageDelta) => {
            gameAudio.playBellChime();
            setGameState((p) => (p ? cheatRestoreVitals(p, ageDelta) : p));
          }}
          onToggleFlag={(flag) => {
            gameAudio.playSealStamp();
            setGameState((p) => (p ? cheatToggleFlag(p, flag) : p));
          }}
          onInstantComplete={() => {
            gameAudio.playSealStamp();
            setGameState((p) => (p ? cheatInstantComplete(p) : p));
          }}
          onMaxCounty={(cntId) => {
            gameAudio.playGoldChime();
            setGameState((p) => (p ? cheatMaxCounty(p, cntId) : p));
          }}
          onAnnexCounty={(cntId) => {
            gameAudio.playHornFanfare();
            setGameState((p) => (p ? cheatAnnexCounty(p, cntId) : p));
          }}
          onWinAllWars={() => {
            gameAudio.playHornFanfare();
            setGameState((p) => (p ? cheatWinAllWars(p) : p));
          }}
          onSpawnRetinue={() => {
            gameAudio.playSwordClash();
            setGameState((p) => (p ? cheatSpawnRetinue(p) : p));
          }}
        />
      )}

      {/* Illuminated Narrative Event Modal */}
      {activeEvent && !gameState.gameOver && (
        <EventModal
          event={activeEvent}
          state={gameState}
          onSelectOption={(opt) => {
            gameAudio.playSealStamp();
            setGameState((p) => (p ? resolveEventOption(p, activeEvent.id, opt) : p));
          }}
        />
      )}

      {/* Save & Load Slots Modal */}
      {showSaveSlots && !activeEvent && !gameState.gameOver && (
        <SaveSlotsModal
          slots={saveSlots}
          onClose={() => setShowSaveSlots(false)}
          onSaveToSlot={handleSaveToSlot}
          onLoadFromSlot={handleLoadFromSlot}
          onDeleteSlot={handleDeleteSlot}
        />
      )}

      {/* Dynasty / Campaign Ended Modal */}
      {gameState.gameOver && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full parchment-surface rounded-2xl border-2 border-[#C89B3C] p-6 text-center space-y-4">
            <p className="text-xs font-mono-num font-bold uppercase tracking-widest text-[#7A532E]">
              {gameState.startYear} AD – {gameState.year} AD
            </p>
            <h2
              className={`text-2xl font-bold ${
                gameState.gameOver.isVictory ? 'text-[#9C6C1E]' : 'text-[#8E2920]'
              }`}
            >
              {gameState.gameOver.isVictory
                ? '1 January 1453 · The Chronicle Fulfilled'
                : 'The Dynasty Chronicle Closes'}
            </h2>
            <p className="text-sm text-[#26190F] leading-relaxed">{gameState.gameOver.reason}</p>
            <div className="p-3 rounded-xl bg-[#EFE0BE] border border-[#C6A972]">
              <div className="text-xs text-[#6B4A2B]">Final Dynastic Legacy Score</div>
              <div className="font-mono-num text-2xl font-bold text-[#26190F]">{gameState.gameOver.legacyScore}</div>
            </div>
            <button
              onClick={() => {
                gameAudio.playParchmentTap();
                deleteSaveSlot('auto');
                refreshSaveSlots();
                setScreenPhase('new_game');
                setGameState(null);
              }}
              className="royal-crimson-btn w-full py-3 min-h-[48px] rounded-xl font-display font-semibold text-sm cursor-pointer"
            >
              Begin New Dynasty
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
