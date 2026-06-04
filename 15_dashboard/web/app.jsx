// app.jsx — Uygulama kabuğu: üst navigasyon + sayfa router + bootstrap.
// loadWQ() (hifi-data.jsx) önce çalışır → globaller (POLLUTION_SOURCES, GOLD_KING, WQ)
// dolar → sonra render. Her sayfa ErrorBoundary ile sarılır ki tek bir sayfanın inline
// veri bağımlılığı tüm uygulamayı düşürmesin.

// ── Üst navigasyon ────────────────────────────────────────────────────────
function WQNav({ page, setPage, onStartTour }) {
  const [asOf, setAsOf] = useAsOf();
  const items = [
    ['landing', 'Genel Bakış'], ['main', 'Canlı Panel'], ['station', 'İstasyon'],
    ['goldking', 'Gold King 2015'], ['method', 'Metodoloji'],
    ['compare', 'Model Karşılaştırma'], ['arch', 'Mimari'], ['archive', 'Arşiv'],
  ];
  const s = (window.WQ && window.WQ.summary) || {};
  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 2000, display: 'flex', gap: 4, alignItems: 'center',
      padding: '8px 16px', background: '#111827', color: '#fff', fontFamily: 'Inter, sans-serif',
      boxShadow: '0 1px 4px rgba(0,0,0,0.25)', overflowX: 'auto',
    }}>
      <span style={{ fontWeight: 700, fontSize: 13, marginRight: 10, whiteSpace: 'nowrap' }}>
        WQ-Animas <span style={{ color: '#9CA3AF', fontWeight: 400, fontSize: 11 }}>Erken Uyarı</span>
      </span>
      {items.map(([k, label]) => (
        <button key={k} onClick={() => setPage(k)} style={{
          padding: '5px 11px', borderRadius: 5, border: 'none', cursor: 'pointer', whiteSpace: 'nowrap',
          fontSize: 12, fontWeight: page === k ? 600 : 400,
          background: page === k ? '#2171B5' : 'transparent', color: page === k ? '#fff' : '#D1D5DB',
        }}>{label}</button>
      ))}
      {/* Proje turu başlat butonu — 7 adımlı jüri sunum modu (her zaman sağa yaslı) */}
      <button onClick={onStartTour} title="7 adımlı proje turu" style={{
        marginLeft: 'auto', padding: '4px 10px', borderRadius: 5, cursor: 'pointer',
        whiteSpace: 'nowrap', background: '#FCD34D', color: '#111827',
        border: 'none', fontSize: 11.5, fontWeight: 700, fontFamily: 'Inter, sans-serif',
      }}>▶ Proje turu</button>
      {asOf && (
        <span onClick={() => setAsOf(null)} title="Canlı'ya dön"
          style={{
            marginLeft: 8, display: 'inline-flex', alignItems: 'center', gap: 7,
            padding: '4px 10px', borderRadius: 5, cursor: 'pointer', whiteSpace: 'nowrap',
            background: '#2171B5', color: '#fff', fontSize: 11.5, fontWeight: 600,
            fontFamily: '"JetBrains Mono", monospace',
          }}>
          ⏱ {asOf} · zaman makinesi <span style={{ fontWeight: 700, opacity: 0.85 }}>✕ canlıya dön</span>
        </span>
      )}
      {s.total_alarms != null && (
        <span style={{
          marginLeft: 12, fontFamily: '"JetBrains Mono", monospace', fontSize: 11,
          color: '#9CA3AF', whiteSpace: 'nowrap',
        }}>
          {s.total_alarms.toLocaleString('tr-TR')} alarm · recall {s.recall_current_only}/{s.n_events} cur · {s.recall_with_cascade}/{s.n_events} cas
        </span>
      )}
    </div>
  );
}

// ── Hata sınırı (bir sayfa kırılırsa diğerleri çalışmaya devam etsin) ─────
class WQBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (this.state.err) {
      return (
        <div style={{ padding: 28, maxWidth: 760, fontFamily: 'Inter, sans-serif', color: '#4B5563' }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#991B1B', marginBottom: 8 }}>
            Bu sayfa render edilemedi
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.5 }}>
            Bu tasarım sayfası henüz gerçek veriye tam bağlanmamış olabilir (inline tasarım verisi
            bekliyor). Canlı veriye bağlı sayfalar: <b>Genel Bakış · Canlı Panel · Gold King 2015</b>.
          </p>
          <pre style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: 11, background: '#F4F5F7',
            border: '1px solid #E5E7EB', borderRadius: 6, padding: 12, overflow: 'auto',
            color: '#7C2D12', whiteSpace: 'pre-wrap',
          }}>{String((this.state.err && this.state.err.stack) || this.state.err)}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Sabit-genişlikli (1440px) tasarım sayfasını pencere genişliğine ölçekle ─
// Sayfalar 1440px sabit; dar ekranda sağ/sol kırpılmasın diye orantılı küçültülür.
function ScaleToFit({ designWidth = 1440, children }) {
  const [vw, setVw] = React.useState(window.innerWidth);
  const innerRef = React.useRef(null);
  const [innerH, setInnerH] = React.useState(940);
  React.useEffect(() => {
    const onR = () => setVw(window.innerWidth);
    window.addEventListener('resize', onR);
    return () => window.removeEventListener('resize', onR);
  }, []);
  // İçerik yüksekliğini ResizeObserver ile izle; yalnız DEĞİŞTİĞİNDE state'e yaz.
  // (Eski sürüm bağımlılık dizisi olmadan her render'da setState yapıyordu — reflow/loop riski.)
  React.useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.offsetHeight;
      setInnerH((prev) => (prev === h ? prev : h));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = Math.min(1, (vw - 24) / designWidth);
  return (
    <div style={{ width: designWidth * scale, height: innerH * scale, margin: '0 auto' }}>
      <div ref={innerRef} style={{ width: designWidth, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        {children}
      </div>
    </div>
  );
}

// ── Router ────────────────────────────────────────────────────────────────
function WQApp() {
  const [page, setPage] = React.useState('landing');
  const [station, setStation] = React.useState('09361500');
  const [tourActive, setTourActive] = React.useState(false);
  const [tourStep, setTourStep] = React.useState(0);

  React.useEffect(() => {
    return HF_BUS.onSelect((d) => {
      if (d && d.type === 'station') {
        if (d.code) setStation(d.code);
        setPage('station');
      } else if (d && d.type === 'goto' && d.page) {
        // sayfa adını router anahtarına eşle (örn. 'goldking', 'hifi-goldking' → 'goldking')
        const key = String(d.page).replace(/^hifi-/, '');
        setPage(key);
      }
    });
  }, []);

  function renderPage() {
    switch (page) {
      case 'main':     return <HiFiV1bMain />;
      case 'landing':  return <HiFiPageLanding onNav={setPage} />;
      case 'station':  return <HiFiPageStation code={station} site_no={station} />;
      case 'goldking': return <HiFiPageGoldKing />;
      case 'method':   return <HiFiPageMethod />;
      case 'compare':  return <HiFiPageCompare />;
      case 'arch':     return <HiFiPageArch />;
      case 'archive':  return <HiFiPageArchive />;
      default:         return <HiFiV1bMain />;
    }
  }

  // Tur ilerlerken adımın sayfasına otomatik geç (HFGuidedTour setHighlight'i çağırır)
  const tourSetHighlight = (p) => setPage(String(p || '').replace(/^hifi-/, ''));
  const startTour = () => { setTourStep(0); setTourActive(true); };

  return (
    <div>
      <WQNav page={page} setPage={setPage} onStartTour={startTour} />
      <div style={{ padding: '12px 0 32px', background: '#efece5', minHeight: 'calc(100vh - 48px)' }}>
        <WQBoundary key={page}>
          <ScaleToFit>{renderPage()}</ScaleToFit>
        </WQBoundary>
      </div>
      {/* Rehberli tur overlay — ScaleToFit dışında, position:fixed gerçek viewport koordinatlarıyla */}
      <HFGuidedTour active={tourActive} currentStep={tourStep} setStep={setTourStep}
                    onExit={() => setTourActive(false)} setHighlight={tourSetHighlight} />
    </div>
  );
}

// ── Bootstrap: önce gerçek veriyi yükle, sonra render et ──────────────────
window.loadWQ().then(() => {
  ReactDOM.createRoot(document.getElementById('root')).render(<WQApp />);
}).catch((err) => {
  document.getElementById('root').innerHTML =
    '<div style="padding:40px;font-family:monospace;color:#991B1B;line-height:1.6">' +
    'API yüklenemedi: ' + err + '<br><br>Backend çalışıyor mu?<br>' +
    '<code>.venv/Scripts/python 15_dashboard/backend/app.py</code></div>';
});
