import React, { useEffect, useRef, useState } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import landAtlasRaw from 'world-atlas/land-50m.json';
import { FastForward, Volume2, VolumeX } from 'lucide-react';
import { gameAudio } from '../../utils/audio';

interface IntroAnimationProps {
  onComplete: () => void;
}

interface RealmBloom {
  name: string;
  lon: number;
  lat: number;
  color: string;
  start: number;
  peak: number;
  end: number;
  maxRadius: number;
}

interface WarCampaign {
  from: [number, number];
  to: [number, number];
  battleLonLat: [number, number];
  battleName: string;
  start: number;
  end: number;
  color: string;
}

const TOTAL_DURATION_MS = 8200;

const ERA_CHAPTERS: { at: number; year: string; title: string; subtitle: string }[] = [
  { at: 0.0, year: '452 AD', title: 'Twilight of Rome', subtitle: 'Legions hold the straits as steppe horsemen ride west' },
  { at: 0.2, year: '636 AD', title: 'Rise of the Caliphate', subtitle: 'Banners sweep from Arabia across Persia and the Nile' },
  { at: 0.4, year: '800 AD', title: 'Crowned in the West', subtitle: 'New kingdoms forge iron borders from the ashes of empire' },
  { at: 0.58, year: '1066 AD', title: 'Year of Conquest', subtitle: 'Normans, Salian kings, and Seljuk hosts redraw the atlas' },
  { at: 0.78, year: '1453 AD', title: 'Chronicle of Crowns', subtitle: 'Claim your dynasty, forge alliances, conquer the realm' },
];

const REALM_BLOOMS: RealmBloom[] = [
  { name: 'Eastern Rome', lon: 29, lat: 40.5, color: '#9C275C', start: 0.0, peak: 0.16, end: 0.96, maxRadius: 155 },
  { name: 'Western Rome', lon: 11, lat: 42.5, color: '#B8332A', start: 0.0, peak: 0.14, end: 0.34, maxRadius: 125 },
  { name: 'Hunnic Horde', lon: 20, lat: 47.5, color: '#6F4A2D', start: 0.02, peak: 0.18, end: 0.32, maxRadius: 135 },
  { name: 'Sassanid Persia', lon: 50, lat: 33.5, color: '#C99624', start: 0.0, peak: 0.19, end: 0.38, maxRadius: 150 },
  { name: 'Caliphate', lon: 39, lat: 28, color: '#1B7F58', start: 0.18, peak: 0.38, end: 0.65, maxRadius: 230 },
  { name: 'Al-Andalus', lon: -4, lat: 38.2, color: '#1E7A50', start: 0.27, peak: 0.44, end: 0.72, maxRadius: 105 },
  { name: 'Frankish Realm', lon: 4.5, lat: 48.2, color: '#28599E', start: 0.24, peak: 0.46, end: 0.68, maxRadius: 145 },
  { name: 'Holy Roman Empire', lon: 11.2, lat: 49.5, color: '#CFA32E', start: 0.42, peak: 0.64, end: 1.0, maxRadius: 130 },
  { name: 'Kingdom of France', lon: 2.3, lat: 47.5, color: '#2B5699', start: 0.5, peak: 0.74, end: 1.0, maxRadius: 110 },
  { name: 'England & Normandy', lon: -1.5, lat: 52.1, color: '#C4382B', start: 0.52, peak: 0.76, end: 1.0, maxRadius: 95 },
  { name: 'Kyivan Rus', lon: 31, lat: 51.5, color: '#2E6E49', start: 0.46, peak: 0.7, end: 0.92, maxRadius: 145 },
  { name: 'Great Seljuk Empire', lon: 47.5, lat: 35.5, color: '#1E7A5F', start: 0.54, peak: 0.74, end: 0.94, maxRadius: 165 },
  { name: 'Fatimid Egypt', lon: 31.2, lat: 30, color: '#C29427', start: 0.5, peak: 0.72, end: 0.92, maxRadius: 115 },
  { name: 'Castile & Aragon', lon: -3.7, lat: 41.2, color: '#D4832A', start: 0.58, peak: 0.85, end: 1.0, maxRadius: 105 },
  { name: 'Poland & Hungary', lon: 19.5, lat: 49.5, color: '#A33846', start: 0.56, peak: 0.82, end: 1.0, maxRadius: 110 },
  { name: 'Ottoman Realm', lon: 28.5, lat: 40.5, color: '#8F2626', start: 0.7, peak: 0.96, end: 1.0, maxRadius: 175 },
  { name: 'Scandinavian Crowns', lon: 13.5, lat: 58.8, color: '#347A96', start: 0.55, peak: 0.88, end: 1.0, maxRadius: 115 },
];

const WAR_CAMPAIGNS: WarCampaign[] = [
  { from: [19, 47.5], to: [4.2, 48.9], battleLonLat: [4.2, 48.9], battleName: 'Catalaunian Plains', start: 0.05, end: 0.24, color: '#F5C469' },
  { from: [39.5, 24.5], to: [35.6, 32.8], battleLonLat: [35.6, 32.8], battleName: 'Yarmouk', start: 0.19, end: 0.36, color: '#6BE0AA' },
  { from: [-3.7, 37.8], to: [0.3, 46.6], battleLonLat: [0.3, 46.6], battleName: 'Tours', start: 0.31, end: 0.47, color: '#78B6F0' },
  { from: [0.4, 49.2], to: [0.5, 50.9], battleLonLat: [0.5, 50.9], battleName: 'Hastings', start: 0.5, end: 0.67, color: '#F57A6C' },
  { from: [47.5, 36.2], to: [42.5, 39.1], battleLonLat: [42.5, 39.1], battleName: 'Manzikert', start: 0.56, end: 0.74, color: '#E8C15D' },
  { from: [10.5, 48.5], to: [35.2, 31.8], battleLonLat: [35.5, 32.8], battleName: 'Hattin', start: 0.63, end: 0.8, color: '#F4DB96' },
  { from: [32.8, 39.9], to: [28.97, 41.0], battleLonLat: [28.97, 41.0], battleName: 'Constantinople', start: 0.74, end: 0.96, color: '#FF9E6D' },
];

const EXPANSION_PULSE_POINTS = [0.19, 0.43, 0.57, 0.71];

interface Ember {
  x: number;
  y: number;
  vy: number;
  vx: number;
  r: number;
  alpha: number;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1)));
  return t * t * (3 - 2 * t);
}

export const IntroAnimation: React.FC<IntroAnimationProps> = ({ onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const soundEnabledRef = useRef(!gameAudio.muted);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(!gameAudio.muted);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    gameAudio.stopIntroSounds();
    onComplete();
  };

  const toggleIntroSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEnabledRef.current = next;
    gameAudio.setMuted(!next);
    if (next) {
      gameAudio.unlock();
      gameAudio.playIntroChapterCue(chapterIdx);
    } else {
      gameAudio.stopIntroSounds();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    // Detailed 50m coastlines matching the main atlas (ocean & vignette remain offscreen-cached for low CPU/battery)
    const topology = landAtlasRaw as unknown as Topology<{ land: GeometryCollection }>;
    const landGeo = feature(topology, topology.objects.land);

    const embers: Ember[] = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.015 + Math.random() * 0.036,
      vx: (Math.random() - 0.5) * 0.014,
      r: 0.9 + Math.random() * 1.9,
      alpha: 0.25 + Math.random() * 0.5,
    }));

    // Pre-baked offscreen layers (rebuilt only on resize to avoid per-frame gradient & graticule CPU churn)
    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');
    const vigCanvas = document.createElement('canvas');
    const vigCtx = vigCanvas.getContext('2d');

    let width = 0;
    let height = 0;
    let dpr = 1;
    let projection = geoMercator();
    let landPath2D: Path2D | null = null;
    let scaleFactor = 1;

    const rebuildGeo = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const pw = Math.round(width * dpr);
      const ph = Math.round(height * dpr);
      canvas.width = pw;
      canvas.height = ph;
      bgCanvas.width = pw;
      bgCanvas.height = ph;
      vigCanvas.width = pw;
      vigCanvas.height = ph;

      const isPortrait = height > width * 1.05;
      const geoScale = isPortrait ? Math.max(width * 1.15, height * 0.62) : Math.max(width * 0.56, height * 0.85);
      scaleFactor = geoScale / 600;
      projection = geoMercator()
        .center(isPortrait ? [18, 43] : [20, 44.5])
        .scale(geoScale)
        .translate([width * 0.5, height * 0.48]);

      const pathGen = geoPath(projection);
      const d = pathGen(landGeo);
      landPath2D = d ? new Path2D(d) : null;

      // Bake ocean radial gradient + navigation graticule once
      if (bgCtx) {
        bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const oceanGrad = bgCtx.createRadialGradient(
          width * 0.5,
          height * 0.44,
          Math.min(width, height) * 0.08,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.85
        );
        oceanGrad.addColorStop(0, '#3C5960');
        oceanGrad.addColorStop(0.55, '#1F3136');
        oceanGrad.addColorStop(1, '#10181C');
        bgCtx.fillStyle = oceanGrad;
        bgCtx.fillRect(0, 0, width, height);

        bgCtx.strokeStyle = 'rgba(223, 190, 111, 0.08)';
        bgCtx.lineWidth = 1;
        for (let lon = -20; lon <= 70; lon += 15) {
          const a = projection([lon, 15]);
          const b = projection([lon, 70]);
          if (a && b) {
            bgCtx.beginPath();
            bgCtx.moveTo(a[0], a[1]);
            bgCtx.lineTo(b[0], b[1]);
            bgCtx.stroke();
          }
        }
        for (let lat = 20; lat <= 65; lat += 10) {
          const a = projection([-20, lat]);
          const b = projection([70, lat]);
          if (a && b) {
            bgCtx.beginPath();
            bgCtx.moveTo(a[0], a[1]);
            bgCtx.lineTo(b[0], b[1]);
            bgCtx.stroke();
          }
        }
      }

      // Bake dark vignette once
      if (vigCtx) {
        vigCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        vigCtx.clearRect(0, 0, width, height);
        const vig = vigCtx.createRadialGradient(
          width * 0.5,
          height * 0.45,
          Math.min(width, height) * 0.24,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.78
        );
        vig.addColorStop(0, 'rgba(18, 12, 8, 0)');
        vig.addColorStop(1, 'rgba(12, 8, 5, 0.78)');
        vigCtx.fillStyle = vig;
        vigCtx.fillRect(0, 0, width, height);
      }
    };

    rebuildGeo();
    window.addEventListener('resize', rebuildGeo);

    // Precompute projected war/bloom coords on resize? Simple lookup is tiny (17 blooms + 7 wars)
    let rafId = 0;
    let lastChapter = -1;
    let lastUiTick = 0;
    let elapsedMs = 0;
    let lastFrameMs = performance.now();
    const clashPlayed = new Set<number>();
    const pulsePlayed = new Set<number>();

    // Attempt opening horn/drum immediately (works when audio was unlocked or on replay)
    if (soundEnabledRef.current) {
      gameAudio.playIntroChapterCue(0);
    }

    const drawCrossedBlades = (x: number, y: number, radius: number, alpha: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FFF3C4';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-radius, radius);
      ctx.lineTo(radius, -radius);
      ctx.moveTo(radius, radius);
      ctx.lineTo(-radius, -radius);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#D9A741';
      ctx.beginPath();
      ctx.moveTo(-radius * 0.55, radius * 0.2);
      ctx.lineTo(-radius * 0.2, radius * 0.55);
      ctx.moveTo(radius * 0.55, radius * 0.2);
      ctx.lineTo(radius * 0.2, radius * 0.55);
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      if (completedRef.current) return;
      if (document.hidden) {
        lastFrameMs = now;
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }
      // Cap intro canvas redraws around ~30fps so 90Hz/120Hz phones stay cool and save battery
      const rawDt = now - lastFrameMs;
      if (rawDt < 30 && elapsedMs > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
        return;
      }
      const dt = Math.min(80, Math.max(0, rawDt));
      lastFrameMs = now;
      elapsedMs += dt;
      const p = Math.min(1, elapsedMs / TOTAL_DURATION_MS);

      // Check chapter change & synchronized SFX
      let ch = 0;
      for (let i = 0; i < ERA_CHAPTERS.length; i++) {
        if (p >= ERA_CHAPTERS[i].at) ch = i;
      }
      if (ch !== lastChapter) {
        if (lastChapter !== -1 && soundEnabledRef.current) {
          gameAudio.playIntroChapterCue(ch);
        }
        lastChapter = ch;
        setChapterIdx(ch);
      }

      if (soundEnabledRef.current) {
        for (let i = 0; i < EXPANSION_PULSE_POINTS.length; i++) {
          if (p >= EXPANSION_PULSE_POINTS[i] && !pulsePlayed.has(i)) {
            pulsePlayed.add(i);
            gameAudio.playIntroExpansionPulse();
          }
        }
        for (let i = 0; i < WAR_CAMPAIGNS.length; i++) {
          const war = WAR_CAMPAIGNS[i];
          const local = (p - war.start) / (war.end - war.start);
          if (local >= 0.42 && !clashPlayed.has(i)) {
            clashPlayed.add(i);
            gameAudio.playIntroBattleClash(i === WAR_CAMPAIGNS.length - 1 ? 1.2 : 0.9);
          }
        }
      }

      // Throttle React progress bar updates to ~14Hz while canvas runs smoothly
      if (now - lastUiTick > 72 || p >= 1) {
        lastUiTick = now;
        setProgress(p);
      }

      // Draw pre-baked ocean & graticule
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(bgCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Slow cinematic push-in across the atlas
      const zoomPush = 1 + p * 0.07;
      ctx.save();
      ctx.translate(width * 0.5, height * 0.48);
      ctx.scale(zoomPush, zoomPush);
      ctx.translate(-width * 0.5, -height * 0.48);

      if (landPath2D) {
        ctx.fillStyle = '#4B3A28';
        ctx.fill(landPath2D);

        ctx.save();
        ctx.clip(landPath2D);

        for (const bloom of REALM_BLOOMS) {
          if (p < bloom.start || p > bloom.end + 0.14) continue;
          const pt = projection([bloom.lon, bloom.lat]);
          if (!pt) continue;

          const grow = easeOutCubic((p - bloom.start) / Math.max(0.01, bloom.peak - bloom.start));
          const fadeOut = p > bloom.end ? 1 - smoothStep(bloom.end, bloom.end + 0.14, p) : 1;
          const radius = bloom.maxRadius * scaleFactor * (0.28 + 0.72 * grow);
          const alpha = Math.min(1, grow * 1.4) * fadeOut;

          const grad = ctx.createRadialGradient(pt[0], pt[1], radius * 0.15, pt[0], pt[1], radius);
          grad.addColorStop(0, bloom.color);
          grad.addColorStop(0.72, bloom.color + 'CC');
          grad.addColorStop(1, bloom.color + '00');

          ctx.globalAlpha = 0.78 * alpha;
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], radius, 0, Math.PI * 2);
          ctx.fill();

          if (grow > 0.08 && grow < 0.96) {
            ctx.globalAlpha = (1 - grow) * 0.65 * fadeOut;
            ctx.strokeStyle = '#F5DE93';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], radius * 0.85, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();

        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = '#C89B3C';
        ctx.lineWidth = 1.15;
        ctx.stroke(landPath2D);
        ctx.globalAlpha = 1;
      }

      // Animated War Arrows & Battlefield Clashes
      for (const war of WAR_CAMPAIGNS) {
        if (p < war.start || p > war.end) continue;
        const local = (p - war.start) / (war.end - war.start);
        const startPt = projection(war.from);
        const endPt = projection(war.to);
        const battlePt = projection(war.battleLonLat);
        if (!startPt || !endPt || !battlePt) continue;

        const march = easeOutCubic(Math.min(1, local / 0.52));
        const fade = local > 0.78 ? 1 - (local - 0.78) / 0.22 : 1;

        const cx = (startPt[0] + endPt[0]) * 0.5;
        const cy = (startPt[1] + endPt[1]) * 0.5 - 38 * scaleFactor;

        ctx.save();
        ctx.globalAlpha = 0.92 * fade;
        ctx.strokeStyle = war.color;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -elapsedMs * 0.04;
        ctx.beginPath();
        ctx.moveTo(startPt[0], startPt[1]);

        const steps = 18;
        let tipX = startPt[0];
        let tipY = startPt[1];
        let prevX = startPt[0];
        let prevY = startPt[1];
        for (let s = 1; s <= steps; s++) {
          const t = (s / steps) * march;
          const inv = 1 - t;
          const x = inv * inv * startPt[0] + 2 * inv * t * cx + t * t * endPt[0];
          const y = inv * inv * startPt[1] + 2 * inv * t * cy + t * t * endPt[1];
          ctx.lineTo(x, y);
          if (s === steps) {
            tipX = x;
            tipY = y;
          } else if (s === steps - 1) {
            prevX = x;
            prevY = y;
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);

        const ang = Math.atan2(tipY - prevY, tipX - prevX);
        ctx.translate(tipX, tipY);
        ctx.rotate(ang);
        ctx.fillStyle = '#FFF2C2';
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-5, -5.5);
        ctx.lineTo(-2.5, 0);
        ctx.lineTo(-5, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (local >= 0.42) {
          const clash = Math.min(1, (local - 0.42) / 0.42);
          const ringR = (10 + clash * 38) * Math.max(0.8, scaleFactor * 0.9);

          ctx.save();
          ctx.globalAlpha = (1 - clash) * 0.9 * fade;
          ctx.strokeStyle = '#FFD978';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(battlePt[0], battlePt[1], ringR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 198, 108, ${0.42 * (1 - clash)})`;
          ctx.beginPath();
          ctx.arc(battlePt[0], battlePt[1], ringR * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          drawCrossedBlades(battlePt[0], battlePt[1], 9, fade * Math.min(1, clash * 2.2));

          ctx.save();
          ctx.globalAlpha = 0.92 * fade;
          ctx.font = '600 11px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#180E07';
          ctx.fillText(war.battleName.toUpperCase(), battlePt[0] + 1, battlePt[1] + 22);
          ctx.fillStyle = '#FBF0CC';
          ctx.fillText(war.battleName.toUpperCase(), battlePt[0], battlePt[1] + 21);
          ctx.restore();
        }
      }

      ctx.restore();

      // Subtle rising embers
      for (const e of embers) {
        e.y -= e.vy * (dt * 0.001);
        e.x += e.vx * (dt * 0.001);
        if (e.y < -0.02) {
          e.y = 1.02;
          e.x = Math.random();
        }
        ctx.fillStyle = `rgba(244, 196, 98, ${e.alpha * (0.45 + 0.55 * Math.sin(now * 0.004 + e.x * 18))})`;
        ctx.beginPath();
        ctx.arc(e.x * width, e.y * height, e.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Overlay pre-baked atmospheric vignette
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(vigCanvas, 0, 0);

      if (p >= 1) {
        finishIntro();
        return;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', rebuildGeo);
      gameAudio.stopIntroSounds();
    };
  }, []);

  const chapter = ERA_CHAPTERS[chapterIdx] || ERA_CHAPTERS[0];
  const isFinale = progress >= 0.78;

  return (
    <div
      onClick={finishIntro}
      role="button"
      tabIndex={0}
      aria-label="Skip opening war and map expansion animation"
      className="fixed inset-0 z-50 bg-[#10181C] overflow-hidden select-none cursor-pointer flex flex-col justify-between"
    >
      {/* Full-Bleed Animated War & Expansion Atlas Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Top Bar: Year Badge, Sound Toggle & Skip Button */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-5 sm:px-6 sm:pt-6 gap-2">
        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-[#1A110B]/92 border border-[#C89B3C]/80">
            <span className="font-mono-num text-sm sm:text-base font-bold tracking-wider text-[#DFBE6F]">
              {chapter.year}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleIntroSound}
            aria-label={soundEnabled ? 'Mute intro sound effects' : 'Enable intro sound effects'}
            className="px-2.5 py-2 rounded-xl bg-[#1A110B]/90 hover:bg-[#312014] border border-[#8D6838] text-[#DFBE6F] text-xs font-semibold flex items-center gap-1.5 shadow-lg cursor-pointer transition-colors"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#CBB794]" />}
            <span className="hidden sm:inline">{soundEnabled ? 'SFX On' : 'SFX Off'}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishIntro();
          }}
          className="px-3.5 py-2 rounded-xl bg-[#1A110B]/92 hover:bg-[#312014] border border-[#DFBE6F] text-[#FBF4E2] text-xs font-semibold flex items-center gap-1.5 shadow-xl cursor-pointer transition-colors"
        >
          <span>Skip</span>
          <FastForward className="w-3.5 h-3.5 text-[#DFBE6F]" />
        </button>
      </div>

      {/* Bottom Cinematic Chapter Caption & Progress Bar */}
      <div className="relative z-10 px-6 pb-9 sm:pb-12 text-center space-y-3 bg-gradient-to-t from-[#120C08]/95 via-[#120C08]/60 to-transparent pt-14">
        <div className="max-w-lg mx-auto space-y-1.5">
          <h1
            className={`font-display font-bold tracking-wide text-[#FBF4E2] drop-shadow-lg transition-opacity duration-500 ${
              isFinale ? 'text-3xl sm:text-5xl text-[#FFE39A]' : 'text-2xl sm:text-4xl'
            }`}
          >
            {chapter.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#DECBA9] leading-relaxed">{chapter.subtitle}</p>
        </div>

        {/* Golden Progress Track */}
        <div className="max-w-xs mx-auto pt-2 space-y-1.5">
          <div className="w-full h-1.5 rounded-full bg-[#2E2015] border border-[#8D6838]/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#9F3126] via-[#DFBE6F] to-[#FFE8A6] transition-[width] duration-75"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <p className="text-[11px] text-[#CBB794]/85 tracking-wide">
            Tap anywhere to skip · Tap sound icon for SFX
          </p>
        </div>
      </div>
    </div>
  );
};
