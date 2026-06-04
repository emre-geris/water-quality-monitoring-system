// hifi-data.jsx (web/) — GERÇEK veri katmanı (FastAPI /api).
// Tasarım taslağındaki sahte verinin yerini alır; aynı global'leri (POLLUTION_SOURCES,
// GOLD_KING, HF_BUS) tanımlar + window.WQ. loadWQ() önce çağrılır (app.jsx bootstrap),
// globaller dolar, sonra render edilir.

// ── Boş başlangıç (render öncesi loadWQ doldurur) ─────────────────────────
// NOT: STATIONS tasarımda wf-atoms.jsx'te SAHTE tanımlıydı; burada GERÇEK 9 istasyondan
// kurulur. hifi bileşenleri (sağlık heatmap, istasyon kartları) bu global'i okur.
let STATIONS = [];
let POLLUTION_SOURCES = [];
let GOLD_KING = { labSamples: [], timeline: [], whyMissed: [], retroFixes: [], affectedStationIdx: [] };

// İstasyon kısa adları (USGS resmi adlardan türetilmiş, sabit)
const _SHORT = {
  '09358000': 'Silverton', '09359020': 'bl Silverton', '09359500': 'Tacoma',
  '09361500': 'Durango', '09362520': 'bl Durango', '09363500': 'Cedar Hill',
  '09364010': 'Aztec', '09364200': 'Flora Vista', '09364500': 'Farmington',
};
// Pipeline alarm seviyesi → tasarım SEV anahtarı (none/watch/warning/alert/emergency)
const _LVL = { 'Yok': 'none', 'Gözlem': 'watch', 'Uyarı': 'warning', 'Alarm': 'alert', 'Acil Durum': 'emergency' };

// Faz 11 sebep kodu → kısa Türkçe etiket (panellerde okunabilir gösterim)
const CAUSE_TR = {
  lab_confirmed: 'lab onaylı', chronic_impaired: 'kronik bozulma', compliance_concern: 'uyumsuzluk',
  point_source: 'nokta kaynak', snowmelt: 'kar erimesi', storm: 'fırtına',
  industrial_release: 'endüstriyel salım', drought: 'kuraklık', algal_bloom: 'alg patlaması',
  freezing_breakup: 'don/çözülme', sensor_drift: 'sensör kayması', unknown: 'bilinmiyor',
};

// ── Cross-page navigasyon bus (tasarımdaki ile aynı) ──────────────────────
const HF_BUS = {
  onSelect(cb) {
    const h = (e) => cb(e.detail);
    window.addEventListener('hf:select', h);
    return () => window.removeEventListener('hf:select', h);
  },
  select(payload) { window.dispatchEvent(new CustomEvent('hf:select', { detail: payload })); },
};

// ── Global "as-of" zaman store'u (zaman makinesi) ─────────────────────────
// asOf = null → canlı / en güncel gün (arşiv son günü). asOf = 'YYYY-MM-DD' →
// tüm paneller o günü "bugün" kabul eder. Basit pub-sub; React'siz de okunabilir.
const WQ_TIME = {
  _asOf: null,
  _subs: new Set(),
  get() { return this._asOf; },
  set(d) {
    const v = d || null;
    if (v === this._asOf) return;
    this._asOf = v;
    this._subs.forEach((f) => { try { f(v); } catch (e) { /* ignore */ } });
  },
  subscribe(cb) { this._subs.add(cb); return () => this._subs.delete(cb); },
};

// React hook — panel as-of değişince yeniden render olur. [asOf, setAsOf] döner.
function useAsOf() {
  const [asOf, setLocal] = React.useState(WQ_TIME.get());
  React.useEffect(() => WQ_TIME.subscribe(setLocal), []);
  return [asOf, (d) => WQ_TIME.set(d)];
}

// as-of query parçası (boşsa '' → endpoint canlı davranır)
function _asOfQ(asOf) { return asOf ? `&as_of=${asOf}` : ''; }

// ── API yardımcısı (same-origin: FastAPI hem /api hem statik serve eder) ───
async function _jget(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${path} → HTTP ${r.status}`);
  return r.json();
}

// Severity eşlemesi (factor → tasarım SEV anahtarı)
function _sevFromFactor(f) {
  if (f >= 100) return 'emergency';
  if (f >= 10) return 'alert';
  if (f >= 2) return 'warning';
  return 'watch';
}

// API kirlilik kaynağı → tasarım POLLUTION_SOURCES şekli ({ll:[lat,lon], ...})
function _mapPollution(rows) {
  return rows.map((r, i) => {
    const base = { id: `${r.type}-${i}`, type: r.type, name: r.name, ll: [r.lat, r.lon] };
    if (r.type === 'npdes') return { ...base, permit: r.permit, facility_type: r.facility_type };
    if (r.type === 'superfund') return { ...base, status: r.key_site ? 'NPL key-site' : 'SEMS', featured: r.label, key_site: r.key_site };
    if (r.type === 'tri') return { ...base, chemicals: r.chemicals || [], lbs: r.water_lb, year: r.last_year };
    return base;
  });
}

// API gold-king → tasarım GOLD_KING şekli (lab GERÇEK; narrative korunur, whyMissed güncel)
function _buildGoldKing(gk) {
  const labSamples = (gk.lab_metals || []).map((m) => ({
    metal: m.metal, observed: m.observed_ugl, ccc: m.ccc_ugl, factor: m.factor,
    severity: _sevFromFactor(m.factor), n: m.n_samples,
  }));
  return {
    date: gk.date || '2015-08-05',
    time: '10:51 MDT',
    source: gk.source || 'Gold King Mine adit, Cement Creek (Silverton, CO)',
    triggeredBy: 'EPA temizlik müteahhitleri maden drenajını incelerken',
    releaseVolume: gk.release_volume || '~3 milyon galon (~11,000 m³)',
    contaminants: labSamples.slice(0, 6).map((s) => s.metal),
    affectedRiver: 'Cement Creek → Animas → San Juan → Lake Powell',
    labSamples,                                   // ← GERÇEK Bonita Peak lab değerleri
    affectedStationIdx: [0, 1, 2, 3, 4, 5, 6],
    // Olay anı zaman çizelgesi (illüstratif — hidrolojik yayılım)
    timeline: [
      { t: 0,   loc: 'Gold King Mine',          desc: 'Basınç birikmiş atık su salımı başladı', sev: 'emergency' },
      { t: 1,   loc: 'Cement Creek',             desc: 'Kırmızı-turuncu plume · USGS uyarıldı', sev: 'emergency' },
      { t: 4,   loc: '09358000 Silverton',       desc: 'pH düşüşü · Cond piki', sev: 'emergency' },
      { t: 9,   loc: '09359020 bl Silverton',    desc: 'Bulanıklık artışı · turuncu su', sev: 'emergency' },
      { t: 18,  loc: '09359500 Tacoma',          desc: "Plume Animas'a tam giriş", sev: 'alert' },
      { t: 32,  loc: '09361500 Durango',         desc: 'Şehir su temini geçici durdu', sev: 'alert' },
      { t: 56,  loc: '09363500 Cedar Hill (NM)', desc: 'NM eyaletine geçiş', sev: 'warning' },
      { t: 96,  loc: '09364500 Farmington',      desc: "San Juan'a birleşim · seyrelme", sev: 'warning' },
    ],
    // Neden current-only KAÇIRDIK (güncel dürüst durum — audit-RC HEAD)
    whyMissed: [
      { title: '2015 IV sensör boşluğu', detail: 'Silverton/bl Silverton istasyonları 2015-08 itibarıyla aktif değildi → yukarı-zincir anlık anomali sinyali yok; current-only alarm tetiklenemedi.' },
      { title: 'Anlık (current) alarm 0', detail: 'Aşağı-zincirde bile anlık kompozit Acil eşiğine ulaşmadı; sistem GERÇEK-ZAMANLI yakalayamaz.' },
      { title: 'Cascade + lab ile retrospektif yakalandı', detail: "Bonita Peak olay-zamanı lab additive bonus (Pb 71,600× CCC) + cascade union NM downstream'e yayıldı → with-cascade Acil Durum (lead −7g, retrospektif)." },
    ],
    retroFixes: [
      'Faz 08/05: EPA Bonita Peak arşivi (12,003 lab numune) retro-fetch → lab_confirmed + lab additive bonus',
      'Faz 14/01: lab additive bonus (CCC akut aşım) → IV sensör yokken katastrofik lab Acil tetikler',
      'Faz 14/02-03: cascade union → upstream lab kanıtı downstream istasyonlara yayılır',
      'audit-RC: lab_bonus change-vs-state (kronik baseline üzeri akut) → Gold King akut korunur, kronik yanlış-Acil elenir',
    ],
  };
}

// ── Ana yükleyici: tüm API'yi çek, globalleri doldur ──────────────────────
async function loadWQ() {
  // /api/metrics + /api/cause-summary + /api/validation-summary opsiyonel —
  // henüz pipeline/metrics_registry.py çalışmadıysa 404, bu durumda null bırak.
  async function _opt(p) { try { return await _jget(p); } catch (e) { return null; } }
  const [summary, stations, events, gk, pollution, status, metrics, causeSummary, validationSummary] = await Promise.all([
    _jget('/api/summary'), _jget('/api/stations'), _jget('/api/events'),
    _jget('/api/gold-king'), _jget('/api/pollution-sources'), _jget('/api/station-status'),
    _opt('/api/metrics'), _opt('/api/cause-summary'), _opt('/api/validation-summary'),
  ]);
  POLLUTION_SOURCES = _mapPollution(pollution);
  GOLD_KING = _buildGoldKing(gk);

  // GERÇEK STATIONS — metadata + güncel durum (son 90g en yüksek seviye)
  STATIONS = stations.map((s) => {
    const st = status[s.site_no] || {};
    return {
      i: s.chain_order + 1, idx: s.chain_order, code: s.site_no, name: s.name,
      short: _SHORT[s.site_no] || s.name, type: s.role === 'wq_sensor' ? 'WQ' : 'flow',
      alarm: _LVL[st.worst_level_90d] || 'none',
      wqi: (st.latest_wqi != null ? Math.round(st.latest_wqi) : null),
      ll: [s.lat, s.lon], score: st.latest_score, cause: st.primary_cause,
    };
  });
  window.STATIONS = STATIONS;

  window.POLLUTION_SOURCES = POLLUTION_SOURCES;
  window.GOLD_KING = GOLD_KING;
  window.WQ = {
    ready: true, summary, stations, events,
    metrics: metrics,                  // outputs/audit_numbers.json tam içeriği
    causeSummary: causeSummary,        // {all_alarm_days, uyari_plus, totals}
    validationSummary: validationSummary, // {anomaly_methods, precision_fp}
    goldKing: GOLD_KING, pollution: POLLUTION_SOURCES,
    stationByCode: Object.fromEntries(stations.map((s) => [s.site_no, s])),
    // Lazy yardımcılar (panel-bazlı çağrılır) — asOf opsiyonel (zaman makinesi)
    alarmTimeline: (site) => _jget(`/api/alarm-timeline?site_no=${site}`),
    alarms: (q = '') => _jget(`/api/alarms${q}`),
    activeAlarms: (asOf) => _jget(`/api/active-alarms?_=1${_asOfQ(asOf)}`),
    stationStatus: (asOf) => _jget(`/api/station-status?_=1${_asOfQ(asOf)}`),
    stationSeries: (site, days, asOf) =>
      _jget(`/api/station-series?site_no=${site}${days ? `&days=${days}` : ''}${_asOfQ(asOf)}`),
    forecasts: (site, target, h) => {
      const q = ['site_no=' + site, target && 'target=' + target, h && 'horizon=' + h].filter(Boolean).join('&');
      return _jget(`/api/forecasts?${q}`);
    },
    perStation: () => _jget('/api/per-station'),
    modelPerf: () => _jget('/api/model-performance'),
    alarmHeatmap: () => _jget('/api/alarm-heatmap'),
    // Faz 12 sensör sağlığı (GERÇEK): site verilirse o istasyonun parametreleri, yoksa hepsi + ısı haritası
    sensorHealth: (site) => _jget(`/api/sensor-health${site ? `?site_no=${site}` : ''}`),
    // Faz 13 XGBoost gain özellik önemi (target × horizon)
    featureImportance: (target, h, top) => _jget(
      `/api/feature-importance?${['target=' + (target || ''), h ? 'horizon=' + h : '', top ? 'top=' + top : ''].filter(Boolean).join('&')}`),
    // Faz 08 WQP lab numuneleri (istasyon başına) + EPA CCC aşımı
    labSamples: (site, limit) => _jget(`/api/lab-samples?site_no=${site}${limit ? `&limit=${limit}` : ''}`),
    // Sebep kodu → Türkçe etiket (panellerde tutarlı gösterim)
    causeLabel: (c) => (CAUSE_TR[c] || c || '—'),
  };
  return window.WQ;
}

window.HF_BUS = HF_BUS;
window.WQ_TIME = WQ_TIME;
window.useAsOf = useAsOf;
window.STATIONS = STATIONS;
window.POLLUTION_SOURCES = POLLUTION_SOURCES;
window.GOLD_KING = GOLD_KING;
window.loadWQ = loadWQ;
