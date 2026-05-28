// hifi-page-goldking.jsx — Gold King 2015 vaka çalışması sayfası

// ── Hero header ─────────────────────────────────────────────────
function HFGoldKingHero() {
  return (
    <div style={{
      background: 'linear-gradient(135deg, #7C2D12 0%, #9A3412 100%)',
      color: '#FFF', padding: '20px 24px', position: 'relative', overflow: 'hidden',
    }}>
      {/* Subtle texture */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.08, pointerEvents: 'none' }}>
        <defs>
          <pattern id="gk-tex" width="40" height="40" patternUnits="userSpaceOnUse">
            <circle cx="20" cy="20" r="1" fill="#fff" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#gk-tex)" />
      </svg>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 24 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 10px', background: 'rgba(255,255,255,0.16)', borderRadius: 3, fontSize: 11, letterSpacing: '0.04em', textTransform: 'uppercase', fontWeight: 600 }}>
            <span style={{ width: 8, height: 8, background: '#FCD34D', borderRadius: '50%' }} />
            VAKA ÇALIŞMASI · 10 GT olaydan biri
          </div>
          <div style={{ fontSize: 32, fontWeight: 700, marginTop: 12, letterSpacing: '-0.02em', lineHeight: 1.05 }}>
            Gold King Mine Felaketi
          </div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 13, marginTop: 6, opacity: 0.85, letterSpacing: '0.02em' }}>
            {GOLD_KING.date} · {GOLD_KING.time} · 37.8945°N 107.6388°W
          </div>
          <div style={{ fontSize: 13.5, marginTop: 12, maxWidth: 720, lineHeight: 1.55, opacity: 0.93 }}>
            EPA müteahhitlerinin maden drenajını incelediği sırada aşırı basınç biriken atık su salındı.
            <b> {GOLD_KING.releaseVolume}</b> Fe-yoğun kirletici plume Cement Creek üzerinden Animas Nehri'ne karıştı
            ve 7 günde Lake Powell'a kadar yayıldı.
          </div>
        </div>
        {/* Key impact stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, minWidth: 360 }}>
          {[
            { label: 'Etkilenen istasyon', value: '6/9', sub: 'zincirin %67\'si' },
            { label: 'Lab metal aşımı',    value: '6/7',  sub: 'Zn 15× · Pb 58× · Fe 326×' },
            { label: 'Zincirdeki yol',     value: '~720km', sub: 'Silverton → Lake Powell' },
            { label: 'Sistem tetikledi mi?', value: '✗', sub: 'retrospektif rekonstrüksiyon', alert: true },
          ].map((s, i) => (
            <div key={i} style={{
              background: s.alert ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.14)',
              border: `1px solid rgba(255,255,255,${s.alert ? 0.3 : 0.2})`, borderRadius: 4, padding: '10px 12px',
            }}>
              <div style={{ fontSize: 10, opacity: 0.7, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>{s.label}</div>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 22, fontWeight: 700, marginTop: 2, letterSpacing: '-0.01em' }}>{s.value}</div>
              <div style={{ fontSize: 10, opacity: 0.75, marginTop: 1 }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Timeline component ─────────────────────────────────────────
function HFGKTimeline() {
  const maxT = Math.max(...GOLD_KING.timeline.map(t => t.t));
  return (
    <HFCard padded={false}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${hf.border}` }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Zaman çizelgesi</span>
        <span style={{ marginLeft: 8, fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          olaydan +168 saat sonrasına kadar
        </span>
      </div>
      <div style={{ padding: '14px 18px', position: 'relative' }}>
        {/* Vertical line */}
        <div style={{ position: 'absolute', left: 64, top: 18, bottom: 18, width: 2, background: hf.border }} />
        {GOLD_KING.timeline.map((e, i) => {
          const sev = SEV[e.sev];
          return (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '50px 28px 1fr', gap: 12, marginBottom: 10, alignItems: 'flex-start' }}>
              <div style={{
                fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 700,
                color: hf.text2, textAlign: 'right', paddingTop: 1,
              }}>
                {e.t === 0 ? 'T₀' : `+${e.t}h`}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 2 }}>
                <span style={{
                  width: 14, height: 14, borderRadius: '50%', background: sev.color,
                  border: `2px solid #fff`, boxShadow: `0 0 0 1.5px ${sev.color}40`,
                  position: 'relative', zIndex: 1,
                }} />
              </div>
              <div>
                <div style={{ fontSize: 12, color: hf.ink, fontWeight: 600 }}>{e.loc}</div>
                <div style={{ fontSize: 11, color: hf.text2, marginTop: 2, lineHeight: 1.45 }}>{e.desc}</div>
              </div>
            </div>
          );
        })}
      </div>
    </HFCard>
  );
}

// ── Lab samples panel ──────────────────────────────────────────
function HFGKLab() {
  const maxFactor = Math.max(...GOLD_KING.labSamples.map(s => s.factor));
  return (
    <HFCard padded={false}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>WQP Lab Metalleri</span>
        <span style={{ fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          gözlem / EPA CCC (aquatic life, chronic)
        </span>
        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: hf.text2 }}>
          <b style={{ color: hf.alert }}>6/7</b> kronik eşiği aştı
        </span>
      </div>
      <div style={{ padding: '12px 14px' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${hf.border}` }}>
              {['Metal', 'Gözlem (µg/L)', 'CCC (µg/L)', 'Aşım Katsayısı'].map(h => (
                <th key={h} style={{
                  textAlign: 'left', padding: '6px 8px', fontSize: 10, color: hf.text3,
                  textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GOLD_KING.labSamples.map((s, i) => {
              const sev = SEV[s.severity];
              return (
                <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
                  <td style={{ padding: '7px 8px', fontWeight: 600, color: hf.ink }}>{s.metal}</td>
                  <td style={{ padding: '7px 8px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink }}>
                    {s.observed.toLocaleString('tr-TR')}
                  </td>
                  <td style={{ padding: '7px 8px', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{s.ccc}</td>
                  <td style={{ padding: '7px 8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, height: 8, background: hf.panel, borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
                        <div style={{
                          width: `${Math.min(100, (s.factor / maxFactor) * 100)}%`, height: '100%',
                          background: sev.color, borderRadius: 2,
                        }} />
                        {/* threshold mark at 1× */}
                        <span style={{ position: 'absolute', left: `${(1 / maxFactor) * 100}%`, top: -2, bottom: -2, width: 1, background: hf.ink }} />
                      </div>
                      <span style={{
                        fontFamily: '"JetBrains Mono", monospace', fontSize: 11.5, fontWeight: 700,
                        color: sev.color === SEV.emergency.color ? sev.color : hf.ink,
                        minWidth: 50, textAlign: 'right',
                      }}>
                        {s.factor < 1 ? `${s.factor.toFixed(2)}×` : `${s.factor.toFixed(1)}×`}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div style={{
          marginTop: 10, padding: '8px 10px', background: hf.panel, borderRadius: 3,
          fontSize: 10.5, color: hf.text2, lineHeight: 1.5,
        }}>
          Veri: USGS Water Quality Portal (WQP) · BLM Sampling Plan post-spill · 2015-08-06 → 2015-08-12 pencere
        </div>
      </div>
    </HFCard>
  );
}

// ── Cascade propagation chain ──────────────────────────────────
function HFGKCascade() {
  return (
    <HFCard padded={false}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${hf.border}` }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Kaskad yayılımı</span>
        <span style={{ marginLeft: 8, fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          9 zincir istasyonu · upstream → downstream gecikme
        </span>
      </div>
      <div style={{ padding: '16px 14px' }}>
        <svg viewBox="0 0 660 100" width="100%" height="100">
          {/* River line */}
          <path d="M30,50 L630,50" stroke={hf.blue500} strokeWidth="3" opacity="0.55" />
          {ANIMAS_STATIONS_GEO.map((s, i) => {
            const affected = GOLD_KING.affectedStationIdx.includes(s.idx);
            const x = 30 + (i / 8) * 600;
            const r = affected ? 14 : 11;
            const c = affected ? hf.emergency : hf.text4;
            // Approximate arrival hours from timeline
            const tl = GOLD_KING.timeline.find(t => t.loc.includes(s.short) || t.loc.includes(s.code));
            return (
              <g key={i} transform={`translate(${x}, 50)`}>
                {affected && (
                  <circle r={r + 8} fill={hf.emergency} opacity="0.18">
                    <animate attributeName="r" values={`${r + 6};${r + 14};${r + 6}`} dur="2.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle r={r} fill={c} stroke="#fff" strokeWidth="2" />
                <text textAnchor="middle" y="4" fontFamily='"JetBrains Mono", monospace' fontSize="11" fontWeight="700"
                      fill={affected ? '#fff' : hf.text2}>{s.idx + 1}</text>
                <text textAnchor="middle" y={r + 18} fontFamily='"JetBrains Mono", monospace' fontSize="9.5"
                      fontWeight="600" fill={hf.ink}>{s.code}</text>
                <text textAnchor="middle" y={r + 30} fontFamily="Inter" fontSize="9" fill={hf.text3}>
                  {s.short}
                </text>
                {tl && (
                  <g transform={`translate(0, -${r + 6})`}>
                    <rect x="-22" y="-15" width="44" height="14" fill={hf.emergency} rx="2" />
                    <text textAnchor="middle" y="-4" fontFamily='"JetBrains Mono", monospace' fontSize="9"
                          fontWeight="700" fill="#fff">{tl.t === 0 ? 'T₀' : `+${tl.t}h`}</text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
        <div style={{
          marginTop: 4, padding: '8px 10px', background: '#FEF2F2', border: `1px solid ${hf.alert}40`,
          borderRadius: 3, fontSize: 10.5, color: hf.text2, lineHeight: 1.5,
        }}>
          <b style={{ color: hf.alert }}>Etkilenen 6 istasyonun tümü</b> zincirin yukarısında (CO).
          Cedar Hill (NM) seyrelmeye rağmen renkli plume tespit etti · Farmington sonrası San Juan River dahil oldu.
        </div>
      </div>
    </HFCard>
  );
}

// ── Multi-param chart during event ─────────────────────────────
function HFGKMultiParam() {
  const data = {
    Cond: { color: hf.alert, vals: [380, 410, 425, 1820, 2400, 1900, 1450, 980, 620] },
    pH:   { color: hf.lstm,  vals: [7.5, 7.4, 7.3, 4.8, 5.0, 5.6, 6.2, 6.8, 7.1] },
    Turb: { color: '#0E7E7E', vals: [12, 14, 16, 380, 280, 180, 95, 48, 22] },
  };
  const days = ['-3g', '-2g', '-1g', '0', '+1g', '+2g', '+3g', '+5g', '+7g'];
  return (
    <HFCard padded={false}>
      <div style={{ padding: '12px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Olay anı parametre sinyalleri</span>
        <span style={{ fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          09361500 Durango (downstream) · 15-dk IV · 9 günlük pencere
        </span>
      </div>
      <div style={{ padding: 14 }}>
        <svg viewBox="0 0 600 220" width="100%" height="220">
          {/* Grid */}
          {[40, 80, 120, 160].map(y => (
            <line key={y} x1="40" y1={y} x2="590" y2={y} stroke={hf.rule} strokeWidth="0.5" />
          ))}
          {/* Event vertical */}
          {(() => {
            const eventX = 40 + (3 / 8) * 550;
            return (
              <g>
                <line x1={eventX} y1={20} x2={eventX} y2={185} stroke={hf.alert} strokeWidth="1.5" strokeDasharray="3 2" />
                <rect x={eventX - 30} y={6} width="60" height="16" fill={hf.alert} rx="2" />
                <text x={eventX} y={18} textAnchor="middle" fontFamily="Inter" fontSize="10" fontWeight="700" fill="#fff">OLAY</text>
              </g>
            );
          })()}
          {/* Lines for each param (normalized per series) */}
          {Object.entries(data).map(([name, s], si) => {
            const max = Math.max(...s.vals), min = Math.min(...s.vals);
            const norm = (v) => 175 - ((v - min) / (max - min) || 0) * 145;
            const path = s.vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${40 + (i / 8) * 550},${norm(v)}`).join(' ');
            return (
              <g key={name}>
                <path d={path} fill="none" stroke={s.color} strokeWidth="2" strokeLinecap="round" />
                {s.vals.map((v, i) => (
                  <circle key={i} cx={40 + (i / 8) * 550} cy={norm(v)} r="2.5" fill={s.color} />
                ))}
                {/* Label at end */}
                <text x={596} y={norm(s.vals[s.vals.length - 1]) + 3} fontFamily='"JetBrains Mono", monospace'
                      fontSize="11" fontWeight="700" fill={s.color}>{name}</text>
                {/* Peak callout for emergency event */}
                {(() => {
                  const peakIdx = s.vals.indexOf(name === 'pH' ? min : max);
                  return (
                    <g transform={`translate(${40 + (peakIdx / 8) * 550}, ${norm(s.vals[peakIdx])})`}>
                      <circle r="4.5" fill={s.color} stroke="#fff" strokeWidth="1.5" />
                    </g>
                  );
                })()}
              </g>
            );
          })}
          {/* X axis labels */}
          {days.map((d, i) => (
            <text key={d} x={40 + (i / 8) * 550} y={210} textAnchor="middle"
                  fontFamily='"JetBrains Mono", monospace' fontSize="10" fill={hf.text3}>{d}</text>
          ))}
        </svg>
        <div style={{ display: 'flex', gap: 16, marginTop: 6, fontSize: 11, color: hf.text2 }}>
          {Object.entries(data).map(([name, s]) => (
            <span key={name} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, height: 2, background: s.color }} />
              <span>{name}</span>
            </span>
          ))}
        </div>
      </div>
    </HFCard>
  );
}

// ── Why missed + retro fixes ───────────────────────────────────
function HFGKAnalysis() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      <HFCard>
        <HFPanelHeader title="Sistemimiz neden tetiklemedi?" sub="şeffaflık · 4 sebep" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GOLD_KING.whyMissed.map((m, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '20px 1fr', gap: 8 }}>
              <div style={{
                width: 18, height: 18, background: hf.alertBg, color: hf.alert, borderRadius: 3,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 700,
              }}>{i + 1}</div>
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>{m.title}</div>
                <div style={{ fontSize: 10.5, color: hf.text2, marginTop: 2, lineHeight: 1.5 }}>{m.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </HFCard>
      <HFCard>
        <HFPanelHeader title="Sonradan yapılan iyileştirmeler" sub="öğrendiklerimiz · 4 madde" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GOLD_KING.retroFixes.map((r, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '20px 1fr', gap: 8 }}>
              <div style={{
                width: 18, height: 18, background: `${hf.hHealthy}30`, color: '#3F6B33', borderRadius: 3,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 12, fontWeight: 700,
              }}>✓</div>
              <div style={{ fontSize: 11, color: hf.ink, lineHeight: 1.5 }}>{r}</div>
            </div>
          ))}
        </div>
      </HFCard>
    </div>
  );
}

// ── Page composer ──────────────────────────────────────────────
function HiFiPageGoldKing() {
  const W = 1440, H = 940, P = 16;
  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink, overflow: 'auto' }}>
      <HFTopBar activePage="archive" breadcrumb={
        <>
          <span style={{ color: hf.text3 }}>Olay Arşivi</span>
          <span style={{ color: hf.text3 }}>/</span>
          <span style={{ color: hf.ink, fontWeight: 600 }}>Gold King Mine 2015-08-05</span>
        </>
      } />
      <HFGoldKingHero />
      <div style={{ padding: P, display: 'flex', flexDirection: 'column', gap: P }}>
        <HFGKCascade />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: P }}>
          <HFGKTimeline />
          <div style={{ display: 'flex', flexDirection: 'column', gap: P }}>
            <HFGKLab />
            <HFGKMultiParam />
          </div>
        </div>
        <HFGKAnalysis />
      </div>
    </div>
  );
}

window.HiFiPageGoldKing = HiFiPageGoldKing;
