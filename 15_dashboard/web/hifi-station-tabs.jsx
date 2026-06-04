// hifi-station-tabs.jsx — İstasyon Detayı: 3 ek tab (WQI Geçmişi / Sensör Sağlığı / Lokal Tahmin)

function HFStationTabWQIChart({ site_no, asOf }) {
  // GERÇEK aylık WQI — /api/station-series'ten tüm geçmiş WQI_mean çekilir, YYYY-MM
  // ortalamasına indirgenir. Kategori yönü config.WQI_CATEGORIES ile birebir:
  // DÜŞÜK WQI = temiz su (Çok İyi), YÜKSEK WQI = kötü (Weighted Arithmetic WQI, Brown 1972).
  const [monthly, setMonthly] = React.useState(null); // null=yükleniyor · []=WQI verisi yok
  React.useEffect(() => {
    let cancelled = false;
    setMonthly(null);
    if (!(window.WQ && window.WQ.stationSeries && site_no)) { setMonthly([]); return; }
    window.WQ.stationSeries(site_no, null, asOf).then((res) => {
      if (cancelled) return;
      const rows = (res && res.series) || [];
      const rankMap = { 'Yok': 0, 'Gözlem': 1, 'Uyarı': 2, 'Alarm': 3, 'Acil Durum': 4 };
      const acc = {};
      rows.forEach((r) => {
        const ym = String(r.date).slice(0, 7);
        const e = acc[ym] || (acc[ym] = { wqis: [], maxRk: 0 });
        const rk = rankMap[r.alarm_level] || 0;
        if (rk > e.maxRk) e.maxRk = rk;       // o ayın en yüksek alarm seviyesi (gerçek)
        if (r.WQI_mean != null) e.wqis.push(r.WQI_mean);
      });
      const out = Object.keys(acc).filter((ym) => acc[ym].wqis.length).sort().map((ym) => ({
        ym, year: +ym.slice(0, 4), mon: +ym.slice(5, 7) - 1,
        wqi: acc[ym].wqis.reduce((a, b) => a + b, 0) / acc[ym].wqis.length,
        rk: acc[ym].maxRk,
      }));
      setMonthly(out);
    }).catch(() => { if (!cancelled) setMonthly([]); });
    return () => { cancelled = true; };
  }, [site_no, asOf]);

  // WQI kategori bantları — config.WQI_CATEGORIES (DÜŞÜK = iyi)
  const bands = [
    { from: 0,   to: 25,  label: 'Çok İyi', color: '#1a9850' },
    { from: 25,  to: 50,  label: 'İyi',     color: '#91cf60' },
    { from: 50,  to: 75,  label: 'Orta',    color: '#fee08b' },
    { from: 75,  to: 100, label: 'Kötü',    color: '#fc8d59' },
    { from: 100, to: 200, label: 'Olay',    color: '#d73027' },
  ];
  const bandOf = (v) => bands.find((b) => v >= b.from && v < b.to) || bands[bands.length - 1];
  const RK_SEV = ['none', 'watch', 'warning', 'alert', 'emergency']; // alarm rank → SEV anahtarı

  if (monthly == null) {
    return <HFCard><div style={{ padding: 8, fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>WQI geçmişi yükleniyor…</div></HFCard>;
  }
  if (!monthly.length) {
    return (
      <HFCard>
        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>WQI Geçmişi</div>
        <div style={{ fontSize: 11.5, color: hf.text3, lineHeight: 1.5 }}>
          Bu istasyonda WQI verisi yok — yalnız debi ölçen (flow-only) istasyonlarda WQI tasarım gereği boştur.
        </div>
      </HFCard>
    );
  }

  const data = monthly.map((m) => m.wqi);
  const avg = data.reduce((a, b) => a + b, 0) / data.length;
  const dMin = Math.min(...data), dMax = Math.max(...data);
  const yMax = Math.min(200, Math.max(100, Math.ceil(dMax / 25) * 25));
  const yTicks = []; for (let v = 0; v <= yMax; v += 25) yTicks.push(v);

  const W = 1408 - 32, H = 280;
  const padL = 38, padR = 70, padT = 14, padB = 24;   // padR: sağdaki kategori etiketlerine yer aç
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const tOf = (m) => m.year + m.mon / 12;
  const tMin = tOf(monthly[0]);
  const tMax = monthly.length > 1 ? tOf(monthly[monthly.length - 1]) : tMin + 1;
  const span = (tMax - tMin) || 1;
  const xToPx = (t) => padL + ((t - tMin) / span) * innerW;
  const yToPx = (v) => padT + (1 - Math.min(v, yMax) / yMax) * innerH;
  const path = monthly.map((m, i) => `${i === 0 ? 'M' : 'L'}${xToPx(tOf(m)).toFixed(1)},${yToPx(m.wqi).toFixed(1)}`).join(' ');
  const areaPath = path + ` L${xToPx(tMax).toFixed(1)},${H - padB} L${padL},${H - padB} Z`;

  const yearTicks = []; for (let y = Math.ceil(tMin - 1e-9); y <= Math.floor(tMax + 1e-9); y++) yearTicks.push(y);
  const wqiByYM = {}; monthly.forEach((m) => { wqiByYM[m.ym] = m.wqi; });
  const years = []; for (let y = monthly[0].year; y <= monthly[monthly.length - 1].year; y++) years.push(y);

  // Bilinen havza olayları — yalnız bu istasyonun o ayda verisi varsa işaretlenir.
  const events = [
    { ym: '2015-08', label: 'Gold King 2015-08', sev: 'emergency' },
    { ym: '2022-07', label: '2022 Muson',         sev: 'warning' },
    { ym: '2025-10', label: '2025 Ekim Storm',    sev: 'alert' },
  ].map((e) => { const p = monthly.find((m) => m.ym === e.ym); return p ? { t: tOf(p), wqi: p.wqi, label: e.label, sev: e.sev } : null; }).filter(Boolean);

  const badMonths = data.filter((v) => v >= 50).length;   // Orta+ = bozulma
  const spanLabel = `${monthly[0].ym} → ${monthly[monthly.length - 1].ym}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <HFCard padded={false}>
        <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
          <span style={{ fontSize: 12.5, fontWeight: 600 }}>WQI Geçmişi</span>
          <span style={{ fontSize: 11, color: hf.text3 }}>{spanLabel} · aylık ortalama · düşük=iyi · 5 kategori</span>
          <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.text2 }}>
            ort. <b style={{ color: hf.ink }}>{tr(avg, 0)}</b> ·
            en iyi <b style={{ color: hf.hHealthy, marginLeft: 4 }}>{tr(dMin, 0)}</b> ·
            en kötü <b style={{ color: hf.alert, marginLeft: 4 }}>{tr(dMax, 0)}</b>
          </span>
        </div>
        <div style={{ padding: '4px 14px 5px', display: 'flex', alignItems: 'center', gap: 12, fontSize: 10, color: hf.text3, borderBottom: `1px solid ${hf.rule}` }}>
          <span>Nokta = o ayki en yüksek alarm:</span>
          {[['warning', 'Uyarı'], ['alert', 'Alarm'], ['emergency', 'Acil Durum']].map(([k, l]) => (
            <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: SEV[k].color, border: '1px solid #fff', boxShadow: `0 0 0 1px ${SEV[k].color}` }} />{l}
            </span>
          ))}
          <span style={{ marginLeft: 'auto', fontStyle: 'italic' }}>kaynak: alarm_timeline · gerçek</span>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block' }}>
          {/* Arka plan kategori bantları (config.WQI_CATEGORIES) */}
          {bands.map((b, i) => (
            <rect key={i} x={padL} y={yToPx(Math.min(b.to, yMax))} width={innerW}
                  height={Math.max(0, yToPx(b.from) - yToPx(Math.min(b.to, yMax)))} fill={b.color} opacity="0.16" />
          ))}
          {/* Bant etiketleri (sağda, kart içinde) */}
          {bands.filter((b) => b.from < yMax).map((b, i) => (
            <text key={i} x={W - padR + 8} y={(yToPx(Math.min(b.to, yMax)) + yToPx(b.from)) / 2 + 3}
                  fontFamily="Inter" fontSize="9" fontWeight="600" fill={hf.text2}>{b.label}</text>
          ))}
          {/* Y ekseni */}
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={padL} y1={yToPx(v)} x2={W - padR} y2={yToPx(v)} stroke={hf.rule} strokeWidth="0.5" />
              <text x={padL - 4} y={yToPx(v) + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{v}</text>
            </g>
          ))}
          {/* Yıl çizgileri */}
          {yearTicks.map((y) => (
            <g key={y}>
              <line x1={xToPx(y)} y1={padT} x2={xToPx(y)} y2={H - padB} stroke={hf.rule} strokeWidth="0.4" />
              <text x={xToPx(y)} y={H - padB + 14} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{y}</text>
            </g>
          ))}
          {/* Alan + çizgi */}
          <path d={areaPath} fill={hf.blue500} opacity="0.08" />
          <path d={path} fill="none" stroke={hf.blue500} strokeWidth="1.5" />
          {/* Alarm işaretleri — o ayın en yüksek seviyesi (gerçek alarm_timeline; Uyarı+) */}
          {monthly.filter((m) => m.rk >= 2).map((m, i) => (
            <circle key={'al' + i} cx={xToPx(tOf(m))} cy={yToPx(m.wqi)} r={m.rk >= 4 ? 4.5 : m.rk >= 3 ? 4 : 3.2}
                    fill={SEV[RK_SEV[m.rk]].color} stroke="#fff" strokeWidth="1.2" />
          ))}
          {/* Olay işaretleri (yalnız o ayda veri varsa) */}
          {events.map((ev, i) => (
            <g key={i}>
              <line x1={xToPx(ev.t)} y1={padT} x2={xToPx(ev.t)} y2={H - padB} stroke={SEV[ev.sev].color} strokeWidth="1.2" strokeDasharray="3 2" />
              <circle cx={xToPx(ev.t)} cy={yToPx(ev.wqi)} r="4" fill={SEV[ev.sev].color} stroke="#fff" strokeWidth="1.4" />
              <g transform={`translate(${Math.min(xToPx(ev.t) + 8, W - padR - 124)}, ${padT + 8 + i * 24})`}>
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
              {years.map((y) => (
                <React.Fragment key={y}>
                  <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, color: hf.text3, alignSelf: 'center' }}>{y}</div>
                  {Array.from({ length: 12 }).map((_, mi) => {
                    const ym = `${y}-${String(mi + 1).padStart(2, '0')}`;
                    const v = wqiByYM[ym];
                    if (v == null) return <div key={mi} style={{ height: 14, background: hf.hInactive, borderRadius: 1.5 }} title={`${ym}: veri yok`} />;
                    const b = bandOf(v);
                    return <div key={mi} style={{ height: 14, background: b.color, borderRadius: 1.5 }} title={`${ym}: ${Math.round(v)} (${b.label})`} />;
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </HFCard>

        <HFCard>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 10 }}>Kategori dağılımı ({monthly.length} ay)</div>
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
            <b style={{ color: hf.ink }}>{badMonths} ay WQI≥50</b> (Orta+ = bozulma) · {monthly.length} ay toplam · Brown et al. WAWQI (EPA ambient std)
          </div>
        </HFCard>
      </div>
    </div>
  );
}

// ── Tab 3: Sensör Sağlığı ── (GERÇEK: /api/sensor-health · Faz 12) ──
function HFStationTabHealth({ site_no }) {
  const [data, setData] = React.useState(null); // null=yükleniyor
  React.useEffect(() => {
    let cancelled = false; setData(null);
    if (!(window.WQ && window.WQ.sensorHealth && site_no)) { setData({ by_param: [] }); return; }
    window.WQ.sensorHealth(site_no).then((d) => { if (!cancelled) setData(d); })
      .catch(() => { if (!cancelled) setData({ by_param: [] }); });
    return () => { cancelled = true; };
  }, [site_no]);

  const clsColor = { Healthy: hf.hHealthy, Degraded: hf.hDegraded, Suspect: hf.hSuspect, Failed: hf.hFailed, Inactive: hf.hInactive };
  const recoShort = { Healthy: 'Normal', Degraded: 'Saha kontrolü', Suspect: 'İzleme', Failed: 'Bakım: değiştir/kalibre', Inactive: 'Sensör pasif' };
  const scoreColor = (v) => (v == null ? hf.hInactive : v >= 80 ? hf.hHealthy : v >= 60 ? hf.hDegraded : v >= 40 ? hf.hSuspect : hf.hFailed);

  if (data == null) {
    return <HFCard><div style={{ padding: 8, fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>Sensör sağlığı yükleniyor…</div></HFCard>;
  }
  const sensors = data.by_param || [];
  if (!sensors.length) {
    return <HFCard><div style={{ fontSize: 11.5, color: hf.text3 }}>Bu istasyon için sensör sağlık verisi yok.</div></HFCard>;
  }
  const worst = sensors.slice().sort((a, b) => (a.composite_score || 0) - (b.composite_score || 0))[0];
  const clsCounts = {};
  sensors.forEach((s) => { clsCounts[s.health_class] = (clsCounts[s.health_class] || 0) + 1; });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Sensör skor kartları (gerçek kompozit + sınıf) */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(sensors.length, 6)}, 1fr)`, gap: 10 }}>
        {sensors.map((s, i) => (
          <HFCard key={i} padded={false} style={{ borderTop: `3px solid ${clsColor[s.health_class] || hf.hInactive}` }}>
            <div style={{ padding: 12 }}>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.text2, fontWeight: 600 }}>{s.parameter}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 28, fontWeight: 700, lineHeight: 1, color: hf.ink }}>
                  {s.composite_score != null ? Math.round(s.composite_score) : '—'}
                </span>
                <span style={{ fontSize: 10, color: hf.text3 }}>/ 100</span>
              </div>
              <div style={{
                marginTop: 6, display: 'inline-block', padding: '2px 7px',
                background: clsColor[s.health_class] || hf.hInactive, color: s.health_class === 'Failed' ? '#fff' : hf.ink,
                fontSize: 10, fontWeight: 700, borderRadius: 3, letterSpacing: '0.04em', textTransform: 'uppercase',
              }}>{s.health_class}</div>
            </div>
            <div style={{ padding: '8px 12px', background: hf.panel, borderTop: `1px solid ${hf.rule}`, fontSize: 10, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
              {recoShort[s.health_class] || '—'}
            </div>
          </HFCard>
        ))}
      </div>

      {/* Bileşen matrisi + sağlık özeti */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 12 }}>
        <HFCard padded={false}>
          <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}` }}>
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>Bileşen matrisi</span>
            <span style={{ marginLeft: 6, fontSize: 11, color: hf.text3 }}>· 4 bileşen skoru (0–100) · kompozit = .40·flag + .30·drift + .15·noise + .15·cons</span>
          </div>
          <div style={{ padding: 14 }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 2, fontSize: 10.5 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '4px 6px', fontSize: 10, color: hf.text3, fontWeight: 600 }}>Param</th>
                  {[['Flag', '0.40'], ['Drift', '0.30'], ['Noise', '0.15'], ['Consistency', '0.15'], ['Kompozit', '']].map(([l, w]) => (
                    <th key={l} style={{ padding: '4px 6px', fontSize: 10, color: hf.text3, fontWeight: 600, textAlign: 'center' }}>
                      {l}{w ? <><br/><span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, fontWeight: 500, color: hf.text3 }}>w={w}</span></> : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sensors.map((s, i) => (
                  <tr key={i}>
                    <td style={{ padding: '4px 6px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{s.parameter}</td>
                    {['flag_score', 'drift_score', 'noise_score', 'consistency_score', 'composite_score'].map((k, ci) => {
                      const v = s[k];
                      if (v == null) {
                        return <td key={ci} style={{ padding: '3px 4px', textAlign: 'center', background: hf.hInactive, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', fontSize: 10, borderRadius: 2 }}>n/a</td>;
                      }
                      const strong = k === 'composite_score';
                      return (
                        <td key={ci} style={{ padding: 0, height: 22, textAlign: 'center', background: scoreColor(v), opacity: strong ? 1 : 0.8, fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.ink, fontWeight: strong ? 800 : 600, borderRadius: 2 }}>
                          {Math.round(v)}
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
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Sağlık özeti</div>
          <div style={{ fontSize: 11, color: hf.text3, marginBottom: 10, fontFamily: '"JetBrains Mono", monospace' }}>
            {site_no} · {sensors.length} sensör · Faz 12 kompozit (ömür-boyu)
          </div>
          {['Healthy', 'Degraded', 'Suspect', 'Failed', 'Inactive'].filter((c) => clsCounts[c]).map((c) => (
            <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5, fontSize: 11 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: clsColor[c] }} />
              <span style={{ color: hf.ink }}>{c}</span>
              <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 700 }}>{clsCounts[c]}</span>
            </div>
          ))}
          {worst && worst.recommendation && (
            <div style={{ marginTop: 10, padding: '8px 10px', background: hf.panel, borderRadius: 3, fontSize: 10.5, color: hf.text2, lineHeight: 1.5 }}>
              <b style={{ color: clsColor[worst.health_class] || hf.ink }}>{worst.parameter} · {worst.health_class} ({worst.composite_score != null ? Math.round(worst.composite_score) : '—'})</b><br/>
              {worst.recommendation}
              <div style={{ marginTop: 6, color: hf.text3 }}>Alarm motoru: Failed sensör → weight=0 (sahte alarm önlenir).</div>
            </div>
          )}
        </HFCard>
      </div>
    </div>
  );
}

// ── Tab 4: Lokal Tahmin ─────────────────────────────────────────
function HFStationTabForecastChart({ site_no, asOf }) {
  const [rows, setRows] = React.useState(null);   // /api/forecasts (bu istasyon)
  const [perf, setPerf] = React.useState(null);   // /api/model-performance (gerçek ensemble)
  React.useEffect(function () {
    let alive = true;
    if (site_no && window.WQ && window.WQ.forecasts) {
      window.WQ.forecasts(site_no)
        .then(function (r) { if (alive) setRows(r || []); })
        .catch(function () { if (alive) setRows([]); });
    } else { setRows([]); }
    if (window.WQ && window.WQ.modelPerf) {
      window.WQ.modelPerf()
        .then(function (p) { if (alive) setPerf(p || []); })
        .catch(function () { if (alive) setPerf([]); });
    }
    return function () { alive = false; };
  }, [site_no]);

  // Her (target, horizon) için en güncel tahmin satırı (gerçek /api/forecasts)
  const latest = {};
  (rows || []).forEach(function (r) {
    const k = r.target + '|' + r.horizon;
    if (!latest[k] || (r.date || '') > (latest[k].date || '')) latest[k] = r;
  });
  function predOf(target, h) {
    const r = latest[target + '|' + h];
    if (r && r.prediction != null) return Math.round(r.prediction);
    return null;
  }
  // val-MAE en iyi model + MAE (audit_numbers — zaten gerçek)
  const best = (window.WQ && window.WQ.metrics && window.WQ.metrics.forecasting && window.WQ.metrics.forecasting.best_per_horizon) || {};
  function modelMae(key) {
    const b = best[key];
    if (b) return { model: (b.model || '').toUpperCase().replace('XGBOOST', 'XGBoost'), mae: b.val_mae };
    return { model: '—', mae: null };
  }

  // Overlay grafiği için: WQI (yoksa Flow) test-dönemi gerçek vs tahmin (horizon=1)
  const ovTarget = (function () {
    const hasWQI = (rows || []).some(function (r) { return r.target === 'WQI_mean' && r.prediction != null; });
    return hasWQI ? 'WQI_mean' : 'Flow_cfs_mean';
  })();
  const ovRows = (rows || [])
    .filter(function (r) { return r.target === ovTarget && r.horizon === 1; })
    .slice()
    .sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; });

  const loading = rows === null;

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
            // Model + MAE: audit_numbers (gerçek); pred: /api/forecasts en güncel satır (gerçek, istasyon-bazlı)
            function _cell(label, target, h) {
              const mm = modelMae(target + '|h=' + h);
              return { model: mm.model, mae: mm.mae, pred: predOf(target, h) };
            }
            return [
              { target: 'WQI',  bestT1: _cell('WQI', 'WQI_mean', 1),
                                bestT3: _cell('WQI', 'WQI_mean', 3),
                                bestT7: _cell('WQI', 'WQI_mean', 7) },
              { target: 'Cond', bestT1: _cell('Cond', 'Cond_uScm_mean', 1),
                                bestT3: _cell('Cond', 'Cond_uScm_mean', 3),
                                bestT7: _cell('Cond', 'Cond_uScm_mean', 7) },
              { target: 'Flow', bestT1: _cell('Flow', 'Flow_cfs_mean', 1),
                                bestT3: _cell('Flow', 'Flow_cfs_mean', 3),
                                bestT7: _cell('Flow', 'Flow_cfs_mean', 7) },
            ];
          })().map((row, ri) => (
            <React.Fragment key={ri}>
              <div style={{ alignSelf: 'center', fontSize: 12, fontWeight: 600, color: hf.ink }}>{row.target}</div>
              {[row.bestT1, row.bestT3, row.bestT7].map((cell, ci) => {
                const na = cell.pred == null;
                return (
                  <div key={ci} style={{
                    padding: 10, background: hf.card,
                    border: `1.5px solid ${hf.border}`, borderRadius: 4, opacity: na ? 0.5 : 1,
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <HFModelBadge model={cell.model} />
                      <span style={{ fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>MAE {cell.mae != null ? cell.mae : '—'}</span>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 20, fontWeight: 700, color: hf.ink }}>{na ? '—' : cell.pred}</span>
                      <span style={{ fontSize: 10, color: hf.text3, marginLeft: 4 }}>{na ? 'bu istasyonda yok' : 'tahmin'}</span>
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
            <span style={{ fontSize: 12.5, fontWeight: 600 }}>
              {(ovTarget === 'WQI_mean' ? 'WQI' : 'Debi (cfs)') + ' · test dönemi: gerçek vs tahmin (t+1)'}
            </span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 12, fontSize: 11 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 12, height: 2, background: hf.text2 }} /><span style={{ color: hf.text2 }}>gerçek</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 12, height: 2, background: hf.lstm }} /><span style={{ color: hf.text2 }}>tahmin</span>
              </span>
            </div>
          </div>
          {(function () {
            if (loading) {
              return <div style={{ padding: 24, fontSize: 11, color: hf.text3 }}>Yükleniyor…</div>;
            }
            const pts = ovRows.filter(function (r) { return r.prediction != null || r.actual != null; });
            if (!pts.length) {
              return <div style={{ padding: 24, fontSize: 11, color: hf.text3 }}>Bu istasyon için test-dönemi tahmin verisi yok.</div>;
            }
            const vals = [];
            pts.forEach(function (r) {
              if (r.prediction != null) vals.push(r.prediction);
              if (r.actual != null) vals.push(r.actual);
              if (r.yhat_lower_conformal != null) vals.push(r.yhat_lower_conformal);
              if (r.yhat_upper_conformal != null) vals.push(r.yhat_upper_conformal);
            });
            let lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
            if (lo === hi) { lo -= 1; hi += 1; }
            const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
            const X0 = 48, X1 = 784, Y0 = 18, Y1 = 168, n = pts.length;
            function px(i) { return n <= 1 ? (X0 + X1) / 2 : X0 + (i / (n - 1)) * (X1 - X0); }
            function py(v) { return Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0); }
            function lineFor(field) {
              let d = '', started = false;
              pts.forEach(function (r, i) {
                if (r[field] == null) { started = false; return; }
                d += (started ? ' L' : 'M') + px(i).toFixed(1) + ',' + py(r[field]).toFixed(1);
                started = true;
              });
              return d;
            }
            // Conformal bandı (LSTM-pilot) varsa alan olarak çiz
            const hasBand = pts.some(function (r) { return r.yhat_lower_conformal != null && r.yhat_upper_conformal != null; });
            let bandPath = '';
            if (hasBand) {
              const up = [], dn = [];
              pts.forEach(function (r, i) {
                if (r.yhat_lower_conformal != null && r.yhat_upper_conformal != null) {
                  up.push(px(i).toFixed(1) + ',' + py(r.yhat_upper_conformal).toFixed(1));
                  dn.unshift(px(i).toFixed(1) + ',' + py(r.yhat_lower_conformal).toFixed(1));
                }
              });
              if (up.length) bandPath = 'M' + up.join(' L') + ' L' + dn.join(' L') + ' Z';
            }
            const yTicks = [lo, (lo + hi) / 2, hi];
            return (
              <svg viewBox="0 0 800 200" width="100%" height="200" style={{ display: 'block' }}>
                {yTicks.map(function (v, i) {
                  const y = py(v);
                  return (
                    <React.Fragment key={i}>
                      <line x1={X0} y1={y} x2={X1} y2={y} stroke={hf.rule} strokeWidth="0.5" />
                      <text x={X0 - 5} y={y + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>{Math.round(v)}</text>
                    </React.Fragment>
                  );
                })}
                {hasBand && <path d={bandPath} fill={hf.lstm} fillOpacity="0.12" stroke="none" />}
                <path d={lineFor('actual')} fill="none" stroke={hf.text2} strokeWidth="1.6" />
                <path d={lineFor('prediction')} fill="none" stroke={hf.lstm} strokeWidth="1.8" />
                <text x={X1} y={194} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="9" fill={hf.text3}>
                  {pts.length + ' nokta · ' + (pts[0].date || '').slice(0, 7) + ' → ' + (pts[pts.length - 1].date || '').slice(0, 7)}
                </text>
              </svg>
            );
          })()}
        </HFCard>

        <HFCard>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 8 }}>Naif ensemble vs best-single</div>
          <div style={{ fontSize: 10.5, color: hf.text2, marginBottom: 10, lineHeight: 1.5 }}>
            Val-MAE ters ağırlık ensemble <b style={{ color: hf.alert }}>9/9 hücrede</b> kayıp verdi.
            Pipeline per-horizon en iyi model lookup kullanır.
          </div>
          {(function() {
            // GERÇEK: /api/model-performance test split — ensemble MAE vs best-single MAE
            const P = (perf || []).filter(function (r) { return r.split === 'test'; });
            function _row(name, target, h) {
              const cell = P.filter(function (r) { return r.target === target && r.horizon === h; });
              if (!cell.length) return null;
              const ensR = cell.find(function (r) { return r.model === 'ensemble'; });
              const singles = cell.filter(function (r) { return r.model !== 'ensemble' && r.mae != null; });
              if (!ensR || !singles.length) return null;
              let bestR = singles[0];
              singles.forEach(function (r) { if (r.mae < bestR.mae) bestR = r; });
              const bm = (bestR.model || '').toUpperCase().replace('XGBOOST', 'XGBoost');
              return { name: name, best: +bestR.mae.toFixed(2), ens: +ensR.mae.toFixed(2), bestM: bm };
            }
            return [
              _row('WQI h=1',  'WQI_mean', 1),
              _row('WQI h=7',  'WQI_mean', 7),
              _row('Cond h=1', 'Cond_uScm_mean', 1),
              _row('Flow h=7', 'Flow_cfs_mean', 7),
            ].filter(Boolean);
          })().map((r, i) => {
            const delta = ((r.ens - r.best) / r.best) * 100;
            const worse = delta > 0;
            return (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', padding: '4px 0', borderBottom: i < 3 ? `1px solid ${hf.rule}` : 'none' }}>
                <div>
                  <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.ink }}>{r.name}</div>
                  <div style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>en iyi: {r.bestM} · {r.best} · ens {r.ens}</div>
                </div>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: worse ? hf.alert : hf.hHealthy, fontWeight: 600 }}>
                  {worse ? '+' : ''}{delta.toFixed(1)}%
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
function HFStationTabWQIWithLab({ site_no, asOf }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <HFStationTabWQIChart site_no={site_no} asOf={asOf} />
      <HFLabSamples site_no={site_no} />
    </div>
  );
}

// Wrapper: Forecast tab includes SHAP
function HFStationTabForecastWithSHAP({ site_no, asOf }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <HFStationTabForecastChart site_no={site_no} asOf={asOf} />
      <HFShapImportance />
    </div>
  );
}

window.HFStationTabWQI = HFStationTabWQIWithLab;
window.HFStationTabHealth = HFStationTabHealth;
window.HFStationTabForecast = HFStationTabForecastWithSHAP;
