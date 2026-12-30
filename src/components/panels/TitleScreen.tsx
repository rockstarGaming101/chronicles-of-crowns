import React, { useMemo, useState } from 'react';
import { Crown, Play, Shield, ScrollText, Calendar, Volume2, VolumeX, MapPin, ArrowLeft } from 'lucide-react';
import { BOOKMARK_SCENARIOS, getCampaignWorldPreview } from '../../data/worldSeed';
import { getFeudalChainForCounty, getRealmCounties, getRealmSummary } from '../../engine/simulation';
import { Character, HistoricalEraId, MapMode, TitleTier } from '../../types/game';
import { gameAudio } from '../../utils/audio';
import { MANUSCRIPT_ARTWORKS } from '../visuals/ArtworkCatalog';
import { CharacterPortrait } from '../visuals/CharacterPortrait';
import { CoatOfArms } from '../visuals/CoatOfArms';
import { RealmMap } from '../visuals/RealmMap';

interface TitleScreenProps {
  hasSavedGame: boolean;
  onContinueGame: () => void;
  onStartNewGame: (bookmarkOrEraId: string, customPlayerId?: string) => void;
  onBack?: () => void;
}

const ERA_OPTIONS: { id: HistoricalEraId; yearLabel: string; dateLabel: string; title: string; desc: string }[] = [
  {
    id: '1066ad',
    yearLabel: '1066 AD',
    dateLabel: '25 Dec 1066',
    title: 'Fate of Kingdoms',
    desc: 'King William I crowned in England, Salian HRE, Byzantium, Seljuk Turks, and Fatimid Cairo.',
  },
  {
    id: '452ad',
    yearLabel: '452 AD',
    dateLabel: '1 Jan 452',
    title: 'Aftermath of Chalcedon & Attila',
    desc: 'Emperor Marcian, Oriental Orthodox Alexandria, Khagan Attila, Valentinian III & Shahanshah Yazdegerd II.',
  },
  {
    id: 'agot',
    yearLabel: '298 AC',
    dateLabel: 'Game of Thrones',
    title: 'The Seven Kingdoms (Westeros)',
    desc: 'Robert Baratheon, Ned Stark, Tywin Lannister, Stannis, Balon & Doran Martell. Custom Westeros map, no faith system.',
  },
];

const TIER_OPTIONS: { id: TitleTier; label: string; lens: MapMode }[] = [
  { id: 'county', label: 'County', lens: 'county' },
  { id: 'duchy', label: 'Duchy', lens: 'duchy' },
  { id: 'kingdom', label: 'Kingdom', lens: 'kingdom' },
  { id: 'empire', label: 'Empire', lens: 'empire' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  onContinueGame,
  onStartNewGame,
  onBack,
}) => {
  const [selectedEra, setSelectedEra] = useState<HistoricalEraId>('1066ad');
  const [selectedTier, setSelectedTier] = useState<TitleTier>('kingdom');
  const [mapMode, setMapMode] = useState<MapMode>('duchy');
  const [selectedCountyId, setSelectedCountyId] = useState<string>('wessex_london');
  const [selectedRulerId, setSelectedRulerId] = useState<string>('char_william_1066');
  const [muted, setMuted] = useState<boolean>(gameAudio.muted);

  const previewState = useMemo(() => getCampaignWorldPreview(selectedEra), [selectedEra]);
  const eraBookmarks = useMemo(
    () => BOOKMARK_SCENARIOS.filter((b) => b.eraId === selectedEra),
    [selectedEra]
  );

  const activeCounty =
    previewState.counties[selectedCountyId] || previewState.counties['wessex_london'] || Object.values(previewState.counties)[0];

  const duchySiblings = useMemo(
    () =>
      Object.values(previewState.counties)
        .filter((c) => c.duchyId === activeCounty.duchyId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [previewState.counties, activeCounty.duchyId]
  );

  const totalCountyCount = useMemo(
    () => Object.keys(previewState.counties).length,
    [previewState.counties]
  );

  const feudalInfo = useMemo(
    () => getFeudalChainForCounty(previewState, activeCounty.id),
    [previewState, activeCounty.id]
  );

  const pickRulerForTier = (countyId: string, tier: TitleTier): string => {
    const { chain, holder, topLiege } = getFeudalChainForCounty(previewState, countyId);
    const cnt = previewState.counties[countyId];
    if (tier === 'county') return holder?.id || previewState.playerId;
    if (tier === 'duchy') {
      const dukeInChain = chain.find((c) => c.rank === 'Duke');
      if (dukeInChain) return dukeInChain.id;
      const duchyDuke = Object.values(previewState.counties)
        .filter((c) => c.duchyId === cnt?.duchyId)
        .map((c) => previewState.characters[c.holderId])
        .find((ch) => ch && ch.rank === 'Duke');
      return duchyDuke?.id || chain[Math.min(1, chain.length - 1)]?.id || previewState.playerId;
    }
    if (tier === 'kingdom') {
      const kingInChain = chain.find((c) => c.rank === 'King');
      if (kingInChain) return kingInChain.id;
      return topLiege?.id || holder?.id || previewState.playerId;
    }
    return topLiege?.id || holder?.id || previewState.playerId;
  };

  const ruler: Character =
    previewState.characters[selectedRulerId] ||
    feudalInfo.topLiege ||
    feudalInfo.holder ||
    previewState.characters[previewState.playerId];
  const dynasty = previewState.dynasties[ruler.dynastyId];
  const rulerSummary = getRealmSummary(previewState, ruler.id);
  const rulerRealmCounties = getRealmCounties(previewState, ruler.id);

  const handleSelectEra = (era: HistoricalEraId) => {
    gameAudio.unlock();
    gameAudio.playParchmentTap();
    setSelectedEra(era);
    const nextPreview = getCampaignWorldPreview(era);
    const defChar = nextPreview.characters[nextPreview.playerId];
    const defCounty =
      defChar?.capitalCountyId ||
      (era === '1066ad' ? 'wessex_london' : era === 'agot' ? 'ws_kings_landing' : 'thracia');
    setSelectedCountyId(defCounty);
    setSelectedRulerId(defChar?.id || nextPreview.playerId);
    setSelectedTier(defChar?.rank === 'Emperor' ? 'empire' : 'kingdom');
    setMapMode(era === 'agot' ? 'kingdom' : 'duchy');
  };

  const handleMapSelectCounty = (countyId: string) => {
    gameAudio.unlock();
    gameAudio.playParchmentTap();
    setSelectedCountyId(countyId);
    setSelectedRulerId(pickRulerForTier(countyId, selectedTier));
  };

  const handleTierChange = (tier: TitleTier) => {
    gameAudio.unlock();
    gameAudio.playParchmentTap();
    setSelectedTier(tier);
    const matchingLens = TIER_OPTIONS.find((t) => t.id === tier)?.lens || 'realm';
    setMapMode(matchingLens);
    setSelectedRulerId(pickRulerForTier(activeCounty.id, tier));
  };

  const handleSelectBookmark = (bookmarkPlayerId: string) => {
    gameAudio.unlock();
    gameAudio.playParchmentTap();
    const targetChar = previewState.characters[bookmarkPlayerId];
    if (!targetChar) return;
    setSelectedRulerId(targetChar.id);
    if (targetChar.capitalCountyId) setSelectedCountyId(targetChar.capitalCountyId);
    setSelectedTier(
      targetChar.rank === 'Emperor'
        ? 'empire'
        : targetChar.rank === 'King'
        ? 'kingdom'
        : targetChar.rank === 'Duke'
        ? 'duchy'
        : 'county'
    );
  };

  const handleToggleAudio = () => {
    const next = !muted;
    setMuted(next);
    gameAudio.setMuted(next);
    if (!next) {
      gameAudio.unlock();
      gameAudio.playParchmentTap();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#18110C] text-[#FBF4E2] flex flex-col">
      <div className="relative w-full max-w-7xl mx-auto px-4 pt-5 pb-8 md:px-8 space-y-5">
        {/* Compact Illuminated Masthead & Era Switcher */}
        <div className="rounded-2xl overflow-hidden border-2 border-[#8D6838] bg-[#23170F] shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-4 relative min-h-[190px] bg-[#160F0A]">
              <img
                src={MANUSCRIPT_ARTWORKS.birth.src}
                alt={MANUSCRIPT_ARTWORKS.birth.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18110C]/85 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#23170F]/85" />
            </div>

            <div className="lg:col-span-8 p-5 md:p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {onBack && (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playParchmentTap();
                        onBack();
                      }}
                      className="mb-2 px-2.5 py-1 rounded-lg border border-[#6B4D2B] bg-[#2D1F15] hover:bg-[#3A271B] text-[11px] font-medium text-[#DECBA9] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#DFBE6F]" />
                      <span>Back to Menu</span>
                    </button>
                  )}
                  <p className="text-xs tracking-widest text-[#DFBE6F] font-medium">
                    Grand Strategy · 452 AD, 1066 AD &amp; Westeros (298 AC) · Play Any Count, Duke, King, or Emperor
                  </p>
                  <h1 className="mt-1 text-2xl md:text-3xl font-bold text-[#FBF4E2] tracking-tight">
                    Chronicle of Crowns
                  </h1>
                </div>
                <button
                  onClick={handleToggleAudio}
                  className="w-10 h-10 rounded-xl border border-[#5D4126] bg-[#2D1F15] hover:bg-[#3A271B] flex items-center justify-center text-[#DFBE6F] cursor-pointer shrink-0"
                  aria-label={muted ? 'Enable Sound Effects' : 'Mute Sound Effects'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ERA_OPTIONS.map((era) => {
                  const isActive = era.id === selectedEra;
                  return (
                    <button
                      key={era.id}
                      onClick={() => handleSelectEra(era.id)}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#3A2517] border-[#DFBE6F] shadow-md'
                          : 'bg-[#1D130C] border-[#5D4126] hover:border-[#9E7842]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-xs font-bold text-[#DFBE6F] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {era.yearLabel} · {era.dateLabel}
                        </span>
                        <span className="text-[11px] text-[#CBB794]">
                          {era.id === 'agot' ? 'No Faith System' : 'to 1453 AD'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[#FBF4E2]">{era.title}</div>
                      <div className="mt-0.5 text-[11px] text-[#CBB794] leading-snug">{era.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Map-Click Interactive Campaign Start Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left 8 Cols: Interactive Campaign Map + Tier Lens */}
          <div className="lg:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="text-xs font-semibold text-[#DFBE6F] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {totalCountyCount} Counties · Click Any Province &amp; Select Feudal Tier to Rule
              </div>
              <div className="flex items-center gap-1 bg-[#241810] p-1 rounded-xl border border-[#5D4126]">
                {TIER_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleTierChange(t.id)}
                    className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      selectedTier === t.id
                        ? 'bg-[#C89B3C] text-[#1D130B]'
                        : 'text-[#DECBA9] hover:bg-[#352317]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[58dvh] min-h-[380px] sm:h-[580px] lg:h-[660px]">
              <RealmMap
                state={previewState}
                mapMode={mapMode}
                onChangeMapMode={(m) => {
                  gameAudio.playParchmentTap();
                  setMapMode(m);
                }}
                selectedCountyId={activeCounty.id}
                onSelectCounty={handleMapSelectCounty}
                isStartPicker
                highlightTier={selectedTier}
              />
            </div>
          </div>

          {/* Right 4 Cols: Selected Territory & Feudal Ruler Dossier */}
          <div className="lg:col-span-4 rounded-2xl border-2 border-[#8D6838] bg-[#241810] p-4 space-y-4 shadow-xl">
            <div>
              <p className="text-[11px] text-[#DFBE6F] font-medium">
                {activeCounty.deJureEmpireName} · {activeCounty.deJureKingdom} · {activeCounty.duchyName}
              </p>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold text-[#FBF4E2]">{activeCounty.name}</h2>
                <span className="text-[11px] text-[#CBB794] capitalize shrink-0">
                  {activeCounty.terrain} · Dev {activeCounty.development}
                </span>
              </div>
            </div>

            {/* All Counties within the Selected Duchy */}
            <div className="p-2.5 rounded-xl bg-[#1A110B] border border-[#4B3420] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#DFBE6F]">
                <span>Counties in {activeCounty.duchyName}</span>
                <span className="font-mono-num text-[#CBB794]">{duchySiblings.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-0.5">
                {duchySiblings.map((sib) => {
                  const isCurr = sib.id === activeCounty.id;
                  const sibHolder = previewState.characters[sib.holderId];
                  return (
                    <button
                      key={sib.id}
                      onClick={() => handleMapSelectCounty(sib.id)}
                      className={`text-left px-2 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                        isCurr
                          ? 'bg-[#3A2517] border-[#DFBE6F] text-[#FBF4E2]'
                          : 'bg-[#23170F] border-[#4B3420] hover:border-[#9E7842] text-[#DECBA9]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold wrap-cell leading-snug">{sib.name}</div>
                      <div className="text-[10px] text-[#B8A27F] wrap-cell leading-snug capitalize">
                        {sibHolder ? `${sibHolder.titlePrefix} ${sibHolder.firstName}` : sib.terrain}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selectable Rulers Along This Province's Feudal Chain (Count -> Duke -> King -> Emperor) */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#CBB794]">
                Select Ruler of This Territory
              </div>
              <div className="space-y-1.5">
                {feudalInfo.chain.map((lord) => {
                  const isChosen = lord.id === ruler.id;
                  const lDyn = previewState.dynasties[lord.dynastyId];
                  return (
                    <button
                      key={lord.id}
                      onClick={() => {
                        gameAudio.playParchmentTap();
                        setSelectedRulerId(lord.id);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                        isChosen
                          ? 'bg-[#3A2517] border-[#DFBE6F] shadow-md'
                          : 'bg-[#1B120C] border-[#4B3420] hover:border-[#9E7842]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CharacterPortrait character={lord} size={38} />
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFBE6F]">
                            {lord.rank} {lord.liegeId ? '· Vassal' : '· Sovereign'}
                          </div>
                          <div className="text-xs font-bold text-[#FBF4E2] wrap-cell leading-snug">
                            {lord.titlePrefix} {lord.firstName}
                          </div>
                          <div className="text-[11px] text-[#CBB794] wrap-cell leading-snug">{lord.primaryTitle}</div>
                        </div>
                      </div>
                      {lDyn && <CoatOfArms coa={lDyn.coatOfArms} size={22} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Chosen Ruler Summary */}
            <div className="p-3 rounded-xl bg-[#1A110B] border border-[#5D4126] space-y-2.5">
              <div className="flex items-center gap-3">
                <CharacterPortrait character={ruler} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-[#DFBE6F] font-semibold wrap-cell leading-snug">
                    {dynasty?.name} · {ruler.rank}
                  </div>
                  <div className="text-sm font-bold text-[#FBF4E2] wrap-cell leading-snug">
                    {ruler.titlePrefix} {ruler.firstName}
                  </div>
                  <div className="text-[11px] text-[#CBB794] wrap-cell leading-snug">{ruler.primaryTitle}</div>
                </div>
              </div>

              <div className="text-xs text-[#DECBA9] flex flex-wrap gap-x-3 gap-y-1 font-mono-num">
                <span>Dip {ruler.baseStats.diplomacy}</span>
                <span>Mar {ruler.baseStats.martial}</span>
                <span>Stw {ruler.baseStats.stewardship}</span>
                <span>Int {ruler.baseStats.intrigue}</span>
                <span>Lrn {ruler.baseStats.learning}</span>
              </div>

              <div className="text-[11px] text-[#CBB794] flex flex-wrap gap-x-2.5 gap-y-1">
                <span>{rulerRealmCounties.length} Realm Counties</span>
                <span>·</span>
                <span>{rulerSummary.maxLevies} Levies</span>
                <span>·</span>
                <span>{ruler.culture}</span>
                {!previewState.noFaithSystem && (
                  <>
                    <span>·</span>
                    <span>{ruler.faith}</span>
                  </>
                )}
              </div>
              {ruler.liegeId && previewState.characters[ruler.liegeId] && (
                <div className="text-[11px] text-[#DFBE6F]">
                  Sworn Vassal under {previewState.characters[ruler.liegeId].titlePrefix}{' '}
                  {previewState.characters[ruler.liegeId].firstName}
                </div>
              )}
            </div>

            {/* Primary Start Campaign Actions */}
            <div className="space-y-2">
              <button
                onClick={() => onStartNewGame(selectedEra, ruler.id)}
                className="royal-crimson-btn w-full px-5 py-3 min-h-[48px] rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-transform active:scale-[0.98]"
              >
                <Crown className="w-4 h-4 text-[#DFBE6F]" />
                Begin {previewState.startYear} {selectedEra === 'agot' ? 'AC' : 'AD'} as {ruler.rank} {ruler.firstName}
              </button>

              {hasSavedGame && (
                <button
                  onClick={onContinueGame}
                  className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#C89B3C] bg-[#332216] hover:bg-[#432E1F] text-[#FBF4E2] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Play className="w-4 h-4 text-[#DFBE6F]" />
                  Continue Saved Chronicle
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Featured Historical Rulers Strip (Quick Focus on Map) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#DFBE6F] flex items-center gap-2">
              <ScrollText className="w-4 h-4" />
              Featured {selectedEra === '1066ad' ? '1066 AD' : selectedEra === 'agot' ? '298 AC Westeros' : '452 AD'} Sovereigns (Quick Map Focus)
            </h2>
            <span className="text-xs text-[#C7B391]">
              Or click any province above to start as its Count, Duke, King, or Emperor
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {eraBookmarks.map((sc) => {
              const scRuler = previewState.characters[sc.playerId];
              if (!scRuler) return null;
              const scDyn = previewState.dynasties[scRuler.dynastyId];
              const isSelected = ruler.id === scRuler.id;

              return (
                <button
                  key={sc.id}
                  onClick={() => handleSelectBookmark(scRuler.id)}
                  className={`text-left rounded-2xl p-3.5 border transition-colors cursor-pointer flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-[#352317] border-[#DFBE6F] shadow-lg'
                      : 'bg-[#241810] border-[#5D4126] hover:border-[#9E7842]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <CharacterPortrait character={scRuler} size={46} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#DFBE6F] font-medium wrap-cell leading-snug">
                          {scDyn?.name} · {sc.difficulty}
                        </span>
                        {scDyn && <CoatOfArms coa={scDyn.coatOfArms} size={20} />}
                      </div>
                      <h3 className="text-sm font-bold text-[#FBF4E2] wrap-cell leading-snug">{sc.title}</h3>
                      <p className="text-[11px] text-[#CBB794] wrap-cell leading-snug">{sc.subtitle}</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#DECBA9] leading-snug wrap-cell">{sc.summary}</p>
                  <div className="pt-1.5 border-t border-[#4B3420] flex items-center justify-between text-[11px] text-[#CBB794]">
                    <span>
                      Martial {scRuler.baseStats.martial} · Intrigue {scRuler.baseStats.intrigue}
                    </span>
                    <span className="text-[#DFBE6F] font-medium flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      {scRuler.rank}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
