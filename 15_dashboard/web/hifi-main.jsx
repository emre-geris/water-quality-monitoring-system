// hifi-main.jsx — Hi-Fi V1b ana ekran komposer'ı

function HiFiV1bMain({ mapStyle = 'esriTopo', showPollution = false }) {
  const W = 1440, H = 940, P = 16;
  const colL = 360;
  const colM = 564;
  const colR = 460;
  const gap = 12;
  const bodyH = 600;
  const stripH = 196;
  const [cascadePlaying, setCascadePlaying] = React.useState(false);

  return (
    <div style={{
      width: W, height: H, background: hf.bg, fontFamily: 'Inter, sans-serif',
      color: hf.ink, position: 'relative', overflow: 'hidden',
    }}>
      <HFTopBar />
      <div style={{ padding: `${gap}px ${P}px ${P}px ${P}px` }}>
        <div style={{ display: 'grid', gridTemplateColumns: `${colL}px ${colM}px ${colR}px`, gridTemplateRows: `${bodyH}px`, gap, height: bodyH }}>
          <HFAlarmPanel />
          <HFMapPanel
            tileStyle={mapStyle}
            showPollution={showPollution}
            cascadePlaying={cascadePlaying}
            onCascadePlay={() => setCascadePlaying(true)}
            onCascadeComplete={() => setTimeout(() => setCascadePlaying(false), 1500)}
          />
          <HFForecastPanel />
        </div>
        <div style={{ marginTop: gap, height: stripH }}>
          <HFHealthStrip />
        </div>
      </div>
    </div>
  );
}

window.HiFiV1bMain = HiFiV1bMain;
