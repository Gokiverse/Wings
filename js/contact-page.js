/**
 * Wings Vacation — Contact Page Form Validation, Spam Protection, WhatsApp & FAQ
 */
document.addEventListener("DOMContentLoaded", () => {
  const { buildWhatsAppUrl } = window.WingsData || {};

  // FAQ Accordion
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    const qBtn = item.querySelector(".faq-question");
    if (!qBtn) return;
    qBtn.addEventListener("click", () => {
      const isActive = item.classList.contains("active");
      faqItems.forEach((other) => {
        other.classList.remove("active");
        other.querySelector(".faq-question")?.setAttribute("aria-expanded", "false");
      });
      if (!isActive) {
        item.classList.add("active");
        qBtn.setAttribute("aria-expanded", "true");
      }
    });
  });

  // Pre-fill from query params (e.g. ?destination=Bali or ?service=Visa Assistance)
  const params = new URLSearchParams(window.location.search);
  const preDest = params.get("destination");
  const preService = params.get("service");
  const cpDestination = document.getElementById("cpDestination");
  const cpPackage = document.getElementById("cpPackage");
  if (preDest && cpDestination) cpDestination.value = preDest;
  if (preService && cpPackage) cpPackage.value = preService;

  const cpDate = document.getElementById("cpDate");
  if (cpDate) {
    cpDate.setAttribute("min", new Date().toISOString().split("T")[0]);
  }

  // Contact Form Validation & WhatsApp Integration
  const form = document.getElementById("contactPageForm");
  if (!form || !buildWhatsAppUrl) return;

  let lastSubmittedAt = 0;

  function setFieldError(inputEl, errId, msg) {
    const errEl = document.getElementById(errId);
    const group = inputEl?.closest(".form-group");
    if (msg) {
      group?.classList.add("has-error");
      if (errEl) errEl.textContent = msg;
      return false;
    }
    group?.classList.remove("has-error");
    if (errEl) errEl.textContent = "";
    return true;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const successEl = document.getElementById("cpFormSuccess");
    if (successEl) {
      successEl.textContent = "";
      successEl.className = "form-success";
    }

    // Honeypot & simple rate-limit spam protection
    const hp = form.querySelector('input[name="company_url"]');
    if (hp && hp.value.trim() !== "") return;
    if (Date.now() - lastSubmittedAt < 4000) return;

    const nameEl = document.getElementById("cpName");
    const phoneEl = document.getElementById("cpPhone");
    const emailEl = document.getElementById("cpEmail");
    const destEl = document.getElementById("cpDestination");
    const dateEl = document.getElementById("cpDate");
    const guestsEl = document.getElementById("cpGuests");
    const pkgEl = document.getElementById("cpPackage");
    const budgetEl = document.getElementById("cpBudget");
    const descEl = document.getElementById("cpDescription");

    const name = nameEl?.value.trim() || "";
    const phone = phoneEl?.value.trim() || "";
    const email = emailEl?.value.trim() || "";
    const dest = destEl?.value.trim() || "";
    const date = dateEl?.value.trim() || "";
    const guests = guestsEl?.value.trim() || "";
    const pkg = pkgEl?.value.trim() || "";
    const budget = budgetEl?.value.trim() || "";
    const desc = descEl?.value.trim() || "";

    const validName = setFieldError(nameEl, "cpNameError", name.length < 2 ? "Please enter your full name." : "");
    const digits = phone.replace(/\D/g, "");
    const validPhone = setFieldError(
      phoneEl,
      "cpPhoneError",
      digits.length < 10 || digits.length > 15 ? "Please enter a valid 10–15 digit mobile number." : ""
    );
    const validEmail = setFieldError(
      emailEl,
      "cpEmailError",
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Please enter a valid email address." : ""
    );
    const validDest = setFieldError(destEl, "cpDestinationError", dest.length < 2 ? "Please enter your preferred destination." : "");

    if (!validName || !validPhone || !validEmail || !validDest) return;

    lastSubmittedAt = Date.now();

    const msg = [
      "Hello Wings Vacation! New Travel Enquiry:",
      `Customer Name: ${name}`,
      `Mobile Number: ${phone}`,
      `Email Address: ${email}`,
      `Preferred Destination: ${dest}`,
      date ? `Travel Date: ${date}` : "",
      guests ? `Number of Travellers: ${guests}` : "",
      pkg ? `Preferred Package / Service: ${pkg}` : "",
      budget ? `Budget: ${budget}` : "",
      desc ? `Additional Requirements: ${desc}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    window.open(buildWhatsAppUrl(msg), "_blank", "noopener,noreferrer");

    if (successEl) {
      successEl.textContent = "Thank you! Your enquiry has been prepared in WhatsApp and our travel specialists will respond shortly.";
      successEl.classList.add("visible");
    }
    form.reset();
  });

  // Clear field errors live as the user types
  [
    ["cpName", "cpNameError"],
    ["cpPhone", "cpPhoneError"],
    ["cpEmail", "cpEmailError"],
    ["cpDestination", "cpDestinationError"],
  ].forEach(([inputId, errId]) => {
    const el = document.getElementById(inputId);
    el?.addEventListener("input", () => setFieldError(el, errId, ""));
  });
});
