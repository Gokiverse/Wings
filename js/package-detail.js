/**
 * Wings Vacation — Dynamic Package Details Page (package-detail.html)
 * Supports: Package Options (Standard / Premium / Luxury), Price Breakdown,
 * Day-wise Itinerary, Hotel/Transport Info, Related Packages, Enquiry & WhatsApp.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const { getPackagesData, escapeHtml, resolveAssetPath, formatINR, buildWhatsAppUrl } = window.WingsData || {};
  const pageRoot = document.getElementById("package-detail");
  if (!pageRoot || !getPackagesData) return;

  const params = new URLSearchParams(window.location.search);
  const slugParam = (params.get("package") || "").trim();

  let allPackages = [];
  try {
    const pkgData = await getPackagesData();
    allPackages = pkgData.packages || [];
  } catch (err) {
    pageRoot.innerHTML = `<div class="wv-error-state" style="padding:120px 20px;text-align:center;">Unable to load package details. <a href="packages.html">Back to Packages</a></div>`;
    return;
  }

  const pkg =
    allPackages.find((p) => p.slug === slugParam) ||
    allPackages.find((p) => p.title.toLowerCase() === slugParam.toLowerCase()) ||
    allPackages[0];

  if (!pkg) return;

  // Dynamic SEO metadata
  document.title = `${pkg.title} (${pkg.duration}) | Wings Vacation`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) {
    metaDesc.setAttribute("content", `${pkg.title} — ${pkg.duration}. ${pkg.description}`);
  }

  // Breadcrumb
  const breadcrumbEl = document.getElementById("pkgBreadcrumb");
  if (breadcrumbEl) {
    breadcrumbEl.innerHTML = `
      <a href="index.html">Home</a> <span>/</span>
      <a href="packages.html">Packages</a> <span>/</span>
      <a href="packages.html?place=${encodeURIComponent(pkg.placeKey)}#tour-packages-options">${escapeHtml(pkg.placeLabel)}</a> <span>/</span>
      <span aria-current="page">${escapeHtml(pkg.title)}</span>
    `;
  }

  // Hero population
  const heroBg = document.getElementById("pkgHeroBg");
  const heroCountry = document.getElementById("pkgHeroCountryBadge");
  const heroDuration = document.getElementById("pkgHeroDurationBadge");
  const heroTitle = document.getElementById("pkgHeroTitle");
  const heroDesc = document.getElementById("pkgHeroDesc");
  const heroPrice = document.getElementById("pkgHeroPriceVal");
  const heroWa = document.getElementById("pkgHeroWhatsApp");

  if (heroBg) {
    heroBg.src = resolveAssetPath(pkg.image);
    heroBg.alt = pkg.title;
  }
  if (heroCountry) heroCountry.textContent = `📍 ${pkg.destination || pkg.country}`;
  if (heroDuration) heroDuration.textContent = `⏱ ${pkg.duration}`;
  if (heroTitle) heroTitle.textContent = pkg.title;
  if (heroDesc) heroDesc.textContent = pkg.description;
  if (heroPrice) heroPrice.textContent = pkg.price;

  // Overview facts
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.textContent = val;
  };
  setText("pkgOverviewDesc", pkg.description);
  setText("factDuration", pkg.duration);
  setText("factDestination", pkg.destination || pkg.country);
  setText("factStay", pkg.overview?.stay || `${pkg.nights} Nights Accommodation`);
  setText("factMeals", pkg.overview?.meals || "Daily Breakfast");
  setText("factTransport", pkg.overview?.transport || "Private AC Vehicle");
  setText("factType", pkg.overview?.type || "Curated Holiday");
  setText("factSeason", pkg.overview?.season || "Year-Round");
  setText("factPrice", pkg.price);

  // Highlights & Gallery
  const hlList = document.getElementById("pkgHighlightsList");
  if (hlList) {
    hlList.innerHTML = (pkg.highlights || []).map((h) => `<li>${escapeHtml(h)}</li>`).join("");
  }

  const galleryGrid = document.getElementById("pkgImagesGrid");
  if (galleryGrid) {
    const imgs = pkg.gallery && pkg.gallery.length ? pkg.gallery : [{ src: pkg.image, tag: pkg.placeLabel }];
    galleryGrid.innerHTML = imgs
      .slice(0, 4)
      .map(
        (g) => `
        <div class="pkg-img-card">
          <img src="${resolveAssetPath(g.src)}" alt="${escapeHtml(g.tag || pkg.title)}" loading="lazy" decoding="async" />
          ${g.tag ? `<span class="pkg-img-tag">${escapeHtml(g.tag)}</span>` : ""}
        </div>
      `
      )
      .join("");
  }

  // Package Options (Standard / Premium / Luxury) + Price Breakdown
  const inclusionsList = document.getElementById("pkgInclusionsList");
  const exclusionsList = document.getElementById("pkgExclusionsList");
  const enquiryPackageInput = document.getElementById("pkgEnquiryPackageName");
  const enquiryTierInput = document.getElementById("pkgEnquiryTier");

  if (heroWa) {
    heroWa.href = buildWhatsAppUrl(
      `Hello Wings Vacation! I am interested in the "${pkg.title}" (${pkg.duration} - ${pkg.price}).`
    );
  }

  if (inclusionsList) {
    inclusionsList.innerHTML = (pkg.inclusions || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  }

  if (exclusionsList) {
    exclusionsList.innerHTML = (pkg.exclusions || [])
      .map((item) => `<li>${escapeHtml(item)}</li>`)
      .join("");
  }

  if (enquiryPackageInput) enquiryPackageInput.value = pkg.title;
  if (enquiryTierInput) enquiryTierInput.value = pkg.price;

  // Day-wise Itinerary
  const daysMenu = document.getElementById("itineraryDaysMenu");
  const dayBadge = document.getElementById("activeDayBadge");
  const dayStayText = document.getElementById("activeDayStayText");
  const dayTitle = document.getElementById("activeDayTitle");
  const dayPoints = document.getElementById("activeDayPointsList");
  const prevDayBtn = document.getElementById("prevDayBtn");
  const nextDayBtn = document.getElementById("nextDayBtn");

  const itinerary = pkg.itinerary || [];
  let activeDayIdx = 0;

  function renderItineraryDay(idx) {
    if (!itinerary.length) return;
    activeDayIdx = Math.max(0, Math.min(idx, itinerary.length - 1));
    const item = itinerary[activeDayIdx];

    if (daysMenu) {
      daysMenu.innerHTML = itinerary
        .map(
          (d, i) => `
          <button type="button" class="itinerary-day-btn${i === activeDayIdx ? " active" : ""}" data-day-idx="${i}" role="tab" aria-selected="${i === activeDayIdx}">
            <span class="day-btn-num">Day ${d.day}</span>
            <span class="day-btn-title">${escapeHtml(d.title)}</span>
          </button>
        `
        )
        .join("");

      daysMenu.querySelectorAll("[data-day-idx]").forEach((btn) => {
        btn.addEventListener("click", () => renderItineraryDay(Number(btn.getAttribute("data-day-idx"))));
      });
    }

    if (dayBadge) dayBadge.textContent = `Day ${item.day}`;
    if (dayStayText) dayStayText.textContent = item.stay ? `Overnight: ${item.stay}` : "Guided Day";
    if (dayTitle) dayTitle.textContent = item.title;
    if (dayPoints) {
      dayPoints.innerHTML = (item.points || []).map((pt) => `<li>${escapeHtml(pt)}</li>`).join("");
    }
    if (prevDayBtn) prevDayBtn.disabled = activeDayIdx === 0;
    if (nextDayBtn) nextDayBtn.disabled = activeDayIdx === itinerary.length - 1;
  }

  if (prevDayBtn) prevDayBtn.addEventListener("click", () => renderItineraryDay(activeDayIdx - 1));
  if (nextDayBtn) nextDayBtn.addEventListener("click", () => renderItineraryDay(activeDayIdx + 1));
  renderItineraryDay(0);

  // Sticky Capsule Bar active state
  const capsuleLinks = document.querySelectorAll(".pkg-capsule-link");
  capsuleLinks.forEach((link) => {
    link.addEventListener("click", () => {
      capsuleLinks.forEach((l) => l.classList.remove("active"));
      link.classList.add("active");
    });
  });

  // Related Packages
  const relatedGrid = document.getElementById("pkgRelatedGrid");
  if (relatedGrid) {
    const related = allPackages
      .filter((p) => p.slug !== pkg.slug && (p.placeKey === pkg.placeKey || p.continent === pkg.continent))
      .slice(0, 3);
    relatedGrid.innerHTML = related
      .map(
        (r) => `
        <article class="pkg-opt-card">
          <div class="pkg-opt-card-img">
            <img src="${resolveAssetPath(r.image)}" alt="${escapeHtml(r.title)}" loading="lazy" decoding="async" />
            <span class="dest-place-card-badge">${escapeHtml(r.placeLabel)}</span>
          </div>
          <div class="pkg-opt-card-body">
            <h3 class="pkg-opt-title">${escapeHtml(r.title)}</h3>
            <p class="pkg-opt-subtitle">${escapeHtml(r.duration)}</p>
            <div class="pkg-opt-card-footer">
              <div class="pkg-opt-price-box">
                <span class="pkg-opt-price-label">Starting from</span>
                <span class="pkg-opt-price-value">${formatINR(r.minPrice)}</span>
              </div>
              <a href="package-detail.html?package=${encodeURIComponent(r.slug)}#package-detail" class="pkg-opt-view-btn"><span>View Details</span></a>
            </div>
          </div>
        </article>
      `
      )
      .join("");
  }

  // Package Enquiry Form (WhatsApp Integration)
  const peDate = document.getElementById("peDate");
  if (peDate) peDate.setAttribute("min", new Date().toISOString().split("T")[0]);
  const enquiryForm = document.getElementById("pkgEnquiryForm");
  if (enquiryForm) {
    enquiryForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("peName")?.value.trim() || "";
      const phone = document.getElementById("pePhone")?.value.trim() || "";
      const email = document.getElementById("peEmail")?.value.trim() || "";
      const date = document.getElementById("peDate")?.value.trim() || "";
      const guests = document.getElementById("peGuests")?.value.trim() || "2";
      const notes = document.getElementById("peNotes")?.value.trim() || "";
      const statusEl = document.getElementById("peFormStatus");

      const digits = phone.replace(/\D/g, "");
      if (name.length < 2 || digits.length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (statusEl) {
          statusEl.textContent = "Please enter a valid name, 10+ digit phone number, and email address.";
          statusEl.className = "form-success visible is-error";
        }
        return;
      }

      const msg = [
        `Hello Wings Vacation! Package Enquiry:`,
        `Package: ${pkg.title} (${pkg.duration})`,
        `Price: ${pkg.price}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Email: ${email}`,
        `Travel Date: ${date || "Flexible"}`,
        `Travellers: ${guests}`,
        notes ? `Notes: ${notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      window.open(buildWhatsAppUrl(msg), "_blank", "noopener,noreferrer");
      if (statusEl) {
        statusEl.textContent = "Thank you! Your package enquiry has been opened in WhatsApp.";
        statusEl.className = "form-success visible";
      }
      enquiryForm.reset();
      if (enquiryPackageInput) enquiryPackageInput.value = pkg.title;
      if (enquiryTierInput) enquiryTierInput.value = pkg.price;
    });
  }
});
