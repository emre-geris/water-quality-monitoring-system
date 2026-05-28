// hifi-v1b.jsx — Hi-Fi mockup, V1b yapısına dayalı
// Brief'in spec'i: #FAFAFA bg, Inter + JetBrains Mono, beyaz kartlar,
// ColorBrewer Blues, alarm renkleri kesin, Observable hissiyatı.
// Single file ~ React komponentlerine yakın yapı (handoff'a hazır).

// ── Design tokens ──────────────────────────────────────────────────
const hf = {
  // Surfaces
  bg:           '#FAFAFA',
  card:         '#FFFFFF',
  panel:        '#F4F5F7',
  border:       '#E5E7EB',
  borderS:      '#D1D5DB',
  rule:         '#F0F1F4',
  // Ink
  ink:          '#111827',
  text2:        '#4B5563',
  text3:        '#9CA3AF',
  text4:        '#D1D5DB',
  // Alarm (brief)
  none:         '#E5E7EB',
  watch:        '#FCD34D',
  warning:      '#FB923C',
  alert:        '#EF4444',
  emergency:    '#7C2D12',
  // Tint backgrounds for severities (very subtle)
  watchBg:      'rgba(252, 211, 77, 0.10)',
  warningBg:    'rgba(251, 146, 60, 0.10)',
  alertBg:      'rgba(239, 68, 68, 0.08)',
  emergencyBg:  'rgba(124, 45, 18, 0.10)',
  // ColorBrewer Blues
  blue50:       '#EFF6FB',
  blue100:      '#D6E6F4',
  blue200:      '#9ECAE1',
  blue300:      '#6BAED6',
  blue500:      '#2171B5',
  blue700:      '#08519C',
  // Model badges
  sarima:       '#2563EB',
  xgboost:      '#0E7E7E',
  lstm:         '#7C3AED',
  prophet:      '#DB2777',
  // Sensor health (Spectral-light)
  hHealthy:     '#86B97A',
  hDegraded:    '#E0C870',
  hSuspect:     '#E8A26B',
  hFailed:      '#C95C4A',
  hInactive:    '#F3F4F6',
};

const tr = (n, d = 0) => n.toLocaleString('tr-TR', { minimumFractionDigits: d, maximumFractionDigits: d });

// ── Severity meta ──────────────────────────────────────────────────
const SEV = {
  none:      { label: 'Yok',    color: hf.none,      bg: 'transparent',  txt: hf.text2 },
  watch:     { label: 'Gözlem', color: hf.watch,     bg: hf.watchBg,     txt: '#92400E' },
  warning:   { label: 'Uyarı',  color: hf.warning,   bg: hf.warningBg,   txt: '#9A3412' },
  alert:     { label: 'Alarm',  color: hf.alert,     bg: hf.alertBg,     txt: '#991B1B' },
  emergency: { label: 'Acil',   color: hf.emergency, bg: hf.emergencyBg, txt: '#7C2D12' },
};

// ── Atomic UI ─────────────────────────────────────────────────────
function HFCard({ children, style, padded = true }) {
  return (
    <div style={{
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 6,
      boxShadow: '0 1px 2px rgba(17, 24, 39, 0.03)',
      ...style,
    }}>
      {padded ? <div style={{ padding: 16 }}>{children}</div> : children}
    </div>
  );
}

function HFPanelHeader({ title, sub, action }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, color: hf.ink, letterSpacing: '-0.005em' }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: hf.text3, marginTop: 2, fontFamily: '"JetBrains Mono", monospace' }}>{sub}</div>}
      </div>
      {action}
    </div>
  );
}

function HFSeverityChip({ level, mono = false, compact = false }) {
  const s = SEV[level] || SEV.none;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: compact ? '1px 6px 1px 4px' : '2px 8px 2px 5px',
      background: s.bg, border: `1px solid ${s.color}`, borderRadius: 3,
      fontFamily: mono ? '"JetBrains Mono", monospace' : 'Inter, sans-serif',
      fontSize: compact ? 9.5 : 10.5, fontWeight: 600, letterSpacing: '0.02em',
      color: s.txt, textTransform: 'uppercase', lineHeight: 1.3, whiteSpace: 'nowrap',
    }}>
      <span style={{
        width: 6, height: 6, background: s.color, borderRadius: '50%',
        display: 'inline-block',
      }} />
      {s.label}
    </span>
  );
}

function HFModelBadge({ model }) {
  const c = { SARIMA: hf.sarima, XGBoost: hf.xgboost, LSTM: hf.lstm, Prophet: hf.prophet }[model] || hf.ink;
  return (
    <span style={{
      padding: '1px 7px', background: c, color: '#fff', borderRadius: 3,
      fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, fontWeight: 700,
      letterSpacing: '0.02em', textTransform: 'none',
    }}>{model}</span>
  );
}

function HFMetric({ label, value, unit, delta, deltaLevel, sub, size = 'm' }) {
  const sz = { s: 14, m: 20, l: 28, xl: 44 }[size];
  return (
    <div>
      {label && <div style={{ fontSize: 10.5, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>{label}</div>}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
        <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: sz, fontWeight: 700, color: hf.ink, lineHeight: 1, letterSpacing: '-0.01em' }}>{value}</span>
        {unit && <span style={{ fontSize: sz * 0.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>{unit}</span>}
        {delta && <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: sz * 0.45, fontWeight: 600, color: SEV[deltaLevel || 'none'].color === hf.none ? hf.text2 : SEV[deltaLevel || 'none'].txt, marginLeft: 4 }}>{delta}</span>}
      </div>
      {sub && <div style={{ fontSize: 10, color: hf.text3, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

// ── Mini sparkline (used in alarm cards) ───────────────────────────
function HFSparkline({ data, color = hf.blue500, w = 100, h = 36, thresholdY = null }) {
  const max = Math.max(...data), min = Math.min(...data);
  const norm = (v) => h - 4 - ((v - min) / (max - min || 1)) * (h - 12);
  const stepX = (w - 8) / (data.length - 1);
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${4 + i * stepX},${norm(v)}`).join(' ');
  // Area fill
  const areaPath = path + ` L${4 + (data.length - 1) * stepX},${h - 2} L4,${h - 2} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block' }}>
      <path d={areaPath} fill={color} opacity="0.08" />
      {thresholdY !== null && (
        <line x1="4" y1={norm(thresholdY)} x2={w - 4} y2={norm(thresholdY)} stroke={color} strokeWidth="0.7" strokeDasharray="2 2" opacity="0.5" />
      )}
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={4 + (data.length - 1) * stepX} cy={norm(data[data.length - 1])} r="2.5" fill={color} stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

// ── Forecast chart (gerçek + backtest + tahmin + CI) ─────────────
function HFForecastChart({ color, history, backtest, forecast, outcome, ciLow, ciHigh, yDomain, w = 410, h = 96 }) {
  const _out = (outcome || []).filter((v) => v != null);
  const allVals = [...history, ...backtest, ...forecast, ..._out, ...(ciLow || []), ...(ciHigh || [])];
  const [yMin, yMax] = yDomain || [Math.min(...allVals) * 0.95, Math.max(...allVals) * 1.05];
  const xMax = (history.length - 1) + forecast.length; // history ends at "now", forecast continues
  const padL = 26, padR = 8, padT = 14, padB = 16;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const xToPx = (x) => padL + (x / xMax) * innerW;
  const yToPx = (y) => padT + (1 - (y - yMin) / (yMax - yMin)) * innerH;
  const pathFor = (arr, xStart) => arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xToPx(xStart + i)},${yToPx(v)}`).join(' ');
  const xNow = history.length - 1;

  // CI area path
  let ciPath = null;
  if (ciLow && ciHigh) {
    const up = ciHigh.map((v, i) => `${i === 0 ? 'M' : 'L'}${xToPx(xNow + i)},${yToPx(v)}`).join(' ');
    const dn = ciLow.map((v, i) => `L${xToPx(xNow + ciLow.length - 1 - i)},${yToPx(ciLow[ciLow.length - 1 - i])}`).join(' ');
    ciPath = up + ' ' + dn + ' Z';
  }

  // y ticks (3 levels)
  const yTicks = [yMin, (yMin + yMax) / 2, yMax];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} style={{ display: 'block' }}>
      {/* Grid lines */}
      {yTicks.map((yv, i) => (
        <g key={i}>
          <line x1={padL} y1={yToPx(yv)} x2={w - padR} y2={yToPx(yv)} stroke={hf.rule} strokeWidth="1" />
          <text x={padL - 4} y={yToPx(yv) + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.text3}>
            {yv >= 1000 ? Math.round(yv) : yv >= 100 ? Math.round(yv) : yv.toFixed(0)}
          </text>
        </g>
      ))}
      {/* CI band */}
      {ciPath && <path d={ciPath} fill={color} opacity="0.12" />}
      {/* Backtest (dashed) */}
      <path d={pathFor(backtest, 0)} fill="none" stroke={color} strokeWidth="1" strokeDasharray="3 2" opacity="0.65" />
      {/* History (solid darker gray) */}
      <path d={pathFor(history, 0)} fill="none" stroke={hf.text2} strokeWidth="1.6" strokeLinecap="round" />
      {/* History dots (sparse) */}
      {history.filter((_, i) => i % 3 === 0).map((v, idx) => {
        const i = idx * 3;
        return <circle key={i} cx={xToPx(i)} cy={yToPx(v)} r="1.4" fill={hf.text2} />;
      })}
      {/* Forecast solid colored */}
      <path d={pathFor(forecast, xNow)} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {/* Forecast endpoint */}
      {forecast.length > 0 && (
        <circle cx={xToPx(xNow + forecast.length - 1)} cy={yToPx(forecast[forecast.length - 1])} r="3" fill={color} stroke="#fff" strokeWidth="1.4" />
      )}
      {/* Outcome (gerçekleşen) — as-of modunda tahmin penceresindeki gerçek değerler */}
      {outcome && outcome.some((v) => v != null) && (() => {
        const segs = []; const dots = [];
        outcome.forEach((v, i) => {
          if (v == null) return;
          const px = xToPx(xNow + i), py = yToPx(v);
          segs.push(`${segs.length === 0 ? 'M' : 'L'}${px},${py}`);
          dots.push([px, py]);
        });
        return (
          <g>
            <path d={segs.join(' ')} fill="none" stroke={hf.ink} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
            {dots.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="1.5" fill={hf.ink} />)}
          </g>
        );
      })()}
      {/* "Now" vertical */}
      <line x1={xToPx(xNow)} y1={padT - 2} x2={xToPx(xNow)} y2={h - padB + 2} stroke={hf.ink} strokeWidth="0.8" strokeDasharray="2 2" />
      <text x={xToPx(xNow) + 3} y={padT + 7} fontFamily='Inter, sans-serif' fontSize="8.5" fill={hf.ink} fontWeight="600">şimdi</text>
      {/* X ticks */}
      <text x={padL} y={h - 3} fontFamily='"JetBrains Mono", monospace' fontSize="8" fill={hf.text3}>−14g</text>
      <text x={xToPx(xNow)} y={h - 3} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="8" fill={hf.text3}>0</text>
      <text x={w - padR} y={h - 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8" fill={hf.text3}>+7g</text>
    </svg>
  );
}

// ── Top Bar ────────────────────────────────────────────────────────
function HFTopBar({ activePage = 'main', breadcrumb = null }) {
  const pages = [
    { id: 'main',    label: 'Ana Ekran' },
    { id: 'station', label: 'İstasyon Detayı' },
    { id: 'archive', label: 'Olay Arşivi' },
    { id: 'method',  label: 'Sistem & Metodoloji' },
  ];
  return (
    <div style={{
      height: 56, background: hf.card, borderBottom: `1px solid ${hf.border}`,
      display: 'flex', alignItems: 'center', padding: '0 24px', gap: 32,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 26, height: 26, background: hf.ink, color: '#fff',
          borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 700,
        }}>W</div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.005em' }}>WQ-Animas</div>
          <div style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', letterSpacing: '0.04em', marginTop: -1 }}>SU KALİTESİ İZLEME</div>
        </div>
      </div>
      {/* Nav */}
      <div style={{ display: 'flex', gap: 4, marginLeft: 16 }}>
        {pages.map((n) => {
          const active = n.id === activePage;
          return (
            <span key={n.id}
              onClick={() => { if (window.HF_BUS) HF_BUS.select({ type: 'goto', page: n.id }); }}
              style={{
                padding: '6px 12px', fontSize: 12.5, fontWeight: active ? 600 : 500,
                color: active ? hf.ink : hf.text2,
                background: active ? hf.panel : 'transparent',
                borderRadius: 5, cursor: 'pointer',
              }}>{n.label}</span>
          );
        })}
      </div>
      {/* Breadcrumb (page-specific) */}
      {breadcrumb && (
        <div style={{
          marginLeft: 8, paddingLeft: 12, borderLeft: `1px solid ${hf.border}`,
          fontSize: 11.5, color: hf.text2, display: 'flex', alignItems: 'center', gap: 6,
        }}>
          {breadcrumb}
        </div>
      )}
      {/* Right meta */}
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 18, fontSize: 11.5, color: hf.text2 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 0 2px rgba(16,185,129,0.18)' }} />
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11 }}>CANLI · 14:32</span>
        </span>
        <div style={{ display: 'flex', gap: 14, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.text3 }}>
          <span><b style={{ color: hf.ink }}>11y</b> veri</span>
          <span><b style={{ color: hf.ink }}>9</b> istasyon</span>
          <span><b style={{ color: hf.ink }}>{(((window.WQ && window.WQ.summary && window.WQ.summary.total_alarms) || 0)).toLocaleString('tr-TR')}</b> alarm arşivi</span>
        </div>
        <span style={{ padding: '4px 10px', border: `1px solid ${hf.border}`, borderRadius: 4, fontSize: 11, color: hf.text2 }}>
          Son güncelleme · 2026-05-17 14:32
        </span>
      </div>
    </div>
  );
}

window.hf = hf; window.SEV = SEV;
window.HFCard = HFCard; window.HFPanelHeader = HFPanelHeader;
window.HFSeverityChip = HFSeverityChip; window.HFModelBadge = HFModelBadge;
window.HFMetric = HFMetric; window.HFSparkline = HFSparkline;
window.HFForecastChart = HFForecastChart; window.HFTopBar = HFTopBar;
window.tr = tr;
