import React, { useEffect, useMemo, useRef, useState } from 'react';
import { geoPath, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import landAtlasRaw from 'world-atlas/land-50m.json';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Crosshair,
  Search,
  X,
  Globe,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Layers,
  SlidersHorizontal,
  Focus,
  Maximize2,
} from 'lucide-react';
import {
  AtlasGeometry,
  SharedBorderEdge,
  buildAtlasGeometry,
  createAtlasProjection,
  HISTORICAL_RIVERS,
  MAP_REGION_PRESETS,
  MOUNTAIN_RANGES,
} from '../../data/mapGeometry';
import {
  TRADE_COMMODITIES,
  TRADE_CORRIDORS,
  getCountyTradeCommodity,
} from '../../data/tradeNetwork';
import {
  ESSOS_COAST_PATH,
  WESTEROS_LAND_PATH,
  WESTEROS_MOUNTAINS,
  WESTEROS_PROJECTION,
  WESTEROS_REGION_PRESETS,
  WESTEROS_RIVERS,
  WESTEROS_SEA_LABELS,
  WESTEROS_WALL_PATH,
} from '../../data/westerosGeography';
import { getTopLiegeId } from '../../engine/simulation';
import { County, GameState, MapMode, TitleTier } from '../../types/game';

interface RealmMapProps {
  state: GameState;
  mapMode: MapMode;
  onChangeMapMode: (mode: MapMode) => void;
  selectedCountyId: string | null;
  onSelectCounty: (countyId: string) => void;
  onOrderArmyMove?: (countyId: string) => void;
  isStartPicker?: boolean;
  highlightTier?: TitleTier;
}

const EMPIRE_COLORS: Record<string, string> = {
  emp_britannia: '#B8332A',
  emp_hispania: '#D4832A',
  emp_francia: '#2A5C9E',
  emp_italia: '#2C8A56',
  emp_hre: '#D6A82E',
  emp_wendish: '#8C3B5E',
  emp_scandinavia: '#367A96',
  emp_carpathia: '#70448A',
  emp_russia: '#2D6B48',
  emp_tartaria: '#855832',
  emp_byzantium: '#82286C',
  emp_maghreb: '#B86A28',
  emp_arabia: '#1E7A5F',
  emp_persia: '#C49222',
  emp_iron_throne: '#8C2520',
  emp_beyond_wall: '#5A788C',
};

const KINGDOM_COLORS: Record<string, string> = {
  king_ireland: '#2D8A4E',
  king_scotland: '#2E6299',
  king_england: '#C4382B',
  king_wales: '#9E2B42',
  king_castile: '#D99226',
  king_aragon: '#C94E28',
  king_portugal: '#287868',
  king_andalusia: '#1E7A50',
  king_france: '#2B5699',
  king_aquitaine: '#6B4894',
  king_burgundy: '#943052',
  king_italy: '#388E4A',
  king_sicily: '#C27429',
  king_germany: '#B89B34',
  king_bavaria: '#3B7EA8',
  king_bohemia: '#824678',
  king_poland: '#B53848',
  king_denmark: '#A62D38',
  king_sweden: '#296FA3',
  king_hungary: '#6B7E32',
  king_rus: '#2E6E49',
  king_khazaria: '#8C5B30',
  king_croatia: '#99476A',
  king_thrace: '#732968',
  king_greece: '#455A9E',
  king_maghreb: '#B56328',
  king_africa: '#28756E',
  king_egypt: '#C29427',
  king_jerusalem: '#D9C05B',
  king_syria: '#21704C',
  king_anatolia: '#94294A',
  king_armenia: '#A34832',
  king_arabia: '#1B6644',
  king_mesopotamia: '#3B7866',
  king_persia: '#C48E24',
  king_khorasan: '#784D8C',
  ws_k_north: '#6D7B87',
  ws_k_riverlands: '#2F669E',
  ws_k_vale: '#5D8BB8',
  ws_k_iron_islands: '#333C42',
  ws_k_westerlands: '#B8332A',
  ws_k_crownlands: '#9E6E24',
  ws_k_reach: '#3B8A49',
  ws_k_stormlands: '#C79B26',
  ws_k_dorne: '#C9612A',
  ws_k_nights_watch: '#252A30',
  ws_k_free_folk: '#6D8C96',
};

const FAITH_COLORS: Record<string, string> = {
  'Nicene Christianity': '#B8332A',
  'Oriental Orthodox': '#A8327D',
  Catholic: '#C9442E',
  Orthodox: '#8A2875',
  'Arian Christianity': '#3F72A8',
  'Sunni Islam': '#1D7856',
  'Ismaili Shia': '#3AA372',
  Zoroastrianism: '#D99824',
  'Germanic Paganism': '#706038',
  'Celtic Paganism': '#2F8A4E',
  Tengriism: '#7D4F30',
  'Arabian Monotheism': '#238C74',
  Judaism: '#356BA6',
};

const CULTURE_COLORS: Record<string, string> = {
  Roman: '#B8332A',
  'Roman-Greek': '#8C2D62',
  Greek: '#993875',
  'Greek-Anatolian': '#A33E6B',
  'Syriac-Greek': '#8A4870',
  'Aramaic-Greek': '#7D4E7D',
  'Egyptian-Greek': '#AD6E32',
  'Gallo-Roman': '#BA5238',
  'Hispano-Roman': '#C4622B',
  'Romano-British': '#BF4A42',
  'Romano-African': '#C27430',
  'Romano-Berber': '#B5813A',
  'Roman-Illyrian': '#A15442',
  'Roman-Vandal': '#9C5C32',
  'Frankish-Roman': '#486C9E',
  'Gothic-Roman': '#756199',
  Persian: '#D49824',
  Visigothic: '#3C6EA3',
  Ostrogothic: '#52809C',
  Frankish: '#2D609E',
  Burgundian: '#7C4D94',
  Vandalic: '#9C5F2D',
  Saxon: '#857834',
  Suebic: '#598A48',
  'Norse-Geat': '#3A7D96',
  Hunnic: '#7A4C2E',
  Gaelic: '#2D8A4E',
  Pictish: '#328A7A',
  Armenian: '#B34832',
  'Armenian-Arab': '#9C5F46',
  Georgian: '#85603F',
  Arab: '#1E7A56',
  'Gothic-Slavic': '#588254',
  'Anglo-Saxon': '#C24632',
  Norman: '#3668A3',
  French: '#265399',
  Occitan: '#75469E',
  Breton: '#308575',
  Dutch: '#CC7829',
  German: '#B39232',
  Czech: '#8C6842',
  Italian: '#388E4A',
  Castilian: '#D48A26',
  Catalan: '#C44E2B',
  Andalusian: '#238262',
  Danish: '#AD343A',
  Norwegian: '#3F76A6',
  Swedish: '#2E6299',
  Polish: '#B8394B',
  Hungarian: '#638C3B',
  Russian: '#2E7D4A',
  Cuman: '#82552F',
  Croatian: '#8C528A',
  Serbian: '#9E4B42',
  Bulgarian: '#6D7A3C',
  Turkish: '#21857A',
  'Egyptian-Arab': '#227D58',
  Berber: '#B0702D',
  'Berber-Arab': '#8C7235',
  Irish: '#2D8A4E',
  Scottish: '#306499',
  Welsh: '#4B8A3B',
  Northman: '#667582',
  Riverman: '#336BA3',
  Valeman: '#6092C4',
  Ironborn: '#3A434B',
  Westerman: '#B8332A',
  Crownlander: '#9C7228',
  Reachman: '#3D8C4D',
  Stormlander: '#C99F2B',
  Dornish: '#C95F28',
  'Free Folk': '#7294A3',
};

const RICH_PALETTE = [
  '#B8332A', '#2B5C9E', '#D49226', '#2D8A4E', '#7C4D94', '#1E7A5F',
  '#C45232', '#3A7D96', '#993875', '#6E8538', '#C96828', '#3F6EA8',
  '#8C5532', '#2C8A78', '#A67A28', '#82286C', '#4A8A45', '#B8425E',
  '#2E6E8A', '#AD5E2A', '#60529E', '#9C7B28', '#348262', '#BA3E3E',
];

function hashColor(key: string): string {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return RICH_PALETTE[(hash >>> 0) % RICH_PALETTE.length];
}

// Shift hue/brightness distinctly for individual county views vs subtle inner shading
function adjustHex(hex: string, key: string, strength: number): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 37 + key.charCodeAt(i)) >>> 0;
  }
  const rShift = (((hash % 7) - 3) * strength) | 0;
  const gShift = ((((hash >> 3) % 7) - 3) * strength) | 0;
  const bShift = ((((hash >> 6) % 7) - 3) * strength) | 0;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(22, Math.min(242, parseInt(clean.slice(0, 2), 16) + rShift));
  const g = Math.max(22, Math.min(242, parseInt(clean.slice(2, 4), 16) + gShift));
  const b = Math.max(22, Math.min(242, parseInt(clean.slice(4, 6), 16) + bShift));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

const SHARED_PROJECTION = createAtlasProjection();

let cachedStaticGeo: {
  landPath: string;
  graticulePath: string;
  riverPaths: string[];
  mountainNodes: { x: number; y: number }[];
} | null = null;

function getStaticGeography() {
  if (cachedStaticGeo) return cachedStaticGeo;
  const pathGen = geoPath(SHARED_PROJECTION);
  const topology = landAtlasRaw as unknown as Topology<{ land: GeometryCollection }>;
  const landGeo = feature(topology, topology.objects.land);
  const landD = pathGen(landGeo) || '';
  const gratD = pathGen(geoGraticule10()) || '';

  const riversD = HISTORICAL_RIVERS.map((pts) => {
    const projected = pts
      .map((ll) => SHARED_PROJECTION(ll))
      .filter((p): p is [number, number] => Boolean(p));
    if (projected.length < 2) return '';
    return `M ${projected.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`;
  });

  const mtnNodes: { x: number; y: number }[] = [];
  for (const range of MOUNTAIN_RANGES) {
    for (const ll of range.peaks) {
      const pt = SHARED_PROJECTION(ll);
      if (pt) mtnNodes.push({ x: pt[0], y: pt[1] });
    }
  }

  cachedStaticGeo = {
    landPath: landD,
    graticulePath: gratD,
    riverPaths: riversD,
    mountainNodes: mtnNodes,
  };
  return cachedStaticGeo;
}

const WESTEROS_RIVER_PATHS = WESTEROS_RIVERS.map((pts) =>
  pts.length < 2 ? '' : `M ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`
);

interface AtlasBundle {
  atlas: AtlasGeometry;
  duchyCountMap: Record<string, number>;
  sameDuchyEdges: SharedBorderEdge[];
  duchyOuterEdges: SharedBorderEdge[];
  empireOuterEdges: SharedBorderEdge[];
}

const atlasBundleCache = new Map<string, AtlasBundle>();

function getCachedAtlasBundle(counties: Record<string, County>, isWesteros: boolean): AtlasBundle {
  const keys = Object.keys(counties);
  const sig = `${isWesteros ? 'ws_' : 'eu_'}${keys.length}_${keys[0] || ''}_${keys[keys.length - 1] || ''}`;
  const hit = atlasBundleCache.get(sig);
  if (hit) return hit;

  const atlas = buildAtlasGeometry(counties, isWesteros ? WESTEROS_PROJECTION : SHARED_PROJECTION);
  const duchyCountMap: Record<string, number> = {};
  for (const c of Object.values(counties)) {
    duchyCountMap[c.duchyId] = (duchyCountMap[c.duchyId] || 0) + 1;
  }
  const sameDuchyEdges: SharedBorderEdge[] = [];
  const duchyOuterEdges: SharedBorderEdge[] = [];
  const empireOuterEdges: SharedBorderEdge[] = [];
  for (const e of atlas.sharedEdges) {
    if (e.sameDuchy) sameDuchyEdges.push(e);
    else if (e.sameKingdom) duchyOuterEdges.push(e);
    if (!e.sameEmpire) empireOuterEdges.push(e);
  }

  const bundle: AtlasBundle = {
    atlas,
    duchyCountMap,
    sameDuchyEdges,
    duchyOuterEdges,
    empireOuterEdges,
  };
  atlasBundleCache.set(sig, bundle);
  return bundle;
}

const RealmMapInner: React.FC<RealmMapProps> = ({
  state,
  mapMode,
  onChangeMapMode,
  selectedCountyId,
  onSelectCounty,
  onOrderArmyMove,
  isStartPicker = false,
  highlightTier = 'kingdom',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewportGroupRef = useRef<SVGGElement | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{
    clientX: number;
    clientY: number;
    origPanX: number;
    origPanY: number;
    pinchDist: number;
    origZoom: number;
    anchorWorldX: number;
    anchorWorldY: number;
  } | null>(null);
  const didDragRef = useRef(false);
  const isDraggingRef = useRef(false);
  const capturedPointerIdRef = useRef<number | null>(null);
  const rafTransformRef = useRef<number | null>(null);
  const commitTimerRef = useRef<number | null>(null);

  const [zoom, setZoom] = useState(1.06);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const viewRef = useRef({ zoom: 1.06, panX: 0, panY: 0 });
  const containerSizeRef = useRef({ width: 1000, height: 620 });
  const [containerMeasured, setContainerMeasured] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const didInitFrameRef = useRef(false);
  const [hoveredCountyId, setHoveredCountyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [overviewTab, setOverviewTab] = useState<'religion' | 'culture' | 'legend'>(
    state.noFaithSystem ? 'culture' : 'religion'
  );
  const [highlightedTraitKey, setHighlightedTraitKey] = useState<{ kind: 'religion' | 'culture'; value: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [selectedPresetZoom, setSelectedPresetZoom] = useState<number>(2.1);

  const writeTransformDom = () => {
    const g = viewportGroupRef.current;
    if (!g) return;
    const { zoom: z, panX, panY } = viewRef.current;
    g.setAttribute(
      'transform',
      `translate(500, 310) translate(${panX.toFixed(1)}, ${panY.toFixed(1)}) scale(${z.toFixed(3)}) translate(-500, -310)`
    );
  };

  const scheduleTransformDom = () => {
    if (rafTransformRef.current !== null) return;
    rafTransformRef.current = window.requestAnimationFrame(() => {
      rafTransformRef.current = null;
      writeTransformDom();
    });
  };

  const applyTransformLive = (
    nextZoom: number,
    nextPanX: number,
    nextPanY: number,
    commitMode: 'immediate' | 'debounced' | 'none' = 'none'
  ) => {
    viewRef.current = { zoom: nextZoom, panX: nextPanX, panY: nextPanY };
    if (commitMode === 'immediate') {
      if (rafTransformRef.current !== null) {
        window.cancelAnimationFrame(rafTransformRef.current);
        rafTransformRef.current = null;
      }
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
        commitTimerRef.current = null;
      }
      writeTransformDom();
      setZoom(nextZoom);
      setPan({ x: nextPanX, y: nextPanY });
      return;
    }

    scheduleTransformDom();

    if (commitMode === 'debounced') {
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
      }
      commitTimerRef.current = window.setTimeout(() => {
        commitTimerRef.current = null;
        const v = viewRef.current;
        setZoom(v.zoom);
        setPan({ x: v.panX, y: v.panY });
      }, 160);
    }
  };

  useEffect(() => {
    writeTransformDom();
    return () => {
      if (commitTimerRef.current !== null) {
        window.clearTimeout(commitTimerRef.current);
      }
      if (rafTransformRef.current !== null) {
        window.cancelAnimationFrame(rafTransformRef.current);
      }
    };
  }, []);

  // Track exact rendered map container dimensions so xMidYMid slice panning & zooming stay 1:1
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = (w: number, h: number) => {
      if (w < 10 || h < 10) return;
      containerSizeRef.current = { width: w, height: h };
      setIsPortrait(h > w * 1.05);
      setContainerMeasured(true);
      writeTransformDom();
    };
    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const isWesteros = state.eraId === 'agot';
  const projection = isWesteros ? WESTEROS_PROJECTION : SHARED_PROJECTION;
  const eurasiaGeo = getStaticGeography();
  const landPath = isWesteros ? WESTEROS_LAND_PATH : eurasiaGeo.landPath;
  const graticulePath = eurasiaGeo.graticulePath;
  const riverPaths = isWesteros ? WESTEROS_RIVER_PATHS : eurasiaGeo.riverPaths;
  const mountainNodes = isWesteros ? WESTEROS_MOUNTAINS : eurasiaGeo.mountainNodes;
  const regionPresets = isWesteros ? WESTEROS_REGION_PRESETS : MAP_REGION_PRESETS;
  const clipPathId = isWesteros ? 'exact-westeros-land-clip' : 'exact-eurasia-land-clip';

  const { atlas, duchyCountMap, sameDuchyEdges, duchyOuterEdges, empireOuterEdges } = useMemo(
    () => getCachedAtlasBundle(state.counties, isWesteros),
    [state.counties, isWesteros]
  );

  // Batch inner county & outer frontier borders into single <path> elements to cut ~370 SVG DOM nodes
  const sameDuchyJoinedD = useMemo(() => sameDuchyEdges.map((e) => e.pathD).join(' '), [sameDuchyEdges]);
  const frontierJoinedD = useMemo(() => atlas.frontierEdges.join(' '), [atlas.frontierEdges]);

  // Memoize county array once to avoid repeated Object.values scans on every render/tick
  const countiesList = useMemo(() => Object.values(state.counties), [state.counties]);

  // Precompute top-liege map only when counties or characters change (not on army-only day ticks)
  const topLiegeByCounty = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of countiesList) {
      map[c.id] = getTopLiegeId(state, c.holderId);
    }
    return map;
  }, [countiesList, state.characters]);

  // Sovereign realm centroids for Realm mode labels
  const realmCentroids = useMemo(() => {
    const accum: Record<string, { name: string; sx: number; sy: number; count: number }> = {};
    for (const c of countiesList) {
      const geo = atlas.counties[c.id];
      if (!geo) continue;
      const topId = topLiegeByCounty[c.id];
      const topChar = state.characters[topId];
      if (!accum[topId]) {
        accum[topId] = {
          name: (topChar?.primaryTitle || c.deJureKingdom)
            .replace(/^(Kingdom|Empire|Caliphate|Sultanate|Emirate|Sheikhdom|Shahdom|Satrapy|Marzbanate|Duchy|County) of\s+/i, '')
            .toUpperCase(),
          sx: 0,
          sy: 0,
          count: 0,
        };
      }
      accum[topId].sx += geo.capXY[0];
      accum[topId].sy += geo.capXY[1];
      accum[topId].count += 1;
    }
    return Object.entries(accum)
      .filter(([, d]) => d.count >= 2)
      .map(([id, d]) => ({
        id,
        name: d.name,
        x: d.sx / d.count,
        y: d.sy / d.count,
        countyCount: d.count,
      }));
  }, [countiesList, state.characters, atlas.counties, topLiegeByCounty]);

  // Cultural & Religious breakdown across all counties
  const { religionBreakdown, cultureBreakdown, totalCounties } = useMemo(() => {
    const relMap: Record<string, number> = {};
    const culMap: Record<string, number> = {};
    for (const c of countiesList) {
      relMap[c.faith] = (relMap[c.faith] || 0) + 1;
      culMap[c.culture] = (culMap[c.culture] || 0) + 1;
    }
    const relList = Object.entries(relMap)
      .map(([name, count]) => ({ name, count, color: FAITH_COLORS[name] || hashColor(name) }))
      .sort((a, b) => b.count - a.count);
    const culList = Object.entries(culMap)
      .map(([name, count]) => ({ name, count, color: CULTURE_COLORS[name] || hashColor(name) }))
      .sort((a, b) => b.count - a.count);
    return { religionBreakdown: relList, cultureBreakdown: culList, totalCounties: countiesList.length || 1 };
  }, [countiesList]);

  // Precompute dynamic hierarchy counts for Map Key legend (stays accurate across timelines)
  const hierarchyCounts = useMemo(() => {
    const empires = new Set<string>();
    const kingdoms = new Set<string>();
    const duchies = new Set<string>();
    for (const c of countiesList) {
      empires.add(c.deJureEmpireId);
      kingdoms.add(c.deJureKingdomId);
      duchies.add(c.duchyId);
    }
    return {
      empires: empires.size,
      kingdoms: kingdoms.size,
      duchies: duchies.size,
      counties: countiesList.length,
    };
  }, [countiesList]);

  // Precompute kingdom/sovereign border edges so they are not filtered on every render
  const kingdomEdges = useMemo(
    () =>
      atlas.sharedEdges.filter(
        (e) => (!e.sameKingdom && e.sameEmpire) || topLiegeByCounty[e.aId] !== topLiegeByCounty[e.bId]
      ),
    [atlas.sharedEdges, topLiegeByCounty]
  );

  // Precompute plague lookup Set to avoid O(n*m) array .includes scans per frame
  const plagueCountySet = useMemo(
    () => new Set(state.plague?.countyIds || []),
    [state.plague?.countyIds]
  );

  // Auto-switch Overview tab when user clicks Religion or Culture lens (closing conflicting popovers)
  useEffect(() => {
    if (mapMode === 'religion' && !state.noFaithSystem) {
      setOverviewTab('religion');
      setOverviewOpen(true);
      setMenuOpen(false);
      setControlsOpen(false);
    } else if (mapMode === 'culture') {
      setOverviewTab('culture');
      setOverviewOpen(true);
      setMenuOpen(false);
      setControlsOpen(false);
    }
  }, [mapMode, state.noFaithSystem]);

  useEffect(() => {
    if (state.noFaithSystem && overviewTab === 'religion') {
      setOverviewTab('culture');
      setHighlightedTraitKey(null);
    }
  }, [state.noFaithSystem, overviewTab]);

  const getMinZoom = () => {
    // Keep the landmass filling the viewport comfortably so no half-blank ocean gap appears
    const { width, height } = containerSizeRef.current;
    return height > width * 1.05 ? 0.92 : 0.96;
  };

  const clampPan = (px: number, py: number, z: number) => {
    // Keep Europe/Mediterranean/Persia reachable while preventing empty half-screen sea voids
    const { width, height } = containerSizeRef.current;
    const coverScale = Math.max(width / 1000, height / 620) || 1;
    const visW = width / coverScale;
    const visH = height / coverScale;
    const maxPanX = Math.max(0, (1000 * z - visW) * 0.5 + 90);
    const maxPanY = Math.max(0, (620 * z - visH) * 0.5 + 70);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, px)),
      y: Math.max(-maxPanY, Math.min(maxPanY, py)),
    };
  };

  const zoomAtOffset = (nextZoomRaw: number, ox: number, oy: number, commitMode: 'immediate' | 'debounced' = 'immediate') => {
    const { zoom: prevZ, panX: prevPanX, panY: prevPanY } = viewRef.current;
    const { width, height } = containerSizeRef.current;
    const coverScale = Math.max(width / 1000, height / 620) || 1;
    const minZ = getMinZoom();
    const nextZ = Math.max(minZ, Math.min(8.0, Number(nextZoomRaw.toFixed(3))));
    const svgRelX = (ox / coverScale - prevPanX) / prevZ;
    const svgRelY = (oy / coverScale - prevPanY) / prevZ;
    const clamped = clampPan(
      ox / coverScale - svgRelX * nextZ,
      oy / coverScale - svgRelY * nextZ,
      nextZ
    );
    applyTransformLive(nextZ, clamped.x, clamped.y, commitMode);
  };

  // Non-passive wheel listener so scrolling zooms smoothly up to 8.0x without scrolling the page
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const ox = e.clientX - rect.left - rect.width * 0.5;
      const oy = e.clientY - rect.top - rect.height * 0.5;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomAtOffset(viewRef.current.zoom * factor, ox, oy, 'debounced');
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const focusOnCoords = (xy: [number, number], targetZoom = 3.2) => {
    const z = Math.max(getMinZoom(), Math.min(8.0, targetZoom));
    const clamped = clampPan((500 - xy[0]) * z, (310 - xy[1]) * z, z);
    applyTransformLive(z, clamped.x, clamped.y, 'immediate');
  };

  const focusOnLonLat = (lonLat: [number, number], targetZoom: number) => {
    const pt = projection(lonLat) as [number, number] | null;
    if (pt) focusOnCoords(pt, targetZoom);
  };

  // Compute the player's territory & immediate neighboring county set for Territory Focus Mode
  const { focusCountySet, focusBounds } = useMemo(() => {
    const core = new Set<string>();
    const withNeighbors = new Set<string>();
    if (isStartPicker && selectedCountyId && state.counties[selectedCountyId]) {
      const sel = state.counties[selectedCountyId];
      for (const c of countiesList) {
        if (c.duchyId === sel.duchyId) {
          core.add(c.id);
          withNeighbors.add(c.id);
          for (const nid of c.neighbors) withNeighbors.add(nid);
        }
      }
    } else {
      const playerTopId = getTopLiegeId(state, state.playerId);
      for (const c of countiesList) {
        const isOwned = topLiegeByCounty[c.id] === playerTopId || c.holderId === state.playerId;
        if (isOwned) {
          core.add(c.id);
          withNeighbors.add(c.id);
          for (const nid of c.neighbors) withNeighbors.add(nid);
        }
      }
      if (core.size === 0 && selectedCountyId && state.counties[selectedCountyId]) {
        core.add(selectedCountyId);
        withNeighbors.add(selectedCountyId);
        for (const nid of state.counties[selectedCountyId].neighbors) withNeighbors.add(nid);
      }
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const refIds = core.size > 0 ? Array.from(core) : Array.from(withNeighbors);
    for (const id of refIds) {
      const geo = atlas.counties[id];
      if (!geo) continue;
      const [x, y] = geo.capXY;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (!Number.isFinite(minX)) {
      return { focusCountySet: withNeighbors, focusBounds: null as null | { cx: number; cy: number; w: number; h: number } };
    }
    return {
      focusCountySet: withNeighbors,
      focusBounds: {
        cx: (minX + maxX) * 0.5,
        cy: (minY + maxY) * 0.5,
        w: Math.max(95, maxX - minX + 120),
        h: Math.max(95, maxY - minY + 120),
      },
    };
  }, [countiesList, state.counties, state.playerId, isStartPicker, selectedCountyId, topLiegeByCounty, atlas.counties]);

  const zoomToFocusTerritory = () => {
    if (!focusBounds) {
      const cap = state.characters[state.playerId]?.capitalCountyId;
      if (cap && atlas.counties[cap]) focusOnCoords(atlas.counties[cap].capXY, 2.2);
      return;
    }
    const { width, height } = containerSizeRef.current;
    const coverScale = Math.max(width / 1000, height / 620) || 1;
    const visW = width / coverScale;
    const visH = height / coverScale;
    const fitZ = Math.min(visW / focusBounds.w, visH / focusBounds.h);
    const targetZ = Math.max(1.25, Math.min(3.8, Number(fitZ.toFixed(2))));
    focusOnCoords([focusBounds.cx, focusBounds.cy], targetZ);
  };

  // Re-frame cleanly when switching eras inside the start picker (e.g. Eurasia <-> Westeros)
  const prevEraRef = useRef(state.eraId);
  useEffect(() => {
    if (prevEraRef.current !== state.eraId) {
      prevEraRef.current = state.eraId;
      didInitFrameRef.current = false;
    }
  }, [state.eraId]);

  // Smart initial camera framing once real container dimensions are measured
  useEffect(() => {
    if (!containerMeasured || didInitFrameRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    didInitFrameRef.current = true;
    const portraitNow = rect.height > rect.width * 1.05;
    if (isWesteros) {
      const z = portraitNow ? 1.02 : 1.06;
      const clamped = clampPan((500 - 495) * z, (310 - 315) * z, z);
      applyTransformLive(z, clamped.x, clamped.y, 'immediate');
      return;
    }
    if (!portraitNow) {
      applyTransformLive(1.06, 0, 0, 'immediate');
      return;
    }
    if (isStartPicker) {
      // Frame Western/Central Europe & Mediterranean edge-to-edge on portrait screens
      const euPt = projection([11, 46.5]) as [number, number] | null;
      if (euPt) {
        const z = 1.05;
        const clamped = clampPan((500 - euPt[0]) * z, (310 - euPt[1]) * z, z);
        applyTransformLive(z, clamped.x, clamped.y, 'immediate');
      } else {
        applyTransformLive(1.0, 0, 0, 'immediate');
      }
      return;
    }
    // In-game portrait: immediately zoom cleanly into player's territory & neighbors
    zoomToFocusTerritory();
  }, [containerMeasured, isPortrait, isStartPicker, isWesteros, state.eraId]);

  const applyPresetZoom = (preset: number) => {
    setSelectedPresetZoom(preset);
    if (preset <= 1.08) {
      if (isWesteros) {
        const z = isPortrait ? Math.max(getMinZoom(), 1.02) : 1.06;
        const clamped = clampPan((500 - 495) * z, (310 - 315) * z, z);
        applyTransformLive(z, clamped.x, clamped.y, 'immediate');
        return;
      }
      if (isPortrait) {
        const euPt = projection([11, 46.5]) as [number, number] | null;
        if (euPt) {
          const z = Math.max(getMinZoom(), 1.0);
          const clamped = clampPan((500 - euPt[0]) * z, (310 - euPt[1]) * z, z);
          applyTransformLive(z, clamped.x, clamped.y, 'immediate');
          return;
        }
      }
      applyTransformLive(1.06, 0, 0, 'immediate');
      return;
    }
    const anchorCounty =
      (selectedCountyId && atlas.counties[selectedCountyId]?.capXY) ||
      (state.characters[state.playerId]?.capitalCountyId &&
        atlas.counties[state.characters[state.playerId].capitalCountyId!]?.capXY) ||
      (focusBounds ? ([focusBounds.cx, focusBounds.cy] as [number, number]) : null) ||
      ([500, 310] as [number, number]);
    focusOnCoords(anchorCounty, preset);
  };

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return countiesList
      .filter((c) => {
        const holder = state.characters[c.holderId];
        return (
          c.name.toLowerCase().includes(q) ||
          c.duchyName.toLowerCase().includes(q) ||
          c.deJureKingdom.toLowerCase().includes(q) ||
          c.deJureEmpireName.toLowerCase().includes(q) ||
          c.faith.toLowerCase().includes(q) ||
          c.culture.toLowerCase().includes(q) ||
          (holder && holder.firstName.toLowerCase().includes(q))
        );
      })
      .slice(0, 8);
  }, [searchQuery, countiesList, state.characters]);

  const playerArmy = useMemo(
    () => Object.values(state.armies).find((a) => a.ownerId === state.playerId),
    [state.armies, state.playerId]
  );
  const raisedNeighborSet = useMemo(() => {
    if (!playerArmy?.isRaised) return new Set<string>();
    const c = state.counties[playerArmy.countyId];
    return new Set(c ? c.neighbors : []);
  }, [playerArmy?.isRaised, playerArmy?.countyId, state.counties]);

  const selectedCountyObj = selectedCountyId ? state.counties[selectedCountyId] : null;
  const hoveredCountyObj = hoveredCountyId ? state.counties[hoveredCountyId] : null;
  const selectedTopLiegeId = selectedCountyObj ? topLiegeByCounty[selectedCountyObj.id] : null;

  const isCountyInHighlightedTier = (county: County): boolean => {
    if (!selectedCountyObj) return false;
    if (!isStartPicker) return county.id === selectedCountyObj.id || county.duchyId === selectedCountyObj.duchyId;
    if (highlightTier === 'county') return county.id === selectedCountyObj.id;
    if (highlightTier === 'duchy') return county.duchyId === selectedCountyObj.duchyId;
    if (highlightTier === 'kingdom') return county.deJureKingdomId === selectedCountyObj.deJureKingdomId;
    return topLiegeByCounty[county.id] === selectedTopLiegeId || county.deJureEmpireId === selectedCountyObj.deJureEmpireId;
  };

  const getCountyFill = (county: County): string => {
    if (mapMode === 'county') {
      return adjustHex(hashColor(county.id), county.id + '_c', 11);
    }
    if (mapMode === 'duchy') {
      return adjustHex(hashColor(county.duchyId), county.id, 4);
    }
    if (mapMode === 'kingdom') {
      const base = KINGDOM_COLORS[county.deJureKingdomId] || hashColor(county.deJureKingdomId);
      return adjustHex(base, county.duchyId, 3);
    }
    if (mapMode === 'empire') {
      const base = EMPIRE_COLORS[county.deJureEmpireId] || hashColor(county.deJureEmpireId);
      return adjustHex(base, county.deJureKingdomId, 3);
    }
    if (mapMode === 'realm') {
      const topId = topLiegeByCounty[county.id];
      const topChar = state.characters[topId];
      const dyn = topChar ? state.dynasties[topChar.dynastyId] : null;
      const base = dyn?.color || hashColor(topId);
      return adjustHex(base, county.id, 4);
    }
    if (mapMode === 'trade') {
      const comm = TRADE_COMMODITIES[getCountyTradeCommodity(county)];
      return adjustHex(comm.color, county.id, 3);
    }
    if (mapMode === 'religion') {
      return FAITH_COLORS[county.faith] || hashColor(county.faith);
    }
    if (mapMode === 'culture') {
      return CULTURE_COLORS[county.culture] || hashColor(county.culture);
    }
    if (mapMode === 'development') {
      return county.development >= 26
        ? '#E0A824'
        : county.development >= 20
        ? '#9BBE3B'
        : county.development >= 14
        ? '#3E946B'
        : county.development >= 9
        ? '#3B6F85'
        : '#594C42';
    }
    return county.control >= 90 ? '#2D8A4E' : county.control >= 75 ? '#D49828' : '#B8332A';
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    didDragRef.current = false;
    isDraggingRef.current = true;

    const { width, height } = containerSizeRef.current;
    const coverScale = Math.max(width / 1000, height / 620) || 1;
    const rect = containerRef.current?.getBoundingClientRect();

    const pts = Array.from(pointersRef.current.values());
    if (pts.length === 1) {
      dragOriginRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        origPanX: viewRef.current.panX,
        origPanY: viewRef.current.panY,
        pinchDist: 0,
        origZoom: viewRef.current.zoom,
        anchorWorldX: 500,
        anchorWorldY: 310,
      };
    } else if (pts.length === 2) {
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const ox = rect ? midX - rect.left - rect.width * 0.5 : 0;
      const oy = rect ? midY - rect.top - rect.height * 0.5 : 0;
      const { zoom: z, panX, panY } = viewRef.current;
      dragOriginRef.current = {
        clientX: midX,
        clientY: midY,
        origPanX: panX,
        origPanY: panY,
        pinchDist: dist,
        origZoom: z,
        anchorWorldX: (ox / coverScale - panX) / z + 500,
        anchorWorldY: (oy / coverScale - panY) / z + 310,
      };
      if (svgRef.current) svgRef.current.style.cursor = 'grabbing';
      didDragRef.current = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointersRef.current.has(e.pointerId) || !dragOriginRef.current) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const { width, height } = containerSizeRef.current;
    const coverScale = Math.max(width / 1000, height / 620) || 1;
    const cssToSvg = 1 / coverScale;

    const pts = Array.from(pointersRef.current.values());
    if (pts.length >= 2 && dragOriginRef.current.pinchDist > 0) {
      if (!didDragRef.current) {
        didDragRef.current = true;
        if (svgRef.current) svgRef.current.style.cursor = 'grabbing';
      }
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const nextZ = Number(
        Math.max(getMinZoom(), Math.min(8.0, dragOriginRef.current.origZoom * (dist / dragOriginRef.current.pinchDist))).toFixed(3)
      );
      const rect = containerRef.current?.getBoundingClientRect();
      const ox = rect ? midX - rect.left - rect.width * 0.5 : 0;
      const oy = rect ? midY - rect.top - rect.height * 0.5 : 0;
      const clamped = clampPan(
        ox / coverScale - nextZ * (dragOriginRef.current.anchorWorldX - 500),
        oy / coverScale - nextZ * (dragOriginRef.current.anchorWorldY - 310),
        nextZ
      );
      applyTransformLive(nextZ, clamped.x, clamped.y, 'none');
      return;
    }

    const dxPx = e.clientX - dragOriginRef.current.clientX;
    const dyPx = e.clientY - dragOriginRef.current.clientY;
    if (!didDragRef.current && Math.hypot(dxPx, dyPx) > 4.5) {
      didDragRef.current = true;
      if (svgRef.current) {
        svgRef.current.style.cursor = 'grabbing';
        try {
          svgRef.current.setPointerCapture(e.pointerId);
          capturedPointerIdRef.current = e.pointerId;
        } catch {
          // Ignore browsers that disallow capture on synthetic pointers
        }
      }
    }
    if (didDragRef.current) {
      const dxSvg = dxPx * cssToSvg;
      const dySvg = dyPx * cssToSvg;
      const clamped = clampPan(
        dragOriginRef.current.origPanX + dxSvg,
        dragOriginRef.current.origPanY + dySvg,
        viewRef.current.zoom
      );
      applyTransformLive(viewRef.current.zoom, clamped.x, clamped.y, 'none');
    }
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (capturedPointerIdRef.current === e.pointerId && svgRef.current) {
      try {
        svgRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // Already released
      }
      capturedPointerIdRef.current = null;
    }

    const remaining = Array.from(pointersRef.current.values());
    if (remaining.length === 1) {
      dragOriginRef.current = {
        clientX: remaining[0].x,
        clientY: remaining[0].y,
        origPanX: viewRef.current.panX,
        origPanY: viewRef.current.panY,
        pinchDist: 0,
        origZoom: viewRef.current.zoom,
        anchorWorldX: 500,
        anchorWorldY: 310,
      };
      return;
    }

    if (remaining.length === 0) {
      const hadDragged = didDragRef.current;
      dragOriginRef.current = null;
      isDraggingRef.current = false;
      if (svgRef.current) svgRef.current.style.cursor = 'grab';
      if (hadDragged) {
        applyTransformLive(viewRef.current.zoom, viewRef.current.panX, viewRef.current.panY, 'immediate');
        window.setTimeout(() => {
          didDragRef.current = false;
        }, 30);
      } else {
        didDragRef.current = false;
      }
    }
  };

  const handleCountyClick = (countyId: string) => {
    if (didDragRef.current) return;
    onSelectCounty(countyId);
  };

  const invZoom = 1 / Math.pow(zoom, 0.72);
  const borderScale = 1 / Math.pow(zoom, 0.58);

  const showAllCountyLabels =
    zoom >= 1.95 ||
    (mapMode === 'county' && zoom >= 1.2) ||
    (isStartPicker && highlightTier === 'county' && zoom >= 1.25);

  const modeList: MapMode[] = state.noFaithSystem
    ? ['realm', 'empire', 'kingdom', 'duchy', 'county', 'trade', 'culture', 'development', 'control']
    : ['realm', 'empire', 'kingdom', 'duchy', 'county', 'trade', 'religion', 'culture', 'development', 'control'];

  // Dynamic border contrast settings depending on active MapMode
  const countyBorderWidth = (mapMode === 'county' ? 1.25 : 0.7) * borderScale;
  const countyBorderOpacity = mapMode === 'county' ? 0.88 : mapMode === 'duchy' ? 0.42 : zoom >= 1.3 ? 0.52 : 0.35;
  const duchyBorderWidth = (mapMode === 'duchy' ? 2.9 : mapMode === 'county' ? 2.35 : 1.95) * borderScale;
  const kingdomBorderWidth = (mapMode === 'kingdom' ? 3.2 : 2.4) * borderScale;
  const empireBorderWidth = (mapMode === 'empire' ? 3.9 : 2.85) * borderScale;

  // Compute regional labels to show based on MapMode & Zoom
  const macroLabels = useMemo(() => {
    if (showAllCountyLabels) return [];
    if (mapMode === 'empire') {
      return zoom >= 2.1 ? atlas.kingdomCentroids : atlas.empireCentroids;
    }
    if (mapMode === 'kingdom') {
      return zoom >= 1.8 ? atlas.duchyCentroids : atlas.kingdomCentroids;
    }
    if (mapMode === 'duchy') {
      return atlas.duchyCentroids;
    }
    if (mapMode === 'realm') {
      return zoom >= 1.6 ? atlas.duchyCentroids : realmCentroids;
    }
    return zoom >= 1.55 ? atlas.duchyCentroids : atlas.kingdomCentroids;
  }, [showAllCountyLabels, mapMode, zoom, atlas, realmCentroids]);

  return (
    <div
      ref={containerRef}
      style={{ touchAction: 'none', overscrollBehavior: 'contain' }}
      className="relative w-full h-full min-h-[340px] rounded-2xl overflow-hidden border-2 border-[#7A5328] bg-[radial-gradient(circle_at_44%_46%,#6B8B8F_0%,#4F6D72_55%,#354C52_100%)] shadow-2xl select-none"
    >
      {/* Top-Left Collapsible Map Menu Toggle (Keeps map unobstructed!) */}
      <div className="absolute top-2 left-2 z-20 flex flex-col gap-1.5 max-w-[calc(100%-16px)]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => {
              setMenuOpen((v) => {
                const next = !v;
                if (next) {
                  setControlsOpen(false);
                  setOverviewOpen(false);
                }
                return next;
              });
            }}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer shadow-lg transition-colors ${
              menuOpen
                ? 'bg-[#D6A844] border-[#F4DB96] text-[#18100A]'
                : 'bg-[#1A110B]/92 border-[#8D6838] text-[#FBF4E2] hover:bg-[#2B1D13]'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span className="capitalize">{mapMode}</span>
            {menuOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
          </button>

          {highlightedTraitKey && !menuOpen && !controlsOpen && !overviewOpen && (
            <button
              onClick={() => setHighlightedTraitKey(null)}
              className="px-2 py-1.5 rounded-lg border border-[#DFBE6F] bg-[#1A110B]/90 text-[11px] font-semibold text-[#DFBE6F] flex items-center gap-1 cursor-pointer shadow max-w-[180px]"
            >
              <span className="wrap-cell leading-tight">{highlightedTraitKey.value}</span>
              <X className="w-3 h-3 shrink-0" />
            </button>
          )}
        </div>

        {menuOpen && (
          <div className="w-[min(18rem,calc(100vw-2.25rem))] max-h-[calc(100%-3rem)] overflow-y-auto rounded-xl bg-[#1A110B]/96 border border-[#C89B3C] shadow-2xl p-2.5 space-y-2.5 text-[#FBF4E2]">
            {/* Map Modes Grid */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFBE6F]">Map Mode</div>
              <div className="grid grid-cols-2 gap-1">
                {modeList.map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setHighlightedTraitKey(null);
                      onChangeMapMode(mode);
                      setMenuOpen(false);
                    }}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md capitalize transition-colors cursor-pointer ${
                      mapMode === mode
                        ? 'bg-[#D6A844] text-[#18100A] font-bold'
                        : 'bg-[#25180F] text-[#EFE1C6] hover:bg-[#352317] border border-[#3D291A]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <div className="flex items-center bg-[#25180F] border border-[#6E4F2C] rounded-lg px-2 py-1 text-xs text-[#FBF4E2]">
                <Search className="w-3.5 h-3.5 text-[#DFBE6F] shrink-0 mr-1.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={state.noFaithSystem ? 'Find castle, house, culture...' : 'Find county, duchy, faith...'}
                  className="bg-transparent w-full text-xs text-[#FBF4E2] placeholder-[#A89271] focus:outline-none"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="text-[#CBB794] hover:text-[#FBF4E2] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {searchMatches.length > 0 && (
                <div className="absolute left-0 top-full mt-1 w-full max-h-48 overflow-y-auto rounded-lg bg-[#1C120B] border border-[#DFBE6F] shadow-2xl z-30">
                  {searchMatches.map((m) => {
                    const g = atlas.counties[m.id];
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          onSelectCounty(m.id);
                          if (g) focusOnCoords(g.capXY, 3.6);
                          setSearchQuery('');
                          setMenuOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-[#352317] border-b border-[#3D291A] last:border-b-0 cursor-pointer"
                      >
                        <div className="font-bold text-[#FBF4E2]">{m.name}</div>
                        <div className="text-[10px] text-[#DFBE6F]">
                          {m.duchyName} · {m.culture}{state.noFaithSystem ? '' : ` · ${m.faith}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Region Jumps */}
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#DFBE6F]">Jump to Region</div>
              <div className="flex flex-wrap gap-1">
                {regionPresets.map((reg) => (
                  <button
                    key={reg.id}
                    onClick={() => {
                      focusOnLonLat(reg.centerLonLat, reg.zoom);
                      setMenuOpen(false);
                    }}
                    className="px-2 py-0.5 text-[10px] font-medium bg-[#25180F] text-[#EFE1C6] border border-[#3D291A] hover:text-[#18100A] hover:bg-[#DFBE6F] rounded transition-colors cursor-pointer"
                  >
                    {reg.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Overview Drawer Button */}
            <button
              onClick={() => {
                setOverviewOpen(true);
                setMenuOpen(false);
                setControlsOpen(false);
              }}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#8D6838] bg-[#25180F] hover:bg-[#352317] text-[11px] font-semibold text-[#DFBE6F] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="wrap-cell">
                {state.noFaithSystem ? 'Cultures & Map Key' : 'Religions, Cultures & Map Key'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Top-Right Compact Focus, Preset Zoom & Zoom Toggle */}
      <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              const next = !focusMode;
              setFocusMode(next);
              setMenuOpen(false);
              setControlsOpen(false);
              if (next) zoomToFocusTerritory();
              else applyPresetZoom(1.0);
            }}
            className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 shadow-lg cursor-pointer transition-colors ${
              focusMode
                ? 'bg-[#D6A844] border-[#F4DB96] text-[#18100A]'
                : 'bg-[#1A110B]/92 border-[#8D6838] text-[#FBF4E2] hover:bg-[#2B1D13]'
            }`}
            title="Focus on your territory and neighbors"
            aria-label="Toggle Territory Focus Mode"
          >
            <Focus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Focus</span>
          </button>

          <button
            onClick={() => {
              setMenuOpen(false);
              setControlsOpen(false);
              applyPresetZoom(selectedPresetZoom);
            }}
            className="hidden min-[380px]:flex px-2 py-1.5 rounded-lg border border-[#8D6838] bg-[#1A110B]/92 hover:bg-[#2B1D13] text-[#DFBE6F] text-[11px] font-mono-num font-semibold items-center gap-1 shadow-lg cursor-pointer"
            title="Jump to selected preset zoom level"
            aria-label="Apply Selected Preset Zoom"
          >
            <Maximize2 className="w-3 h-3" />
            <span>{Math.round(selectedPresetZoom * 100)}%</span>
          </button>

          <button
            onClick={() => {
              setControlsOpen((v) => {
                const next = !v;
                if (next) {
                  setMenuOpen(false);
                  setOverviewOpen(false);
                }
                return next;
              });
            }}
            className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono-num font-semibold flex items-center gap-1 shadow-lg cursor-pointer ${
              controlsOpen
                ? 'bg-[#D6A844] border-[#F4DB96] text-[#18100A]'
                : 'bg-[#1A110B]/92 border-[#8D6838] text-[#DFBE6F] hover:bg-[#2B1D13]'
            }`}
            aria-label="Zoom & View Controls"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{Math.round(zoom * 100)}%</span>
          </button>
        </div>

        {controlsOpen && (
          <div className="flex flex-col items-stretch gap-1.5 bg-[#1A110B]/95 p-2 rounded-xl border border-[#8D6838] shadow-xl w-[min(11rem,calc(100vw-2rem))]">
            <div className="text-[9px] font-bold uppercase tracking-wider text-[#DFBE6F] px-0.5">
              1-Tap Preset Zoom
            </div>
            <div className="grid grid-cols-2 gap-1">
              {[
                { label: 'Atlas', z: isPortrait ? 1.0 : 1.06 },
                { label: 'Region', z: 1.55 },
                { label: 'Realm', z: 2.15 },
                { label: 'Close', z: 3.3 },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => {
                    applyPresetZoom(p.z);
                    setControlsOpen(false);
                  }}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold cursor-pointer border transition-colors ${
                    Math.abs(selectedPresetZoom - p.z) < 0.15
                      ? 'bg-[#D6A844] border-[#F4DB96] text-[#18100A]'
                      : 'bg-[#25180F] border-[#4B3420] text-[#EFE1C6] hover:bg-[#352317]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-1 pt-1 border-t border-[#4B3420]">
              <button
                onClick={() => zoomAtOffset(viewRef.current.zoom * 1.4, 0, 0, 'immediate')}
                className="flex-1 h-8 flex items-center justify-center rounded-lg text-[#EFE1C6] hover:bg-[#352317] cursor-pointer"
                aria-label="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => zoomAtOffset(viewRef.current.zoom / 1.4, 0, 0, 'immediate')}
                className="flex-1 h-8 flex items-center justify-center rounded-lg text-[#EFE1C6] hover:bg-[#352317] cursor-pointer"
                aria-label="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  zoomToFocusTerritory();
                  setFocusMode(true);
                  setControlsOpen(false);
                }}
                className="flex-1 h-8 flex items-center justify-center rounded-lg text-[#DFBE6F] hover:bg-[#352317] cursor-pointer"
                aria-label="Focus My Territory"
                title="Focus My Territory"
              >
                <Crosshair className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setFocusMode(false);
                  applyPresetZoom(1.0);
                  setControlsOpen(false);
                }}
                className="flex-1 h-8 flex items-center justify-center rounded-lg text-[#EFE1C6] hover:bg-[#352317] cursor-pointer"
                aria-label="Reset Map View"
                title="Reset Map View"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Cultural & Religious Overview Drawer (contained cleanly, never overlaps top bar or status pill) */}
      {overviewOpen && (
        <div className="absolute right-2 left-2 sm:left-auto bottom-11 z-30 sm:w-80 max-h-[min(320px,calc(100%-5.5rem))] flex flex-col rounded-xl bg-[#1A110B]/96 border border-[#C89B3C] shadow-2xl overflow-hidden text-[#FBF4E2]">
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#4B3420] bg-[#241810]">
            <div className="flex items-center gap-1">
              {!state.noFaithSystem && (
                <button
                  onClick={() => {
                    setOverviewTab('religion');
                    if (mapMode !== 'religion') onChangeMapMode('religion');
                  }}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    overviewTab === 'religion' ? 'bg-[#D6A844] text-[#18100A]' : 'text-[#DECBA9] hover:bg-[#352317]'
                  }`}
                >
                  Religions ({religionBreakdown.length})
                </button>
              )}
              <button
                onClick={() => {
                  setOverviewTab('culture');
                  if (mapMode !== 'culture') onChangeMapMode('culture');
                }}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  overviewTab === 'culture' ? 'bg-[#D6A844] text-[#18100A]' : 'text-[#DECBA9] hover:bg-[#352317]'
                }`}
              >
                Cultures ({cultureBreakdown.length})
              </button>
              <button
                onClick={() => setOverviewTab('legend')}
                className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                  overviewTab === 'legend' ? 'bg-[#D6A844] text-[#18100A]' : 'text-[#DECBA9] hover:bg-[#352317]'
                }`}
              >
                Map Key
              </button>
            </div>
            <button
              onClick={() => {
                setOverviewOpen(false);
                setHighlightedTraitKey(null);
              }}
              className="text-[#CBB794] hover:text-[#FBF4E2] p-1 cursor-pointer"
              aria-label="Close Overview"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-y-auto p-2.5 space-y-1.5 text-xs">
            {highlightedTraitKey && (
              <button
                onClick={() => setHighlightedTraitKey(null)}
                className="w-full px-2.5 py-1.5 rounded bg-[#352317] border border-[#DFBE6F] text-[11px] text-[#DFBE6F] font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>Filtering: {highlightedTraitKey.value}</span>
                <span>Clear</span>
              </button>
            )}

            {overviewTab === 'religion' &&
              religionBreakdown.map((item) => {
                const pct = Math.round((item.count / totalCounties) * 100);
                const isActive =
                  highlightedTraitKey?.kind === 'religion' && highlightedTraitKey.value === item.name;
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      if (mapMode !== 'religion') onChangeMapMode('religion');
                      setHighlightedTraitKey((prev) =>
                        prev?.kind === 'religion' && prev.value === item.name
                          ? null
                          : { kind: 'religion', value: item.name }
                      );
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                      isActive
                        ? 'bg-[#352317] border-[#DFBE6F]'
                        : 'bg-[#23170F] border-[#3D291A] hover:border-[#8D6838]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3 h-3 rounded-sm shrink-0 border border-[#FBF4E2]/40"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold text-[#FBF4E2] wrap-cell leading-snug">{item.name}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#DFBE6F] shrink-0">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1 bg-[#140D08] rounded overflow-hidden">
                      <div
                        className="h-full"
                        style={{ width: `${Math.max(4, pct)}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </button>
                );
              })}

            {overviewTab === 'culture' &&
              cultureBreakdown.map((item) => {
                const pct = Math.round((item.count / totalCounties) * 100);
                const isActive =
                  highlightedTraitKey?.kind === 'culture' && highlightedTraitKey.value === item.name;
                return (
                  <button
                    key={item.name}
                    onClick={() => {
                      if (mapMode !== 'culture') onChangeMapMode('culture');
                      setHighlightedTraitKey((prev) =>
                        prev?.kind === 'culture' && prev.value === item.name
                          ? null
                          : { kind: 'culture', value: item.name }
                      );
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg border transition-colors cursor-pointer space-y-1 ${
                      isActive
                        ? 'bg-[#352317] border-[#DFBE6F]'
                        : 'bg-[#23170F] border-[#3D291A] hover:border-[#8D6838]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-start gap-2 min-w-0">
                        <span
                          className="w-3 h-3 mt-0.5 rounded-sm shrink-0 border border-[#FBF4E2]/40"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold text-[#FBF4E2] wrap-cell leading-snug">{item.name}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#DFBE6F] shrink-0">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1 bg-[#140D08] rounded overflow-hidden">
                      <div
                        className="h-full"
                        style={{ width: `${Math.max(4, pct)}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </button>
                );
              })}

            {overviewTab === 'legend' && (
              <div className="space-y-2 text-[11px] text-[#DECBA9] p-1 wrap-cell leading-snug">
                <div className="font-semibold text-[#DFBE6F] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" /> Active Mode: <span className="capitalize">{mapMode}</span>
                </div>
                <p>
                  {mapMode === 'realm' && 'Displays sovereign top-liege realms and vassal holdings.'}
                  {mapMode === 'empire' && `Displays all ${hierarchyCounts.empires} De Jure Empires with double-gold imperial frontiers.`}
                  {mapMode === 'kingdom' && `Displays all ${hierarchyCounts.kingdoms} De Jure Kingdoms with royal frontiers.`}
                  {mapMode === 'duchy' && `Displays all ${hierarchyCounts.duchies} Duchies with subtle inner county boundaries.`}
                  {mapMode === 'county' && `Displays all ${hierarchyCounts.counties} individual Counties with distinct territorial pigments.`}
                  {mapMode === 'trade' && 'Displays historic Silk Road, Spice, Maritime, Amber, and Saharan trade arteries, commodities & Fondaco posts.'}
                  {mapMode === 'religion' && 'Displays dominant County Faiths across Europe, North Africa, and the Near East.'}
                  {mapMode === 'culture' && 'Displays County Cultures and linguistic heritage.'}
                  {mapMode === 'development' && 'Gold = High Dev (26+), Green = Prosperous (14-25), Slate = Frontier.'}
                  {mapMode === 'control' && 'Green = 90%+ Control, Gold = 75-89%, Crimson = Low Control (<75%).'}
                </p>
                <div className="pt-1.5 border-t border-[#4B3420] space-y-1 text-[10px] text-[#CBB794]">
                  <div>Dashed Charcoal Line: County Border</div>
                  <div>Solid Bold Ink Line: Duchy Border</div>
                  <div>Heavy Obsidian Line: Kingdom / Sovereign Realm</div>
                  <div>Double Gold-Edged Line: De Jure Empire</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Illuminated Portolan SVG Atlas (full-bleed edge-to-edge at every zoom level) */}
      <svg
        ref={svgRef}
        viewBox="0 0 1000 620"
        preserveAspectRatio="xMidYMid slice"
        style={{ touchAction: 'none', cursor: 'grab' }}
        className="absolute inset-0 z-0 w-full h-full touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={(e) => {
          handlePointerUp(e);
          if (e.pointerType !== 'touch') setHoveredCountyId(null);
        }}
      >
        <defs>
          <clipPath id={clipPathId}>
            <path d={landPath} />
          </clipPath>
          <pattern id="occupiedHatch400" width="6" height="6" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#180D07" strokeWidth="2.2" opacity="0.65" />
          </pattern>
          <pattern id="terraIncognitaHatch" width="8" height="8" patternTransform="rotate(-35 0 0)" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#8C7757" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#6E5B40" strokeWidth="1.2" opacity="0.45" />
          </pattern>
        </defs>

        <g
          ref={viewportGroupRef}
          transform={`translate(500, 310) translate(${pan.x.toFixed(1)}, ${pan.y.toFixed(1)}) scale(${zoom.toFixed(3)}) translate(-500, -310)`}
        >
          {/* Portolan Radiating Rhumb Navigation Lines */}
          <g stroke="#293C40" strokeWidth={0.55 * borderScale} opacity="0.42" pointerEvents="none">
            {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <g key={deg}>
                  <line
                    x1={105 - Math.cos(rad) * 750}
                    y1={420 - Math.sin(rad) * 750}
                    x2={105 + Math.cos(rad) * 750}
                    y2={420 + Math.sin(rad) * 750}
                  />
                  <line
                    x1={610 - Math.cos(rad) * 750}
                    y1={390 - Math.sin(rad) * 750}
                    x2={610 + Math.cos(rad) * 750}
                    y2={390 + Math.sin(rad) * 750}
                  />
                </g>
              );
            })}
          </g>

          {/* Antique Sea Graticule */}
          <path d={graticulePath} fill="none" stroke="#85A1A3" strokeWidth={0.45 * borderScale} strokeOpacity="0.28" />

          {/* Coastal Portolan Ripples / Bathymetry Contours */}
          <path d={landPath} fill="none" stroke="#365055" strokeWidth={12 * borderScale} strokeLinejoin="round" opacity="0.55" pointerEvents="none" />
          <path d={landPath} fill="none" stroke="#82A3A6" strokeWidth={4.5 * borderScale} strokeLinejoin="round" opacity="0.42" pointerEvents="none" />

          {/* Decorative Unplayable Western Essos across the Narrow Sea (AGOT) */}
          {isWesteros && (
            <g pointerEvents="none">
              <path d={ESSOS_COAST_PATH} fill="none" stroke="#365055" strokeWidth={10 * borderScale} strokeLinejoin="round" opacity="0.5" />
              <path d={ESSOS_COAST_PATH} fill="url(#terraIncognitaHatch)" stroke="#24150A" strokeWidth={1.25 * borderScale} opacity="0.88" />
              <text x="885" y="340" fontFamily="Cinzel, serif" fontStyle="italic" fontSize={11 * invZoom} fill="#E6D2AE" opacity="0.65" textAnchor="middle" letterSpacing="4">
                ESSOS
              </text>
              <text x="855" y="366" fontFamily="Cinzel, serif" fontStyle="italic" fontSize={6.8 * invZoom} fill="#D9C39A" opacity="0.6" textAnchor="middle" letterSpacing="1.8">
                FREE CITIES
              </text>
            </g>
          )}

          {/* Shaded Unplayable Outer Wasteland Base (No Bright White Glare) */}
          <path d={landPath} fill="url(#terraIncognitaHatch)" stroke="#24150A" strokeWidth={1.2 * borderScale} />

          {/* Saturated Organic Voronoi Provinces Clipped Cleanly to Coastlines */}
          <g clipPath={`url(#${clipPathId})`}>
            {countiesList.map((county) => {
              const geo = atlas.counties[county.id];
              if (!geo?.pathD) return null;
              const isSelected = county.id === selectedCountyId;
              const isTierLit = isCountyInHighlightedTier(county);
              const fillCol = getCountyFill(county);

              const matchesFilter =
                !highlightedTraitKey ||
                (highlightedTraitKey.kind === 'religion' && county.faith === highlightedTraitKey.value) ||
                (highlightedTraitKey.kind === 'culture' && county.culture === highlightedTraitKey.value);

              const inFocus = !focusMode || focusCountySet.has(county.id);
              let fillOpacity = 0.93;
              if (!matchesFilter) {
                fillOpacity = 0.36;
              } else if (!inFocus) {
                fillOpacity = 0.56;
              } else if (isSelected) {
                fillOpacity = 1.0;
              } else if (isTierLit) {
                fillOpacity = 0.97;
              } else if (isStartPicker && selectedCountyObj) {
                fillOpacity = 0.85;
              }

              return (
                <g
                  key={county.id}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch' && !isDraggingRef.current) setHoveredCountyId(county.id);
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== 'touch') {
                      setHoveredCountyId((prev) => (prev === county.id ? null : prev));
                    }
                  }}
                  onClick={() => handleCountyClick(county.id)}
                  onDoubleClick={() => {
                    if (didDragRef.current) return;
                    onSelectCounty(county.id);
                    focusOnCoords(geo.capXY, 3.8);
                  }}
                  className="cursor-pointer"
                >
                  <path
                    d={geo.pathD}
                    fill={fillCol}
                    fillOpacity={fillOpacity}
                    stroke={fillCol}
                    strokeWidth={0.55 * borderScale}
                    strokeOpacity={fillOpacity}
                    strokeLinejoin="round"
                  />
                  {!isStartPicker && county.occupiedByWarId && (
                    <path d={geo.pathD} fill="url(#occupiedHatch400)" pointerEvents="none" />
                  )}
                </g>
              );
            })}

            {hoveredCountyObj && atlas.counties[hoveredCountyObj.id]?.pathD && (
              <path
                d={atlas.counties[hoveredCountyObj.id].pathD}
                fill="#FFFDF2"
                fillOpacity="0.12"
                pointerEvents="none"
              />
            )}

            {/* Micro-Terrain Illustrations per County */}
            <g pointerEvents="none" opacity="0.4" stroke="#1E120A" fill="none">
              {countiesList.map((county) => {
                const geo = atlas.counties[county.id];
                if (!geo) return null;
                const [cx, cy] = geo.capXY;
                if (county.terrain === 'forest') {
                  return (
                    <g key={`trn_${county.id}`} transform={`translate(${cx + 7}, ${cy + 5})`}>
                      <polygon points="0,-4 2.5,1 -2.5,1" fill="#183016" stroke="none" />
                      <polygon points="4,-2.5 6.2,1.5 1.8,1.5" fill="#183016" stroke="none" />
                    </g>
                  );
                }
                if (county.terrain === 'hills') {
                  return (
                    <path
                      key={`trn_${county.id}`}
                      d={`M ${cx - 8} ${cy + 6} Q ${cx - 4} ${cy + 2} ${cx} ${cy + 6} Q ${cx + 4} ${cy + 2} ${cx + 8} ${cy + 6}`}
                      strokeWidth={0.8 * borderScale}
                    />
                  );
                }
                return null;
              })}
            </g>

            {/* Major Illuminated Mountain Chains */}
            <g pointerEvents="none" opacity="0.62">
              {mountainNodes.map((m, idx) => (
                <g key={idx} transform={`translate(${m.x}, ${m.y}) scale(${1 / Math.pow(zoom, 0.55)})`}>
                  <polygon points="-4,3 0,-4 4,3" fill="#B59B74" stroke="#24150A" strokeWidth="0.7" />
                  <polygon points="0,-4 4,3 0.5,3" fill="#634B31" />
                </g>
              ))}
            </g>

            {/* Historical Rivers */}
            {riverPaths.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="none"
                stroke="#2E6B84"
                strokeWidth={1.65 * borderScale}
                strokeLinecap="round"
                opacity="0.88"
                pointerEvents="none"
              />
            ))}

            {/* 4-Tier High-Contrast Hierarchical Borders */}
            <g pointerEvents="none">
              {/* Layer 1: Inner County Borders inside every Duchy (batched into 1 path) */}
              {sameDuchyJoinedD && (
                <path
                  d={sameDuchyJoinedD}
                  fill="none"
                  stroke="#120A05"
                  strokeOpacity={countyBorderOpacity}
                  strokeWidth={countyBorderWidth}
                  strokeDasharray={mapMode === 'county' ? undefined : '2.8 1.6'}
                  strokeLinecap="round"
                />
              )}

              {/* Layer 2: Duchy Outer Borders */}
              {duchyOuterEdges.map((e) => {
                const touchesSelectedDuchy =
                  selectedCountyObj &&
                  (state.counties[e.aId]?.duchyId === selectedCountyObj.duchyId ||
                    state.counties[e.bId]?.duchyId === selectedCountyObj.duchyId);
                return (
                  <path
                    key={e.key}
                    d={e.pathD}
                    fill="none"
                    stroke={touchesSelectedDuchy ? '#FFE28A' : '#120A05'}
                    strokeOpacity={touchesSelectedDuchy ? 1 : 0.9}
                    strokeWidth={touchesSelectedDuchy ? duchyBorderWidth * 1.3 : duchyBorderWidth}
                    strokeLinecap="round"
                  />
                );
              })}

              {/* Layer 3: Kingdom & Sovereign Realm Borders (memoized) */}
              {kingdomEdges.map((e) => {
                  const isSovDiff = topLiegeByCounty[e.aId] !== topLiegeByCounty[e.bId];
                  const touchesSelected =
                    selectedCountyObj &&
                    (state.counties[e.aId]?.deJureKingdomId === selectedCountyObj.deJureKingdomId ||
                      state.counties[e.bId]?.deJureKingdomId === selectedCountyObj.deJureKingdomId);
                  return (
                    <g key={`kg_${e.key}`}>
                      <path
                        d={e.pathD}
                        fill="none"
                        stroke="#0D0603"
                        strokeOpacity={0.96}
                        strokeWidth={isSovDiff && mapMode === 'realm' ? kingdomBorderWidth * 1.15 : kingdomBorderWidth}
                        strokeLinecap="round"
                      />
                      {(mapMode === 'kingdom' || (mapMode === 'realm' && isSovDiff) || touchesSelected) && (
                        <path
                          d={e.pathD}
                          fill="none"
                          stroke={touchesSelected ? '#FFF0B3' : '#DFBE6F'}
                          strokeOpacity={touchesSelected ? 0.92 : 0.55}
                          strokeWidth={0.85 * borderScale}
                          strokeLinecap="round"
                        />
                      )}
                    </g>
                  );
                })}

              {/* Layer 4: Empire Outer Borders (Double-Stroke Obsidian + Imperial Gold) */}
              {empireOuterEdges.map((e) => (
                <g key={`emp_${e.key}`}>
                  <path
                    d={e.pathD}
                    fill="none"
                    stroke="#0A0502"
                    strokeOpacity={0.98}
                    strokeWidth={empireBorderWidth}
                    strokeLinecap="round"
                  />
                  <path
                    d={e.pathD}
                    fill="none"
                    stroke="#ECC968"
                    strokeOpacity={mapMode === 'empire' ? 0.92 : 0.6}
                    strokeWidth={1.15 * borderScale}
                    strokeLinecap="round"
                  />
                </g>
              ))}

              {/* Layer 4b: Crisp Outer Frontier Borders Separating Playable Lands from Terra Incognita (batched into 1 path) */}
              {frontierJoinedD && (
                <path
                  d={frontierJoinedD}
                  fill="none"
                  stroke="#1C1007"
                  strokeOpacity={0.78}
                  strokeWidth={1.65 * borderScale}
                  strokeLinecap="round"
                />
              )}

              {/* Highlighted Selected County & Selected Tier Border */}
              {selectedCountyObj && atlas.counties[selectedCountyObj.id]?.pathD && (
                <path
                  d={atlas.counties[selectedCountyObj.id].pathD}
                  fill="none"
                  stroke="#FFFDF2"
                  strokeWidth={2.5 * borderScale}
                />
              )}
            </g>
          </g>

          {/* Crisp Coastline Ink Border */}
          <path d={landPath} fill="none" stroke="#180E07" strokeWidth={1.45 * borderScale} pointerEvents="none" />

          {/* The Wall — 700 ft Ice Fortress dividing the Night's Watch from Beyond the Wall */}
          {isWesteros && (
            <g pointerEvents="none">
              <path d={WESTEROS_WALL_PATH} fill="none" stroke="#12212E" strokeWidth={5.2 * borderScale} strokeLinecap="round" opacity="0.85" />
              <path d={WESTEROS_WALL_PATH} fill="none" stroke="#DCEEFF" strokeWidth={3.2 * borderScale} strokeLinecap="round" opacity="0.96" />
              <path d={WESTEROS_WALL_PATH} fill="none" stroke="#7EC4E8" strokeWidth={1.2 * borderScale} strokeDasharray="4 2" strokeLinecap="round" opacity="0.92" />
              <text x="488" y="96" fontFamily="Cinzel, serif" fontWeight="700" fontSize={5.8 * invZoom} fill="#E6F5FF" stroke="#10212E" strokeWidth={1.8 * invZoom} paintOrder="stroke" textAnchor="middle" letterSpacing="2">
                THE WALL
              </text>
            </g>
          )}

          {/* Transcontinental Trade Corridors & Active Caravan Routes */}
          {mapMode === 'trade' && !isWesteros && (
            <g pointerEvents="none">
              {TRADE_CORRIDORS.map((corr) => {
                const pts = corr.stops
                  .map((id) => atlas.counties[id]?.capXY)
                  .filter((xy): xy is [number, number] => Boolean(xy));
                if (pts.length < 2) return null;
                const d = `M ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L ')}`;
                return (
                  <g key={corr.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke="#180E07"
                      strokeWidth={3.1 * borderScale}
                      strokeDasharray={corr.mode === 'sea' ? '5 3.5' : undefined}
                      strokeOpacity="0.65"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke={corr.color}
                      strokeWidth={1.7 * borderScale}
                      strokeDasharray={corr.mode === 'sea' ? '5 3.5' : undefined}
                      strokeOpacity="0.92"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })}

              {Object.values(state.tradeRoutes || {}).map((route) => {
                const o = atlas.counties[route.originCountyId]?.capXY;
                const d = atlas.counties[route.destCountyId]?.capXY;
                if (!o || !d) return null;
                const mx = (o[0] + d[0]) * 0.5;
                const my = (o[1] + d[1]) * 0.5 - 18;
                return (
                  <path
                    key={route.id}
                    d={`M ${o[0]},${o[1]} Q ${mx},${my} ${d[0]},${d[1]}`}
                    fill="none"
                    stroke={route.disrupted ? '#E57368' : '#FFF1A8'}
                    strokeWidth={2.2 * borderScale}
                    strokeDasharray="4 2.5"
                    strokeOpacity="0.95"
                  />
                );
              })}

              {Object.values(state.tradePosts || {}).map((post) => {
                const xy = atlas.counties[post.countyId]?.capXY;
                if (!xy) return null;
                return (
                  <g key={post.countyId} transform={`translate(${xy[0]}, ${xy[1]}) scale(${invZoom})`}>
                    <polygon
                      points="0,-7.5 6.5,0 0,7.5 -6.5,0"
                      fill="#DFBE6F"
                      stroke="#180E07"
                      strokeWidth="1.2"
                    />
                  </g>
                );
              })}
            </g>
          )}

          {/* Macro Political Region Labels (Empires / Kingdoms / Realms / Duchies) */}
          {!showAllCountyLabels && (
            <g pointerEvents="none" fontFamily="Cinzel, serif" fontWeight="700" textAnchor="middle">
              {macroLabels.map((reg) => {
                const baseFont =
                  mapMode === 'empire' && zoom < 2.1
                    ? 10.8
                    : mapMode === 'duchy'
                    ? 8.8
                    : zoom >= 1.55
                    ? 8.0
                    : 9.2;
                return (
                  <text
                    key={reg.id}
                    x={reg.x}
                    y={reg.y + 3}
                    fontSize={baseFont * invZoom}
                    letterSpacing="0.7"
                    fill="#FFF7E2"
                    stroke="#170D06"
                    strokeOpacity="0.92"
                    strokeWidth={2.6 * invZoom}
                    paintOrder="stroke"
                  >
                    {reg.name}
                  </text>
                );
              })}
            </g>
          )}

          {/* Sea Labels */}
          <g pointerEvents="none" fontFamily="Cinzel, serif" fontStyle="italic" fill="#BBD1D1" opacity="0.68">
            {isWesteros ? (
              WESTEROS_SEA_LABELS.map((s) => (
                <text key={s.label} x={s.x} y={s.y} fontSize={s.size * invZoom} textAnchor="middle" letterSpacing="2.4">
                  {s.label}
                </text>
              ))
            ) : (
              <>
                <text x="330" y="394" fontSize={9 * invZoom} textAnchor="middle" letterSpacing="3">
                  MARE NOSTRUM
                </text>
                <text x="588" y="294" fontSize={7.5 * invZoom} textAnchor="middle" letterSpacing="2">
                  PONTUS EUXINUS
                </text>
                <text x="90" y="255" fontSize={7.5 * invZoom} textAnchor="middle" letterSpacing="2">
                  OCEANUS ATLANTICUS
                </text>
              </>
            )}
          </g>

          {/* County Seat Markers & Zoom-Aware County Names */}
          {countiesList.map((county) => {
            const geo = atlas.counties[county.id];
            if (!geo) return null;
            const [cx, cy] = geo.capXY;
            const isSelected = county.id === selectedCountyId;
            const isHovered = county.id === hoveredCountyId;
            const inSelectedDuchy = Boolean(selectedCountyObj && county.duchyId === selectedCountyObj.duchyId);
            const inHoveredDuchy = Boolean(hoveredCountyObj && county.duchyId === hoveredCountyObj.duchyId);
            const isMarchTarget = raisedNeighborSet.has(county.id);
            const holder = state.characters[county.holderId];
            const dyn = holder ? state.dynasties[holder.dynastyId] : null;
            const shortName = county.name.split(' (')[0];

            const isMajorSeat =
              county.development >= 24 || county.id === state.characters[topLiegeByCounty[county.id]]?.capitalCountyId;
            const showLabel =
              showAllCountyLabels ||
              isSelected ||
              isHovered ||
              inSelectedDuchy ||
              inHoveredDuchy ||
              isMarchTarget ||
              (isMajorSeat && zoom >= 1.35);

            return (
              <g
                key={`${county.id}-cap`}
                transform={`translate(${cx}, ${cy}) scale(${invZoom})`}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch' && !isDraggingRef.current) setHoveredCountyId(county.id);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'touch') {
                    setHoveredCountyId((prev) => (prev === county.id ? null : prev));
                  }
                }}
                onClick={() => handleCountyClick(county.id)}
                className="cursor-pointer"
              >
                {!isStartPicker && plagueCountySet.has(county.id) && (
                  <circle cx="0" cy="0" r="8.5" fill="none" stroke="#FF5E4D" strokeWidth="1.5" strokeDasharray="2.5 2" pointerEvents="none" />
                )}

                {!isStartPicker && !state.noFaithSystem && state.greatHolyWar?.targetCountyId === county.id && (
                  <circle cx="0" cy="0" r="10.5" fill="none" stroke="#DFBE6F" strokeWidth="1.7" pointerEvents="none" />
                )}

                <circle
                  cx="0"
                  cy="0"
                  r={isSelected ? 4.4 : inSelectedDuchy || isMajorSeat ? 3.2 : 2.3}
                  fill={isSelected ? '#FFE38A' : dyn?.color || '#C9442E'}
                  stroke="#160C05"
                  strokeWidth={isSelected ? '1.6' : '1.1'}
                />

                {showLabel && (
                  <g pointerEvents="none">
                    <text
                      x="0"
                      y="-6"
                      textAnchor="middle"
                      fontSize={isSelected || isHovered ? '7.2' : '6.0'}
                      fontWeight="700"
                      fill="#FFF8E6"
                      stroke="#180E07"
                      strokeWidth="2.4"
                      paintOrder="stroke"
                      fontFamily="Cinzel, serif"
                    >
                      {shortName}
                    </text>
                    {zoom >= 3.2 && holder && (
                      <text
                        x="0"
                        y="10.5"
                        textAnchor="middle"
                        fontSize="5.4"
                        fontWeight="600"
                        fill="#F4DB96"
                        stroke="#160C05"
                        strokeWidth="1.8"
                        paintOrder="stroke"
                      >
                        {holder.titlePrefix} {holder.firstName} · {county.culture}
                      </text>
                    )}
                  </g>
                )}

                {isMarchTarget && onOrderArmyMove && (
                  <g
                    transform="translate(-20, 6)"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!didDragRef.current) onOrderArmyMove(county.id);
                    }}
                  >
                    <rect x="0" y="0" width="40" height="13" rx="3" fill="#1A110B" stroke="#DFBE6F" strokeWidth="0.9" />
                    <text x="20" y="9" textAnchor="middle" fontSize="7" fontWeight="700" fill="#FBF4E2" fontFamily="Cinzel, serif">
                      March
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Raised Armies */}
          {!isStartPicker &&
            Object.values(state.armies)
              .filter((a) => a.isRaised)
              .map((army) => {
                const currProj = atlas.counties[army.countyId];
                if (!currProj) return null;
                const tgtProj = army.targetCountyId ? atlas.counties[army.targetCountyId] : null;
                const x = tgtProj
                  ? currProj.capXY[0] + ((tgtProj.capXY[0] - currProj.capXY[0]) * army.marchProgress) / 100
                  : currProj.capXY[0];
                const y = tgtProj
                  ? currProj.capXY[1] + ((tgtProj.capXY[1] - currProj.capXY[1]) * army.marchProgress) / 100
                  : currProj.capXY[1] + 10;

                const isPlayer = army.ownerId === state.playerId;
                const totalMen = army.levies + army.menAtArms.reduce((s, r) => s + r.size, 0);

                return (
                  <g key={army.id} transform={`translate(${x}, ${y}) scale(${invZoom})`} pointerEvents="none">
                    <line x1="-15" y1="6" x2="-15" y2="-13" stroke="#180D07" strokeWidth="1.8" />
                    <polygon points="-15,-13 2,-9 -15,-5" fill={isPlayer ? '#B8332A' : '#3A2E25'} stroke="#DFBE6F" strokeWidth="0.8" />
                    <rect x="-12" y="-3" width="34" height="13" rx="3" fill={isPlayer ? '#8E2920' : '#2C221A'} stroke="#DFBE6F" strokeWidth="1" />
                    <text x="5" y="6" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FBF4E2" fontFamily="JetBrains Mono, monospace">
                      {totalMen}
                    </text>
                    {army.siegingCountyId && (
                      <g transform="translate(-12, 12)">
                        <rect x="0" y="0" width="34" height="4" rx="1.5" fill="#1A110B" />
                        <rect x="0.5" y="0.5" width={Math.max(2, (army.siegeProgress / 100) * 33)} height="3" rx="1" fill="#DFBE6F" />
                      </g>
                    )}
                  </g>
                );
              })}

          {/* Illuminated Portolan Compass Rose */}
          <g transform="translate(56, 548)" opacity="0.88" pointerEvents="none">
            <circle cx="0" cy="0" r="22" fill="#261A11" fillOpacity="0.6" stroke="#DFBE6F" strokeWidth="1" />
            <circle cx="0" cy="0" r="16" fill="none" stroke="#8D6838" strokeWidth="0.7" strokeDasharray="2 2" />
            <polygon points="0,-24 4,-4 0,-8 -4,-4" fill="#C9442E" stroke="#140C07" strokeWidth="0.7" />
            <polygon points="0,24 4,4 0,8 -4,4" fill="#DECBA9" stroke="#140C07" strokeWidth="0.7" />
            <polygon points="24,0 4,4 8,0 4,-4" fill="#DECBA9" stroke="#140C07" strokeWidth="0.7" />
            <polygon points="-24,0 -4,4 -8,0 -4,-4" fill="#DECBA9" stroke="#140C07" strokeWidth="0.7" />
            <text x="0" y="-27" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#FFF2D6" fontFamily="Cinzel, serif">
              N
            </text>
          </g>
        </g>
      </svg>

      {/* Live Hover County & Duchy Dossier Tooltip */}
      {hoveredCountyObj && !overviewOpen && !menuOpen && !controlsOpen && (
        <div className="absolute bottom-12 right-2.5 z-20 pointer-events-none bg-[#1A110B]/95 border border-[#DFBE6F] rounded-xl px-3.5 py-2.5 text-[#FBF4E2] shadow-xl max-w-[min(20rem,calc(100%-20px))] space-y-0.5 wrap-cell leading-snug">
          <div className="text-xs font-bold text-[#DFBE6F]">
            County of {hoveredCountyObj.name}
          </div>
          <div className="text-[11px] text-[#EFE1C6]">
            {hoveredCountyObj.duchyName} ({duchyCountMap[hoveredCountyObj.duchyId] || 1} Counties)
          </div>
          <div className="text-[10px] text-[#CBB794]">
            {hoveredCountyObj.deJureKingdom} · {hoveredCountyObj.deJureEmpireName}
          </div>
          <div className="pt-1 border-t border-[#4B3420] text-[10px] text-[#DECBA9] flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num">
            <span>
              {state.characters[hoveredCountyObj.holderId]?.titlePrefix}{' '}
              {state.characters[hoveredCountyObj.holderId]?.firstName}
            </span>
            <span>·</span>
            <span>{hoveredCountyObj.culture}</span>
            {!state.noFaithSystem && (
              <>
                <span>·</span>
                <span>{hoveredCountyObj.faith}</span>
              </>
            )}
            <span>·</span>
            <span>Dev {hoveredCountyObj.development}</span>
          </div>
        </div>
      )}

      {/* Minimal Bottom Status Pill */}
      <div className="absolute bottom-2 left-2 right-2 z-20 flex flex-wrap items-center gap-1.5 pointer-events-none">
        <div className="bg-[#1A110B]/85 text-[#DFBE6F] px-2.5 py-1 rounded-lg border border-[#8D6838]/70 text-[10px] font-medium shadow wrap-cell leading-snug max-w-full">
          {selectedCountyObj
            ? `${selectedCountyObj.name} · ${selectedCountyObj.duchyName}`
            : `${state.eraId === '1066ad' ? '1066 AD' : state.eraId === 'agot' ? '298 AC · Westeros' : '452 AD'} · Tap a province`}
        </div>
        {!isStartPicker && state.plague && (
          <div className="bg-[#5C1A14]/92 text-[#FBF4E2] px-2 py-1 rounded-lg border border-[#D88274] text-[10px] font-medium wrap-cell leading-snug max-w-full">
            {state.plague.name} ({state.plague.countyIds.length})
          </div>
        )}
        {!isStartPicker && !state.noFaithSystem && state.greatHolyWar && (
          <div className="bg-[#1A110B]/92 text-[#DFBE6F] px-2 py-1 rounded-lg border border-[#DFBE6F] text-[10px] font-semibold wrap-cell leading-snug max-w-full">
            {state.greatHolyWar.name}: {state.counties[state.greatHolyWar.targetCountyId]?.name}
          </div>
        )}
        {!isStartPicker && playerArmy?.isRaised && (
          <div className="bg-[#8E2920]/92 text-[#FBF4E2] px-2 py-1 rounded-lg border border-[#DFBE6F] text-[10px] wrap-cell leading-snug max-w-full">
            {playerArmy.targetCountyId
              ? `Marching → ${state.counties[playerArmy.targetCountyId]?.name} (${Math.round(playerArmy.marchProgress)}%)`
              : playerArmy.siegingCountyId
              ? `Sieging ${state.counties[playerArmy.siegingCountyId]?.name} (${Math.round(playerArmy.siegeProgress)}%)`
              : `Host at ${state.counties[playerArmy.countyId]?.name}`}
          </div>
        )}
      </div>
    </div>
  );
};

export const RealmMap = React.memo(RealmMapInner, (prev, next) => {
  if (
    prev.mapMode !== next.mapMode ||
    prev.selectedCountyId !== next.selectedCountyId ||
    prev.isStartPicker !== next.isStartPicker ||
    prev.highlightTier !== next.highlightTier
  ) {
    return false;
  }
  const ps = prev.state;
  const ns = next.state;
  if (ps === ns) return true;
  // Re-render only when visually relevant map data changes (not pure day increments while armies are idle)
  return (
    ps.playerId === ns.playerId &&
    ps.counties === ns.counties &&
    ps.characters === ns.characters &&
    ps.dynasties === ns.dynasties &&
    ps.armies === ns.armies &&
    ps.plague === ns.plague &&
    ps.greatHolyWar === ns.greatHolyWar &&
    ps.tradeRoutes === ns.tradeRoutes &&
    ps.tradePosts === ns.tradePosts &&
    ps.eraId === ns.eraId &&
    ps.noFaithSystem === ns.noFaithSystem
  );
});
