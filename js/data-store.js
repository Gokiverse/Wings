/**
 * Wings Vacation — Shared Data Store & Utilities
 * Loads normalized destinations, packages, and services JSON with caching.
 */
(function (global) {
  "use strict";

  const cache = {
    destinations: null,
    packages: null,
    services: null,
  };

  const WHATSAPP_NUMBER = "919500877244";

  async function loadJson(path) {
    const res = await fetch(path);
    if (!res.ok) {
      throw new Error(`Failed to load ${path}: ${res.status}`);
    }
    return res.json();
  }

  async function getDestinationsData() {
    if (!cache.destinations) {
      if (global.__WINGS_DESTINATIONS__) {
        cache.destinations = global.__WINGS_DESTINATIONS__;
      } else {
        cache.destinations = await loadJson("./data/destinations.json");
      }
    }
    return cache.destinations;
  }

  async function getPackagesData() {
    if (!cache.packages) {
      if (global.__WINGS_PACKAGES__) {
        cache.packages = global.__WINGS_PACKAGES__;
      } else if (global.__WINGS_PACKAGES_SUMMARY__) {
        cache.packages = global.__WINGS_PACKAGES_SUMMARY__;
      } else {
        cache.packages = await loadJson("./data/packages.json");
      }
    }
    return cache.packages;
  }

  async function getServicesData() {
    if (!cache.services) {
      if (global.__WINGS_SERVICES__) {
        cache.services = global.__WINGS_SERVICES__;
      } else {
        cache.services = await loadJson("./data/services.json");
      }
    }
    return cache.services;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatINR(amount) {
    const num = Number(amount);
    if (Number.isNaN(num)) return String(amount || "");
    return "₹" + Math.round(num).toLocaleString("en-IN");
  }

  function resolveAssetPath(img) {
    if (!img) return "./assets/Tour.webp";
    if (img.startsWith("./") || img.startsWith("http")) return img;
    return img.includes("/") ? `./${img}` : `./assets/${img}`;
  }

  function buildWhatsAppUrl(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function getContinentLabel(continentId) {
    const labels = {
      asia: "Asia",
      europe: "Europe",
      africa: "Africa",
      "north-america": "North America",
      "south-america": "South America",
      oceania: "Oceania",
      antarctica: "Antarctica",
      india: "India",
    };
    return labels[continentId] || continentId;
  }

  global.WingsData = {
    WHATSAPP_NUMBER,
    getDestinationsData,
    getPackagesData,
    getServicesData,
    escapeHtml,
    formatINR,
    resolveAssetPath,
    buildWhatsAppUrl,
    getContinentLabel,
  };
})(window);
