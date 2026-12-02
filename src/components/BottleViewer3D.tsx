import React, { useState, useEffect, useMemo, useId } from 'react';
import bottleBrandsRaw from '../bottle-brands.json';
import { type SponsorCartonData } from './CartonViewer3D';
import '../bottle-isolated.css';

export interface BottleBrandData {
  id: string;
  name: string;
  legal: string;
  logo: string;
  logow: number;
  bg1: string;
  bg2: string;
  ink: string;
  acc: string;
  roof: string;
  roofink: string;
  hfont: string;
  hsize: number;
  fKick: string;
  fHead: string;
  fSub: string;
  fTags: string;
  fFoot: string;
  aKick: string;
  aHead: string;
  aItems: string;
  aFoot: string;
  bKick: string;
  bHead: string;
  bStyle: string;
  bItems: string;
  bFoot: string;
  cKick: string;
  cHead: string;
  cQr: string;
  web: string;
  email: string;
  phone: string;
  insta: string;
  cNote: string;
  qrSvg: string;
}

export const BOTTLE_BRANDS: BottleBrandData[] = bottleBrandsRaw as BottleBrandData[];

const FONTS: Record<string, { f: string; w: number; st: string; s: string; c: string; ls: string }> = {
  grotesk: { f: 'Archivo, sans-serif', w: 900, st: '78%', s: 'normal', c: 'uppercase', ls: '-.5px' },
  serif: { f: 'Fraunces, serif', w: 500, st: '100%', s: 'normal', c: 'none', ls: '-.5px' },
  rounded: { f: '"Plus Jakarta Sans", sans-serif', w: 800, st: '100%', s: 'normal', c: 'none', ls: '-1px' },
  geometric: { f: 'Outfit, sans-serif', w: 900, st: '100%', s: 'normal', c: 'uppercase', ls: '-.5px' },
  elegant: { f: '"Playfair Display", serif', w: 800, st: '100%', s: 'italic', c: 'none', ls: '-.3px' }
};

const ICON: Record<string, string> = {
  web: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>'
};

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

const rich = (v: unknown) =>
  esc(v).replace(/\*(.+?)\*/g, '<span class="acc">$1</span>').replace(/\n/g, '<br>');

const splitLines = (v: unknown) =>
  String(v || '')
    .split('\n')
    .map(x => x.trim())
    .filter(Boolean);

const isPh = (v: unknown) => !v || /^\[.*\]$/.test(String(v).trim());

const prettyUrl = (v: unknown) =>
  String(v || '')
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');

const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(x => {
    const k = x / 255;
    return k <= 0.03928 ? k / 12.92 : Math.pow((k + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

function renderItem(line: string): string {
  const idx = line.indexOf(':');
  return idx > 0 && idx < 40
    ? `<b>${esc(line.slice(0, idx))}</b>${esc(line.slice(idx))}`
    : esc(line);
}

function renderSideB(S: BottleBrandData): string {
  const L = splitLines(S.bItems);
  if (S.bStyle === 'cards') {
    return `<div class="items">${L.map(l => `<div class="card">${renderItem(l)}</div>`).join('')}</div>`;
  }
  if (S.bStyle === 'quotes') {
    return `<div class="items">${L.map(l => `<div class="quote">${esc(l)}</div>`).join('')}</div>`;
  }
  if (S.bStyle === 'stat') {
    const [h, ...r] = L;
    return `<div class="stat">${esc(h || '')}</div><div class="items">${r.map(l => `<div class="it"><span>${renderItem(l)}</span></div>`).join('')}</div>`;
  }
  return `<div class="items">${L.map((l, i) => `<div class="step"><div class="n">${i + 1}</div><div>${renderItem(l)}</div></div>`).join('')}</div>`;
}

function buildBottleLabelHtml(S: BottleBrandData): string {
  const ppm = '<div class="ppm"><b>PAANI POP!</b><span>FREE WATER · 500 ML</span></div>';
  const mark = S.logo
    ? `<img class="blogo" src="${S.logo}" alt="${esc(S.name)}" style="--logow:${S.logow || 170}px">`
    : `<div class="name">${esc(S.name)}</div>`;

  const tagsHtml = S.fTags
    ? `<div class="tags">${S.fTags
        .split(',')
        .map(x => x.trim())
        .filter(Boolean)
        .map(x => `<span>${esc(x)}</span>`)
        .join('')}</div>`
    : '';

  const front = `${mark}<div style="margin-top:auto"><div class="kick" style="margin-bottom:7px">${esc(S.fKick)}</div><h2 class="h">${rich(S.fHead)}</h2><p class="sub">${rich(S.fSub)}</p>${tagsHtml}</div><div style="margin-top:auto;padding-top:8px">${S.fFoot ? `<div class="foot" style="font-weight:700;margin-bottom:6px">${rich(S.fFoot)}</div>` : ''}${ppm}</div>`;

  const sideA = `<div class="kick">${esc(S.aKick)}</div><h3 class="h">${rich(S.aHead)}</h3><div class="items">${splitLines(S.aItems)
    .map(l => `<div class="it"><span>${renderItem(l)}</span></div>`)
    .join('')}</div><div style="margin-top:auto" class="foot">${rich(S.aFoot)}</div>`;

  const contactItems = (['web', 'email', 'phone', 'insta'] as const)
    .filter(k => S[k] !== '')
    .map(k => {
      const val = S[k];
      const shown = isPh(val) ? val : k === 'web' ? prettyUrl(val) : val;
      const phStyle = isPh(val) ? 'border-bottom:1.5px dashed currentColor;opacity:.75' : '';
      return `<li><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg><span style="${phStyle}">${esc(shown)}</span></li>`;
    })
    .join('');

  const backLogo =
    S.logo && !S.cNote
      ? `<img src="${S.logo}" alt="" aria-hidden="true" style="max-width:80px;max-height:30px;object-fit:contain;margin-top:8px;display:block">`
      : '';

  const back = `<div class="kick">${esc(S.cKick)}</div><h3 class="h" style="font-size:16px">${rich(S.cHead)}</h3><div class="qrrow"><div class="qr">${S.qrSvg}</div><div><div class="qrlabel">${esc(S.cQr)}</div>${backLogo}</div></div><ul class="contacts">${contactItems}</ul>${S.cNote ? `<div class="note">${rich(S.cNote)}</div>` : ''}<div style="margin-top:auto"></div><div class="legal">Packaged drinking water · 500 ml · Free, not for sale. Sponsored by ${esc(S.legal || S.name)} via PaaniPop!</div>`;

  const sideB = `<div class="kick">${esc(S.bKick)}</div><h3 class="h">${rich(S.bHead)}</h3>${renderSideB(S)}<div style="margin-top:auto" class="foot">${rich(S.bFoot)}</div><div class="adhere"><b>YOUR BRAND ON THIS BOTTLE?</b><span class="adl">Advertise with PaaniPop!</span><span class="adc">paani-pop.web.app</span></div><div style="margin-top:6px">${ppm}</div>`;

  return `<div class="zone" data-z="front">${front}</div><div class="zone" data-z="sideA">${sideA}</div><div class="zone" data-z="back">${back}</div><div class="zone" data-z="sideB">${sideB}</div>`;
}

// Cylinder slicing parameters from bottle-template.html
const N_SLICES = 36;
const LABEL_WIDTH = 840;
const SLICE_WIDTH = LABEL_WIDTH / N_SLICES; // 23.3333px
const CYL_RADIUS = SLICE_WIDTH / (2 * Math.tan(Math.PI / N_SLICES)); // ~133.52px

const VIEW_ANGLES: Record<'front' | 'sideA' | 'back' | 'sideB', number> = {
  front: -45,
  sideA: -135,
  back: -225,
  sideB: -315
};

interface BottleViewer3DProps {
  carton: SponsorCartonData;
  scale?: number;
  autoSpin?: boolean;
  hideControls?: boolean;
  stageHeight?: number;
  translateYOffset?: number;
}

export function BottleViewer3D({
  carton,
  scale = 0.43,
  autoSpin = true,
  hideControls = false,
  stageHeight = 420,
  translateYOffset = 0
}: BottleViewer3DProps) {
  const uid = useId().replace(/:/g, '');
  const [view, setView] = useState<'spin' | 'front' | 'sideA' | 'back' | 'sideB'>(
    autoSpin ? 'spin' : 'front'
  );
  const [ry, setRy] = useState(-45);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, startRy: -45 });

  // Find matching rich bottle brand record (or fallback to first custom-empty)
  const brand = useMemo(() => {
    return BOTTLE_BRANDS.find(b => b.id === carton.id) || BOTTLE_BRANDS[0];
  }, [carton.id]);

  const labelHtml = useMemo(() => buildBottleLabelHtml(brand), [brand]);

  const bottleVars = useMemo(() => {
    const F = FONTS[brand.hfont] || FONTS.grotesk;
    const dark = luminance(brand.bg1) < 0.35;
    return {
      '--bg1': brand.bg1,
      '--bg2': brand.bg2,
      '--b-ink': brand.ink,
      '--acc': brand.acc,
      '--hfont': F.f,
      '--hweight': String(F.w),
      '--hstretch': F.st,
      '--hstyle': F.s,
      '--hcase': F.c,
      '--hls': F.ls,
      '--hsize': `${brand.hsize || 28}px`,
      '--card': dark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.72)',
      '--cardb': dark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.12)'
    } as React.CSSProperties;
  }, [brand]);

  useEffect(() => {
    if (view !== 'spin') return;
    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      setRy(prev => prev - dt * 0.02);
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [view]);

  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, startRy: ry });
    setView('front');
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    setRy(dragStart.startRy + dx * 0.5);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const setFixedView = (targetView: 'front' | 'sideA' | 'back' | 'sideB') => {
    setView(targetView);
    let target = VIEW_ANGLES[targetView];
    while (target - ry > 180) target -= 360;
    while (ry - target > 180) target += 360;
    setRy(target);
  };

  const bwrapW = 300 * scale;
  const bwrapH = 900 * scale;

  return (
    <div className="pp-bottle-root" style={bottleVars}>
      {/* 3D Viewport Stage */}
      <div
        className="bstage"
        style={{ height: `${stageHeight}px` }}
        aria-label="3D bottle preview, drag to rotate"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          className="bwrap"
          style={{
            width: `${bwrapW}px`,
            height: `${bwrapH}px`,
            transform: `translateY(${translateYOffset}px)`
          }}
        >
          <div
            className="bottle"
            style={{
              transform: `scale(${scale})`
            }}
          >
            {/* Molded 500 ml PET Bottle SVG Contour */}
            <svg className="body" viewBox="0 0 300 900" aria-hidden="true">
              <defs>
                <linearGradient id={`pet-${uid}`} x1="0" x2="1">
                  <stop offset="0" stopColor="#b8d6ea" stopOpacity=".75" />
                  <stop offset=".18" stopColor="#e9f4fb" stopOpacity=".55" />
                  <stop offset=".32" stopColor="#ffffff" stopOpacity=".85" />
                  <stop offset=".45" stopColor="#dcecf7" stopOpacity=".45" />
                  <stop offset=".8" stopColor="#cfe3f1" stopOpacity=".55" />
                  <stop offset="1" stopColor="#9fc2dc" stopOpacity=".8" />
                </linearGradient>
                <linearGradient id={`water-${uid}`} x1="0" x2="1">
                  <stop offset="0" stopColor="#7fb4dd" stopOpacity=".55" />
                  <stop offset=".35" stopColor="#cfe6f7" stopOpacity=".35" />
                  <stop offset="1" stopColor="#6da5d2" stopOpacity=".6" />
                </linearGradient>
                <linearGradient id={`capg-${uid}`} x1="0" x2="1">
                  <stop offset="0" stopColor="#000" stopOpacity=".35" />
                  <stop offset=".3" stopColor="#fff" stopOpacity=".25" />
                  <stop offset=".55" stopColor="#000" stopOpacity="0" />
                  <stop offset="1" stopColor="#000" stopOpacity=".4" />
                </linearGradient>
                <clipPath id={`bclip-${uid}`}>
                  <path
                    id={`bpath-${uid}`}
                    d="M104 112 L104 150 C104 205 18 232 16 300 L16 820 C16 858 40 884 80 886 L220 886 C260 884 284 858 284 820 L284 300 C282 232 196 205 196 150 L196 112 Z"
                  />
                </clipPath>
              </defs>

              <ellipse cx="150" cy="892" rx="128" ry="10" fill="#000" opacity=".16" />
              <use
                href={`#bpath-${uid}`}
                fill={`url(#pet-${uid})`}
                stroke="#7aa6c6"
                strokeOpacity=".6"
                strokeWidth="2"
              />

              <g clipPath={`url(#bclip-${uid})`}>
                <rect x="0" y="236" width="300" height="660" fill={`url(#water-${uid})`} />
                <path
                  d="M0 238 Q75 228 150 238 T300 238"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity=".7"
                  strokeWidth="3"
                />
                <g fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="2">
                  <path d="M16 700 Q150 722 284 700" />
                  <path d="M16 730 Q150 752 284 730" />
                  <path d="M16 300 Q150 322 284 300" />
                </g>
                <rect x="44" y="160" width="14" height="700" rx="7" fill="#fff" opacity=".55" />
                <rect x="236" y="260" width="6" height="600" rx="3" fill="#fff" opacity=".3" />
              </g>

              {/* Tamper-Evident Neck Ring */}
              <rect
                x="98"
                y="104"
                width="104"
                height="14"
                rx="4"
                fill="#e3edf4"
                stroke="#7aa6c6"
                strokeOpacity=".6"
              />

              {/* Screw Cap */}
              <rect x="94" y="22" width="112" height="82" rx="10" fill={brand.roof} />
              <rect x="94" y="22" width="112" height="82" rx="10" fill={`url(#capg-${uid})`} />
              <g stroke="#000" strokeOpacity=".18" strokeWidth="2">
                <line x1="100" y1="34" x2="100" y2="96" />
                <line x1="108" y1="34" x2="108" y2="96" />
                <line x1="116" y1="34" x2="116" y2="96" />
                <line x1="124" y1="34" x2="124" y2="96" />
                <line x1="132" y1="34" x2="132" y2="96" />
                <line x1="140" y1="34" x2="140" y2="96" />
                <line x1="148" y1="34" x2="148" y2="96" />
                <line x1="156" y1="34" x2="156" y2="96" />
                <line x1="164" y1="34" x2="164" y2="96" />
                <line x1="172" y1="34" x2="172" y2="96" />
                <line x1="180" y1="34" x2="180" y2="96" />
                <line x1="188" y1="34" x2="188" y2="96" />
                <line x1="196" y1="34" x2="196" y2="96" />
              </g>
              <text
                x="150"
                y="72"
                textAnchor="middle"
                fontFamily="Archivo, sans-serif"
                fontWeight="900"
                fontSize="15"
                fill={brand.roofink}
                style={{ fontStretch: '78%' }}
              >
                POP!
              </text>
            </svg>

            {/* 36-Slice Cylindrical 3D Wraparound Label */}
            <div
              className="cyl"
              style={{
                transform: `perspective(1600px) rotateX(-6deg) rotateY(${ry}deg)`,
                transition:
                  isDragging || view === 'spin'
                    ? 'none'
                    : 'transform 0.7s cubic-bezier(0.3, 0.7, 0.2, 1)'
              }}
            >
              {Array.from({ length: N_SLICES }, (_, i) => (
                <div
                  key={i}
                  className="slice"
                  style={{
                    width: `${SLICE_WIDTH + 0.6}px`,
                    left: `${-SLICE_WIDTH / 2}px`,
                    transform: `rotateY(${(i * 360) / N_SLICES}deg) translateZ(${CYL_RADIUS.toFixed(2)}px)`
                  }}
                >
                  <div
                    className="lbl"
                    style={{ left: `${-i * SLICE_WIDTH}px` }}
                    dangerouslySetInnerHTML={{ __html: labelHtml }}
                  />
                </div>
              ))}
            </div>

            {/* Specular Cylindrical Lighting & Gloss Shade Overlay */}
            <div className="shade" />
          </div>
        </div>
      </div>

      {/* View Angle Switcher Controls */}
      {!hideControls && (
        <div
          className="views"
          style={{
            display: 'flex',
            gap: '8px',
            marginTop: '10px',
            flexWrap: 'wrap',
            justifyContent: 'center',
            zIndex: 10,
            position: 'relative'
          }}
        >
          {(['front', 'sideA', 'back', 'sideB'] as const).map(f => (
            <button
              key={f}
              type="button"
              style={{
                font: '700 13px/1 "DM Sans", sans-serif',
                border: '2px solid var(--ink)',
                background: view === f ? 'var(--ink)' : '#fff',
                color: view === f ? '#fff' : 'var(--ink)',
                padding: '9px 13px',
                borderRadius: '99px',
                cursor: 'pointer',
                minHeight: '38px',
                boxShadow: view === f ? 'inset 0 2px 4px rgba(0,0,0,0.2)' : 'none'
              }}
              onClick={() => setFixedView(f)}
            >
              {f === 'front' ? 'Front' : f === 'sideA' ? 'Side A' : f === 'back' ? 'Back · QR' : 'Side B'}
            </button>
          ))}
          <button
            type="button"
            style={{
              font: '800 13px/1 "DM Sans", sans-serif',
              border: '2px solid var(--ink)',
              borderRadius: '99px',
              padding: '9px 15px',
              cursor: 'pointer',
              minHeight: '38px',
              background: view === 'spin' ? 'var(--lime)' : '#fff',
              color: 'var(--ink)',
              boxShadow: view === 'spin' ? '2px 2px 0 var(--ink)' : 'none'
            }}
            onClick={() => setView('spin')}
          >
            {view === 'spin' ? '⚡ Spinning' : 'Spin'}
          </button>
        </div>
      )}
    </div>
  );
}
