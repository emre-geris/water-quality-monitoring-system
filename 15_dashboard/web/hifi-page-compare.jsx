// hifi-page-compare.jsx — İstasyon Karşılaştırma sayfası
// Operatör için: 2-3 istasyon yan yana, lag analizi, korelasyon, WQI dağılımı

// ── GERÇEK istasyon serisi (/api/station-series) → karşılaştırma veri seti ──
// Her metrik için son 60 NULL-OLMAYAN günlük değer (sahte üretim yok).
function buildCompareDataset(rows) {
  const pick = (key) => (rows || []).map((r) => r[key]).filter((v) => v != null).slice(-180);
  return {
    cond: pick('Cond_uScm_mean'),
    ph: pick('pH_mean'),
    turb: pick('Turbidity_FNU_mean'),
    wqi: pick('WQI_mean'),
  };
}
// Boş-diziye dayanıklı istatistik yardımcıları
const _emptyDS = { cond: [], ph: [], turb: [], wqi: [] };
const _last = (a, d = 0) => a && a.length ? a[a.length - 1].toFixed(d) : '—';
const _min = (a, d = 0) => a && a.length ? Math.min(...a).toFixed(d) : '—';
const _max = (a, d = 0) => a && a.length ? Math.max(...a).toFixed(d) : '—';
const _mean = (a, d = 0) => a && a.length ? (a.reduce((s, v) => s + v, 0) / a.length).toFixed(d) : '—';

// ── Station picker chip ─────────────────────────────────────────
function HFStationChip({ station, color, active = true, onRemove, onAdd }) {
  if (!station) {
    return (
      <button onClick={onAdd} style={{
        padding: '6px 12px', background: hf.card, color: hf.text2,
        border: `1px dashed ${hf.borderS}`, borderRadius: 4, fontSize: 12, cursor: 'pointer',
        display: 'inline-flex', alignItems: 'center', gap: 5,
      }}>+ İstasyon ekle</button>
    );
  }
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      padding: '6px 8px 6px 6px', background: hf.card,
      border: `2px solid ${color}`, borderRadius: 4,
    }}>
      <span style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
      <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11.5, fontWeight: 700, color: hf.ink }}>
        {station.code}
      </span>
      <span style={{ fontSize: 11, color: hf.text2 }}>· {station.short}</span>
      {onRemove && (
        <button onClick={onRemove} style={{
          width: 16, height: 16, padding: 0, background: 'transparent', border: 'none',
          color: hf.text3, fontSize: 14, lineHeight: 1, cursor: 'pointer',
        }}>×</button>
      )}
    </div>
  );
}

// ── Header with picker ─────────────────────────────────────────
const _CMP_RANGES = [['7g', 7], ['30g', 30], ['90g', 90], ['1y', 365]];
function HFCompareHeader({ selectedIdxs, setSelected, colors, rangeDays, setRangeDays }) {
  const all = STATIONS.filter(s => s.type === 'WQ' || s.code === '09361500');
  return (
    <div style={{ background: hf.card, borderBottom: `1px solid ${hf.border}`, padding: '18px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14 }}>
        <div>
          <div style={{ fontSize: 19, fontWeight: 700, color: hf.ink, letterSpacing: '-0.01em' }}>
            İstasyon Karşılaştırma
          </div>
          <div style={{ fontSize: 12, color: hf.text2, marginTop: 3 }}>
            2-3 istasyonu yan yana karşılaştır · zaman serisi · lag korelasyon · WQI dağılımı
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>aralık:</span>
          <div style={{ display: 'flex', background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4 }}>
            {_CMP_RANGES.map(([t, d], i) => {
              const on = rangeDays === d;
              return (
                <span key={t} onClick={() => setRangeDays && setRangeDays(d)} style={{
                  padding: '4px 11px', fontSize: 11, fontWeight: on ? 600 : 500,
                  color: on ? hf.card : hf.text2,
                  background: on ? hf.ink : 'transparent',
                  borderRight: i < _CMP_RANGES.length - 1 ? `1px solid ${hf.border}` : 'none',
                  cursor: 'pointer',
                }}>{t}</span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Station chips */}
      <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', marginRight: 4 }}>karşılaştır:</span>
        {selectedIdxs.map((idx, i) => {
          const s = STATIONS[idx];
          return (
            <HFStationChip key={idx} station={s} color={colors[i]}
              onRemove={selectedIdxs.length > 2 ? () => setSelected(selectedIdxs.filter(x => x !== idx)) : null} />
          );
        })}
        {selectedIdxs.length < 3 && (
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <select onChange={(e) => {
              const v = parseInt(e.target.value);
              if (!isNaN(v) && !selectedIdxs.includes(v)) setSelected([...selectedIdxs, v]);
              e.target.value = '';
            }} style={{
              padding: '6px 12px', background: hf.card, color: hf.text2,
              border: `1px dashed ${hf.borderS}`, borderRadius: 4, fontSize: 12, cursor: 'pointer',
              fontFamily: 'Inter, sans-serif',
            }}>
              <option value="">+ İstasyon ekle ▾</option>
              {STATIONS.filter(s => !selectedIdxs.includes(s.i - 1)).map(s => (
                <option key={s.code} value={s.i - 1}>{s.code} · {s.short}</option>
              ))}
            </select>
          </div>
        )}
        <button onClick={() => setSelected([3, 5])} style={{
          marginLeft: 'auto', padding: '4px 10px', fontSize: 11,
          background: 'transparent', color: hf.text3, border: 'none', cursor: 'pointer',
        }}>↺ Varsayılan</button>
      </div>
    </div>
  );
}

// ── Overlaid time-series chart ─────────────────────────────────
function HFCompareTimeSeries({ selectedIdxs, colors, datasets }) {
  const params = [
    { key: 'cond', label: 'İletkenlik', unit: 'µS/cm', yDomain: [200, 1100] },
    { key: 'ph',   label: 'pH',         unit: '',       yDomain: [6.0, 8.2] },
    { key: 'turb', label: 'Bulanıklık', unit: 'FNU',    yDomain: [0, 110] },
    { key: 'wqi',  label: 'WQI',        unit: '',       yDomain: [20, 100] },
  ];
  const W = 1408 - 32, padL = 44, padR = 12, padT = 8, padB = 18, chartH = 110;
  const innerW = W - padL - padR;
  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>Eşzamanlı parametre çizgileri</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· {selectedIdxs.length} istasyon overlay · paylaşımlı X ekseni</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 12, fontSize: 11 }}>
          {selectedIdxs.map((idx, i) => (
            <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, height: 2, background: colors[i] }} />
              <span style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.ink }}>{STATIONS[idx].code}</span>
            </span>
          ))}
        </div>
      </div>
      {params.map((p, pi) => {
        const series = selectedIdxs.map(idx => datasets[idx][p.key]);
        // y-ekseni VERİDEN hesaplanır (sabit aralık çizgileri canvas dışına taşırıyordu → görünmüyordu)
        const allV = series.flat().filter((v) => v != null);
        let [yMin, yMax] = p.yDomain;
        if (allV.length) {
          let lo = Math.min(...allV), hi = Math.max(...allV);
          if (lo === hi) { lo -= 1; hi += 1; }
          const pad = (hi - lo) * 0.12 || 1;
          yMin = lo - pad; yMax = hi + pad;
        }
        const yToPx = (v) => padT + (1 - (v - yMin) / (yMax - yMin)) * (chartH - padT - padB);
        const xToPx = (i, len) => padL + (len > 1 ? (i / (len - 1)) : 0.5) * innerW;
        return (
          <div key={p.key} style={{
            padding: '6px 10px', borderTop: pi > 0 ? `1px solid ${hf.rule}` : 'none',
          }}>
            <div style={{ padding: '0 0 0 44px', display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: hf.ink }}>{p.label}</span>
              <span style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{p.unit}</span>
              <span style={{ marginLeft: 'auto', fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
                {selectedIdxs.map((idx, i) => {
                  const data = datasets[idx][p.key];
                  return (
                    <span key={idx} style={{ marginLeft: 10, color: colors[i] }}>
                      {STATIONS[idx].code.slice(-4)}: <b>{_last(data, p.key === 'ph' ? 1 : 0)}</b>
                    </span>
                  );
                })}
              </span>
            </div>
            <svg viewBox={`0 0 ${W} ${chartH}`} width={W} height={chartH} style={{ display: 'block' }}>
              {/* Grid */}
              {[yMin, (yMin + yMax) / 2, yMax].map((yv, i) => (
                <g key={i}>
                  <line x1={padL} y1={yToPx(yv)} x2={W - padR} y2={yToPx(yv)} stroke={hf.rule} strokeWidth="0.6" />
                  <text x={padL - 4} y={yToPx(yv) + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.text3}>
                    {yv >= 100 ? Math.round(yv) : yv.toFixed(1)}
                  </text>
                </g>
              ))}
              {/* Series — boş seriyi atla, tek noktayı işaretle */}
              {series.map((data, si) => {
                if (!data || data.length === 0) return null;
                if (data.length === 1) {
                  return <circle key={si} cx={xToPx(0, 1)} cy={yToPx(data[0])} r="2.5" fill={colors[si]} />;
                }
                const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${xToPx(i, data.length)},${yToPx(v)}`).join(' ');
                return (
                  <g key={si}>
                    <path d={path} fill="none" stroke={colors[si]} strokeWidth="1.3" strokeLinecap="round" opacity="0.9" />
                  </g>
                );
              })}
              {/* Veri yok uyarısı — seçili istasyonlar bu parametreyi ölçmüyorsa */}
              {allV.length === 0 && (
                <text x={(padL + W - padR) / 2} y={chartH / 2 + 3} textAnchor="middle"
                      fontFamily="Inter" fontSize="10" fill={hf.text3}>seçili istasyonlarda bu parametre ölçülmüyor</text>
              )}
              {/* X axis (only on last) — seçili pencere */}
              {pi === params.length - 1 && (
                ['eski', '', '', '', 'son'].map((t, i) => (
                  <text key={i} x={padL + (i / 4) * innerW} y={chartH - 4} textAnchor="middle"
                        fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.text3}>{t}</text>
                ))
              )}
            </svg>
          </div>
        );
      })}
    </HFCard>
  );
}

// ── Cross-correlation lag analysis ─────────────────────────────
function HFLagAnalysis({ selectedIdxs, colors, datasets }) {
  if (selectedIdxs.length < 2) return null;
  // CCF between first two stations (their cond series) — GERÇEK İletkenlik serisi
  const a = datasets[selectedIdxs[0]].cond;
  const b = datasets[selectedIdxs[1]].cond;
  if (!a || !b || a.length < 10 || b.length < 10) {
    return (
      <HFCard>
        <HFPanelHeader title="Lag korelasyonu (CCF)" sub={`${STATIONS[selectedIdxs[0]].code} → ${STATIONS[selectedIdxs[1]].code} · İletkenlik`} />
        <div style={{ padding: '24px 12px', fontSize: 11.5, color: hf.text3, lineHeight: 1.5 }}>
          Bu iki istasyon için yeterli örtüşen İletkenlik ölçümü yok (her ikisinde de ≥10 gün gerekli).
          İletkenlik birçok istasyonda seyrek/eksik ölçülür — debi/seviye tabanlı kaskad lag için
          Faz 5 (travel time) analizine bakın.
        </div>
      </HFCard>
    );
  }
  const maxLag = 14;
  function correlation(x, y) {
    const n = Math.min(x.length, y.length);
    const mx = x.reduce((s, v) => s + v, 0) / n;
    const my = y.reduce((s, v) => s + v, 0) / n;
    let num = 0, dx = 0, dy = 0;
    for (let i = 0; i < n; i++) {
      num += (x[i] - mx) * (y[i] - my);
      dx += (x[i] - mx) ** 2;
      dy += (y[i] - my) ** 2;
    }
    return num / Math.sqrt(dx * dy);
  }
  const lags = [];
  for (let lag = -maxLag; lag <= maxLag; lag++) {
    let r;
    if (lag >= 0) {
      r = correlation(a.slice(0, a.length - lag), b.slice(lag));
    } else {
      r = correlation(a.slice(-lag), b.slice(0, b.length + lag));
    }
    lags.push({ lag, r });
  }
  const optimal = lags.reduce((m, c) => Math.abs(c.r) > Math.abs(m.r) ? c : m);
  const W = 540, H = 200, padL = 30, padR = 12, padT = 20, padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const xToPx = (l) => padL + ((l + maxLag) / (maxLag * 2)) * innerW;
  const yToPx = (r) => padT + (1 - (r + 1) / 2) * innerH;
  return (
    <HFCard>
      <HFPanelHeader title="Lag korelasyonu (CCF)" sub={`${STATIONS[selectedIdxs[0]].code} → ${STATIONS[selectedIdxs[1]].code} · İletkenlik`} />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        {/* Y axis grid */}
        {[-1, -0.5, 0, 0.5, 1].map(r => (
          <g key={r}>
            <line x1={padL} y1={yToPx(r)} x2={W - padR} y2={yToPx(r)} stroke={r === 0 ? hf.borderS : hf.rule} strokeWidth={r === 0 ? 0.8 : 0.4} />
            <text x={padL - 4} y={yToPx(r) + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{r.toFixed(1)}</text>
          </g>
        ))}
        {/* Significance threshold (±0.25 ish) */}
        <line x1={padL} y1={yToPx(0.25)} x2={W - padR} y2={yToPx(0.25)} stroke={hf.warning} strokeWidth="0.5" strokeDasharray="2 2" opacity="0.5" />
        <line x1={padL} y1={yToPx(-0.25)} x2={W - padR} y2={yToPx(-0.25)} stroke={hf.warning} strokeWidth="0.5" strokeDasharray="2 2" opacity="0.5" />
        {/* Bars */}
        {lags.map(l => {
          const color = Math.abs(l.r) > 0.25 ? (l.r > 0 ? hf.blue500 : hf.alert) : hf.text4;
          const h = Math.abs(l.r) * (innerH / 2);
          return (
            <rect key={l.lag} x={xToPx(l.lag) - 5} y={l.r > 0 ? yToPx(l.r) : yToPx(0)}
                  width="10" height={h} fill={color} opacity={l.lag === optimal.lag ? 1 : 0.6} />
          );
        })}
        {/* Optimal lag highlight */}
        <g>
          <circle cx={xToPx(optimal.lag)} cy={yToPx(optimal.r)} r="5" fill="none" stroke={hf.ink} strokeWidth="1.5" />
          <text x={xToPx(optimal.lag)} y={yToPx(optimal.r) - 9} textAnchor="middle" fontFamily="Inter" fontSize="10" fontWeight="700" fill={hf.ink}>
            r={optimal.r.toFixed(2)}
          </text>
        </g>
        {/* X axis */}
        {[-12, -6, 0, 6, 12].map(l => (
          <text key={l} x={xToPx(l)} y={H - 12} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{l}g</text>
        ))}
        <text x={W / 2} y={H - 2} textAnchor="middle" fontFamily="Inter" fontSize="10" fill={hf.text2}>lag (gün)</text>
      </svg>
      <div style={{
        marginTop: 4, padding: '8px 10px', background: hf.panel, borderRadius: 3,
        fontSize: 11, color: hf.text2, lineHeight: 1.5,
      }}>
        <b style={{ color: hf.ink }}>Optimal lag: {optimal.lag > 0 ? `+${optimal.lag}` : optimal.lag} gün</b> ·
        korelasyon r={optimal.r.toFixed(2)} ·
        {optimal.lag > 0 ? ` ${STATIONS[selectedIdxs[0]].code} sinyali, ${STATIONS[selectedIdxs[1]].code}'yi ~${optimal.lag} gün önceden öngörüyor.`
                         : optimal.lag < 0 ? ` ${STATIONS[selectedIdxs[1]].code} sinyali daha erken — beklenmeyen yön.`
                         : ' İki istasyon eşzamanlı tepki veriyor.'}
      </div>
    </HFCard>
  );
}

// ── Side-by-side stats ─────────────────────────────────────────
function HFCompareStats({ selectedIdxs, colors, datasets }) {
  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}` }}>
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>Yan yana özetler</span>
        <span style={{ marginLeft: 6, fontSize: 11, color: hf.text3 }}>· son 60g</span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${hf.border}`, background: hf.panel }}>
            <th style={{ padding: '7px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Metrik</th>
            {selectedIdxs.map((idx, i) => (
              <th key={idx} style={{ padding: '7px 12px', textAlign: 'left' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: colors[i] }} />
                  <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 700, color: hf.ink }}>{STATIONS[idx].code}</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            { label: 'WQI (son)',         get: (idx) => _last(datasets[idx].wqi, 0), unit: '' },
            { label: 'WQI (min)',         get: (idx) => _min(datasets[idx].wqi, 0), unit: '' },
            { label: 'WQI (ortalama)',    get: (idx) => _mean(datasets[idx].wqi, 1), unit: '' },
            { label: 'Cond (max)',        get: (idx) => _max(datasets[idx].cond, 0), unit: 'µS' },
            { label: 'pH (min)',          get: (idx) => _min(datasets[idx].ph, 2), unit: '' },
            { label: 'Turb (max)',        get: (idx) => _max(datasets[idx].turb, 0), unit: 'FNU' },
            { label: 'Güncel seviye',     get: (idx) => (SEV[STATIONS[idx].alarm] || SEV.none).label, unit: '' },
            { label: 'Birincil sebep',    get: (idx) => STATIONS[idx].cause ? (window.WQ ? window.WQ.causeLabel(STATIONS[idx].cause) : STATIONS[idx].cause) : '—', unit: '' },
          ].map((row, i) => (
            <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
              <td style={{ padding: '7px 12px', fontSize: 11, color: hf.text2 }}>{row.label}</td>
              {selectedIdxs.map((idx) => (
                <td key={idx} style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>
                  {row.get(idx)} <span style={{ color: hf.text3, fontWeight: 400, fontSize: 10 }}>{row.unit}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </HFCard>
  );
}

// ── WQI distribution comparison (mini violin-ish) ─────────────
function HFWQIDistribution({ selectedIdxs, colors, datasets }) {
  const bands = [
    { from: 80, to: 100, label: 'Çok İyi', color: '#A8D7C5' },
    { from: 60, to: 80,  label: 'İyi',     color: '#CFE5B4' },
    { from: 40, to: 60,  label: 'Orta',    color: '#FDE08C' },
    { from: 20, to: 40,  label: 'Kötü',    color: '#F3A268' },
  ];
  return (
    <HFCard>
      <HFPanelHeader title="WQI dağılımı" sub="son 60g · kategori bandları" />
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-end' }}>
        {selectedIdxs.map((idx, i) => {
          const data = datasets[idx].wqi;
          const counts = bands.map(b => data.filter(v => v >= b.from && v < b.to).length);
          const max = Math.max(...counts, 1);
          return (
            <div key={idx} style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8, fontSize: 11 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: colors[i] }} />
                <span style={{ fontFamily: '"JetBrains Mono", monospace', fontWeight: 700 }}>{STATIONS[idx].code}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: 2 }}>
                {bands.map((b, bi) => (
                  <div key={b.label} style={{ display: 'grid', gridTemplateColumns: '50px 1fr 24px', gap: 5, alignItems: 'center' }}>
                    <span style={{ fontSize: 9.5, color: hf.text3 }}>{b.label}</span>
                    <div style={{ height: 10, background: hf.panel, borderRadius: 2, position: 'relative' }}>
                      <div style={{ width: `${(counts[bi] / max) * 100}%`, height: '100%', background: b.color, borderRadius: 2 }} />
                    </div>
                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.ink, fontWeight: 600, textAlign: 'right' }}>{counts[bi]}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </HFCard>
  );
}

// ── Page composer ──────────────────────────────────────────────
function HiFiPageCompare() {
  const W = 1440, H = 940, P = 16;
  const colors = [hf.blue500, hf.alert, hf.lstm];
  // Varsayılan: ilk iki WQ-sensör istasyonu (gerçek WQ verisi olanlar)
  const wqIdx = (window.STATIONS || []).filter((s) => s.type === 'WQ').map((s) => s.idx);
  const [selectedIdxs, setSelected] = React.useState(
    wqIdx.length >= 2 ? [wqIdx[0], wqIdx[1]] : [0, 1]);
  const [datasets, setDatasets] = React.useState({});
  const [asOf] = useAsOf();
  const [rangeDays, setRangeDays] = React.useState(90);

  React.useEffect(() => {
    const w = window.WQ;
    if (!w || !w.stationSeries) return;
    const sts = window.STATIONS || [];
    Promise.all(sts.map((s) =>
      w.stationSeries(s.code, rangeDays, asOf)
        .then((r) => [s.idx, buildCompareDataset(r.series)])
        .catch(() => [s.idx, _emptyDS])
    )).then((pairs) => {
      const o = {};
      pairs.forEach(([i, d]) => { o[i] = d; });
      setDatasets(o);
    });
  }, [rangeDays, asOf]);

  // datasets henüz boşken bileşenler boş-dizi alsın (guard'lı)
  const safeDatasets = new Proxy(datasets, { get: (t, k) => t[k] || _emptyDS });

  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink, overflow: 'auto' }}>
      <HFTopBar breadcrumb={
        <>
          <span style={{ color: hf.text3 }}>Operatör araçları</span>
          <span style={{ color: hf.text3 }}>/</span>
          <span style={{ color: hf.ink, fontWeight: 600 }}>İstasyon Karşılaştırma</span>
        </>
      } />
      <HFCompareHeader selectedIdxs={selectedIdxs} setSelected={setSelected} colors={colors}
        rangeDays={rangeDays} setRangeDays={setRangeDays} />
      <div style={{ padding: P, display: 'flex', flexDirection: 'column', gap: P }}>
        <HFCompareTimeSeries selectedIdxs={selectedIdxs} colors={colors} datasets={safeDatasets} />
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: P }}>
          <HFLagAnalysis selectedIdxs={selectedIdxs} colors={colors} datasets={safeDatasets} />
          <HFWQIDistribution selectedIdxs={selectedIdxs} colors={colors} datasets={safeDatasets} />
        </div>
        <HFCompareStats selectedIdxs={selectedIdxs} colors={colors} datasets={safeDatasets} />
      </div>
    </div>
  );
}

window.HiFiPageCompare = HiFiPageCompare;
