/**
 * Wings Vacation — Full-Width Google 2D Satellite Map (Leaflet)
 * Features: Full-width Google 2D Satellite Hybrid tiles, airplane-themed markers
 * for all 114 destinations, hover/click Bento Card popup with destination places
 * and Explore Packages CTA, continent flyTo filters, and zoom/reset controls.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const mapEl = document.getElementById("earthMap");
  if (!mapEl || typeof L === "undefined" || !window.WingsData) return;

  const { getDestinationsData, getPackagesData, escapeHtml, resolveAssetPath, getContinentLabel } = window.WingsData;

  const zoomInBtn = document.getElementById("globeZoomIn");
  const zoomOutBtn = document.getElementById("globeZoomOut");
  const resetBtn = document.getElementById("globeReset");
  const continentButtons = document.querySelectorAll(".continent-pill[data-continent]");

  const CONTINENT_VIEWS = {
    all: { coords: [22, 25], zoom: 2 },
    asia: { coords: [30, 95], zoom: 3 },
    europe: { coords: [50, 14], zoom: 4 },
    africa: { coords: [2, 22], zoom: 3 },
    "north-america": { coords: [42, -98], zoom: 3 },
    "south-america": { coords: [-16, -60], zoom: 3 },
    oceania: { coords: [-26, 145], zoom: 4 },
    antarctica: { coords: [-72, -45], zoom: 3 },
    india: { coords: [22, 79], zoom: 5 },
  };

  const CONTINENT_COLORS = {
    asia: "#034694",
    europe: "#1d4ed8",
    africa: "#d97706",
    "north-america": "#059669",
    "south-america": "#0d9488",
    oceania: "#7c3aed",
    antarctica: "#0284c7",
    india: "#D2042D",
  };

  let destinations = [];
  let pkgCounts = new Map();
  let activeContinent = "all";

  try {
    const [destData, pkgData] = await Promise.all([getDestinationsData(), getPackagesData()]);
    destinations = (destData.destinations || []).filter((d) => Array.isArray(d.coords) && d.coords.length === 2);
    (pkgData.packages || []).forEach((p) => {
      pkgCounts.set(p.placeKey, (pkgCounts.get(p.placeKey) || 0) + 1);
    });
  } catch (err) {
    return;
  }

  const map = L.map("earthMap", {
    center: CONTINENT_VIEWS.all.coords,
    zoom: CONTINENT_VIEWS.all.zoom,
    minZoom: 2,
    maxZoom: 14,
    scrollWheelZoom: false,
    worldCopyJump: true,
    zoomControl: false,
  });

  // Google 2D Satellite Hybrid Layer
  L.tileLayer("https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", {
    maxZoom: 18,
    subdomains: ["mt0", "mt1", "mt2", "mt3"],
    attribution: "&copy; Google",
  }).addTo(map);

  const markerLayer = L.layerGroup().addTo(map);

  function buildBentoPopupHtml(dest) {
    const count = pkgCounts.get(dest.placeKey) || 0;
    const contLabel = getContinentLabel(dest.continent);
    const places = (dest.attractions || []).slice(0, 4);
    const pkgHref =
      count > 0
        ? `packages.html?place=${encodeURIComponent(dest.placeKey)}#tour-packages-options`
        : `packages.html?search=${encodeURIComponent(dest.name)}#tour-packages-options`;
    const pkgLabel = count > 0 ? `Explore ${count} Packages` : "Explore Packages";

    return `
      <div class="wv-bento-card">
        <div class="wv-bento-top">
          <div class="wv-bento-img-tile">
            <img src="${resolveAssetPath(dest.image)}" alt="${escapeHtml(dest.name)}" loading="lazy" />
            <span class="wv-bento-cont-badge">${escapeHtml(contLabel)}</span>
          </div>
          <div class="wv-bento-info-tile">
            <span class="wv-bento-country">${escapeHtml(dest.country)}</span>
            <h4>${escapeHtml(dest.name)}</h4>
            <p class="wv-bento-best">Best: ${escapeHtml(dest.bestTime.split("(")[0].trim())}</p>
          </div>
        </div>
        <div class="wv-bento-places">
          <span class="wv-bento-places-label">Top Places</span>
          <div class="wv-bento-tags">
            ${places.map((p) => `<span>${escapeHtml(p)}</span>`).join("")}
          </div>
        </div>
        <div class="wv-bento-actions">
          <a href="${pkgHref}" class="wv-bento-btn-primary">${pkgLabel}</a>
          <a href="destination-detail.html?id=${encodeURIComponent(dest.id)}" class="wv-bento-btn-secondary">Destination Guide</a>
        </div>
      </div>
    `;
  }

  function renderMarkers() {
    markerLayer.clearLayers();
    const visible = destinations.filter(
      (d) => activeContinent === "all" || d.continent === activeContinent
    );

    visible.forEach((d) => {
      const color = CONTINENT_COLORS[d.continent] || "#034694";
      const icon = L.divIcon({
        className: "wv-map-pin-wrap",
        html: `<div class="wv-map-pin" style="border-color:${color};color:${color};" title="${escapeHtml(d.name)}">✈</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker(d.coords, { icon }).addTo(markerLayer);
      marker.bindPopup(buildBentoPopupHtml(d), {
        maxWidth: 340,
        minWidth: 280,
        className: "wv-bento-popup",
        autoPanPadding: [30, 30],
      });

      marker.on("mouseover", function () {
        this.openPopup();
      });

      marker.on("click", function () {
        map.flyTo(d.coords, Math.max(map.getZoom(), 5), { duration: 0.7 });
        this.openPopup();
      });
    });
  }

  continentButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeContinent = btn.dataset.continent || "all";
      continentButtons.forEach((b) => b.classList.toggle("active", b === btn));
      const view = CONTINENT_VIEWS[activeContinent] || CONTINENT_VIEWS.all;
      map.flyTo(view.coords, view.zoom, { duration: 0.85 });
      renderMarkers();
    });
  });

  if (zoomInBtn) zoomInBtn.addEventListener("click", () => map.zoomIn());
  if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => map.zoomOut());
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      activeContinent = "all";
      continentButtons.forEach((b) => b.classList.toggle("active", b.dataset.continent === "all"));
      map.flyTo(CONTINENT_VIEWS.all.coords, CONTINENT_VIEWS.all.zoom, { duration: 0.75 });
      renderMarkers();
    });
  }

  renderMarkers();
});
