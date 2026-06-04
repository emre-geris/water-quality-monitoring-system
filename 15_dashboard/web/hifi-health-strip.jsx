// hifi-health-strip.jsx — Alt bant: Sistem Sağlığı (GERÇEK /api/sensor-health, sentetik YOK)
// Son 12 ay × istasyon kompozit ısı haritası + pilot bileşen barları + bakım önerisi

const _HS_PILOT = '09361500';
const _MON_TR = { '01': 'Oca', '02': 'Şub', '03': 'Mar', '04': 'Nis', '05': 'May', '06': 'Haz',
  '07': 'Tem', '08': 'Ağu', '09': 'Eyl', '10': 'Eki', '11': 'Kas', '12': 'Ara' };
function _hsMonLabel(ym) { return (_MON_TR[(ym || '').slice(5, 7)] || ym) + "'" + (ym || '').slice(2, 4); }
function _hsCls(v) {
  if (v == null) return null;
  if (v >= 80) return 'healthy';
  if (v >= 60) return 'degraded';
  if (v >= 40) return 'suspect';
  return 'failed';
}

function HFHealthHeatmap({ months, stationMonth }) {
  const fills = { healthy: hf.hHealthy, degraded: hf.hDegraded, suspect: hf.hSuspect, failed: hf.hFailed };
  const mons = months || [];
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>Son {mons.length} ay · istasyon × ay</div>
        <div style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>kompozit skor (0–100) · en kötü sensör</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `90px repeat(${Math.max(mons.length, 1)}, 1fr)`, gap: 1.5, fontSize: 9 }}>
        <div></div>
        {mons.map(m => (
          <div key={m} style={{ textAlign: 'center', fontFamily: '"JetBrains Mono", monospace', color: hf.text3 }}>{_hsMonLabel(m)}</div>
        ))}
        {STATIONS.map((s, si) => (
          <React.Fragment key={si}>
            <div style={{
              fontFamily: '"JetBrains Mono", monospace', fontSize: 10, alignSelf: 'center',
              display: 'flex', alignItems: 'center', gap: 5, color: hf.ink, whiteSpace: 'nowrap',
            }}>
              <span style={{
                width: 8, height: 8, borderRadius: '50%', background: SEV[s.alarm].color,
                border: `1px solid #fff`, boxShadow: `0 0 0 1px ${hf.border}`, flexShrink: 0,
              }} />
              <span style={{ fontWeight: 600 }}>{s.code}</span>
            </div>
            {mons.map((m, mi) => {
              const v = stationMonth && stationMonth[s.code] ? stationMonth[s.code][m] : null;
              const cls = _hsCls(v);
              return (
                <div key={mi} title={v != null ? `${s.code} · ${m} · ${Math.round(v)}` : `${s.code} · ${m} · veri yok`} style={{
                  height: 13, background: cls ? fills[cls] : hf.hInactive,
                  borderRadius: 1.5,
                }} />
              );
            })}
          </React.Fragment>
        ))}
      </div>
      {/* Legend row */}
      <div style={{ marginTop: 8, display: 'flex', gap: 12, fontSize: 9.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
        {[
          ['hHealthy',  'Healthy ≥80',  hf.hHealthy],
          ['hDegraded', 'Degraded 60–79', hf.hDegraded],
          ['hSuspect',  'Suspect 40–59', hf.hSuspect],
          ['hFailed',   'Failed <40',   hf.hFailed],
        ].map(([k, l, c]) => (
          <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, background: c, borderRadius: 1.5 }} />{l}
          </span>
        ))}
        <span style={{ marginLeft: 'auto', color: hf.text3 }}>kaynak: 12_sensor_health · /api/sensor-health</span>
      </div>
    </div>
  );
}

function HFComponentBars({ byParam, weights }) {
  // Pilot istasyonun parametre bazlı kompozit skorları (gerçek)
  const w = weights || { flag: 0.40, drift: 0.30, noise: 0.15, consistency: 0.15 };
  const rows = (byParam || [])
    .filter(r => r.site_no === _HS_PILOT && r.composite_score != null)
    .sort((a, b) => a.composite_score - b.composite_score);
  const clsColor = { Healthy: hf.hHealthy, Degraded: hf.hDegraded, Suspect: hf.hSuspect, Failed: hf.hFailed, Inactive: hf.text3 };
  const clsTxt = { Healthy: hf.text2, Degraded: '#9A6F00', Suspect: '#B45309', Failed: hf.alert, Inactive: hf.text3 };
  return (
    <div style={{ paddingLeft: 16, borderLeft: `1px solid ${hf.rule}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>
          Pilot <span style={{ fontFamily: '"JetBrains Mono", monospace' }}>{_HS_PILOT}</span> · parametre kompoziti
        </div>
      </div>
      {rows.length === 0 ? (
        <div style={{ fontSize: 10.5, color: hf.text3, padding: '8px 0' }}>Pilot istasyon için skor yok.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '85px 1fr 30px 56px', gap: '4px 8px', alignItems: 'center', fontSize: 10.5 }}>
          {rows.map((r, i) => {
            const score = Math.round(r.composite_score);
            const c = clsColor[r.health_class] || hf.hSuspect;
            return (
              <React.Fragment key={i}>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.ink }}>
                  {r.parameter}
                </div>
                <div style={{ height: 13, background: hf.panel, borderRadius: 2, position: 'relative', overflow: 'hidden' }}>
                  {[40, 60, 80].map(t => (
                    <span key={t} style={{ position: 'absolute', left: `${t}%`, top: 0, bottom: 0, width: 0.5, background: hf.borderS }} />
                  ))}
                  <div style={{ width: `${score}%`, height: '100%', background: c, borderRadius: '2px 0 0 2px' }} />
                </div>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 700, color: hf.ink, textAlign: 'right' }}>
                  {score}
                </div>
                <div style={{ fontSize: 9.5, color: clsTxt[r.health_class] || hf.text2, fontWeight: 600 }}>
                  {r.health_class}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
      <div style={{
        marginTop: 9, padding: '6px 8px', background: hf.panel, borderRadius: 3,
        fontSize: 10, fontFamily: '"JetBrains Mono", monospace', color: hf.text2,
      }}>
        kompozit = {w.flag}·flag + {w.drift}·drift + {w.noise}·noise + {w.consistency}·consistency
      </div>
    </div>
  );
}

function HFMaintenanceList({ maintenance }) {
  // Sınıf → öncelik/şiddet eşlemesi
  const sevOf = { Failed: 'alert', Suspect: 'warning', Degraded: 'watch', Inactive: 'watch' };
  const items = (maintenance || []).slice(0, 3).map((m, i) => ({
    p: 'P' + (i + 1),
    t: `${m.parameter} · ${m.site_no}`,
    sub: m.recommendation || `${m.health_class} · skor=${m.composite_score != null ? Math.round(m.composite_score) : '—'}`,
    lvl: sevOf[m.health_class] || 'watch',
  }));
  return (
    <div style={{ paddingLeft: 16, borderLeft: `1px solid ${hf.rule}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>Bakım Önerisi</div>
        <span style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>{items.length} öncelikli</span>
      </div>
      {items.length === 0 ? (
        <div style={{ fontSize: 10.5, color: hf.text3, padding: '8px 0' }}>Tüm sensörler Healthy.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {items.map((r, i) => {
            const sev = SEV[r.lvl];
            return (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '24px 1fr',
                gap: 8, padding: '7px 8px', background: hf.card,
                border: `1px solid ${hf.border}`, borderRadius: 4,
              }}>
                <div style={{
                  fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, fontWeight: 700,
                  color: sev.txt, background: sev.bg, borderRadius: 3,
                  textAlign: 'center', alignSelf: 'flex-start',
                  padding: '3px 0', minHeight: 18, border: `1px solid ${sev.color}`,
                }}>{r.p}</div>
                <div>
                  <div style={{ fontSize: 11, color: hf.ink, lineHeight: 1.3 }}>{r.t}</div>
                  <div style={{ fontSize: 9.5, color: hf.text3, marginTop: 1, fontFamily: '"JetBrains Mono", monospace' }}>{r.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function HFHealthStrip() {
  const [data, setData] = React.useState(null);
  React.useEffect(function () {
    let alive = true;
    if (window.WQ && window.WQ.sensorHealth) {
      window.WQ.sensorHealth()
        .then(function (d) { if (alive) setData(d || {}); })
        .catch(function () { if (alive) setData({}); });
    } else { setData({}); }
    return function () { alive = false; };
  }, []);

  const cc = (data && data.class_counts) || {};
  const headerCounts = [
    ['Healthy', cc.Healthy || 0, hf.hHealthy],
    ['Degraded', cc.Degraded || 0, '#9A6F00'],
    ['Suspect', cc.Suspect || 0, '#B45309'],
    ['Failed', cc.Failed || 0, hf.alert],
  ];
  const nSensors = (data && data.n_sensors) || 0;

  return (
    <HFCard padded={false} style={{ height: '100%' }}>
      <div style={{ padding: '12px 16px', borderBottom: `1px solid ${hf.border}` }}>
        <HFPanelHeader
          title="Sistem Sağlığı"
          sub="Faz 12 kompozit · 4 bileşen (flag·drift·noise·consistency)"
          action={
            <div style={{ display: 'flex', gap: 10, fontSize: 11, fontFamily: '"JetBrains Mono", monospace' }}>
              {headerCounts.map(([lbl, n, c]) => (
                <span key={lbl}><b style={{ color: c }}>{n}</b> <span style={{ color: hf.text3 }}>{lbl}</span></span>
              ))}
              <span style={{ color: hf.text3 }}>· toplam <b style={{ color: hf.ink }}>{nSensors}</b> sensör</span>
            </div>
          }
        />
      </div>
      {data === null ? (
        <div style={{ padding: 24, fontSize: 11, color: hf.text3 }}>Sensör sağlığı yükleniyor…</div>
      ) : (
        <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr', gap: 16 }}>
          <HFHealthHeatmap months={data.months} stationMonth={data.station_month} />
          <HFComponentBars byParam={data.by_param} weights={data.weights} />
          <HFMaintenanceList maintenance={data.maintenance} />
        </div>
      )}
    </HFCard>
  );
}

window.HFHealthStrip = HFHealthStrip;
