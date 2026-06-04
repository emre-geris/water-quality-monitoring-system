// hifi-page-station.jsx — Sayfa 2: İstasyon Detayı
// Üst: breadcrumb + istasyon kimliği + 4-istatistik stat strip
// Tab'lar: [Zaman Serisi] [WQI Geçmişi] [Sensör Sağlığı] [Lokal Tahmin]
// Zaman Serisi aktif: 4 stacked çizgi grafiği (T, pH, Cond, Turb) + rejim bandı

// ── Stat strip (sub-header) — GERÇEK: STATIONS (metadata + güncel durum) ──
function HFStationHeader({ st, onNav, dateRange }) {
  if (!st) return null;
  const sev = st.alarm || 'none';
  const isPilot = st.code === '09361500';
  return (
    <div style={{
      background: hf.card, borderBottom: `1px solid ${hf.border}`,
      padding: '14px 24px', display: 'flex', alignItems: 'center', gap: 28,
    }}>
      {/* ID block */}
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 22, fontWeight: 700, color: hf.ink, letterSpacing: '-0.01em' }}>
            {st.code}
          </span>
          {isPilot && (
            <span style={{
              padding: '1px 6px', background: hf.ink, color: hf.card,
              fontSize: 10, fontWeight: 700, borderRadius: 3, letterSpacing: '0.04em',
            }}>★ PİLOT</span>
          )}
          <HFSeverityChip level={sev} compact />
        </div>
        <div style={{ fontSize: 12, color: hf.text2, marginTop: 2 }}>
          {st.name} ·
          <span style={{ fontFamily: '"JetBrains Mono", monospace', marginLeft: 4 }}>
            {st.ll[0].toFixed(4)}° N, {Math.abs(st.ll[1]).toFixed(4)}° W · {st.type === 'WQ' ? 'WQ sensör' : 'yalnız debi'}
          </span>
        </div>
      </div>
      {/* Chain position visual */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingLeft: 20, borderLeft: `1px solid ${hf.rule}` }}>
        <div style={{ fontSize: 9.5, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
          Zincir konumu
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          {STATIONS.map((s, i) => (
            <span key={i}
              onClick={() => { if (window.HF_BUS) HF_BUS.select({ type: 'station', code: s.code }); }}
              title={`${s.code} · ${s.short || s.name}`}
              style={{
                width: s.code === st.code ? 16 : 10, height: s.code === st.code ? 16 : 10, borderRadius: '50%',
                background: s.code === st.code ? (SEV[sev].color === hf.none ? hf.ink : SEV[sev].color) : hf.text4,
                border: s.code === st.code ? `2px solid ${hf.ink}` : 'none',
                cursor: 'pointer', flexShrink: 0,
              }} />
          ))}
          <span style={{ fontSize: 11.5, fontFamily: '"JetBrains Mono", monospace', color: hf.text2, marginLeft: 6 }}>
            <b style={{ color: hf.ink }}>{st.i}</b> / {STATIONS.length}
          </span>
        </div>
      </div>
      {/* Quick stats — GERÇEK (station-status: son 90g) */}
      <div style={{ display: 'flex', gap: 24, marginLeft: 12, paddingLeft: 20, borderLeft: `1px solid ${hf.rule}` }}>
        <HFMetric label="WQI (son)" value={st.wqi != null ? String(st.wqi) : '—'}
          sub={st.type === 'WQ' ? 'WQI ortalama' : 'flow-only (WQI yok)'} size="m" />
        <HFMetric label="Alarm skoru" value={st.score != null ? String(Math.round(st.score)) : '0'}
          sub={SEV[sev].label} size="m" />
        <HFMetric label="Birincil sebep" value={st.cause ? (window.WQ ? window.WQ.causeLabel(st.cause) : st.cause) : '—'} size="m" />
      </div>
      {/* Date range */}
      {dateRange && (
        <div style={{ marginLeft: 'auto', fontSize: 10.5, fontFamily: '"JetBrains Mono", monospace', color: hf.text3 }}>
          {dateRange}
        </div>
      )}
    </div>
  );
}

// ── Tab bar + date range ────────────────────────────────────────
const _ST_RANGES = [['7g', 7], ['30g', 30], ['90g', 90], ['1y', 365], ['Tümü', null]];
function HFStationTabs({ active, setActive, rangeDays, setRangeDays, dateRange }) {
  // Yapısal sayılar window.WQ.metrics.structural'dan canlı; yoksa makul fallback.
  const ms = (window.WQ && window.WQ.metrics && window.WQ.metrics.structural) || {};
  const m = (window.WQ && window.WQ.metrics) || {};
  // Tarihsel yıl sayısı (early_warning.date_range)
  let yearsBadge = '11y';
  const dr = (m.early_warning && m.early_warning.date_range) || {};
  if (dr.start && dr.end) {
    const d1 = new Date(dr.start), d2 = new Date(dr.end);
    yearsBadge = `${Math.floor((d2 - d1) / (365.25 * 86400 * 1000))}y`;
  }
  const nWqParams = 5; // WQI hesabında kullanılan parametre sayısı — config.WQI_WEIGHTS'tan
  const nModels = ms.n_forecast_models || 4;
  const tabs = [
    { id: 'time',     label: 'Zaman Serisi', badge: null },
    { id: 'wqi',      label: 'WQI Geçmişi',  badge: yearsBadge },
    { id: 'health',   label: 'Sensör Sağlığı', badge: `${nWqParams}p` },
    { id: 'forecast', label: 'Lokal Tahmin', badge: `${nModels} model` },
  ];
  return (
    <div style={{
      background: hf.card, borderBottom: `1px solid ${hf.border}`,
      padding: '0 24px', display: 'flex', alignItems: 'center', height: 44,
    }}>
      <div style={{ display: 'flex', gap: 4, height: '100%' }}>
        {tabs.map(t => (
          <div key={t.id} onClick={() => setActive(t.id)} style={{
            position: 'relative', display: 'flex', alignItems: 'center', gap: 6,
            padding: '0 14px', cursor: 'pointer',
            fontSize: 12.5, fontWeight: active === t.id ? 600 : 500,
            color: active === t.id ? hf.ink : hf.text2,
            borderBottom: active === t.id ? `2px solid ${hf.ink}` : '2px solid transparent',
          }}>
            {t.label}
            {t.badge && (
              <span style={{
                padding: '1px 5px', background: hf.panel, color: hf.text3,
                borderRadius: 999, fontSize: 9.5, fontFamily: '"JetBrains Mono", monospace', fontWeight: 600,
              }}>{t.badge}</span>
            )}
          </div>
        ))}
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* Date range selector — seriyi yeniden çeker (gerçek pencere) */}
        <div style={{ display: 'flex', background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, overflow: 'hidden' }}>
          {_ST_RANGES.map(([t, d], i) => {
            const on = rangeDays === d;
            return (
              <span key={t} onClick={() => setRangeDays && setRangeDays(d)} style={{
                padding: '4px 12px', fontSize: 11, fontWeight: on ? 600 : 500,
                color: on ? hf.card : hf.text2,
                background: on ? hf.ink : 'transparent',
                borderRight: i < _ST_RANGES.length - 1 ? `1px solid ${hf.border}` : 'none',
                cursor: 'pointer',
              }}>{t}</span>
            );
          })}
        </div>
        {/* Date range display — GERÇEK aralık */}
        <span style={{
          padding: '4px 10px', fontSize: 11, fontFamily: '"JetBrains Mono", monospace',
          color: hf.text2, background: hf.panel, borderRadius: 3,
        }}>
          {dateRange || '—'}
        </span>
      </div>
    </div>
  );
}

// ── Time series chart (one parameter) ────────────────────────────
function HFTimeSeriesChart({ param, unit, yDomain, color, w, h, data, anomalies, threshold }) {
  const padL = 38, padR = 12, padT = 6, padB = 14;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const [yMin, yMax] = yDomain;
  const xToPx = (i) => padL + (i / (data.length - 1)) * innerW;
  const yToPx = (v) => padT + (1 - (v - yMin) / (yMax - yMin)) * innerH;
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${xToPx(i)},${yToPx(v)}`).join(' ');

  // Y ticks (3 levels)
  const yTicks = [yMin, (yMin + yMax) / 2, yMax];

  return (
    <div style={{
      background: hf.card, padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 1,
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '0 0 2px 38px' }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: hf.ink }}>{param}</span>
        <span style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{unit}</span>
        <span style={{ marginLeft: 'auto', fontSize: 9.5, fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>
          son: <b style={{ color: hf.ink }}>{data[data.length - 1].toFixed(yDomain[1] > 100 ? 0 : 1)}</b>
          <span style={{ marginLeft: 6, color: hf.text3 }}>
            min/max: {Math.min(...data).toFixed(1)} / {Math.max(...data).toFixed(1)}
          </span>
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ display: 'block' }}>
        {/* Grid lines */}
        {yTicks.map((yv, i) => (
          <g key={i}>
            <line x1={padL} y1={yToPx(yv)} x2={w - padR} y2={yToPx(yv)} stroke={hf.rule} strokeWidth="1" />
            <text x={padL - 4} y={yToPx(yv) + 3} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.text3}>
              {yv >= 100 ? Math.round(yv) : yv.toFixed(1)}
            </text>
          </g>
        ))}
        {/* Threshold (alarm line) */}
        {threshold != null && (
          <g>
            <line x1={padL} y1={yToPx(threshold)} x2={w - padR} y2={yToPx(threshold)} stroke={hf.alert} strokeWidth="0.8" strokeDasharray="3 2" opacity="0.5" />
            <text x={w - padR - 4} y={yToPx(threshold) - 2} textAnchor="end" fontFamily='"JetBrains Mono", monospace' fontSize="8" fill={hf.alert}>
              eşik {threshold}
            </text>
          </g>
        )}
        {/* Area fill */}
        <path d={path + ` L${xToPx(data.length - 1)},${h - padB} L${padL},${h - padB} Z`}
              fill={color} opacity="0.07" />
        {/* Line */}
        <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        {/* Anomalies */}
        {(anomalies || []).map((a, i) => (
          <g key={i}>
            <circle cx={xToPx(a.i)} cy={yToPx(a.v)} r="3.5" fill={hf.alert} stroke="#fff" strokeWidth="1.2" />
            {a.label && (
              <g>
                <rect x={xToPx(a.i) + 6} y={yToPx(a.v) - 11} width="92" height="20" fill="#fff" stroke={hf.alert} strokeWidth="0.8" rx="2" />
                <text x={xToPx(a.i) + 10} y={yToPx(a.v) - 3} fontSize="8.5" fontFamily="Inter" fontWeight="600" fill={hf.ink}>{a.label}</text>
                <text x={xToPx(a.i) + 10} y={yToPx(a.v) + 5} fontSize="7.5" fontFamily='"JetBrains Mono", monospace' fill={hf.text2}>{a.sub}</text>
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

// ── GERÇEK seri kurucu (/api/station-series) ─────────────────────
// Zaman sekmesi 4 parametresi: etiket/birim/renk + opsiyonel eşik
const STATION_PARAMS = [
  { key: 'Temp_C_mean', label: 'Sıcaklık', unit: '°C', color: hf.blue500, threshold: null },
  { key: 'pH_mean', label: 'pH', unit: '', color: hf.lstm, threshold: 6.5 },
  { key: 'Cond_uScm_mean', label: 'İletkenlik', unit: 'µS/cm', color: hf.xgboost, threshold: 700 },
  { key: 'Turbidity_FNU_mean', label: 'Bulanıklık', unit: 'FNU', color: '#0E7E7E', threshold: null },
];
const _RANK_ST = { 'Yok': 0, 'Gözlem': 1, 'Uyarı': 2, 'Alarm': 3, 'Acil Durum': 4 };

// series satırlarından bir parametrenin temiz (null'sız) dizisini + anomali işaretlerini + y-domain kurar
function buildParamSeries(series, meta) {
  const pts = (series || []).filter((r) => r[meta.key] != null);
  const data = pts.map((r) => r[meta.key]);
  // Anomali = Uyarı+ günler; kalabalık olmasın diye en yüksek skorlu 3 nokta
  const cand = [];
  pts.forEach((r, i) => {
    const rk = _RANK_ST[r.alarm_level] || 0;
    if (rk >= 2) cand.push({ i, v: r[meta.key], score: r.composite_score || 0,
      label: r.alarm_level, sub: (window.WQ ? window.WQ.causeLabel(r.primary_cause) : r.primary_cause) || '' });
  });
  cand.sort((a, b) => b.score - a.score);
  const anomalies = cand.slice(0, 3);
  let domain = [0, 1];
  if (data.length) {
    let lo = Math.min(...data), hi = Math.max(...data);
    if (lo === hi) { lo -= 1; hi += 1; }
    const pad = (hi - lo) * 0.12;
    domain = [lo - pad, hi + pad];
    if (meta.threshold != null) { domain = [Math.min(domain[0], meta.threshold), Math.max(domain[1], meta.threshold)]; }
  }
  return { data, anomalies, domain, n: data.length };
}

function HFRegimeBand({ w }) {
  // 30 days of seasonal regime — for late-spring/early-summer we'd be at the transition from snowmelt to monsoon
  // Color stripes
  const regimes = [
    { label: 'Kar erimesi', from: 0, to: 12, color: '#A7C7E7' },
    { label: 'Geçiş',        from: 12, to: 18, color: '#E5E7EB' },
    { label: 'Erken muson', from: 18, to: 30, color: '#F0BB94' },
  ];
  const padL = 38, padR = 12;
  const innerW = w - padL - padR;
  const xToPx = (i) => padL + (i / 30) * innerW;
  return (
    <div style={{ padding: '6px 10px', background: hf.card, borderTop: `1px solid ${hf.rule}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '0 0 2px 38px' }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: hf.ink }}>Hidrolojik rejim</span>
        <span style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          Animas mevsimsel · ay → rejim eşleme (config.SEASONAL_REGIMES)
        </span>
      </div>
      <svg viewBox={`0 0 ${w} 36`} width={w} height={36} style={{ display: 'block' }}>
        {regimes.map((r, i) => (
          <g key={i}>
            <rect x={xToPx(r.from)} y={4} width={xToPx(r.to) - xToPx(r.from)} height={16} fill={r.color} />
            <text x={(xToPx(r.from) + xToPx(r.to)) / 2} y={15} textAnchor="middle"
                  fontFamily="Inter" fontSize="9.5" fontWeight="600" fill={hf.ink}>{r.label}</text>
          </g>
        ))}
        {/* X axis ticks */}
        {[0, 5, 10, 15, 20, 25, 30].map(d => (
          <g key={d}>
            <line x1={xToPx(d)} y1={22} x2={xToPx(d)} y2={26} stroke={hf.text3} strokeWidth="0.6" />
            <text x={xToPx(d)} y={34} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="8.5" fill={hf.text3}>
              {d === 0 ? '04-18' : d === 30 ? '05-17' : (d === 15 ? '05-02' : '')}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

// ── Page composer ────────────────────────────────────────────────
function HiFiPageStation({ defaultTab = 'time', site_no, code }) {
  const W = 1440, H = 940, P = 16;
  const contentW = W - P * 2;
  const chartW = contentW - 2;
  const chartH = 130;
  const [activeTab, setActiveTab] = React.useState(defaultTab);
  const siteId = site_no || code || '09361500';
  const [ser, setSer] = React.useState(null);
  const [asOf] = useAsOf();
  const [rangeDays, setRangeDays] = React.useState(90);  // tarih-aralığı seçici (null = tüm geçmiş)

  // Sync when prop changes (tweaks panel selector)
  React.useEffect(() => { setActiveTab(defaultTab); }, [defaultTab]);

  // GERÇEK seri: seçili istasyonun (as-of gününe kadar) seçili pencere kadarı (/api/station-series)
  React.useEffect(() => {
    setSer(null);
    if (window.WQ && window.WQ.stationSeries) {
      window.WQ.stationSeries(siteId, rangeDays, asOf).then(setSer).catch(() => setSer({ error: true, series: [] }));
    }
  }, [siteId, asOf, rangeDays]);

  const stBase = (window.STATIONS || []).find((s) => s.code === siteId) || null;
  const series = (ser && ser.series) || [];
  // as-of modunda başlık istatistiklerini o günün seri satırından türet (canlı STATIONS yerine)
  let st = stBase;
  if (stBase && asOf && series.length) {
    const lastRow = series[series.length - 1];
    st = { ...stBase,
      wqi: lastRow.WQI_mean != null ? Math.round(lastRow.WQI_mean) : null,
      score: lastRow.composite_score != null ? lastRow.composite_score : 0,
      cause: lastRow.primary_cause != null ? lastRow.primary_cause : null,
      alarm: _LVL[lastRow.alarm_level] || 'none',
    };
  }
  const builtByKey = {};
  STATION_PARAMS.forEach((m) => { builtByKey[m.key] = buildParamSeries(series, m); });
  const dateRange = ser && ser.date_start ? `${ser.date_start} → ${ser.date_end}` : null;
  const nAnom = STATION_PARAMS.reduce((a, m) => a + builtByKey[m.key].anomalies.length, 0);

  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink, overflow: 'hidden' }}>
      <HFTopBar activePage="station" breadcrumb={
        <>
          <span style={{ color: hf.text3 }}>İstasyonlar</span>
          <span style={{ color: hf.text3 }}>/</span>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{siteId}</span>
        </>
      } />
      <HFStationHeader st={st} dateRange={dateRange} />
      <HFStationTabs active={activeTab} setActive={setActiveTab}
        rangeDays={rangeDays} setRangeDays={setRangeDays} dateRange={dateRange} />
      {/* Content */}
      <div style={{ padding: P, height: 940 - 56 - 88 - 44 - P * 2, overflow: 'auto' }}>
        {activeTab === 'time' && (
          <>
            <HFCard padded={false} style={{ overflow: 'hidden' }}>
              {/* Header strip */}
              <div style={{
                padding: '10px 14px', borderBottom: `1px solid ${hf.border}`,
                display: 'flex', alignItems: 'center', gap: 14, fontSize: 11.5,
              }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: hf.ink }}>Eşzamanlı çizgi grafikleri</span>
                <span style={{ color: hf.text3 }}>4 parametre · paylaşımlı X-ekseni · zoom/pan senkronize</span>
                <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14, fontSize: 11, color: hf.text2 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: hf.alert, border: '2px solid #fff', boxShadow: `0 0 0 1px ${hf.alert}` }} />
                    anomali (hover: sebep + skor)
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 14, height: 2, background: hf.alert, opacity: 0.5 }} />
                    eşik
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ display: 'inline-block', width: 22, height: 6, background: 'linear-gradient(90deg, #A7C7E7 0%, #E5E7EB 50%, #F0BB94 100%)' }} />
                    rejim
                  </span>
                </div>
              </div>
              {ser == null && (
                <div style={{ padding: 24, fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>yükleniyor…</div>
              )}
              {ser != null && STATION_PARAMS.map((m, idx) => {
                const b = builtByKey[m.key];
                return (
                  <React.Fragment key={m.key}>
                    {idx > 0 && <div style={{ height: 1, background: hf.rule }} />}
                    {b.n >= 2 ? (
                      <HFTimeSeriesChart
                        param={m.label} unit={m.unit} yDomain={b.domain} color={m.color}
                        w={chartW} h={chartH} data={b.data}
                        threshold={m.threshold != null ? m.threshold : undefined}
                        anomalies={b.anomalies}
                      />
                    ) : (
                      <div style={{ padding: '14px 16px', fontSize: 11.5, color: hf.text3 }}>
                        <b style={{ color: hf.text2 }}>{m.label}</b> · bu istasyonda seçili aralıkta yeterli ölçüm yok
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
              <HFWeatherStrip series={series} />
            </HFCard>

            <div style={{
              marginTop: 10, padding: '8px 12px', background: hf.panel,
              border: `1px solid ${hf.border}`, borderRadius: 4,
              display: 'flex', alignItems: 'center', gap: 24, fontSize: 11, color: hf.text2,
            }}>
              <span style={{ fontFamily: '"JetBrains Mono", monospace' }}>
                <b style={{ color: hf.ink }}>{nAnom}</b> anomali işareti (Uyarı+) · seçili aralıkta
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                kaynak:
                <span style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.ink }}>
                  09_eda/unified_daily.parquet · /api/station-series
                </span>
              </span>
              <span style={{ marginLeft: 'auto' }}>
                {dateRange && <span>aralık: <b style={{ color: hf.ink, fontFamily: '"JetBrains Mono", monospace' }}>{dateRange}</b></span>}
              </span>
            </div>
          </>
        )}
        {activeTab === 'wqi'      && <HFStationTabWQI site_no={siteId} asOf={asOf} />}
        {activeTab === 'health'   && <HFStationTabHealth site_no={siteId} />}
        {activeTab === 'forecast' && <HFStationTabForecast site_no={siteId} asOf={asOf} />}
      </div>
    </div>
  );
}

window.HiFiPageStation = HiFiPageStation;
