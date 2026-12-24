/**
 * Wings Vacation — Common Navigation, Dropdowns, Quick Dock & Footer
 */
document.addEventListener("DOMContentLoaded", () => {
  const { getDestinationsData, escapeHtml, buildWhatsAppUrl, getContinentLabel } = window.WingsData || {};

  /* ===========================
     1. Top Bar Scroll & Mobile Menu
  =========================== */
  const topBar = document.getElementById("topBar");
  const mobileToggle = document.getElementById("mobileToggle");
  const mainNav = document.getElementById("mainNav");

  function updateNavbarBackground() {
    if (!topBar) return;
    const isScrolled = window.scrollY > 40;
    topBar.classList.toggle("scrolled", isScrolled);
  }

  window.addEventListener("scroll", updateNavbarBackground, { passive: true });
  updateNavbarBackground();

  if (mobileToggle && mainNav) {
    mobileToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = mainNav.classList.toggle("open");
      mobileToggle.classList.toggle("active", isOpen);
      mobileToggle.setAttribute("aria-expanded", String(isOpen));
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.innerWidth <= 992) {
          mainNav.classList.remove("open");
          mobileToggle.classList.remove("active");
          mobileToggle.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  /* ===========================
     2. Navigation Dropdowns
  =========================== */
  const servicesDropdown = document.getElementById("servicesDropdown");
  const servicesDropdownBtn = document.getElementById("servicesDropdownBtn");
  const packagesDropdown = document.getElementById("packagesDropdown");
  const packagesDropdownBtn = document.getElementById("packagesDropdownBtn");
  const destinationsDropdown = document.getElementById("destinationsDropdown");
  const destinationsDropdownBtn = document.getElementById("destinationsDropdownBtn");

  const navDropdowns = [
    { element: servicesDropdown, button: servicesDropdownBtn },
    { element: packagesDropdown, button: packagesDropdownBtn },
    { element: destinationsDropdown, button: destinationsDropdownBtn },
  ].filter((d) => d.element && d.button);

  function closeNavDropdowns(except = null) {
    navDropdowns.forEach((d) => {
      if (d.element === except) return;
      d.element.classList.remove("open");
      d.button.setAttribute("aria-expanded", "false");
    });
  }

  navDropdowns.forEach((d) => {
    d.button.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = !d.element.classList.contains("open");
      closeNavDropdowns(d.element);
      d.element.classList.toggle("open", isOpen);
      d.button.setAttribute("aria-expanded", String(isOpen));
    });
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".destinations-dropdown, .packages-dropdown, .services-dropdown")) {
      closeNavDropdowns();
    }
    if (mainNav && mobileToggle && !e.target.closest("#mainNav, #mobileToggle")) {
      mainNav.classList.remove("open");
      mobileToggle.classList.remove("active");
      mobileToggle.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeNavDropdowns();
    }
  });

  /* ===========================
     3. Dynamic Destinations Mega-Menu
  =========================== */
  const destinationsMenu = document.getElementById("destinationsMenu");
  const navContinentPlaces = document.getElementById("navContinentPlaces");
  const navViewContinentLink = document.getElementById("navViewContinentLink");
  const navDestSearchInput = document.getElementById("navDestSearchInput");
  const navDestSlideToggle = document.getElementById("navDestSlideToggle");
  const navContinentsRow = document.getElementById("navContinentsRow");

  if (destinationsMenu && navContinentPlaces && getDestinationsData) {
    const navScopeBtns = destinationsMenu.querySelectorAll(".nav-scope-btn");
    const navContBtns = destinationsMenu.querySelectorAll(".nav-continent-btn");
    let activeNavScope = "international";
    let activeNavContinent = "asia";
    let navSearchQuery = "";
    let allDests = [];

    function renderNavPlaces() {
      navScopeBtns.forEach((btn) => {
        const isActive = btn.getAttribute("data-nav-scope") === activeNavScope;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", String(isActive));
      });

      if (navDestSlideToggle) {
        navDestSlideToggle.classList.toggle("is-domestic", activeNavScope === "domestic");
      }
      if (navContinentsRow) {
        navContinentsRow.hidden = activeNavScope === "domestic";
      }

      let placeItems = [];
      if (activeNavScope === "domestic") {
        placeItems = allDests.filter(
          (d) =>
            d.continent === "india" &&
            (!navSearchQuery || d.name.toLowerCase().includes(navSearchQuery))
        );
        if (navViewContinentLink) {
          navViewContinentLink.href = "destination.html?continent=india#destinations-catalog";
          navViewContinentLink.innerHTML = `Explore All Indian Destinations (${placeItems.length}) &rarr;`;
        }
      } else {
        navContBtns.forEach((btn) => {
          const active = btn.getAttribute("data-nav-continent") === activeNavContinent;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", String(active));
        });

        if (navSearchQuery) {
          placeItems = allDests.filter(
            (d) =>
              d.continent !== "india" &&
              (d.name.toLowerCase().includes(navSearchQuery) ||
                (d.country && d.country.toLowerCase().includes(navSearchQuery)))
          );
        } else {
          placeItems = allDests.filter((d) => d.continent === activeNavContinent);
        }

        const label = getContinentLabel(activeNavContinent);
        if (navViewContinentLink) {
          navViewContinentLink.href = `destination.html?continent=${encodeURIComponent(activeNavContinent)}#destinations-catalog`;
          navViewContinentLink.innerHTML = `Explore ${escapeHtml(label)} Destinations &rarr;`;
        }
      }

      if (placeItems.length === 0) {
        navContinentPlaces.innerHTML = `<span class="nav-places-empty">No matching destinations found.</span>`;
      } else {
        navContinentPlaces.innerHTML = placeItems
          .map(
            (d) =>
              `<a href="destination-detail.html?id=${encodeURIComponent(d.id)}" class="nav-place-link" role="menuitem">${escapeHtml(d.name)}</a>`
          )
          .join("");
      }
    }

    destinationsMenu.addEventListener("click", (e) => {
      if (!e.target.closest("a")) e.stopPropagation();
    });

    navScopeBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        activeNavScope = btn.getAttribute("data-nav-scope") || "international";
        renderNavPlaces();
      });
    });

    navContBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        activeNavScope = "international";
        activeNavContinent = btn.getAttribute("data-nav-continent") || "asia";
        navSearchQuery = "";
        if (navDestSearchInput) navDestSearchInput.value = "";
        renderNavPlaces();
      });
    });

    if (navDestSearchInput) {
      navDestSearchInput.addEventListener("click", (e) => e.stopPropagation());
      navDestSearchInput.addEventListener("input", (e) => {
        navSearchQuery = e.target.value.trim().toLowerCase();
        renderNavPlaces();
      });
    }

    getDestinationsData()
      .then((data) => {
        allDests = data.destinations || [];
        renderNavPlaces();
      })
      .catch(() => {
        navContinentPlaces.innerHTML = `<span class="nav-places-empty">Destinations available on Destinations page.</span>`;
      });
  }

  /* ===========================
     4. Footer Year
  =========================== */
  const footerYear = document.getElementById("footerYear");
  if (footerYear) {
    footerYear.textContent = String(new Date().getFullYear());
  }

  /* ===========================
     5. Floating Bottom-Left Quick Contact Dock
  =========================== */
  if (!document.getElementById("wingsQuickContact")) {
    const waHref = buildWhatsAppUrl
      ? buildWhatsAppUrl("Hello Wings Vacation! I would like to enquire about a tour package.")
      : "https://wa.me/919500877244";
    const quickDock = document.createElement("div");
    quickDock.id = "wingsQuickContact";
    quickDock.className = "wings-quick-contact";
    quickDock.setAttribute("aria-label", "Quick Contact Options");
    quickDock.innerHTML = `
      <a href="${waHref}" target="_blank" rel="noopener noreferrer"
         class="quick-float-btn quick-float-whatsapp" aria-label="Chat on WhatsApp" title="WhatsApp Us">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.031 2C6.51 2 2.02 6.49 2.02 12.01c0 1.76.46 3.48 1.33 4.99L2 22l5.14-1.35a9.96 9.96 0 0 0 4.89 1.28h.01c5.52 0 10.01-4.49 10.01-10.01S17.55 2 12.03 2zm5.82 14.13c-.25.7-1.44 1.34-1.99 1.42-.51.08-1.17.11-1.89-.12-.44-.14-1.01-.33-1.73-.64-3.04-1.31-5.02-4.38-5.17-4.58-.15-.2-1.23-1.64-1.23-3.13s.78-2.22 1.06-2.52c.28-.3.61-.38.81-.38.2 0 .41.01.59.01.19.01.45-.07.7.53.25.61.86 2.11.94 2.26.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.31-.13.61.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.37 2.45 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.19.2-.3.41-.25.68-.15.28.1 1.77.84 2.07.99.3.15.51.23.58.35.08.13.08.73-.17 1.43z"/>
        </svg>
        <span class="quick-float-label">WhatsApp</span>
      </a>
      <a href="tel:+919500877244" class="quick-float-btn quick-float-phone" aria-label="Call +91 95008 77244" title="Call +91 95008 77244">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
        </svg>
        <span class="quick-float-label">Call Us</span>
      </a>
      <a href="mailto:letsfly@wingsvacation.com" class="quick-float-btn quick-float-email" aria-label="Email letsfly@wingsvacation.com" title="Email Us">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
          <polyline points="22,6 12,13 2,6"/>
        </svg>
        <span class="quick-float-label">Email Us</span>
      </a>
    `;
    document.body.appendChild(quickDock);
  }
});
