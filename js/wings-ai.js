/**
 * Wings Vacation — WINGS AI (100% Free & Open-Source Browser AI)
 * Engine: @mlc-ai/web-llm (Apache 2.0) running Qwen2.5-0.5B-Instruct-q4f16_1-MLC (Apache 2.0)
 * Fallback: Deterministic JavaScript Knowledge Base (destinations, packages, services, FAQs)
 * Zero paid APIs. Zero client-side API keys.
 */
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("wingsAiRoot")) return;

  const ASSISTANT_AVATAR = "./assets/wings-assistant.webp";
  const WHATSAPP_EXPERT_NUMBER = "919403892874";
  const CONTACT_EMAIL = "letsfly@wingsvacation.com";
  const WEBLLM_CDN = "https://esm.run/@mlc-ai/web-llm";
  const MODEL_ID = "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";
  const MODEL_FALLBACK_ID = "Qwen2.5-0.5B-Instruct-q4f32_1-MLC";

  const {
    getDestinationsData,
    getPackagesData,
    getServicesData,
    escapeHtml = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),
    formatINR = (n) => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN"),
  } = window.WingsData || {};

  const root = document.createElement("div");
  root.id = "wingsAiRoot";
  root.className = "wings-ai-root";
  root.innerHTML = `
    <div class="wings-ai-launcher-wrap" id="wingsLauncherWrap">
      <div class="wings-ai-nudge" id="wingsAiNudge" role="status">
        <span>Planning a holiday? Ask <strong>WINGS AI</strong>! ✈️</span>
        <button type="button" class="wings-ai-nudge-close" id="wingsNudgeClose" aria-label="Dismiss welcome tip">&times;</button>
      </div>
      <button type="button" class="wings-ai-launcher" id="wingsLauncherBtn" aria-label="Open WINGS AI Travel Assistant" aria-expanded="false" aria-controls="wingsAiWindow">
        <img src="${ASSISTANT_AVATAR}" alt="WINGS AI Mascot" />
        <span class="wings-ai-online-dot" aria-hidden="true"></span>
        <span class="wings-ai-tooltip">Hi! I'm your Wings Travel Assistant.</span>
      </button>
    </div>

    <section class="wings-ai-window" id="wingsAiWindow" role="dialog" aria-label="WINGS AI Travel Assistant" hidden>
      <header class="wings-ai-header">
        <div class="wings-ai-brand">
          <img src="${ASSISTANT_AVATAR}" alt="WINGS AI" class="wings-ai-avatar-sm" />
          <div class="wings-ai-title-wrap">
            <h2>WINGS AI</h2>
            <p>Your Personal Travel Companion</p>
          </div>
        </div>
        <div class="wings-ai-header-actions">
          <button type="button" class="wings-ai-icon-btn" id="wingsClearBtn" title="Clear chat" aria-label="Clear chat">↺</button>
          <button type="button" class="wings-ai-icon-btn" id="wingsMinBtn" title="Minimize" aria-label="Minimize chat">&minus;</button>
          <button type="button" class="wings-ai-icon-btn" id="wingsCloseBtn" title="Close" aria-label="Close chat">&times;</button>
        </div>
      </header>

      <div class="wings-ai-status-bar" id="wingsStatusBar">
        <span id="wingsModeLabel">Mode: Catalog Assistant (Instant)</span>
        <button type="button" class="wings-ai-model-btn" id="wingsEnableAiBtn">Load Browser AI (Qwen2.5)</button>
      </div>

      <div class="wings-ai-progress-wrap" id="wingsProgressWrap" hidden>
        <div class="wings-ai-progress-text">
          <span id="wingsProgressStage">Preparing WebLLM...</span>
          <strong id="wingsProgressPct">0%</strong>
        </div>
        <div class="wings-ai-progress-track">
          <div class="wings-ai-progress-fill" id="wingsProgressFill"></div>
        </div>
      </div>

      <div class="wings-ai-messages" id="wingsMessages" aria-live="polite"></div>

      <form class="wings-ai-input-bar" id="wingsInputForm" autocomplete="off">
        <input type="text" id="wingsInput" placeholder="Ask in English, Tamil, or Tanglish..." aria-label="Type your travel question" />
        <button type="submit" class="wings-ai-send-btn" id="wingsSendBtn">Send</button>
        <button type="button" class="wings-ai-stop-btn" id="wingsStopBtn" hidden>Stop</button>
      </form>
    </section>
  `;
  document.body.appendChild(root);

  const launcherWrap = document.getElementById("wingsLauncherWrap");
  const launcherBtn = document.getElementById("wingsLauncherBtn");
  const nudgeEl = document.getElementById("wingsAiNudge");
  const nudgeClose = document.getElementById("wingsNudgeClose");
  const chatWindow = document.getElementById("wingsAiWindow");
  const clearBtn = document.getElementById("wingsClearBtn");
  const minBtn = document.getElementById("wingsMinBtn");
  const closeBtn = document.getElementById("wingsCloseBtn");
  const messagesEl = document.getElementById("wingsMessages");
  const inputForm = document.getElementById("wingsInputForm");
  const inputEl = document.getElementById("wingsInput");
  const sendBtn = document.getElementById("wingsSendBtn");
  const stopBtn = document.getElementById("wingsStopBtn");
  const modeLabel = document.getElementById("wingsModeLabel");
  const enableAiBtn = document.getElementById("wingsEnableAiBtn");
  const progressWrap = document.getElementById("wingsProgressWrap");
  const progressStage = document.getElementById("wingsProgressStage");
  const progressPct = document.getElementById("wingsProgressPct");
  const progressFill = document.getElementById("wingsProgressFill");

  const state = {
    history: [],
    prefs: { destination: null, budgetMax: null, travellers: null, days: null, tripType: null },
    kbLoaded: false,
    destinations: [],
    packages: [],
    services: [],
    engine: null,
    isLoadingModel: false,
    isGenerating: false,
    stopRequested: false,
    webGpuSupported: null,
  };

  async function checkWebGPU() {
    if (state.webGpuSupported !== null) return state.webGpuSupported;
    try {
      if (!navigator.gpu) {
        state.webGpuSupported = false;
        return false;
      }
      const adapter = await navigator.gpu.requestAdapter();
      state.webGpuSupported = Boolean(adapter);
      return state.webGpuSupported;
    } catch {
      state.webGpuSupported = false;
      return false;
    }
  }

  async function updateCapabilityBanner() {
    const supported = await checkWebGPU();
    const lowMem = navigator.deviceMemory && navigator.deviceMemory < 4;
    if (state.engine) {
      modeLabel.textContent = "Mode: Browser AI (Qwen2.5-0.5B • WebGPU)";
      enableAiBtn.hidden = true;
    } else if (!supported) {
      modeLabel.textContent = "Mode: Catalog Assistant (WebGPU unavailable)";
      enableAiBtn.hidden = true;
    } else if (lowMem) {
      modeLabel.textContent = "Mode: Catalog Assistant (Low-memory device)";
      enableAiBtn.textContent = "Try Browser AI";
    } else {
      modeLabel.textContent = "Mode: Catalog Assistant (Instant)";
      enableAiBtn.hidden = false;
    }
  }

  async function initWebLLM() {
    if (state.engine || state.isLoadingModel) return;
    const supported = await checkWebGPU();
    if (!supported) {
      appendBotMessage("WebGPU is not supported in this browser. Continuing in instant <strong>Catalog Assistant</strong> mode with full destination, package, and WhatsApp support.");
      return;
    }

    state.isLoadingModel = true;
    enableAiBtn.disabled = true;
    enableAiBtn.textContent = "Loading...";
    progressWrap.hidden = false;
    progressStage.textContent = "Loading WebLLM runtime...";
    progressPct.textContent = "0%";
    progressFill.style.width = "0%";

    try {
      const webllm = await import(WEBLLM_CDN);
      const adapter = await navigator.gpu.requestAdapter();
      const hasF16 = adapter?.features?.has("shader-f16");
      const chosenModel = hasF16 ? MODEL_ID : MODEL_FALLBACK_ID;

      const engine = await webllm.CreateMLCEngine(chosenModel, {
        initProgressCallback: (report) => {
          const pct = Math.round((report.progress || 0) * 100);
          progressStage.textContent = report.text ? report.text.slice(0, 48) : "Caching Qwen2.5-0.5B...";
          progressPct.textContent = `${pct}%`;
          progressFill.style.width = `${pct}%`;
        },
      });

      state.engine = engine;
      progressWrap.hidden = true;
      await updateCapabilityBanner();
      appendBotMessage("<strong>Browser AI (Qwen2.5-0.5B)</strong> is ready and cached locally! Ask me anything in English, Tamil, or Tanglish.");
    } catch (err) {
      progressWrap.hidden = true;
      enableAiBtn.disabled = false;
      enableAiBtn.textContent = "Retry Browser AI";
      appendBotMessage("Could not load the browser AI model on this device (network or GPU memory limit). Using <strong>Catalog Assistant</strong> mode so all package searches and WhatsApp enquiries still work.");
    } finally {
      state.isLoadingModel = false;
    }
  }

  async function ensureKnowledgeBase() {
    if (state.kbLoaded) return;
    try {
      const [d, p, s] = await Promise.all([
        getDestinationsData ? getDestinationsData() : { destinations: [] },
        getPackagesData ? getPackagesData() : { packages: [] },
        getServicesData ? getServicesData() : { services: [] },
      ]);
      state.destinations = d.destinations || [];
      state.packages = p.packages || [];
      state.services = s.services || [];
      state.kbLoaded = true;
    } catch {
      state.kbLoaded = true;
    }
  }

  function detectLanguage(text) {
    if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
    const tanglishRe = /\b(vanakkam|epdi|enna|venum|poganum|evlo|kudunga|sollunga|irukka|unga|nalla|la|trip\s*poganum|family\s*oda|budget\s*la|panlam|romba|nanri|machan|anna|akka|bro)\b/i;
    if (tanglishRe.test(text)) return "tanglish";
    return "en";
  }

  function buildExpertWhatsAppUrl(summaryObj = {}) {
    const lines = [
      "Hello Wings Vacation Team!",
      "I would like to enquire about a holiday package.",
      summaryObj.destination ? `Destination: ${summaryObj.destination}` : "",
      summaryObj.travellers ? `Travellers: ${summaryObj.travellers}` : "",
      summaryObj.duration ? `Duration: ${summaryObj.duration}` : "",
      summaryObj.budget ? `Budget: ${summaryObj.budget}` : "",
      summaryObj.travelDate ? `Travel Date: ${summaryObj.travelDate}` : "",
      summaryObj.name ? `Name: ${summaryObj.name}` : "",
      summaryObj.phone ? `Phone: ${summaryObj.phone}` : "",
      summaryObj.email ? `Email: ${summaryObj.email}` : "",
      summaryObj.notes ? `Requirements: ${summaryObj.notes}` : "",
      "Please contact me with suitable package details.",
    ].filter(Boolean);
    return `https://wa.me/${WHATSAPP_EXPERT_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function extractQueryPreferences(text) {
    const q = text.toLowerCase();
    const kMatch = q.match(/(?:under|below|budget|around|within|rs\.?|₹)\s*(\d+(?:\.\d+)?)\s*(k|lakh|lac)?/i);
    if (kMatch) {
      let val = parseFloat(kMatch[1]);
      const unit = (kMatch[2] || "").toLowerCase();
      if (unit === "k") val *= 1000;
      else if (unit === "lakh" || unit === "lac") val *= 100000;
      else if (val < 500) val *= 1000;
      state.prefs.budgetMax = Math.round(val);
    }
    const dMatch = q.match(/(\d+)\s*(?:days?|nights?|naal)/i);
    if (dMatch) state.prefs.days = parseInt(dMatch[1], 10);
    const tMatch = q.match(/(\d+)\s*(?:people|persons?|pax|travellers?|adults?|members?|per)/i);
    if (tMatch) state.prefs.travellers = parseInt(tMatch[1], 10);

    if (/honeymoon|couple|romantic/i.test(q)) state.prefs.tripType = "honeymoon";
    else if (/family|kids|parents/i.test(q)) state.prefs.tripType = "family";
    else if (/friends|group/i.test(q)) state.prefs.tripType = "group";
    else if (/solo/i.test(q)) state.prefs.tripType = "solo";

    const aliases = { dubai: "uae", "abu dhabi": "uae", thailand: "thailand", singapore: "singapore" };
    for (const [alias, target] of Object.entries(aliases)) {
      if (q.includes(alias)) {
        state.prefs.destination = alias === "dubai" ? "Dubai (UAE)" : alias.charAt(0).toUpperCase() + alias.slice(1);
        return target;
      }
    }
    const foundDest = state.destinations.find((d) => q.includes(d.name.toLowerCase()) || q.includes(d.country.toLowerCase()));
    if (foundDest) {
      state.prefs.destination = foundDest.name;
      return foundDest.placeKey;
    }
    return null;
  }

  function searchKB(text) {
    const q = text.toLowerCase();
    const matchedKey = extractQueryPreferences(text);

    const destMatches = state.destinations.filter((d) => {
      if (matchedKey && d.placeKey === matchedKey) return true;
      return q.includes(d.name.toLowerCase()) || q.includes(d.country.toLowerCase());
    });

    let pkgMatches = state.packages.filter((p) => {
      const hay = `${p.title} ${p.destination} ${p.placeLabel} ${p.country} ${p.placeKey}`.toLowerCase();
      if (matchedKey && (p.placeKey === matchedKey || hay.includes(matchedKey))) return true;
      if (state.prefs.destination && hay.includes(state.prefs.destination.toLowerCase().split(" ")[0])) return true;
      return false;
    });

    if (pkgMatches.length === 0 && q.length > 3) {
      const tokens = q.split(/\s+/).filter((w) => w.length > 3 && !["trip", "tour", "package", "packages", "holiday", "want", "plan", "days", "with", "family"].includes(w));
      if (tokens.length) {
        pkgMatches = state.packages.filter((p) => {
          const hay = `${p.title} ${p.destination} ${p.placeLabel} ${p.country}`.toLowerCase();
          return tokens.some((t) => hay.includes(t));
        });
      }
    }

    if (state.prefs.budgetMax) {
      const under = pkgMatches.filter((p) => (p.minPrice || 0) <= state.prefs.budgetMax);
      if (under.length) pkgMatches = under;
    }
    if (state.prefs.tripType && state.prefs.tripType !== "solo") {
      const byType = pkgMatches.filter((p) => (p.categories || []).includes(state.prefs.tripType));
      if (byType.length) pkgMatches = byType;
    }
    if (state.prefs.days) {
      pkgMatches.sort((a, b) => Math.abs((a.days || 5) - state.prefs.days) - Math.abs((b.days || 5) - state.prefs.days));
    }

    const svcMatches = state.services.filter((s) =>
      q.includes(s.id) || q.includes(s.title.toLowerCase().split(" ")[0]) || /visa|passport|forex|insurance|mice|wedding|hotel/i.test(q)
    );

    return { destMatches: destMatches.slice(0, 3), pkgMatches: pkgMatches.slice(0, 4), svcMatches: svcMatches.slice(0, 4) };
  }

  function buildSystemPrompt(lang, kb) {
    const kbLines = [];
    if (kb.destMatches.length) {
      kbLines.push("Destinations:");
      kb.destMatches.forEach((d) => kbLines.push(`- ${d.name} (${d.country}): ${d.subtitle}. Best time: ${d.bestTime}. Attractions: ${(d.attractions || []).join(", ")}.`));
    }
    if (kb.pkgMatches.length) {
      kbLines.push("Confirmed Packages:");
      kb.pkgMatches.forEach((p) => kbLines.push(`- ${p.title} | ${p.destination} | ${p.duration} | ${p.price}`));
    } else {
      kbLines.push("Confirmed Packages: None found in catalog for this query.");
    }
    if (kb.svcMatches.length) {
      kbLines.push("Services:");
      kb.svcMatches.forEach((s) => kbLines.push(`- ${s.title}: ${s.shortDesc}`));
    }

    return [
      "You are WINGS AI, the friendly Personal Travel Companion for Wings Vacation (https://aaawings.netlify.app/).",
      `Reply in ${lang === "ta" ? "Tamil" : lang === "tanglish" ? "Tanglish (Tamil in English script)" : "English"}.`,
      "Contact: WhatsApp +91 94038 92874, Email letsfly@wingsvacation.com, Coimbatore, India.",
      "Rules: Only quote confirmed packages/prices from the Knowledge Base below. Never invent prices, hotels, flights, or guarantee visa approval. Keep answers concise.",
      kbLines.join("\n"),
    ].join("\n\n");
  }

  function formatReplyHtml(text) {
    return escapeHtml(text).replace(/\n/g, "<br>").replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function renderPackageCards(pkgs) {
    if (!pkgs.length) return "";
    return `
      <div class="wings-ai-pkg-cards">
        ${pkgs
          .map(
            (p) => `
          <div class="wings-ai-pkg-card">
            <h4>${escapeHtml(p.title)}</h4>
            <div class="wings-ai-pkg-meta">${escapeHtml(p.destination)} &bull; ${escapeHtml(p.duration)} &bull; <strong>${escapeHtml(p.price)}</strong></div>
            <div class="wings-ai-pkg-links">
              <a href="package-detail.html?package=${encodeURIComponent(p.slug)}#package-detail" class="wings-ai-link-btn">View Package Details</a>
              <button type="button" class="wings-ai-enquire-btn" data-enquire-pkg="${escapeHtml(p.title)}" data-enquire-dest="${escapeHtml(p.placeLabel)}">Enquire Now</button>
            </div>
          </div>
        `
          )
          .join("")}
      </div>
    `;
  }

  function appendBotMessage(htmlContent, quickActions = []) {
    const msg = document.createElement("div");
    msg.className = "wings-ai-msg wings-ai-msg-bot";
    const actionsHtml = quickActions.length
      ? `<div class="wings-ai-quick-actions">${quickActions
          .map((a) => `<button type="button" class="wings-ai-quick-btn" data-quick="${escapeHtml(a.query)}">${escapeHtml(a.label)}</button>`)
          .join("")}</div>`
      : "";

    msg.innerHTML = `
      <img src="${ASSISTANT_AVATAR}" alt="WINGS AI" class="wings-ai-msg-avatar" />
      <div class="wings-ai-bubble">${htmlContent}${actionsHtml}</div>
    `;
    messagesEl.appendChild(msg);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return msg;
  }

  function appendUserMessage(text) {
    const msg = document.createElement("div");
    msg.className = "wings-ai-msg wings-ai-msg-user";
    msg.innerHTML = `<div class="wings-ai-bubble">${escapeHtml(text)}</div>`;
    messagesEl.appendChild(msg);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function showLeadForm(prefillDest = "", prefillPkg = "") {
    const formId = "wingsLeadForm_" + Date.now();
    const waUrl = buildExpertWhatsAppUrl({
      destination: prefillDest || state.prefs.destination || "",
      travellers: state.prefs.travellers ? String(state.prefs.travellers) : "",
      duration: state.prefs.days ? `${state.prefs.days} Days` : "",
      budget: state.prefs.budgetMax ? formatINR(state.prefs.budgetMax) : "",
    });

    appendBotMessage(`
      <strong>Share your trip details for a personalised quote:</strong>
      <form class="wings-ai-lead-form" id="${formId}">
        <input type="text" name="honeypot" tabindex="-1" style="position:absolute;left:-9999px;" aria-hidden="true" />
        <input type="text" name="name" placeholder="Your Full Name *" required />
        <input type="tel" name="phone" placeholder="WhatsApp / Mobile Number *" required />
        <input type="email" name="email" placeholder="Email Address (optional)" />
        <input type="text" name="destination" placeholder="Preferred Destination *" value="${escapeHtml(prefillDest || state.prefs.destination || "")}" required />
        <input type="text" name="travellers" placeholder="Number of Travellers (e.g. 4)" value="${state.prefs.travellers || ""}" />
        <input type="date" name="travelDate" aria-label="Travel Date" />
        <input type="text" name="budget" placeholder="Approximate Budget (e.g. ₹50,000)" value="${state.prefs.budgetMax ? formatINR(state.prefs.budgetMax) : ""}" />
        <textarea name="notes" rows="2" placeholder="Additional requirements (hotel tier, flights, etc.)">${escapeHtml(prefillPkg ? `Interested in: ${prefillPkg}` : "")}</textarea>
        <label class="wings-ai-consent-row">
          <input type="checkbox" name="consent" required />
          <span>I consent to Wings Vacation contacting me via WhatsApp, phone, or email regarding this enquiry.</span>
        </label>
        <button type="submit" class="wings-ai-enquire-btn">Review &amp; Confirm Enquiry</button>
      </form>
      <div class="wings-ai-pkg-links" style="margin-top:0.5rem;">
        <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="wings-ai-wa-btn">Talk to Our Travel Expert on WhatsApp</a>
      </div>
    `);

    const formEl = document.getElementById(formId);
    formEl?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(formEl);
      const payload = {
        honeypot: fd.get("honeypot"),
        name: String(fd.get("name") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        destination: String(fd.get("destination") || "").trim(),
        travellers: String(fd.get("travellers") || "").trim(),
        travelDate: String(fd.get("travelDate") || "").trim(),
        budget: String(fd.get("budget") || "").trim(),
        notes: String(fd.get("notes") || "").trim(),
        consent: Boolean(fd.get("consent")),
      };

      if (!payload.consent || payload.name.length < 2 || payload.phone.replace(/\D/g, "").length < 10 || payload.destination.length < 2) {
        appendBotMessage("Please enter a valid name, 10+ digit WhatsApp/phone number, destination, and check the consent box.");
        return;
      }

      try {
        await fetch("/api/wings-lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } catch {
        // Static/offline fallback uses WhatsApp link directly
      }

      const confirmWa = buildExpertWhatsAppUrl(payload);
      appendBotMessage(`
        <strong>Enquiry Summary Confirmed</strong><br>
        • <strong>Name:</strong> ${escapeHtml(payload.name)}<br>
        • <strong>Phone:</strong> ${escapeHtml(payload.phone)}<br>
        • <strong>Destination:</strong> ${escapeHtml(payload.destination)}<br>
        ${payload.travellers ? `• <strong>Travellers:</strong> ${escapeHtml(payload.travellers)}<br>` : ""}
        ${payload.travelDate ? `• <strong>Travel Date:</strong> ${escapeHtml(payload.travelDate)}<br>` : ""}
        ${payload.budget ? `• <strong>Budget:</strong> ${escapeHtml(payload.budget)}<br>` : ""}
        <div class="wings-ai-pkg-links" style="margin-top:0.55rem;">
          <a href="${confirmWa}" target="_blank" rel="noopener noreferrer" class="wings-ai-wa-btn">Send Enquiry on WhatsApp</a>
        </div>
      `);
    });
  }

  function buildCatalogFallback(userText, lang, kb) {
    const q = userText.toLowerCase();

    if (/talk to|expert|agent|book|enquire|contact|call|whatsapp/i.test(q)) {
      const waUrl = buildExpertWhatsAppUrl({
        destination: state.prefs.destination || "",
        travellers: state.prefs.travellers ? String(state.prefs.travellers) : "",
        duration: state.prefs.days ? `${state.prefs.days} Days` : "",
        budget: state.prefs.budgetMax ? formatINR(state.prefs.budgetMax) : "",
      });
      const intro =
        lang === "ta"
          ? `நிச்சயமாக! எங்கள் Wings Vacation பயண நிபுணர்கள் (+91 94038 92874) உங்களுக்கு உதவ தயாராக உள்ளனர்.`
          : lang === "tanglish"
            ? `Nichayama! Enga Wings Vacation travel experts (+91 94038 92874) ungaluku help panna ready-ah irukanga.`
            : `I would be glad to connect you with our travel specialists on WhatsApp (+91 94038 92874) or email ${CONTACT_EMAIL}.`;
      return {
        html: `${intro}<div class="wings-ai-pkg-links" style="margin-top:0.55rem;"><a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="wings-ai-wa-btn">Talk to Our Travel Expert</a><button type="button" class="wings-ai-enquire-btn" data-open-lead="1">Fill Enquiry Form</button></div>`,
        actions: [],
      };
    }

    if (/visa|passport|forex|insurance|mice/i.test(q)) {
      const svcText =
        lang === "ta"
          ? `Wings Vacation பாஸ்போர்ட் உதவி, விசா ஆலோசனை, Forex, பயணக் காப்பீடு மற்றும் கார்ப்பரேட் MICE சேவைகளை வழங்குகிறது. குறிப்பு: விசா அனுமதி அந்தந்த தூதரகத்தின் முடிவுக்கு உட்பட்டது.`
          : lang === "tanglish"
            ? `Wings Vacation passport assistance, visa guidance, forex, travel insurance, and MICE events ellame handle pannuvom. Note: Visa approval embassy decision poruthu irukum.`
            : `Wings Vacation provides **Passport Assistance**, **Visa Guidance**, **Forex Services**, **Travel Insurance**, and **Corporate MICE Events**. Note: Visa approval is solely at the discretion of the respective embassy/consulate.`;
      return {
        html: `${formatReplyHtml(svcText)}<div class="wings-ai-pkg-links" style="margin-top:0.5rem;"><a href="service.html#all-services" class="wings-ai-link-btn">View All 13 Services</a></div>`,
        actions: [{ label: "Talk to Our Travel Expert", query: "Talk to Our Travel Expert" }],
      };
    }

    if (/plan|itinerary|days|holiday/i.test(q) && state.prefs.destination) {
      const destName = state.prefs.destination;
      const days = state.prefs.days || 5;
      const pkgHtml = kb.pkgMatches.length
        ? `<p style="margin-top:0.5rem;"><strong>Confirmed Wings Vacation Packages:</strong></p>${renderPackageCards(kb.pkgMatches)}`
        : `<p style="margin-top:0.5rem;">Note: We do not currently have pre-listed ${escapeHtml(destName)} packages in our online catalog, so our team can customise this itinerary for you.</p>`;
      const header =
        lang === "ta"
          ? `உங்கள் ${days}-நாள் ${escapeHtml(destName)} பயணத்திற்கான **பரிந்துரைக்கப்பட்ட பயணத் திட்டம் (Suggested Itinerary)**:`
          : lang === "tanglish"
            ? `Unga ${days}-day ${escapeHtml(destName)} trip-ku oru **Suggested Itinerary** idho:`
            : `Here is a **Suggested ${days}-Day ${escapeHtml(destName)} Itinerary** (customisable):`;
      return {
        html: `${header}<br>• Day 1: Arrival, hotel check-in &amp; evening local exploration<br>• Day 2: Signature landmarks &amp; cultural sightseeing<br>• Day 3: Scenic excursion / island or nature tour<br>• Day 4: Leisure, shopping &amp; local dining<br>• Day ${days}: Airport transfer &amp; departure${pkgHtml}`,
        actions: [{ label: "Talk to Our Travel Expert", query: "Talk to Our Travel Expert" }],
      };
    }

    if (kb.destMatches.length || kb.pkgMatches.length) {
      const destSummary = kb.destMatches
        .map((d) => `<strong>${escapeHtml(d.name)} (${escapeHtml(d.country)})</strong>: ${escapeHtml(d.subtitle)}. <em>Best time:</em> ${escapeHtml(d.bestTime)}.`)
        .join("<br>");
      const pkgSection = kb.pkgMatches.length
        ? renderPackageCards(kb.pkgMatches)
        : `<p style="margin-top:0.4rem;">We don't have pre-listed online packages for this exact query yet, but our team crafts custom packages on request.</p>`;
      return {
        html: `${destSummary ? destSummary + "<br>" : ""}${pkgSection}`,
        actions: [
          { label: "Plan My Trip", query: "Plan My Trip" },
          { label: "Talk to Our Travel Expert", query: "Talk to Our Travel Expert" },
        ],
      };
    }

    const defaultMsg =
      lang === "ta"
        ? `உங்கள் பயணத்தை திட்டமிட உதவ தயாராக உள்ளேன்! எந்த நாடு, பட்ஜெட் மற்றும் நாட்கள் என்று சொல்லுங்கள்.`
        : lang === "tanglish"
          ? `Unga holiday plan panna help panren! Entha destination, budget, ethana days nu sollunga.`
          : `I can search **114 destinations** and **552 tour packages** for you! Tell me your destination, budget, number of travellers, or duration.`;
    return {
      html: defaultMsg,
      actions: [
        { label: "Explore Destinations", query: "Explore Destinations" },
        { label: "Find Holiday Packages", query: "Find Holiday Packages" },
        { label: "Plan My Trip", query: "Plan My Trip" },
      ],
    };
  }

  function setGeneratingUI(active) {
    state.isGenerating = active;
    sendBtn.hidden = active;
    stopBtn.hidden = !active;
  }

  async function handleUserInput(rawText) {
    const text = rawText.trim();
    if (!text || state.isGenerating) return;
    appendUserMessage(text);
    await ensureKnowledgeBase();

    const lang = detectLanguage(text);
    state.history.push({ role: "user", content: text });
    if (state.history.length > 10) state.history = state.history.slice(-10);

    const kb = searchKB(text);

    if (state.engine) {
      setGeneratingUI(true);
      state.stopRequested = false;
      const botMsg = appendBotMessage(`<div class="wings-ai-typing"><span></span><span></span><span></span></div>`);
      const bubble = botMsg.querySelector(".wings-ai-bubble");

      try {
        const sysPrompt = buildSystemPrompt(lang, kb);
        const stream = await state.engine.chat.completions.create({
          messages: [{ role: "system", content: sysPrompt }, ...state.history],
          stream: true,
          temperature: 0.6,
          max_tokens: 450,
        });

        let fullText = "";
        for await (const chunk of stream) {
          if (state.stopRequested) break;
          const delta = chunk.choices?.[0]?.delta?.content || "";
          fullText += delta;
          bubble.innerHTML = formatReplyHtml(fullText);
          messagesEl.scrollTop = messagesEl.scrollHeight;
        }

        if (fullText.trim()) {
          state.history.push({ role: "assistant", content: fullText });
          const pkgHtml = kb.pkgMatches.length ? renderPackageCards(kb.pkgMatches) : "";
          bubble.innerHTML = `${formatReplyHtml(fullText)}${pkgHtml}<div class="wings-ai-quick-actions"><button type="button" class="wings-ai-quick-btn" data-quick="Talk to Our Travel Expert">Talk to Our Travel Expert</button></div>`;
        }
      } catch {
        const fb = buildCatalogFallback(text, lang, kb);
        bubble.innerHTML = fb.html;
      } finally {
        setGeneratingUI(false);
        messagesEl.scrollTop = messagesEl.scrollHeight;
      }
      return;
    }

    // Deterministic Catalog Assistant Fallback (never pretends to be an LLM)
    const fb = buildCatalogFallback(text, lang, kb);
    state.history.push({ role: "assistant", content: fb.html.replace(/<[^>]+>/g, " ").trim() });
    appendBotMessage(fb.html, fb.actions);
  }

  function showWelcome() {
    messagesEl.innerHTML = "";
    state.history = [];
    appendBotMessage(
      `Hello! Welcome to Wings Vacation! ✈️<br>
      I'm <strong>WINGS AI</strong>, your personal travel companion.<br>
      Planning your next holiday? Let me help you discover destinations, explore packages and plan your perfect trip!<br>
      <strong>Where would you love to travel?</strong>`,
      [
        { label: "Explore Destinations", query: "Explore Destinations" },
        { label: "Find Holiday Packages", query: "Find Holiday Packages" },
        { label: "Plan My Trip", query: "Plan My Trip" },
        { label: "Visa & Passport Assistance", query: "Visa & Passport Assistance" },
        { label: "Talk to Our Travel Expert", query: "Talk to Our Travel Expert" },
      ]
    );
  }

  function openWidget() {
    chatWindow.hidden = false;
    launcherWrap.hidden = true;
    launcherBtn.setAttribute("aria-expanded", "true");
    updateCapabilityBanner();
    if (!messagesEl.hasChildNodes()) showWelcome();
    setTimeout(() => inputEl?.focus(), 60);
  }

  function closeWidget() {
    chatWindow.hidden = true;
    launcherWrap.hidden = false;
    launcherBtn.setAttribute("aria-expanded", "false");
  }

  launcherBtn.addEventListener("click", openWidget);
  nudgeEl?.addEventListener("click", (e) => {
    if (e.target === nudgeClose) {
      nudgeEl.style.display = "none";
      return;
    }
    openWidget();
  });
  minBtn.addEventListener("click", closeWidget);
  closeBtn.addEventListener("click", closeWidget);
  clearBtn.addEventListener("click", showWelcome);
  enableAiBtn.addEventListener("click", initWebLLM);
  stopBtn.addEventListener("click", () => {
    state.stopRequested = true;
    state.engine?.interruptGenerate?.();
  });

  inputForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = inputEl.value;
    inputEl.value = "";
    handleUserInput(val);
  });

  messagesEl.addEventListener("click", (e) => {
    const qBtn = e.target.closest("[data-quick]");
    if (qBtn) {
      const q = qBtn.getAttribute("data-quick");
      if (q === "Explore Destinations") {
        appendUserMessage(q);
        appendBotMessage(
          `We offer curated journeys across <strong>7 Continents &amp; India (114 destinations)</strong>! Popular picks: Bali, UAE (Dubai), Malaysia, Vietnam, Sri Lanka, Maldives, Switzerland, and Kashmir.<br>Which destination interests you?`,
          [
            { label: "Bali", query: "Tell me about Bali" },
            { label: "Dubai / UAE", query: "Tell me about Dubai" },
            { label: "Vietnam", query: "Tell me about Vietnam" },
            { label: "Sri Lanka", query: "Tell me about Sri Lanka" },
          ]
        );
        return;
      }
      if (q === "Find Holiday Packages") {
        appendUserMessage(q);
        appendBotMessage(
          `Tell me your destination, approximate budget, travellers, and days!<br><em>Example: "Bali family trip for 4 people under 60k for 5 days"</em>`
        );
        return;
      }
      if (q === "Plan My Trip") {
        appendUserMessage(q);
        appendBotMessage(
          `Tell me your destination, number of days, and who's travelling!<br><em>Example: "I want to visit Thailand with my family for 5 days"</em>`
        );
        return;
      }
      handleUserInput(q);
      return;
    }

    const enqBtn = e.target.closest("[data-enquire-pkg]");
    if (enqBtn) {
      showLeadForm(enqBtn.getAttribute("data-enquire-dest") || "", enqBtn.getAttribute("data-enquire-pkg") || "");
      return;
    }

    if (e.target.closest("[data-open-lead]")) {
      showLeadForm();
    }
  });
});
