'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brush,
  CheckCircle2,
  Circle,
  Clock,
  Eraser,
  Eye,
  Flame,
  Layers,
  Paintbrush,
  Palette,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Share2,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { getSkill } from '@/config/skills';
import {
  CanvasToolId,
  GuideOverlayId,
  paintingDrills,
  PaintingDrill,
  PaintingMedium,
  PaintingTrackId,
  warmUpPrompts,
} from '@/config/curriculum/painting-sketching';
import { getSkillProgress, toggleModuleComplete } from '@/lib/db/skillProgress';
import { createPost } from '@/lib/db/posts';
import { uploadPostImage, deleteStorageFile, POST_IMAGES_BUCKET } from '@/lib/db/storage';
import { mockProfile } from '@/lib/db/mock/mockData';
import { useAuth } from '@/lib/hooks/useAuth';
import { useToastContext } from '@/components/ui/Toast';
import { ProgressTracker } from '@/components/skills/ProgressTracker';
import { RelatedCommunityPosts } from '@/components/skills/RelatedCommunityPosts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SkillProgress } from '@/types';
import { cn } from '@/lib/utils';

const WARMUP_DURATION_SECONDS = 300; // 5:00 countdown

interface StrokePoint {
  nx: number;
  ny: number;
  pressure: number;
}

interface CanvasStroke {
  id: string;
  tool: CanvasToolId;
  color: string;
  opacity: number;
  size: number;
  seed: number;
  points: StrokePoint[];
}

const TRACK_TABS: { id: 'all' | PaintingTrackId; label: string }[] = [
  { id: 'all', label: 'All Tracks' },
  { id: 'pencil', label: 'Track 1: Pencil Sketching' },
  { id: 'brush', label: 'Track 2: Brush Strokes' },
];

const MEDIUM_FILTERS: { id: 'all' | PaintingMedium; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pencil', label: 'Pencil' },
  { id: 'watercolor', label: 'Watercolor' },
  { id: 'acrylic-oil', label: 'Acrylic & Oil' },
];

const CANVAS_TOOLS: {
  id: CanvasToolId;
  label: string;
  group: 'Pencil' | 'Brush';
  hint: string;
}[] = [
  { id: 'pencil-hb', label: 'HB', group: 'Pencil', hint: 'Crisp fine gray graphite' },
  { id: 'pencil-2b', label: '2B', group: 'Pencil', hint: 'Medium soft graphite' },
  { id: 'pencil-6b', label: '6B', group: 'Pencil', hint: 'Rich dark expressive graphite' },
  { id: 'brush-flat', label: 'Flat', group: 'Brush', hint: 'Wide angled chisel stroke' },
  { id: 'brush-round', label: 'Round', group: 'Brush', hint: 'Smooth tapered stroke' },
  { id: 'brush-dry', label: 'Dry-Brush', group: 'Brush', hint: 'Multi-bristle broken texture' },
];

const GUIDE_OVERLAYS: { id: GuideOverlayId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'hatching-grid', label: 'Hatching Grid' },
  { id: 'value-bar', label: '9-Step Value Bar' },
  { id: 'comma-arcs', label: 'Comma & Leaf Arcs' },
  { id: 'sphere-light', label: '3D Sphere Light Guide' },
];

const COLOR_SWATCHES: { hex: string; name: string }[] = [
  { hex: '#1f2937', name: 'Charcoal 6B' },
  { hex: '#4b5563', name: 'Graphite 2B' },
  { hex: '#6b7280', name: 'Lead HB' },
  { hex: '#7c2d12', name: 'Burnt Umber' },
  { hex: '#1d4ed8', name: 'Ultramarine' },
  { hex: '#be123c', name: 'Alizarin Crimson' },
  { hex: '#d97706', name: 'Yellow Ochre' },
  { hex: '#15803d', name: 'Sap Green' },
  { hex: '#6d28d9', name: 'Dioxazine Violet' },
];

const MEDIUM_LABEL: Record<PaintingMedium, string> = {
  pencil: 'Pencil',
  watercolor: 'Watercolor',
  'acrylic-oil': 'Acrylic & Oil',
};

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(31, 41, 55, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

function renderStrokeToContext(
  ctx: CanvasRenderingContext2D,
  stroke: CanvasStroke,
  width: number,
  height: number,
) {
  if (stroke.points.length === 0 || width <= 0 || height <= 0) return;

  const pts = stroke.points.map(p => ({
    x: p.nx * width,
    y: p.ny * height,
    pressure: p.pressure,
  }));
  const rand = createPrng(stroke.seed);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'pencil-hb') {
    const lineW = Math.max(1, stroke.size * 0.35);
    ctx.strokeStyle = hexToRgba(stroke.color, stroke.opacity * 0.7);
    ctx.lineWidth = lineW;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      const mx = (prev.x + curr.x) / 2;
      const my = (prev.y + curr.y) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();

    // Subtle crisp paper tooth speckle
    ctx.fillStyle = hexToRgba(stroke.color, stroke.opacity * 0.25);
    for (let i = 0; i < pts.length; i += 2) {
      if (rand() > 0.45) {
        ctx.fillRect(pts[i].x + (rand() - 0.5) * lineW, pts[i].y + (rand() - 0.5) * lineW, 1, 1);
      }
    }
  } else if (stroke.tool === 'pencil-2b') {
    const baseW = Math.max(1.8, stroke.size * 0.72);
    ctx.strokeStyle = hexToRgba(stroke.color, stroke.opacity * 0.62);
    ctx.lineWidth = baseW;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();

    // Soft graphite grain along path
    ctx.fillStyle = hexToRgba(stroke.color, stroke.opacity * 0.35);
    for (let i = 0; i < pts.length; i++) {
      const grains = 3;
      for (let g = 0; g < grains; g++) {
        const ox = (rand() - 0.5) * baseW * 1.15;
        const oy = (rand() - 0.5) * baseW * 1.15;
        const r = 0.7 + rand() * 0.9;
        ctx.fillRect(pts[i].x + ox, pts[i].y + oy, r, r);
      }
    }
  } else if (stroke.tool === 'pencil-6b') {
    const baseW = Math.max(3, stroke.size * 1.35);
    ctx.strokeStyle = hexToRgba(stroke.color, stroke.opacity * 0.55);
    ctx.lineWidth = baseW;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    ctx.stroke();

    // Rich dark expressive graphite core + tooth scatter
    ctx.fillStyle = hexToRgba(stroke.color, stroke.opacity * 0.48);
    for (let i = 0; i < pts.length; i++) {
      const grains = 6;
      for (let g = 0; g < grains; g++) {
        const ox = (rand() - 0.5) * baseW * 1.25;
        const oy = (rand() - 0.5) * baseW * 1.25;
        const r = 1 + rand() * 1.6;
        ctx.beginPath();
        ctx.arc(pts[i].x + ox, pts[i].y + oy, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (stroke.tool === 'brush-round') {
    if (pts.length === 1) {
      ctx.fillStyle = hexToRgba(stroke.color, stroke.opacity);
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, Math.max(1.5, stroke.size * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const speedFactor = Math.max(0.45, Math.min(1.15, 1.1 - dist / 45));
        const endTaper =
          i < 3 ? 0.55 + i * 0.15 : i > pts.length - 3 ? 0.55 + (pts.length - i) * 0.15 : 1;
        const pressureFactor = p1.pressure > 0 && p1.pressure !== 0.5 ? 0.4 + p1.pressure * 0.85 : 1;
        ctx.strokeStyle = hexToRgba(stroke.color, stroke.opacity * 0.9);
        ctx.lineWidth = Math.max(1.2, stroke.size * speedFactor * endTaper * pressureFactor);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
    }
  } else if (stroke.tool === 'brush-flat') {
    const bladeLen = Math.max(6, stroke.size * 1.65);
    const bladeThick = Math.max(2.2, stroke.size * 0.34);
    const chiselAngle = -Math.PI / 6; // 30° chisel orientation
    ctx.fillStyle = hexToRgba(stroke.color, stroke.opacity * 0.78);

    const stampAt = (x: number, y: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(chiselAngle);
      ctx.fillRect(-bladeLen / 2, -bladeThick / 2, bladeLen, bladeThick);
      ctx.restore();
    };

    stampAt(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const steps = Math.max(1, Math.ceil(dist / 2));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        stampAt(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t);
      }
    }
  } else if (stroke.tool === 'brush-dry') {
    const bristleCount = 9;
    const spread = Math.max(5, stroke.size * 1.35);
    const bristleWidth = Math.max(0.9, stroke.size * 0.12);
    const bristleOffsets = Array.from({ length: bristleCount }, (_, idx) => {
      const norm = idx / (bristleCount - 1) - 0.5;
      return {
        offset: norm * spread + (rand() - 0.5) * 2.2,
        dropout: 0.25 + rand() * 0.45,
        alphaScale: 0.45 + rand() * 0.45,
      };
    });

    if (pts.length === 1) {
      for (const b of bristleOffsets) {
        if (rand() < b.dropout) continue;
        ctx.fillStyle = hexToRgba(stroke.color, stroke.opacity * b.alphaScale);
        ctx.fillRect(pts[0].x + b.offset, pts[0].y + (rand() - 0.5) * 3, bristleWidth * 1.5, bristleWidth * 1.5);
      }
    } else {
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;

        for (const b of bristleOffsets) {
          if (rand() < b.dropout * 0.72) continue;
          ctx.strokeStyle = hexToRgba(stroke.color, stroke.opacity * b.alphaScale);
          ctx.lineWidth = bristleWidth;
          ctx.beginPath();
          ctx.moveTo(p0.x + nx * b.offset, p0.y + ny * b.offset);
          ctx.lineTo(p1.x + nx * b.offset, p1.y + ny * b.offset);
          ctx.stroke();
        }
      }
    }
  }

  ctx.restore();
}

function GuideOverlaySvg({ guide }: { guide: GuideOverlayId }) {
  if (guide === 'none') return null;

  if (guide === 'hatching-grid') {
    return (
      <svg
        viewBox="0 0 800 440"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        aria-hidden="true"
      >
        <g stroke="#64748b" strokeWidth="1" fill="none">
          {/* Quadrant borders */}
          <rect x="32" y="28" width="352" height="176" rx="8" strokeDasharray="5 5" />
          <rect x="416" y="28" width="352" height="176" rx="8" strokeDasharray="5 5" />
          <rect x="32" y="232" width="352" height="176" rx="8" strokeDasharray="5 5" />
          <rect x="416" y="232" width="352" height="176" rx="8" strokeDasharray="5 5" />

          {/* Parallel 45 deg hatching hints */}
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={`ph-${i}`} x1={50 + i * 26} y1={48} x2={90 + i * 26} y2={184} strokeOpacity="0.45" />
          ))}

          {/* Cross-hatch hints */}
          {Array.from({ length: 10 }).map((_, i) => (
            <React.Fragment key={`ch-${i}`}>
              <line x1={436 + i * 30} y1={48} x2={476 + i * 30} y2={184} strokeOpacity="0.35" />
              <line x1={436 + i * 30} y1={184} x2={476 + i * 30} y2={48} strokeOpacity="0.28" />
            </React.Fragment>
          ))}

          {/* Contour cylinder arcs */}
          <ellipse cx="208" cy="274" rx="110" ry="24" strokeOpacity="0.5" />
          <path d="M98 274 L98 370 A110 24 0 0 0 318 370 L318 274" strokeOpacity="0.5" />
          <path d="M98 306 A110 24 0 0 0 318 306" strokeDasharray="4 4" strokeOpacity="0.4" />
          <path d="M98 338 A110 24 0 0 0 318 338" strokeDasharray="4 4" strokeOpacity="0.4" />

          {/* Stipple density guide */}
          <line x1="442" y1="320" x2="742" y2="320" strokeDasharray="3 5" strokeOpacity="0.45" />
        </g>
        <g fill="#475569" fontSize="11" fontWeight="600">
          <text x="44" y="46">1. Parallel Hatching</text>
          <text x="428" y="46">2. 30°–45° Cross-Hatching</text>
          <text x="44" y="250">3. Contour Cylinder Wrap</text>
          <text x="428" y="250">4. Stipple Density (Light → Core Dark)</text>
        </g>
      </svg>
    );
  }

  if (guide === 'value-bar') {
    return (
      <svg
        viewBox="0 0 800 440"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
        aria-hidden="true"
      >
        <g stroke="#64748b" strokeWidth="1.2" fill="none">
          {Array.from({ length: 9 }).map((_, idx) => {
            const x = 44 + idx * 79;
            return (
              <g key={`step-${idx}`}>
                <rect x={x} y={64} width={75} height={135} rx="6" />
                <text
                  x={x + 37}
                  y={52}
                  textAnchor="middle"
                  fill="#475569"
                  stroke="none"
                  fontSize="12"
                  fontWeight="700"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
          <rect x="44" y="246" width="707" height="118" rx="8" strokeDasharray="5 5" />
        </g>
        <text x="44" y="236" fill="#475569" fontSize="11" fontWeight="600">
          Continuous Pressure Gradient Ribbon (1 Highlight → 9 Deepest Dark)
        </text>
      </svg>
    );
  }

  if (guide === 'comma-arcs') {
    return (
      <svg
        viewBox="0 0 800 440"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        aria-hidden="true"
      >
        <g stroke="#64748b" strokeWidth="1.2" fill="none" strokeDasharray="5 5">
          {/* Baseline */}
          <line x1="40" y1="180" x2="760" y2="180" />
          <line x1="40" y1="360" x2="760" y2="360" />

          {/* Comma stroke arcs */}
          {[95, 195, 295, 395].map((cx, i) => (
            <path
              key={`comma-${i}`}
              d={`M ${cx} 75 C ${cx + 38} 82, ${cx + 25} 145, ${cx - 10} 170`}
            />
          ))}

          {/* Double-stroke leaf outlines */}
          {[520, 650].map((cx, i) => (
            <g key={`leaf-${i}`}>
              <line x1={cx} y1="65" x2={cx} y2="180" />
              <path d={`M ${cx} 65 C ${cx - 38} 95, ${cx - 34} 150, ${cx} 175`} />
              <path d={`M ${cx} 65 C ${cx + 38} 95, ${cx + 34} 150, ${cx} 175`} />
            </g>
          ))}

          {/* Flowing S-ribbon guide */}
          <path d="M 65 295 C 190 220, 310 380, 440 295 C 570 215, 665 370, 745 280" />
        </g>
        <g fill="#475569" fontSize="11" fontWeight="600">
          <text x="44" y="44">Comma Swell → Taper Release</text>
          <text x="495" y="44">2-Stroke Botanical Leaves</text>
          <text x="44" y="236">Chisel Ribbon Flow Curve</text>
        </g>
      </svg>
    );
  }

  // sphere-light
  return (
    <svg
      viewBox="0 0 800 440"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-50"
      aria-hidden="true"
    >
      <g stroke="#64748b" strokeWidth="1.3" fill="none">
        {/* Light ray arrow */}
        <line x1="115" y1="54" x2="215" y2="124" strokeDasharray="4 4" />
        <polygon points="215,124 202,121 209,111" fill="#64748b" />
        {/* Sphere outline */}
        <circle cx="385" cy="215" r="120" />
        {/* Highlight marker */}
        <circle cx="332" cy="162" r="22" strokeDasharray="3 3" />
        {/* Terminator ellipse */}
        <path d="M 332 108 C 402 155, 405 265, 336 322" strokeDasharray="6 4" />
        {/* Horizon / ground line */}
        <line x1="90" y1="335" x2="710" y2="335" strokeDasharray="5 5" />
        {/* Cast shadow ellipse */}
        <ellipse cx="525" cy="340" rx="135" ry="26" strokeDasharray="5 5" />
      </g>
      <g fill="#475569" fontSize="11" fontWeight="600">
        <text x="72" y="46">45° Light Source</text>
        <text x="304" y="134">Highlight</text>
        <text x="394" y="218">Core Shadow</text>
        <text x="492" y="378">Cast Shadow &amp; Occlusion</text>
      </g>
    </svg>
  );
}

export function PaintingSketchingBranch() {
  const skill = getSkill('painting-sketching')!;
  const { user, isMockMode } = useAuth();
  const { addToast } = useToastContext();

  // Filter & curriculum state
  const [activeTrack, setActiveTrack] = useState<'all' | PaintingTrackId>('all');
  const [activeMedium, setActiveMedium] = useState<'all' | PaintingMedium>('all');
  const [expandedDrillId, setExpandedDrillId] = useState<string>(paintingDrills[0].id);

  // Synced progress state
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [togglingDrillId, setTogglingDrillId] = useState<string | null>(null);
  const [progressRefreshKey, setProgressRefreshKey] = useState(0);
  const [postsRefreshKey, setPostsRefreshKey] = useState(0);

  // 5-Minute Daily Warm-Up Timer state
  const [warmUpSecondsLeft, setWarmUpSecondsLeft] = useState(WARMUP_DURATION_SECONDS);
  const [warmUpRunning, setWarmUpRunning] = useState(false);
  const [warmUpPromptIdx, setWarmUpPromptIdx] = useState(0);

  // Interactive Practice Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const strokesRef = useRef<CanvasStroke[]>([]);
  const activeStrokeRef = useRef<CanvasStroke | null>(null);
  const [strokeCount, setStrokeCount] = useState(0);

  const [activeTool, setActiveTool] = useState<CanvasToolId>('pencil-2b');
  const [strokeColor, setStrokeColor] = useState<string>('#1f2937');
  const [strokeOpacity, setStrokeOpacity] = useState<number>(0.85);
  const [strokeSize, setStrokeSize] = useState<number>(8);
  const [activeGuide, setActiveGuide] = useState<GuideOverlayId>('none');
  const [artworkTitle, setArtworkTitle] = useState('');
  const [savingToBoard, setSavingToBoard] = useState(false);

  // Load initial progress for drill cards
  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) {
        if (active) setCompletedIds(new Set());
        return;
      }
      const list = await getSkillProgress(user.id, 'painting-sketching');
      if (!active) return;
      setCompletedIds(new Set(list.filter(item => item.completed).map(item => item.module_id)));
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id, progressRefreshKey]);

  const handleProgressUpdated = useCallback((progress: SkillProgress[]) => {
    setCompletedIds(new Set(progress.filter(item => item.completed).map(item => item.module_id)));
  }, []);

  const handleToggleDrill = async (drill: PaintingDrill) => {
    if (!user?.id) {
      addToast(
        'info',
        'Sign in to save progress',
        'Create an account or use Demo Mode to track completed drills.',
      );
      return;
    }

    const nextCompleted = !completedIds.has(drill.id);
    setTogglingDrillId(drill.id);

    // Optimistic update
    setCompletedIds(prev => {
      const next = new Set(prev);
      if (nextCompleted) next.add(drill.id);
      else next.delete(drill.id);
      return next;
    });

    const { error } = await toggleModuleComplete(
      user.id,
      'painting-sketching',
      drill.id,
      nextCompleted,
    );
    setTogglingDrillId(null);

    if (error) {
      setCompletedIds(prev => {
        const reverted = new Set(prev);
        if (nextCompleted) reverted.delete(drill.id);
        else reverted.add(drill.id);
        return reverted;
      });
      addToast('error', 'Could not update drill progress', error.message);
      return;
    }

    setProgressRefreshKey(k => k + 1);
    addToast(
      nextCompleted ? 'success' : 'info',
      nextCompleted ? `Drill completed: ${drill.title}` : `Marked incomplete: ${drill.title}`,
    );
  };

  // Warm-Up Timer effect
  useEffect(() => {
    if (!warmUpRunning) return;
    const id = window.setInterval(() => {
      setWarmUpSecondsLeft(prev => {
        if (prev <= 1) {
          setWarmUpRunning(false);
          setWarmUpPromptIdx(i => (i + 1) % warmUpPrompts.length);
          addToast(
            'success',
            '5-Minute Warm-Up Complete!',
            'Your hand and eye are warmed up — ready for focused drills.',
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [warmUpRunning, addToast]);

  const handleResetWarmUp = () => {
    setWarmUpRunning(false);
    setWarmUpSecondsLeft(WARMUP_DURATION_SECONDS);
  };

  const handleCyclePrompt = () => {
    setWarmUpPromptIdx(i => (i + 1) % warmUpPrompts.length);
  };

  const currentWarmUp = warmUpPrompts[warmUpPromptIdx];
  const warmUpProgressPct = Math.round(
    ((WARMUP_DURATION_SECONDS - warmUpSecondsLeft) / WARMUP_DURATION_SECONDS) * 100,
  );

  // Filtered drills
  const filteredDrills = useMemo(
    () =>
      paintingDrills.filter(d => {
        if (activeTrack !== 'all' && d.track !== activeTrack) return false;
        if (activeMedium !== 'all' && !d.mediums.includes(activeMedium)) return false;
        return true;
      }),
    [activeTrack, activeMedium],
  );

  // ================= INTERACTIVE PRACTICE CANVAS =================
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrapper = canvasWrapperRef.current;
    if (!canvas || !wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    for (const stroke of strokesRef.current) {
      renderStrokeToContext(ctx, stroke, rect.width, rect.height);
    }
    if (activeStrokeRef.current) {
      renderStrokeToContext(ctx, activeStrokeRef.current, rect.width, rect.height);
    }
  }, []);

  useEffect(() => {
    redrawCanvas();
    const wrapper = canvasWrapperRef.current;
    if (!wrapper) return;

    const observer = new ResizeObserver(() => {
      redrawCanvas();
    });
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [redrawCanvas]);

  const toNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
      pressure: e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = toNormalizedPoint(e);
    if (!pt) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const stroke: CanvasStroke = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tool: activeTool,
      color: strokeColor,
      opacity: strokeOpacity,
      size: strokeSize,
      seed: Math.floor(Math.random() * 1_000_000_000),
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    redrawCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = activeStrokeRef.current;
    if (!active) return;
    const pt = toNormalizedPoint(e);
    if (!pt) return;

    const last = active.points[active.points.length - 1];
    const dist = Math.hypot(pt.nx - last.nx, pt.ny - last.ny);
    if (dist < 0.0015) return;

    active.points.push(pt);
    redrawCanvas();
  };

  const finishStroke = () => {
    const active = activeStrokeRef.current;
    if (!active) return;
    strokesRef.current = [...strokesRef.current, active];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
  };

  const handleClearCanvas = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawCanvas();
    addToast('info', 'Canvas cleared');
  };

  const handlePracticeDrillOnCanvas = (drill: PaintingDrill) => {
    setActiveTool(drill.recommendedCanvasTool);
    setActiveGuide(drill.recommendedGuide);
    setArtworkTitle(`${drill.title} Study`);
    canvasWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    addToast('info', 'Canvas configured for drill', `Tool and guide overlay set for ${drill.title}.`);
  };

  const handleSaveToBoard = async () => {
    if (strokesRef.current.length === 0) {
      addToast('warning', 'Canvas is empty', 'Sketch or paint a few strokes before saving to the board.');
      return;
    }

    const authorUser = user ?? (isMockMode ? mockProfile : null);
    if (!authorUser) {
      addToast('info', 'Sign in required', 'Please sign in to publish your practice study to the board.');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;

    setSavingToBoard(true);
    try {
      // Composite onto warm paper background
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const exportCtx = exportCanvas.getContext('2d');
      if (!exportCtx) throw new Error('Canvas export context unavailable');

      exportCtx.fillStyle = '#fbf8f1';
      exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      exportCtx.drawImage(canvas, 0, 0);

      const blob = await new Promise<Blob | null>(resolve =>
        exportCanvas.toBlob(resolve, 'image/png'),
      );
      if (!blob) throw new Error('Failed to encode canvas image');
      const file = new File([blob], `painting-practice-${Date.now()}.png`, { type: 'image/png' });
      const { url, error: uploadError } = await uploadPostImage(file, authorUser.id);
      if (uploadError || !url) {
        throw uploadError ?? new Error('Image upload failed');
      }
      const imageUrl = url;
      const uploadedStorageUrl = isMockMode ? null : url;

      const toolLabel = CANVAS_TOOLS.find(t => t.id === activeTool)?.label ?? activeTool;
      const guideLabel = GUIDE_OVERLAYS.find(g => g.id === activeGuide)?.label ?? 'Freehand';
      const title = artworkTitle.trim() || `Painting & Sketching Practice — ${toolLabel}`;

      const { error: postError } = await createPost({
        user_id: authorUser.id,
        type: 'pin',
        title,
        content: `Created in the Painting & Sketching Practice Canvas using **${toolLabel}** (${guideLabel === 'None' ? 'Freehand' : `${guideLabel} guide`}, ${strokesRef.current.length} strokes).`,
        image_url: imageUrl,
        skill_tag: 'painting-sketching',
        tags: ['painting-sketching', activeTool, 'practice-study'],
        is_public: true,
        profiles: {
          username: authorUser.username,
          full_name: authorUser.full_name,
          avatar_url: authorUser.avatar_url,
        },
      });

      if (postError) {
        if (uploadedStorageUrl) {
          await deleteStorageFile(POST_IMAGES_BUCKET, uploadedStorageUrl);
        }
        throw postError;
      }

      setPostsRefreshKey(k => k + 1);
      addToast('success', 'Saved to Inspiration Board!', `"${title}" has been pinned to Painting & Sketching.`);
    } catch (err) {
      addToast(
        'error',
        'Could not save practice piece',
        err instanceof Error ? err.message : 'Unexpected error while saving.',
      );
    } finally {
      setSavingToBoard(false);
    }
  };

  const activeToolMeta = CANVAS_TOOLS.find(t => t.id === activeTool) ?? CANVAS_TOOLS[0];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-violet-50 via-fuchsia-50/70 to-surface p-6 sm:p-8 dark:from-violet-950/60 dark:via-fuchsia-950/35 dark:to-surface">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                <Paintbrush className="h-3.5 w-3.5" />
                Atelier Studio
              </Badge>
              <Badge variant="outline">Pencil Sketching · Brush Strokes</Badge>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-text sm:text-4xl">
              {skill.title}
            </h1>
            <p className="text-sm leading-relaxed text-text-muted sm:text-base">
              {skill.description}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-border bg-surface/85 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">Drills Mastered</p>
              <p className="mt-0.5 text-xl font-bold text-text">
                {completedIds.size}/{paintingDrills.length}
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-surface/85 px-4 py-3 text-center backdrop-blur-sm">
              <p className="text-xs font-medium text-text-muted">Warm-Up Timer</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-primary">
                {formatCountdown(warmUpSecondsLeft)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: 5-Minute Daily Warm-Up Timer */}
      <section>
        <Card className="overflow-hidden border-primary/25">
          <CardHeader className="bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  5-Minute Daily Warm-Up Timer
                </CardTitle>
                <CardDescription className="mt-1">
                  Loosen your shoulder and calibrate pressure before starting structured drills.
                </CardDescription>
              </div>
              <Badge variant={warmUpRunning ? 'success' : 'primary'}>
                {warmUpRunning ? 'Session Active' : warmUpSecondsLeft === 0 ? 'Completed' : 'Ready (5:00)'}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-5">
            <div className="grid gap-5 lg:grid-cols-[260px_1fr] lg:items-center">
              {/* Countdown Display */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-bg/70 p-5 text-center">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Countdown
                </span>
                <p className="mt-1 font-mono text-4xl font-bold tracking-tight text-text">
                  {formatCountdown(warmUpSecondsLeft)}
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border/60">
                  <div
                    className="h-full rounded-full bg-violet-600 transition-all duration-300 dark:bg-violet-400"
                    style={{ width: `${warmUpProgressPct}%` }}
                  />
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant={warmUpRunning ? 'secondary' : 'primary'}
                    leftIcon={warmUpRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    onClick={() => {
                      if (warmUpSecondsLeft === 0) setWarmUpSecondsLeft(WARMUP_DURATION_SECONDS);
                      setWarmUpRunning(r => !r);
                    }}
                  >
                    {warmUpRunning ? 'Pause' : warmUpSecondsLeft === 0 ? 'Restart' : 'Start'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<RotateCcw className="h-4 w-4" />}
                    onClick={handleResetWarmUp}
                  >
                    Reset
                  </Button>
                </div>
              </div>

              {/* Rotating Prompt */}
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-bg/50 p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="accent" size="sm">
                        Prompt {warmUpPromptIdx + 1}/{warmUpPrompts.length}
                      </Badge>
                      <Badge variant="outline" size="sm">
                        {currentWarmUp.recommendedTool}
                      </Badge>
                    </div>
                    <h3 className="text-base font-bold text-text">{currentWarmUp.title}</h3>
                  </div>

                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                    onClick={handleCyclePrompt}
                  >
                    Next Prompt
                  </Button>
                </div>

                <p className="text-sm leading-relaxed text-text-muted">{currentWarmUp.prompt}</p>

                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>
                    <strong className="text-text">Focus:</strong> {currentWarmUp.focus}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Interactive Practice Canvas */}
      <section>
        <Card className="overflow-hidden">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5 text-primary" />
                  Interactive Practice Canvas
                </CardTitle>
                <CardDescription className="mt-1">
                  Test graphite grades (HB, 2B, 6B) and brush profiles (Flat, Round, Dry-Brush) with
                  live guide overlays, then pin your study directly to the board.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  {activeToolMeta.label} · {activeToolMeta.hint}
                </Badge>
                <Badge variant="default">{strokeCount} strokes</Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Tool & Control Bar */}
            <div className="grid gap-3 rounded-2xl border border-border bg-bg/60 p-3.5 lg:grid-cols-[1.2fr_1fr]">
              {/* Pencil & Brush Mode Buttons */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                    <Pencil className="h-3.5 w-3.5" />
                    Pencil:
                  </span>
                  {CANVAS_TOOLS.filter(t => t.group === 'Pencil').map(tool => {
                    const active = activeTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        title={tool.hint}
                        onClick={() => setActiveTool(tool.id)}
                        className={cn(
                          'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
                          active
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : 'border-border bg-surface text-text hover:border-primary/40',
                        )}
                      >
                        {tool.label}
                      </button>
                    );
                  })}

                  <span className="ml-2 mr-1 inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                    <Brush className="h-3.5 w-3.5" />
                    Brush:
                  </span>
                  {CANVAS_TOOLS.filter(t => t.group === 'Brush').map(tool => {
                    const active = activeTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        title={tool.hint}
                        onClick={() => setActiveTool(tool.id)}
                        className={cn(
                          'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
                          active
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : 'border-border bg-surface text-text hover:border-primary/40',
                        )}
                      >
                        {tool.label}
                      </button>
                    );
                  })}
                </div>

                {/* Color Swatches & Custom Input */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-text-muted">Pigment:</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_SWATCHES.map(swatch => {
                      const selected = strokeColor.toLowerCase() === swatch.hex.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          title={swatch.name}
                          aria-label={`Select color ${swatch.name}`}
                          onClick={() => setStrokeColor(swatch.hex)}
                          className={cn(
                            'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110',
                            selected ? 'border-primary ring-2 ring-primary/40 scale-110' : 'border-white/70 dark:border-black/40',
                          )}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      );
                    })}
                    <label
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] font-medium text-text-muted hover:border-primary/40"
                      title="Custom color"
                    >
                      <input
                        type="color"
                        value={strokeColor}
                        onChange={e => setStrokeColor(e.target.value)}
                        aria-label="Custom brush color"
                        className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                      />
                      Custom
                    </label>
                  </div>
                </div>
              </div>

              {/* Sliders & Guide Selector */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="flex flex-col justify-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
                  <span className="flex items-center justify-between font-medium text-text-muted">
                    <span>Stroke Size</span>
                    <span className="font-mono font-semibold text-text">{strokeSize}px</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={40}
                    step={1}
                    value={strokeSize}
                    onChange={e => setStrokeSize(Number(e.target.value))}
                    className="accent-primary"
                  />
                </label>

                <label className="flex flex-col justify-center gap-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
                  <span className="flex items-center justify-between font-medium text-text-muted">
                    <span>Opacity</span>
                    <span className="font-mono font-semibold text-text">
                      {Math.round(strokeOpacity * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={strokeOpacity}
                    onChange={e => setStrokeOpacity(Number(e.target.value))}
                    className="accent-primary"
                  />
                </label>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-muted">
                    <Eye className="h-3.5 w-3.5" />
                    Guide:
                  </span>
                  {GUIDE_OVERLAYS.map(guide => (
                    <button
                      key={guide.id}
                      type="button"
                      onClick={() => setActiveGuide(guide.id)}
                      className={cn(
                        'rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors',
                        activeGuide === guide.id
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-border bg-surface text-text-muted hover:text-text',
                      )}
                    >
                      {guide.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Warm Paper Canvas Surface + Crisp Layered Guide Overlay */}
            <div
              ref={canvasWrapperRef}
              className="relative h-[340px] w-full overflow-hidden rounded-2xl border-2 border-border bg-[#fbf8f1] shadow-inner sm:h-[440px]"
            >
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                className="block h-full w-full cursor-crosshair touch-none"
              />
              <GuideOverlaySvg guide={activeGuide} />

              {strokeCount === 0 && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-stone-300/80 bg-white/85 px-3.5 py-1 text-xs font-medium text-stone-600 shadow-sm backdrop-blur-sm">
                  Sketch or paint with mouse, touch, or stylus — guides won&apos;t bake into your saved PNG
                </div>
              )}
            </div>

            {/* Canvas Action Footer */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={strokeCount === 0}
                  leftIcon={<Undo2 className="h-4 w-4" />}
                  onClick={handleUndo}
                >
                  Undo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={strokeCount === 0}
                  leftIcon={<Eraser className="h-4 w-4" />}
                  onClick={handleClearCanvas}
                >
                  Clear
                </Button>
              </div>

              <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                <input
                  type="text"
                  value={artworkTitle}
                  onChange={e => setArtworkTitle(e.target.value)}
                  placeholder="Optional title (e.g. 9-Step Value & Sphere Study)"
                  className="min-w-[210px] flex-1 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text placeholder:text-text-muted focus:border-primary focus:outline-none sm:max-w-xs"
                />
                <Button
                  size="sm"
                  variant="primary"
                  isLoading={savingToBoard}
                  leftIcon={<Share2 className="h-4 w-4" />}
                  onClick={handleSaveToBoard}
                >
                  Save to Board
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Section 3: Two-Track Curriculum & Interactive Drill Cards */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-text">
              Structured Training Curriculum
            </h2>
            <p className="text-sm text-text-muted">
              8 progressive drills across Pencil Sketching &amp; Painting Brush Strokes — synced directly with your Progress Tracker.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            {/* Track Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {TRACK_TABS.map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTrack(tab.id)}
                  className={cn(
                    'rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all',
                    activeTrack === tab.id
                      ? 'border-primary bg-primary text-white shadow-sm'
                      : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Medium Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                Medium:
              </span>
              {MEDIUM_FILTERS.map(filter => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveMedium(filter.id)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors',
                    activeMedium === filter.id
                      ? 'border-violet-500/40 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                      : 'border-border bg-surface text-text-muted hover:text-text',
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredDrills.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <Layers className="h-8 w-8 text-text-muted" />
              <p className="mt-2 text-sm font-semibold text-text">
                No drills match this track and medium combination.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => {
                  setActiveTrack('all');
                  setActiveMedium('all');
                }}
              >
                Reset Filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredDrills.map(drill => {
              const isCompleted = completedIds.has(drill.id);
              const isExpanded = expandedDrillId === drill.id;
              const isSaving = togglingDrillId === drill.id;

              return (
                <Card
                  key={drill.id}
                  className={cn(
                    'flex flex-col justify-between transition-all',
                    isCompleted && 'border-emerald-500/40 bg-emerald-500/[0.03]',
                  )}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant={drill.track === 'pencil' ? 'default' : 'primary'}
                            size="sm"
                          >
                            {drill.track === 'pencil' ? 'Pencil Track' : 'Brush Track'} · Drill{' '}
                            {drill.drillNumber}
                          </Badge>
                          {drill.mediums.map(med => (
                            <Badge key={med} variant="outline" size="sm">
                              {MEDIUM_LABEL[med]}
                            </Badge>
                          ))}
                          <Badge variant="outline" size="sm">
                            <Clock className="h-3 w-3" />
                            {drill.estimatedMinutes}m
                          </Badge>
                        </div>

                        <CardTitle className="text-base sm:text-lg">{drill.title}</CardTitle>
                      </div>

                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => handleToggleDrill(drill)}
                        aria-label={
                          isCompleted
                            ? `Mark ${drill.title} incomplete`
                            : `Mark ${drill.title} complete`
                        }
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all active:scale-90',
                          isCompleted
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'border-border bg-surface text-text-muted hover:border-primary/50 hover:text-primary',
                          isSaving && 'opacity-50',
                        )}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                    </div>

                    <CardDescription className="mt-1 leading-relaxed">
                      {drill.summary}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Recommended Tools */}
                    <div className="flex flex-wrap gap-1.5">
                      {drill.recommendedTools.map(tool => (
                        <span
                          key={tool}
                          className="rounded-lg border border-border bg-bg px-2.5 py-1 text-[11px] font-medium text-text"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>

                    {/* Step-by-Step + Mistakes + Completion Criteria */}
                    {isExpanded && (
                      <div className="space-y-3 rounded-xl border border-border bg-bg/60 p-3.5 text-xs">
                        <div>
                          <p className="font-semibold text-text">Step-by-Step Drill</p>
                          <ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-text-muted">
                            {drill.steps.map((step, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ol>
                        </div>

                        <div className="border-t border-border/70 pt-2.5">
                          <p className="font-semibold text-rose-600 dark:text-rose-400">
                            Common Mistakes to Avoid
                          </p>
                          <ul className="mt-1 list-disc space-y-1 pl-4 text-text-muted">
                            {drill.commonMistakes.map((mistake, idx) => (
                              <li key={idx}>{mistake}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="border-t border-border/70 pt-2.5">
                          <p className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Completion Criteria
                          </p>
                          <p className="mt-0.5 leading-relaxed text-text-muted">
                            {drill.completionCriteria}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setExpandedDrillId(isExpanded ? '' : drill.id)}
                        >
                          {isExpanded ? 'Hide Details' : 'View Steps & Tips'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Paintbrush className="h-3.5 w-3.5" />}
                          onClick={() => handlePracticeDrillOnCanvas(drill)}
                        >
                          Practice on Canvas
                        </Button>
                      </div>

                      <Button
                        size="sm"
                        variant={isCompleted ? 'secondary' : 'primary'}
                        isLoading={isSaving}
                        onClick={() => handleToggleDrill(drill)}
                      >
                        {isCompleted ? 'Completed' : 'Mark Done'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 4: Progress Tracker */}
      <ProgressTracker
        skillSlug="painting-sketching"
        skillTitle={skill.title}
        modules={skill.modules}
        externalRefreshKey={progressRefreshKey}
        onProgressUpdated={handleProgressUpdated}
      />

      {/* Section 5: Related Community Posts */}
      <RelatedCommunityPosts
        key={postsRefreshKey}
        skillSlug="painting-sketching"
        skillTitle={skill.title}
      />
    </div>
  );
}

export default PaintingSketchingBranch;
