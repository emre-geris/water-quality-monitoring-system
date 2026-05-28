// hifi-cascade-anim.jsx — Ana ekran haritasında kaskad animasyonu playback

// Animasyon controller: 0 → 9 saatlik propagasyon (Durango → Cedar Hill)
// Sahne: kırmızı plume bir noktadan diğerine doğru ilerler, marker'lar tetiklenir.
function HFCascadePlayback({ playing, onComplete }) {
  const [progress, setProgress] = React.useState(0); // 0..1
  const rafRef = React.useRef(null);
  const startRef = React.useRef(null);

  React.useEffect(() => {
    if (!playing) {
      setProgress(0);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    const duration = 4000; // 4 saniye = 6.2 saat sahne
    const tick = (ts) => {
      if (!startRef.current) startRef.current = ts;
      const t = Math.min(1, (ts - startRef.current) / duration);
      setProgress(t);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else {
        startRef.current = null;
        onComplete && onComplete();
      }
    };
    startRef.current = null;
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [playing]);

  if (!playing) return null;

  // Convert progress (0..1) to hours (0..6.2) and to map position
  const hours = (progress * 6.2).toFixed(1);
  const arrivalSoon = progress > 0.85;

  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 500,
    }}>
      {/* Progress banner — top center of map */}
      <div style={{
        position: 'absolute', top: 60, left: '50%', transform: 'translateX(-50%)',
        background: hf.alert, color: '#fff', borderRadius: 5, padding: '8px 14px',
        boxShadow: '0 6px 20px rgba(239,68,68,0.4)', display: 'flex', alignItems: 'center', gap: 12,
        fontFamily: 'Inter, sans-serif',
      }}>
        <span style={{ width: 8, height: 8, background: '#fff', borderRadius: '50%', animation: 'hf-blink 0.6s infinite' }} />
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Kaskad simülasyonu</span>
        <span style={{
          padding: '2px 8px', background: 'rgba(255,255,255,0.2)', borderRadius: 3,
          fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 700,
        }}>T+{hours}h</span>
        <span style={{ fontSize: 11, fontWeight: 500 }}>
          {arrivalSoon ? '⚠ Cedar Hill\'e varış yakın · saha bildir' : 'Durango (#6) → Cedar Hill (#7) propagasyon'}
        </span>
      </div>

      {/* Progress bar — bottom of map */}
      <div style={{
        position: 'absolute', bottom: 84, left: 16, right: 16,
        background: hf.card, border: `1px solid ${hf.border}`, borderRadius: 5,
        padding: '8px 12px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <span style={{ fontSize: 10.5, color: hf.text3, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>Plume ilerlemesi</span>
          <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 700, color: hf.alert }}>
            {(progress * 100).toFixed(0)}% · {hours}h / 6.2h
          </span>
        </div>
        <div style={{ height: 8, background: hf.panel, borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
          <div style={{
            width: `${progress * 100}%`, height: '100%',
            background: `linear-gradient(90deg, ${hf.alert} 0%, ${hf.emergency} 100%)`,
            borderRadius: 2, transition: 'width 0.05s linear',
          }} />
        </div>
      </div>

      <style>{`
        @keyframes hf-blink { 0%, 100% { opacity: 1 } 50% { opacity: 0.3 } }
      `}</style>
    </div>
  );
}

function HFCascadePlayButton({ onPlay }) {
  return (
    <button onClick={onPlay} style={{
      position: 'absolute', bottom: 14, right: 14, zIndex: 400,
      padding: '8px 14px', background: hf.card, border: `1px solid ${hf.alert}`,
      borderRadius: 5, color: hf.alert, fontSize: 11.5, fontWeight: 600,
      display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer',
      boxShadow: '0 2px 8px rgba(239,68,68,0.18)',
      fontFamily: 'Inter, sans-serif',
    }}>
      <span style={{ fontSize: 13 }}>▶</span> Kaskadı oynat
    </button>
  );
}

window.HFCascadePlayback = HFCascadePlayback;
window.HFCascadePlayButton = HFCascadePlayButton;
