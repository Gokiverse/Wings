/**
 * Wings Vacation — Services Page (service.html)
 * Renders all 13 services from data/services.json with Learn More modal & Enquire Now CTA.
 */
document.addEventListener("DOMContentLoaded", async () => {
  const { getServicesData, escapeHtml, resolveAssetPath, buildWhatsAppUrl } = window.WingsData || {};
  const grid = document.getElementById("servicesDynamicGrid");
  if (!grid || !getServicesData) return;

  const modal = document.getElementById("serviceDetailModal");
  const modalClose = document.getElementById("serviceModalClose");
  const modalBackdrop = document.getElementById("serviceModalBackdrop");
  const modalTitle = document.getElementById("serviceModalTitle");
  const modalDesc = document.getElementById("serviceModalDesc");
  const modalFeatures = document.getElementById("serviceModalFeatures");
  const modalEnquire = document.getElementById("serviceModalEnquire");
  const modalWa = document.getElementById("serviceModalWa");

  let services = [];
  try {
    const data = await getServicesData();
    services = data.services || [];
  } catch (err) {
    grid.innerHTML = `<div class="wv-error-state">Unable to load services right now.</div>`;
    return;
  }

  function openServiceModal(svc) {
    if (!modal) return;
    if (modalTitle) modalTitle.textContent = svc.title;
    if (modalDesc) modalDesc.textContent = svc.details || svc.shortDesc;
    if (modalFeatures) {
      modalFeatures.innerHTML = (svc.features || []).map((f) => `<li>${escapeHtml(f)}</li>`).join("");
    }
    if (modalEnquire) {
      modalEnquire.href = `contact.html?service=${encodeURIComponent(svc.title)}#contact-main`;
    }
    if (modalWa) {
      modalWa.href = buildWhatsAppUrl(`Hello Wings Vacation! I would like to enquire about ${svc.title}.`);
    }
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeServiceModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  if (modalClose) modalClose.addEventListener("click", closeServiceModal);
  if (modalBackdrop) modalBackdrop.addEventListener("click", closeServiceModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.hidden) closeServiceModal();
  });

  grid.innerHTML = services
    .map(
      (svc) => `
      <article class="service-card" id="${escapeHtml(svc.id)}">
        <div class="service-image-box">
          <img src="${resolveAssetPath(svc.image)}" alt="${escapeHtml(svc.title)}" loading="lazy" decoding="async" />
        </div>
        <div class="service-content">
          <h3>${escapeHtml(svc.title)}</h3>
          <p>${escapeHtml(svc.shortDesc)}</p>
          <div class="svc-card-actions">
            <button type="button" class="svc-learn-btn" data-svc-id="${escapeHtml(svc.id)}">Learn More</button>
            <a href="${escapeHtml(svc.ctaHref || `contact.html?service=${encodeURIComponent(svc.title)}#contact-main`)}" class="svc-enquire-btn">Enquire Now</a>
          </div>
        </div>
      </article>
    `
    )
    .join("");

  grid.querySelectorAll("[data-svc-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const svc = services.find((s) => s.id === btn.getAttribute("data-svc-id"));
      if (svc) openServiceModal(svc);
    });
  });
});
