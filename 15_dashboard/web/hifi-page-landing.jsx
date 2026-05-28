// hifi-page-landing.jsx — Portfolyo Landing / Tanıtım sayfası
// Hero + problem + solution + stack + key metrics + CTA + about

function HFLandingHero() {
  const s = (window.WQ && window.WQ.summary) || {};
  const totalAlarms = s.total_alarms != null ? s.total_alarms.toLocaleString('tr-TR') : '—';
  const recall = s.recall_current_only != null ? `${s.recall_current_only}/${s.n_events} cur · ${s.recall_with_cascade}/${s.n_events} cas` : '—';
  return (
    <div style={{
      background: hf.card, borderBottom: `1px solid ${hf.border}`,
      padding: '64px 64px 56px', position: 'relative', overflow: 'hidden',
    }}>
      {/* Subtle topographic background */}
      <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.07, pointerEvents: 'none' }}>
        <defs>
          <pattern id="landing-topo" width="120" height="120" patternUnits="userSpaceOnUse">
            <path d="M0,60 Q30,40 60,55 T120,50 M-10,90 Q20,75 50,82 T110,78 M0,30 Q40,15 70,28 T130,22"
                  fill="none" stroke={hf.blue500} strokeWidth="1.2" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#landing-topo)" />
      </svg>

      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: '1fr 460px', gap: 56, alignItems: 'center' }}>
        <div>
          {/* Eyebrow */}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px', background: hf.panel, border: `1px solid ${hf.border}`, borderRadius: 999, fontSize: 11, color: hf.text2, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10B981', boxShadow: '0 0 0 3px rgba(16,185,129,0.2)' }} />
            Portfolio · Vaka Çalışması · 2026
          </div>

          {/* Title */}
          <div style={{ fontSize: 56, fontWeight: 700, marginTop: 22, letterSpacing: '-0.025em', lineHeight: 1.02, color: hf.ink, textWrap: 'balance', maxWidth: 720 }}>
            Animas Nehri için Akıllı <span style={{ color: hf.blue500 }}>Su Kalitesi İzleme Sistemi</span>
          </div>

          {/* Subtitle */}
          <div style={{ fontSize: 18, color: hf.text2, marginTop: 18, lineHeight: 1.5, maxWidth: 620 }}>
            11 yıllık USGS sensör verisi üzerinde ML pipeline ile gerçek-zamanlı anomali tespiti,
            sebep atribüsyonu ve 7-günlük tahmin. Operatör ve karar paydaşları için tasarlandı.
          </div>

          {/* Quick context line */}
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: hf.text3, marginTop: 16, display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <span><span style={{ color: hf.text2, fontWeight: 600 }}>LOC ·</span> Colorado → New Mexico</span>
            <span><span style={{ color: hf.text2, fontWeight: 600 }}>SRC ·</span> 9 USGS gauge istasyonu</span>
            <span><span style={{ color: hf.text2, fontWeight: 600 }}>OUT ·</span> {totalAlarms} alarm</span>
            <span><span style={{ color: hf.text2, fontWeight: 600 }}>ACC ·</span> {recall} GT recall</span>
          </div>

          {/* CTAs */}
          <div style={{ marginTop: 32, display: 'flex', gap: 10 }}>
            <button onClick={() => HF_BUS.select({ type: 'goto', page: 'hifi-main' })} style={{
              padding: '12px 22px', background: hf.ink, color: hf.card, border: 'none', borderRadius: 6,
              fontSize: 14, fontWeight: 600, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 8,
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            }}>
              Dashboard'u keşfet
              <span style={{ fontSize: 16 }}>→</span>
            </button>
            <a href="https://github.com/emre-geris/water-quality-monitoring-system" target="_blank" rel="noopener noreferrer" style={{
              padding: '12px 22px', background: hf.card, color: hf.ink, border: `1.5px solid ${hf.border}`, borderRadius: 6,
              fontSize: 14, fontWeight: 600, cursor: 'pointer', textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: 8,
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.02c-3.2.7-3.87-1.36-3.87-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.64 1.58.24 2.75.12 3.04.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5Z"/>
              </svg>
              Tasarım süreci · GitHub
            </a>
            <button onClick={() => HF_BUS.select({ type: 'goto', page: 'hifi-goldking' })} style={{
              padding: '12px 22px', background: 'transparent', color: hf.text2, border: 'none',
              fontSize: 14, fontWeight: 500, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>
              <span style={{ color: hf.alert }}>★</span> Vaka: Gold King 2015
            </button>
          </div>
        </div>

        {/* Right: visual — composed dashboard preview */}
        <div style={{
          background: hf.bg, border: `1px solid ${hf.border}`, borderRadius: 8,
          padding: 14, position: 'relative',
          boxShadow: '0 30px 60px -20px rgba(17,24,39,0.18), 0 8px 20px -8px rgba(17,24,39,0.1)',
          transform: 'rotate(-1deg)',
        }}>
          {/* fake top bar */}
          <div style={{ height: 24, background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, marginBottom: 8, display: 'flex', alignItems: 'center', padding: '0 8px', gap: 6 }}>
            <span style={{ width: 18, height: 18, background: hf.ink, borderRadius: 3, color: hf.card, fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"JetBrains Mono", monospace' }}>W</span>
            <span style={{ fontSize: 9.5, fontWeight: 600 }}>WQ-Animas</span>
            <span style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: '#10B981' }} />
          </div>
          {/* 3-column body sketch */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr 1fr', gap: 6, height: 180 }}>
            {/* Alarms */}
            <div style={{ background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, padding: 8 }}>
              <div style={{ fontSize: 8, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, marginBottom: 4 }}>Alarm</div>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 26, fontWeight: 700 }}>3</div>
              {['alert', 'warning', 'watch'].map(s => (
                <div key={s} style={{ display: 'grid', gridTemplateColumns: '3px 1fr', gap: 4, marginTop: 4, height: 18, background: hf.bg, borderRadius: 2 }}>
                  <div style={{ background: SEV[s].color }} />
                  <div />
                </div>
              ))}
            </div>
            {/* Map */}
            <div style={{ background: '#EFEFEC', border: `1px solid ${hf.border}`, borderRadius: 4, position: 'relative', overflow: 'hidden' }}>
              <svg viewBox="0 0 200 180" style={{ width: '100%', height: '100%' }}>
                <path d="M30,20 Q60,40 80,70 Q100,100 130,120 Q160,140 180,160" fill="none" stroke={hf.blue500} strokeWidth="2" />
                {[[30, 20], [60, 40], [80, 70], [100, 100], [130, 120], [180, 160]].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r={i === 3 ? 6 : 4} fill={i === 3 ? hf.alert : i === 2 ? hf.warning : i === 1 ? hf.watch : hf.none} stroke="#fff" strokeWidth="1.5" />
                ))}
              </svg>
            </div>
            {/* Forecast */}
            <div style={{ background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, padding: 8 }}>
              <div style={{ fontSize: 8, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, marginBottom: 4 }}>Tahmin</div>
              {['WQI', 'Cond', 'Flow'].map(t => (
                <div key={t} style={{ marginBottom: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8, fontFamily: '"JetBrains Mono", monospace' }}>
                    <span style={{ color: hf.text2 }}>{t}</span>
                  </div>
                  <svg viewBox="0 0 100 16" style={{ width: '100%', height: 16 }}>
                    <path d="M2,12 Q30,8 50,10 Q70,12 98,4" fill="none" stroke={hf.blue500} strokeWidth="1.2" />
                  </svg>
                </div>
              ))}
            </div>
          </div>
          {/* Bottom strip */}
          <div style={{ marginTop: 6, height: 36, background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, padding: 6, display: 'flex', gap: 1 }}>
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={i} style={{ flex: 1, background: i % 5 === 0 ? hf.hSuspect : i % 7 === 0 ? hf.hDegraded : i % 13 === 0 ? hf.hFailed : hf.hHealthy, borderRadius: 1 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HFLandingKeyMetrics() {
  const s = (window.WQ && window.WQ.summary) || {};
  const m = (window.WQ && window.WQ.metrics) || {};
  const nEv = s.n_events != null ? s.n_events : 10;
  // Tarihsel veri penceresi — audit_numbers.early_warning.date_range dinamik (yıl + ay)
  const dr = (m.early_warning && m.early_warning.date_range) || {};
  let yearsLabel = '11', spanSub = '2014-2026 · 132 ay';
  if (dr.start && dr.end) {
    const d1 = new Date(dr.start), d2 = new Date(dr.end);
    const yrs = Math.floor((d2 - d1) / (365.25 * 86400 * 1000));
    const months = Math.floor((d2 - d1) / (30.44 * 86400 * 1000));
    yearsLabel = String(yrs);
    spanSub = `${dr.start.slice(0,4)}-${dr.end.slice(0,4)} · ${months} ay`;
  }
  // WQI h=1 en iyi val-MAE — audit_numbers.forecasting.best_per_horizon
  let wqiMae = '5.62', wqiSub = 'SARIMA pilot · test set';
  if (m.forecasting && m.forecasting.best_per_horizon && m.forecasting.best_per_horizon['WQI_mean|h=1']) {
    const b = m.forecasting.best_per_horizon['WQI_mean|h=1'];
    wqiMae = (typeof b.val_mae === 'number' ? b.val_mae.toFixed(2) : String(b.val_mae));
    wqiSub = `${b.model} · val set`;
  }
  // Sebep kategori sayısı — structural.n_cause_categories
  const nCause = (m.structural && m.structural.n_cause_categories) || 12;
  const stats = [
    { value: yearsLabel, unit: 'yıl',        label: 'Tarihsel veri',         sub: spanSub },
    { value: String(s.n_stations != null ? s.n_stations : 9), unit: 'istasyon', label: 'USGS sensör zinciri', sub: 'Colorado → New Mexico' },
    { value: s.total_alarms != null ? s.total_alarms.toLocaleString('tr-TR') : '—', unit: 'alarm', label: 'Üretilen toplam', sub: '4 tür · composite 0-100' },
    { value: s.recall_with_cascade != null ? `${s.recall_with_cascade}/${nEv}` : '—', unit: 'cas', label: 'Ground-truth recall', sub: `${s.recall_current_only != null ? s.recall_current_only : '—'}/${nEv} anlık · kaskad dahil` },
    { value: wqiMae, unit: 'MAE',      label: 'WQI t+1 doğruluk',       sub: wqiSub },
    { value: String(nCause),  unit: 'kategori',  label: 'Sebep atribüsyonu',     sub: 'hiyerarşik kural-bazlı' },
  ];
  return (
    <div style={{ padding: '40px 64px', background: hf.bg }}>
      <div style={{ fontSize: 11, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, marginBottom: 14 }}>
        Öne Çıkan Metrikler
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12 }}>
        {stats.map((s, i) => (
          <div key={i} style={{
            background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 6, padding: 16,
            position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 32, fontWeight: 700, color: hf.ink, letterSpacing: '-0.02em', lineHeight: 1 }}>{s.value}</span>
              <span style={{ fontSize: 11, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{s.unit}</span>
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink, marginTop: 6 }}>{s.label}</div>
            <div style={{ fontSize: 10, color: hf.text3, marginTop: 2, fontFamily: '"JetBrains Mono", monospace' }}>{s.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HFLandingProblemSolution() {
  return (
    <div style={{ padding: '40px 64px', background: hf.card, borderTop: `1px solid ${hf.border}` }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48 }}>
        {/* Problem */}
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', background: hf.alertBg, color: hf.alert, borderRadius: 3, fontSize: 10, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Problem
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 12, color: hf.ink, lineHeight: 1.3, letterSpacing: '-0.01em' }}>
            San Juan Dağları'nda 100+ yıllık maden mirası, 2015 Gold King felaketi gibi olayları beslemeye devam ediyor.
          </div>
          <div style={{ fontSize: 13, color: hf.text2, marginTop: 12, lineHeight: 1.55 }}>
            Animas Nehri zincirinde 9 USGS sensör istasyonu 15-dk aralıklarla pH, iletkenlik, bulanıklık, debi ölçüyor.
            Ham veri var; ama saha ekipleri için <b style={{ color: hf.ink }}>"şu an ne tehlikede, nereden, neden?"</b>
            sorusuna anlık cevap veren bir sistem yoktu.
          </div>
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
            {[
              `${(((window.WQ && window.WQ.summary && window.WQ.summary.total_alarms) || 0)).toLocaleString('tr-TR')} alarm gürültüsünden gerçek tehditleri ayırt etmek`,
              'Olay öncesi 6-18 saatlik kaskad penceresi öngörmek',
              'Hangi kirlilik kaynağının sorumlu olduğunu söylemek',
              'Sensör drift\'inden gerçek anomali ayrımı',
            ].map((p, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, fontSize: 12, color: hf.text2 }}>
                <span style={{ width: 16, height: 16, background: hf.alertBg, color: hf.alert, borderRadius: 3, fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>!</span>
                {p}
              </div>
            ))}
          </div>
        </div>

        {/* Solution */}
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '3px 10px', background: `${hf.hHealthy}30`, color: '#3F6B33', borderRadius: 3, fontSize: 10, fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Çözüm
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 12, color: hf.ink, lineHeight: 1.3, letterSpacing: '-0.01em' }}>
            7-aşamalı ML pipeline + operatör odaklı dashboard.
          </div>
          <div style={{ fontSize: 13, color: hf.text2, marginTop: 12, lineHeight: 1.55 }}>
            Robust-Z + Isolation Forest + Mahalanobis hibrit anomali tespiti, 11-kategori hiyerarşik sebep atribüsyonu,
            SARIMA/Prophet/XGBoost/LSTM 4-model tahmin, sensör sağlık skoru ile alarm güvenirliği —
            hepsi tek bir <b style={{ color: hf.ink }}>composite skor</b>'a bağlanıp 4 seviyeli alarm üretiyor.
          </div>
          <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
            {[
              ['Veri pipeline', 'config.py tek kaynak · 7 dış API · parquet cache'],
              ['Anomali + sebep', 'rejim-aware MAD · 11 hiyerarşik kural · şeffaf gerekçe'],
              ['Tahmin + kaskad', 'per-horizon best model · MC dropout CI · travel-time penceresi'],
              ['Operatör UX', '3-kolon layout · canlı harita · 7-gün ileri risk haritası'],
            ].map(([title, sub], i) => (
              <div key={i} style={{ display: 'flex', gap: 8, fontSize: 12, color: hf.text2 }}>
                <span style={{ width: 16, height: 16, background: hf.hHealthy, color: '#fff', borderRadius: 3, fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>✓</span>
                <span><b style={{ color: hf.ink }}>{title}</b> · {sub}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HFLandingStackAndFeatures() {
  return (
    <div style={{ padding: '40px 64px', background: hf.bg, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48 }}>
      {/* Stack */}
      <div>
        <div style={{ fontSize: 11, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, marginBottom: 14 }}>
          Teknoloji Yığını
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { layer: 'Veri', items: [['Python', '#3776AB'], ['pandas', '#150458'], ['pyarrow', '#FB923C']] },
            { layer: 'Veri kaynakları', items: [['USGS NWIS', '#1F77B4'], ['NASA POWER', '#2D6CB0'], ['EPA ECHO', '#0E7E7E'], ['EPA TRI', '#7C3AED'], ['USGS WQP', '#08519C']] },
            { layer: 'ML', items: [['scikit-learn', '#F7931E'], ['XGBoost', '#0E7E7E'], ['LSTM (PyTorch)', '#7C3AED'], ['SARIMA (pmdarima)', '#2563EB'], ['Prophet', '#DB2777']] },
            { layer: 'Frontend (önerilen)', items: [['React 18', '#61DAFB'], ['Tailwind CSS', '#06B6D4'], ['Leaflet', '#3DC571'], ['TypeScript', '#3178C6'], ['FastAPI', '#009688']] },
          ].map((g, i) => (
            <div key={i}>
              <div style={{ fontSize: 11, color: hf.text2, marginBottom: 4 }}>{g.layer}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {g.items.map(([name, color], j) => (
                  <span key={j} style={{
                    padding: '4px 10px', background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4,
                    fontSize: 11, fontFamily: '"JetBrains Mono", monospace', color: hf.ink,
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                  }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
                    {name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Features */}
      <div>
        <div style={{ fontSize: 11, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, marginBottom: 14 }}>
          Tasarımda Öne Çıkanlar
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            { num: '01', title: 'Etkileşimli Leaflet harita', desc: 'Esri topo + halo\'lu marker + kaskad propagasyon + 10 kirlilik kaynağı katmanı' },
            { num: '02', title: 'Per-horizon best model', desc: 'Naif ensemble 9/9 hücrede kayıp verdi · lookup tablo daha güçlü' },
            { num: '03', title: '4 stacked çizgi grafiği', desc: 'Senkronize zoom · rejim bandı · hava bağlamı · anomali pin\'leri' },
            { num: '04', title: 'WQP lab doğrulaması', desc: 'IV sensörlerin ölçemediği metalleri WQP ile teyit' },
            { num: '05', title: 'Sensör health gating', desc: 'Failed sensör → alarm weight=0 (sahte alarm önlenir)' },
            { num: '06', title: 'Kaskad simülasyonu', desc: '6-18 saat upstream → downstream travel time · canlı playback' },
          ].map((f, i) => (
            <div key={i} style={{
              background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, padding: '10px 12px',
            }}>
              <div style={{ fontSize: 10, fontFamily: '"JetBrains Mono", monospace', color: hf.text3, fontWeight: 600, letterSpacing: '0.04em' }}>{f.num}</div>
              <div style={{ fontSize: 12, fontWeight: 600, marginTop: 4, color: hf.ink }}>{f.title}</div>
              <div style={{ fontSize: 10.5, color: hf.text2, marginTop: 3, lineHeight: 1.45 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HFLandingFooter() {
  return (
    <div style={{
      padding: '24px 64px', background: hf.card, borderTop: `1px solid ${hf.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <div style={{ fontSize: 11, color: hf.text3, display: 'flex', gap: 16, fontFamily: '"JetBrains Mono", monospace' }}>
        <span>WQ-Animas © 2026</span>
        <span>·</span>
        <span>Veri: USGS / NASA / EPA · open data</span>
        <span>·</span>
        <span>Tasarım + ML pipeline tek elden</span>
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: 11.5 }}>
        <a href="#" style={{ color: hf.text2, textDecoration: 'none' }}>GitHub →</a>
        <a href="#" style={{ color: hf.text2, textDecoration: 'none' }}>Notebooks →</a>
        <a href="#" style={{ color: hf.text2, textDecoration: 'none' }}>İletişim →</a>
      </div>
    </div>
  );
}

function HiFiPageLanding() {
  const W = 1440, H = 940;
  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink, overflow: 'auto' }}>
      <HFTopBar />
      <HFLandingHero />
      <HFLandingKeyMetrics />
      <HFLandingProblemSolution />
      <HFLandingStackAndFeatures />
      <HFLandingFooter />
    </div>
  );
}

window.HiFiPageLanding = HiFiPageLanding;
