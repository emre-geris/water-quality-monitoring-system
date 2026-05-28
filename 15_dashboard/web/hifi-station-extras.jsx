// hifi-station-extras.jsx — Lab + Hava + SHAP komponentleri (istasyon detayı için)

// ── Weather context strip — Zaman Serisi tab'ın altına (GERÇEK: /api/station-series) ──
function HFWeatherStrip({ series, w = 1406 }) {
  const rows = series || [];
  const days = rows.length;
  const precip = rows.map((r) => r.precip_mm != null ? r.precip_mm : 0);
  const tempAnom = rows.map((r) => r.temp_7d_anomaly != null ? r.temp_7d_anomaly : 0);
  const snowMelt = rows.map((r) => r.snow_melt ? 1 : 0);
  const precip30 = precip.slice(-30).reduce((a, b) => a + b, 0);
  const lastAnom = [...tempAnom].reverse().find((v) => v !== 0);
  const tempZ = lastAnom != null ? lastAnom : 0;
  const pMax = Math.max(1, ...precip);
  const aMax = Math.max(1, ...tempAnom.map((v) => Math.abs(v)));

  const padL = 38, padR = 12;
  const innerW = w - padL - padR;
  const xToPx = (i) => padL + (days > 1 ? (i / (days - 1)) : 0) * innerW;
  const H = 80;

  if (!days) {
    return (
      <div style={{ padding: '8px 16px', background: hf.card, borderTop: `1px solid ${hf.rule}`, fontSize: 10.5, color: hf.text3 }}>
        Hava bağlamı — veri yok
      </div>
    );
  }

  return (
    <div style={{ padding: '6px 10px', background: hf.card, borderTop: `1px solid ${hf.rule}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, padding: '2px 0 4px 38px' }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: hf.ink }}>Hava bağlamı</span>
        <span style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          NASA POWER · precip + temp_7d_anomaly + snow_melt
        </span>
        <span style={{ marginLeft: 'auto', fontSize: 9.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
          precip 30g: <b style={{ color: hf.ink }}>{precip30.toFixed(1)} mm</b> ·
          temp_z: <b style={{ color: tempZ >= 0 ? hf.warning : hf.blue500, marginLeft: 4 }}>{tempZ >= 0 ? '+' : ''}{tempZ.toFixed(1)}°</b> ·
          snow_melt: <b style={{ color: hf.blue500, marginLeft: 4 }}>{snowMelt.filter((v) => v).length}g</b>
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${H}`} width={w} height={H} style={{ display: 'block' }}>
        <text x={padL - 4} y={18} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.blue500}>mm</text>
        <text x={padL - 4} y={48} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.warning}>°C</text>
        <text x={padL - 4} y={72} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.blue500}>melt</text>

        {/* Precip bars (top, dinamik ölçek) */}
        {precip.map((v, i) => {
          const h = (v / pMax) * 18;
          return (
            <rect key={i} x={xToPx(i) - 1.5} y={28 - h} width="3" height={h}
                  fill={v > pMax * 0.6 ? hf.alert : v > pMax * 0.3 ? hf.warning : hf.blue500} opacity="0.85" />
          );
        })}

        {/* Temp anomaly çizgisi (orta, 0 = y44) */}
        {(() => {
          const path = tempAnom.map((v, i) => `${i === 0 ? 'M' : 'L'}${xToPx(i)},${44 - (v / aMax) * 12}`).join(' ');
          return <path d={path} fill="none" stroke={hf.warning} strokeWidth="1.4" />;
        })()}
        <line x1={padL} y1={44} x2={w - padR} y2={44} stroke={hf.rule} strokeWidth="0.4" strokeDasharray="2 2" />

        {/* Snow melt bayrağı (alt) */}
        {snowMelt.map((v, i) => v ? (
          <rect key={i} x={xToPx(i) - 1.5} y={62} width="3" height="12" fill={hf.blue300} opacity="0.85" />
        ) : null)}
      </svg>
    </div>
  );
}

// ── WQP Lab samples panel ─────────────────────────────────────────
function HFLabSamples() {
  // Recent WQP lab samples for Durango (synthesized) — pH calibration + metals
  const samples = [
    { date: '2026-04-12', metal: 'pH (lab)',     observed: 7.42, unit: '',        threshold: 6.5, status: 'OK',  agency: 'CDPHE' },
    { date: '2026-04-12', metal: 'Zinc',         observed: 85,   unit: 'µg/L',    threshold: 120, status: 'OK',  agency: 'USGS' },
    { date: '2026-04-12', metal: 'Copper',       observed: 4.2,  unit: 'µg/L',    threshold: 9,   status: 'OK',  agency: 'USGS' },
    { date: '2026-03-15', metal: 'Lead',         observed: 1.8,  unit: 'µg/L',    threshold: 2.5, status: 'OK',  agency: 'CDPHE' },
    { date: '2026-03-15', metal: 'Arsenic',      observed: 12,   unit: 'µg/L',    threshold: 150, status: 'OK',  agency: 'CDPHE' },
    { date: '2026-02-08', metal: 'Manganese',    observed: 220,  unit: 'µg/L',    threshold: 1500, status: 'OK', agency: 'USGS' },
    { date: '2026-02-08', metal: 'Cadmium',      observed: 0.18, unit: 'µg/L',    threshold: 0.25, status: 'watch', agency: 'USGS' },
    { date: '2026-01-22', metal: 'Nitrate-N',    observed: 0.84, unit: 'mg/L',    threshold: 10,  status: 'OK',  agency: 'USGS' },
  ];

  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>WQP Lab Numuneleri</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· son 4 numune · EPA CCC eşiği · lab_confirmed kuralı girdi</span>
        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
          <b style={{ color: hf.hHealthy }}>7</b> OK · <b style={{ color: hf.warning, marginLeft: 4 }}>1</b> watch · <b style={{ color: hf.alert, marginLeft: 4 }}>0</b> exceedance
        </span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr style={{ background: hf.panel, borderBottom: `1px solid ${hf.border}` }}>
            {['Tarih', 'Parametre', 'Gözlem', 'CCC', 'Aşım', 'Durum', 'Kaynak'].map(h => (
              <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {samples.map((s, i) => {
            const ratio = s.observed / s.threshold;
            const lvl = s.status === 'OK' ? 'none' : s.status === 'watch' ? 'watch' : 'alert';
            return (
              <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
                <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{s.date}</td>
                <td style={{ padding: '7px 12px', color: hf.ink, fontWeight: 600 }}>{s.metal}</td>
                <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{s.observed} <span style={{ color: hf.text3, fontWeight: 400 }}>{s.unit}</span></td>
                <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{s.threshold} {s.unit}</td>
                <td style={{ padding: '7px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 80, height: 6, background: hf.panel, borderRadius: 1, position: 'relative' }}>
                      <div style={{ width: `${Math.min(100, ratio * 100)}%`, height: '100%', background: lvl === 'none' ? hf.hHealthy : SEV[lvl].color, borderRadius: 1 }} />
                      <span style={{ position: 'absolute', left: '100%', top: -1, bottom: -1, width: 1, background: hf.alert, opacity: 0.5 }} />
                    </div>
                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.text2, minWidth: 38, textAlign: 'right' }}>
                      {(ratio * 100).toFixed(0)}%
                    </span>
                  </div>
                </td>
                <td style={{ padding: '7px 12px' }}>
                  {s.status === 'OK' ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, color: hf.hHealthy, fontWeight: 600 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: hf.hHealthy }} />OK
                    </span>
                  ) : (
                    <HFSeverityChip level={lvl} compact />
                  )}
                </td>
                <td style={{ padding: '7px 12px', fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{s.agency}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{
        padding: '8px 12px', background: hf.panel, fontSize: 10.5, color: hf.text2, lineHeight: 1.5, borderTop: `1px solid ${hf.rule}`,
      }}>
        <b style={{ color: hf.ink }}>Not:</b> lab_confirmed kuralı 7g pencere içinde CCC aşımı + non-censored sample arar.
        IV sensörler bu metalleri ölçemez (Cond yükselişinden dolaylı çıkarım) — WQP doğrulama atribüsyonu kesinleştirir.
      </div>
    </HFCard>
  );
}

// ── SHAP feature importance — Lokal Tahmin tab'ında ───────────────
function HFShapImportance() {
  // WQI h=3 model için top-10 SHAP feature (XGBoost — sentezlenmiş, makul)
  const features = [
    { name: 'Cond_lag1d',          shap: +0.84, ctx: 'önceki gün iletkenlik · point_source ipucu' },
    { name: 'precip_7d_sum',       shap: -0.62, ctx: 'son 7g yağış · seyreltme etkisi' },
    { name: 'Cond_roll7d_mean',    shap: +0.48, ctx: '7g rolling iletkenlik ortalaması' },
    { name: 'WQI_lag1d',           shap: +0.45, ctx: 'autocorrelation · persistence' },
    { name: 'flow_zscore',         shap: -0.38, ctx: 'rejim-içi debi z-skoru · high → dilution' },
    { name: 'pH_lag1d',            shap: -0.31, ctx: 'önceki pH · asitlenme erken sinyal' },
    { name: 'snow_melt_30d',       shap: -0.24, ctx: '30g içindeki kar erimesi gün sayısı' },
    { name: 'Turb_lag1d',          shap: +0.21, ctx: 'önceki bulanıklık · storm proxy' },
    { name: 'season_winter',       shap: -0.18, ctx: 'kategorik · baseline akış düşük' },
    { name: 'temp_anomaly_7d',     shap: +0.14, ctx: 'sıcaklık anomalisi · alg. bloom riski' },
  ];

  const maxAbs = Math.max(...features.map(f => Math.abs(f.shap)));

  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>SHAP feature importance</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· XGBoost · WQI h=3 · top-10 · 2000-sample subset</span>
        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: hf.text2 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span style={{ width: 12, height: 8, background: hf.alert, opacity: 0.85 }} /> WQI düşürür
            <span style={{ width: 12, height: 8, background: hf.blue500, opacity: 0.85, marginLeft: 8 }} /> WQI yükseltir
          </span>
        </span>
      </div>
      <div style={{ padding: '12px 14px' }}>
        {features.map((f, i) => {
          const positive = f.shap > 0;
          const w = Math.abs(f.shap) / maxAbs * 50;
          return (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '180px 1fr 60px 1fr', gap: 6, padding: '3px 0', fontSize: 11, alignItems: 'center' }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontSize: 10.5, fontWeight: 500 }}>{f.name}</div>
              {/* Right-side bar (positive = WQI degrades = bad) */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', height: 12, position: 'relative' }}>
                {positive ? null : <div style={{ width: `${w}%`, height: 12, background: hf.blue500, opacity: 0.85, borderRadius: '2px 0 0 2px' }} />}
              </div>
              <div style={{
                textAlign: 'center', fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, fontWeight: 700,
                color: positive ? hf.alert : hf.blue500,
              }}>
                {positive ? '+' : ''}{f.shap.toFixed(2)}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-start', height: 12 }}>
                {positive ? <div style={{ width: `${w}%`, height: 12, background: hf.alert, opacity: 0.85, borderRadius: '0 2px 2px 0' }} /> : null}
              </div>
            </div>
          );
        })}
        <div style={{
          marginTop: 10, padding: '7px 9px', background: hf.panel, borderRadius: 3,
          fontSize: 10.5, color: hf.text2, lineHeight: 1.5,
        }}>
          <b style={{ color: hf.ink }}>Yorum:</b> Cond_lag1d en yüksek pozitif katkı —
          dünkü yüksek iletkenlik bugünkü WQI'yı en çok düşüren faktör. precip_7d_sum negatif —
          yağış seyreltir, WQI iyileşir. Model davranışı operasyonel önerilerle uyumlu.
        </div>
      </div>
    </HFCard>
  );
}

window.HFWeatherStrip = HFWeatherStrip;
window.HFLabSamples = HFLabSamples;
window.HFShapImportance = HFShapImportance;
