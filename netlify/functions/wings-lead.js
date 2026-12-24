/**
 * Netlify Serverless Function: WINGS AI Lead Capture
 * Validates enquiry payload and optionally forwards to LEAD_WEBHOOK_URL.
 */
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  let data;
  try {
    data = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON" }) };
  }

  if (data.honeypot) {
    return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
  }

  const name = String(data.name || "").trim();
  const phone = String(data.phone || "").trim();
  const destination = String(data.destination || "").trim();
  const consent = Boolean(data.consent);

  if (!consent || name.length < 2 || phone.replace(/\D/g, "").length < 10 || destination.length < 2) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: "Valid name, 10+ digit phone, destination, and consent are required." }),
    };
  }

  const leadRecord = {
    source: "WINGS AI",
    submittedAt: new Date().toISOString(),
    name,
    phone,
    email: String(data.email || "").trim(),
    destination,
    travellers: String(data.travellers || "").trim(),
    duration: String(data.duration || "").trim(),
    travelDate: String(data.travelDate || "").trim(),
    budget: String(data.budget || "").trim(),
    notes: String(data.notes || "").trim(),
  };

  const webhookUrl = process.env.LEAD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leadRecord),
      });
    } catch {
      // Do not fail user experience if external webhook has transient issues
    }
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ ok: true, saved: Boolean(webhookUrl), lead: leadRecord }),
  };
};
