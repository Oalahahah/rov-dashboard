import { useState, useEffect, useRef, useCallback } from "react";
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";

// ─── Design Tokens ───────────────────────────────────────────────────────────
const T = {
  navBg: '#061525',
  pageBg: '#e8f2fc',
  cardBg: '#ffffff',
  cardBorder: '#cce0f7',
  blue: '#1565c0',
  cyan: '#0288d1',
  accent: '#00b4d8',
  success: '#00c853',
  warning: '#ffa726',
  danger: '#ef5350',
  purple: '#7c4dff',
  textPrimary: '#0d1b2a',
  textSecondary: '#4a6a8a',
  textMuted: '#8aacca',
  font: "'Barlow', sans-serif",
  fontMono: "'JetBrains Mono', monospace",
  fontCond: "'Barlow Condensed', sans-serif",
};

// ─── Utilities ────────────────────────────────────────────────────────────────
function genHistory(base, spread, count = 20) {
  return Array.from({ length: count }, (_, i) => ({
    t: i,
    v: +(base + (Math.random() - 0.5) * spread * 2).toFixed(2)
  }));
}

function now() {
  const d = new Date();
  return `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}:${d.getSeconds().toString().padStart(2,'0')}`;
}

// ─── Circular SVG Gauge ───────────────────────────────────────────────────────
function CircularGauge({ value, min = 0, max = 100, label, unit, color = '#0288d1', size = 90, decimals = 1 }) {
  const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const r = size / 2 - 9;
  const cx = size / 2, cy = size / 2;
  const start = -220 * Math.PI / 180;
  const arc = 260 * Math.PI / 180;
  const end = start + arc * pct;
  const trkEnd = start + arc;
  const arcPath = (sa, ea) => {
    const x1 = cx + r * Math.cos(sa), y1 = cy + r * Math.sin(sa);
    const x2 = cx + r * Math.cos(ea), y2 = cy + r * Math.sin(ea);
    return `M ${x1} ${y1} A ${r} ${r} 0 ${ea - sa > Math.PI ? 1 : 0} 1 ${x2} ${y2}`;
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <path d={arcPath(start, trkEnd)} stroke="#dde9f8" strokeWidth={6} fill="none" strokeLinecap="round" />
        {pct > 0.01 && <path d={arcPath(start, end)} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" />}
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={size * 0.18} fontWeight="700" fill={T.textPrimary} fontFamily={T.fontMono}>
          {typeof value === 'number' ? value.toFixed(decimals) : '--'}
        </text>
        <text x={cx} y={cy + 15} textAnchor="middle" fontSize={9} fill={T.textMuted} fontFamily={T.font}>{unit}</text>
      </svg>
      <div style={{ fontSize: 10, color: T.textSecondary, fontFamily: T.fontCond, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'center' }}>{label}</div>
    </div>
  );
}

// ─── Sparkline ────────────────────────────────────────────────────────────────
function Sparkline({ data, color, h = 36 }) {
  if (!data?.length) return null;
  const vals = data.map(d => d.v);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const rng = hi - lo || 1;
  const W = 110;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * W},${h - ((v - lo) / rng) * (h - 4) - 2}`).join(' ');
  return (
    <svg width={W} height={h} style={{ display: 'block' }}>
      <polyline points={`0,${h} ${pts} ${W},${h}`} fill={color} fillOpacity={0.12} stroke="none" />
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} />
    </svg>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function Badge({ label, status = 'ok', small }) {
  const c = { ok: ['#e8f5e9','#1b5e20', T.success], warn: ['#fff3e0','#e65100', T.warning], err: ['#ffebee','#b71c1c', T.danger], info: ['#e3f2fd','#0d47a1', T.cyan] }[status];
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: c[0], color: c[1], borderRadius: 20, padding: small ? '2px 7px' : '3px 10px', fontSize: small ? 9.5 : 11, fontFamily: T.font, fontWeight: 700, letterSpacing: '0.04em' }}>
      <span style={{ width: small ? 5 : 6, height: small ? 5 : 6, borderRadius: '50%', background: c[2], display: 'inline-block', animation: status === 'ok' ? 'pulse 2s infinite' : 'none' }} />
      {label}
    </span>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
function Card({ title, icon, children, headerRight, accent, style = {} }) {
  return (
    <div style={{ background: T.cardBg, borderRadius: 10, border: `1px solid ${T.cardBorder}`, overflow: 'hidden', boxShadow: '0 1px 6px rgba(21,101,192,0.06)', ...style }}>
      {title && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderBottom: `1px solid ${T.cardBorder}`, background: accent ? '#f4f9ff' : 'transparent' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {icon && <span style={{ fontSize: 12 }}>{icon}</span>}
            <span style={{ fontSize: 10, fontWeight: 700, color: T.textPrimary, fontFamily: T.fontCond, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{title}</span>
          </div>
          {headerRight}
        </div>
      )}
      <div style={{ padding: title ? '10px 12px' : 0 }}>{children}</div>
    </div>
  );
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
function ProgressBar({ value, max = 100, color, h = 5, label, showPct = true }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const col = color || (pct > 85 ? T.danger : pct > 65 ? T.warning : T.cyan);
  return (
    <div style={{ marginBottom: 7 }}>
      {label && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, fontSize: 10.5, color: T.textSecondary, fontFamily: T.font }}>
        <span>{label}</span>
        {showPct && <span style={{ fontFamily: T.fontMono, color: T.textPrimary, fontWeight: 600 }}>{pct.toFixed(0)}%</span>}
      </div>}
      <div style={{ height: h, borderRadius: h, background: '#dde9f8', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: col, borderRadius: h, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

// ─── Compass Rose ─────────────────────────────────────────────────────────────
function Compass({ heading = 0 }) {
  const S = 108, cx = 54, cy = 54, r = 46;
  const dirs = [['N', 0], ['E', 90], ['S', 180], ['W', 270], ['NE', 45], ['SE', 135], ['SW', 225], ['NW', 315]];
  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      <circle cx={cx} cy={cy} r={r} fill="#f0f7ff" stroke={T.cardBorder} strokeWidth={1} />
      <circle cx={cx} cy={cy} r={r - 10} fill="none" stroke={`${T.blue}22`} strokeWidth={0.5} />
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * 10 - 90) * Math.PI / 180;
        const inner = i % 9 === 0 ? r - 12 : i % 3 === 0 ? r - 8 : r - 5;
        return <line key={i} x1={cx + r * Math.cos(a)} y1={cy + r * Math.sin(a)} x2={cx + inner * Math.cos(a)} y2={cy + inner * Math.sin(a)} stroke={i % 9 === 0 ? T.blue : T.cardBorder} strokeWidth={i % 9 === 0 ? 1.5 : 0.7} />;
      })}
      {dirs.map(([d, deg]) => {
        const a = (deg - 90) * Math.PI / 180;
        const lr = r - 20;
        const isCard = ['N','E','S','W'].includes(d);
        return <text key={d} x={cx + lr * Math.cos(a)} y={cy + lr * Math.sin(a) + 3.5} textAnchor="middle" fontSize={isCard ? 9 : 7.5} fill={d === 'N' ? T.danger : T.textSecondary} fontFamily={T.fontCond} fontWeight={isCard ? 700 : 400}>{d}</text>;
      })}
      <g transform={`rotate(${heading}, ${cx}, ${cy})`}>
        <polygon points={`${cx},${cy - r + 10} ${cx - 4},${cy + 4} ${cx},${cy - 2} ${cx + 4},${cy + 4}`} fill={T.danger} />
        <polygon points={`${cx},${cy + r - 10} ${cx - 4},${cy - 4} ${cx},${cy + 2} ${cx + 4},${cy - 4}`} fill={T.textMuted} />
      </g>
      <circle cx={cx} cy={cy} r={4.5} fill="white" stroke={T.textPrimary} strokeWidth={1.5} />
      <text x={cx} y={cy + 24} textAnchor="middle" fontSize={10} fill={T.textPrimary} fontFamily={T.fontMono} fontWeight={700}>{Math.round(heading)}°</text>
    </svg>
  );
}

// ─── Thruster Diagram ─────────────────────────────────────────────────────────
function ThrusterDiagram({ thrusters }) {
  const W = 210, H = 270, cx = W / 2, cy = H / 2;
  const pos = {
    FL: { x: 28, y: 58, a: -45 }, FR: { x: 182, y: 58, a: 45 },
    ML: { x: 14, y: 135, a: -90 }, MR: { x: 196, y: 135, a: 90 },
    RL: { x: 28, y: 210, a: -135 }, RR: { x: 182, y: 210, a: 135 },
  };
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', margin: '0 auto' }}>
      <rect x={50} y={38} width={110} height={194} rx={24} fill="#dbeeff" stroke={T.blue} strokeWidth={1.5} />
      <rect x={62} y={56} width={86} height={158} rx={10} fill="none" stroke={`${T.cyan}55`} strokeWidth={0.8} strokeDasharray="5 3" />
      <rect x={74} y={96} width={62} height={78} rx={8} fill="#c9e3f8" />
      <circle cx={cx} cy={cy} r={22} fill="#c9e3f8" stroke={T.blue} strokeWidth={1} />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize={9} fill={T.blue} fontFamily={T.fontCond} fontWeight={700}>ROV</text>
      <rect x={cx - 13} y={40} width={26} height={11} rx={3} fill={T.blue} />
      <circle cx={cx - 5} cy={45.5} r={3} fill="white" fillOpacity={0.8} />
      <circle cx={cx + 5} cy={45.5} r={3} fill="white" fillOpacity={0.8} />
      <text x={cx} y={36} textAnchor="middle" fontSize={7} fill={T.textMuted} fontFamily={T.fontCond}>FRONT</text>
      {Object.entries(pos).map(([k, p]) => {
        const t = thrusters[k] || {};
        const pwr = t.power || 0;
        const col = pwr > 75 ? T.danger : pwr > 45 ? T.warning : T.success;
        const rad = p.a * Math.PI / 180;
        const vLen = 13 * (pwr / 100);
        return (
          <g key={k}>
            {pwr > 5 && <line x1={p.x} y1={p.y} x2={p.x + Math.sin(rad) * vLen} y2={p.y - Math.cos(rad) * vLen} stroke={col} strokeWidth={2.5} strokeLinecap="round" opacity={0.8} />}
            <circle cx={p.x} cy={p.y} r={10} fill={`${col}18`} stroke={col} strokeWidth={1.5} />
            <circle cx={p.x} cy={p.y} r={5.5} fill={col} opacity={0.9} />
            <text x={p.x} y={p.y - 13} textAnchor="middle" fontSize={8} fill={T.textSecondary} fontFamily={T.fontMono}>{k}</text>
            <text x={p.x} y={p.y + 22} textAnchor="middle" fontSize={8.5} fill={T.textPrimary} fontFamily={T.fontMono} fontWeight={600}>{Math.round(pwr)}%</text>
          </g>
        );
      })}
    </svg>
  );
}

// ─── Map Panel ────────────────────────────────────────────────────────────────
function MapPanel({ lat, lon, trail, heading }) {
  const W = 300, H = 210, cx = W / 2, cy = H / 2, sc = 6000;
  const pts = trail.map(p => `${cx + (p.lon - lon) * sc},${cy - (p.lat - lat) * sc}`).join(' ');
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
      <rect width={W} height={H} fill="#e4f0fc" />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i}>
          <line x1={i * 33} y1={0} x2={i * 33} y2={H} stroke="#cde0f5" strokeWidth={0.6} />
          <line x1={0} y1={i * 24} x2={W} y2={i * 24} stroke="#cde0f5" strokeWidth={0.6} />
        </g>
      ))}
      {trail.length > 1 && <polyline points={pts} fill="none" stroke={T.cyan} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />}
      <g transform={`translate(${cx}, ${cy})`}>
        <circle r={18} fill="none" stroke={T.blue} strokeWidth={0.8} strokeDasharray="3 2" opacity={0.35} />
        <g transform={`rotate(${heading})`}>
          <polygon points="0,-14 -7,7 0,3 7,7" fill={T.blue} />
        </g>
        <circle r={5} fill={T.cyan} />
        <circle r={5} fill="none" stroke={T.cyan} strokeWidth={9} opacity={0.18}>
          <animate attributeName="r" values="5;22" dur="2.5s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.25;0" dur="2.5s" repeatCount="indefinite" />
        </circle>
      </g>
      <rect x={4} y={4} width={148} height={36} rx={5} fill="white" fillOpacity={0.88} />
      <text x={9} y={17} fontSize={7.5} fill={T.textSecondary} fontFamily={T.fontMono}>LAT</text>
      <text x={30} y={17} fontSize={8.5} fill={T.textPrimary} fontFamily={T.fontMono} fontWeight={700}>{lat.toFixed(6)}°</text>
      <text x={9} y={32} fontSize={7.5} fill={T.textSecondary} fontFamily={T.fontMono}>LON</text>
      <text x={30} y={32} fontSize={8.5} fill={T.textPrimary} fontFamily={T.fontMono} fontWeight={700}>{lon.toFixed(6)}°</text>
      <rect x={W - 66} y={H - 16} width={48} height={2} fill={T.blue} rx={1} />
      <text x={W - 66} y={H - 4} fontSize={7} fill={T.textSecondary} fontFamily={T.fontMono}>~10m</text>
      <text x={W - 12} y={14} fontSize={9} fill={T.danger} fontFamily={T.fontCond} fontWeight={700} textAnchor="middle">N</text>
    </svg>
  );
}

// ─── Artificial Horizon ───────────────────────────────────────────────────────
function ArtificialHorizon({ roll, pitch }) {
  const S = 90, cx = 45, cy = 45, r = 38;
  const pitchOffset = (pitch / 30) * r;
  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      <defs>
        <clipPath id="ahclip"><circle cx={cx} cy={cy} r={r} /></clipPath>
      </defs>
      <g clipPath="url(#ahclip)" transform={`rotate(${roll}, ${cx}, ${cy})`}>
        <rect x={cx - r} y={cy - r + pitchOffset} width={r * 2} height={r * 2} fill="#3a7bd5" />
        <rect x={cx - r} y={cy + pitchOffset} width={r * 2} height={r * 2} fill="#8B6914" />
        <line x1={cx - r} y1={cy + pitchOffset} x2={cx + r} y2={cy + pitchOffset} stroke="white" strokeWidth={1} />
        {[-20, -10, 10, 20].map(deg => {
          const y = cy + pitchOffset - (deg / 30) * r;
          return <line key={deg} x1={cx - 10} y1={y} x2={cx + 10} y2={y} stroke="white" strokeWidth={0.7} opacity={0.7} />;
        })}
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={T.cardBorder} strokeWidth={1.5} />
      <line x1={cx - 14} y1={cy} x2={cx - 5} y2={cy} stroke="#f59f00" strokeWidth={1.5} strokeLinecap="round" />
      <line x1={cx + 5} y1={cy} x2={cx + 14} y2={cy} stroke="#f59f00" strokeWidth={1.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={2.5} fill="#f59f00" />
    </svg>
  );
}

// ─── Virtual Joystick ─────────────────────────────────────────────────────────
function VirtualJoystick({ label, color = T.blue }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const ref = useRef(null);
  const R = 34;
  const move = useCallback((cx, cy) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    let dx = cx - (rect.left + rect.width / 2);
    let dy = cy - (rect.top + rect.height / 2);
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    setPos({ x: dx, y: dy });
  }, []);
  const up = useCallback(() => { setActive(false); setPos({ x: 0, y: 0 }); }, []);
  useEffect(() => {
    if (!active) return;
    const mm = e => move(e.clientX, e.clientY);
    const tm = e => move(e.touches[0].clientX, e.touches[0].clientY);
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', up);
    window.addEventListener('touchmove', tm);
    window.addEventListener('touchend', up);
    return () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', up); window.removeEventListener('touchmove', tm); window.removeEventListener('touchend', up); };
  }, [active, move, up]);
  const P = 88;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
      <div ref={ref} onMouseDown={e => { setActive(true); move(e.clientX, e.clientY); }} onTouchStart={e => { setActive(true); move(e.touches[0].clientX, e.touches[0].clientY); }}
        style={{ width: P, height: P, borderRadius: '50%', background: '#eef4fd', border: `2px solid ${T.cardBorder}`, position: 'relative', cursor: 'grab', userSelect: 'none', touchAction: 'none', flexShrink: 0 }}>
        <div style={{ position: 'absolute', left: '50%', top: 6, bottom: 6, width: 0.7, background: T.cardBorder, transform: 'translateX(-50%)' }} />
        <div style={{ position: 'absolute', top: '50%', left: 6, right: 6, height: 0.7, background: T.cardBorder, transform: 'translateY(-50%)' }} />
        <div style={{ position: 'absolute', left: '50%', top: '50%', width: 24, height: 24, borderRadius: '50%', background: active ? color : T.blue, transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`, transition: active ? 'none' : 'transform 0.25s ease', boxShadow: `0 2px 10px ${color}55` }} />
      </div>
      <div style={{ fontSize: 9.5, color: T.textSecondary, fontFamily: T.fontCond, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</div>
    </div>
  );
}

// ─── Terminal Log ─────────────────────────────────────────────────────────────
function Terminal({ logs, height = 150 }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [logs]);
  return (
    <div ref={ref} style={{ height, overflowY: 'auto', background: '#06101c', borderRadius: 8, padding: '9px 12px', fontFamily: T.fontMono, fontSize: 10.5, lineHeight: 1.65 }}>
      {logs.map((l, i) => (
        <div key={i}>
          <span style={{ color: '#44566c' }}>[{l.time}] </span>
          <span style={{ color: l.type === 'err' ? '#ff6b6b' : l.type === 'warn' ? '#fdcb6e' : l.type === 'info' ? '#74b9ff' : '#55efc4', marginRight: 6 }}>[{(l.type || 'ok').toUpperCase()}]</span>
          <span style={{ color: '#a8c0d6' }}>{l.msg}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Camera Panel ─────────────────────────────────────────────────────────────
function CameraPanel({ id, label, res, fps, accentColor = '#00d4ff' }) {
  const [rec, setRec] = useState(false);
  return (
    <div style={{ background: '#07111e', borderRadius: 8, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at center, #091f14 0%, #071525 100%)' }} />
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: `${accentColor}55`, animation: 'scanline 3.5s linear infinite' }} />
      <div style={{ position: 'absolute', top: 7, left: 9, color: accentColor, fontFamily: T.fontMono, fontSize: 8, lineHeight: 1.6 }}>
        <div style={{ animation: rec ? 'pulse 1s infinite' : 'none', color: rec ? T.danger : accentColor }}>● {rec ? 'REC' : 'STANDBY'}</div>
        <div>{res}</div><div>{fps} FPS</div>
      </div>
      <div style={{ position: 'absolute', top: 7, right: 9, color: `${accentColor}99`, fontFamily: T.fontMono, fontSize: 8, textAlign: 'right' }}>
        <div>{new Date().toLocaleTimeString()}</div>
        <div>{label}</div>
      </div>
      {['tl','tr','bl','br'].map(c => (
        <div key={c} style={{ position: 'absolute', width: 11, height: 11, [c[0]==='t'?'top':'bottom']: 6, [c[1]==='l'?'left':'right']: 6, borderTop: c[0]==='t'?`1px solid ${accentColor}88`:'none', borderBottom: c[0]==='b'?`1px solid ${accentColor}88`:'none', borderLeft: c[1]==='l'?`1px solid ${accentColor}88`:'none', borderRight: c[1]==='r'?`1px solid ${accentColor}88`:'none' }} />
      ))}
      <div style={{ width: 32, height: 32, borderRadius: '4px', border: `1px solid ${accentColor}33`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 1, height: 14, background: `${accentColor}55`, position: 'absolute' }} />
        <div style={{ height: 1, width: 14, background: `${accentColor}55`, position: 'absolute' }} />
      </div>
      <div style={{ color: `${accentColor}30`, fontSize: 9, fontFamily: T.fontMono, position: 'absolute', bottom: 18 }}>AWAITING STREAM</div>
      <div style={{ position: 'absolute', bottom: 6, right: 8, display: 'flex', gap: 5 }}>
        <button onClick={() => setRec(r => !r)} style={{ background: rec ? `${T.danger}22` : 'rgba(255,255,255,0.06)', border: `1px solid ${rec ? T.danger : accentColor}44`, color: rec ? T.danger : accentColor, borderRadius: 3, padding: '2px 6px', fontSize: 7.5, fontFamily: T.fontMono, cursor: 'pointer' }}>{rec ? '⏹ STOP' : '⏺ REC'}</button>
        <button style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${accentColor}44`, color: accentColor, borderRadius: 3, padding: '2px 6px', fontSize: 7.5, fontFamily: T.fontMono, cursor: 'pointer' }}>📸</button>
        <button style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${accentColor}44`, color: accentColor, borderRadius: 3, padding: '2px 6px', fontSize: 7.5, fontFamily: T.fontMono, cursor: 'pointer' }}>⛶</button>
      </div>
    </div>
  );
}

// ─── Logo Square ──────────────────────────────────────────────────────────
function LogoCircle({ label }) {
  return (
    <div style={{ width: 38, height: 38, borderRadius: '4px', background: 'rgba(255,255,255,0.08)', border: '1.5px solid rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.45)', fontSize: 9, fontFamily: T.fontCond, fontWeight: 700, letterSpacing: '0.04em', cursor: 'pointer', flexShrink: 0, transition: 'all 0.2s' }}>{label}</div>
  );
}

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────
export default function NavarionDashboard() {
  // Telemetry
  const [tele, setTele] = useState({
    depth: 12.4, waterTemp: 24.8, internalTemp: 38.2, pressure: 2.24,
    humidity: 46, battV: 24.2, battA: 4.8, battPct: 72.4,
    leak: false, cpu: 44, gpu: 31, ram: 57, ssd: 33, netSpeed: 94,
    signalQ: 88, heading: 42, roll: 2.3, pitch: -1.7,
  });
  const [thrusters, setThrusters] = useState({
    FL: { power: 62 }, FR: { power: 56 }, ML: { power: 30 },
    MR: { power: 32 }, RL: { power: 67 }, RR: { power: 59 },
  });
  const [mode, setMode] = useState('STABILIZE');
  const [armed, setArmed] = useState(false);
  const [mqttOk, setMqttOk] = useState(true);
  const [tetherOk] = useState(true);
  const [ping, setPing] = useState(12);
  const [gripper, setGripper] = useState({ angle: 45, open: true });
  const [led, setLed] = useState({ on: true, brightness: 70 });
  const [pos, setPos] = useState({ lat: -6.1200, lon: 106.8400 });
  const [trail, setTrail] = useState([{ lat: -6.1200, lon: 106.8400 }]);
  const [depthHist, setDepthHist] = useState(() => genHistory(12.4, 0.6));
  const [battHist, setBattHist] = useState(() => genHistory(72, 4));
  const [tempHist, setTempHist] = useState(() => genHistory(24.8, 0.8));
  const [cpuHist, setCpuHist] = useState(() => genHistory(44, 14));
  const [logs, setLogs] = useState([
    { time: '10:24:01', type: 'ok', msg: 'NAVARION system initialized — Jetson AGX Orin' },
    { time: '10:24:02', type: 'ok', msg: 'MQTT broker connected: 192.168.1.100:1883' },
    { time: '10:24:03', type: 'ok', msg: 'Tether Ethernet link: 100 Mbps full-duplex' },
    { time: '10:24:05', type: 'info', msg: 'IMU BNO085 calibration complete' },
    { time: '10:24:07', type: 'ok', msg: 'All 6 T200 thrusters nominal — ESC armed' },
    { time: '10:24:09', type: 'warn', msg: 'Internal temp: 38.2°C — monitor threshold 60°C' },
    { time: '10:24:12', type: 'ok', msg: 'Depth sensor MS5837 online — pressure 2.24 bar' },
    { time: '10:24:14', type: 'info', msg: 'Camera streams initialized — CAM-01 1080p CAM-02 720p' },
  ]);
  const [mqttLog, setMqttLog] = useState([
    { time: '10:24:14', topic: 'rov/depth', msg: '12.40' },
    { time: '10:24:14', topic: 'rov/imu', msg: 'hdg=42 r=2.3 p=-1.7' },
    { time: '10:24:14', topic: 'rov/battery', msg: 'v=24.2 i=4.8 pct=72' },
    { time: '10:24:14', topic: 'rov/thruster', msg: 'FL=62 FR=56 ML=30' },
  ]);
  const [pubRate, setPubRate] = useState(24);
  const [subRate, setSubRate] = useState(48);
  const tickRef = useRef(0);

  // Realtime simulation
  useEffect(() => {
    const iv = setInterval(() => {
      tickRef.current++;
      const t = tickRef.current;
      setTele(p => ({
        ...p,
        depth: Math.max(0, +(p.depth + (Math.random() - 0.5) * 0.3).toFixed(2)),
        waterTemp: +(p.waterTemp + (Math.random() - 0.5) * 0.12).toFixed(2),
        internalTemp: +(Math.min(70, p.internalTemp + (Math.random() - 0.46) * 0.25)).toFixed(1),
        battV: +(p.battV - 0.002 + Math.random() * 0.001).toFixed(2),
        battA: +(Math.max(0, p.battA + (Math.random() - 0.5) * 0.3)).toFixed(1),
        battPct: Math.max(0, +(p.battPct - 0.012).toFixed(1)),
        cpu: Math.min(100, Math.max(10, +(p.cpu + (Math.random() - 0.5) * 8).toFixed(0))),
        gpu: Math.min(100, Math.max(5, +(p.gpu + (Math.random() - 0.5) * 6).toFixed(0))),
        ram: Math.min(100, Math.max(20, +(p.ram + (Math.random() - 0.5) * 2).toFixed(0))),
        netSpeed: Math.min(100, Math.max(60, +(p.netSpeed + (Math.random() - 0.5) * 4).toFixed(0))),
        signalQ: Math.min(100, Math.max(60, +(p.signalQ + (Math.random() - 0.5) * 2).toFixed(0))),
        heading: +((p.heading + (Math.random() - 0.5) * 1.2 + 360) % 360).toFixed(1),
        roll: +(p.roll + (Math.random() - 0.5) * 0.4).toFixed(1),
        pitch: +(p.pitch + (Math.random() - 0.5) * 0.4).toFixed(1),
        pressure: +(Math.max(1, p.pressure + (Math.random() - 0.5) * 0.02)).toFixed(3),
        humidity: Math.min(100, Math.max(20, +(p.humidity + (Math.random() - 0.5) * 1).toFixed(0))),
      }));
      setThrusters(p => {
        const ks = ['FL','FR','ML','MR','RL','RR'];
        return Object.fromEntries(ks.map(k => [k, { power: Math.min(100, Math.max(0, p[k].power + (Math.random() - 0.5) * 7)) }]));
      });
      setPos(p => {
        const nl = p.lat + (Math.random() - 0.5) * 0.00006;
        const no = p.lon + (Math.random() - 0.5) * 0.00006;
        setTrail(tr => [...tr.slice(-35), { lat: p.lat, lon: p.lon }]);
        return { lat: nl, lon: no };
      });
      setPing(p => Math.max(5, Math.min(55, p + (Math.random() - 0.5) * 4)));
      setPubRate(r => Math.max(15, Math.min(45, r + (Math.random() - 0.5) * 2)));
      setSubRate(r => Math.max(30, Math.min(70, r + (Math.random() - 0.5) * 3)));
      setDepthHist(h => [...h.slice(-19), { t, v: +(12.4 + Math.sin(t / 5) * 1.5 + (Math.random() - 0.5) * 0.3).toFixed(2) }]);
      setBattHist(h => [...h.slice(-19), { t, v: Math.max(0, 72.4 - t * 0.01) }]);
      setTempHist(h => [...h.slice(-19), { t, v: +(24.8 + Math.sin(t / 8) * 0.5 + (Math.random() - 0.5) * 0.2).toFixed(2) }]);
      setCpuHist(h => [...h.slice(-19), { t, v: Math.min(100, Math.max(10, 44 + Math.sin(t / 3) * 15 + (Math.random() - 0.5) * 8)) }]);
      if (t % 7 === 0) {
        const msgPool = [
          { type: 'ok', msg: `Thruster sync OK — FL:${Math.round(thrusters.FL?.power || 60)}% FR:${Math.round(thrusters.FR?.power || 55)}%` },
          { type: 'info', msg: `Heading ${Math.round(tele.heading)}° — auto-stab active` },
          { type: 'ok', msg: `Battery ${tele.battPct.toFixed(0)}% @ ${tele.battV}V` },
          { type: 'info', msg: `CPU ${tele.cpu}% GPU ${tele.gpu}% RAM ${tele.ram}%` },
          { type: 'ok', msg: `Depth ${tele.depth.toFixed(1)}m pressure ${tele.pressure.toFixed(2)}bar` },
        ];
        const entry = msgPool[t % msgPool.length];
        setLogs(ls => [...ls.slice(-60), { time: now(), ...entry }]);
        setMqttLog(ml => [...ml.slice(-25), { time: now(), topic: ['rov/depth','rov/imu','rov/battery','rov/thruster'][t % 4], msg: `seq:${t}` }]);
      }
    }, 650);
    return () => clearInterval(iv);
  }, []);

  const topics = ['rov/depth','rov/camera/primary','rov/camera/secondary','rov/thruster','rov/gripper','rov/imu','rov/battery','rov/temperature','rov/leak'];
  const modeColor = { MANUAL: T.warning, STABILIZE: T.cyan, AUTO: T.purple };

  const [showMqttConfig, setShowMqttConfig] = useState(false);
  const [mqttConfig, setMqttConfig] = useState({
    broker: '192.168.1.100',
    port: '1883',
    wsPort: '9001'
  });

  return (
    <div style={{ fontFamily: T.font, background: '#f5f5f5', minHeight: '100vh', margin: 0, padding: 0 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap');
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes scanline { 0%{top:-2px} 100%{top:100%} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button { outline: none; font-family: inherit; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #c0d8ef; border-radius: 2px; }
      `}</style>

      {/* ════════ HEADER ════════ */}
      <header style={{ background: '#2c3e50', height: 70, padding: '0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #34495e', position: 'sticky', top: 0, zIndex: 200, boxShadow: '0 2px 4px rgba(0,0,0,0.15)', paddingLeft: '12px', paddingRight: '12px' }}>
        {/* Left: logos + status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {['L1','L2'].map(l => <LogoCircle key={l} label={l} />)}
          <div style={{ width: 1, height: 30, background: 'rgba(255,255,255,0.1)', margin: '0 4px' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {[['MQTT', mqttOk], ['TETHER', tetherOk]].map(([label, ok]) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                <div style={{ width: 4, height: 4, borderRadius: '2px', background: ok ? T.success : T.danger, animation: 'pulse 2s infinite' }} />
                <span style={{ fontSize: 7.5, color: ok ? '#6fdfb0' : '#ff8080', fontFamily: T.fontMono }}>
                  {label} {ok ? 'ON' : 'OFF'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Title */}
        <div style={{ textAlign: 'center', flex: 1 }}>
          <div style={{ fontSize: 22, fontFamily: T.fontCond, fontWeight: 700, color: 'white', letterSpacing: '0.1em' }}>
            NAVARION DASHBOARD
          </div>
          <div style={{ fontSize: 8, color: 'rgba(255,255,255,0.5)', fontFamily: T.fontCond, letterSpacing: '0.15em' }}>
            ROV MONITORING SYSTEM
          </div>
        </div>

        {/* Right: Mode + Control */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ padding: '3px 6px', background: 'rgba(255,255,255,0.05)', borderRadius: 4, border: '1px solid rgba(255,255,255,0.1)', textAlign: 'center' }}>
            <div style={{ fontSize: 7.5, color: 'rgba(255,255,255,0.4)', fontFamily: T.fontMono }}>MODE</div>
            <div style={{ fontSize: 10, color: modeColor[mode], fontFamily: T.fontMono, fontWeight: 700 }}>{mode}</div>
          </div>
          <div style={{ width: 1, height: 30, background: 'rgba(255,255,255,0.1)', margin: '0 4px' }} />
          {['L3','L4','L5','L6'].map(l => <LogoCircle key={l} label={l} />)}
        </div>
      </header>

      {/* ════════ CAMERA BANNER ════════ */}
      <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%', boxSizing: 'border-box' }}>
        <Card title="Primary Camera" icon="📷" headerRight={<Badge label="1080p" status="ok" small />}>
          <CameraPanel id="CAM-01" label="PRIMARY" res="1920×1080" fps="30" accentColor="#00d4ff" />
        </Card>
        <Card title="Secondary Camera" icon="📷" headerRight={<Badge label="720p" status="ok" small />}>
          <CameraPanel id="CAM-02" label="SECONDARY" res="1280×720" fps="25" accentColor="#ffd700" />
        </Card>
      </div>

      {/* ════════ MAIN GRID ════════ */}
      <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%', boxSizing: 'border-box' }}>

        {/* ── ROW 1: Left Column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Navigation */}
          <Card title="Trajectory & Attitude" icon="🧭" accent
            headerRight={<Badge label="IMU ACTIVE" status="ok" small />}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <Compass heading={tele.heading} />
                <ArtificialHorizon roll={tele.roll} pitch={tele.pitch} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5, width: '100%' }}>
                {[['HDG', `${Math.round(tele.heading)}°`, T.blue], ['ROLL', `${tele.roll > 0 ? '+' : ''}${tele.roll.toFixed(1)}°`, Math.abs(tele.roll) > 15 ? T.danger : T.textPrimary], ['PITCH', `${tele.pitch > 0 ? '+' : ''}${tele.pitch.toFixed(1)}°`, Math.abs(tele.pitch) > 15 ? T.danger : T.textPrimary]].map(([lb, val, col]) => (
                  <div key={lb} style={{ background: '#f2f8ff', borderRadius: 6, padding: '5px 6px', textAlign: 'center' }}>
                    <div style={{ fontSize: 8, color: T.textMuted, fontFamily: T.fontMono }}>{lb}</div>
                    <div style={{ fontSize: 14, fontFamily: T.fontMono, fontWeight: 700, color: col }}>{val}</div>
                  </div>
                ))}
              </div>
              <div style={{ width: '100%' }}>
                <div style={{ fontSize: 9, color: T.textMuted, fontFamily: T.font, marginBottom: 3 }}>Depth (m)</div>
                <ResponsiveContainer width="100%" height={38}>
                  <AreaChart data={depthHist} margin={{ top: 1, right: 1, left: 1, bottom: 1 }}>
                    <Area type="monotone" dataKey="v" stroke={T.cyan} fill={`${T.cyan}1a`} strokeWidth={1.5} dot={false} isAnimationActive={false} />
                    <YAxis domain={['auto','auto']} hide />
                    <XAxis dataKey="t" hide />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>

          {/* GPS Map */}
          <Card title="Live GPS Map" icon="🗺️" accent
            headerRight={<span style={{ fontSize: 8.5, fontFamily: T.fontMono, color: T.cyan }}>{pos.lat.toFixed(5)}° {pos.lon.toFixed(5)}°</span>}>
            <MapPanel lat={pos.lat} lon={pos.lon} trail={trail} heading={tele.heading} />
            <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
              <div style={{ flex: 1, background: '#f2f8ff', borderRadius: 5, padding: '4px 6px', textAlign: 'center' }}>
                <div style={{ fontSize: 7.5, color: T.textMuted, fontFamily: T.fontMono }}>DEPTH</div>
                <div style={{ fontSize: 13, fontFamily: T.fontMono, fontWeight: 700, color: T.blue }}>{tele.depth.toFixed(1)}<span style={{ fontSize: 9 }}>m</span></div>
              </div>
              <div style={{ flex: 1, background: '#f2f8ff', borderRadius: 5, padding: '4px 6px', textAlign: 'center' }}>
                <div style={{ fontSize: 7.5, color: T.textMuted, fontFamily: T.fontMono }}>HEADING</div>
                <div style={{ fontSize: 13, fontFamily: T.fontMono, fontWeight: 700, color: T.cyan }}>{Math.round(tele.heading)}<span style={{ fontSize: 9 }}>°</span></div>
              </div>
              <div style={{ flex: 1, background: '#f2f8ff', borderRadius: 5, padding: '4px 6px', textAlign: 'center' }}>
                <div style={{ fontSize: 7.5, color: T.textMuted, fontFamily: T.fontMono }}>SPEED</div>
                <div style={{ fontSize: 13, fontFamily: T.fontMono, fontWeight: 700, color: T.success }}>0.4<span style={{ fontSize: 9 }}>kn</span></div>
              </div>
            </div>
          </Card>

          {/* Gripper + LED */}
          <Card title="Gripper & LED Control" icon="🦾">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ background: '#f2f8ff', borderRadius: 8, padding: '8px 10px' }}>
                <div style={{ fontSize: 9, fontWeight: 700, color: T.textPrimary, fontFamily: T.fontCond, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>Servo Gripper</div>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                  <svg width={110} height={50} viewBox="0 0 130 58">
                    <rect x={55} y={20} width={20} height={12} rx={3} fill={T.blue} />
                    <g transform={`rotate(${gripper.angle * 0.35}, 65, 26)`}>
                      <rect x={43} y={18} width={20} height={5} rx={2.5} fill={T.cyan} opacity={0.9} />
                    </g>
                    <g transform={`rotate(${-gripper.angle * 0.35}, 65, 26)`}>
                      <rect x={67} y={18} width={20} height={5} rx={2.5} fill={T.cyan} opacity={0.9} />
                    </g>
                    <rect x={60} y={30} width={10} height={18} rx={2} fill="#c9e3f8" />
                    <text x={65} y={53} textAnchor="middle" fontSize={8} fill={T.textSecondary} fontFamily={T.fontMono}>{Math.round(gripper.angle)}° — {gripper.open ? 'OPEN' : 'CLOSED'}</text>
                  </svg>
                </div>
                <div style={{ marginBottom: 4 }}>
                  <div style={{ fontSize: 8.5, color: T.textMuted, fontFamily: T.font, marginBottom: 2 }}>Angle: {Math.round(gripper.angle)}°</div>
                  <input type="range" min={0} max={90} value={gripper.angle} onChange={e => setGripper(g => ({ ...g, angle: +e.target.value }))} style={{ width: '100%' }} />
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button onClick={() => setGripper({ angle: 85, open: true })} style={{ flex: 1, padding: '4px 0', borderRadius: 5, border: `1px solid ${gripper.open ? T.success : T.cardBorder}`, background: gripper.open ? '#e8f5e9' : 'white', color: gripper.open ? '#1b5e20' : T.textSecondary, fontSize: 9, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>◁ OPEN</button>
                  <button onClick={() => setGripper({ angle: 8, open: false })} style={{ flex: 1, padding: '4px 0', borderRadius: 5, border: `1px solid ${!gripper.open ? T.warning : T.cardBorder}`, background: !gripper.open ? '#fff3e0' : 'white', color: !gripper.open ? '#e65100' : T.textSecondary, fontSize: 9, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>▷ CLOSE</button>
                </div>
              </div>
              <div style={{ background: '#fffde7', borderRadius: 8, padding: '8px 10px', border: '1px solid #ffe082' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div style={{ fontSize: 9, fontWeight: 700, color: '#5c3d00', fontFamily: T.fontCond, letterSpacing: '0.08em', textTransform: 'uppercase' }}>LED Array</div>
                  <button onClick={() => setLed(l => ({ ...l, on: !l.on }))} style={{ padding: '2px 10px', borderRadius: 12, border: 'none', background: led.on ? '#ffa726' : '#e0e0e0', color: led.on ? 'white' : '#888', fontSize: 8.5, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>{led.on ? '● ON' : '○ OFF'}</button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 32, height: 32, borderRadius: '4px', background: led.on ? `rgba(255,200,0,${led.brightness / 100})` : '#ddd', border: '1.5px solid #ffa726', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, transition: 'all 0.3s', boxShadow: led.on ? `0 0 ${led.brightness / 3}px rgba(255,200,0,0.7)` : 'none' }}>💡</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 8, color: '#7a5a00', fontFamily: T.font, marginBottom: 2 }}>Brightness: {Math.round(led.brightness)}%</div>
                    <input type="range" min={0} max={100} value={led.brightness} onChange={e => setLed(l => ({ ...l, brightness: +e.target.value }))} disabled={!led.on} style={{ width: '100%' }} />
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* ── ROW 2: Right Column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Thruster Array */}
          <Card title="Thruster Array" icon="⚡" accent
            headerRight={<Badge label="6/6 OK" status="ok" small />}>
            <ThrusterDiagram thrusters={thrusters} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, marginTop: 8 }}>
              {[['FL','F.L'],['FR','F.R'],['ML','M.L'],['MR','M.R'],['RL','R.L'],['RR','R.R']].map(([k, lb]) => {
                const pwr = thrusters[k]?.power || 0;
                const col = pwr > 75 ? T.danger : pwr > 45 ? T.warning : T.success;
                return (
                  <div key={k} style={{ background: '#f2f8ff', borderRadius: 5, padding: '3px 4px', textAlign: 'center' }}>
                    <div style={{ fontSize: 7.5, color: T.textMuted, fontFamily: T.fontMono }}>{lb}</div>
                    <div style={{ fontSize: 11, fontFamily: T.fontMono, fontWeight: 700, color: col }}>{Math.round(pwr)}%</div>
                    <div style={{ height: 2, borderRadius: 2, background: '#dde9f8', marginTop: 1.5 }}>
                      <div style={{ height: '100%', width: `${pwr}%`, background: col, borderRadius: 2, transition: 'width 0.4s' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Control Panel */}
          <Card title="Control Panel" icon="🎮">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button onClick={() => setArmed(true)} style={{ padding: '7px 0', borderRadius: 6, border: `1.5px solid ${armed ? T.success : T.cardBorder}`, background: armed ? '#e8f5e9' : 'white', color: armed ? '#155724' : T.textSecondary, fontSize: 10, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em' }}>● ARM</button>
                <button onClick={() => setArmed(false)} style={{ padding: '7px 0', borderRadius: 6, border: `1.5px solid ${!armed ? T.danger : T.cardBorder}`, background: !armed ? '#ffebee' : 'white', color: !armed ? T.danger : T.textSecondary, fontSize: 10, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.05em' }}>○ DISARM</button>
              </div>
              <button style={{ padding: '9px 0', borderRadius: 6, border: `1px solid ${T.danger}`, background: T.danger, color: 'white', fontSize: 11, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.06em', animation: armed ? 'none' : 'pulse 2s infinite' }}>⛔ EMERGENCY STOP</button>
              <div style={{ display: 'flex', justifyContent: 'space-around', gap: 10 }}>
                <VirtualJoystick label="Move / Strafe" color={T.blue} />
                <VirtualJoystick label="Depth / Yaw" color={T.cyan} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                {['AUTO DEPTH','AUTO HOLD','RETURN HOME','LIGHTS +'].map(lb => (
                  <button key={lb} style={{ padding: '5px 0', borderRadius: 4, border: `1px solid ${T.cardBorder}`, background: '#f2f8ff', color: T.blue, fontSize: 8.5, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer', letterSpacing: '0.04em' }}>{lb}</button>
                ))}
              </div>
            </div>
          </Card>

          {/* Telemetry Gauges */}
          <Card title="Core Telemetry" icon="📊" accent
            headerRight={<Badge label="REALTIME" status="ok" small />}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              <CircularGauge value={tele.depth} min={0} max={50} label="Depth" unit="m" color={T.blue} size={70} />
              <CircularGauge value={tele.waterTemp} min={15} max={35} label="Water Temp" unit="°C" color={T.accent} size={70} />
              <CircularGauge value={tele.internalTemp} min={20} max={80} label="Int. Temp" unit="°C" color={tele.internalTemp > 55 ? T.danger : T.warning} size={70} />
              <CircularGauge value={tele.pressure} min={1} max={6} label="Pressure" unit="bar" color={T.purple} size={70} decimals={2} />
              <CircularGauge value={tele.battPct} min={0} max={100} label="Battery" unit="%" color={tele.battPct < 20 ? T.danger : tele.battPct < 50 ? T.warning : T.success} size={70} decimals={0} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginTop: 8 }}>
              <div style={{ background: '#f8faff', borderRadius: 6, padding: '6px 8px' }}>
                <div style={{ fontSize: 8.5, fontFamily: T.fontCond, fontWeight: 700, color: T.textPrimary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Jetson Resources</div>
                <ProgressBar value={tele.cpu} label="CPU" color={tele.cpu > 85 ? T.danger : T.blue} h={3} />
                <ProgressBar value={tele.gpu} label="GPU" color={tele.gpu > 85 ? T.danger : T.cyan} h={3} />
                <ProgressBar value={tele.ram} label="RAM" color={tele.ram > 85 ? T.danger : T.purple} h={3} />
              </div>
              <div style={{ background: '#f8faff', borderRadius: 6, padding: '6px 8px' }}>
                <div style={{ fontSize: 8.5, fontFamily: T.fontCond, fontWeight: 700, color: T.textPrimary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Status</div>
                <div style={{ fontSize: 9, color: T.textPrimary, fontFamily: T.fontMono, marginBottom: 2 }}>
                  <span style={{ color: T.success }}>●</span> {tele.leak ? '⚠ LEAK' : '✓ DRY'}
                </div>
                <div style={{ fontSize: 9, color: T.textPrimary, fontFamily: T.fontMono, marginBottom: 2 }}>
                  Signal: {tele.signalQ}%
                </div>
                <div style={{ fontSize: 9, color: T.textPrimary, fontFamily: T.fontMono }}>
                  Batt: {tele.battPct.toFixed(0)}%
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* ════════ BOTTOM SECTION ════════ */}
      <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%', boxSizing: 'border-box' }}>

        {/* MQTT Monitor */}
        <Card title="MQTT Broker Monitor" icon="📡"
          headerRight={<Badge label={mqttOk ? 'CONNECTED' : 'OFFLINE'} status={mqttOk ? 'ok' : 'err'} small />}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

            <div style={{ background: '#f2f8ff', borderRadius: 6, padding: '6px 8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 8.5 }}>
              <div>
                <div style={{ color: T.textMuted, fontFamily: T.fontMono }}>BROKER</div>
                <div style={{ color: T.textPrimary, fontFamily: T.fontMono, fontWeight: 700 }}>{mqttConfig.broker}</div>
              </div>
              <div>
                <div style={{ color: T.textMuted, fontFamily: T.fontMono }}>PORT</div>
                <div style={{ color: T.textPrimary, fontFamily: T.fontMono, fontWeight: 700 }}>{mqttConfig.port}</div>
              </div>
              <div>
                <div style={{ color: T.textMuted, fontFamily: T.fontMono }}>PUB RATE</div>
                <div style={{ color: T.textPrimary, fontFamily: T.fontMono, fontWeight: 700 }}>{Math.round(pubRate)} msg/s</div>
              </div>
              <div>
                <div style={{ color: T.textMuted, fontFamily: T.fontMono }}>SUB RATE</div>
                <div style={{ color: T.textPrimary, fontFamily: T.fontMono, fontWeight: 700 }}>{Math.round(subRate)} msg/s</div>
              </div>
            </div>
            <div>
              <div style={{ fontSize: 8.5, fontFamily: T.fontCond, fontWeight: 700, color: T.textSecondary, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Topics</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                {topics.slice(0, 6).map(t => (
                  <span key={t} style={{ background: '#e3f2fd', color: '#0d47a1', fontSize: 7.5, fontFamily: T.fontMono, padding: '1px 5px', borderRadius: 3, border: '1px solid #bbdefb' }}>{t.split('/')[1]}</span>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <button onClick={() => setMqttOk(v => !v)} style={{ flex: 1, padding: '5px 0', borderRadius: 4, border: `1px solid ${T.blue}`, background: '#e3f2fd', color: T.blue, fontSize: 9, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>↺ RECONNECT</button>
              <button onClick={() => setShowMqttConfig(true)} style={{ flex: 1, padding: '5px 0', borderRadius: 4, border: `1px solid ${T.cardBorder}`, background: '#f8faff', color: T.textSecondary, fontSize: 9, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>⚙ CONFIG</button>
            </div>
            <div style={{ height: 70, overflowY: 'auto', background: '#06101c', borderRadius: 5, padding: '6px 8px' }}>
              {mqttLog.slice(-8).map((m, i) => (
                <div key={i} style={{ fontSize: 8, fontFamily: T.fontMono, color: '#74b9ff', lineHeight: 1.5 }}>
                  <span style={{ color: '#44566c' }}>[{m.time}]</span> <span style={{ color: '#a8c8ff' }}>{m.topic.split('/')[1]}</span> <span style={{ color: '#55efc4' }}>→</span> <span style={{ color: '#dfe6e9' }}>OK</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* System Logs */}
        <Card title="System Log Console" icon="🖥️"
          headerRight={<Badge label={`${logs.length} entries`} status="info" small />}
          style={{ gridColumn: '2 / 3' }}>

          <Terminal logs={logs} height={170} />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
            <div>
              <div style={{ fontSize: 8.5, color: T.textMuted, fontFamily: T.font, marginBottom: 2 }}>Water Temp (°C)</div>
              <ResponsiveContainer width="100%" height={45}>
                <AreaChart data={tempHist} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                  <Area type="monotone" dataKey="v" stroke={T.cyan} fill={`${T.cyan}1a`} strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <YAxis domain={['auto','auto']} hide />
                  <XAxis dataKey="t" hide />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div>
              <div style={{ fontSize: 8.5, color: T.textMuted, fontFamily: T.font, marginBottom: 2 }}>CPU Usage (%)</div>
              <ResponsiveContainer width="100%" height={45}>
                <AreaChart data={cpuHist} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                  <Area type="monotone" dataKey="v" stroke={T.blue} fill={`${T.blue}1a`} strokeWidth={1.5} dot={false} isAnimationActive={false} />
                  <YAxis domain={[0, 100]} hide />
                  <XAxis dataKey="t" hide />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

      </div>

      {/* Footer */}
      <div style={{ textAlign: 'center', padding: '6px 12px', color: T.textMuted, fontSize: 8, fontFamily: T.fontMono, letterSpacing: '0.05em', borderTop: `1px solid ${T.cardBorder}`, marginTop: 0 }}>
        NAVARION ROV v1.0 — JETSON ORIN — MQTT REALTIME — {new Date().toLocaleDateString('id-ID')}
      </div>

      {/* MQTT Config Modal */}
      {showMqttConfig && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', borderRadius: 8, padding: '20px', width: '90%', maxWidth: 400, boxShadow: '0 10px 40px rgba(0,0,0,0.3)' }}>
            <h2 style={{ color: T.textPrimary, fontSize: 16, marginBottom: 16, fontFamily: T.fontCond, fontWeight: 700 }}>⚙️ MQTT Broker Configuration</h2>
            
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 10, color: T.textSecondary, fontFamily: T.fontCond, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.05em' }}>Broker Address</label>
              <input type="text" value={mqttConfig.broker} onChange={e => setMqttConfig({ ...mqttConfig, broker: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 4, border: `1px solid ${T.cardBorder}`, fontFamily: T.fontMono, fontSize: 10 }} />
            </div>
            
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 10, color: T.textSecondary, fontFamily: T.fontCond, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.05em' }}>MQTT Port</label>
              <input type="text" value={mqttConfig.port} onChange={e => setMqttConfig({ ...mqttConfig, port: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 4, border: `1px solid ${T.cardBorder}`, fontFamily: T.fontMono, fontSize: 10 }} />
            </div>
            
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 10, color: T.textSecondary, fontFamily: T.fontCond, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4, letterSpacing: '0.05em' }}>WebSocket Port</label>
              <input type="text" value={mqttConfig.wsPort} onChange={e => setMqttConfig({ ...mqttConfig, wsPort: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: 4, border: `1px solid ${T.cardBorder}`, fontFamily: T.fontMono, fontSize: 10 }} />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => setShowMqttConfig(false)} style={{ flex: 1, padding: '10px', borderRadius: 6, border: `1px solid ${T.cardBorder}`, background: '#f8faff', color: T.textSecondary, fontSize: 11, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => { setShowMqttConfig(false); setMqttOk(false); setTimeout(() => setMqttOk(true), 1000); }} style={{ flex: 1, padding: '10px', borderRadius: 6, border: 'none', background: T.blue, color: 'white', fontSize: 11, fontFamily: T.fontCond, fontWeight: 700, cursor: 'pointer' }}>✓ Reconnect</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}