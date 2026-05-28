// hifi-leaflet-map.jsx — Gerçek Leaflet harita (OSM tiles + gerçek koordinatlar)

// Animas zincirinin gerçek USGS koordinatları (approximate, gauge konumlarına yakın)
const ANIMAS_STATIONS_GEO = [
  { idx: 0, code: '09358000', short: 'Howardsville', name: 'Animas R at Howardsville, CO',  ll: [37.8367, -107.5972], sev: 'none',    wqi: 91 },
  { idx: 1, code: '09358550', short: 'Silverton',    name: 'Animas R at Silverton, CO',     ll: [37.8120, -107.6645], sev: 'watch',   wqi: 78 },
  { idx: 2, code: '09359010', short: 'bl Silverton', name: 'Animas R bl Silverton, CO',     ll: [37.7795, -107.6810], sev: 'none',    wqi: null },
  { idx: 3, code: '09359500', short: 'Tacoma',       name: 'Animas R nr Tacoma, CO',        ll: [37.6040, -107.7220], sev: 'warning', wqi: 62 },
  { idx: 4, code: '09361000', short: 'abv Durango',  name: 'Animas R abv Durango, CO',      ll: [37.3490, -107.7950], sev: 'none',    wqi: null },
  { idx: 5, code: '09361500', short: 'Durango',      name: 'Animas R at Durango, CO',       ll: [37.2790, -107.8810], sev: 'alert',   wqi: 41 },
  { idx: 6, code: '09363500', short: 'Cedar Hill',   name: 'Animas R nr Cedar Hill, NM',    ll: [36.9160, -107.8820], sev: 'watch',   wqi: 67 },
  { idx: 7, code: '09364010', short: 'bl Aztec',     name: 'Animas R bl Aztec, NM',         ll: [36.7940, -107.9780], sev: 'none',    wqi: null },
  { idx: 8, code: '09364500', short: 'Farmington',   name: 'Animas R at Farmington, NM',    ll: [36.7280, -108.2050], sev: 'none',    wqi: 73 },
];

const _HF_PILOT = '09361500';  // config.FORECAST_PILOT_STATION — Durango

// GERÇEK istasyon listesi (window.STATIONS — gerçek koordinat + kod). STATIONS henüz
// dolmadıysa wireframe ANIMAS_STATIONS_GEO'ya düşer (yalnız ilk render güvenliği için).
function _hfMapGeo() {
  const st = (window.STATIONS || []).filter(
    (s) => Array.isArray(s.ll) && s.ll[0] != null && s.ll[1] != null && !isNaN(s.ll[0]) && !isNaN(s.ll[1]));
  if (!st.length) return ANIMAS_STATIONS_GEO;
  return st.map((s) => ({ idx: s.idx, code: s.code, short: s.short, name: s.name, ll: s.ll, sev: s.alarm || 'none', wqi: s.wqi }));
}

function _hfStationIcon(L, s, sevKey) {
  const sev = SEV[sevKey] || SEV.none;
  const isAlert = sevKey === 'alert' || sevKey === 'emergency';
  const sizePx = (isAlert ? 13 : 11) * 2;
  const isPilot = s.code === _HF_PILOT;
  const html = `
    <div class="hf-marker-wrap">
      <div class="hf-marker ${sevKey}" style="
        width:${sizePx}px;height:${sizePx}px;background:${sev.color};
        font-size:${isAlert ? 11 : 10.5}px;color:${sevKey === 'emergency' ? '#fff' : '#111827'};
      ">${s.idx + 1}</div>
      ${isPilot ? `<div style="position:absolute;top:-12px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:700;color:#111827;text-shadow:0 0 3px #fff;">★</div>` : ''}
    </div>`;
  return L.divIcon({ html, className: '', iconSize: [sizePx, sizePx], iconAnchor: [sizePx / 2, sizePx / 2] });
}

function _hfStationPopup(s, sevKey, st) {
  const sev = SEV[sevKey] || SEV.none;
  const isPilot = s.code === _HF_PILOT;
  const wqi = (st && st.latest_wqi != null) ? st.latest_wqi : s.wqi;
  const cause = (st && st.primary_cause) ? st.primary_cause : null;
  const causeLabel = cause ? (window.WQ ? window.WQ.causeLabel(cause) : cause) : null;
  return `
    <div style="font-family:Inter,sans-serif;">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
        <span style="width:8px;height:8px;background:${sev.color};border-radius:50%;display:inline-block;"></span>
        <b style="font-family:'JetBrains Mono',monospace;font-size:12px;">${s.code}</b>
        ${isPilot ? `<span style="padding:0 5px;background:#111827;color:#fff;font-size:9px;font-weight:700;border-radius:2px;letter-spacing:0.04em;">★ PİLOT</span>` : ''}
      </div>
      <div style="font-size:11px;color:#4B5563;margin-bottom:6px;">${s.name}</div>
      <div style="font-family:'JetBrains Mono',monospace;font-size:11px;line-height:1.5;color:#111827;">
        ${wqi != null ? `WQI · <b>${Math.round(wqi)}</b><br>` : ''}
        ${causeLabel ? `sebep · <span style="padding:0 4px;background:#F3F4F6;border-radius:2px;">${causeLabel}</span><br>` : ''}
        seviye · <b style="color:${sev.color === '#E5E7EB' ? '#4B5563' : sev.color}">${sev.label}</b>
      </div>
    </div>`;
}

function HFLeafletMap({ tileStyle = 'esriTopo', showPollution = false, showCascade = true }) {
  const containerRef = React.useRef(null);
  const mapRef = React.useRef(null);
  const pollutionLayerRef = React.useRef(null);
  const markersRef = React.useRef([]);   // [{ marker, station }] — as-of renk güncellemesi için
  const spreadRef = React.useRef(null);  // tahmini yayılım (kaskad) katmanı — toggle edilir
  const [asOf] = useAsOf();

  React.useEffect(() => {
    if (!containerRef.current || !window.L) return;
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }
    const L = window.L;
    const geo = _hfMapGeo();

    // Create map
    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
      preferCanvas: true,
      scrollWheelZoom: false, // less aggressive in a dashboard
      doubleClickZoom: true,
    });
    map.attributionControl.setPrefix('');

    const bounds = L.latLngBounds(geo.map(s => s.ll));
    map.fitBounds(bounds, { padding: [38, 38] });

    // Tile layer
    const tileUrls = {
      osm: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      cartoLight: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      cartoVoyager: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      esriTopo: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
      esriTerrain: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}',
    };
    const attribs = {
      osm: '© OpenStreetMap',
      cartoLight: '© OSM · © CARTO',
      cartoVoyager: '© OSM · © CARTO',
      esriTopo: 'Tiles © Esri — USGS, NOAA',
      esriTerrain: 'Tiles © Esri',
    };
    L.tileLayer(tileUrls[tileStyle] || tileUrls.esriTopo, {
      attribution: attribs[tileStyle] || attribs.esriTopo,
      maxZoom: 14, minZoom: 7,
    }).addTo(map);
    // Optional: city labels for hillshade style (Esri reference layer)
    if (tileStyle === 'esriTerrain') {
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
        opacity: 0.85,
      }).addTo(map);
    }

    // River polyline (connect markers in chain order)
    const riverCoords = geo.map(s => s.ll);
    L.polyline(riverCoords, {
      color: hf.blue200, weight: 7, opacity: 0.55, lineCap: 'round', lineJoin: 'round',
    }).addTo(map);
    L.polyline(riverCoords, {
      color: hf.blue500, weight: 2.5, opacity: 0.95, lineCap: 'round', lineJoin: 'round',
    }).addTo(map);

    // Pilot (Durango) + komşuları — tahmini yayılım + seyahat süresi etiketleri
    const pidx = Math.max(0, geo.findIndex((s) => s.code === _HF_PILOT));
    const dn = geo[pidx + 1];  // bir aşağı istasyon
    spreadRef.current = null;
    if (dn) {
      // Predicted spread (pilot → downstream, alert) — toggle edilebilir katman grubu
      spreadRef.current = L.layerGroup([
        L.polyline([geo[pidx].ll, dn.ll], { color: hf.alert, weight: 4.5, opacity: 0.18, lineCap: 'round' }),
        L.polyline([geo[pidx].ll, dn.ll], { color: hf.alert, weight: 1.8, opacity: 0.9, lineCap: 'round', dashArray: '6 4' }),
      ]);
      if (showCascade) spreadRef.current.addTo(map);
    }

    // Markers — GERÇEK istasyonlar; renk as-of effect'inde güncellenir
    markersRef.current = [];
    let pilotMarker = null;
    geo.forEach((s) => {
      const sevKey = s.sev || 'none';
      const marker = L.marker(s.ll, { icon: _hfStationIcon(L, s, sevKey), riseOnHover: true }).addTo(map)
        .bindPopup(_hfStationPopup(s, sevKey, null), { closeButton: true, maxWidth: 240 });
      markersRef.current.push({ marker, station: s });
      if (s.code === _HF_PILOT) pilotMarker = marker;
    });

    // Travel time labels (pilot komşuları arası — Faz 5 illüstratif seyahat süresi)
    const travelLabels = [];
    if (geo[pidx - 1]) travelLabels.push({ a: geo[pidx - 1].ll, b: geo[pidx].ll, hours: 7.4 });
    if (dn) travelLabels.push({ a: geo[pidx].ll, b: dn.ll, hours: 6.2 });
    travelLabels.forEach((tt) => {
      const mid = [(tt.a[0] + tt.b[0]) / 2, (tt.a[1] + tt.b[1]) / 2];
      const icon = L.divIcon({
        html: `<div class="hf-travel-pill">~${tt.hours}h</div>`,
        className: '', iconSize: [50, 18], iconAnchor: [25, 9],
      });
      L.marker(mid, { icon, interactive: false, keyboard: false }).addTo(map);
    });

    // Demo amaçlı pilot (Durango) popup'ını otomatik aç — marker'a bağlı olduğu için
    // X ile / marker'a tekrar tıklayınca / haritaya tıklayınca kapanabilir.
    setTimeout(() => {
      try { if (pilotMarker) pilotMarker.openPopup(); } catch (e) { /* ignore */ }
    }, 180);

    mapRef.current = map;
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markersRef.current = [];
    };
  }, [tileStyle]);

  // as-of değişince marker renk + popup güncelle (haritayı yeniden KURMADAN)
  React.useEffect(() => {
    if (!mapRef.current || !window.WQ || !window.WQ.stationStatus) return;
    let cancelled = false;
    window.WQ.stationStatus(asOf).then((status) => {
      if (cancelled || !window.L) return;
      const L = window.L;
      markersRef.current.forEach(({ marker, station }) => {
        const st = (status && status[station.code]) || {};
        const sevKey = _LVL[st.worst_level_90d] || 'none';
        marker.setIcon(_hfStationIcon(L, station, sevKey));
        marker.setPopupContent(_hfStationPopup(station, sevKey, st));
      });
    }).catch(() => { /* canlı renk kalır */ });
    return () => { cancelled = true; };
  }, [asOf, tileStyle]);

  // Kaskad (tahmini yayılım) katmanını toggle et — haritayı yeniden kurmadan
  React.useEffect(() => {
    if (!mapRef.current || !spreadRef.current) return;
    if (showCascade) spreadRef.current.addTo(mapRef.current);
    else mapRef.current.removeLayer(spreadRef.current);
  }, [showCascade, tileStyle]);

  // Tam ekran geçişinde Leaflet'i yeniden boyutlandır (tile kayması olmasın)
  React.useEffect(() => {
    const onFs = () => setTimeout(() => { if (mapRef.current) mapRef.current.invalidateSize(); }, 250);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Toggle pollution overlay on/off when prop changes
  React.useEffect(() => {
    if (!mapRef.current || !window.L) return;
    const L = window.L;
    if (pollutionLayerRef.current) {
      mapRef.current.removeLayer(pollutionLayerRef.current);
      pollutionLayerRef.current = null;
    }
    if (!showPollution) return;
    const group = L.layerGroup();
    POLLUTION_SOURCES.forEach((p) => {
      let html, popup, w = 18;
      if (p.type === 'npdes') {
        const c = p.compliance === 'SNC' ? '#EF4444' : '#FCD34D';
        html = `<div style="width:14px;height:14px;background:${c};color:#111827;border:1.5px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,.25),0 0 0 1px rgba(0,0,0,.1);display:flex;align-items:center;justify-content:center;font-family:'JetBrains Mono';font-size:8.5px;font-weight:700;">N</div>`;
        popup = `<div style="font-family:Inter;"><div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;background:${c};border:1px solid #111"></span><b style="font-size:11.5px;">NPDES · ${p.name}</b></div><div style="font-family:'JetBrains Mono';font-size:10px;color:#4B5563;margin-top:4px;line-height:1.5;">permit ${p.permit}<br>deşarj: <b>${p.releases.join(', ')}</b><br>uyum: <b style="color:${p.compliance === 'SNC' ? '#EF4444' : '#10B981'}">${p.compliance}</b> · ${p.last}</div></div>`;
      } else if (p.type === 'superfund') {
        html = `<div style="width:16px;height:16px;background:#7C2D12;color:#fff;border:1.5px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-family:'JetBrains Mono';font-size:8.5px;font-weight:700;transform:rotate(45deg);"><span style="transform:rotate(-45deg);">S</span></div>`;
        popup = `<div style="font-family:Inter;"><div style="display:flex;align-items:center;gap:6px;"><span style="width:9px;height:9px;background:#7C2D12;transform:rotate(45deg);"></span><b style="font-size:11.5px;">SUPERFUND · ${p.name}</b></div><div style="font-family:'JetBrains Mono';font-size:10px;color:#4B5563;margin-top:4px;line-height:1.5;">CERCLIS ${p.cerclis}<br>statü: <b>${p.status}</b><br>kirletici: <b>${p.contaminants.join(', ')}</b>${p.featured ? `<br><span style="color:#7C2D12;font-weight:700">★ ${p.featured}</span>` : ''}</div></div>`;
      } else if (p.type === 'tri') {
        const sz = Math.max(10, Math.min(22, Math.log10(p.lbs) * 4));
        w = sz + 4;
        html = `<div style="width:${sz}px;height:${sz}px;background:rgba(124,58,237,0.7);border:1.5px solid #fff;border-radius:50%;box-shadow:0 1px 2px rgba(0,0,0,.25);"></div>`;
        popup = `<div style="font-family:Inter;"><div style="display:flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;background:rgba(124,58,237,0.7);border-radius:50%;border:1px solid #111"></span><b style="font-size:11.5px;">TRI · ${p.name}</b></div><div style="font-family:'JetBrains Mono';font-size:10px;color:#4B5563;margin-top:4px;line-height:1.5;">TRIFD ${p.trifd}<br>kimyasal: <b>${p.chemicals.join(', ')}</b><br>${p.year} salım: <b>${p.lbs.toLocaleString('tr-TR')} lbs</b></div></div>`;
      }
      const icon = L.divIcon({ html, className: '', iconSize: [w, w], iconAnchor: [w / 2, w / 2] });
      L.marker(p.ll, { icon, riseOnHover: true }).addTo(group).bindPopup(popup, { closeButton: true, maxWidth: 260 });
    });
    group.addTo(mapRef.current);
    pollutionLayerRef.current = group;
  }, [showPollution]);

  return (
    <div ref={containerRef} style={{
      width: '100%', height: '100%',
      borderRadius: 4, overflow: 'hidden',
      border: `1px solid ${hf.border}`,
    }} />
  );
}

window.HFLeafletMap = HFLeafletMap;
window.ANIMAS_STATIONS_GEO = ANIMAS_STATIONS_GEO;
