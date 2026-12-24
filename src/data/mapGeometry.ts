import { geoMercator, GeoProjection } from 'd3-geo';
import type { County } from '../types/game';

export interface Vec2 {
  x: number;
  y: number;
}

export interface SharedBorderEdge {
  key: string;
  aId: string;
  bId: string;
  sameDuchy: boolean;
  sameKingdom: boolean;
  sameEmpire: boolean;
  pathD: string;
}

export interface RegionCentroid {
  id: string;
  name: string;
  x: number;
  y: number;
  countyCount: number;
}

export interface CountyGeometry {
  pathD: string;
  capXY: [number, number];
  duchyId: string;
}

export interface AtlasGeometry {
  counties: Record<string, CountyGeometry>;
  sharedEdges: SharedBorderEdge[];
  frontierEdges: string[];
  duchyCentroids: RegionCentroid[];
  kingdomCentroids: RegionCentroid[];
  empireCentroids: RegionCentroid[];
}

export interface RegionPreset {
  id: string;
  label: string;
  centerLonLat: [number, number];
  zoom: number;
}

export function createAtlasProjection(): GeoProjection {
  return geoMercator().center([21.5, 44.5]).scale(600).translate([475, 305]);
}

export const MAP_REGION_PRESETS: RegionPreset[] = [
  { id: 'world', label: 'All Map', centerLonLat: [21.5, 44.5], zoom: 1.04 },
  { id: 'britannia', label: 'Britannia', centerLonLat: [-2.8, 53.6], zoom: 3.3 },
  { id: 'france', label: 'France', centerLonLat: [2.0, 47.4], zoom: 3.2 },
  { id: 'iberia', label: 'Iberia', centerLonLat: [-4.2, 40.2], zoom: 3.2 },
  { id: 'hre', label: 'Germany & HRE', centerLonLat: [11.2, 50.5], zoom: 3.1 },
  { id: 'italia', label: 'Italia', centerLonLat: [12.5, 42.2], zoom: 3.2 },
  { id: 'scandinavia', label: 'Scandinavia', centerLonLat: [12.5, 58.2], zoom: 2.75 },
  { id: 'byzantium', label: 'Byzantium', centerLonLat: [27.0, 40.4], zoom: 2.8 },
  { id: 'levant', label: 'Egypt & Levant', centerLonLat: [33.5, 31.0], zoom: 2.85 },
  { id: 'persia', label: 'Persia & Iraq', centerLonLat: [49.5, 34.0], zoom: 2.6 },
];

// Historical major rivers (LonLat polylines)
export const HISTORICAL_RIVERS: [number, number][][] = [
  // Thames
  [[-1.8, 51.7], [-0.9, 51.5], [0.1, 51.5], [0.8, 51.5]],
  // Severn
  [[-3.5, 52.5], [-2.5, 52.2], [-2.3, 51.8], [-2.8, 51.5]],
  // Seine
  [[4.5, 47.6], [3.2, 48.4], [2.35, 48.86], [1.1, 49.44], [0.1, 49.49]],
  // Loire
  [[4.2, 44.8], [3.3, 46.8], [1.9, 47.9], [0.68, 47.39], [-1.55, 47.22], [-2.2, 47.28]],
  // Rhone
  [[8.4, 46.5], [6.1, 46.2], [4.83, 45.76], [4.81, 43.95], [4.62, 43.4]],
  // Rhine
  [[9.5, 46.8], [7.6, 47.55], [7.75, 48.58], [8.27, 50.0], [6.96, 50.94], [4.47, 51.92]],
  // Elbe
  [[15.5, 50.7], [14.4, 50.1], [13.74, 51.05], [11.63, 52.13], [10.0, 53.55], [8.8, 53.85]],
  // Danube
  [[8.5, 48.0], [11.5, 48.8], [14.28, 48.3], [16.37, 48.2], [19.04, 47.5], [20.46, 44.8], [24.0, 43.7], [28.6, 45.15]],
  // Vistula
  [[19.0, 49.7], [19.94, 50.06], [21.01, 52.23], [18.65, 54.35]],
  // Dnieper
  [[33.5, 55.8], [30.52, 50.45], [32.06, 49.44], [35.1, 47.84], [32.6, 46.63]],
  // Don
  [[38.2, 54.0], [39.2, 51.67], [43.5, 48.7], [39.7, 47.23]],
  // Po
  [[7.1, 44.7], [7.69, 45.07], [9.7, 45.05], [11.62, 44.84], [12.5, 44.95]],
  // Tagus
  [[-1.8, 40.3], [-4.02, 39.86], [-6.5, 39.65], [-9.14, 38.72]],
  // Ebro
  [[-4.1, 43.0], [-1.6, 42.1], [-0.89, 41.65], [0.85, 40.72]],
  // Nile
  [[32.8, 24.1], [31.2, 27.2], [31.23, 30.04], [29.9, 31.2]],
  [[31.23, 30.04], [31.81, 31.41]],
  // Tigris & Euphrates
  [[40.2, 38.2], [43.14, 36.34], [44.36, 33.32], [47.4, 31.0], [48.5, 29.9]],
  [[38.0, 37.5], [40.1, 35.3], [43.8, 33.4], [45.8, 31.1], [47.4, 31.0]],
];

export interface MountainChain {
  name: string;
  peaks: [number, number][];
}

export const MOUNTAIN_RANGES: MountainChain[] = [
  { name: 'Pyrenees', peaks: [[-1.6, 43.0], [-0.3, 42.8], [0.9, 42.6], [2.2, 42.4]] },
  { name: 'Alps', peaks: [[6.6, 45.2], [7.6, 45.9], [9.2, 46.4], [10.8, 46.8], [12.5, 47.1], [14.2, 47.2]] },
  { name: 'Apennines', peaks: [[9.8, 44.3], [11.2, 43.8], [13.2, 42.4], [14.5, 41.3], [15.9, 39.8]] },
  { name: 'Carpathians', peaks: [[19.5, 49.3], [21.5, 49.2], [23.8, 48.2], [25.6, 46.8], [25.2, 45.5]] },
  { name: 'Balkans & Pindus', peaks: [[18.5, 43.8], [19.8, 42.8], [21.4, 41.2], [23.5, 42.7], [25.0, 42.7]] },
  { name: 'Caucasus', peaks: [[40.5, 43.4], [42.5, 43.0], [44.5, 42.6], [46.8, 41.9]] },
  { name: 'Taurus', peaks: [[29.8, 37.1], [32.4, 37.1], [34.8, 37.6], [37.2, 38.1]] },
  { name: 'Zagros', peaks: [[45.5, 36.2], [47.2, 34.4], [49.2, 32.8], [51.2, 31.2], [53.0, 29.8]] },
  { name: 'Atlas', peaks: [[-7.4, 31.2], [-5.5, 32.6], [-3.0, 34.0], [0.5, 35.1], [4.0, 35.6]] },
  { name: 'Grampians', peaks: [[-5.0, 56.9], [-3.9, 57.1], [-3.1, 56.9]] },
];

interface PolyEdge {
  p1: Vec2;
  p2: Vec2;
  neighborId: string | null;
}

function hashPair(a: string, b: string): number {
  const key = a < b ? `${a}|${b}` : `${b}|${a}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clipEdgesHalfPlane(edges: PolyEdge[], sa: Vec2, sb: Vec2, neighborId: string): PolyEdge[] {
  if (edges.length === 0) return edges;
  const mx = (sa.x + sb.x) * 0.5;
  const my = (sa.y + sb.y) * 0.5;
  const nx = sb.x - sa.x;
  const ny = sb.y - sa.y;
  const normLen = Math.hypot(nx, ny);
  if (normLen < 1e-6) return edges;
  const eps = 1e-5 * normLen;
  const evalFn = (p: Vec2) => (p.x - mx) * nx + (p.y - my) * ny;

  const kept: PolyEdge[] = [];
  let enterPt: Vec2 | null = null;
  let exitPt: Vec2 | null = null;
  let insertIdx = -1;

  for (const edge of edges) {
    const d1 = evalFn(edge.p1);
    const d2 = evalFn(edge.p2);
    const in1 = d1 <= eps;
    const in2 = d2 <= eps;

    if (in1 && in2) {
      kept.push(edge);
    } else if (in1 && !in2) {
      const denom = d1 - d2;
      const t = Math.abs(denom) < 1e-9 ? 0 : Math.max(0, Math.min(1, d1 / denom));
      const cut = {
        x: edge.p1.x + t * (edge.p2.x - edge.p1.x),
        y: edge.p1.y + t * (edge.p2.y - edge.p1.y),
      };
      if (Math.hypot(cut.x - edge.p1.x, cut.y - edge.p1.y) > 1e-4) {
        kept.push({ p1: edge.p1, p2: cut, neighborId: edge.neighborId });
      }
      exitPt = cut;
      insertIdx = kept.length;
    } else if (!in1 && in2) {
      const denom = d1 - d2;
      const t = Math.abs(denom) < 1e-9 ? 0 : Math.max(0, Math.min(1, d1 / denom));
      const cut = {
        x: edge.p1.x + t * (edge.p2.x - edge.p1.x),
        y: edge.p1.y + t * (edge.p2.y - edge.p1.y),
      };
      enterPt = cut;
      if (Math.hypot(edge.p2.x - cut.x, edge.p2.y - cut.y) > 1e-4) {
        kept.push({ p1: cut, p2: edge.p2, neighborId: edge.neighborId });
      }
    }
  }

  if (exitPt && enterPt && insertIdx >= 0 && Math.hypot(enterPt.x - exitPt.x, enterPt.y - exitPt.y) > 1e-4) {
    kept.splice(insertIdx, 0, { p1: exitPt, p2: enterPt, neighborId });
  }
  return kept;
}

// Perturb a straight Voronoi boundary edge with canonical deterministic hand-drawn wobble
function perturbSegment(p1: Vec2, p2: Vec2, aId: string, bId: string | null): Vec2[] {
  const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  if (!bId || len < 4) return [p1, p2];

  const canonicalForward = p1.x < p2.x || (Math.abs(p1.x - p2.x) < 1e-4 && p1.y <= p2.y);
  const sA = canonicalForward ? p1 : p2;
  const sB = canonicalForward ? p2 : p1;

  const dx = sB.x - sA.x;
  const dy = sB.y - sA.y;
  const norm = Math.hypot(dx, dy) || 1;
  const px = -dy / norm;
  const py = dx / norm;

  const h = hashPair(aId, bId);
  const amp = Math.min(1.6, norm * 0.06);
  const w1 = (((h % 101) / 100) - 0.5) * 2 * amp * 0.55;
  const w2 = ((((h >> 7) % 101) / 100) - 0.5) * 2 * amp;
  const w3 = ((((h >> 14) % 101) / 100) - 0.5) * 2 * amp * 0.55;

  const q1 = { x: sA.x + dx * 0.25 + px * w1, y: sA.y + dy * 0.25 + py * w1 };
  const q2 = { x: sA.x + dx * 0.5 + px * w2, y: sA.y + dy * 0.5 + py * w2 };
  const q3 = { x: sA.x + dx * 0.75 + px * w3, y: sA.y + dy * 0.75 + py * w3 };

  const forwardPts = [sA, q1, q2, q3, sB];
  return canonicalForward ? forwardPts : forwardPts.reverse();
}

export function buildAtlasGeometry(
  counties: Record<string, County>,
  projection: GeoProjection
): AtlasGeometry {
  const list = Object.values(counties);
  const seeds: Record<string, [number, number]> = {};
  for (const c of list) {
    seeds[c.id] = (projection(c.capitalLonLat) as [number, number]) || [475, 305];
  }

  // Generate automatic invisible wasteland clipping seeds around the playable world
  // so sparse frontier counties (Rus, Steppe, Persia, Arabia, Sahara) terminate in crisp
  // polygonal borders instead of circular 18-sided polka-dot discs.
  const seedList: [number, number][] = list.map((c) => seeds[c.id]);
  const wasteSeeds: { id: string; x: number; y: number }[] = [];
  const wasteStep = 28;
  for (let gx = 40; gx <= 1020; gx += wasteStep) {
    for (let gy = -40; gy <= 680; gy += wasteStep) {
      let minD = Infinity;
      for (let i = 0; i < seedList.length; i++) {
        const d = Math.hypot(gx - seedList[i][0], gy - seedList[i][1]);
        if (d < minD) {
          minD = d;
          if (minD < 38) break;
        }
      }
      if (minD >= 38 && minD <= 120) {
        // Subtle deterministic jitter so frontier borders look organic rather than grid-aligned
        const h = hashPair(`wx_${gx}`, `wy_${gy}`);
        const jx = (((h % 101) / 100) - 0.5) * 12;
        const jy = ((((h >> 8) % 101) / 100) - 0.5) * 12;
        wasteSeeds.push({ id: `__waste_${wasteSeeds.length}`, x: gx + jx, y: gy + jy });
      }
    }
  }

  const countyGeos: Record<string, CountyGeometry> = {};
  const seenEdgeKeys = new Set<string>();
  const sharedEdges: SharedBorderEdge[] = [];
  const frontierEdges: string[] = [];

  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const [ax, ay] = seeds[a.id];
    const radius = 38;

    let edges: PolyEdge[] = [];
    const sides = 12;
    for (let k = 0; k < sides; k++) {
      const ang1 = (k / sides) * Math.PI * 2;
      const ang2 = ((k + 1) / sides) * Math.PI * 2;
      edges.push({
        p1: { x: ax + Math.cos(ang1) * radius, y: ay + Math.sin(ang1) * radius },
        p2: { x: ax + Math.cos(ang2) * radius, y: ay + Math.sin(ang2) * radius },
        neighborId: null,
      });
    }

    const candidates: { id: string; x: number; y: number; dist: number }[] = [];
    for (let j = 0; j < list.length; j++) {
      if (i === j) continue;
      const b = list[j];
      const [bx, by] = seeds[b.id];
      const dist = Math.hypot(bx - ax, by - ay);
      if (dist < radius * 2.2) candidates.push({ id: b.id, x: bx, y: by, dist });
    }
    for (let w = 0; w < wasteSeeds.length; w++) {
      const ws = wasteSeeds[w];
      const dist = Math.hypot(ws.x - ax, ws.y - ay);
      if (dist < radius * 2.1) candidates.push({ id: ws.id, x: ws.x, y: ws.y, dist });
    }
    candidates.sort((u, v) => u.dist - v.dist);

    const sa = { x: ax, y: ay };
    for (const cand of candidates) {
      edges = clipEdgesHalfPlane(edges, sa, { x: cand.x, y: cand.y }, cand.id);
    }

    const allPts: Vec2[] = [];
    for (const e of edges) {
      const isWaste = Boolean(e.neighborId && e.neighborId.startsWith('__waste_'));
      const segPts = perturbSegment(e.p1, e.p2, a.id, e.neighborId);
      if (allPts.length === 0) allPts.push(...segPts);
      else allPts.push(...segPts.slice(1));

      if (e.neighborId && isWaste && Math.hypot(e.p2.x - e.p1.x, e.p2.y - e.p1.y) > 2.0) {
        frontierEdges.push(`M ${segPts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' L ')}`);
      } else if (e.neighborId && !isWaste && Math.hypot(e.p2.x - e.p1.x, e.p2.y - e.p1.y) > 2.0) {
        const edgeKey = a.id < e.neighborId ? `${a.id}|${e.neighborId}` : `${e.neighborId}|${a.id}`;
        if (!seenEdgeKeys.has(edgeKey)) {
          const b = counties[e.neighborId];
          const [bx, by] = seeds[e.neighborId];
          const sameIsland = a.duchyId === b.duchyId || Math.hypot(bx - ax, by - ay) < 92;
          if (b && sameIsland) {
            seenEdgeKeys.add(edgeKey);
            sharedEdges.push({
              key: edgeKey,
              aId: a.id,
              bId: b.id,
              sameDuchy: a.duchyId === b.duchyId,
              sameKingdom: a.deJureKingdomId === b.deJureKingdomId,
              sameEmpire: a.deJureEmpireId === b.deJureEmpireId,
              pathD: `M ${segPts.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' L ')}`,
            });
          }
        }
      }
    }

    if (
      allPts.length > 2 &&
      Math.hypot(allPts[allPts.length - 1].x - allPts[0].x, allPts[allPts.length - 1].y - allPts[0].y) < 1e-3
    ) {
      allPts.pop();
    }

    const pathD =
      allPts.length >= 3
        ? `M ${allPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')} Z`
        : '';

    countyGeos[a.id] = {
      pathD,
      capXY: [ax, ay],
      duchyId: a.duchyId,
    };
  }

  const duchyAccum: Record<string, { name: string; sx: number; sy: number; count: number }> = {};
  const kingAccum: Record<string, { name: string; sx: number; sy: number; count: number }> = {};
  const empAccum: Record<string, { name: string; sx: number; sy: number; count: number }> = {};

  for (const c of list) {
    const [cx, cy] = seeds[c.id];
    if (!duchyAccum[c.duchyId]) {
      duchyAccum[c.duchyId] = {
        name: c.duchyName.replace(/^Duchy of\s+/i, ''),
        sx: 0,
        sy: 0,
        count: 0,
      };
    }
    duchyAccum[c.duchyId].sx += cx;
    duchyAccum[c.duchyId].sy += cy;
    duchyAccum[c.duchyId].count += 1;

    if (!kingAccum[c.deJureKingdomId]) {
      kingAccum[c.deJureKingdomId] = {
        name: c.deJureKingdom.replace(/^Kingdom of\s+/i, '').toUpperCase(),
        sx: 0,
        sy: 0,
        count: 0,
      };
    }
    kingAccum[c.deJureKingdomId].sx += cx;
    kingAccum[c.deJureKingdomId].sy += cy;
    kingAccum[c.deJureKingdomId].count += 1;

    if (!empAccum[c.deJureEmpireId]) {
      empAccum[c.deJureEmpireId] = {
        name: c.deJureEmpireName.toUpperCase(),
        sx: 0,
        sy: 0,
        count: 0,
      };
    }
    empAccum[c.deJureEmpireId].sx += cx;
    empAccum[c.deJureEmpireId].sy += cy;
    empAccum[c.deJureEmpireId].count += 1;
  }

  const duchyCentroids: RegionCentroid[] = Object.entries(duchyAccum).map(([id, d]) => ({
    id,
    name: d.name,
    x: d.sx / d.count,
    y: d.sy / d.count,
    countyCount: d.count,
  }));

  const kingdomCentroids: RegionCentroid[] = Object.entries(kingAccum).map(([id, k]) => ({
    id,
    name: k.name,
    x: k.sx / k.count,
    y: k.sy / k.count,
    countyCount: k.count,
  }));

  const empireCentroids: RegionCentroid[] = Object.entries(empAccum).map(([id, e]) => ({
    id,
    name: e.name,
    x: e.sx / e.count,
    y: e.sy / e.count,
    countyCount: e.count,
  }));

  return {
    counties: countyGeos,
    sharedEdges,
    frontierEdges,
    duchyCentroids,
    kingdomCentroids,
    empireCentroids,
  };
}
