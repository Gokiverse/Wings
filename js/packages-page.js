/**
 * Wings Vacation — Tour Packages Management Page (packages.html)
 * Supports: International / Domestic, 10+ Categories, Search, Price Range, Duration, Sorting, Dynamic Counts
 */
document.addEventListener("DOMContentLoaded", async () => {
  const { getPackagesData, escapeHtml, resolveAssetPath, formatINR, buildWhatsAppUrl, getContinentLabel } = window.WingsData || {};
  const grid = document.getElementById("pkgOptionsGrid");
  if (!grid || !getPackagesData) return;

  const scopeBar = document.getElementById("pkgScopeBar");
  const continentBar = document.getElementById("pkgContinentBar");
  const categorySelect = document.getElementById("pkgCategorySelect");
  const priceSelect = document.getElementById("pkgPriceSelect");
  const durationSelect = document.getElementById("pkgDurationSelect");
  const sortSelect = document.getElementById("pkgSortSelect");
  const searchInput = document.getElementById("pkgSearchInput");
  const clearBtn = document.getElementById("pkgClearFiltersBtn");
  const titleEl = document.getElementById("pkgOptionsTitle");
  const countEl = document.getElementById("pkgOptionsCount");

  const CATEGORY_LABELS = {
    all: "All Categories",
    family: "Family Holidays",
    honeymoon: "Honeymoon Packages",
    adventure: "Adventure Tours",
    group: "Group Tours",
    luxury: "Luxury Holidays",
    budget: "Budget Holidays",
    cultural: "Cultural Tours",
    beach: "Beach Holidays",
    weekend: "Weekend Getaways",
    corporate: "Corporate / MICE Travel",
    pilgrims: "Pilgrims & Spiritual",
  };

  let allPackages = [];
  let state = {
    scope: "all", // all | international | domestic
    continent: "all",
    category: "all",
    place: "all",
    priceRange: "all",
    duration: "all",
    sort: "popular",
    search: "",
  };

  grid.innerHTML = `<div class="wv-loading-state">Loading tour packages...</div>`;

  try {
    const pkgData = await getPackagesData();
    allPackages = pkgData.packages || [];
  } catch (err) {
    grid.innerHTML = `<div class="wv-error-state">Unable to load packages right now. Please refresh.</div>`;
    return;
  }

  // Parse URL parameters
  const params = new URLSearchParams(window.location.search);
  const pScope = (params.get("scope") || "").toLowerCase();
  const pCat = (params.get("category") || "").toLowerCase();
  const pPlace = (params.get("place") || "").toLowerCase();
  const pCont = (params.get("continent") || "").toLowerCase();
  const pSearch = (params.get("search") || "").trim();

  if (pScope === "international" || pScope === "domestic") {
    state.scope = pScope;
  } else if (pCat === "international") {
    state.scope = "international";
  } else if (pCat === "national" || pCat === "domestic") {
    state.scope = "domestic";
  } else if (pCat) {
    const catAlias = {
      "family-vacation": "family",
      "group-tours": "group",
    };
    const mapped = catAlias[pCat] || pCat;
    if (CATEGORY_LABELS[mapped]) {
      state.category = mapped;
    }
  }
  if (pCont) {
    state.scope = "international";
    state.continent = pCont;
  }
  if (pPlace) {
    state.place = pPlace;
    state.search = pPlace;
    if (searchInput) searchInput.value = pPlace;
  } else if (pSearch) {
    state.search = pSearch;
    if (searchInput) searchInput.value = pSearch;
  }

  if (categorySelect && CATEGORY_LABELS[state.category]) {
    categorySelect.value = state.category;
  }

  function updateScopeCounts() {
    if (!scopeBar) return;
    const total = allPackages.length;
    const intl = allPackages.filter((p) => p.scope === "international").length;
    const dom = allPackages.filter((p) => p.scope === "domestic").length;

    scopeBar.querySelectorAll("[data-scope]").forEach((btn) => {
      const s = btn.getAttribute("data-scope");
      const active = state.scope === s;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
      const countSpan = btn.querySelector(".filter-count");
      if (countSpan) {
        countSpan.textContent = s === "all" ? total : s === "international" ? intl : dom;
      }
    });

    if (continentBar) {
      continentBar.hidden = state.scope !== "international";
      continentBar.querySelectorAll("[data-continent]").forEach((btn) => {
        const c = btn.getAttribute("data-continent");
        const active = state.continent === c;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }
  }

  function getFilteredPackages() {
    const q = state.search.trim().toLowerCase();
    let list = allPackages.filter((p) => {
      if (state.scope !== "all" && p.scope !== state.scope) return false;
      if (state.scope === "international" && state.continent !== "all" && p.continent !== state.continent) return false;
      if (state.category !== "all" && !(p.categories || []).includes(state.category)) return false;

      if (state.priceRange !== "all") {
        const min = p.minPrice || 0;
        if (state.priceRange === "under-25k" && min >= 25000) return false;
        if (state.priceRange === "25k-50k" && (min < 25000 || min > 50000)) return false;
        if (state.priceRange === "50k-100k" && (min < 50000 || min > 100000)) return false;
        if (state.priceRange === "100k-plus" && min < 100000) return false;
      }

      if (state.duration !== "all") {
        const d = p.days || 5;
        if (state.duration === "short" && d > 4) return false;
        if (state.duration === "medium" && (d < 5 || d > 7)) return false;
        if (state.duration === "long" && d < 8) return false;
      }

      if (q) {
        const hay = [p.title, p.destination, p.placeLabel, p.country, p.description, getContinentLabel(p.continent)]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "price-asc") {
      list.sort((a, b) => (a.minPrice || 0) - (b.minPrice || 0));
    } else if (state.sort === "price-desc") {
      list.sort((a, b) => (b.minPrice || 0) - (a.minPrice || 0));
    } else if (state.sort === "duration-asc") {
      list.sort((a, b) => (a.days || 0) - (b.days || 0));
    } else {
      list.sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    }
    return list;
  }

  function render() {
    updateScopeCounts();
    const filtered = getFilteredPackages();

    if (titleEl) {
      const parts = [];
      if (state.scope === "international") parts.push("International");
      else if (state.scope === "domestic") parts.push("Domestic (India)");
      if (state.continent !== "all" && state.scope === "international") parts.push(getContinentLabel(state.continent));
      if (state.category !== "all") parts.push(CATEGORY_LABELS[state.category]);
      titleEl.textContent = parts.length ? `${parts.join(" • ")} Packages` : "All Tour Packages";
    }

    if (countEl) {
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? "Package" : "Packages"}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="pkg-empty-state" style="grid-column:1/-1;">
          <h3>No Packages Match Your Filters</h3>
          <p>Try adjusting your search term, price range, or category—or contact us for a custom itinerary.</p>
          <div class="pkg-empty-actions">
            <button type="button" class="pkg-empty-reset-btn" id="pkgResetFiltersBtn">Clear All Filters</button>
            <a href="contact.html#contact-main" class="pkg-opt-view-btn"><span>Request Custom Package</span></a>
          </div>
        </div>
      `;
      document.getElementById("pkgResetFiltersBtn")?.addEventListener("click", clearFilters);
      return;
    }

    grid.innerHTML = filtered
      .map((p) => {
        const primaryCat = (p.categories || []).find((c) => c !== "international" && c !== "domestic") || p.scope;
        const catLabel = CATEGORY_LABELS[primaryCat] || (p.scope === "domestic" ? "Domestic" : "International");
        const waHref = buildWhatsAppUrl(`Hello Wings Vacation! I would like to enquire about the "${p.title}" (${p.duration}) package.`);
        return `
          <article class="pkg-opt-card">
            <div class="pkg-opt-card-img">
              <img src="${resolveAssetPath(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" />
              <span class="dest-place-card-badge">${escapeHtml(p.placeLabel)}</span>
              <span class="pkg-cat-pill-badge">${escapeHtml(catLabel)}</span>
            </div>
            <div class="pkg-opt-card-body">
              <div class="pkg-opt-card-top">
                <div class="pkg-opt-title-group">
                  <h3 class="pkg-opt-title">${escapeHtml(p.title)}</h3>
                  <p class="pkg-opt-subtitle">${escapeHtml(p.destination)}</p>
                </div>
                <span class="pkg-opt-duration">${escapeHtml(p.duration)}</span>
              </div>
              <p class="pkg-card-desc-short">${escapeHtml((p.description || "").slice(0, 115))}${p.description && p.description.length > 115 ? "..." : ""}</p>
              <div class="pkg-opt-card-footer">
                <div class="pkg-opt-price-box">
                  <span class="pkg-opt-price-label">Starting from</span>
                  <span class="pkg-opt-price-value">${formatINR(p.minPrice)} <small>/ person</small></span>
                </div>
                <div class="pkg-card-cta-pair">
                  <a href="package-detail.html?package=${encodeURIComponent(p.slug)}#package-detail" class="pkg-opt-view-btn">
                    <span>View Details</span>
                  </a>
                  <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="pkg-opt-enquire-btn">
                    <span>Enquire Now</span>
                  </a>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function clearFilters() {
    state = { scope: "all", continent: "all", category: "all", place: "all", priceRange: "all", duration: "all", sort: "popular", search: "" };
    if (searchInput) searchInput.value = "";
    if (categorySelect) categorySelect.value = "all";
    if (priceSelect) priceSelect.value = "all";
    if (durationSelect) durationSelect.value = "all";
    if (sortSelect) sortSelect.value = "popular";
    render();
  }

  if (scopeBar) {
    scopeBar.querySelectorAll("[data-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scope = btn.getAttribute("data-scope") || "all";
        if (state.scope !== "international") state.continent = "all";
        render();
      });
    });
  }

  if (continentBar) {
    continentBar.querySelectorAll("[data-continent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.continent = btn.getAttribute("data-continent") || "all";
        render();
      });
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener("change", (e) => {
      state.category = e.target.value;
      render();
    });
  }
  if (priceSelect) {
    priceSelect.addEventListener("change", (e) => {
      state.priceRange = e.target.value;
      render();
    });
  }
  if (durationSelect) {
    durationSelect.addEventListener("change", (e) => {
      state.duration = e.target.value;
      render();
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      render();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      render();
    });
  }
  if (clearBtn) clearBtn.addEventListener("click", clearFilters);

  render();
});
