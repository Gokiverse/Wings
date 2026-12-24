/**
 * Wings Vacation — Destinations Management Page (destination.html)
 * Hierarchical: 7 Continents + India -> Country/Destination -> Packages
 */
document.addEventListener("DOMContentLoaded", async () => {
  const { getDestinationsData, getPackagesData, escapeHtml, resolveAssetPath, getContinentLabel } = window.WingsData || {};
  const grid = document.getElementById("continentPlacesGrid");
  if (!grid || !getDestinationsData) return;

  const continentBar = document.getElementById("destContinentBar");
  const travelTypeSelect = document.getElementById("destTravelTypeFilter");
  const sortSelect = document.getElementById("destSortSelect");
  const searchInput = document.getElementById("destSearchInput");
  const clearFiltersBtn = document.getElementById("destClearFiltersBtn");
  const resultsTitle = document.getElementById("destResultsTitle");
  const resultsCount = document.getElementById("continentPlacesCount");
  const emptyState = document.getElementById("destEmptyState");
  const emptyClearBtn = document.getElementById("destEmptyClearBtn");
  const continentCardsGrid = document.getElementById("continentOverviewGrid");

  let destinations = [];
  let continents = [];
  let packageCountsByPlace = new Map();
  let categoriesByPlace = new Map();

  let state = {
    continent: "all",
    travelType: "all",
    search: "",
    sort: "popular",
  };

  // Show loading skeleton
  grid.innerHTML = `<div class="wv-loading-state">Loading destinations across 7 continents &amp; India...</div>`;

  try {
    const [destData, pkgData] = await Promise.all([getDestinationsData(), getPackagesData()]);
    destinations = destData.destinations || [];
    continents = destData.continents || [];
    const packages = pkgData.packages || [];

    packages.forEach((p) => {
      const key = (p.placeKey || "").toLowerCase();
      packageCountsByPlace.set(key, (packageCountsByPlace.get(key) || 0) + 1);
      if (!categoriesByPlace.has(key)) categoriesByPlace.set(key, new Set());
      (p.categories || []).forEach((c) => categoriesByPlace.get(key).add(c));
    });
  } catch (err) {
    grid.innerHTML = `<div class="wv-error-state">Unable to load destinations right now. Please refresh the page.</div>`;
    return;
  }

  // Read URL params
  const params = new URLSearchParams(window.location.search);
  const paramContinent = (params.get("continent") || "").toLowerCase();
  const aliasMap = {
    america: "north-america",
    australia: "oceania",
    pacific: "oceania",
    national: "india",
  };
  const mappedCont = aliasMap[paramContinent] || paramContinent;
  if (mappedCont && continents.some((c) => c.id === mappedCont)) {
    state.continent = mappedCont;
  } else if (paramContinent === "middle-east" || paramContinent === "island") {
    state.search = paramContinent.replace("-", " ");
  }

  const paramSearch = (params.get("search") || "").trim();
  if (paramSearch) {
    state.search = paramSearch;
    if (searchInput) searchInput.value = paramSearch;
  }

  const paramType = (params.get("category") || "").toLowerCase();
  if (paramType && travelTypeSelect && Array.from(travelTypeSelect.options).some((o) => o.value === paramType)) {
    state.travelType = paramType;
    travelTypeSelect.value = paramType;
  }

  // Render Continent Overview Cards with dynamic counts
  function renderContinentOverview() {
    if (!continentCardsGrid) return;
    continentCardsGrid.innerHTML = continents
      .map((c) => {
        const count = destinations.filter((d) => d.continent === c.id).length;
        const isActive = state.continent === c.id;
        return `
          <button type="button" class="wv-continent-card${isActive ? " active" : ""}" data-cont-card="${escapeHtml(c.id)}">
            <div class="wv-continent-card-top">
              <strong>${escapeHtml(c.name)}</strong>
              <span class="wv-continent-badge">${count} ${count === 1 ? "Destination" : "Destinations"}</span>
            </div>
            <p>${escapeHtml(c.description)}</p>
          </button>
        `;
      })
      .join("");

    continentCardsGrid.querySelectorAll("[data-cont-card]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.continent = btn.getAttribute("data-cont-card") || "all";
        renderAll();
        document.getElementById("destinations-catalog-controls")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // Render Continent Pills with dynamic counts
  function renderContinentBar() {
    if (!continentBar) return;
    const totalCount = destinations.length;
    const pills = [
      `<button type="button" class="continent-row-btn${state.continent === "all" ? " active" : ""}" data-continent-key="all" role="tab" aria-selected="${state.continent === "all"}">All Continents <span class="filter-count">${totalCount}</span></button>`,
      ...continents.map((c) => {
        const count = destinations.filter((d) => d.continent === c.id).length;
        const active = state.continent === c.id;
        return `<button type="button" class="continent-row-btn${active ? " active" : ""}" data-continent-key="${escapeHtml(c.id)}" role="tab" aria-selected="${active}">${escapeHtml(c.name)} <span class="filter-count">${count}</span></button>`;
      }),
    ];
    continentBar.innerHTML = pills.join("");

    continentBar.querySelectorAll(".continent-row-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.continent = btn.getAttribute("data-continent-key") || "all";
        renderAll();
      });
    });
  }

  function getFilteredDestinations() {
    const q = state.search.trim().toLowerCase();
    let list = destinations.filter((d) => {
      if (state.continent !== "all" && d.continent !== state.continent) return false;
      if (state.travelType !== "all") {
        if (state.travelType === "popular") {
          if (!d.popular) return false;
        } else {
          const cats = categoriesByPlace.get(d.placeKey) || new Set();
          if (!cats.has(state.travelType)) return false;
        }
      }
      if (q) {
        const hay = [d.name, d.country, d.subtitle, d.region, (d.attractions || []).join(" "), getContinentLabel(d.continent)]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "az") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (state.sort === "packages") {
      list.sort((a, b) => (packageCountsByPlace.get(b.placeKey) || 0) - (packageCountsByPlace.get(a.placeKey) || 0));
    } else {
      list.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0) || (packageCountsByPlace.get(b.placeKey) || 0) - (packageCountsByPlace.get(a.placeKey) || 0));
    }
    return list;
  }

  function renderDestinationsGrid() {
    const filtered = getFilteredDestinations();
    const activeContLabel = state.continent === "all" ? "All Continents & India" : getContinentLabel(state.continent);
    if (resultsTitle) {
      resultsTitle.textContent = activeContLabel;
    }
    if (resultsCount) {
      resultsCount.textContent = `${filtered.length} ${filtered.length === 1 ? "Destination" : "Destinations"}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = "";
      if (emptyState) emptyState.classList.add("visible");
      return;
    }
    if (emptyState) emptyState.classList.remove("visible");

    grid.innerHTML = filtered
      .map((d) => {
        const pkgCount = packageCountsByPlace.get(d.placeKey) || 0;
        const contLabel = getContinentLabel(d.continent);
        const pkgBadge = pkgCount > 0 ? `${pkgCount} ${pkgCount === 1 ? "Package" : "Packages"}` : "Custom Tours";
        const pkgLink = pkgCount > 0
          ? `packages.html?place=${encodeURIComponent(d.placeKey)}#tour-packages-options`
          : `contact.html?destination=${encodeURIComponent(d.name)}#contact-main`;
        return `
          <article class="dest-place-card">
            <div class="dest-place-card-img">
              <img src="${resolveAssetPath(d.image)}" alt="${escapeHtml(d.name)} — ${escapeHtml(d.country)}" loading="lazy" decoding="async" />
              <span class="dest-place-card-badge">${escapeHtml(contLabel)}</span>
              <span class="dest-place-pkg-badge">${escapeHtml(pkgBadge)}</span>
            </div>
            <div class="dest-place-card-body">
              <div class="dest-card-meta-row">
                <span class="dest-country-label">${escapeHtml(d.country)}</span>
                <span class="dest-best-time">Best: ${escapeHtml(d.bestTime.split("(")[0].trim())}</span>
              </div>
              <h3 class="dest-place-card-title">${escapeHtml(d.name)}</h3>
              <p class="dest-place-card-subtitle">${escapeHtml(d.subtitle)}</p>
              <div class="dest-place-card-actions">
                <a href="destination-detail.html?id=${encodeURIComponent(d.id)}" class="dest-card-btn-explore">
                  <span>Explore Destination</span>
                </a>
                <a href="${pkgLink}" class="dest-card-btn-enquiry">
                  <span>${pkgCount > 0 ? "View Packages" : "Enquire Now"}</span>
                </a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderAll() {
    renderContinentOverview();
    renderContinentBar();
    renderDestinationsGrid();
  }

  function clearFilters() {
    state = { continent: "all", travelType: "all", search: "", sort: "popular" };
    if (searchInput) searchInput.value = "";
    if (travelTypeSelect) travelTypeSelect.value = "all";
    if (sortSelect) sortSelect.value = "popular";
    renderAll();
  }

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      renderDestinationsGrid();
    });
  }
  if (travelTypeSelect) {
    travelTypeSelect.addEventListener("change", (e) => {
      state.travelType = e.target.value;
      renderDestinationsGrid();
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderDestinationsGrid();
    });
  }
  if (clearFiltersBtn) clearFiltersBtn.addEventListener("click", clearFilters);
  if (emptyClearBtn) emptyClearBtn.addEventListener("click", clearFilters);

  renderAll();
});
