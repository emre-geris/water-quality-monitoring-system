// hifi-map-panel.jsx — Orta kolon: Etkileşimli Harita

// Leaflet-stili basemap + Animas nehri + 9 marker
function HFRiverMap({ w = 540, h = 420 }) {
  // Marker positions (matched to wireframe)
  const pts = [
    [70, 38, 0],  [110, 70, 1], [148, 102, 2], [128, 142, 3], [168, 178, 4],
    [212, 212, 5], [258, 252, 6], [298, 282, 7], [340, 318, 8],
  ];
  const sx = (x) => (x / 400) * w;
  const sy = (y) => (y / 360) * h;
  const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p[0])},${sy(p[1])}`).join(' ');
  // Tributaries
  const tribs = [
    { from: [90, 56], to: [55, 30] },
    { from: [138, 88], to: [180, 60] },
    { from: [158, 158], to: [120, 184] },
    { from: [230, 230], to: [274, 198] },
    { from: [320, 300], to: [365, 280] },
    { from: [102, 80], to: [80, 110] },
  ];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" style={{ display: 'block', borderRadius: 4 }}>
      <defs>
        {/* Subtle terrain bg gradient */}
        <linearGradient id="terrain-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F4F5F2" />
          <stop offset="100%" stopColor="#EFEFEC" />
        </linearGradient>
        {/* Halos for active markers */}
        {['watch', 'warning', 'alert', 'emergency'].map(lvl => (
          <radialGradient key={lvl} id={`halo-${lvl}`}>
            <stop offset="0%" stopColor={hf[lvl]} stopOpacity="0.42" />
            <stop offset="55%" stopColor={hf[lvl]} stopOpacity="0.18" />
            <stop offset="100%" stopColor={hf[lvl]} stopOpacity="0" />
          </radialGradient>
        ))}
        {/* Subtle drop shadow */}
        <filter id="marker-shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodOpacity="0.15" />
        </filter>
      </defs>

      {/* Basemap */}
      <rect width={w} height={h} fill="url(#terrain-bg)" />

      {/* Contour lines */}
      {[40, 90, 150, 210, 280].map((y, i) => (
        <path key={i} d={`M0,${sy(y)} Q${sx(80)},${sy(y - 10)} ${sx(200)},${sy(y - 4)} T${sx(400)},${sy(y - 14)}`}
              fill="none" stroke="#DFE0DC" strokeWidth="0.7" />
      ))}

      {/* State line */}
      <line x1="0" y1={sy(200)} x2={w} y2={sy(200)} stroke="#C8CAC0" strokeWidth="0.8" strokeDasharray="4 3" />
      <text x={w - 8} y={sy(200) - 5} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3} letterSpacing="0.04em">CO ─ NM</text>

      {/* Tributaries */}
      {tribs.map((t, i) => (
        <path key={i}
              d={`M${sx(t.from[0])},${sy(t.from[1])} Q${sx((t.from[0] + t.to[0]) / 2 + 5)},${sy((t.from[1] + t.to[1]) / 2)} ${sx(t.to[0])},${sy(t.to[1])}`}
              fill="none" stroke={hf.blue300} strokeWidth="1.2" opacity="0.5" strokeLinecap="round" />
      ))}

      {/* River — halo + main */}
      <path d={path} fill="none" stroke={hf.blue100} strokeWidth="6" strokeLinecap="round" />
      <path d={path} fill="none" stroke={hf.blue500} strokeWidth="2.4" strokeLinecap="round" />

      {/* Predicted spread (Durango → Cedar Hill, alert) */}
      {(() => {
        const [x1, y1] = [sx(212), sy(212)];
        const [x2, y2] = [sx(258), sy(252)];
        return (
          <g>
            <path d={`M${x1},${y1} Q${(x1 + x2) / 2 + 18},${(y1 + y2) / 2 - 4} ${x2},${y2}`}
                  fill="none" stroke={hf.alert} strokeWidth="5" strokeLinecap="round" opacity="0.16" />
            <path d={`M${x1},${y1} Q${(x1 + x2) / 2 + 18},${(y1 + y2) / 2 - 4} ${x2},${y2}`}
                  fill="none" stroke={hf.alert} strokeWidth="1.6" strokeDasharray="4 3" strokeLinecap="round" opacity="0.85" />
          </g>
        );
      })()}

      {/* Travel time labels */}
      {[
        { from: 1, to: 5, hours: 7.4 },
        { from: 5, to: 6, hours: 6.2 },
      ].map((tt, i) => {
        const [x1, y1] = [sx(pts[tt.from][0]), sy(pts[tt.from][1])];
        const [x2, y2] = [sx(pts[tt.to][0]), sy(pts[tt.to][1])];
        const mx = (x1 + x2) / 2 + 22, my = (y1 + y2) / 2 - 2;
        return (
          <g key={i} filter="url(#marker-shadow)">
            <rect x={mx - 22} y={my - 9} width="44" height="16" fill="#fff" stroke={hf.border} strokeWidth="0.8" rx="3" />
            <text x={mx} y={my + 2} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="10" fontWeight="600" fill={hf.ink}>~{tt.hours}h</text>
          </g>
        );
      })}

      {/* Markers */}
      {pts.map(([x, y, idx]) => {
        const st = STATIONS[idx];
        const lvl = st.alarm;
        const cx = sx(x), cy = sy(y);
        const isAlert = (lvl === 'alert' || lvl === 'emergency');
        const r = isAlert ? 13 : 11;
        return (
          <g key={idx} transform={`translate(${cx},${cy})`}>
            {/* Halo */}
            {lvl !== 'none' && <circle r={r + 14} fill={`url(#halo-${lvl})`} />}
            {/* White outer ring */}
            <circle r={r + 2} fill="#fff" filter="url(#marker-shadow)" />
            {/* Severity ring */}
            <circle r={r} fill={SEV[lvl].color} stroke="#fff" strokeWidth="1.5" />
            {/* Station number */}
            <text textAnchor="middle" y="3.5" fontFamily='"JetBrains Mono", monospace' fontSize="11" fontWeight="700"
                  fill={lvl === 'emergency' ? '#fff' : hf.ink}>{idx + 1}</text>
            {/* Pilot star */}
            {idx === 5 && (
              <text x="0" y={-(r + 4)} textAnchor="middle" fontSize="10" fontWeight="700" fill={hf.ink}>★</text>
            )}
          </g>
        );
      })}

      {/* Scale bar */}
      <g transform={`translate(${w - 90}, ${h - 22})`}>
        <line x1="0" y1="0" x2="60" y2="0" stroke={hf.text2} strokeWidth="1.2" />
        <line x1="0" y1="-3" x2="0" y2="3" stroke={hf.text2} strokeWidth="1.2" />
        <line x1="30" y1="-2" x2="30" y2="2" stroke={hf.text2} strokeWidth="1.2" />
        <line x1="60" y1="-3" x2="60" y2="3" stroke={hf.text2} strokeWidth="1.2" />
        <text x="30" y="-6" textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text2}>50 km</text>
      </g>
      {/* Attribution */}
      <text x={w - 6} y={h - 4} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="7.5" fill={hf.text3}>
        © USGS NWIS · OSM
      </text>
    </svg>
  );
}

function HFLegend({ showPollution }) {
  return (
    <div style={{
      position: 'absolute', top: 14, right: 14,
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5,
      boxShadow: '0 2px 8px rgba(17,24,39,0.06)',
      padding: 10, fontSize: 10.5, minWidth: 154,
    }}>
      <div style={{ fontSize: 10, fontWeight: 600, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>Alarm seviyesi</div>
      {Object.entries(SEV).map(([k, v]) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '1.5px 0' }}>
          <span style={{ width: 10, height: 10, background: v.color, borderRadius: '50%', border: `1.5px solid #fff`, boxShadow: `0 0 0 1px ${hf.border}` }} />
          <span style={{ fontSize: 10.5, color: hf.ink }}>{v.label}</span>
        </div>
      ))}
      <div style={{ marginTop: 8, paddingTop: 7, borderTop: `1px solid ${hf.rule}`, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 18, height: 2.5, background: hf.alert, opacity: 0.7, borderRadius: 1 }} />
          <span style={{ fontSize: 10, color: hf.text2 }}>tahmini yayılım</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 18, height: 1.5, background: hf.blue300 }} />
          <span style={{ fontSize: 10, color: hf.text2 }}>tributary</span>
        </div>
      </div>
      {showPollution && (
        <div style={{ marginTop: 8, paddingTop: 7, borderTop: `1px solid ${hf.rule}`, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ fontSize: 9.5, fontWeight: 600, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>Kirlilik kaynağı</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 10, height: 10, background: '#EF4444', display: 'inline-block' }} />
            <span style={{ fontSize: 10 }}>NPDES (SNC)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 10, height: 10, background: '#FCD34D', display: 'inline-block' }} />
            <span style={{ fontSize: 10 }}>NPDES (OK)</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 10, height: 10, background: '#7C2D12', transform: 'rotate(45deg)' }} />
            <span style={{ fontSize: 10 }}>Superfund</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 12, height: 12, background: 'rgba(124,58,237,0.7)', borderRadius: '50%' }} />
            <span style={{ fontSize: 10 }}>TRI (∝ lbs)</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Kaskad (tahmini yayılım) katman görünürlüğü toggle'ı — haritadaki kırmızı kesikli
// yayılım çizgisini açıp kapatır (animasyon "Kaskad oynat" butonundan ayrı).
function HFCascadeToggle({ on = true, onToggle = () => {} }) {
  return (
    <div onClick={onToggle} style={{
      position: 'absolute', top: 14, left: 14,
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5,
      boxShadow: '0 2px 8px rgba(17,24,39,0.06)',
      padding: '8px 12px', fontSize: 11, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
    }}>
      <span style={{ fontSize: 11, color: hf.text2 }}>Kaskad yayılım</span>
      <span style={{
        width: 28, height: 16, borderRadius: 999, background: on ? hf.ink : hf.borderS,
        position: 'relative', transition: 'background 0.15s',
      }}>
        <span style={{
          position: 'absolute', top: 2, width: 12, height: 12, borderRadius: '50%', background: '#fff',
          left: on ? 14 : 2, transition: 'left 0.15s',
        }} />
      </span>
      <span style={{ fontSize: 10.5, fontFamily: '"JetBrains Mono", monospace', fontWeight: 600, color: hf.ink }}>
        {on ? 'AÇIK' : 'KAPALI'}
      </span>
    </div>
  );
}

function HFHoverTooltip({ left = 250, top = 130 }) {
  return (
    <div style={{
      position: 'absolute', left, top,
      background: hf.card, border: `1.5px solid ${hf.alert}`, borderRadius: 5,
      boxShadow: '0 6px 16px rgba(17,24,39,0.12)',
      padding: '10px 12px', minWidth: 180,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <HFSeverityChip level="alert" compact />
        <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, color: hf.text3 }}>02:14 önce</span>
      </div>
      <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 13, fontWeight: 700, marginTop: 6, color: hf.ink }}>
        09361500 <span style={{ fontSize: 10, fontWeight: 500, color: hf.text3 }}>★ pilot</span>
      </div>
      <div style={{ fontSize: 11, color: hf.text2, marginTop: 1 }}>Animas R at Durango, CO</div>
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8,
        paddingTop: 8, borderTop: `1px solid ${hf.rule}`,
      }}>
        <HFMetric label="WQI" value="41" deltaLevel="alert" size="m" />
        <HFMetric label="Aktif Alarm" value="1" size="m" />
      </div>
      <div style={{ marginTop: 8, fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.text2 }}>
        Cond <span style={{ color: hf.alert, fontWeight: 700 }}>850 µS ↑34%</span>
      </div>
    </div>
  );
}

// İşlevsel zaman seçici — global as-of store'u sürer (zaman makinesi). Slider tıklanır/
// sürüklenir; olay tikleri GERÇEK WQ.events'ten; çubuklar canlı/geri-atlama yapar.
function HFTimeScrubber() {
  const [asOf, setAsOf] = useAsOf();
  const trackRef = React.useRef(null);
  const _iso = (d) => {
    const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dd}`;
  };
  const s = (window.WQ && window.WQ.summary) || {};
  const startStr = s.date_start || '2014-01-01';
  const endStr = s.date_end || '2026-05-02';
  const start = new Date(startStr), end = new Date(endStr);
  const span = Math.max(1, end - start);
  const isLive = !asOf;
  const effective = asOf ? new Date(asOf) : end;
  const frac = Math.min(1, Math.max(0, (effective - start) / span));

  // GERÇEK olay işaretleri (WQ.events) — tıklanabilir tik
  const events = ((window.WQ && window.WQ.events) || [])
    .map((e) => ({ name: e.event, date: e.event_start ? new Date(e.event_start) : null,
                   lvl: _LVL[e.expected_min_level] || 'warning' }))
    .filter((e) => e.date && !isNaN(e.date.getTime()))
    .map((e) => ({ ...e, p: Math.min(1, Math.max(0, (e.date - start) / span)) }));

  function setFromClientX(clientX) {
    const el = trackRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const d = new Date(start.getTime() + f * span);
    const iso = _iso(d);
    setAsOf(iso >= endStr ? null : iso);  // sona denk gelirse canlı moda dön
  }
  function onTrackDown(e) {
    e.preventDefault();
    setFromClientX(e.clientX);
    const move = (ev) => setFromClientX(ev.clientX);
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  const jumpRel = (days) => {
    const d = new Date(effective.getTime() - days * 86400000);
    setAsOf(_iso(d < start ? start : d));
  };
  const chips = [
    { label: 'Şimdi', on: () => setAsOf(null), active: isLive, mono: false },
    { label: '−30g', on: () => jumpRel(30), mono: false },
    { label: '−1y', on: () => jumpRel(365), mono: false },
    { label: '2015-08', on: () => setAsOf('2015-08-10'), mono: true },
    { label: '2025-10', on: () => setAsOf('2025-10-15'), mono: true },
  ];
  // Alt eksen yıl etiketleri (start → end arası 5 nokta)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) =>
    new Date(start.getTime() + t * span).getFullYear());

  return (
    <div style={{
      background: hf.card, border: `1px solid ${isLive ? hf.border : hf.blue500}`, borderRadius: 5,
      boxShadow: isLive ? '0 2px 8px rgba(17,24,39,0.04)' : '0 2px 10px rgba(33,113,181,0.18)',
      padding: '10px 14px', transition: 'border-color 0.15s, box-shadow 0.15s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <span style={{ fontSize: 10, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Zaman</span>
        <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 600, color: isLive ? hf.ink : hf.blue700 }}>
          {asOf || endStr}
        </span>
        <span style={{
          padding: '1px 6px', borderRadius: 3, fontSize: 9, fontWeight: 700, letterSpacing: '0.04em',
          background: isLive ? 'rgba(16,185,129,0.12)' : 'rgba(33,113,181,0.12)',
          color: isLive ? '#0F766E' : hf.blue700,
        }}>{isLive ? 'CANLI (arşiv sonu)' : 'GEÇMİŞ'}</span>
        <span style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          {chips.map((c) => (
            <span key={c.label} onClick={c.on} style={{
              padding: '3px 9px', fontSize: 10.5, fontWeight: 500, borderRadius: 3,
              border: `1px solid ${c.active ? hf.ink : hf.border}`,
              background: c.active ? hf.ink : 'transparent',
              color: c.active ? hf.card : hf.text2,
              fontFamily: c.mono ? '"JetBrains Mono", monospace' : 'Inter, sans-serif',
              cursor: 'pointer', userSelect: 'none',
            }}>{c.label}</span>
          ))}
        </span>
      </div>
      <div ref={trackRef} onPointerDown={onTrackDown} style={{
        position: 'relative', height: 16, background: hf.panel,
        border: `1px solid ${hf.border}`, borderRadius: 3, cursor: 'pointer', touchAction: 'none',
      }}>
        {/* Geçmiş→effective dolu bandı */}
        <span style={{
          position: 'absolute', left: 0, top: 0, bottom: 0, width: `${frac * 100}%`,
          background: isLive ? 'rgba(17,24,39,0.05)' : 'rgba(33,113,181,0.12)', borderRadius: '3px 0 0 3px',
        }} />
        {events.map((ev, i) => (
          <span key={i} title={`${ev.name} · ${_iso(ev.date)}`}
            onPointerDown={(e) => { e.stopPropagation(); setAsOf(_iso(ev.date)); }}
            style={{
              position: 'absolute', left: `${ev.p * 100}%`, top: 1, bottom: 1,
              width: 2.5, background: SEV[ev.lvl].color, cursor: 'pointer',
            }} />
        ))}
        {/* Handle */}
        <span style={{
          position: 'absolute', left: `${frac * 100}%`, top: -3, bottom: -3, width: 3,
          background: isLive ? hf.ink : hf.blue500, borderRadius: 1, transform: 'translateX(-1px)',
        }} />
        <span style={{
          position: 'absolute', left: `calc(${frac * 100}% - 6px)`, top: -7,
          width: 13, height: 13, background: isLive ? hf.ink : hf.blue500, borderRadius: '50%',
          border: `2px solid #fff`, boxShadow: '0 1px 3px rgba(17,24,39,.2)',
        }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 9, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
        {ticks.map((y, i) => <span key={i}>{y}</span>)}
      </div>
    </div>
  );
}

function HFMapPanel({ tileStyle = 'esriTopo', showPollution = false, cascadePlaying = false, onCascadePlay = () => {}, onCascadeComplete = () => {} }) {
  const fsRef = React.useRef(null);
  const [showCascade, setShowCascade] = React.useState(true);
  const toggleFullscreen = () => {
    const el = fsRef.current; if (!el) return;
    if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
    else if (el.requestFullscreen) { el.requestFullscreen(); }
  };
  return (
    <HFCard padded={false} style={{ height: '100%', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '14px 16px', borderBottom: `1px solid ${hf.border}`, background: hf.card }}>
        <HFPanelHeader
          title="Etkileşimli Harita"
          sub="9 istasyon · Animas Nehri zinciri · CO → NM · OSM"
          action={
            <div style={{ display: 'flex', gap: 6 }}>
              <span onClick={toggleFullscreen} style={{
                padding: '4px 9px', border: `1px solid ${hf.border}`, borderRadius: 4,
                fontSize: 11, color: hf.text2, cursor: 'pointer',
              }}>⛶ Tam ekran</span>
            </div>
          }
        />
      </div>
      <div style={{ position: 'relative', flex: 1, padding: 14, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div ref={fsRef} style={{ position: 'relative', flex: 1, minHeight: 0, background: hf.card }}>
          <HFLeafletMap tileStyle={tileStyle} showPollution={showPollution} showCascade={showCascade} />
          <HFLegend showPollution={showPollution} />
          <HFCascadeToggle on={showCascade} onToggle={() => setShowCascade((v) => !v)} />
          {!cascadePlaying && <HFCascadePlayButton onPlay={onCascadePlay} />}
          <HFCascadePlayback playing={cascadePlaying} onComplete={onCascadeComplete} />
        </div>
        <div style={{ height: 84, marginTop: 10, position: 'relative' }}>
          <HFTimeScrubber />
        </div>
      </div>
    </HFCard>
  );
}

window.HFMapPanel = HFMapPanel;
