// hifi-page-archive.jsx — Sayfa 3: Olay Arşivi
// Üst: filtre bar + 10 GT olay rozet şeridi
// Alt: alarm tablosu/heatmap toggle (sol) + Olay Detay panel (sağ)

// Sonuç sınıfı meta (GERÇEK event_validation success_current_only / success_with_cascade'ten türetilir)
const RESULT_META = {
  hit:     { color: hf.hHealthy, icon: '✓', label: 'Anlık yakalandı',        txt: '#3F6B33' },
  cascade: { color: hf.blue500,  icon: '↪', label: 'Kaskad ile yakalandı',    txt: '#1E40AF' },
  miss:    { color: hf.alert,    icon: '✗', label: 'Beklenti karşılanmadı',   txt: '#991B1B' },
};

// API event_validation satırını arşiv kart/panel şekline çevirir (GERÇEK)
function _mapEvents(apiEvents) {
  return (apiEvents || []).map((e, i) => {
    const result = e.success_current_only ? 'hit' : (e.success_with_cascade ? 'cascade' : 'miss');
    const stations = String(e.stations || '').split(',').map((s) => s.trim()).filter(Boolean);
    return {
      id: 'ev' + i, raw: e,
      date: String(e.event_start || '').slice(0, 10),
      name: e.event,
      expected: e.expected_min_level,
      actual: e.max_level,
      actualCurrent: e.max_level_current,
      actualCascade: e.max_level_cascade,
      result,
      lead: e.lead_time_days,
      triggeredBy: e.triggered_by,
      score: e.max_score,
      stations,
      featured: /gold/i.test(e.event || ''),
    };
  });
}

// Olay seviyesi → sayısal rank (Min seviye filtresi için)
const _ARCH_RANK = { 'Yok': 0, 'Gözlem': 1, 'Uyarı': 2, 'Alarm': 3, 'Acil Durum': 4, 'Acil': 4 };

// Olay adından sebep kategorisi türet (GT olaylarının adı sebebi içerir)
function _eventCause(name) {
  const n = (name || '').toLowerCase();
  if (/gold king|spill|maden|mine/.test(n)) return 'Maden/Spill';
  if (/storm|fırtına|firtina/.test(n)) return 'Fırtına';
  if (/snowmelt|kar erime/.test(n)) return 'Kar erimesi';
  if (/drought|kurak/.test(n)) return 'Kuraklık';
  if (/monsoon|muson/.test(n)) return 'Muson';
  return 'Diğer';
}

// Filtre çubuğu dropdown'ları için ortak <select> stili
const _ARCH_SELECT_STYLE = {
  padding: '5px 8px', background: hf.card, border: `1px solid ${hf.border}`,
  borderRadius: 4, fontSize: 11.5, color: hf.ink, fontFamily: 'Inter, sans-serif', cursor: 'pointer',
};

// ── Filter bar ──────────────────────────────────────────────────
function HFArchiveFilters({ view, setView, totalAlarms, nEvents, minLevel, setMinLevel,
                            yearFilter, setYearFilter, years, stationFilter, setStationFilter,
                            stationOpts, causeFilter, setCauseFilter, causeOpts }) {
  return (
    <div style={{
      background: hf.card, borderBottom: `1px solid ${hf.border}`,
      padding: '10px 24px', display: 'flex', alignItems: 'center', gap: 12,
    }}>
      <span style={{ fontSize: 11.5, color: hf.text2, fontWeight: 500 }}>Filtre:</span>
      {/* Tarih (yıl) — GERÇEK olay yılları */}
      <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} style={_ARCH_SELECT_STYLE}>
        <option value="all">Tüm yıllar</option>
        {(years || []).map((y) => <option key={y} value={String(y)}>{y}</option>)}
      </select>
      {/* İstasyon — olayda değerlendirilen istasyona göre */}
      <select value={stationFilter} onChange={(e) => setStationFilter(e.target.value)} style={_ARCH_SELECT_STYLE}>
        <option value="all">Tüm istasyonlar</option>
        {(stationOpts || []).map((s) => <option key={s.code} value={s.code}>{s.code} · {s.short}</option>)}
      </select>
      {/* Sebep — olay adından türetilmiş kategori */}
      <select value={causeFilter} onChange={(e) => setCauseFilter(e.target.value)} style={_ARCH_SELECT_STYLE}>
        <option value="all">Tüm sebepler</option>
        {(causeOpts || []).map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      {/* Min severity */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5 }}>
        <span style={{ color: hf.text2 }}>Min seviye:</span>
        <div style={{ display: 'flex', background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, overflow: 'hidden' }}>
          {['Gözlem', 'Uyarı', 'Alarm', 'Acil'].map((s, i) => {
            const on = minLevel === s;
            return (
              <span key={s} onClick={() => setMinLevel && setMinLevel(s)} style={{
                padding: '4px 10px', fontSize: 11, fontWeight: on ? 600 : 500, color: on ? hf.card : hf.text2,
                background: on ? hf.ink : 'transparent',
                borderRight: i < 3 ? `1px solid ${hf.border}` : 'none', cursor: 'pointer',
              }}>{s}</span>
            );
          })}
        </div>
      </div>
      {/* Match counter */}
      <span style={{ marginLeft: 'auto', fontSize: 11.5, color: hf.text2, fontFamily: '"JetBrains Mono", monospace' }}>
        <b style={{ color: hf.ink }}>{totalAlarms != null ? totalAlarms.toLocaleString('tr-TR') : '…'}</b> alarm · <b style={{ color: hf.ink }}>{nEvents != null ? nEvents : '…'}</b> GT olay
      </span>
      {/* View toggle */}
      <div style={{ display: 'flex', background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 4, overflow: 'hidden' }}>
        {[['list', '☰ Liste'], ['grid', '▦ Isı haritası']].map(([v, l]) => (
          <span key={v} onClick={() => setView(v)} style={{
            padding: '4px 11px', fontSize: 11, fontWeight: 500,
            color: view === v ? hf.card : hf.text2,
            background: view === v ? hf.ink : 'transparent',
            borderRight: v === 'list' ? `1px solid ${hf.border}` : 'none',
            cursor: 'pointer',
          }}>{l}</span>
        ))}
      </div>
    </div>
  );
}

// ── GT olay şeridi (GERÇEK: /api/events) ─────────────────────────
function HFGTEventsStrip({ events, selectedId, setSelected }) {
  const nHit = events.filter((e) => e.result === 'hit').length;
  const nCas = events.filter((e) => e.result === 'cascade').length;
  const nMiss = events.filter((e) => e.result === 'miss').length;
  const total = events.length || 1;
  const recallCur = ((nHit) / total * 100);
  const recallCas = ((nHit + nCas) / total * 100);
  return (
    <div style={{
      background: hf.card, borderBottom: `1px solid ${hf.border}`,
      padding: '12px 24px',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: hf.ink }}>{events.length} Ground-Truth Olay</span>
          <span style={{ marginLeft: 8, fontSize: 11, color: hf.text3 }}>· erken uyarı motoru validation seti</span>
        </div>
        <div style={{ fontSize: 11, fontFamily: '"JetBrains Mono", monospace', color: hf.text2, display: 'flex', gap: 12 }}>
          <span><b style={{ color: hf.hHealthy }}>{nHit}</b> anlık</span>
          <span><b style={{ color: hf.blue500 }}>{nCas}</b> kaskad</span>
          <span><b style={{ color: hf.alert }}>{nMiss}</b> kaçan</span>
          <span style={{ color: hf.text3 }}>· recall <b style={{ color: hf.ink }}>{nHit}/{total} cur</b> · <b style={{ color: hf.ink }}>{nHit + nCas}/{total} cas</b></span>
        </div>
      </div>
      {/* Horizontal scroll cards */}
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(events.length, 1)}, 1fr)`, gap: 8 }}>
        {events.map(ev => {
          const r = RESULT_META[ev.result];
          const selected = selectedId === ev.id;
          return (
            <div key={ev.id} onClick={() => setSelected(ev.id)} style={{
              padding: '8px 9px', background: selected ? hf.panel : hf.card,
              border: `1.5px solid ${selected ? hf.ink : ev.featured ? r.color : hf.border}`,
              borderRadius: 4, cursor: 'pointer', position: 'relative',
              boxShadow: ev.featured ? `0 0 0 2px ${r.color}22` : 'none',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{
                  width: 14, height: 14, background: r.color, color: '#fff', borderRadius: 3,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700,
                }}>{r.icon}</span>
                <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 9.5, color: hf.text3 }}>
                  {ev.date.slice(0, 7)}
                </span>
              </div>
              <div style={{ fontSize: 11, fontWeight: 600, color: hf.ink, marginTop: 4, lineHeight: 1.2 }}>{ev.name}</div>
              <div style={{ fontSize: 9.5, color: r.txt, marginTop: 4, lineHeight: 1.3 }}>
                bekleniyor: <b style={{ fontFamily: '"JetBrains Mono", monospace' }}>{ev.expected}</b><br/>
                gerçekleşen: <b style={{ fontFamily: '"JetBrains Mono", monospace' }}>{ev.actual}</b>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Alarm tablosu (GERÇEK: /api/alarms = alarms_unified) ─────────
const _LVL2SEV = { 'Yok': 'none', 'Gözlem': 'watch', 'Uyarı': 'warning', 'Alarm': 'alert', 'Acil Durum': 'emergency' };
const _TYPE_TR = { current: 'anlık', cascade: 'kaskad', preemptive: 'preemptive', seasonal: 'mevsimsel' };
function _shortNameA(code) {
  const s = (window.STATIONS || []).find((x) => x.code === code);
  return s ? s.short : '';
}
function HFAlarmTable({ alarms, total }) {
  const rows = (alarms || []).slice()
    .sort((a, b) => (new Date(b.date) - new Date(a.date)) || (b.score - a.score))
    .slice(0, 60);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: '10px 14px', borderBottom: `1px solid ${hf.border}`,
        display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
      }}>
        <div>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: hf.ink }}>Tüm alarmlar</span>
          <span style={{ marginLeft: 6, fontSize: 11, color: hf.text3 }}>· en yeni {rows.length} gösteriliyor</span>
        </div>
        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: hf.text3 }}>{total != null ? total.toLocaleString('tr-TR') : (alarms || []).length} toplam</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
          <thead style={{ background: hf.panel, position: 'sticky', top: 0 }}>
            <tr style={{ borderBottom: `1px solid ${hf.border}` }}>
              {['Tarih', 'İstasyon', 'Tür', 'Seviye', 'Skor', 'Lead time'].map(h => (
                <th key={h} style={{
                  padding: '7px 12px', textAlign: 'left', fontSize: 10.5, color: hf.text3, fontWeight: 600,
                  textTransform: 'uppercase', letterSpacing: '0.04em',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const sev = _LVL2SEV[r.level] || 'none';
              const lead = r.lead_time;
              return (
                <tr key={r.alarm_id != null ? r.alarm_id : i} style={{ borderBottom: `1px solid ${hf.rule}` }}>
                  <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.text2 }}>{String(r.date || '').slice(0, 10)}</td>
                  <td style={{ padding: '7px 12px' }}>
                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontWeight: 600, color: hf.ink }}>{r.site_no}</span>
                    <span style={{ color: hf.text3, marginLeft: 4 }}>· {_shortNameA(r.site_no)}</span>
                  </td>
                  <td style={{ padding: '7px 12px' }}>
                    <span style={{ padding: '1px 6px', background: hf.panel, color: hf.text2, borderRadius: 3, fontFamily: '"JetBrains Mono", monospace', fontSize: 10, fontWeight: 500 }}>
                      {_TYPE_TR[r.alarm_type] || r.alarm_type}
                    </span>
                  </td>
                  <td style={{ padding: '7px 12px' }}><HFSeverityChip level={sev} compact /></td>
                  <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>{r.score != null ? Math.round(r.score) : '—'}</td>
                  <td style={{ padding: '7px 12px', fontFamily: '"JetBrains Mono", monospace', color: lead == null ? hf.text3 : (lead > 0 ? hf.hHealthy : hf.alert) }}>
                    {lead == null ? '—' : (lead > 0 ? '+' : '') + (Math.round(lead * 10) / 10)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Isı haritası (GERÇEK: /api/alarm-heatmap) istasyon × ay max seviye ─
function HFAlarmHeatmap({ heatmap }) {
  const y0 = (heatmap && heatmap.year_start) || 2014;
  const y1 = (heatmap && heatmap.year_end) || 2026;
  const years = y1 - y0 + 1;
  const bySite = (heatmap && heatmap.by_site) || {};
  // (site, yıl-index, ay) → tasarım SEV anahtarı
  function maxSev(siteCode, y, m) {
    const ym = `${y0 + y}-${String(m + 1).padStart(2, '0')}`;
    const lvl = (bySite[siteCode] || {})[ym];
    return _LVL2SEV[lvl] || 'none';
  }
  const months = ['O', 'Ş', 'M', 'N', 'M', 'H', 'T', 'A', 'E', 'E', 'K', 'A'];
  // Render: 9 rows × 132 cols (132 = 11 yr × 12 mo)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${hf.border}` }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: hf.ink }}>Isı Haritası</span>
        <span style={{ marginLeft: 6, fontSize: 11, color: hf.text3 }}>· istasyon × ay · hücre = max seviye</span>
      </div>
      <div style={{ padding: 14, flex: 1, overflow: 'auto' }}>
        {/* Year axis */}
        <div style={{ display: 'grid', gridTemplateColumns: `90px repeat(${years}, 1fr)`, gap: 0, marginBottom: 4 }}>
          <div></div>
          {Array.from({ length: years }).map((_, y) => (
            <div key={y} style={{
              fontSize: 9.5, fontFamily: '"JetBrains Mono", monospace',
              color: hf.text3, textAlign: 'center', fontWeight: 600,
              borderRight: y < years - 1 ? `1px solid ${hf.rule}` : 'none',
            }}>{y0 + y}</div>
          ))}
        </div>
        {/* Rows */}
        {STATIONS.map((s, si) => (
          <div key={si} style={{
            display: 'grid', gridTemplateColumns: `90px repeat(${years}, 1fr)`, gap: 0,
            marginBottom: 3, alignItems: 'center',
          }}>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: hf.ink, fontWeight: 600 }}>
              {s.code}
            </div>
            {Array.from({ length: years }).map((_, y) => (
              <div key={y} style={{
                display: 'flex', gap: 1,
                borderRight: y < years - 1 ? `1px solid ${hf.border}` : 'none',
                paddingRight: y < years - 1 ? 1 : 0,
              }}>
                {Array.from({ length: 12 }).map((_, m) => {
                  const lvl = maxSev(s.code, y, m);
                  return (
                    <div key={m} style={{
                      flex: 1, height: 16,
                      background: SEV[lvl].color,
                      opacity: lvl === 'none' ? 0.25 : 1,
                      borderRadius: 1,
                    }} title={`${s.code} · ${y0 + y}-${(m + 1).toString().padStart(2, '0')} · ${SEV[lvl].label}`} />
                  );
                })}
              </div>
            ))}
          </div>
        ))}
        {/* Legend */}
        <div style={{ marginTop: 14, display: 'flex', gap: 14, fontSize: 10, color: hf.text2 }}>
          {Object.entries(SEV).map(([k, v]) => (
            <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span style={{ width: 12, height: 12, background: v.color, opacity: k === 'none' ? 0.25 : 1, borderRadius: 1.5 }} />
              {v.label}
            </span>
          ))}
          <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', color: hf.text3 }}>
            {STATIONS.length} ist × {years * 12} ay = {STATIONS.length * years * 12} hücre · hover detay için
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Event detail panel (right) ──────────────────────────────────
function HFEventDetailPanel({ event }) {
  const r = RESULT_META[event.result];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{
        padding: '12px 14px', borderBottom: `1px solid ${hf.border}`,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              width: 18, height: 18, background: r.color, color: '#fff', borderRadius: 3,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700,
            }}>{r.icon}</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: hf.ink }}>{event.name}</span>
          </div>
          <div style={{ fontSize: 10.5, color: hf.text2, marginTop: 4, fontFamily: '"JetBrains Mono", monospace' }}>
            {event.date} · {event.stations.length} istasyon etkilendi
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {event.featured && (
            <button onClick={() => HF_BUS.select({ type: 'goto', page: 'goldking' })} style={{
              padding: '5px 10px', fontSize: 11, fontWeight: 600,
              background: hf.alert, color: '#fff', border: 'none', borderRadius: 4, cursor: 'pointer',
              display: 'inline-flex', alignItems: 'center', gap: 4,
            }}>Vaka çalışmasını aç →</button>
          )}
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '14px' }}>
        {/* Result summary */}
        <div style={{
          background: event.result === 'miss' ? '#FEF2F2' : (event.result === 'cascade' ? '#EFF6FF' : '#F0FDF4'),
          border: `1px solid ${r.color}`, borderRadius: 4, padding: '10px 12px', marginBottom: 14,
        }}>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.05em', color: r.txt, fontWeight: 700, marginBottom: 4 }}>
            {r.label}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 11 }}>
            <div>
              <div style={{ color: hf.text3, fontSize: 10 }}>Beklenen</div>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontWeight: 700, color: hf.ink, fontSize: 12.5 }}>{event.expected}</div>
            </div>
            <div>
              <div style={{ color: hf.text3, fontSize: 10 }}>Gerçekleşen</div>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontWeight: 700, color: r.txt, fontSize: 12.5 }}>{event.actual}</div>
            </div>
          </div>
        </div>

        {/* Recall ayrıştırması — GERÇEK event_validation (current vs cascade) */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink, marginBottom: 6 }}>Yakalama ayrıştırması</div>
          <div style={{ background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 3, padding: '10px 12px' }}>
            {[
              ['Anlık (current)', event.actualCurrent, event.raw.success_current_only],
              ['Kaskad dahil', event.actualCascade, event.raw.success_with_cascade],
            ].map(([lbl, lvl, ok], i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', borderBottom: i === 0 ? `1px solid ${hf.rule}` : 'none' }}>
                <span style={{
                  width: 14, height: 14, borderRadius: '50%', background: ok ? hf.hHealthy : hf.alert,
                  color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 700,
                }}>{ok ? '✓' : '✗'}</span>
                <span style={{ fontSize: 11, color: hf.ink }}>{lbl}</span>
                <span style={{ marginLeft: 'auto', fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 700, color: ok ? hf.hHealthy : hf.text2 }}>{lvl || '—'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Olay metrikleri — GERÇEK */}
        <div style={{ marginBottom: 14, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            ['Tetikleyen', event.triggeredBy || '—'],
            ['Lead time', event.lead != null ? `${event.lead} gün` : '—'],
            ['Max skor', event.score != null ? Math.round(event.score) + '/100' : '—'],
            ['Etkilenen ist.', String(event.stations.length)],
          ].map(([k, v], i) => (
            <div key={i} style={{ background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 3, padding: '8px 10px' }}>
              <div style={{ fontSize: 9.5, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{k}</div>
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 13, fontWeight: 700, color: hf.ink, marginTop: 2 }}>{v}</div>
            </div>
          ))}
        </div>

        {/* Etkilenen istasyonlar — zincirde vurgulu (GERÇEK event.stations) */}
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: hf.ink, marginBottom: 6 }}>Değerlendirme istasyonları</div>
          <div style={{ background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 3, padding: 10 }}>
            <svg viewBox="0 0 340 44" width="100%" height="44">
              <path d="M14,22 L326,22" stroke={hf.blue500} strokeWidth="2" opacity="0.7" />
              {STATIONS.map((s, i) => {
                const x = 14 + (i / Math.max(STATIONS.length - 1, 1)) * 312;
                const hit = event.stations.includes(s.code);
                const c = hit ? (SEV[r.icon === '✗' ? 'alert' : 'emergency'].color) : hf.none;
                return (
                  <g key={s.code}>
                    <circle cx={x} cy={22} r={hit ? 8 : 5} fill={hit ? c : hf.text4} stroke="#fff" strokeWidth="1.5" />
                    <text x={x} y={25} textAnchor="middle" fontFamily='"JetBrains Mono", monospace' fontSize="8" fontWeight="700" fill={hit ? '#fff' : hf.text2}>{s.i}</text>
                    <title>{s.code} · {s.short}</title>
                  </g>
                );
              })}
            </svg>
            <div style={{ marginTop: 6, fontSize: 10, color: hf.text3, fontFamily: '"JetBrains Mono", monospace' }}>
              {event.stations.join(', ') || '—'}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12, fontSize: 9.5, color: hf.text3, lineHeight: 1.5 }}>
          Kaynak: event_validation.parquet (Faz 14/03). Derin sebep/parametre analizi için
          {event.featured ? ' Gold King vaka çalışması' : ' ilgili istasyon detay sayfası'}.
        </div>
      </div>
    </div>
  );
}

// ── Page composer (GERÇEK: /api/events + /api/alarms + /api/alarm-heatmap) ──
function HiFiPageArchive() {
  const W = 1440, H = 940, P = 16;
  const [view, setView] = React.useState('list');
  const [events, setEvents] = React.useState([]);
  const [alarms, setAlarms] = React.useState([]);
  const [heatmap, setHeatmap] = React.useState(null);
  const [selectedId, setSelectedId] = React.useState(null);
  const [minLevel, setMinLevel] = React.useState('Gözlem');  // Min seviye filtresi (Gözlem = hepsi)
  const [yearFilter, setYearFilter] = React.useState('all');
  const [stationFilter, setStationFilter] = React.useState('all');
  const [causeFilter, setCauseFilter] = React.useState('all');

  React.useEffect(() => {
    const w = window.WQ || {};
    // events bootstrap'ta yüklendi (window.WQ.events); alarms + heatmap lazy çekilir
    setEvents(_mapEvents(w.events || []));
    if (w.alarms) w.alarms().then(setAlarms).catch(() => setAlarms([]));
    if (w.alarmHeatmap) w.alarmHeatmap().then(setHeatmap).catch(() => setHeatmap(null));
  }, []);

  // Varsayılan seçim: featured (Gold King) varsa o, yoksa ilk olay
  React.useEffect(() => {
    if (selectedId == null && events.length) {
      const gk = events.find((e) => e.featured);
      setSelectedId(gk ? gk.id : events[0].id);
    }
  }, [events, selectedId]);

  const event = events.find((e) => e.id === selectedId) || events[0] || null;
  const totalAlarms = (window.WQ && window.WQ.summary) ? window.WQ.summary.total_alarms : null;
  const mainH = H - 56 - 44 - 142;
  // Filtre opsiyon listeleri (GERÇEK olaylardan türetilir)
  const years = [...new Set(events.map((e) => (e.date || '').slice(0, 4)).filter(Boolean))].sort();
  const stationOpts = (window.STATIONS || []).filter((s) =>
    events.some((e) => e.stations.includes(s.code)));
  const causeOpts = [...new Set(events.map((e) => _eventCause(e.name)))].sort();

  // Aktif filtreler (AND) — Min seviye + yıl + istasyon + sebep
  const _minRank = _ARCH_RANK[minLevel] || 0;
  const shownEvents = events.filter((e) =>
    (_ARCH_RANK[e.actual] || 0) >= _minRank
    && (yearFilter === 'all' || (e.date || '').slice(0, 4) === yearFilter)
    && (stationFilter === 'all' || e.stations.includes(stationFilter))
    && (causeFilter === 'all' || _eventCause(e.name) === causeFilter));

  return (
    <div style={{ width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif', color: hf.ink }}>
      <HFTopBar activePage="archive" breadcrumb={
        <>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', color: hf.ink, fontWeight: 600 }}>
            {totalAlarms != null ? totalAlarms.toLocaleString('tr-TR') : '…'} alarm
          </span>
          <span style={{ color: hf.text3 }}>·</span>
          <span style={{ color: hf.text3 }}>2014–2026</span>
        </>
      } />
      <HFArchiveFilters view={view} setView={setView} totalAlarms={totalAlarms} nEvents={shownEvents.length}
        minLevel={minLevel} setMinLevel={setMinLevel}
        yearFilter={yearFilter} setYearFilter={setYearFilter} years={years}
        stationFilter={stationFilter} setStationFilter={setStationFilter} stationOpts={stationOpts}
        causeFilter={causeFilter} setCauseFilter={setCauseFilter} causeOpts={causeOpts} />
      <HFGTEventsStrip events={shownEvents} selectedId={selectedId} setSelected={setSelectedId} />
      <div style={{ padding: P, height: mainH }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gridTemplateRows: `${mainH - P * 2}px`, gap: P, height: '100%' }}>
          <HFCard padded={false} style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {view === 'list' ? <HFAlarmTable alarms={alarms} total={totalAlarms} /> : <HFAlarmHeatmap heatmap={heatmap} />}
          </HFCard>
          <HFCard padded={false} style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {event ? <HFEventDetailPanel event={event} /> : <div style={{ padding: 16, color: hf.text3, fontSize: 12 }}>yükleniyor…</div>}
          </HFCard>
        </div>
      </div>
    </div>
  );
}

window.HiFiPageArchive = HiFiPageArchive;
