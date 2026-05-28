// hifi-health-strip.jsx — Alt bant: Sistem Sağlığı
// 12 ay × 9 istasyon heatmap + pilot bileşen barları + bakım önerisi

function HFHealthHeatmap() {
  const months = ['Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara', 'Oca', 'Şub', 'Mar', 'Nis', 'May'];
  // Determine state per (station, month)
  function stateFor(si, mi) {
    const seed = (si * 11 + mi * 7) % 23;
    // pH (handled at param level — here we synthesize at station × month for *composite* score)
    if (si === 5 && mi >= 9) return 'degraded';
    if (si === 1 && mi === 8) return 'suspect';
    if (si === 3 && mi >= 6 && mi <= 8) return 'degraded';
    if (si === 7 && mi === 5) return 'suspect';
    if (seed < 2) return 'degraded';
    if (seed === 9) return 'suspect';
    return 'healthy';
  }
  const fills = { healthy: hf.hHealthy, degraded: hf.hDegraded, suspect: hf.hSuspect, failed: hf.hFailed };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>Son 12 ay · istasyon × ay</div>
        <div style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>kompozit skor (0–100)</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '90px repeat(12, 1fr)', gap: 1.5, fontSize: 9 }}>
        <div></div>
        {months.map(m => (
          <div key={m} style={{ textAlign: 'center', fontFamily: '"JetBrains Mono", monospace', color: hf.text3 }}>{m}</div>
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
            {Array.from({ length: 12 }).map((_, mi) => (
              <div key={mi} style={{
                height: 13, background: fills[stateFor(si, mi)],
                borderRadius: 1.5,
              }} />
            ))}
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
        <span style={{ marginLeft: 'auto', color: hf.text3 }}>
          5× pH Failed (tüm WQ ist.) · FLATLINE&gt;%77 + drift&gt;19 pencere
        </span>
      </div>
    </div>
  );
}

function HFComponentBars() {
  const rows = [
    { p: 'Temp_C',    score: 92, weight: 0.40, c: hf.hHealthy,  cls: 'Healthy' },
    { p: 'pH',        score: 12, weight: 0.30, c: hf.hFailed,   cls: 'Failed' },
    { p: 'Cond_uScm', score: 64, weight: 0.40, c: hf.hDegraded, cls: 'Degraded' },
    { p: 'Turb_FNU',  score: 78, weight: 0.15, c: hf.hHealthy,  cls: 'Healthy' },
    { p: 'Flow_cfs',  score: 95, weight: 0.15, c: hf.hHealthy,  cls: 'Healthy' },
  ];
  return (
    <div style={{ paddingLeft: 16, borderLeft: `1px solid ${hf.rule}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>
          Pilot <span style={{ fontFamily: '"JetBrains Mono", monospace' }}>09361500</span> · bileşen kırılımı
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '85px 1fr 30px 56px', gap: '4px 8px', alignItems: 'center', fontSize: 10.5 }}>
        {rows.map((r, i) => (
          <React.Fragment key={i}>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.ink }}>
              {r.p}<br/><span style={{ color: hf.text3, fontSize: 8.5 }}>w={r.weight}</span>
            </div>
            <div style={{
              height: 13, background: hf.panel, borderRadius: 2, position: 'relative', overflow: 'hidden',
            }}>
              {/* Threshold marks at 40, 60, 80 */}
              {[40, 60, 80].map(t => (
                <span key={t} style={{
                  position: 'absolute', left: `${t}%`, top: 0, bottom: 0, width: 0.5, background: hf.borderS,
                }} />
              ))}
              <div style={{ width: `${r.score}%`, height: '100%', background: r.c, borderRadius: '2px 0 0 2px' }} />
            </div>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 700, color: hf.ink, textAlign: 'right' }}>
              {r.score}
            </div>
            <div style={{ fontSize: 9.5, color: r.cls === 'Failed' ? hf.alert : r.cls === 'Degraded' ? '#9A6F00' : hf.text2, fontWeight: 600 }}>
              {r.cls}
            </div>
          </React.Fragment>
        ))}
      </div>
      <div style={{
        marginTop: 9, padding: '6px 8px', background: hf.panel, borderRadius: 3,
        fontSize: 10, fontFamily: '"JetBrains Mono", monospace', color: hf.text2,
      }}>
        kompozit = 0.40·flag + 0.30·drift + 0.15·noise + 0.15·consistency
      </div>
    </div>
  );
}

function HFMaintenanceList() {
  const items = [
    { p: 'P1', t: 'pH sensörü (5×) — kalibre / değiştir', sub: 'FLATLINE>%77 · drift>19 pencere · tüm WQ ist.', lvl: 'alert' },
    { p: 'P2', t: 'Cond — Durango saha kontrolü',         sub: 'compliance_concern · skor=12', lvl: 'warning' },
    { p: 'P3', t: 'Turb — Tacoma gürültü tabanı',         sub: 'noise_ratio>0.4 son 60g', lvl: 'watch' },
  ];
  return (
    <div style={{ paddingLeft: 16, borderLeft: `1px solid ${hf.rule}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink }}>Bakım Önerisi</div>
        <span style={{ fontSize: 9.5, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>3 öncelikli</span>
      </div>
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
    </div>
  );
}

function HFHealthStrip() {
  return (
    <HFCard padded={false} style={{ height: '100%' }}>
      <div style={{ padding: '12px 16px', borderBottom: `1px solid ${hf.border}` }}>
        <HFPanelHeader
          title="Sistem Sağlığı"
          sub="9 istasyon · 5 parametre × 4 bileşen kompozit skoru"
          action={
            <div style={{ display: 'flex', gap: 10, fontSize: 11, fontFamily: '"JetBrains Mono", monospace' }}>
              <span><b style={{ color: hf.hHealthy }}>24</b> <span style={{ color: hf.text3 }}>Healthy</span></span>
              <span><b style={{ color: '#9A6F00' }}>8</b> <span style={{ color: hf.text3 }}>Degraded</span></span>
              <span><b style={{ color: '#B45309' }}>2</b> <span style={{ color: hf.text3 }}>Suspect</span></span>
              <span><b style={{ color: hf.alert }}>5</b> <span style={{ color: hf.text3 }}>Failed</span></span>
              <span style={{ color: hf.text3 }}>· toplam <b style={{ color: hf.ink }}>39</b> sensör</span>
            </div>
          }
        />
      </div>
      <div style={{ padding: 14, display: 'grid', gridTemplateColumns: '1.2fr 1fr 0.8fr', gap: 16 }}>
        <HFHealthHeatmap />
        <HFComponentBars />
        <HFMaintenanceList />
      </div>
    </HFCard>
  );
}

window.HFHealthStrip = HFHealthStrip;
