// hifi-alarm-panel.jsx — Sol kolon: Aktif Alarmlar

// Tek alarm kartı
function HFAlarmCard({ a }) {
  const sev = SEV[a.lvl];
  return (
    <div onClick={() => HF_BUS && HF_BUS.select({ type: 'station', code: a.code })} style={{
      display: 'grid', gridTemplateColumns: '3px 1fr',
      background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5,
      overflow: 'hidden', cursor: 'pointer', flexShrink: 0,
      transition: 'border-color 0.15s, box-shadow 0.15s',
    }}
    onMouseEnter={(e) => { e.currentTarget.style.borderColor = sev.color; e.currentTarget.style.boxShadow = `0 2px 8px ${sev.color}30`; }}
    onMouseLeave={(e) => { e.currentTarget.style.borderColor = hf.border; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ background: sev.color }} />
      <div style={{ padding: '10px 12px' }}>
        {/* Top row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontWeight: 700, fontSize: 12, color: hf.ink }}>
            {a.code}
          </span>
          <span style={{ color: hf.text3, fontSize: 11 }}>· {a.short}</span>
          <span style={{
            marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace',
            fontSize: 10.5, color: hf.text3,
          }}>{a.t}</span>
        </div>
        {/* Middle: measurement + sparkline */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 96px', gap: 8, marginTop: 6, alignItems: 'center' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{a.param}</span>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 16, fontWeight: 700, color: hf.ink, letterSpacing: '-0.01em' }}>{a.val}</span>
              <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 600, color: sev.txt }}>{a.delta}</span>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4, fontSize: 10.5 }}>
              <span style={{
                padding: '1px 6px', background: hf.panel, color: hf.text2, borderRadius: 3,
                fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, fontWeight: 500,
              }}>{a.cause}</span>
              <span style={{ color: hf.text3, fontSize: 9.5, fontFamily: '"JetBrains Mono", monospace' }}>
                {a.wqi != null
                  ? <>WQI <b style={{ color: hf.ink, fontSize: 10.5 }}>{a.wqi}</b></>
                  : <><b style={{ color: hf.ink, fontSize: 10.5 }}>{a.ndays}</b> gün sürdü</>}
              </span>
            </div>
          </div>
          <div>
            <HFSparkline data={a.trend} color={sev.color} h={36} thresholdY={a.threshold} />
          </div>
        </div>
        {/* Similar event footer */}
        {a.similar && (
          <div style={{
            marginTop: 8, paddingTop: 7, borderTop: `1px solid ${hf.rule}`,
            display: 'flex', alignItems: 'center', gap: 6, fontSize: 10.5, color: hf.text3,
          }}>
            <span style={{ fontSize: 11 }}>≈</span> benzer:
            <span style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{a.similar}</span>
            <span style={{ marginLeft: 'auto', color: hf.blue500, fontWeight: 500, cursor: 'pointer' }}>aç →</span>
          </div>
        )}
      </div>
    </div>
  );
}

function HFSeverityDivider({ level, count }) {
  const s = SEV[level];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', flexShrink: 0 }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, padding: '2px 8px',
        background: s.bg, borderRadius: 3,
        fontSize: 10.5, fontWeight: 600, color: s.txt,
        textTransform: 'uppercase', letterSpacing: '0.04em',
      }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: s.color }} />
        {s.label} <span style={{ opacity: 0.6, fontFamily: '"JetBrains Mono", monospace' }}>{count}</span>
      </span>
      <div style={{ flex: 1, height: 1, background: hf.rule }} />
    </div>
  );
}

function HFFilterBar() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {['Tüm seviyeler', 'Tüm sebepler', 'Sağlıklı sensör'].map((f, i) => (
          <span key={i} style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '4px 8px', background: hf.card, border: `1px solid ${hf.border}`,
            borderRadius: 4, fontSize: 11, color: hf.text2, cursor: 'pointer',
          }}>
            {f} <span style={{ fontSize: 9, color: hf.text3 }}>▾</span>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, overflow: 'hidden', alignSelf: 'flex-start' }}>
        {['Bugün', '7g', '30g', '1y'].map((t, i) => (
          <span key={i} style={{
            padding: '4px 12px', fontSize: 11, fontWeight: 500,
            color: i === 0 ? hf.card : hf.text2,
            background: i === 0 ? hf.ink : 'transparent',
            borderRight: i < 3 ? `1px solid ${hf.border}` : 'none',
            cursor: 'pointer',
          }}>{t}</span>
        ))}
      </div>
    </div>
  );
}

// Seviye → sparkline eşik referans çizgisi (kompozit skor sınırı, config.EARLY_WARNING ile uyumlu)
const LVL_THRESHOLD = { watch: 30, warning: 50, alert: 70, emergency: 85 };
const _AY_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
function _fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return `${d.getDate()} ${_AY_TR[d.getMonth()]} ${d.getFullYear()}`;
}
function _shortName(code) {
  const s = (window.STATIONS || []).find((x) => x.code === code);
  return s ? s.short : code;
}

// Aktif Alarmlar paneli — GERÇEK veri (/api/active-alarms). Arşiv canlı akış değil; "şu an"
// = son veri günü (2026-05-02). O gün sakinse, son 12 ayın gerçek alarm epizotları gösterilir.
function HFAlarmPanel() {
  const [asOf] = useAsOf();
  const [data, setData] = React.useState(null);
  React.useEffect(() => {
    setData(null);
    if (window.WQ && window.WQ.activeAlarms) {
      window.WQ.activeAlarms(asOf).then(setData).catch((e) => setData({ error: String(e) }));
    }
  }, [asOf]);

  // recent epizotları seviye kovalarına dağıt (en kritik → en hafif)
  const groups = { emergency: [], alert: [], warning: [], watch: [] };
  ((data && data.recent) || []).forEach((r) => {
    const sev = _LVL[r.level] || 'none';
    if (!groups[sev]) return;
    groups[sev].push({
      lvl: sev, code: r.site_no, short: _shortName(r.site_no), t: _fmtDate(r.date),
      param: 'skor', val: Math.round(r.score), delta: SEV[sev].label,
      score: Math.round(r.score), cause: (window.WQ ? window.WQ.causeLabel(r.cause) : r.cause),
      wqi: (r.wqi != null ? Math.round(r.wqi) : null), ndays: r.n_days,
      trend: (r.trend || []).filter((v) => v != null), threshold: LVL_THRESHOLD[sev],
    });
  });
  const nActive = data && !data.error ? data.n_active : 0;
  const lastDate = data && data.last_date ? data.last_date : '…';
  const hist7 = (data && data.level_hist_7d) || [0, 0, 0, 0, 0, 0, 0];
  const nRecent = (data && data.recent) ? data.recent.length : 0;
  const order = ['emergency', 'alert', 'warning', 'watch'];

  return (
    <HFCard padded={false} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: 16, paddingBottom: 12, borderBottom: `1px solid ${hf.border}` }}>
        <HFPanelHeader title="Alarm Durumu" sub={`son veri · ${lastDate}`} />
        {/* Sayac + son 7g histogram (GERCEK: alarm_timeline_daily) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px', gap: 12, alignItems: 'center' }}>
          <div>
            <HFMetric value={String(nActive)} sub={nActive === 0
              ? `9 istasyon normal · son ${nRecent} epizot ↓`
              : `9 istasyondan ${nActive}'inde aktif sapma`} size="xl" />
            <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
              {order.map((lvl) => groups[lvl].length > 0 && (
                <span key={lvl} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  padding: '2px 7px', background: SEV[lvl].bg, borderRadius: 3,
                  fontSize: 10, fontFamily: '"JetBrains Mono", monospace', fontWeight: 600, color: SEV[lvl].txt,
                }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: SEV[lvl].color }} />
                  {groups[lvl].length}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 9.5, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, marginBottom: 3 }}>son 7g · aktif ist.</div>
            <svg viewBox="0 0 140 40" width="100%" height="44">
              {hist7.map((v, i) => {
                const x = 4 + i * 19;
                const mx = Math.max(1, ...hist7);
                const h = (v / mx) * 26;
                const c = v >= 4 ? hf.alert : v >= 2 ? hf.warning : hf.watch;
                return (
                  <g key={i}>
                    <rect x={x} y={32 - h} width="14" height={h || 1.5} fill={v ? c : hf.rule} rx="1" />
                    <text x={x + 7} y={39} fontSize="7.5" textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fill={hf.text3}>
                      {-6 + i}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Alarm listesi — son epizotlar (GERCEK, /api/active-alarms recent) */}
      <div style={{ flex: 1, overflow: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
        {data == null && (
          <div style={{ fontSize: 12, color: hf.text3, fontFamily: '"JetBrains Mono", monospace', padding: 12 }}>yükleniyor…</div>
        )}
        {data && data.error && (
          <div style={{ fontSize: 12, color: '#991B1B', fontFamily: '"JetBrains Mono", monospace', padding: 12 }}>API hatası: {data.error}</div>
        )}
        {data && !data.error && nRecent === 0 && (
          <div style={{ fontSize: 12, color: hf.text3, padding: 12 }}>Son 12 ayda kayıtlı alarm epizodu yok.</div>
        )}
        {order.map((lvl) => groups[lvl].length > 0 && (
          <React.Fragment key={lvl}>
            <HFSeverityDivider level={lvl} count={groups[lvl].length} />
            {groups[lvl].map((a, i) => <HFAlarmCard key={`${lvl}-${i}`} a={a} />)}
          </React.Fragment>
        ))}
      </div>

      {/* Bilgi seridi — arsiv dürüstlük notu */}
      <div style={{ padding: '10px 14px', borderTop: `1px solid ${hf.border}`, background: hf.panel, fontSize: 10, color: hf.text3, lineHeight: 1.4 }}>
        {asOf
          ? <>Zaman makinesi: <b style={{ color: hf.blue700 }}>{lastDate}</b> görünümü. Epizotlar bu tarihe kadar olan son 12 ayın gerçek alarm kayıtlarından.</>
          : <>Epizotlar son 12 ayın gerçek alarm kayıtlarından (site × sebep zirve günü). Arşiv {lastDate}'de biter — canlı sensör akışı değil.</>}
      </div>
    </HFCard>
  );
}

window.HFAlarmPanel = HFAlarmPanel;
window.HFAlarmCard = HFAlarmCard;
