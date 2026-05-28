// hifi-guided-tour.jsx — Portfolyo tanıtımı için adımlı sunum modu (7 adım)
// Üst toolbar overlay + sayfa otomatik geçiş + spotlight + insight text

// NOT: sayılar audit-RC HEAD (2026-05-26) pipeline değerlerine göre güncel tutulur.
const TOUR_STEPS = [
  {
    page: 'hifi-main',
    title: 'Ana Ekran',
    insight: '11 yıllık veri · 9 USGS sensör istasyonu · 7.150 alarm (4 tür). Robust-Z %70.7 recall ile birincil yöntem; 5 yöntem konsensüsü. GT recall 9/10 cur · 10/10 cascade.',
    spotlight: null,
  },
  {
    page: 'hifi-main',
    title: 'Alarm Durumu',
    insight: 'Son arşiv gününde istasyon-bazlı sapmalar (canlı akış değil). Cond↑+pH↓ joint imza point_source işaret eder; benzer paterne 2015 Gold King referans. Zaman seçiciyle geçmişe gidilebilir.',
    spotlight: { x: 16, y: 84, w: 360, h: 600 },
  },
  {
    page: 'hifi-main',
    title: 'Harita + Kaskad',
    insight: 'Durango → Cedar Hill tahmini ~6.2 saat (Faz 5 travel time). Kaskad yayılım ve kirlilik kaynakları (NPDES/Superfund/TRI) toggle ile görünür.',
    spotlight: { x: 388, y: 84, w: 564, h: 600 },
  },
  {
    page: 'hifi-main',
    title: '7-Günlük Tahmin',
    insight: 'Per-horizon en iyi model (val-MAE): WQI t+1=SARIMA (MAE 5.62), Cond t+1=XGBoost (13.20). Naif ensemble 9/9 hücrede kaybetti.',
    spotlight: { x: 964, y: 84, w: 460, h: 600 },
  },
  {
    page: 'hifi-station',
    title: 'İstasyon Detayı',
    insight: 'Pilot Durango: 4 eşzamanlı zaman serisi + anomali noktaları + hava bağlamı. Tarih aralığı ve as-of zaman seçiciyle incelenir.',
    spotlight: null,
  },
  {
    page: 'hifi-goldking',
    title: 'Gold King 2015 — Vaka Çalışması',
    insight: '6/9 istasyon etkilendi. Sistem current-only KAÇIRIR (2015 IV sensör boşluğu); cascade + Bonita Peak lab additive ile Acil Durum yakalanır (retrospektif). 4 sebep şeffaf.',
    spotlight: null,
  },
  {
    page: 'hifi-method',
    title: 'Metodoloji',
    insight: '7-aşama pipeline · 5 anomali yöntemi · 12 sebep kategorisi · 4 model × 3 horizon. Eşikler config-driven. Bilinen sınırlar şeffaf belgelenir.',
    spotlight: null,
  },
];

function HFGuidedTour({ active, currentStep, setStep, onExit, setHighlight }) {
  // HOOKS önce — early return'den ÖNCE çağrılmalı (React hooks kuralı)
  React.useEffect(() => {
    if (active) {
      const p = TOUR_STEPS[currentStep] && TOUR_STEPS[currentStep].page;
      if (p && setHighlight) setHighlight(p);
    }
  }, [active, currentStep]);
  if (!active) return null;
  const step = TOUR_STEPS[currentStep];
  const isLast = currentStep === TOUR_STEPS.length - 1;
  const isFirst = currentStep === 0;

  return (
    <>
      {/* Backdrop with spotlight cutout */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 9000, pointerEvents: 'none',
      }}>
        {step.spotlight ? (
          <svg style={{ width: '100%', height: '100%' }} preserveAspectRatio="xMidYMid slice">
            <defs>
              <mask id="hf-tour-mask">
                <rect width="100%" height="100%" fill="white" />
                {/* Spotlight rect — scaled approximately for design canvas */}
                <rect x={step.spotlight.x} y={step.spotlight.y} width={step.spotlight.w} height={step.spotlight.h} fill="black" rx="6" />
              </mask>
            </defs>
            <rect width="100%" height="100%" fill="rgba(15, 23, 42, 0.55)" mask="url(#hf-tour-mask)" />
            <rect x={step.spotlight.x} y={step.spotlight.y} width={step.spotlight.w} height={step.spotlight.h}
                  fill="none" stroke="#FCD34D" strokeWidth="3" rx="6" />
          </svg>
        ) : (
          <div style={{ width: '100%', height: '100%', background: 'rgba(15, 23, 42, 0.30)' }} />
        )}
      </div>

      {/* Top tour bar */}
      <div style={{
        position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)', zIndex: 9100,
        background: '#111827', color: '#fff', borderRadius: 8, padding: '10px 16px',
        boxShadow: '0 12px 32px rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', gap: 16,
        minWidth: 720, maxWidth: 920, fontFamily: 'Inter, sans-serif',
      }}>
        {/* Step counter */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px',
          background: '#FCD34D', color: '#111827', borderRadius: 4, fontSize: 11, fontWeight: 700,
          letterSpacing: '0.04em', textTransform: 'uppercase', fontFamily: '"JetBrains Mono", monospace',
        }}>
          <span>▶</span> Proje turu · {currentStep + 1} / {TOUR_STEPS.length}
        </div>
        {/* Title + insight */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 3 }}>{step.title}</div>
          <div style={{ fontSize: 11.5, color: '#D1D5DB', lineHeight: 1.4 }}>{step.insight}</div>
        </div>
        {/* Controls */}
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => setStep(Math.max(0, currentStep - 1))} disabled={isFirst} style={{
            padding: '6px 12px', fontSize: 11.5, fontWeight: 600,
            background: 'rgba(255,255,255,0.1)', color: isFirst ? '#6B7280' : '#fff',
            border: '1px solid rgba(255,255,255,0.2)', borderRadius: 4,
            cursor: isFirst ? 'not-allowed' : 'pointer',
          }}>← Önceki</button>
          {isLast ? (
            <button onClick={onExit} style={{
              padding: '6px 14px', fontSize: 11.5, fontWeight: 700,
              background: '#FCD34D', color: '#111827', border: 'none', borderRadius: 4, cursor: 'pointer',
            }}>Bitir ✓</button>
          ) : (
            <button onClick={() => setStep(currentStep + 1)} style={{
              padding: '6px 14px', fontSize: 11.5, fontWeight: 700,
              background: '#fff', color: '#111827', border: 'none', borderRadius: 4, cursor: 'pointer',
            }}>Sonraki →</button>
          )}
          <button onClick={onExit} title="Turu kapat" style={{
            padding: '6px 9px', fontSize: 14, lineHeight: 1,
            background: 'transparent', color: '#9CA3AF', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 4, cursor: 'pointer',
          }}>×</button>
        </div>
      </div>

      {/* Progress dots */}
      <div style={{
        position: 'fixed', top: 84, left: '50%', transform: 'translateX(-50%)', zIndex: 9100,
        display: 'flex', gap: 6,
      }}>
        {TOUR_STEPS.map((_, i) => (
          <span key={i} onClick={() => setStep(i)} style={{
            width: i === currentStep ? 26 : 8, height: 8, borderRadius: 4,
            background: i === currentStep ? '#FCD34D' : i < currentStep ? '#6B7280' : 'rgba(255,255,255,0.35)',
            cursor: 'pointer', transition: 'width 0.2s',
          }} />
        ))}
      </div>
    </>
  );
}

window.HFGuidedTour = HFGuidedTour;
window.TOUR_STEPS = TOUR_STEPS;
