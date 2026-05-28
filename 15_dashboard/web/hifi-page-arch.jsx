// hifi-page-arch.jsx — Sistem Mimarisi sayfası
// Veri akışı diyagramı + 15-klasör yapısı + API endpoint mockup + latency tablo

// ── Hero / explainer ────────────────────────────────────────────
function HFArchHero() {
  return (
    <div style={{ background: hf.card, borderBottom: `1px solid ${hf.border}`, padding: '24px 24px' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', background: hf.panel, borderRadius: 3, fontSize: 10, fontWeight: 700, color: hf.text2, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
        Sistem Mimarisi · backend → frontend
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, marginTop: 10, letterSpacing: '-0.01em', color: hf.ink }}>
        Ham USGS API çağrısından operatör dashboard'una — uçtan uca veri akışı
      </div>
      <div style={{ fontSize: 12.5, color: hf.text2, marginTop: 6, lineHeight: 1.55, maxWidth: 920 }}>
        Pipeline 15 klasöre bölünmüş Jupyter notebook'lardan oluşuyor; <code style={{ fontFamily: '"JetBrains Mono", monospace', background: hf.panel, padding: '1px 6px', borderRadius: 2 }}>config.py</code> tek kaynak.
        Üretim sürümü FastAPI ile parquet cache üzerinde serve edilir — dashboard hafif REST çağrılarıyla beslenir.
      </div>
    </div>
  );
}

// ── Data flow diagram (horizontal pipeline) ─────────────────────
function HFDataFlow() {
  const layers = [
    {
      stage: 'Kaynak', accent: hf.blue500,
      items: [
        { name: 'USGS NWIS', sub: '15-dk IV · 12 param', tech: 'HTTPS · RDB' },
        { name: 'NASA POWER', sub: 'günlük weather', tech: 'JSON' },
        { name: 'EPA ECHO', sub: 'NPDES permits', tech: 'REST' },
        { name: 'EPA TRI', sub: 'yıllık salımlar', tech: 'JSON' },
        { name: 'USGS WQP', sub: 'lab metaller', tech: 'REST' },
      ],
    },
    {
      stage: 'Ingest', accent: hf.xgboost,
      items: [
        { name: 'fetch_with_retry', sub: 'exp backoff + bisect', tech: 'requests' },
        { name: 'Validate', sub: 'QC flag (5×)', tech: 'pandas' },
        { name: 'Parquet cache', sub: 'data/raw/', tech: 'pyarrow' },
      ],
    },
    {
      stage: 'Process', accent: hf.lstm,
      items: [
        { name: 'Gap-fill + clean', sub: '03_water_quality', tech: 'pandas' },
        { name: 'WQI hesabı', sub: 'EPA ambient', tech: 'numpy' },
        { name: 'Unified daily', sub: '6 kaynak · 37k satır', tech: 'pandas' },
      ],
    },
    {
      stage: 'ML', accent: hf.warning,
      items: [
        { name: 'Anomaly (3×)', sub: 'RZ · IF · Mahalanobis', tech: 'sklearn' },
        { name: 'Cause (11 cat)', sub: 'kural zinciri', tech: 'pandas' },
        { name: 'Forecast (4×)', sub: 'SARIMA·LSTM·XGB·Prophet', tech: 'pmdarima·torch' },
        { name: 'Alarm composite', sub: '0-100 skor', tech: 'numpy' },
      ],
    },
    {
      stage: 'Serve', accent: hf.hHealthy,
      items: [
        { name: 'FastAPI', sub: 'REST endpoint\'leri', tech: 'uvicorn' },
        { name: 'Parquet okuyucu', sub: '~120ms p95', tech: 'pyarrow' },
        { name: 'Redis cache', sub: 'invalidate: 15dk', tech: 'redis-py' },
      ],
    },
    {
      stage: 'UI', accent: hf.alert,
      items: [
        { name: 'React 18', sub: 'Vite · TS', tech: 'React' },
        { name: 'Tailwind', sub: 'design tokens', tech: 'CSS' },
        { name: 'Leaflet', sub: 'OSM tile', tech: 'JS' },
        { name: 'TanStack Query', sub: 'auto-refresh 60s', tech: 'JS' },
      ],
    },
  ];
  return (
    <div style={{
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 6, padding: '14px 14px 18px',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: hf.ink }}>Veri akış diyagramı</span>
        <span style={{ fontSize: 10.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          6 katman · 21 modül · uçtan uca &lt;3dk
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 0, alignItems: 'stretch', position: 'relative' }}>
        {layers.map((layer, li) => (
          <React.Fragment key={li}>
            <div style={{
              padding: '0 6px', position: 'relative', display: 'flex', flexDirection: 'column',
            }}>
              {/* Stage label */}
              <div style={{
                padding: '4px 10px', background: layer.accent, color: '#fff', borderRadius: 4,
                fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, fontWeight: 700,
                letterSpacing: '0.04em', textTransform: 'uppercase', textAlign: 'center', marginBottom: 8,
              }}>{li + 1}. {layer.stage}</div>
              {/* Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
                {layer.items.map((item, ii) => (
                  <div key={ii} style={{
                    background: hf.bg, border: `1px solid ${hf.border}`, borderRadius: 3,
                    padding: '7px 9px', borderLeft: `3px solid ${layer.accent}`,
                  }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: hf.ink, lineHeight: 1.2 }}>{item.name}</div>
                    <div style={{ fontSize: 9.5, color: hf.text2, marginTop: 2 }}>{item.sub}</div>
                    <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, color: hf.text3, marginTop: 2 }}>{item.tech}</div>
                  </div>
                ))}
              </div>
            </div>
            {/* Arrow between */}
            {li < layers.length - 1 && (
              <div style={{
                position: 'absolute', left: `${((li + 1) / layers.length) * 100}%`, top: 18,
                transform: 'translateX(-50%)', zIndex: 1, pointerEvents: 'none',
                color: hf.text3, fontSize: 16, fontWeight: 200,
              }}>→</div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// ── Folder structure visual ────────────────────────────────────
function HFFolderStructure() {
  const folders = [
    { num: '01', name: 'sensor_discovery',  desc: 'USGS gauge keşif + chain build',         outputs: '01_station_discovery · 02_chain_review' },
    { num: '02', name: 'candidate_fetch',   desc: '10-yr IV · 26 ist. · final select',      outputs: 'config.SELECTED_STATIONS yazılır' },
    { num: '03', name: 'water_quality',     desc: 'QC validate · gap-fill · WQI',           outputs: '_iv_clean.parquet · _iv_wqi.parquet' },
    { num: '04', name: 'weather',           desc: 'NASA POWER · 5 türetilmiş feature',      outputs: 'precip_30d · temp_anomaly · snow_melt' },
    { num: '05', name: 'discharge',         desc: 'USGS debi · travel time · cascade lag',  outputs: 'ccf · cumulative travel km' },
    { num: '06', name: 'air_quality',       desc: 'EPA AQS · PM2.5 + ozon',                  outputs: 'daily AQI · station-nearest' },
    { num: '07', name: 'pollution_sources', desc: 'NPDES + Superfund + TRI + DFR',           outputs: 'compliance_quarter · facility_facts' },
    { num: '08', name: 'water_samples',     desc: 'USGS WQP · lab metaller (Zn·Pb·As)',     outputs: 'CCC exceedances · censoring filter' },
    { num: '09', name: 'eda',               desc: 'Unified daily · CCF · event studies',    outputs: 'unified.parquet · rolling corr' },
    { num: '10', name: 'anomaly_detection', desc: 'RZ + IF + Mahalanobis + validation',     outputs: 'method_comparison.parquet' },
    { num: '11', name: 'cause_analysis',    desc: 'Hiyerarşik 11 kategori · attribution',   outputs: 'cause_attribution_v2.parquet' },
    { num: '12', name: 'sensor_health',     desc: 'Flag + drift + noise + consistency',     outputs: 'sensor_health_score.parquet' },
    { num: '13', name: 'forecasting',       desc: 'SARIMA + Prophet + XGB + LSTM + meta',   outputs: 'best_model_lookup · ensemble' },
    { num: '14', name: 'early_warning',     desc: 'Composite + cascade + preemptive',       outputs: 'final_alarm_timeline.parquet' },
    { num: '15', name: 'dashboard',         desc: 'FastAPI + React · production target',    outputs: '(planlanan)' },
  ];
  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>15-klasör pipeline yapısı</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· config.py tek kaynak · klasör tamamlanma prensibi</span>
        <span style={{ marginLeft: 'auto', fontSize: 10.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          {(function() {
            const s = (window.WQ && window.WQ.metrics && window.WQ.metrics.structural) || {};
            const nb = s.n_notebooks || 55;
            const pq = s.n_processed_parquet || 120;
            const viz = s.n_viz_png || 158;
            return `${nb} notebook · ${pq} parquet · ${viz} viz PNG`;
          })()}
        </span>
      </div>
      <div style={{ padding: 14, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {folders.map((f) => (
          <div key={f.num} style={{
            background: hf.bg, border: `1px solid ${hf.border}`, borderRadius: 3,
            padding: '8px 10px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{
                fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 700,
                padding: '1px 6px', background: hf.ink, color: hf.card, borderRadius: 2,
              }}>{f.num}</span>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600, color: hf.ink }}>{f.name}/</span>
            </div>
            <div style={{ fontSize: 10.5, color: hf.text2, marginTop: 4, lineHeight: 1.35 }}>{f.desc}</div>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9, color: hf.text3, marginTop: 4 }}>
              ↳ {f.outputs}
            </div>
          </div>
        ))}
      </div>
    </HFCard>
  );
}

// ── API endpoint mockup ────────────────────────────────────────
function HFAPIEndpoints() {
  const endpoints = [
    { method: 'GET',  path: '/api/stations',                     desc: '9 zincir istasyonu · metadata',                  src: 'config.SELECTED_STATIONS', returns: '{ code, name, lat, lon, type, ... }[]' },
    { method: 'GET',  path: '/api/stations/{code}/timeseries',   desc: 'IV zaman serisi · param × pencere',              src: '_iv_clean.parquet',         returns: '{ ts, Cond_uScm, pH, Temp_C, ... }[]' },
    { method: 'GET',  path: '/api/stations/{code}/wqi',          desc: 'WQI günlük + kategori',                          src: '_iv_wqi.parquet',           returns: '{ date, WQI, category, n_params }[]' },
    { method: 'GET',  path: '/api/alarms/active',                desc: 'Şu an aktif alarmlar · composite + sebep',       src: 'final_alarm_timeline',     returns: '{ station, level, score, cause, ts }[]' },
    { method: 'GET',  path: '/api/alarms/history',               desc: `${(((window.WQ && window.WQ.summary && window.WQ.summary.total_alarms) || 0)).toLocaleString('tr-TR')} alarm geçmiş · filtreli`, src: 'final_alarm_timeline',     returns: '{ ...alarm, lead_time_h }[]' },
    { method: 'GET',  path: '/api/cascade/{station}',            desc: 'Travel-time penceresi · downstream istasyon',   src: '05_discharge ccf',         returns: '{ to_station, lag_h, window: [lo,hi] }[]' },
    { method: 'GET',  path: '/api/forecast/{code}/{target}',     desc: 'Per-horizon en iyi model tahmini',               src: 'best_model_lookup',         returns: '{ horizon, model, pred, ci_low, ci_high }[]' },
    { method: 'GET',  path: '/api/sensors/health',               desc: '39 sensör composite + bileşen skoru',            src: 'sensor_health_score',      returns: '{ station, param, score, class, components }[]' },
    { method: 'GET',  path: '/api/pollution',                    desc: 'NPDES + Superfund + TRI · ±50km filtre',          src: '07_pollution_sources',     returns: '{ type, name, ll, compliance, ... }[]' },
    { method: 'POST', path: '/api/alarms/{id}/acknowledge',      desc: 'Operatör onayı · audit trail',                    src: 'mutation',                  returns: '{ ok, ack_by, ack_ts }' },
  ];
  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>REST API endpoint planı</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· FastAPI · OpenAPI 3.1 · auto-docs /docs</span>
        <span style={{ marginLeft: 'auto', padding: '2px 8px', background: hf.panel, borderRadius: 2, fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.text2 }}>
          v0.1 · planlanan
        </span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr style={{ background: hf.panel, borderBottom: `1px solid ${hf.border}` }}>
            <th style={{ padding: '6px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', width: 60 }}>Yöntem</th>
            <th style={{ padding: '6px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Path</th>
            <th style={{ padding: '6px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Açıklama</th>
            <th style={{ padding: '6px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Veri kaynağı</th>
          </tr>
        </thead>
        <tbody>
          {endpoints.map((e, i) => {
            const methodColor = e.method === 'GET' ? hf.blue500 : e.method === 'POST' ? hf.hHealthy : hf.warning;
            return (
              <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
                <td style={{ padding: '7px 12px' }}>
                  <span style={{
                    padding: '1px 7px', background: methodColor, color: '#fff', borderRadius: 3,
                    fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, fontWeight: 700,
                  }}>{e.method}</span>
                </td>
                <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{e.path}</td>
                <td style={{ padding: '7px 12px', color: hf.text2 }}>{e.desc}</td>
                <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.text3 }}>{e.src}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </HFCard>
  );
}

// ── Performance / cache table ──────────────────────────────────
function HFPerformanceTable() {
  const rows = [
    { layer: 'Raw IV fetch (USGS)',     latency: '~2-5s/ist', cache: 'parquet · cold', refresh: '15dk',         note: 'fetch_with_retry · 503 bisection' },
    { layer: 'Process pipeline',        latency: '~8s/9 ist', cache: 'parquet · warm', refresh: 'gece (cron)',   note: 'gap-fill + WQI · idempotent' },
    { layer: 'Anomaly + cause',         latency: '~3s/gün',   cache: 'parquet',         refresh: 'gece',          note: 'rolling 30g re-eval' },
    { layer: 'Forecast (best per cell)',latency: '~12s/ist',  cache: 'parquet',         refresh: 'günlük',        note: 'SARIMA Kalman + LSTM batch' },
    { layer: 'FastAPI read (parquet)',  latency: '~120ms p95',cache: 'Redis · 15dk',    refresh: 'on miss',       note: '6 endpoint · pyarrow zero-copy' },
    { layer: 'Dashboard render',        latency: '~280ms LCP',cache: 'TanStack',        refresh: '60s auto',      note: 'Vite + React 18 + chunked' },
    { layer: 'Leaflet harita',          latency: '~400ms',     cache: 'tile CDN',       refresh: 'sayfa geçişi',  note: 'Esri Topo · zoom 8-14' },
  ];
  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 14 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Performans + cache stratejisi</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· hedef: dashboard ilk yükleme &lt;500ms · veri tazeliği 15dk</span>
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
        <thead>
          <tr style={{ background: hf.panel, borderBottom: `1px solid ${hf.border}` }}>
            {['Katman', 'Latency', 'Cache', 'Refresh', 'Not'].map(h => (
              <th key={h} style={{ padding: '6px 12px', textAlign: 'left', fontSize: 10, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
              <td style={{ padding: '7px 12px', color: hf.ink, fontWeight: 500 }}>{r.layer}</td>
              <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{r.latency}</td>
              <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.text2 }}>{r.cache}</td>
              <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.text2 }}>{r.refresh}</td>
              <td style={{ padding: '7px 12px', fontSize: 10.5, color: hf.text3 }}>{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </HFCard>
  );
}

// ── Implementation roadmap ─────────────────────────────────────
function HFImplementationNotes() {
  const phases = [
    { n: '1', title: 'Backend tabakası', dur: '1 hf', tasks: ['FastAPI iskele + uvicorn', 'Mevcut parquet\'leri okuma katmanı', '6 GET endpoint', 'OpenAPI auto-docs'] },
    { n: '2', title: 'Cache + auth',     dur: '1 hf', tasks: ['Redis cache layer', 'API key auth', 'Rate limiting (slowapi)', 'Audit log middleware'] },
    { n: '3', title: 'Frontend iskele',  dur: '1 hf', tasks: ['Vite + React + TS', 'Tailwind + design tokens', 'TanStack Query setup', 'Leaflet entegrasyon'] },
    { n: '4', title: 'Sayfa entegrasyonu', dur: '2 hf', tasks: ['Ana ekran + alarmlar', 'İstasyon detayı (4 tab)', 'Olay arşivi + Gold King', 'Compare + Method'] },
    { n: '5', title: 'Prod hazırlık',    dur: '1 hf', tasks: ['Docker compose', 'CI/CD (GitHub Actions)', 'Sentry + log shipping', 'Yük testi (locust)'] },
  ];
  return (
    <HFCard padded={false}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}`, display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Implementasyon yol haritası</span>
        <span style={{ fontSize: 11, color: hf.text3 }}>· 6 hafta · "eğer canlıya alınırsa"</span>
      </div>
      <div style={{ padding: 14, display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
        {phases.map((p, i) => (
          <div key={i} style={{ background: hf.bg, border: `1px solid ${hf.border}`, borderRadius: 4, padding: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{
                width: 18, height: 18, background: hf.ink, color: hf.card, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 700,
              }}>{p.n}</span>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>{p.title}</span>
              <span style={{ marginLeft: 'auto', padding: '1px 5px', background: hf.panel, borderRadius: 2, fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, color: hf.text3 }}>{p.dur}</span>
            </div>
            <ul style={{ margin: '8px 0 0 0', padding: '0 0 0 14px', display: 'flex', flexDirection: 'column', gap: 3 }}>
              {p.tasks.map((t, ti) => (
                <li key={ti} style={{ fontSize: 10.5, color: hf.text2, lineHeight: 1.4 }}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </HFCard>
  );
}

function HiFiPageArch() {
  const W = 1440, H = 940, P = 16;
  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink, overflow: 'auto' }}>
      <HFTopBar breadcrumb={
        <>
          <span style={{ color: hf.text3 }}>Geliştirici</span>
          <span style={{ color: hf.text3 }}>/</span>
          <span style={{ color: hf.ink, fontWeight: 600 }}>Sistem Mimarisi</span>
        </>
      } />
      <HFArchHero />
      <div style={{ padding: P, display: 'flex', flexDirection: 'column', gap: P }}>
        <HFDataFlow />
        <HFFolderStructure />
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: P }}>
          <HFAPIEndpoints />
          <HFPerformanceTable />
        </div>
        <HFImplementationNotes />
      </div>
    </div>
  );
}

window.HiFiPageArch = HiFiPageArch;
