/**
 * Wings Vacation — Homepage Interactions (index.html)
 * Hero Carousel, Dynamic Continents, Featured International & Domestic Packages,
 * Most Loved Places Carousel, Gallery, Testimonials, Instant Trip Planner & Quick Contact.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const { getDestinationsData, getPackagesData, escapeHtml, resolveAssetPath, formatINR, buildWhatsAppUrl } = window.WingsData || {};

  /* ===========================
     1. Hero Video Carousel
  =========================== */
  const slides = document.querySelectorAll(".carousel-slide");
  const dots = document.querySelectorAll(".dot");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");

  if (slides.length > 0 && dots.length === slides.length && prevBtn && nextBtn) {
    let currentIndex = 0;
    let autoPlayTimer = null;
    const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = navigator.connection && navigator.connection.saveData;
    let videoEnabled = false;

    function loadSlideVideo(slide) {
      if (prefersReducedMotion || saveData || !videoEnabled) return;
      const video = slide.querySelector(".hero-video");
      if (!video) return;
      video.muted = true;
      video.playsInline = true;

      const markReady = () => {
        video.classList.add("is-ready");
        video.play?.().catch(() => {});
      };

      const src = video.getAttribute("data-src");
      if (src && !video.querySelector("source")) {
        const source = document.createElement("source");
        source.src = src;
        source.type = "video/mp4";
        video.appendChild(source);

        const onMediaError = () => {
          // If v1/v2/v5 is not yet uploaded on remote host, fall back to v3.mp4 which is in repo
          if (source.getAttribute("src") !== "./assets/v3.mp4") {
            source.src = "./assets/v3.mp4";
            video.load();
          } else {
            video.classList.remove("is-ready");
          }
        };

        video.addEventListener("loadeddata", markReady, { once: true });
        video.addEventListener("canplay", markReady, { once: true });
        source.addEventListener("error", onMediaError, { once: true });
        video.addEventListener("error", onMediaError, { once: true });
        video.load();
      } else if (video.readyState >= 2) {
        markReady();
      } else {
        video.play?.().catch(() => {});
      }
    }

    function showSlide(index) {
      currentIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const video = slide.querySelector(".hero-video");
        const isActive = i === currentIndex;
        slide.classList.toggle("active", isActive);
        if (video) {
          if (isActive) {
            loadSlideVideo(slide);
          } else {
            video.pause?.();
          }
        }
      });
      dots.forEach((dot, i) => {
        const isActive = i === currentIndex;
        dot.classList.toggle("active", isActive);
        dot.setAttribute("aria-selected", String(isActive));
      });
    }

    function startAutoPlay() {
      clearInterval(autoPlayTimer);
      autoPlayTimer = setInterval(() => showSlide(currentIndex + 1), 5000);
    }

    nextBtn.addEventListener("click", () => { showSlide(currentIndex + 1); startAutoPlay(); });
    prevBtn.addEventListener("click", () => { showSlide(currentIndex - 1); startAutoPlay(); });
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = Number(dot.dataset.index);
        if (!Number.isNaN(idx)) { showSlide(idx); startAutoPlay(); }
      });
    });

    showSlide(0);
    startAutoPlay();

    // Defer video network fetching until right after initial paint
    if (!prefersReducedMotion && !saveData) {
      const enableVideos = () => {
        videoEnabled = true;
        loadSlideVideo(slides[currentIndex]);
      };
      if (document.readyState === "complete") {
        setTimeout(enableVideos, 150);
      } else {
        window.addEventListener("load", () => setTimeout(enableVideos, 150), { once: true });
      }
    }
  }

  /* ===========================
     2. Dynamic Explore Continents & Featured Packages
  =========================== */
  if (getDestinationsData && getPackagesData) {
    try {
      const [destData, pkgData] = await Promise.all([getDestinationsData(), getPackagesData()]);
      const continents = destData.continents || [];
      const destinations = destData.destinations || [];
      const packages = pkgData.packages || [];

      // Explore Destinations Grid (7 Continents + India)
      const homeContinentsGrid = document.getElementById("homeContinentsGrid");
      if (homeContinentsGrid) {
        homeContinentsGrid.innerHTML = continents
          .map((c) => {
            const count = destinations.filter((d) => d.continent === c.id).length;
            return `
              <a href="destination.html?continent=${encodeURIComponent(c.id)}#destinations-catalog" class="wv-continent-card">
                <div class="wv-continent-card-top">
                  <strong>${escapeHtml(c.name)}</strong>
                  <span class="wv-continent-badge">${count} ${count === 1 ? "Destination" : "Destinations"}</span>
                </div>
                <p>${escapeHtml(c.description)}</p>
              </a>
            `;
          })
          .join("");
      }

      function renderHomePkgCards(list, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = list
          .slice(0, 6)
          .map((p) => {
            const waHref = buildWhatsAppUrl(`Hello Wings Vacation! I would like to enquire about "${p.title}" (${p.duration}).`);
            return `
              <article class="pkg-opt-card">
                <div class="pkg-opt-card-img">
                  <img src="${resolveAssetPath(p.image)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" />
                  <span class="dest-place-card-badge">${escapeHtml(p.placeLabel)}</span>
                </div>
                <div class="pkg-opt-card-body">
                  <div class="pkg-opt-card-top">
                    <div class="pkg-opt-title-group">
                      <h3 class="pkg-opt-title">${escapeHtml(p.title)}</h3>
                      <p class="pkg-opt-subtitle">${escapeHtml(p.destination)}</p>
                    </div>
                    <span class="pkg-opt-duration">${escapeHtml(p.duration)}</span>
                  </div>
                  <div class="pkg-opt-card-footer">
                    <div class="pkg-opt-price-box">
                      <span class="pkg-opt-price-label">Starting from</span>
                      <span class="pkg-opt-price-value">${formatINR(p.minPrice)} <small>/ person</small></span>
                    </div>
                    <div class="pkg-card-cta-pair">
                      <a href="package-detail.html?package=${encodeURIComponent(p.slug)}#package-detail" class="pkg-opt-view-btn"><span>View Details</span></a>
                      <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="pkg-opt-enquire-btn"><span>Enquire</span></a>
                    </div>
                  </div>
                </div>
              </article>
            `;
          })
          .join("");
      }

      const intlPkgs = packages.filter((p) => p.scope === "international").sort((a, b) => b.popularity - a.popularity);
      const domPkgs = packages.filter((p) => p.scope === "domestic").sort((a, b) => b.popularity - a.popularity);
      renderHomePkgCards(intlPkgs, "homeInternationalGrid");
      renderHomePkgCards(domPkgs, "homeDomesticGrid");
    } catch (err) {
      // Non-fatal fallback
    }
  }

  /* ===========================
     3. Most Loved Places Carousel
  =========================== */
  const placesTrack = document.getElementById("placesTrack");
  const placesPrevBtn = document.getElementById("placesPrevBtn");
  const placesNextBtn = document.getElementById("placesNextBtn");
  if (placesTrack && placesPrevBtn && placesNextBtn) {
    let offset = 0;
    const cards = placesTrack.querySelectorAll(".place-card");
    function movePlaces(dir) {
      if (!cards.length) return;
      const cardW = cards[0].offsetWidth + 24;
      const maxOffset = Math.max(0, (cards.length - 3) * cardW);
      offset = Math.max(0, Math.min(maxOffset, offset + dir * cardW));
      placesTrack.style.transform = `translateX(-${offset}px)`;
    }
    placesPrevBtn.addEventListener("click", () => movePlaces(-1));
    placesNextBtn.addEventListener("click", () => movePlaces(1));
  }

  /* ===========================
     4. Testimonials Carousel
  =========================== */
  const reviewCards = document.querySelectorAll(".google-review-card");
  const testPrev = document.getElementById("testimonialPrevBtn");
  const testNext = document.getElementById("testimonialNextBtn");
  if (reviewCards.length > 0 && testPrev && testNext) {
    let revIdx = 0;
    function showReview(idx) {
      revIdx = (idx + reviewCards.length) % reviewCards.length;
      reviewCards.forEach((c, i) => c.classList.toggle("active", i === revIdx));
    }
    testPrev.addEventListener("click", () => showReview(revIdx - 1));
    testNext.addEventListener("click", () => showReview(revIdx + 1));
    setInterval(() => showReview(revIdx + 1), 5000);
  }

  /* ===========================
     5. Instant Trip Planner & Quick Contact Forms
  =========================== */
  function wireWhatsAppForm(formId, statusId, fields) {
    const form = document.getElementById(formId);
    if (!form || !buildWhatsAppUrl) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const statusEl = document.getElementById(statusId);
      const hp = form.querySelector('input[name="website"]');
      if (hp && hp.value) return; // Honeypot spam check

      const values = {};
      for (const f of fields) {
        const el = document.getElementById(f.id);
        const val = el ? el.value.trim() : "";
        if (f.required && !val) {
          if (statusEl) {
            statusEl.textContent = `Please enter ${f.label}.`;
            statusEl.className = "form-success visible is-error";
          }
          el?.focus();
          return;
        }
        if (f.type === "phone" && val.replace(/\D/g, "").length < 10) {
          if (statusEl) {
            statusEl.textContent = "Please enter a valid 10+ digit mobile number.";
            statusEl.className = "form-success visible is-error";
          }
          el?.focus();
          return;
        }
        values[f.label] = val;
      }

      const lines = ["Hello Wings Vacation! Trip Enquiry:", ...Object.entries(values).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)];
      window.open(buildWhatsAppUrl(lines.join("\n")), "_blank", "noopener,noreferrer");
      if (statusEl) {
        statusEl.textContent = "Thank you! Your enquiry is ready on WhatsApp and our team will contact you shortly.";
        statusEl.className = "form-success visible";
      }
      form.reset();
    });
  }

  const ipDate = document.getElementById("ipDate");
  if (ipDate) ipDate.setAttribute("min", new Date().toISOString().split("T")[0]);

  wireWhatsAppForm("instantPlannerForm", "ipFormStatus", [
    { id: "ipName", label: "Name", required: true },
    { id: "ipPhone", label: "Mobile Number", required: true, type: "phone" },
    { id: "ipDestination", label: "Destination", required: true },
    { id: "ipDate", label: "Travel Date", required: false },
    { id: "ipTravellers", label: "Travellers", required: false },
    { id: "ipBudget", label: "Budget", required: false },
  ]);

  wireWhatsAppForm("contactForm", "formSuccess", [
    { id: "contactName", label: "Name", required: true },
    { id: "contactPhone", label: "Phone", required: true, type: "phone" },
    { id: "contactDestination", label: "Destination", required: true },
  ]);

  /* ===========================
     6. Glassy Booking Popup Modal
  =========================== */
  const glassModal = document.getElementById("glassBookingModal");
  const glassForm = document.getElementById("glassBookingForm");
  if (glassModal && glassForm && buildWhatsAppUrl) {
    const gbClose = document.getElementById("glassBookingClose");
    const gbBackdrop = document.getElementById("glassBookingBackdrop");
    const gbDate = document.getElementById("gbDate");
    if (gbDate) gbDate.setAttribute("min", new Date().toISOString().split("T")[0]);

    function closeGlassModal() {
      glassModal.hidden = true;
      document.body.style.overflow = "";
      try { sessionStorage.setItem("wv_popup_dismissed", "1"); } catch (_) {}
    }

    if (gbClose) gbClose.addEventListener("click", closeGlassModal);
    if (gbBackdrop) gbBackdrop.addEventListener("click", closeGlassModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !glassModal.hidden) closeGlassModal();
    });

    let popupDismissed = false;
    try { popupDismissed = sessionStorage.getItem("wv_popup_dismissed") === "1"; } catch (_) {}
    if (!popupDismissed) {
      setTimeout(() => {
        if (glassModal.hidden) {
          glassModal.hidden = false;
          document.body.style.overflow = "hidden";
        }
      }, 6000);
    }

    glassForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("gbName")?.value.trim() || "";
      const phone = document.getElementById("gbPhone")?.value.trim() || "";
      const email = document.getElementById("gbEmail")?.value.trim() || "";
      const style = document.getElementById("gbStyle")?.value || "Holiday";
      const dest = document.getElementById("gbDestination")?.value.trim() || "";
      const date = document.getElementById("gbDate")?.value || "";
      const guests = document.getElementById("gbGuests")?.value || "2";
      const successEl = document.getElementById("gbSuccess");

      if (name.length < 2 || phone.replace(/\D/g, "").length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || dest.length < 2 || !date) {
        if (successEl) {
          successEl.textContent = "Please complete all required fields with valid details.";
          successEl.className = "gb-success visible is-error";
        }
        return;
      }

      const msg = [
        "Hello Wings Vacation! Instant Trip Planner Enquiry:",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Email: ${email}`,
        `Category: ${style}`,
        `Destination: ${dest}`,
        `Travel Date: ${date}`,
        `Travellers: ${guests}`,
      ].join("\n");

      window.open(buildWhatsAppUrl(msg), "_blank", "noopener,noreferrer");
      if (successEl) {
        successEl.textContent = "Thank you! Your enquiry is ready on WhatsApp.";
        successEl.className = "gb-success visible";
      }
      glassForm.reset();
    });
  }
});
