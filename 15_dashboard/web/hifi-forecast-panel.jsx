// hifi-forecast-panel.jsx — Sağ kolon: Geleceğe Yönelik Tahmin (GERÇEK: /api/forecasts + /api/model-performance)

// Tahmin hedefi meta: etiket/birim/renk + preemptive eşik → severity (config.EARLY_WARNING'le uyumlu)
const FC_TARGETS = [
  { key: 'WQI_mean', label: 'WQI', unit: '', color: hf.sarima,
    sev: (v) => v == null ? 'none' : v >= 75 ? 'alert' : v >= 60 ? 'warning' : v >= 45 ? 'watch' : 'none' },
  { key: 'Cond_uScm_mean', label: 'İletkenlik', unit: 'µS/cm', color: hf.xgboost,
    sev: (v) => v == null ? 'none' : v >= 800 ? 'alert' : v >= 650 ? 'warning' : v >= 500 ? 'watch' : 'none' },
  { key: 'Flow_cfs_mean', label: 'Debi', unit: 'cfs', color: hf.lstm,
    sev: () => 'none' },  // debi için preemptive eşik tanımlı değil (fiziksel anomali kavramı belirsiz)
];
const MODEL_BADGE = { sarima: 'SARIMA', xgboost: 'XGBoost', lstm: 'LSTM', prophet: 'Prophet', ensemble: 'Ensemble' };
const _rnd = (v) => (v == null || isNaN(v)) ? null : Math.round(v);

// Tek hedefin forecast satırlarından (+ model_performance) kart verisi kurar.
// history = gerçek gözlem (actual), backtest = aynı günlerin model tahmini, forecast = gözlem
// bittikten sonraki ileri tahmin; ciLow/High = split conformal %95 (yalnız mevcutsa).
// asOf (zaman makinesi) verilirse o gün "şimdi" kabul edilir: history = asOf'a kadar gözlem,
// forecast = asOf sonrası tahmin. Faz 13 tahminleri yalnız 2023+ üretildiği için, asOf'a en
// yakın tahmin >~31g sonradaysa o tarih için tahmin gösterilmez (dürüst not).
function buildForecastCard(rows, perfRows, meta, asOf) {
  const byDate = (a, b) => new Date(a.date) - new Date(b.date);
  const h1 = rows.filter((r) => r.horizon === 1).sort(byDate);
  const nowT = asOf ? new Date(asOf) : null;
  const obsAll = h1.filter((r) => r.actual != null);
  const obs = nowT ? obsAll.filter((r) => new Date(r.date) <= nowT) : obsAll;
  const lastObs = obs.length ? new Date(obs[obs.length - 1].date) : null;
  const splitT = nowT || lastObs;  // "şimdi" noktası
  const fwd = h1.filter((r) => splitT == null || new Date(r.date) > splitT).slice(0, 12);
  const TAIL = 40;

  // as-of: en yakın forward tahmin çok sonradaysa (örn. asOf=2020, ilk tahmin 2023) → tahmin yok
  const firstFwd = fwd.length ? new Date(fwd[0].date) : null;
  const gapDays = (nowT && firstFwd) ? (firstFwd - nowT) / 86400000 : 0;
  const noForecast = !!nowT && (!firstFwd || gapDays > 31);

  let history, backtest, forecast = [], ciLow = null, ciHigh = null, note = null;
  if (obs.length) {
    const o = obs.slice(-TAIL);
    history = o.map((r) => r.actual);
    backtest = o.map((r) => r.prediction);
  } else if (nowT) {
    // as-of: bu tarihe kadar gözlem yok → geçmişi boş bırak (gelecek tahminini çekme, yanıltıcı olur)
    history = []; backtest = [];
  } else {
    history = h1.slice(-TAIL).map((r) => r.prediction);
    backtest = [];
    note = 'gözlem (actual) yok — yalnız tahmin';
  }
  if (noForecast) {
    note = 'bu tarih için model tahmini yok (Faz 13 tahminleri 2025+ test/production penceresi)';
  } else {
    forecast = fwd.map((r) => r.prediction);
    if (fwd.some((r) => r.yhat_lower_conformal != null)) {
      ciLow = fwd.map((r) => r.yhat_lower_conformal != null ? r.yhat_lower_conformal : r.prediction);
      ciHigh = fwd.map((r) => r.yhat_upper_conformal != null ? r.yhat_upper_conformal : r.prediction);
    }
  }

  // as-of: tahmin penceresinde GERÇEKLEŞEN (actual) — "tahmin vs gerçek" karşılaştırması.
  // Geçmiş tarihte olduğu için gerçek sonuç bilinir; arşiv sonrasıysa null kalır.
  const outcome = (nowT && !noForecast) ? fwd.map((r) => (r.actual != null ? r.actual : null)) : null;
  const hasOutcome = outcome && outcome.some((v) => v != null);

  // t+h = splitT sonrası en yakın forward tahmin (per-horizon en iyi model)
  const fwdAt = (h) => {
    if (noForecast) return null;
    const d = rows.filter((r) => r.horizon === h && (splitT == null || new Date(r.date) > splitT)).sort(byDate);
    return d.length ? d[0].prediction : null;
  };
  const t1 = fwdAt(1), t3 = fwdAt(3), t7 = fwdAt(7);
  const model = (h1[0] || rows[0] || {}).model_used;
  const mp = (perfRows || []).find((p) =>
    String(p.model).toLowerCase() === String(model).toLowerCase() &&
    p.target === meta.key && p.horizon === 1 && p.split === 'test');
  return {
    history, backtest, forecast, ciLow, ciHigh, note, noForecast,
    outcome: hasOutcome ? outcome : null,
    t1: _rnd(t1), t3: _rnd(t3), t7: _rnd(t7),
    model: MODEL_BADGE[model] || model, mae: mp ? mp.mae : null,
    riskLevel: meta.sev(t7 != null ? t7 : t1),
  };
}

function HFForecastCard({ target, model, mae, unit, color, history, backtest, forecast, outcome, ciLow, ciHigh, yDomain, t1, t3, t7, riskLevel, note }) {
  return (
    <div style={{
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5,
      overflow: 'hidden', position: 'relative', flexShrink: 0,
    }}>
      {/* Risk strip */}
      <div style={{ height: 3, background: SEV[riskLevel].color }} />
      <div style={{ padding: '10px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: hf.ink }}>{target}</span>
            <span style={{ fontSize: 10, color: hf.text3 }}>{unit && `(${unit})`}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <HFModelBadge model={model} />
            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.text3 }}>
              test MAE <b style={{ color: hf.ink }}>{mae != null ? tr(mae, 2) : '—'}</b>
            </span>
          </div>
        </div>
        {((history && history.length >= 2) || (forecast && forecast.length >= 2)) ? (
          <HFForecastChart color={color} history={history} backtest={backtest}
                           forecast={forecast} outcome={outcome} ciLow={ciLow} ciHigh={ciHigh} yDomain={yDomain}
                           w={400} h={92} />
        ) : (
          <div style={{
            height: 92, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: hf.text3, fontSize: 11, textAlign: 'center', padding: '0 12px', lineHeight: 1.4,
          }}>{note || 'gösterilecek veri yok'}</div>
        )}
        {outcome && (
          <div style={{ display: 'flex', gap: 12, fontSize: 9, color: hf.text3, marginTop: 1, fontFamily: '"JetBrains Mono", monospace' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 2, background: color }} />tahmin
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 10, height: 2, background: hf.ink }} />gerçekleşen (o tarihten sonra)
            </span>
          </div>
        )}
        {note && ((history && history.length >= 2) || (forecast && forecast.length >= 2)) && (
          <div style={{ fontSize: 9.5, color: hf.text3, fontStyle: 'italic', marginTop: 2 }}>{note}</div>
        )}
        {/* T-horizons row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 4, fontFamily: '"JetBrains Mono", monospace', fontSize: 10.5 }}>
          {[['t+1', t1], ['t+3', t3], ['t+7', t7]].map(([t, v], i) => (
            <div key={t} style={{
              padding: '4px 7px', background: hf.panel, borderRadius: 3,
              display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
            }}>
              <span style={{ color: hf.text3, fontSize: 10 }}>{t}</span>
              <span style={{ fontWeight: 700, color: i === 2 ? SEV[riskLevel].txt : hf.ink, fontSize: 11.5 }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Öngörü riski — pilotun 3 hedefi × 3 ufuk; her hücre tahmin değerinin preemptive eşiğine
// göre renklendirilir (GERÇEK tahmin değerleri, sentetik matris değil).
function HFRiskWindow({ rows }) {
  const horizons = ['t+1', 't+3', 't+7'];
  const RANK = { none: 0, watch: 1, warning: 2, alert: 3, emergency: 4 };
  let worst = null;
  (rows || []).forEach((r) => r.cells.forEach((c) => {
    const rk = RANK[c.sev] || 0;
    if (!worst || rk > worst.rank) worst = { rank: rk, label: r.label, h: c.h, sev: c.sev, v: c.v, unit: r.unit };
  }));
  return (
    <div style={{ background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5, padding: '11px 12px', flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>Öngörü Riski (eşik aşımı)</span>
        <span style={{ fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>3 hedef × 3 ufuk</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(3, 1fr)', gap: 4, alignItems: 'center' }}>
        <span />
        {horizons.map((h) => (
          <span key={h} style={{ textAlign: 'center', fontSize: 9, fontFamily: '"JetBrains Mono", monospace', color: hf.text3 }}>{h}</span>
        ))}
        {(rows || []).map((r) => (
          <React.Fragment key={r.label}>
            <span style={{ fontSize: 10.5, color: hf.text2 }}>{r.label}</span>
            {r.cells.map((c, i) => (
              <div key={i} title={`${c.v != null ? c.v : '—'} ${r.unit}`} style={{
                height: 22, borderRadius: 3, background: SEV[c.sev].bg,
                border: `1px solid ${c.sev === 'none' ? hf.border : SEV[c.sev].color}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 700,
                color: c.sev === 'none' ? hf.text2 : SEV[c.sev].txt,
              }}>{c.v != null ? c.v : '—'}</div>
            ))}
          </React.Fragment>
        ))}
      </div>
      <div style={{ marginTop: 8, paddingTop: 7, borderTop: `1px solid ${hf.rule}`, fontSize: 10, fontFamily: '"JetBrains Mono", monospace', color: hf.text3 }}>
        {worst && worst.rank > 0
          ? <span>en yüksek: <b style={{ color: SEV[worst.sev].txt }}>{worst.label} {worst.h}</b> ({worst.v} {worst.unit})</span>
          : <span>eşik aşımı öngörülmüyor · debi için preemptive eşik tanımsız</span>}
      </div>
    </div>
  );
}

const FC_PILOT = '09361500';  // config.FORECAST_PILOT_STATION — Durango, en yoğun WQI verisi

function HFForecastPanel() {
  const [asOf] = useAsOf();
  const [fc, setFc] = React.useState(null);
  const [perf, setPerf] = React.useState([]);
  React.useEffect(() => {
    if (!window.WQ) return;
    // Forecast serisi as-of'tan bağımsız (tüm tarihler); as-of yalnız "şimdi" bölünme noktası
    window.WQ.forecasts(FC_PILOT).then(setFc).catch(() => setFc([]));
    window.WQ.modelPerf().then(setPerf).catch(() => setPerf([]));
  }, []);

  const ready = fc != null;
  const cards = FC_TARGETS.map((meta) => {
    const rows = (fc || []).filter((r) => r.target === meta.key);
    const built = rows.length
      ? buildForecastCard(rows, perf, meta, asOf)
      : { history: [], backtest: [], forecast: [], ciLow: null, ciHigh: null,
          t1: null, t3: null, t7: null, model: '—', mae: null, riskLevel: 'none', note: 'veri yok' };
    return { meta, ...built };
  });
  const riskRows = cards.map((c) => ({
    label: c.meta.label, unit: c.meta.unit, color: c.meta.color,
    cells: [['t+1', c.t1], ['t+3', c.t3], ['t+7', c.t7]].map(([h, v]) => ({ h, v, sev: c.meta.sev(v) })),
  }));

  return (
    <HFCard padded={false} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '14px 16px 12px', borderBottom: `1px solid ${hf.border}` }}>
        <HFPanelHeader
          title="Geleceğe Yönelik Tahmin"
          sub={asOf ? `pilot 09361500 · ${asOf} tarihinden ileri tahmin` : `pilot 09361500 Durango ★ · per-horizon en iyi model (val-MAE)`}
          action={
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10.5, color: hf.text2 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 1.6, background: hf.text2 }} />gerçek
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, borderTop: `1.4px dashed ${hf.text3}` }} />model
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 10, height: 2, background: hf.blue500 }} />tahmin
              </span>
            </div>
          }
        />
      </div>
      <div style={{ flex: 1, overflow: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {!ready && (
          <div style={{ fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', padding: 12 }}>yükleniyor…</div>
        )}
        {ready && cards.map((c) => (
          <HFForecastCard key={c.meta.key}
            target={c.meta.label} unit={c.meta.unit} color={c.meta.color}
            model={c.model} mae={c.mae} riskLevel={c.riskLevel} note={c.note}
            history={c.history} backtest={c.backtest} forecast={c.forecast} outcome={c.outcome}
            ciLow={c.ciLow} ciHigh={c.ciHigh}
            t1={c.t1 != null ? c.t1 : '—'} t3={c.t3 != null ? c.t3 : '—'} t7={c.t7 != null ? c.t7 : '—'}
          />
        ))}
        {ready && <HFRiskWindow rows={riskRows} />}
      </div>
    </HFCard>
  );
}

window.HFForecastPanel = HFForecastPanel;
