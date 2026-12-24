/**
 * Wings Vacation — Dynamic Destination Details Page (destination-detail.html)
 */
document.addEventListener("DOMContentLoaded", async () => {
  const { getDestinationsData, getPackagesData, escapeHtml, resolveAssetPath, buildWhatsAppUrl, getContinentLabel } = window.WingsData || {};
  const mainEl = document.getElementById("destinationDetailMain");
  if (!mainEl || !getDestinationsData) return;

  const params = new URLSearchParams(window.location.search);
  const destId = (params.get("id") || params.get("dest") || "").toLowerCase().trim();

  let destinations = [];
  let packages = [];
  try {
    const [destData, pkgData] = await Promise.all([getDestinationsData(), getPackagesData()]);
    destinations = destData.destinations || [];
    packages = pkgData.packages || [];
  } catch (err) {
    mainEl.innerHTML = `<div class="wv-error-state" style="padding:120px 20px;text-align:center;">Unable to load destination details. <a href="destination.html">Return to Destinations</a></div>`;
    return;
  }

  const dest =
    destinations.find((d) => d.id === destId || d.placeKey === destId) ||
    destinations.find((d) => d.name.toLowerCase() === destId) ||
    destinations[0];

  if (!dest) return;

  const contLabel = getContinentLabel(dest.continent);
  const matchingPackages = packages.filter((p) => p.placeKey === dest.placeKey || p.destinationId === dest.id);
  const relatedDestinations = destinations
    .filter((d) => d.continent === dest.continent && d.id !== dest.id)
    .slice(0, 4);

  // Update SEO metadata dynamically
  document.title = `${dest.name} Tour Packages & Travel Guide | Wings Vacation`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute("content", `Explore ${dest.name} (${dest.country}) with Wings Vacation. Discover ${dest.subtitle}. Best time to visit: ${dest.bestTime}.`);
  }

  // Populate Hero
  const heroBg = document.getElementById("ddHeroBg");
  const heroBadge = document.getElementById("ddHeroContinent");
  const heroTitle = document.getElementById("ddHeroTitle");
  const heroIntro = document.getElementById("ddHeroIntro");
  const heroWa = document.getElementById("ddHeroWhatsApp");
  const breadcrumb = document.getElementById("ddBreadcrumb");

  if (heroBg) {
    heroBg.src = resolveAssetPath(dest.image);
    heroBg.alt = `${dest.name}, ${dest.country}`;
  }
  if (heroBadge) heroBadge.textContent = `${contLabel} • ${dest.country}`;
  if (heroTitle) heroTitle.textContent = `${dest.name} Travel Guide & Packages`;
  if (heroIntro) heroIntro.textContent = dest.subtitle;
  if (heroWa) {
    heroWa.href = buildWhatsAppUrl(`Hello Wings Vacation! I would like to enquire about ${dest.name} tour packages.`);
  }
  if (breadcrumb) {
    breadcrumb.innerHTML = `
      <a href="index.html">Home</a> <span>/</span>
      <a href="destination.html">Destinations</a> <span>/</span>
      <a href="destination.html?continent=${encodeURIComponent(dest.continent)}#destinations-catalog">${escapeHtml(contLabel)}</a> <span>/</span>
      <span aria-current="page">${escapeHtml(dest.name)}</span>
    `;
  }

  // About & Info Cards
  const aboutTitle = document.getElementById("ddAboutTitle");
  const aboutText = document.getElementById("ddAboutText");
  const bestTimeEl = document.getElementById("ddBestTime");
  const countryEl = document.getElementById("ddCountry");
  const pkgCountEl = document.getElementById("ddPkgCount");

  if (aboutTitle) aboutTitle.textContent = `About ${dest.name}`;
  if (aboutText) aboutText.textContent = dest.description;
  if (bestTimeEl) bestTimeEl.textContent = dest.bestTime;
  if (countryEl) countryEl.textContent = `${dest.country} (${contLabel})`;
  if (pkgCountEl) {
    pkgCountEl.textContent = matchingPackages.length > 0
      ? `${matchingPackages.length} Curated ${matchingPackages.length === 1 ? "Package" : "Packages"}`
      : "Custom Itineraries Available";
  }

  // Attractions, Activities, Highlights
  const attractionsList = document.getElementById("ddAttractionsList");
  if (attractionsList) {
    attractionsList.innerHTML = (dest.attractions || [])
      .map((a) => `<li><strong>${escapeHtml(a)}</strong></li>`)
      .join("");
  }

  const activitiesList = document.getElementById("ddActivitiesList");
  if (activitiesList) {
    activitiesList.innerHTML = (dest.activities || [])
      .map((a) => `<li>${escapeHtml(a)}</li>`)
      .join("");
  }

  const highlightsList = document.getElementById("ddHighlightsList");
  if (highlightsList) {
    highlightsList.innerHTML = (dest.highlights || dest.attractions || [])
      .map((h) => `<span class="dd-highlight-pill">${escapeHtml(h)}</span>`)
      .join("");
  }

  // Available Packages
  const pkgGrid = document.getElementById("ddPackagesGrid");
  const pkgCountHeading = document.getElementById("ddPackagesHeading");
  if (pkgCountHeading) {
    pkgCountHeading.textContent = matchingPackages.length > 0
      ? `Available ${dest.name} Tour Packages (${matchingPackages.length})`
      : `Custom ${dest.name} Tour Packages`;
  }
  if (pkgGrid) {
    if (matchingPackages.length === 0) {
      pkgGrid.innerHTML = `
        <div class="pkg-empty-state" style="grid-column:1/-1;">
          <h3>Custom ${escapeHtml(dest.name)} Expeditions</h3>
          <p>Our travel specialists tailor ${escapeHtml(dest.name)} itineraries around your preferred dates, accommodation tier, and budget.</p>
          <div class="pkg-empty-actions">
            <a href="contact.html?destination=${encodeURIComponent(dest.name)}#contact-main" class="pkg-opt-view-btn"><span>Request Custom Itinerary</span></a>
          </div>
        </div>
      `;
    } else {
      pkgGrid.innerHTML = matchingPackages
        .map(
          (p) => `
          <article class="pkg-opt-card">
            <div class="pkg-opt-card-img">
              <img src="${resolveAssetPath(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" />
              <span class="dest-place-card-badge">${escapeHtml(p.scope === "domestic" ? "Domestic" : "International")}</span>
            </div>
            <div class="pkg-opt-card-body">
              <div class="pkg-opt-card-top">
                <div class="pkg-opt-title-group">
                  <h3 class="pkg-opt-title">${escapeHtml(p.title)}</h3>
                  <p class="pkg-opt-subtitle">${escapeHtml(p.destination)}</p>
                </div>
                <span class="pkg-opt-duration">${escapeHtml(p.duration)}</span>
              </div>
              <p class="pkg-card-desc-short">${escapeHtml((p.description || "").slice(0, 120))}${p.description && p.description.length > 120 ? "..." : ""}</p>
              <div class="pkg-opt-card-footer">
                <div class="pkg-opt-price-box">
                  <span class="pkg-opt-price-label">Starting onwards</span>
                  <span class="pkg-opt-price-value">${escapeHtml(p.price)}</span>
                </div>
                <div class="pkg-card-cta-pair">
                  <a href="package-detail.html?package=${encodeURIComponent(p.slug)}#package-detail" class="pkg-opt-view-btn"><span>View Details</span></a>
                </div>
              </div>
            </div>
          </article>
        `
        )
        .join("");
    }
  }

  // Related Destinations
  const relatedGrid = document.getElementById("ddRelatedGrid");
  if (relatedGrid) {
    relatedGrid.innerHTML = relatedDestinations
      .map(
        (r) => `
        <article class="dest-place-card">
          <div class="dest-place-card-img">
            <img src="${resolveAssetPath(r.image)}" alt="${escapeHtml(r.name)}" loading="lazy" decoding="async" />
            <span class="dest-place-card-badge">${escapeHtml(getContinentLabel(r.continent))}</span>
          </div>
          <div class="dest-place-card-body">
            <h3 class="dest-place-card-title">${escapeHtml(r.name)}</h3>
            <p class="dest-place-card-subtitle">${escapeHtml(r.subtitle)}</p>
            <div class="dest-place-card-actions">
              <a href="destination-detail.html?id=${encodeURIComponent(r.id)}" class="dest-card-btn-explore"><span>Explore Destination</span></a>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  // Enquiry CTA links
  const ctaEnquire = document.getElementById("ddCtaEnquire");
  const ctaWa = document.getElementById("ddCtaWhatsApp");
  if (ctaEnquire) ctaEnquire.href = `contact.html?destination=${encodeURIComponent(dest.name)}#contact-main`;
  if (ctaWa) ctaWa.href = buildWhatsAppUrl(`Hello Wings Vacation! I want to plan a trip to ${dest.name}.`);
});
