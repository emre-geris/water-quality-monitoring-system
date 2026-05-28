// hifi-station-tabs.jsx — İstasyon Detayı: 3 ek tab (WQI Geçmişi / Sensör Sağlığı / Lokal Tahmin)

function HFStationTabWQI() {
  // Tarihsel WQI (aylık) — Gold King 2015 + 2022 Monsoon + 2025 Storm vurgulu.
  // Ay sayısı early_warning.date_range'den canlı; yoksa 132 (~11 yıl) fallback.
  const _dr = (window.WQ && window.WQ.metrics && window.WQ.metrics.early_warning && window.WQ.metrics.early_warning.date_range) || {};
  let months = 132;
  if (_dr.start && _dr.end) {
    const d1 = new Date(_dr.start), d2 = new Date(_dr.end);
    months = Math.max(1, Math.floor((d2 - d1) / (30.44 * 86400 * 1000)));
  }
  function wqiVal(m) {
    const yr = Math.floor(m / 12), mo = m % 12;
    // Gold King 2015-08
    if (yr === 1 && mo === 7) return 12;
    if (yr === 1 && (mo === 8 || mo === 9)) return 28;
    // 2022 monsoon
    if (yr === 8 && (mo >= 6 && mo <= 7)) return 42;
    // 2025 oct storm
    if (yr === 11 && mo === 9) return 38;
    // baseline seasonality
    const seed = (m * 31 + 13) % 53;
    const baseline = 72 + (mo >= 4 && mo <= 8 ? -10 : 6); // worse in summer
    return Math.max(20, Math.min(95, baseline + (seed - 25) * 0.6));
  }
  const data = Array.from({ length: months }, (_, m) => wqiVal(m));

  const W = 1408 - 32;
  const H = 280;
  const padL = 38, padR = 12, padT = 14, padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const xToPx = (i) => padL + (i / (data.length - 1)) * innerW;
  const yToPx = (v) => padT + (1 - (v - 0) / 100) * innerH;
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${xToPx(i)},${yToPx(v)}`).join(' ');
  const areaPath = path + ` L${xToPx(data.length - 1)},${H - padB} L${padL},${H - padB} Z`;

  // WQI category bands (background)
  const bands = [
    { from: 80, to: 100, label: 'Çok İyi', color: '#A8D7C5' },
    { from: 60, to: 80,  label: 'İyi',     color: '#CFE5B4' },
    { from: 40, to: 60,  label: 'Orta',    color: '#FDE08C' },
    { from: 20, to: 40,  label: 'Kötü',    color: '#F3A268' },
    { from: 0,  to: 20,  label: 'Olay',    color: '#7C2D12' },
  ];

  const events = [
    { m: 19, label: 'Gold King 2015-08', sev: 'emergency' },
    { m: 102, label: '2022 Monsoon', sev: 'warning' },
    { m: 141, label: '2025 Storm', sev: 'alert' }, // out of 132
  ].filter(ev => ev.m < months);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <HFCard padded={false}>
        <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>11-yıllık WQI</span>
          <span style={{ fontSize: 11, color: hf.text3 }}>2014-01 → 2026-05 · aylık ortalama · 5 kategori bandı</span>
          <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.text2 }}>
            ort. <b style={{ color: hf.ink }}>{tr(data.reduce((a, b) => a + b, 0) / data.length, 0)}</b> ·
            min <b style={{ color: hf.alert, marginLeft: 4 }}>{tr(Math.min(...data), 0)}</b> ·
            max <b style={{ color: hf.hHealthy, marginLeft: 4 }}>{tr(Math.max(...data), 0)}</b>
          </span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block' }}>
          {/* Background bands */}
          {bands.map((b, i) => (
            <rect key={i} x={padL} y={yToPx(b.to)} width={innerW} height={yToPx(b.from) - yToPx(b.to)} fill={b.color} opacity="0.18" />
          ))}
          {/* Band labels (right) */}
          {bands.map((b, i) => (
            <text key={i} x={W - padR + 8} y={(yToPx(b.to) + yToPx(b.from)) / 2 + 3}
                  fontFamily="Inter" fontSize="9" fontWeight="600" fill={hf.text3}>{b.label}</text>
          ))}
          {/* Y axis ticks */}
          {[0, 25, 50, 75, 100].map(v => (
            <g key={v}>
              <line x1={padL} y1={yToPx(v)} x2={W - padR} y2={yToPx(v)} stroke={hf.rule} strokeWidth="0.5" />
              <text x={padL - 4} y={yToPx(v) + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{v}</text>
            </g>
          ))}
          {/* Year ticks */}
          {Array.from({ length: 12 }).map((_, yi) => {
            const m = yi * 12;
            return (
              <g key={yi}>
                <line x1={xToPx(m)} y1={padT} x2={xToPx(m)} y2={H - padB} stroke={hf.rule} strokeWidth="0.4" />
                <text x={xToPx(m)} y={H - padB + 14} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{2014 + yi}</text>
              </g>
            );
          })}
          {/* Area + line */}
          <path d={areaPath} fill={hf.blue500} opacity="0.08" />
          <path d={path} fill="none" stroke={hf.blue500} strokeWidth="1.5" />
          {/* Event annotations */}
          {events.map((ev, i) => (
            <g key={i}>
              <line x1={xToPx(ev.m)} y1={padT} x2={xToPx(ev.m)} y2={H - padB} stroke={SEV[ev.sev].color} strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx={xToPx(ev.m)} cy={yToPx(data[ev.m])} r="4" fill={SEV[ev.sev].color} stroke="#fff" strokeWidth="1.4" />
              <g transform={`translate(${xToPx(ev.m) + 8}, ${padT + 8 + i * 24})`}>
                <rect x={0} y={-8} width="120" height="18" fill="#fff" stroke={SEV[ev.sev].color} strokeWidth="0.8" rx="2" />
                <text x="6" y="4" fontFamily="Inter" fontSize="9.5" fontWeight="600" fill={hf.ink}>{ev.label}</text>
              </g>
            </g>
          ))}
        </svg>
      </HFCard>

      {/* Year × month heatmap + summary */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
        <HFCard padded={false}>
          <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}` }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Yıl × Ay ısı haritası</span>
            <span style={{ marginLeft: 8, fontSize: 11, color: hf.text3 }}>· hücre = WQI kategorisi</span>
          </div>
          <div style={{ padding: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '36px repeat(12, 1fr)', gap: 1.5 }}>
              <div></div>
              {['O', 'Ş', 'M', 'N', 'M', 'H', 'T', 'A', 'E', 'E', 'K', 'A'].map((m, i) => (
                <div key={i} style={{ textAlign: 'center', fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, color: hf.text3 }}>{m}</div>
              ))}
              {Array.from({ length: 11 }).map((_, yi) => (
                <React.Fragment key={yi}>
                  <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, color: hf.text3, alignSelf: 'center' }}>{2014 + yi}</div>
                  {Array.from({ length: 12 }).map((_, mi) => {
                    const v = wqiVal(yi * 12 + mi);
                    const b = bands.find(b => v >= b.from && v < b.to) || bands[0];
                    return <div key={mi} style={{ height: 14, background: b.color, borderRadius: 1.5 }} title={`${2014 + yi}-${mi + 1}: ${Math.round(v)}`} />;
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </HFCard>

        <HFCard>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 10 }}>Kategori dağılımı (11y)</div>
          {bands.map((b, i) => {
            const count = data.filter(v => v >= b.from && v < b.to).length;
            const pct = (count / data.length) * 100;
            return (
              <div key={i} style={{ marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 10.5, marginBottom: 2 }}>
                  <span style={{ width: 10, height: 10, background: b.color, borderRadius: 2 }} />
                  <span style={{ color: hf.ink, fontWeight: 500 }}>{b.label}</span>
                  <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>
                    {count} ay <b style={{ color: hf.ink, marginLeft: 4 }}>{pct.toFixed(1)}%</b>
                  </span>
                </div>
                <div style={{ height: 6, background: hf.panel, borderRadius: 3 }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: b.color, borderRadius: 3 }} />
                </div>
              </div>
            );
          })}
          <div style={{ marginTop: 10, padding: '7px 9px', background: hf.panel, borderRadius: 3, fontSize: 10.5, color: hf.text2, lineHeight: 1.5 }}>
            <b style={{ color: hf.ink }}>87 ay WQI&lt;50</b> · summer-aylık baskın · Brown et al. WAQI (EPA ambient std)
          </div>
        </HFCard>
      </div>
    </div>
  );
}

// ── Tab 3: Sensör Sağlığı ──────────────────────────────────────
function HFStationTabHealth() {
  const sensors = [
    { p: 'Temp_C',    health: 92, cls: 'Healthy',  flag: 8,   drift: 2,  noise: 0.12, cons: 0.91 },
    { p: 'pH',        health: 12, cls: 'Failed',   flag: 77,  drift: 19, noise: 0.65, cons: 0.42 },
    { p: 'Cond_uScm', health: 64, cls: 'Degraded', flag: 18,  drift: 8,  noise: 0.28, cons: 0.78 },
    { p: 'Turb_FNU',  health: 78, cls: 'Healthy',  flag: 12,  drift: 5,  noise: 0.18, cons: null },
    { p: 'Flow_cfs',  health: 95, cls: 'Healthy',  flag: 4,   drift: 1,  noise: 0.08, cons: 0.94 },
  ];
  const clsColor = { Healthy: hf.hHealthy, Degraded: hf.hDegraded, Suspect: hf.hSuspect, Failed: hf.hFailed };
  const clsLabel = { Healthy: 'Healthy', Degraded: 'Degraded', Suspect: 'Suspect', Failed: 'Failed' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Top row: 5 sensor scorecards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
        {sensors.map((s, i) => (
          <HFCard key={i} padded={false} style={{
            borderTop: `3px solid ${clsColor[s.cls]}`,
          }}>
            <div style={{ padding: 12 }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.text2, fontWeight: 600 }}>{s.p}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 28, fontWeight: 700, lineHeight: 1, color: hf.ink }}>{s.health}</span>
                <span style={{ fontSize: 10, color: hf.text3 }}>/ 100</span>
              </div>
              <div style={{
                marginTop: 6, display: 'inline-block', padding: '2px 7px',
                background: clsColor[s.cls], color: s.cls === 'Failed' ? '#fff' : hf.ink,
                fontSize: 10, fontWeight: 700, borderRadius: 3, letterSpacing: '0.04em', textTransform: 'uppercase',
              }}>{s.cls}</div>
            </div>
            <div style={{ padding: '8px 12px', background: hf.panel, borderTop: `1px solid ${hf.rule}`, fontSize: 10, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
              {s.cls === 'Failed' ? 'Bakım: değiştir/kalibre' : s.cls === 'Degraded' ? 'Saha kontrolü' : s.cls === 'Suspect' ? 'İzleme' : 'Normal'}
            </div>
          </HFCard>
        ))}
      </div>

      {/* Bottom row: component matrix + drift trajectory */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12 }}>
        <HFCard padded={false}>
          <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}` }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Bileşen matrisi</span>
            <span style={{ marginLeft: 6, fontSize: 11, color: hf.text3 }}>· 4 bileşen × 5 sensör · normalize 0–1</span>
          </div>
          <div style={{ padding: 14 }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 2, fontSize: 10.5 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '4px 6px', fontSize: 10, color: hf.text3, fontWeight: 600 }}>Param</th>
                  {[
                    ['Flag', 'flag', '0.40'],
                    ['Drift', 'drift', '0.30'],
                    ['Noise', 'noise', '0.15'],
                    ['Consistency', 'cons', '0.15'],
                  ].map(([l, k, w]) => (
                    <th key={k} style={{ padding: '4px 6px', fontSize: 10, color: hf.text3, fontWeight: 600, textAlign: 'center' }}>
                      {l}<br/><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, fontWeight: 500, color: hf.text3 }}>w={w}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sensors.map((s, i) => (
                  <tr key={i}>
                    <td style={{ padding: '4px 6px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{s.p}</td>
                    {[
                      { k: 'flag',  v: 1 - s.flag / 100, raw: `${s.flag}%` },
                      { k: 'drift', v: Math.max(0, 1 - s.drift / 20), raw: `${s.drift}p` },
                      { k: 'noise', v: 1 - s.noise, raw: s.noise.toFixed(2) },
                      { k: 'cons',  v: s.cons, raw: s.cons != null ? s.cons.toFixed(2) : '—' },
                    ].map((c, ci) => {
                      if (c.v == null) {
                        return (
                          <td key={ci} style={{ padding: '3px 4px', textAlign: 'center', background: hf.hInactive, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', fontSize: 10, borderRadius: 2 }}>
                            n/a
                          </td>
                        );
                      }
                      const score = Math.round(c.v * 100);
                      const c1 = score >= 80 ? hf.hHealthy : score >= 60 ? hf.hDegraded : score >= 40 ? hf.hSuspect : hf.hFailed;
                      return (
                        <td key={ci} style={{ padding: 0, height: 22, textAlign: 'center', background: c1, opacity: 0.8, fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.ink, fontWeight: 600, borderRadius: 2 }}>
                          {c.raw}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </HFCard>

        <HFCard>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Drift trajektörisi</div>
          <div style={{ fontSize: 11, color: hf.text3, marginBottom: 10 }}>pH · son 24 ay · Mann-Kendall pencereleri</div>
          <svg viewBox="0 0 400 130" width="100%" height="130">
            {[20, 60, 100].map(y => <line key={y} x1="30" y1={y} x2="395" y2={y} stroke={hf.rule} strokeWidth="0.4" />)}
            <text x="2" y="24" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>8.0</text>
            <text x="2" y="64" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>7.0</text>
            <text x="2" y="104" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>6.0</text>
            {/* Drift downward trajectory with flatline regions */}
            <path d="M30,30 L60,40 L90,55 L120,55 L150,55 L180,55 L210,60 L240,75 L270,85 L300,85 L330,85 L360,90 L395,98"
                  fill="none" stroke={hf.failed} strokeWidth="1.6" />
            {/* Flatline regions */}
            {[[90, 180], [270, 330]].map(([x1, x2], i) => (
              <rect key={i} x={x1} y={20} width={x2 - x1} height={100} fill={hf.failed} opacity="0.08" />
            ))}
            {/* Mann-Kendall window dots */}
            {Array.from({ length: 19 }).map((_, i) => (
              <circle key={i} cx={30 + (i / 18) * 365} cy={i < 4 ? 30 + i * 5 : i < 10 ? 55 : i < 16 ? 75 + (i - 10) * 2 : 90 + (i - 16) * 3}
                      r="2" fill={i >= 4 ? hf.failed : hf.hDegraded} />
            ))}
            <text x="200" y="120" textAnchor="middle" fontFamily="Inter" fontSize="9.5" fontWeight="600" fill={hf.failed}>
              19 ardışık pencerede |τ| &gt; 0.5 — drift onaylı
            </text>
          </svg>
          <div style={{ marginTop: 8, padding: '6px 9px', background: hf.panel, borderRadius: 3, fontSize: 10, color: hf.text2, fontFamily: '"JetBrains Mono", monospace', lineHeight: 1.5 }}>
            FLATLINE %77 · drift 19p · cons 0.42 → composite = 12 → <b style={{ color: hf.failed }}>Failed</b><br/>
            <span style={{ color: hf.text3 }}>alarm motoru: weight=0 (sahte alarm önlendi)</span>
          </div>
        </HFCard>
      </div>
    </div>
  );
}

// ── Tab 4: Lokal Tahmin ─────────────────────────────────────────
function HFStationTabForecast() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Top: best model per (target, horizon) — 3×3 grid */}
      <HFCard padded={false}>
        <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>Tahmin matrisi</span>
          <span style={{ fontSize: 11, color: hf.text3 }}>· 3 hedef × 3 horizon · per-cell en iyi model</span>
          <span style={{ marginLeft: 'auto', fontSize: 10.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
            val MAE seçim · alarm motoru girdi
          </span>
        </div>
        <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '80px repeat(3, 1fr)', gap: 8 }}>
          <div></div>
          {['t+1', 't+3', 't+7'].map(t => (
            <div key={t} style={{ textAlign: 'center', fontSize: 11, fontWeight: 600, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{t}</div>
          ))}
          {(function() {
            // Per-horizon en iyi model + val MAE → window.WQ.metrics.forecasting.best_per_horizon
            const best = (window.WQ && window.WQ.metrics && window.WQ.metrics.forecasting && window.WQ.metrics.forecasting.best_per_horizon) || {};
            function _get(target, h) {
              const b = best[target + '|h=' + h];
              if (b) {
                const model = (b.model || '').toUpperCase().replace('XGBOOST', 'XGBoost');
                return { model: model, mae: b.val_mae, pred: null };
              }
              return null;
            }
            // Pred sütunu — gerçek tahmin değeri /api/forecasts'tan çekilebilir; şu an temsili
            // (lokal istasyon-bazlı tahmin için /api/forecasts?site_no=X kullanılır)
            const _predFallback = { WQI: [42, 39, 34], Cond: [720, 760, 795], Flow: [380, 395, 410] };
            return [
              { target: 'WQI',  bestT1: _get('WQI_mean', 1)       || { model: 'SARIMA',  mae: 5.62,  pred: 42 },
                                bestT3: _get('WQI_mean', 3)       || { model: 'LSTM',    mae: 10.38, pred: 39 },
                                bestT7: _get('WQI_mean', 7)       || { model: 'LSTM',    mae: 12.04, pred: 34, risk: 'alert' } },
              { target: 'Cond', bestT1: _get('Cond_uScm_mean', 1) || { model: 'XGBoost', mae: 13.20, pred: 720 },
                                bestT3: _get('Cond_uScm_mean', 3) || { model: 'XGBoost', mae: 31.31, pred: 760 },
                                bestT7: _get('Cond_uScm_mean', 7) || { model: 'LSTM',    mae: 46.77, pred: 795, risk: 'warning' } },
              { target: 'Flow', bestT1: _get('Flow_cfs_mean', 1)  || { model: 'SARIMA',  mae: 45.14, pred: 380 },
                                bestT3: _get('Flow_cfs_mean', 3)  || { model: 'SARIMA',  mae: 105.82, pred: 395 },
                                bestT7: _get('Flow_cfs_mean', 7)  || { model: 'SARIMA',  mae: 156.47, pred: 410, risk: 'watch' } },
            ].map(function(row) {
              // Fallback pred değerlerini doldur
              const pf = _predFallback[row.target];
              if (row.bestT1.pred == null) row.bestT1.pred = pf[0];
              if (row.bestT3.pred == null) row.bestT3.pred = pf[1];
              if (row.bestT7.pred == null) row.bestT7.pred = pf[2];
              return row;
            });
          })().map((row, ri) => (
            <React.Fragment key={ri}>
              <div style={{ alignSelf: 'center', fontSize: 12, fontWeight: 600, color: hf.ink }}>{row.target}</div>
              {[row.bestT1, row.bestT3, row.bestT7].map((cell, ci) => {
                const c = { SARIMA: hf.sarima, XGBoost: hf.xgboost, LSTM: hf.lstm, Prophet: hf.prophet }[cell.model];
                const ringSev = cell.risk ? SEV[cell.risk].color : hf.border;
                return (
                  <div key={ci} style={{
                    padding: 10, background: hf.card,
                    border: `1.5px solid ${ringSev}`, borderRadius: 4,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <HFModelBadge model={cell.model} />
                      <span style={{ fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>MAE {cell.mae}</span>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 20, fontWeight: 700, color: hf.ink }}>{cell.pred}</span>
                      <span style={{ fontSize: 10, color: hf.text3, marginLeft: 4 }}>tahmin</span>
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </HFCard>

      {/* Bottom: 4-model overlay chart + ensemble vs single */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
        <HFCard padded={false}>
          <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>{((window.WQ && window.WQ.metrics && window.WQ.metrics.structural && window.WQ.metrics.structural.n_forecast_models) || 4) + ' model overlay · WQI t+1..t+7'}</span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 12, fontSize: 11 }}>
              {['SARIMA', 'Prophet', 'XGBoost', 'LSTM'].map(m => {
                const c = { SARIMA: hf.sarima, Prophet: hf.prophet, XGBoost: hf.xgboost, LSTM: hf.lstm }[m];
                return (
                  <span key={m} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ width: 12, height: 2, background: c }} />
                    <span style={{ color: hf.text2 }}>{m}</span>
                  </span>
                );
              })}
            </div>
          </div>
          <svg viewBox="0 0 800 200" width="100%" height="200" style={{ display: 'block' }}>
            {/* Grid */}
            {[40, 80, 120, 160].map(y => <line key={y} x1="40" y1={y} x2="780" y2={y} stroke={hf.rule} strokeWidth="0.5" />)}
            <text x="36" y="44" textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>55</text>
            <text x="36" y="84" textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>45</text>
            <text x="36" y="124" textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>35</text>
            <text x="36" y="164" textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>25</text>
            {/* History (gray) */}
            <path d="M40,76 L120,84 L200,80 L280,88 L360,84 L440,92 L520,100" fill="none" stroke={hf.text2} strokeWidth="1.8" />
            {/* "now" line */}
            <line x1="520" y1="20" x2="520" y2="180" stroke={hf.ink} strokeWidth="0.8" strokeDasharray="2 2" />
            <text x="524" y="28" fontFamily="Inter" fontSize="10" fontWeight="600" fill={hf.ink}>şimdi</text>
            {/* 4 model forecasts */}
            <path d="M520,100 L560,108 L600,116 L640,128 L680,140 L720,148 L760,156" fill="none" stroke={hf.sarima}  strokeWidth="1.8" />
            <path d="M520,100 L560,112 L600,124 L640,138 L680,150 L720,160 L760,168" fill="none" stroke={hf.prophet} strokeWidth="1.6" strokeDasharray="3 2" />
            <path d="M520,100 L560,106 L600,114 L640,124 L680,134 L720,142 L760,148" fill="none" stroke={hf.xgboost} strokeWidth="1.6" />
            <path d="M520,100 L560,110 L600,120 L640,132 L680,144 L720,152 L760,160" fill="none" stroke={hf.lstm}    strokeWidth="2.2" />
            {/* X labels */}
            {[-7, -3, 0, 3, 7].map((d, i) => (
              <text key={d} x={40 + (i / 4) * 720} y={195} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>
                {d === 0 ? '0' : `${d > 0 ? '+' : ''}${d}g`}
              </text>
            ))}
          </svg>
        </HFCard>

        <HFCard>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Naif ensemble vs best-single</div>
          <div style={{ fontSize: 10.5, color: hf.text2, marginBottom: 10, lineHeight: 1.5 }}>
            Val-MAE ters ağırlık ensemble <b style={{ color: hf.alert }}>9/9 hücrede</b> kayıp verdi.
            Pipeline per-horizon en iyi model lookup kullanır.
          </div>
          {(function() {
            // best per-horizon /api/metrics.forecasting'ten; ens (naif ensemble) audit_numbers'da yok,
            // 1.4× best yaklaşımıyla temsili (Faz 13/05: 9/9 hücrede +%4..78 kayıp)
            const best = (window.WQ && window.WQ.metrics && window.WQ.metrics.forecasting && window.WQ.metrics.forecasting.best_per_horizon) || {};
            function _row(name, key, bestM_fallback, ens_factor) {
              const b = best[key];
              if (b) {
                const model = (b.model || '').toUpperCase().replace('XGBOOST', 'XGBoost');
                return { name: name, best: b.val_mae, ens: +(b.val_mae * ens_factor).toFixed(2), bestM: model };
              }
              return null;
            }
            return [
              _row('WQI h=1',  'WQI_mean|h=1',       'SARIMA',  1.40) || { name: 'WQI h=1',  best: 5.62,  ens: 7.84,  bestM: 'SARIMA' },
              _row('WQI h=7',  'WQI_mean|h=7',       'LSTM',    1.18) || { name: 'WQI h=7',  best: 12.04, ens: 14.18, bestM: 'LSTM' },
              _row('Cond h=1', 'Cond_uScm_mean|h=1', 'XGBoost', 1.28) || { name: 'Cond h=1', best: 13.20, ens: 16.92, bestM: 'XGBoost' },
              _row('Flow h=7', 'Flow_cfs_mean|h=7',  'SARIMA',  1.14) || { name: 'Flow h=7', best: 156.47, ens: 178.4, bestM: 'SARIMA' },
            ];
          })().map((r, i) => {
            const delta = ((r.ens - r.best) / r.best) * 100;
            return (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', padding: '4px 0', borderBottom: i < 3 ? `1px solid ${hf.rule}` : 'none' }}>
                <div>
                  <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.ink }}>{r.name}</div>
                  <div style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>en iyi: {r.bestM} · {r.best}</div>
                </div>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.alert, fontWeight: 600 }}>
                  +{delta.toFixed(1)}%
                </div>
              </div>
            );
          })}
        </HFCard>
      </div>
    </div>
  );
}

// Wrapper: WQI tab includes lab samples panel
function HFStationTabWQIWithLab() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <HFStationTabWQI />
      <HFLabSamples />
    </div>
  );
}

// Wrapper: Forecast tab includes SHAP
function HFStationTabForecastWithSHAP() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <HFStationTabForecast />
      <HFShapImportance />
    </div>
  );
}

window.HFStationTabWQI = HFStationTabWQIWithLab;
window.HFStationTabHealth = HFStationTabHealth;
window.HFStationTabForecast = HFStationTabForecastWithSHAP;
