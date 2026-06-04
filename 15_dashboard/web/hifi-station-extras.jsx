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

// ── WQP Lab samples panel ── (GERÇEK: /api/lab-samples · Faz 08) ──
function HFLabSamples({ site_no }) {
  const [data, setData] = React.useState(null); // null=yükleniyor
  React.useEffect(() => {
    let cancelled = false; setData(null);
    if (!(window.WQ && window.WQ.labSamples && site_no)) { setData({ samples: [] }); return; }
    window.WQ.labSamples(site_no, 12).then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setData({ samples: [] }); });
    return () => { cancelled = true; };
  }, [site_no]);

  if (data == null) {
    return <HFCard><div style={{ padding: 8, fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>Lab numuneleri yükleniyor…</div></HFCard>;
  }
  const samples = data.samples || [];

  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>WQP Lab Numuneleri</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· son {samples.length} numune · EPA CCC (µg/L) · lab_confirmed girdi</span>
        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
          <b style={{ color: hf.alert }}>{data.n_exceed || 0}</b> aşım · <b style={{ color: hf.warning, marginLeft: 4 }}>{data.n_watch || 0}</b> watch
        </span>
      </div>
      {samples.length === 0 ? (
        <div style={{ padding: 16, fontSize: 11.5, color: hf.text3 }}>Bu istasyonda WQP lab numunesi yok (kayıt bulunamadı).</div>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
          <thead>
            <tr style={{ background: hf.panel, borderBottom: `1px solid ${hf.border}` }}>
              {['Tarih', 'Parametre', 'Gözlem', 'CCC (µg/L)', 'Aşım', 'Durum'].map((h) => (
                <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {samples.map((s, i) => {
              const lvl = s.status === 'exceedance' ? 'alert' : s.status === 'watch' ? 'watch' : 'none';
              const pct = s.ratio != null ? Math.min(100, s.ratio * 100) : null;
              return (
                <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
                  <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{s.date}</td>
                  <td style={{ padding: '7px 12px', color: hf.ink, fontWeight: 600 }}>
                    {s.characteristic}{s.is_censored ? <span style={{ marginLeft: 5, fontSize: 9, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>≤DL</span> : null}
                  </td>
                  <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>
                    {s.value != null ? s.value : '—'} <span style={{ color: hf.text3, fontWeight: 400 }}>{s.unit}</span>
                  </td>
                  <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{s.ccc_ugl != null ? s.ccc_ugl : '—'}</td>
                  <td style={{ padding: '7px 12px' }}>
                    {pct != null ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 80, height: 6, background: hf.panel, borderRadius: 1, position: 'relative' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: lvl === 'none' ? hf.hHealthy : SEV[lvl].color, borderRadius: 1 }} />
                        </div>
                        <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.text2, minWidth: 38, textAlign: 'right' }}>
                          {Math.round(s.ratio * 100)}%
                        </span>
                      </div>
                    ) : <span style={{ fontSize: 10.5, color: hf.text3 }}>—</span>}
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
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <div style={{
        padding: '8px 12px', background: hf.panel, fontSize: 10.5, color: hf.text2, lineHeight: 1.5, borderTop: `1px solid ${hf.rule}`,
      }}>
        <b style={{ color: hf.ink }}>Not:</b> lab_confirmed kuralı 7g pencere içinde CCC aşımı + non-censored numune arar. ≤DL = sansürlü (tespit limiti altı).
        IV sensörler metalleri ölçemez (Cond yükselişinden dolaylı çıkarım) — WQP lab atribüsyonu kesinleştirir.
      </div>
    </HFCard>
  );
}

// ── XGBoost özellik önemi (gain) — Lokal Tahmin tab'ında (GERÇEK: /api/feature-importance) ──
function HFShapImportance() {
  const [feats, setFeats] = React.useState(null); // null=yükleniyor
  React.useEffect(() => {
    let cancelled = false;
    if (!(window.WQ && window.WQ.featureImportance)) { setFeats([]); return; }
    window.WQ.featureImportance('WQI_mean', 3, 10).then((rows) => { if (!cancelled) setFeats(rows || []); })
      .catch(() => { if (!cancelled) setFeats([]); });
    return () => { cancelled = true; };
  }, []);

  if (feats == null) {
    return <HFCard><div style={{ padding: 8, fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>Özellik önemi yükleniyor…</div></HFCard>;
  }
  if (!feats.length) {
    return <HFCard><div style={{ fontSize: 11.5, color: hf.text3 }}>Özellik önemi verisi yok.</div></HFCard>;
  }
  const maxGain = Math.max.apply(null, feats.map((f) => f.importance_gain || 0)) || 1;

  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600 }}>XGBoost özellik önemi</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· WQI h=3 · gain-tabanlı · top-{feats.length}</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, color: hf.text3, fontStyle: 'italic' }}>signed SHAP değil — gain (katkı büyüklüğü)</span>
      </div>
      <div style={{ padding: '12px 14px' }}>
        {feats.map((f, i) => {
          const w = (f.importance_gain / maxGain) * 100;
          return (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '200px 1fr 78px', gap: 8, padding: '3px 0', fontSize: 11, alignItems: 'center' }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontSize: 10.5, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={f.feature}>{f.feature}</div>
              <div style={{ height: 12, background: hf.panel, borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${w}%`, height: 12, background: hf.blue500, opacity: 0.85, borderRadius: 2 }} />
              </div>
              <div style={{ textAlign: 'right', fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, fontWeight: 700, color: hf.text2 }}>
                {Math.round(f.importance_gain).toLocaleString('tr-TR')}
              </div>
            </div>
          );
        })}
        <div style={{
          marginTop: 10, padding: '7px 9px', background: hf.panel, borderRadius: 3,
          fontSize: 10.5, color: hf.text2, lineHeight: 1.5,
        }}>
          <b style={{ color: hf.ink }}>Yorum:</b> En yüksek katkı genellikle WQI'nın kendi gecikmeli/rolling değerleri
          (persistence) + mevsim/rejim + yağıştır. Gain, bir özelliğin ağaç bölünmelerine toplam katkısıdır —
          yön (artırır/azaltır) bilgisi taşımaz.
        </div>
      </div>
    </HFCard>
  );
}

window.HFWeatherStrip = HFWeatherStrip;
window.HFLabSamples = HFLabSamples;
window.HFShapImportance = HFShapImportance;
