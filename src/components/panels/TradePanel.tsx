import React, { useMemo, useState } from 'react';
import {
  Coins,
  Compass,
  Package,
  Plus,
  Shield,
  Ship,
  Store,
  Trash2,
  TrendingUp,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import {
  MERCHANT_TEMPLATES,
  TRADE_COMMODITIES,
  TRADE_CORRIDORS,
  getCountyCorridors,
  getCountyTradeCommodity,
  getCountyTradeHubScore,
} from '../../data/tradeNetwork';
import {
  computeRouteMonthlyProfit,
  getPlayerTradeNetworkMetrics,
  getRealmCounties,
  getRealmSummary,
  getTopLiegeId,
  hasEmbargoBetween,
  hasTradeCharter,
} from '../../engine/simulation';
import { GameState, TradeCommodityId } from '../../types/game';

interface TradePanelProps {
  state: GameState;
  onBuildTradePost: (countyId: string) => void;
  onSetTradePostPolicy: (countyId: string, policy: 'free' | 'standard' | 'heavy') => void;
  onRecruitMerchant: (templateIdx?: number) => void;
  onEstablishRoute: (
    originCountyId: string,
    destCountyId: string,
    merchantId: string | null,
    escortLevel: 'unarmed' | 'armed_caravan'
  ) => void;
  onAssignMerchant: (routeId: string, merchantId: string | null) => void;
  onToggleEscort: (routeId: string) => void;
  onDissolveRoute: (routeId: string) => void;
  onJumpToCounty: (countyId: string) => void;
}

export const TradePanel: React.FC<TradePanelProps> = ({
  state,
  onBuildTradePost,
  onSetTradePostPolicy,
  onRecruitMerchant,
  onEstablishRoute,
  onAssignMerchant,
  onToggleEscort,
  onDissolveRoute,
  onJumpToCounty,
}) => {
  const player = state.characters[state.playerId];
  const summary = useMemo(() => getRealmSummary(state, player.id), [state, player.id]);
  const { ownedPosts, ownedRoutes, maxRoutes, merchants } = useMemo(
    () => getPlayerTradeNetworkMetrics(state),
    [state]
  );

  const playerCounties = useMemo(() => getRealmCounties(state, player.id), [state, player.id]);
  const tradePostPermittedCounties = useMemo(() => {
    return Object.values(state.counties)
      .filter((c) => {
        const top = getTopLiegeId(state, c.holderId);
        return top === player.id || hasTradeCharter(state, player.id, top);
      })
      .sort((a, b) => getCountyTradeHubScore(b) - getCountyTradeHubScore(a));
  }, [state, player.id]);

  const foreignAndDomesticMarkets = useMemo(() => {
    return Object.values(state.counties)
      .filter((c) => {
        const top = getTopLiegeId(state, c.holderId);
        return !hasEmbargoBetween(state, player.id, top);
      })
      .sort((a, b) => getCountyTradeHubScore(b) - getCountyTradeHubScore(a));
  }, [state, player.id]);

  const [originId, setOriginId] = useState<string>(player.capitalCountyId || playerCounties[0]?.id || 'wessex_london');
  const [destId, setDestId] = useState<string>(
    foreignAndDomesticMarkets.find((c) => c.id !== originId)?.id || 'alexandria'
  );
  const [selectedMerchantId, setSelectedMerchantId] = useState<string>('');
  const [escortLevel, setEscortLevel] = useState<'unarmed' | 'armed_caravan'>('unarmed');
  const [hubFilter, setHubFilter] = useState<'all' | 'owned' | 'chartered'>('all');

  const safeOrigin = state.counties[originId] || playerCounties[0];
  const safeDest = state.counties[destId] || foreignAndDomesticMarkets[0];
  const preview = useMemo(() => {
    if (!safeOrigin || !safeDest || safeOrigin.id === safeDest.id) return null;
    return computeRouteMonthlyProfit(state, safeOrigin, safeDest);
  }, [state, safeOrigin, safeDest]);

  const visibleHubs = useMemo(() => {
    return tradePostPermittedCounties
      .filter((c) => {
        const top = getTopLiegeId(state, c.holderId);
        if (hubFilter === 'owned') return top === player.id;
        if (hubFilter === 'chartered') return top !== player.id;
        return true;
      })
      .slice(0, 18);
  }, [tradePostPermittedCounties, hubFilter, state, player.id]);

  const unassignedMerchants = merchants.filter((m) => !m.assignedRouteId);

  return (
    <div className="space-y-4">
      {/* Top Mercantile Ledger Strip */}
      <div className="parchment-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="text-lg font-bold text-[#26190F] flex items-center gap-2">
            <Store className="w-5 h-5 text-[#8E2920]" />
            Commercial Guilds &amp; Transcontinental Trade Network
          </h2>
          <p className="text-xs text-[#5E4124]">
            Charter caravans across historic land and maritime corridors, manage Fondaco trading posts, and hire Master Factors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-num">
          <div className="px-3 py-2 rounded-xl bg-[#EFE0BE] border border-[#C6A972]">
            <div className="text-[11px] text-[#6B4A2B]">Monthly Trade Revenue</div>
            <div className="text-base font-bold text-[#2D6137]">+{summary.monthlyTradeIncome} Gold/mo</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#EFE0BE] border border-[#C6A972]">
            <div className="text-[11px] text-[#6B4A2B]">Active Trade Routes</div>
            <div className="text-base font-bold text-[#26190F]">
              {ownedRoutes.length} / {maxRoutes}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#EFE0BE] border border-[#C6A972]">
            <div className="text-[11px] text-[#6B4A2B]">Guild Trading Posts</div>
            <div className="text-base font-bold text-[#26190F]">{ownedPosts.length} Hubs</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#EFE0BE] border border-[#C6A972]">
            <div className="text-[11px] text-[#6B4A2B]">Guild Factors</div>
            <div className="text-base font-bold text-[#26190F]">{merchants.length} Merchants</div>
          </div>
        </div>
      </div>

      {/* Main Split: Charter Routes + Active Caravans | Commodity Exchange & Corridors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 space-y-4">
          {/* Charter New Caravan / Fleet Route */}
          <div className="parchment-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
                <Ship className="w-4 h-4 text-[#8E2920]" />
                Charter New Merchant Caravan or Fleet (80 Gold)
              </h3>
              <span className="text-xs font-mono-num text-[#6B4A2B]">
                Capacity {ownedRoutes.length}/{maxRoutes}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#5E4124] mb-1">
                  Origin Port / Entrepôt (Your Realm)
                </label>
                <select
                  value={safeOrigin?.id || ''}
                  onChange={(e) => setOriginId(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                >
                  {playerCounties.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {TRADE_COMMODITIES[getCountyTradeCommodity(c)].name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E4124] mb-1">
                  Destination Market (Hub Score Ranked)
                </label>
                <select
                  value={safeDest?.id || ''}
                  onChange={(e) => setDestId(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                >
                  {foreignAndDomesticMarkets
                    .filter((c) => c.id !== safeOrigin?.id)
                    .map((c) => {
                      const comm = TRADE_COMMODITIES[getCountyTradeCommodity(c)];
                      const top = state.characters[getTopLiegeId(state, c.holderId)];
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} ({comm.name} · {top?.primaryTitle || 'Independent'})
                        </option>
                      );
                    })}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E4124] mb-1">
                  Assign Guild Merchant Factor
                </label>
                <select
                  value={selectedMerchantId}
                  onChange={(e) => setSelectedMerchantId(e.target.value)}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                >
                  <option value="">No Factor Assigned (Base Profit)</option>
                  {unassignedMerchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Stew {m.stewardship} · {TRADE_COMMODITIES[m.specialty].name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E4124] mb-1">
                  Caravan Escort Doctrine
                </label>
                <select
                  value={escortLevel}
                  onChange={(e) => setEscortLevel(e.target.value as 'unarmed' | 'armed_caravan')}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-[#FBF4E2] border border-[#B5945B] text-xs text-[#26190F]"
                >
                  <option value="unarmed">Standard Merchant Train (0g/mo upkeep)</option>
                  <option value="armed_caravan">Armed Escort (1.2g/mo · Plague &amp; War Protected)</option>
                </select>
              </div>
            </div>

            {preview && safeOrigin && safeDest && (
              <div className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#3B2616] space-y-0.5">
                  <div className="font-bold text-[#26190F]">
                    Cargo: {TRADE_COMMODITIES[preview.commodity].name} ·{' '}
                    <span className="font-mono-num text-[#2D6137]">
                      Est. +
                      {(
                        preview.profit * (state.marketMultipliers?.[preview.commodity] ?? 1)
                      ).toFixed(1)}{' '}
                      Gold/mo
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5E4124]">
                    {preview.corridorId
                      ? `Follows ${TRADE_CORRIDORS.find((c) => c.id === preview.corridorId)?.name}`
                      : 'Regional Overland Charter'}{' '}
                    · +25 Prestige on Founding
                  </div>
                </div>

                <button
                  disabled={
                    player.gold < 80 ||
                    ownedRoutes.length >= maxRoutes ||
                    safeOrigin.id === safeDest.id
                  }
                  onClick={() =>
                    onEstablishRoute(
                      safeOrigin.id,
                      safeDest.id,
                      selectedMerchantId || null,
                      escortLevel
                    )
                  }
                  className="royal-crimson-btn px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Charter Route (80g)
                </button>
              </div>
            )}
          </div>

          {/* Active Caravan & Maritime Routes */}
          <div className="parchment-card rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#8E2920]" />
              Active Merchant Routes ({ownedRoutes.length})
            </h3>
            {ownedRoutes.length === 0 ? (
              <p className="text-xs text-[#6B4A2B] py-3">
                No active trade caravans established yet. Charter a route above to open commerce with Constantinople, Alexandria, Venice, or Bruges.
              </p>
            ) : (
              <div className="space-y-2">
                {ownedRoutes.map((route) => {
                  const orig = state.counties[route.originCountyId];
                  const dest = state.counties[route.destCountyId];
                  const comm = TRADE_COMMODITIES[route.commodity];
                  const mult = state.marketMultipliers?.[route.commodity] ?? 1.0;
                  const agent = route.merchantId ? state.merchants?.[route.merchantId] : null;
                  const agentMult = agent
                    ? 1 + agent.stewardship * 0.03 + (agent.specialty === route.commodity ? 0.18 : 0)
                    : 1;
                  const netYield = route.disrupted ? 0 : Number((route.monthlyProfit * mult * agentMult).toFixed(1));

                  return (
                    <div
                      key={route.id}
                      className="p-3 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#26190F] flex items-center gap-2 flex-wrap">
                            <span>
                              {orig?.name || route.originCountyId} ↔ {dest?.name || route.destCountyId}
                            </span>
                            <span
                              className={`font-mono-num ${
                                route.disrupted ? 'text-[#8E2920]' : 'text-[#2D6137]'
                              }`}
                            >
                              {route.disrupted ? 'DISRUPTED' : `+${netYield}g/mo`}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#5E4124]">
                            {comm.name} (Market {Math.round(mult * 100)}%) ·{' '}
                            {route.corridorId
                              ? TRADE_CORRIDORS.find((c) => c.id === route.corridorId)?.name
                              : 'Overland Charter'}{' '}
                            · Est. {route.establishedYear} AD
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => onToggleEscort(route.id)}
                            className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                              route.escortLevel === 'armed_caravan'
                                ? 'bg-[#2D6137] text-[#FBF4E2] border-[#1F4A27]'
                                : 'bg-[#EFE0BE] text-[#4A2E17] border-[#B5945B]'
                            }`}
                          >
                            <Shield className="w-3 h-3" />
                            {route.escortLevel === 'armed_caravan' ? 'Armed Escort' : 'Add Escort'}
                          </button>
                          <button
                            onClick={() => onDissolveRoute(route.id)}
                            className="p-2 min-h-[34px] rounded-lg bg-[#EFE0BE] border border-[#B5945B] text-[#8E2920] hover:bg-[#E7D3A8] cursor-pointer"
                            aria-label="Dissolve Route"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {route.disrupted && (
                        <div className="text-[11px] text-[#8E2920] flex items-center gap-1.5 font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Route disrupted by war occupation, plague, or embargo. Assign an Armed Escort or lift embargo.
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#5E4124] shrink-0">Merchant Factor:</span>
                        <select
                          value={route.merchantId || ''}
                          onChange={(e) => onAssignMerchant(route.id, e.target.value || null)}
                          className="flex-1 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#FBF4E2] border border-[#C6A972] text-xs text-[#26190F]"
                        >
                          <option value="">Unassigned (No Factor Bonus)</option>
                          {merchants.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} (Stew {m.stewardship} · {TRADE_COMMODITIES[m.specialty].name})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Trading Posts & Customs Houses */}
          <div className="parchment-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#8E2920]" />
                Guild Trading Posts &amp; Customs Houses
              </h3>
              <div className="flex items-center gap-1">
                {(['all', 'owned', 'chartered'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setHubFilter(f)}
                    className={`px-2.5 py-1 min-h-[30px] rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                      hubFilter === f
                        ? 'bg-[#21160F] text-[#DFBE6F]'
                        : 'bg-[#EFE0BE] text-[#4A2E17]'
                    }`}
                  >
                    {f === 'all' ? 'All Entrepôts' : f === 'owned' ? 'Crown Hubs' : 'Chartered Foreign'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
              {visibleHubs.map((c) => {
                const post = state.tradePosts?.[c.id];
                const top = state.characters[getTopLiegeId(state, c.holderId)];
                const corrCount = getCountyCorridors(c.id).length;
                const comm = TRADE_COMMODITIES[getCountyTradeCommodity(c)];
                const cost = post ? (post.level === 1 ? 95 : 155) : 70;
                const canAfford = player.gold >= cost && (!post || post.level < 3);

                return (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <button
                        onClick={() => onJumpToCounty(c.id)}
                        className="text-xs font-bold text-[#26190F] hover:text-[#8E2920] underline text-left cursor-pointer"
                      >
                        {c.name}
                      </button>
                      <div className="text-[11px] text-[#5E4124]">
                        {comm.name} · {corrCount} {corrCount === 1 ? 'Corridor' : 'Corridors'} · Dev {c.development} ·{' '}
                        {top?.id === player.id ? 'Crown Domain' : `Charter in ${top?.primaryTitle}`}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {post && post.ownerId === player.id && (
                        <select
                          value={post.tollPolicy}
                          onChange={(e) =>
                            onSetTradePostPolicy(c.id, e.target.value as 'free' | 'standard' | 'heavy')
                          }
                          className="px-2 py-1 min-h-[34px] rounded-lg bg-[#FBF4E2] border border-[#B5945B] text-[11px] text-[#26190F]"
                        >
                          <option value="free">Free Port (Low Toll)</option>
                          <option value="standard">Standard Customs</option>
                          <option value="heavy">Heavy Tariffs (+50%)</option>
                        </select>
                      )}
                      {(!post || post.level < 3) ? (
                        <button
                          disabled={!canAfford}
                          onClick={() => onBuildTradePost(c.id)}
                          className="px-3 py-1.5 min-h-[34px] rounded-lg bg-[#2D6137] text-[#FBF4E2] disabled:opacity-45 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                        >
                          {post ? `Upgrade Tier ${post.level + 1} (${cost}g)` : `Build Post (${cost}g)`}
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono-num font-bold text-[#2D6137]">Tier III Max</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Merchant Guild Roster + Dynamic Market Prices + Silk/Sea Corridors */}
        <div className="lg:col-span-5 space-y-4">
          {/* Merchant Guild Agents */}
          <div className="parchment-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#8E2920]" />
                Guild Merchant Factors ({merchants.length})
              </h3>
              <button
                disabled={player.gold < 65}
                onClick={() => onRecruitMerchant()}
                className="px-3 py-1.5 min-h-[36px] rounded-xl royal-crimson-btn disabled:opacity-45 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                Hire Factor (65g)
              </button>
            </div>

            {merchants.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-[#5E4124]">
                  Hire specialist Master Merchants to multiply caravan profit via their Stewardship and commodity expertise:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {MERCHANT_TEMPLATES.slice(0, 4).map((tpl, idx) => (
                    <button
                      key={tpl.name}
                      disabled={player.gold < 65}
                      onClick={() => onRecruitMerchant(idx)}
                      className="text-left p-2 rounded-xl bg-[#F4E6C5] hover:bg-[#EAD6AE] border border-[#D4BA86] disabled:opacity-45 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#26190F]">{tpl.name}</div>
                      <div className="text-[10px] text-[#5E4124]">
                        {tpl.originTitle} · Stew {tpl.stewardship} · 65g
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {merchants.map((m) => {
                  const assignedRoute = m.assignedRouteId ? state.tradeRoutes?.[m.assignedRouteId] : null;
                  return (
                    <div
                      key={m.id}
                      className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#26190F] wrap-cell leading-snug">{m.name}</div>
                        <div className="text-[11px] text-[#5E4124] wrap-cell leading-snug">
                          {m.originTitle} · Specialty: {TRADE_COMMODITIES[m.specialty].name}
                        </div>
                        <div className="text-[10px] font-medium text-[#7A532E]">
                          {assignedRoute
                            ? `Leading: ${state.counties[assignedRoute.originCountyId]?.name} ↔ ${state.counties[assignedRoute.destCountyId]?.name}`
                            : 'Available in Guild Hall'}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#2D6137] shrink-0">
                        Stew {m.stewardship}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dynamic Commodity Exchange */}
          <div className="parchment-card rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#8E2920]" />
              Continental Commodity Prices
            </h3>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(TRADE_COMMODITIES) as TradeCommodityId[]).map((cid) => {
                const def = TRADE_COMMODITIES[cid];
                const mult = state.marketMultipliers?.[cid] ?? 1.0;
                const livePrice = (def.baseValue * mult).toFixed(1);
                const pct = Math.round((mult - 1) * 100);
                return (
                  <div
                    key={cid}
                    className="p-2 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] flex items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#26190F] flex items-start gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0 mt-1"
                          style={{ backgroundColor: def.color }}
                        />
                        <span className="wrap-cell leading-snug">{def.name}</span>
                      </div>
                      <div className="text-[10px] text-[#5E4124] font-mono-num">
                        {pct >= 0 ? `+${pct}%` : `${pct}%`} Market
                      </div>
                    </div>
                    <span className="font-mono-num font-bold text-[#26190F] shrink-0">{livePrice}g</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6 Great Historical Corridors */}
          <div className="parchment-card rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-[#26190F] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#8E2920]" />
              Major Trade Arteries (452–1453 AD)
            </h3>
            <div className="space-y-1.5">
              {TRADE_CORRIDORS.map((corr) => (
                <div key={corr.id} className="p-2.5 rounded-xl bg-[#F4E6C5] border border-[#D4BA86] space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#26190F]">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: corr.color }}
                      />
                      {corr.name}
                    </span>
                    <span className="font-mono-num text-[#2D6137]">
                      ×{corr.bonusMultiplier} ({corr.mode === 'sea' ? 'Maritime' : 'Overland'})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#5E4124] leading-snug">{corr.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
