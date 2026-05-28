// hifi-page-method.jsx — Sayfa 4: Sistem & Metodoloji
// Üst: pipeline diyagramı (7 aşama)
// Alt: 2×2 grid (anomali metodları, 11 sebep, model perf heatmap, eşik tablosu)
// En alt: "Bilinen sınırlar" akordion

const PIPELINE = [
  { id: 'sensors',  num: 1, title: 'USGS Sensörler',        sub: '9 ist · 12 param · 15-dk IV',  ph: 'Faz 02-03' },
  { id: 'valid',    num: 2, title: 'Validasyon',             sub: '5 QC flag · gap-fill ≤4h',      ph: 'Faz 03' },
  { id: 'wqi',      num: 3, title: 'WQI Hesabı',             sub: 'Weighted arithmetic · EPA',     ph: 'Faz 03' },
  { id: 'anomaly',  num: 4, title: 'Anomali (3 yöntem)',     sub: 'Robust-Z · IF · Mahalanobis',   ph: 'Faz 10' },
  { id: 'cause',    num: 5, title: 'Sebep Atribüsyonu',      sub: '11 kategori · hiyerarşik',       ph: 'Faz 11' },
  { id: 'health',   num: 6, title: 'Sağlık + Tahmin',         sub: '5 sınıf · 4 model · MC CI',     ph: 'Faz 12-13' },
  { id: 'alarm',    num: 7, title: 'Alarm Motoru',            sub: 'composite · 4 seviye · kaskad',  ph: 'Faz 14' },
];

// ── Pipeline row ──────────────────────────────────────────────
function HFPipelineRow({ selectedId, setSelected }) {
  return (
    <div style={{
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5,
      padding: '14px 18px',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: hf.ink }}>ML Pipeline</div>
          <div style={{ fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', marginTop: 1 }}>
            7 aşama · ham sensör → {(((window.WQ && window.WQ.summary && window.WQ.summary.total_alarms) || 0)).toLocaleString('tr-TR')} alarm · &lt;3dk uçtan uca
          </div>
        </div>
        <div style={{ fontSize: 10.5, color: hf.text3, fontStyle: 'italic' }}>
          Bir aşamayı seç → aşağıda detaylar
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0 }}>
        {PIPELINE.map((s, i) => (
          <React.Fragment key={s.id}>
            <div onClick={() => setSelected(s.id)} style={{
              flex: 1, padding: '10px 12px', cursor: 'pointer',
              border: `1.5px solid ${selectedId === s.id ? hf.ink : hf.border}`,
              borderRadius: 4, background: selectedId === s.id ? hf.panel : hf.card,
              boxShadow: selectedId === s.id ? '0 1px 3px rgba(17,24,39,0.06)' : 'none',
              position: 'relative',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{
                  width: 18, height: 18, background: selectedId === s.id ? hf.ink : hf.panel,
                  color: selectedId === s.id ? hf.card : hf.text2, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 700,
                }}>{s.num}</span>
                <span style={{ fontSize: 9, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{s.ph}</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 600, marginTop: 6, color: hf.ink, lineHeight: 1.2 }}>{s.title}</div>
              <div style={{ fontSize: 10, color: hf.text3, marginTop: 3, lineHeight: 1.3 }}>{s.sub}</div>
            </div>
            {i < PIPELINE.length - 1 && (
              <div style={{ display: 'flex', alignItems: 'center', padding: '0 4px', color: hf.text3, fontSize: 14 }}>→</div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

// ── Viz 1: Anomali yöntem karşılaştırma (recall on 10 GT events) ──
// Sayılar /api/validation-summary'den canlı çekilir (window.WQ.validationSummary).
// API yoksa fallback statik liste kullanılır (geriye uyumluluk).
function HFViz_Anomaly() {
  const _palette = { 'Robust-Z': hf.hHealthy, 'Mahalanobis': hf.blue500, 'Isolation Forest': hf.failed, 'Iso. Forest': hf.failed, 'STL Residual': hf.suspect, 'Autoencoder': hf.degraded };
  const vs = (window.WQ && window.WQ.validationSummary) || null;
  let methods;
  if (vs && vs.anomaly_methods && vs.anomaly_methods.length) {
    const top = Math.max.apply(null, vs.anomaly_methods.map(function(m) { return m.recall_pct || 0; }));
    methods = vs.anomaly_methods.map(function(m) {
      return {
        name: m.method,
        recall: m.recall_pct || 0,
        fp: 0, // FP per-method ham çıkıyor; precision_fp tier-bazında, method'da yok
        primary: (m.recall_pct || 0) === top,
        color: _palette[m.method] || hf.text3,
      };
    });
  } else {
    methods = [
      { name: 'Robust-Z',     recall: 70.7, fp: 2.67, primary: true,  color: hf.hHealthy },
      { name: 'Mahalanobis',  recall: 50.0, fp: 4.2,  primary: false, color: hf.blue500 },
      { name: 'Iso. Forest',  recall: 0.0,  fp: 1.0,  primary: false, color: hf.failed   },
    ];
  }
  return (
    <HFCard>
      <HFPanelHeader title="Anomali yöntem karşılaştırması" sub="10 GT olay · recall %" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {methods.map((m, i) => (
          <div key={i}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginBottom: 3 }}>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600, color: hf.ink }}>{m.name}</span>
              {m.primary && (
                <span style={{
                  padding: '1px 6px', background: hf.ink, color: hf.card, borderRadius: 3,
                  fontSize: 9, fontWeight: 700, letterSpacing: '0.04em',
                }}>BİRİNCİL</span>
              )}
              <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5, color: hf.text2 }}>
                recall <b style={{ color: hf.ink }}>{m.recall.toFixed(1)}%</b>
                <span style={{ marginLeft: 8, color: hf.text3 }}>FP <b style={{ color: hf.ink }}>{m.fp.toFixed(1)}%</b></span>
              </span>
            </div>
            <div style={{ height: 14, background: hf.panel, borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
              <div style={{
                width: `${m.recall}%`, height: '100%', background: m.color, borderRadius: '2px 0 0 2px',
                transition: 'width 0.3s ease',
              }} />
              {/* Ground truth target line at 100% */}
              <span style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 1, background: hf.text3 }} />
            </div>
          </div>
        ))}
      </div>
      <div style={{
        marginTop: 10, padding: '7px 9px', background: hf.panel, borderRadius: 3,
        fontSize: 10.5, color: hf.text2, lineHeight: 1.45,
      }}>
        <b style={{ color: hf.ink }}>Bulgu:</b> IF recall=0 — 10 GT event'in çoğu storm cluster (rare extreme değil).
        Robust-Z birincil, IF düşük ağırlıkta tamamlayıcı (drift / novel pattern).
      </div>
    </HFCard>
  );
}

// ── Viz 2: Sebep dağılımı (stacked bar) ────────────────────────
// Sayılar /api/cause-summary'den canlı çekilir (window.WQ.causeSummary.all_alarm_days).
function HFViz_Causes() {
  const _causeColor = {
    storm: hf.warning, snowmelt: hf.blue500, point_source: hf.alert,
    drought: hf.degraded, compliance_concern: hf.suspect, compliance: hf.suspect,
    lab_confirmed: hf.failed, sensor_drift: '#8B8680', industrial_release: '#9A3412',
    algal_bloom: '#15803D', freezing_breakup: '#0E7E7E', chronic_impaired: '#7C2D12',
    unknown: hf.text3, '(none)': hf.text3,
  };
  const cs = (window.WQ && window.WQ.causeSummary) || null;
  let causes;
  if (cs && cs.all_alarm_days && cs.all_alarm_days.length) {
    causes = cs.all_alarm_days
      .filter(function(r) { return r.cause !== '(none)'; })
      .map(function(r) { return { name: r.cause, n: r.count, color: _causeColor[r.cause] || hf.text3 }; });
  } else {
    causes = [
      { name: 'storm',              n: 1605, color: hf.warning },
      { name: 'snowmelt',           n: 1186, color: hf.blue500 },
      { name: 'point_source',       n: 588,  color: hf.alert },
      { name: 'drought',            n: 446,  color: hf.degraded },
      { name: 'compliance',         n: 346,  color: hf.suspect },
      { name: 'lab_confirmed',      n: 247,  color: hf.failed },
      { name: 'sensor_drift',       n: 198,  color: '#8B8680' },
      { name: 'industrial_release', n: 109,  color: '#9A3412' },
      { name: 'algal_bloom',        n: 84,   color: '#15803D' },
      { name: 'freezing_breakup',   n: 63,   color: '#0E7E7E' },
      { name: 'unknown',            n: 68,   color: hf.text3 },
    ];
  }
  const total = causes.reduce((a, c) => a + c.n, 0);
  return (
    <HFCard>
      <HFPanelHeader title={`${causes.length} sebep dağılımı`} sub={`${tr(total)} alarm · CAUSE_ORDER hiyerarşisi`} />
      {/* Stacked bar */}
      <div style={{ display: 'flex', height: 22, borderRadius: 3, overflow: 'hidden', marginBottom: 10 }}>
        {causes.map((c, i) => (
          <div key={i} style={{
            flex: c.n, background: c.color,
            borderRight: i < causes.length - 1 ? '1px solid #fff' : 'none',
            position: 'relative',
          }} title={`${c.name}: ${c.n}`}>
            {(c.n / total) > 0.05 && (
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: '"JetBrains Mono", monospace', fontSize: 9, fontWeight: 700,
                color: '#fff', textShadow: '0 0 2px rgba(0,0,0,.3)',
              }}>{Math.round((c.n / total) * 100)}%</div>
            )}
          </div>
        ))}
      </div>
      {/* Legend grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px 12px' }}>
        {causes.map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5 }}>
            <span style={{ width: 10, height: 10, background: c.color, borderRadius: 2 }} />
            <span style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{c.name}</span>
            <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{c.n}</span>
          </div>
        ))}
      </div>
    </HFCard>
  );
}

// ── Viz 3: Model performans heatmap (model × target × horizon) ────
// Sayılar /api/model-performance'tan canlı çekilir (lazy: ilk render'da fetch).
// API yoksa fallback statik tablo gösterilir.
function HFViz_Models() {
  const models = ['SARIMA', 'Prophet', 'XGBoost', 'LSTM'];
  const _fallback = {
    WQI: {
      't+1': { SARIMA: 5.62,  Prophet: 7.21,  XGBoost: 6.94,  LSTM: 7.85 },
      't+3': { SARIMA: 12.85, Prophet: 11.92, XGBoost: 11.4,  LSTM: 10.38 },
      't+7': { SARIMA: 15.41, Prophet: 14.62, XGBoost: 13.21, LSTM: 12.04 },
    },
    Cond: {
      't+1': { SARIMA: 18.4,  Prophet: 21.5,  XGBoost: 13.20, LSTM: 15.84 },
      't+3': { SARIMA: 38.7,  Prophet: 40.2,  XGBoost: 31.31, LSTM: 35.8 },
      't+7': { SARIMA: 58.2,  Prophet: 60.1,  XGBoost: 49.3,  LSTM: 46.77 },
    },
    Flow: {
      't+1': { SARIMA: 45.14, Prophet: 56.2,  XGBoost: 52.8,  LSTM: 58.4 },
      't+3': { SARIMA: 105.82, Prophet: 130.5, XGBoost: 118.4, LSTM: 122.8 },
      't+7': { SARIMA: 156.47, Prophet: 195.2, XGBoost: 180.6, LSTM: 192.1 },
    },
  };
  const _targetMap = { WQI_mean: 'WQI', Cond_uScm_mean: 'Cond', Flow_cfs_mean: 'Flow' };
  const _modelMap = { sarima: 'SARIMA', prophet: 'Prophet', xgboost: 'XGBoost', lstm: 'LSTM' };

  const [data, setData] = React.useState(_fallback);
  React.useEffect(function() {
    if (!(window.WQ && window.WQ.modelPerf)) return;
    window.WQ.modelPerf().then(function(rows) {
      // Sadece val split (alarm motoru val-MAE seçer). Boşsa fallback'i koru.
      const out = { WQI: {}, Cond: {}, Flow: {} };
      let n = 0;
      rows.forEach(function(r) {
        if (r.split !== 'val' || r.mae == null) return;
        const t = _targetMap[r.target]; const m = _modelMap[r.model];
        if (!t || !m) return;
        const h = 't+' + r.horizon;
        out[t][h] = out[t][h] || {};
        out[t][h][m] = r.mae;
        n++;
      });
      if (n > 0) setData(out);
    }).catch(function() { /* fallback kalır */ });
  }, []);
  // Eksik hücreyi fallback'ten doldur (val seti bazı kombinasyonlarda eksik olabilir)
  function getMAE(target, h, m) {
    if (data && data[target] && data[target][h] && data[target][h][m] != null) return data[target][h][m];
    return _fallback[target][h][m];
  }
  // Find best (min) for each (target, horizon)
  const bestKey = (target, h) => {
    let bestM = null, bestV = Infinity;
    models.forEach(m => { if (data[target][h][m] < bestV) { bestV = data[target][h][m]; bestM = m; } });
    return bestM;
  };
  // Normalize per (target, horizon) for color scale (0..1)
  const targets = ['WQI', 'Cond', 'Flow'];
  const horizons = ['t+1', 't+3', 't+7'];

  function cellColor(target, h, m) {
    const vals = models.map(m2 => data[target][h][m2]);
    const min = Math.min(...vals), max = Math.max(...vals);
    const v = data[target][h][m];
    const norm = (v - min) / (max - min || 1);
    // Lerp green→amber→red (subtle)
    const colors = ['#E5F3DD', '#FAEDD0', '#FBE0C7', '#F7CCC0', '#F0AFA5'];
    return colors[Math.round(norm * (colors.length - 1))];
  }
  function cellTextColor(target, h, m) {
    return bestKey(target, h) === m ? hf.ink : hf.text2;
  }

  return (
    <HFCard>
      <HFPanelHeader title="Model performansı" sub={`val MAE · ${models.length} model × ${Object.keys(data).length} hedef × 3 horizon`} />
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 1, fontSize: 10.5 }}>
        <thead>
          <tr>
            <th style={{ width: 60 }}></th>
            <th style={{ width: 36 }}></th>
            {models.map(m => (
              <th key={m} style={{
                padding: '4px 0', fontSize: 10, color: hf.text2, fontWeight: 600,
                fontFamily: '"JetBrains Mono", monospace',
              }}>{m}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {targets.map((target, ti) => (
            horizons.map((h, hi) => (
              <tr key={`${target}-${h}`}>
                {hi === 0 && (
                  <td rowSpan="3" style={{
                    padding: '0 6px', fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 700,
                    color: hf.ink, textAlign: 'right', borderRight: `1px solid ${hf.border}`,
                  }}>{target}</td>
                )}
                <td style={{
                  padding: '4px 6px', fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 600,
                  color: hf.text3, textAlign: 'center',
                }}>{h}</td>
                {models.map(m => {
                  const isBest = bestKey(target, h) === m;
                  return (
                    <td key={m} style={{
                      padding: '5px 4px', textAlign: 'center',
                      background: cellColor(target, h, m),
                      border: isBest ? `2px solid ${hf.ink}` : `1px solid ${hf.rule}`,
                      borderRadius: 2,
                      color: cellTextColor(target, h, m),
                      fontFamily: '"JetBrains Mono", monospace',
                      fontWeight: isBest ? 700 : 500,
                      fontSize: 10.5,
                    }}>
                      {data[target][h][m] >= 100 ? Math.round(data[target][h][m]) : data[target][h][m].toFixed(2)}
                    </td>
                  );
                })}
              </tr>
            ))
          ))}
        </tbody>
      </table>
      <div style={{ marginTop: 8, fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
        <span style={{ display: 'inline-block', width: 10, height: 10, border: `2px solid ${hf.ink}`, marginRight: 4, verticalAlign: 'middle' }} /> per-horizon en iyi model — alarm motoru bunu kullanır
      </div>
      <div style={{
        marginTop: 8, padding: '7px 9px', background: hf.panel, borderRadius: 3,
        fontSize: 10.5, color: hf.text2, lineHeight: 1.45,
      }}>
        <b style={{ color: hf.ink }}>Şaşırtıcı:</b> naif ensemble (val-MAE ters ağırlık) 9/9 hücrede kayıp verdi.
        Stacked regression alternatif olarak değerlendiriliyor.
      </div>
    </HFCard>
  );
}

// ── Viz 4: Eşik tablosu (canlı slider) ─────────────────────────
function HFViz_Thresholds({ thresholds }) {
  const t = thresholds || { watch: 30, warning: 50, alert: 70, emergency: 85 };
  const ranges = [
    { lvl: 'none',      lo: 0,           hi: t.watch,     desc: 'sapma yok' },
    { lvl: 'watch',     lo: t.watch,     hi: t.warning,   desc: 'hafif sapma · operatör görür' },
    { lvl: 'warning',   lo: t.warning,   hi: t.alert,     desc: 'anomali + sebep onaylı' },
    { lvl: 'alert',     lo: t.alert,     hi: t.emergency, desc: 'çoklu sinyal · WQI bozuk' },
    { lvl: 'emergency', lo: t.emergency, hi: 100,         desc: 'lab/compliance + WQI Olay' },
  ];
  return (
    <HFCard>
      <HFPanelHeader title="Alarm eşik tablosu" sub="composite skor (0–100) → 4 seviye · tweakable" />
      {/* Visual range bar */}
      <div style={{ position: 'relative', height: 28, marginBottom: 14, marginTop: 4 }}>
        <div style={{ display: 'flex', height: 22, borderRadius: 3, overflow: 'hidden', border: `1px solid ${hf.border}` }}>
          {ranges.map((r, i) => (
            <div key={i} style={{
              flex: r.hi - r.lo, background: SEV[r.lvl].color,
              opacity: r.lvl === 'none' ? 0.4 : 1,
              borderRight: i < ranges.length - 1 ? '1px solid #fff' : 'none',
            }} />
          ))}
        </div>
        {/* Scale ticks */}
        {[0, 25, 50, 75, 100].map(v => (
          <div key={v} style={{
            position: 'absolute', left: `${v}%`, top: 22, transform: 'translateX(-50%)',
            fontFamily: '"JetBrains Mono", monospace', fontSize: 8.5, color: hf.text3,
          }}>{v}</div>
        ))}
      </div>
      {/* Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 10.5 }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${hf.border}` }}>
            <th style={{ textAlign: 'left', padding: '4px 6px', fontSize: 9.5, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Seviye</th>
            <th style={{ textAlign: 'left', padding: '4px 6px', fontSize: 9.5, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Skor</th>
            <th style={{ textAlign: 'left', padding: '4px 6px', fontSize: 9.5, color: hf.text3, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Davranış</th>
          </tr>
        </thead>
        <tbody>
          {ranges.map((r, i) => (
            <tr key={i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
              <td style={{ padding: '5px 6px' }}>
                <HFSeverityChip level={r.lvl} compact />
              </td>
              <td style={{ padding: '5px 6px', fontFamily: '"JetBrains Mono", monospace', fontWeight: 700, color: hf.ink }}>
                {r.lo}–{r.hi}
              </td>
              <td style={{ padding: '5px 6px', color: hf.text2 }}>{r.desc}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{
        marginTop: 8, padding: '6px 9px', background: hf.panel, borderRadius: 3,
        fontSize: 10, color: hf.text2,
      }}>
        Tweaks panelinden eşikleri canlı kaydırabilirsin · ilk çalıştırmada Alarm=1 gün çıkınca eşikler 10p aşağı çekildi
      </div>
    </HFCard>
  );
}

// ── Bilinen sınırlar akordion ──────────────────────────────────
function HFKnownLimits() {
  const limits = [
    { sev: 'alert',   key: 'Cond_uScm NaN >%69',           detail: 'Lab kalibrasyon eksik · forecasting değeri sınırlı', src: 'config.SELECTED_STATIONS · 03_water_quality' },
    { sev: 'warning', key: 'Validation: 2 istasyonla sınırlı', detail: 'GT olayların çoğu Durango + Cedar Hill·daha geniş paydaya WQP doğrulaması gerekli', src: 'Faz 11/02 case studies' },
    { sev: 'warning', key: 'MC Dropout CI kapsama < %95',  detail: 'Küçük test seti + dropout=0.2 zayıf kalibrasyon · temperature scaling önerilir', src: 'Faz 13 LSTM' },
    { sev: 'watch',   key: 'Gold King 2015 tetiklenemedi', detail: 'Faz 8 WQP tarih sınırı + 2015 IV sensör boşluğu · retrospektif rekonstrüksiyon yapılabilir', src: 'Faz 14 validation' },
    { sev: 'watch',   key: 'Naif ensemble kayıp',           detail: '9/9 hücrede val MAE ters ağırlık test\'te kötüledi · per-horizon best-model lookup kullanıldı', src: 'Faz 13/05' },
    { sev: 'watch',   key: 'Sensor health aylık → günlük',   detail: 'Forward-fill ay-içi değişimi yakalamaz · alt-aylık skorlama gelecek iş', src: 'Faz 12' },
  ];
  return (
    <HFCard>
      <HFPanelHeader title="Bilinen sınırlar" sub="6 madde · operasyonel şeffaflık" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
        {limits.map((l, i) => {
          const sev = SEV[l.sev];
          return (
            <div key={i} style={{
              display: 'grid', gridTemplateColumns: '4px 1fr', borderRadius: 3, overflow: 'hidden',
              border: `1px solid ${hf.border}`, background: hf.card,
            }}>
              <div style={{ background: sev.color }} />
              <div style={{ padding: '7px 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    width: 12, height: 12, borderRadius: '50%', background: sev.color,
                    flexShrink: 0,
                  }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: hf.ink, lineHeight: 1.25 }}>{l.key}</span>
                </div>
                <div style={{ fontSize: 10.5, color: hf.text2, marginTop: 3, lineHeight: 1.4 }}>{l.detail}</div>
                <div style={{ fontSize: 9.5, fontFamily: '"JetBrains Mono", monospace', color: hf.text3, marginTop: 4 }}>
                  ↳ {l.src}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </HFCard>
  );
}

// ── Page composer ────────────────────────────────────────────────
function HiFiPageMethod() {
  const W = 1440, H = 940, P = 16;
  const [selected, setSelected] = React.useState('anomaly');
  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink, overflow: 'hidden' }}>
      <HFTopBar activePage="method" breadcrumb={
        <span style={{ color: hf.text3 }}>ML Pipeline · 7 aşama · şeffaflık vitrini</span>
      } />
      {/* Page header */}
      <div style={{
        background: hf.card, borderBottom: `1px solid ${hf.border}`,
        padding: '14px 24px', display: 'flex', alignItems: 'baseline', gap: 18,
      }}>
        <div>
          <div style={{ fontSize: 17, fontWeight: 700, color: hf.ink, letterSpacing: '-0.005em' }}>Sistem & Metodoloji</div>
          <div style={{ fontSize: 12, color: hf.text2, marginTop: 2 }}>
            Ham USGS sensör verisinden alarm üretimine — pipeline'ın her aşaması ve seçim gerekçeleri
          </div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16, fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
          <span>repo: <b style={{ color: hf.ink }}>15 klasör · {(window.WQ && window.WQ.metrics && window.WQ.metrics.structural && window.WQ.metrics.structural.n_notebooks) || 55} notebook</b></span>
          <span>config: <b style={{ color: hf.ink }}>config.py (single source)</b></span>
          <span style={{ padding: '3px 9px', border: `1px solid ${hf.border}`, borderRadius: 3, color: hf.text2 }}>↓ Metodoloji PDF</span>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: P, display: 'flex', flexDirection: 'column', gap: P, height: H - 56 - 56 - P * 2, overflow: 'hidden' }}>
        {/* Pipeline row */}
        <HFPipelineRow selectedId={selected} setSelected={setSelected} />
        {/* 2×2 viz grid */}
        <div style={{
          display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr',
          gap: P, flex: 1, minHeight: 0,
        }}>
          <HFViz_Anomaly />
          <HFViz_Causes />
          <HFViz_Models />
          <HFViz_Thresholds />
        </div>
        {/* Limits */}
        <HFKnownLimits />
      </div>
    </div>
  );
}

window.HiFiPageMethod = HiFiPageMethod;
