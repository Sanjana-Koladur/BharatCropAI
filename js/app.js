/* ==========================================================================
   Farm to Fork — Frontend JavaScript (Connected to Flask Backend)
   Handles navigation, marketplace filtering, INR formatting, and backend API
   integrations for registration, crop listings, enquiries, negotiations,
   and order management.
   ========================================================================== */

(function () {
  "use strict";

  const SESSION_KEY = "farmToForkSession";

  const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  });
  const preciseInrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  });

  function formatINR(amount) {
    return inrFormatter.format(amount);
  }

  function formatPreciseINR(amount) {
    return preciseInrFormatter.format(amount);
  }

  function formatCropPrice(amount, unit) {
    return `${formatINR(amount)}/${unit}`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function setSession(role, profile) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role, profile }));
    } catch (_err) {
      // Ignore storage errors in restricted browser contexts
    }
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (_err) {
      // Ignore storage errors
    }
  }

  async function apiRequest(url, options = {}) {
    const config = {
      method: options.method || "GET",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    };
    if (options.body !== undefined) {
      config.body = JSON.stringify(options.body);
    }

    let response;
    try {
      response = await fetch(url, config);
    } catch (_networkErr) {
      throw new Error(
        "Unable to reach the Flask backend server. Ensure run.py is running at http://127.0.0.1:5000."
      );
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status}).`);
    }
    return data;
  }

  const FALLBACK_CROPS = {
    "CRP-0001": {
      id: "CRP-0001",
      key: "tomatoes",
      crop_name: "Tomatoes",
      category: "vegetables",
      farmer_id: "FRM-0001",
      farmer_name: "Ramesh Patel",
      location: "Greenfield Valley",
      quantity: 450,
      quantity_unit: "kg",
      price_inr: 32,
      price_unit: "kg",
      image: "images/crop-tomatoes.svg",
      status: "available",
      is_demo: true,
      description:
        "Sample listing showing how vine-ripened tomatoes can be offered directly to local households, restaurants, and grocers."
    },
    "CRP-0002": {
      id: "CRP-0002",
      key: "onions",
      crop_name: "Onions",
      category: "vegetables",
      farmer_id: "FRM-0002",
      farmer_name: "Sunita Deshmukh",
      location: "Oakridge County",
      quantity: 1200,
      quantity_unit: "kg",
      price_inr: 2400,
      price_unit: "quintal",
      image: "images/crop-onions.svg",
      status: "available",
      is_demo: true,
      description:
        "Sample listing illustrating bulk and retail-ready cured red and golden onions directly from farm storage."
    },
    "CRP-0003": {
      id: "CRP-0003",
      key: "potatoes",
      crop_name: "Potatoes",
      category: "vegetables",
      farmer_id: "FRM-0003",
      farmer_name: "Harpreet Singh",
      location: "Riverbend Plains",
      quantity: 2000,
      quantity_unit: "kg",
      price_inr: 1800,
      price_unit: "quintal",
      image: "images/crop-potatoes.svg",
      status: "available",
      is_demo: true,
      description:
        "Sample listing demonstrating bulk harvest availability suited for supermarkets, restaurants, and wholesale buyers."
    },
    "CRP-0004": {
      id: "CRP-0004",
      key: "mangoes",
      crop_name: "Mangoes",
      category: "fruits",
      farmer_id: "FRM-0004",
      farmer_name: "Lakshmi Rao",
      location: "Suncrest Orchards",
      quantity: 320,
      quantity_unit: "kg",
      price_inr: 120,
      price_unit: "kg",
      image: "images/crop-mangoes.svg",
      status: "available",
      is_demo: true,
      description:
        "Sample seasonal orchard listing showing how direct trade helps fruit growers capture fairer farm-gate value."
    }
  };

  let activeCrops = Object.values(FALLBACK_CROPS);
  let activeCategoryFilter = "all";

  document.addEventListener("DOMContentLoaded", () => {
    initYear();
    initCurrencyFormatting();
    initHeaderAndNav();
    initMarketplaceFilters();
    initScrollReveal();
    initModalSystem();
    syncServerSession();
    loadCropsFromBackend();
  });

  async function syncServerSession() {
    try {
      const data = await apiRequest("/api/auth/session");
      if (data.authenticated && data.user && data.role) {
        setSession(data.role, data.user);
      } else {
        clearSession();
      }
    } catch (_err) {
      // Offline file:// mode — keep existing behavior
    }
  }

  function initCurrencyFormatting() {
    document.querySelectorAll(".crop-price[data-price-inr]").forEach((el) => {
      const amount = Number(el.dataset.priceInr);
      const unit = el.dataset.priceUnit || "kg";
      if (!Number.isFinite(amount)) return;
      el.innerHTML = `${formatINR(amount)}<small>/${escapeHtml(unit)} (Indicative)</small>`;
    });
  }

  function initYear() {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function initHeaderAndNav() {
    const header = document.getElementById("site-header");
    const navToggle = document.getElementById("nav-toggle");
    const primaryNav = document.getElementById("primary-nav");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));

    if (header) {
      const updateHeaderShadow = () => {
        header.classList.toggle("scrolled", window.scrollY > 12);
      };
      updateHeaderShadow();
      window.addEventListener("scroll", updateHeaderShadow, { passive: true });
    }

    const closeMenu = () => {
      if (!navToggle || !primaryNav) return;
      navToggle.setAttribute("aria-expanded", "false");
      primaryNav.classList.remove("open");
    };

    if (navToggle && primaryNav) {
      navToggle.addEventListener("click", () => {
        const isOpen = navToggle.getAttribute("aria-expanded") === "true";
        navToggle.setAttribute("aria-expanded", String(!isOpen));
        primaryNav.classList.toggle("open", !isOpen);
      });

      navLinks.forEach((link) => {
        link.addEventListener("click", () => {
          closeMenu();
        });
      });

      document.addEventListener("click", (event) => {
        if (
          primaryNav.classList.contains("open") &&
          !primaryNav.contains(event.target) &&
          !navToggle.contains(event.target)
        ) {
          closeMenu();
        }
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && primaryNav.classList.contains("open")) {
          closeMenu();
          navToggle.focus();
        }
      });
    }

    const sections = navLinks
      .map((link) => {
        const targetId = link.getAttribute("href");
        if (!targetId || !targetId.startsWith("#")) return null;
        return { link, section: document.querySelector(targetId) };
      })
      .filter((item) => item && item.section);

    if (sections.length > 0) {
      const updateActiveLink = () => {
        const scrollPos = window.scrollY + 120;
        let current = sections[0];
        sections.forEach((item) => {
          if (item.section.offsetTop <= scrollPos) {
            current = item;
          }
        });
        navLinks.forEach((l) => l.classList.remove("active"));
        current.link.classList.add("active");
      };
      window.addEventListener("scroll", updateActiveLink, { passive: true });
      updateActiveLink();
    }
  }

  function formatCropQuantity(crop) {
    const qtyNum = Number(crop.quantity);
    const formattedQty = new Intl.NumberFormat("en-IN").format(qtyNum);
    if (crop.quantity_unit === "kg" && crop.price_unit === "quintal" && qtyNum >= 100) {
      const quintals = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(
        qtyNum / 100
      );
      return `${formattedQty} kg (${quintals} quintals)`;
    }
    return `${formattedQty} ${crop.quantity_unit} available`;
  }

  function renderCropGrid(crops) {
    const cropGrid = document.getElementById("crop-grid");
    if (!cropGrid) return;

    cropGrid.innerHTML = crops
      .map((crop) => {
        const categoryLabel =
          crop.category.charAt(0).toUpperCase() + crop.category.slice(1);
        const searchIndex = `${crop.crop_name} ${crop.farmer_name} ${crop.location} ${crop.category}`.toLowerCase();
        const badgeText = crop.is_demo ? "Sample Listing" : "Farmer Listing";
        const farmerTag = crop.is_demo ? ' <span class="demo-tag">(Demo)</span>' : "";
        const priceSuffix = crop.is_demo ? " (Indicative)" : "";
        const buttonLabel = crop.is_demo ? "View Sample Details" : "View Listing & Order";
        const imageSrc = crop.image || "images/about-direct.svg";

        return `
          <article
            class="crop-card reveal is-visible"
            data-category="${escapeHtml(crop.category)}"
            data-search="${escapeHtml(searchIndex)}"
          >
            <div class="crop-image-wrap">
              <img
                src="${escapeHtml(imageSrc)}"
                alt="${escapeHtml(crop.crop_name)} listed by ${escapeHtml(crop.farmer_name)}"
                class="crop-image"
                loading="lazy"
              />
              <span class="crop-demo-badge">${escapeHtml(badgeText)}</span>
              <span class="crop-category-badge">${escapeHtml(categoryLabel)}</span>
            </div>
            <div class="crop-body">
              <div class="crop-header">
                <h3 class="crop-title">${escapeHtml(crop.crop_name)}</h3>
                <span class="crop-price" data-price-inr="${escapeHtml(crop.price_inr)}" data-price-unit="${escapeHtml(crop.price_unit)}">
                  ${formatINR(crop.price_inr)}<small>/${escapeHtml(crop.price_unit)}${priceSuffix}</small>
                </span>
              </div>
              <dl class="crop-meta">
                <div class="crop-meta-row">
                  <dt>${crop.is_demo ? "Sample Farmer" : "Farmer"}</dt>
                  <dd>${escapeHtml(crop.farmer_name)}${farmerTag}</dd>
                </div>
                <div class="crop-meta-row">
                  <dt>Location</dt>
                  <dd>${escapeHtml(crop.location)}</dd>
                </div>
                <div class="crop-meta-row">
                  <dt>Quantity</dt>
                  <dd>${escapeHtml(formatCropQuantity(crop))}</dd>
                </div>
              </dl>
              <button
                type="button"
                class="btn btn-outline-primary btn-block crop-detail-btn"
                data-crop-id="${escapeHtml(crop.id)}"
                data-crop="${escapeHtml(crop.crop_name.toLowerCase())}"
              >
                ${buttonLabel}
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    applyMarketplaceFilters();
  }

  async function loadCropsFromBackend() {
    try {
      const data = await apiRequest("/api/crops");
      if (Array.isArray(data.crops) && data.crops.length > 0) {
        activeCrops = data.crops;
        renderCropGrid(activeCrops);
      }
    } catch (_err) {
      // Preserve static HTML cards gracefully if opened offline via file://
    }
  }

  function applyMarketplaceFilters() {
    const searchInput = document.getElementById("crop-search");
    const cards = Array.from(document.querySelectorAll(".crop-card"));
    const emptyState = document.getElementById("empty-filter-state");
    if (cards.length === 0) return;

    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    let visibleCount = 0;

    cards.forEach((card) => {
      const category = card.dataset.category || "";
      const searchText = (card.dataset.search || "").toLowerCase();

      const matchesCategory = activeCategoryFilter === "all" || category === activeCategoryFilter;
      const matchesQuery = query === "" || searchText.includes(query);
      const isVisible = matchesCategory && matchesQuery;

      card.hidden = !isVisible;
      if (isVisible) {
        visibleCount += 1;
      }
    });

    if (emptyState) {
      emptyState.hidden = visibleCount > 0;
    }
  }

  function initMarketplaceFilters() {
    const filterButtons = Array.from(document.querySelectorAll(".filter-tab"));
    const searchInput = document.getElementById("crop-search");

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        activeCategoryFilter = button.dataset.filter || "all";
        filterButtons.forEach((btn) => {
          const isSelected = btn === button;
          btn.classList.toggle("active", isSelected);
          btn.setAttribute("aria-selected", String(isSelected));
        });
        applyMarketplaceFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyMarketplaceFilters);
    }
  }

  function initScrollReveal() {
    const revealEls = Array.from(document.querySelectorAll(".reveal"));
    if (revealEls.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  function convertQuantity(quantity, fromUnit, toUnit) {
    if (fromUnit === toUnit) return quantity;
    if (fromUnit === "kg" && toUnit === "quintal") return quantity / 100;
    if (fromUnit === "quintal" && toUnit === "kg") return quantity * 100;
    return quantity;
  }

  function findCropByTrigger(btn) {
    const cropId = btn.dataset.cropId;
    if (cropId) {
      const byId = activeCrops.find((c) => c.id === cropId);
      if (byId) return byId;
    }
    const cropKey = (btn.dataset.crop || "").toLowerCase();
    return (
      activeCrops.find((c) => c.crop_name.toLowerCase() === cropKey) ||
      Object.values(FALLBACK_CROPS).find((c) => c.key === cropKey) ||
      null
    );
  }

  function initModalSystem() {
    const modal = document.getElementById("app-modal");
    const modalBadge = document.getElementById("modal-badge");
    const modalTitle = document.getElementById("modal-title");
    const modalBody = document.getElementById("modal-body");
    const closeBtn = document.getElementById("modal-close");
    const confirmCloseBtn = document.getElementById("modal-confirm-close");
    const navToggle = document.getElementById("nav-toggle");
    const primaryNav = document.getElementById("primary-nav");

    if (!modal || !modalBadge || !modalTitle || !modalBody) return;

    let lastFocusedElement = null;

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
        lastFocusedElement.focus();
      }
    };

    const openModal = ({ badge, title, htmlContent }) => {
      lastFocusedElement = document.activeElement;

      if (primaryNav && primaryNav.classList.contains("open") && navToggle) {
        primaryNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }

      modalBadge.textContent = badge;
      modalTitle.textContent = title;
      modalBody.innerHTML = htmlContent;
      modal.hidden = false;
      document.body.style.overflow = "hidden";

      if (closeBtn) {
        closeBtn.focus();
      }
    };

    function showFeedback(container, type, message) {
      if (!container) return;
      container.innerHTML = `<div class="modal-alert modal-alert--${type}">${escapeHtml(message)}</div>`;
    }

    function validatePhoneClient(phone) {
      const digits = phone.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }

    // ------------------------------------------------------------------
    // Registration Modal (Farmer / Buyer) -> POST /api/farmers|buyers/register
    // ------------------------------------------------------------------
    function openRegisterModal(initialRole = "farmer") {
      const role = initialRole === "buyer" ? "buyer" : "farmer";
      openModal({
        badge: "Account Registration",
        title: role === "farmer" ? "Join as a Farmer" : "Join as a Buyer",
        htmlContent: renderRegisterFormHtml(role)
      });
    }

    function renderRegisterFormHtml(role) {
      const isFarmer = role === "farmer";
      const roleSpecificFields = isFarmer
        ? `
          <div class="form-group">
            <label for="reg-farm-name">Farm Name *</label>
            <input id="reg-farm-name" name="farm_name" class="form-control" type="text" placeholder="e.g., Green Valley Farms" required />
          </div>
          <div class="form-group">
            <label for="reg-primary-crops">Primary Crops (comma-separated)</label>
            <input id="reg-primary-crops" name="primary_crops" class="form-control" type="text" placeholder="e.g., Tomatoes, Onions" />
          </div>
        `
        : `
          <div class="form-row-2">
            <div class="form-group">
              <label for="reg-buyer-type">Buyer Type *</label>
              <select id="reg-buyer-type" name="buyer_type" class="form-control" required>
                <option value="consumer">Individual Consumer</option>
                <option value="retailer">Retailer</option>
                <option value="restaurant">Restaurant</option>
                <option value="supermarket">Supermarket</option>
                <option value="bulk_buyer">Bulk Buyer</option>
              </select>
            </div>
            <div class="form-group">
              <label for="reg-org-name">Business / Organization (Optional)</label>
              <input id="reg-org-name" name="organization_name" class="form-control" type="text" placeholder="e.g., FreshMart" />
            </div>
          </div>
        `;

      return `
        <div class="modal-role-switch" role="group" aria-label="Select account role">
          <button type="button" class="role-option ${isFarmer ? "active" : ""}" data-preview-role="farmer">
            Join as a Farmer
          </button>
          <button type="button" class="role-option ${!isFarmer ? "active" : ""}" data-preview-role="buyer">
            Join as a Buyer
          </button>
        </div>

        <form id="register-form" class="modal-form" data-reg-role="${role}" novalidate>
          <div class="form-row-2">
            <div class="form-group">
              <label for="reg-full-name">Full Name *</label>
              <input id="reg-full-name" name="full_name" class="form-control" type="text" placeholder="Enter your full name" required />
            </div>
            <div class="form-group">
              <label for="reg-phone">Phone Number *</label>
              <input id="reg-phone" name="phone" class="form-control" type="tel" placeholder="e.g., +91-9876543210" required />
            </div>
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label for="reg-location">Village / City / District *</label>
              <input id="reg-location" name="location" class="form-control" type="text" placeholder="e.g., Nashik, Maharashtra" required />
            </div>
            <div class="form-group">
              <label for="reg-email">Email (Optional)</label>
              <input id="reg-email" name="email" class="form-control" type="email" placeholder="you@example.com" />
            </div>
          </div>
          ${roleSpecificFields}
          <div class="form-row-2">
            <div class="form-group">
              <label for="reg-password">Password * (min. 6 characters)</label>
              <input id="reg-password" name="password" class="form-control" type="password" minlength="6" autocomplete="new-password" placeholder="Create a password" required />
            </div>
            <div class="form-group">
              <label for="reg-confirm-password">Confirm Password *</label>
              <input id="reg-confirm-password" name="confirm_password" class="form-control" type="password" minlength="6" autocomplete="new-password" placeholder="Re-enter password" required />
            </div>
          </div>
          <div id="register-feedback"></div>
          <div class="modal-inline-actions">
            <button type="submit" class="btn btn-primary">
              ${isFarmer ? "Register Farmer Account" : "Register Buyer Account"}
            </button>
            <button type="button" class="btn btn-ghost" data-switch-to-login>
              Already Registered? Login
            </button>
          </div>
        </form>
      `;
    }

    // ------------------------------------------------------------------
    // Login & Active Account Workspace Modal
    // ------------------------------------------------------------------
    function openLoginOrWorkspaceModal() {
      const session = getSession();
      if (session && session.profile) {
        if (session.role === "farmer") {
          openFarmerWorkspace(session.profile, "list");
        } else {
          openBuyerWorkspace(session.profile, "enquiries");
        }
        return;
      }

      openModal({
        badge: "Account Authentication",
        title: "Login to Farm to Fork",
        htmlContent: `
          <p>Sign in with your role, registered phone number, and password to manage crops, enquiries, negotiations, and orders.</p>
          <form id="login-form" class="modal-form" novalidate>
            <div class="form-group">
              <label for="login-role">Account Role *</label>
              <select id="login-role" name="role" class="form-control" required>
                <option value="farmer">Farmer</option>
                <option value="buyer">Buyer</option>
              </select>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="login-phone">Registered Phone *</label>
                <input id="login-phone" name="phone" class="form-control" type="tel" autocomplete="username" placeholder="e.g., 9000000001" required />
              </div>
              <div class="form-group">
                <label for="login-password">Password *</label>
                <input id="login-password" name="password" class="form-control" type="password" autocomplete="current-password" placeholder="Enter your password" required />
              </div>
            </div>
            <div id="login-feedback"></div>
            <div class="modal-inline-actions">
              <button type="submit" class="btn btn-primary">Login</button>
              <button type="button" class="btn btn-ghost" data-demo-login="farmer">Demo Farmer</button>
              <button type="button" class="btn btn-ghost" data-demo-login="buyer">Demo Buyer</button>
            </div>
          </form>
        `
      });
    }

    // ------------------------------------------------------------------
    // Farmer Workspace (List Crop, My Crops, Profit Calculator, Enquiries, Negotiations, Orders)
    // ------------------------------------------------------------------
    async function openFarmerWorkspace(farmer, activeTab = "list", bannerMsg = "") {
      const tabsHtml = `
        <div class="modal-tabs" role="tablist">
          <button type="button" class="modal-tab-btn ${activeTab === "list" ? "active" : ""}" data-farmer-tab="list">List Produce</button>
          <button type="button" class="modal-tab-btn ${activeTab === "crops" ? "active" : ""}" data-farmer-tab="crops">My Crops</button>
          <button type="button" class="modal-tab-btn ${activeTab === "profit" ? "active" : ""}" data-farmer-tab="profit">Profit Calculator</button>
          <button type="button" class="modal-tab-btn ${activeTab === "enquiries" ? "active" : ""}" data-farmer-tab="enquiries">Enquiries</button>
          <button type="button" class="modal-tab-btn ${activeTab === "negotiations" ? "active" : ""}" data-farmer-tab="negotiations">Negotiations</button>
          <button type="button" class="modal-tab-btn ${activeTab === "orders" ? "active" : ""}" data-farmer-tab="orders">Orders</button>
          <button type="button" class="modal-tab-btn" data-logout>Sign Out</button>
        </div>
      `;

      let contentHtml = bannerMsg
        ? `<div class="modal-alert modal-alert--success">${escapeHtml(bannerMsg)}</div>`
        : "";

      if (activeTab === "list") {
        contentHtml += `
          <form id="create-crop-form" class="modal-form" novalidate>
            <div class="form-row-2">
              <div class="form-group">
                <label for="crop-name">Crop Name *</label>
                <input id="crop-name" name="crop_name" class="form-control" type="text" placeholder="e.g., Fresh Spinach" required />
              </div>
              <div class="form-group">
                <label for="crop-category">Category *</label>
                <select id="crop-category" name="category" class="form-control" required>
                  <option value="vegetables">Vegetables</option>
                  <option value="fruits">Fruits</option>
                  <option value="grains">Grains</option>
                  <option value="pulses">Pulses</option>
                  <option value="spices">Spices</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="crop-qty">Available Quantity *</label>
                <input id="crop-qty" name="quantity" class="form-control" type="number" min="1" step="any" placeholder="e.g., 250" required />
              </div>
              <div class="form-group">
                <label for="crop-qty-unit">Quantity Unit *</label>
                <select id="crop-qty-unit" name="quantity_unit" class="form-control" required>
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                </select>
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="crop-price">Asking Price (₹ INR) *</label>
                <input id="crop-price" name="price_inr" class="form-control" type="number" min="1" step="any" placeholder="e.g., 40" required />
              </div>
              <div class="form-group">
                <label for="crop-price-unit">Price Per *</label>
                <select id="crop-price-unit" name="price_unit" class="form-control" required>
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="crop-location">Farm Location *</label>
              <input id="crop-location" name="location" class="form-control" type="text" value="${escapeHtml(farmer.location)}" required />
            </div>
            <div class="form-group">
              <label for="crop-desc">Description (Optional)</label>
              <textarea id="crop-desc" name="description" class="form-control" rows="2" placeholder="Harvest quality, grade, or pickup details"></textarea>
            </div>
            <div id="crop-form-feedback"></div>
            <button type="submit" class="btn btn-primary">Publish Crop Listing</button>
          </form>
        `;
      } else if (activeTab === "crops") {
        try {
          const data = await apiRequest(`/api/crops?farmer_id=${encodeURIComponent(farmer.id)}`);
          if (!data.crops || data.crops.length === 0) {
            contentHtml += `<p class="modal-notice">No crop listings published yet. Use "List Produce" to add your first harvest.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.crops.map((c) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(c.crop_name)} (${escapeHtml(c.id)})</strong>
                  <span class="workspace-status">${escapeHtml(c.status)}</span>
                </div>
                <div class="workspace-meta">
                  Price: <strong>${formatCropPrice(c.price_inr, c.price_unit)}</strong> &bull;
                  Quantity: ${escapeHtml(formatCropQuantity(c))} &bull; ${escapeHtml(c.location)}
                </div>
                <div class="modal-inline-actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-farmer-delete-crop="${escapeHtml(c.id)}">Remove Listing</button>
                </div>
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      } else if (activeTab === "profit") {
        contentHtml += `
        <div class="profit-calculator">
          <p class="profit-calculator__intro">
            Estimate your crop's profitability using your own harvest, selling price, and expenses.
            Results are estimates based only on the information you enter; no AI predictions are used.
          </p>
          <form id="profit-calculator-form" class="modal-form" novalidate>
            <div class="form-group">
              <label for="profit-crop-name">Crop Name *</label>
              <input id="profit-crop-name" name="crop_name" class="form-control" type="text" placeholder="e.g., Tomatoes" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label for="profit-quantity">Total Harvested Quantity (kg) *</label>
                <input id="profit-quantity" name="quantity" class="form-control" type="number" min="0" step="any" placeholder="e.g., 1000" required />
              </div>
              <div class="form-group">
                <label for="profit-price">Selling Price per kg (₹) *</label>
                <input id="profit-price" name="selling_price" class="form-control" type="number" min="0" step="any" placeholder="e.g., 35" required />
              </div>
            </div>
            <p class="profit-calculator__section-title">Production expenses (₹)</p>
            <div class="form-row-2">
              <div class="form-group">
                <label for="profit-seed-cost">Seed Cost (₹)</label>
                <input id="profit-seed-cost" name="seed_cost" class="form-control" type="number" min="0" step="any" value="0" />
              </div>
              <div class="form-group">
                <label for="profit-fertilizer-cost">Fertilizer Cost (₹)</label>
                <input id="profit-fertilizer-cost" name="fertilizer_cost" class="form-control" type="number" min="0" step="any" value="0" />
              </div>
              <div class="form-group">
                <label for="profit-labour-cost">Labour Cost (₹)</label>
                <input id="profit-labour-cost" name="labour_cost" class="form-control" type="number" min="0" step="any" value="0" />
              </div>
              <div class="form-group">
                <label for="profit-irrigation-cost">Irrigation Cost (₹)</label>
                <input id="profit-irrigation-cost" name="irrigation_cost" class="form-control" type="number" min="0" step="any" value="0" />
              </div>
              <div class="form-group">
                <label for="profit-transport-cost">Transportation Cost (₹)</label>
                <input id="profit-transport-cost" name="transport_cost" class="form-control" type="number" min="0" step="any" value="0" />
              </div>
              <div class="form-group">
                <label for="profit-other-cost">Other Expenses (₹)</label>
                <input id="profit-other-cost" name="other_cost" class="form-control" type="number" min="0" step="any" value="0" />
              </div>
            </div>
            <div id="profit-calculator-feedback" aria-live="polite"></div>
            <div class="modal-inline-actions">
              <button type="submit" class="btn btn-primary">Calculate Profit</button>
              <button type="reset" class="btn btn-ghost">Reset</button>
            </div>
          </form>
          <section id="profit-calculator-results" class="profit-results" aria-live="polite" hidden>
            <h3 class="profit-results__title">Estimate for <span id="profit-result-crop"></span></h3>
            <div class="profit-results__grid">
              <div class="profit-result">
                <span>Total Production Cost</span>
                <strong id="profit-result-cost"></strong>
              </div>
              <div class="profit-result">
                <span>Expected Total Revenue</span>
                <strong id="profit-result-revenue"></strong>
              </div>
              <div class="profit-result profit-result--highlight" id="profit-result-net-card">
                <span>Estimated Net Profit / Loss</span>
                <strong id="profit-result-net"></strong>
              </div>
              <div class="profit-result">
                <span>Profit Margin</span>
                <strong id="profit-result-margin"></strong>
              </div>
              <div class="profit-result">
                <span>Cost per kg</span>
                <strong id="profit-result-cost-per-kg"></strong>
              </div>
              <div class="profit-result">
                <span>Break-even Selling Price per kg</span>
                <strong id="profit-result-break-even"></strong>
              </div>
            </div>
            <p class="profit-calculator__disclaimer">These are estimates based on user-entered data, not AI-generated predictions.</p>
          </section>
        </div>
        `;
      } else if (activeTab === "enquiries") {
        try {
          const data = await apiRequest(`/api/enquiries?farmer_id=${encodeURIComponent(farmer.id)}`);
          if (!data.enquiries || data.enquiries.length === 0) {
            contentHtml += `<p class="modal-notice">No buyer enquiries received yet.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.enquiries.map((e) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(e.crop_name)} &bull; From ${escapeHtml(e.buyer_name)}</strong>
                  <span class="workspace-status">${escapeHtml(e.status)}</span>
                </div>
                <div class="workspace-meta">
                  Requested: ${escapeHtml(e.requested_quantity)} ${escapeHtml(e.quantity_unit)}
                  ${e.proposed_price_display ? ` &bull; Proposed: <strong>${escapeHtml(e.proposed_price_display)}</strong>` : ""}
                  ${e.message ? `<br/>"${escapeHtml(e.message)}"` : ""}
                </div>
                <div class="modal-inline-actions">
                  <button type="button" class="btn btn-outline-primary btn-sm" data-mark-enquiry="${escapeHtml(e.id)}" data-status="responded">Mark Responded</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-mark-enquiry="${escapeHtml(e.id)}" data-status="closed">Close</button>
                </div>
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      } else if (activeTab === "negotiations") {
        try {
          const data = await apiRequest(`/api/negotiations?farmer_id=${encodeURIComponent(farmer.id)}`);
          if (!data.negotiations || data.negotiations.length === 0) {
            contentHtml += `<p class="modal-notice">No active price negotiations yet.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.negotiations.map((n) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(n.crop_name)} (${escapeHtml(n.quantity)} ${escapeHtml(n.quantity_unit)})</strong>
                  <span class="workspace-status">${escapeHtml(n.status.replace(/_/g, " "))}</span>
                </div>
                <div class="workspace-meta">
                  Listed: ${formatCropPrice(n.listed_price_inr, n.price_unit)} &bull;
                  Current Offer: <strong>${formatCropPrice(n.current_price_inr, n.price_unit)}</strong>
                </div>
                ${n.status !== "accepted" && n.status !== "rejected" ? `
                  <div class="modal-inline-actions">
                    <input type="number" min="1" step="any" class="form-control" style="max-width:140px;" placeholder="Counter ₹" data-counter-input="${escapeHtml(n.id)}" />
                    <button type="button" class="btn btn-outline-primary btn-sm" data-counter-submit="${escapeHtml(n.id)}" data-actor="farmer">Send Counter</button>
                    <button type="button" class="btn btn-primary btn-sm" data-neg-respond="${escapeHtml(n.id)}" data-decision="accept" data-actor="farmer">Accept</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-neg-respond="${escapeHtml(n.id)}" data-decision="reject" data-actor="farmer">Reject</button>
                  </div>
                ` : ""}
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      } else if (activeTab === "orders") {
        try {
          const data = await apiRequest(`/api/orders?farmer_id=${encodeURIComponent(farmer.id)}`);
          if (!data.orders || data.orders.length === 0) {
            contentHtml += `<p class="modal-notice">No orders received yet.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.orders.map((o) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(o.id)} &bull; ${escapeHtml(o.crop_name)}</strong>
                  <span class="workspace-status">${escapeHtml(o.status.replace(/_/g, " "))}</span>
                </div>
                <div class="workspace-meta">
                  Buyer: ${escapeHtml(o.buyer_name)} &bull; Qty: ${escapeHtml(o.quantity)} ${escapeHtml(o.quantity_unit)} &bull;
                  Total: <strong>${formatINR(o.total_amount_inr)}</strong> (${escapeHtml(o.unit_price_display)})
                </div>
                <div class="modal-inline-actions">
                  <button type="button" class="btn btn-outline-primary btn-sm" data-order-status="${escapeHtml(o.id)}" data-next-status="confirmed">Confirm</button>
                  <button type="button" class="btn btn-outline-primary btn-sm" data-order-status="${escapeHtml(o.id)}" data-next-status="packed">Mark Packed</button>
                  <button type="button" class="btn btn-primary btn-sm" data-order-status="${escapeHtml(o.id)}" data-next-status="completed">Mark Completed</button>
                </div>
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      }

      openModal({
        badge: `Farmer Workspace • ${farmer.id}`,
        title: `${farmer.full_name} — ${farmer.farm_name}`,
        htmlContent: tabsHtml + contentHtml
      });
    }

    // ------------------------------------------------------------------
    // Buyer Workspace (My Enquiries, My Negotiations, My Orders)
    // ------------------------------------------------------------------
    async function openBuyerWorkspace(buyer, activeTab = "enquiries", bannerMsg = "") {
      const tabsHtml = `
        <div class="modal-tabs" role="tablist">
          <button type="button" class="modal-tab-btn ${activeTab === "enquiries" ? "active" : ""}" data-buyer-tab="enquiries">My Enquiries</button>
          <button type="button" class="modal-tab-btn ${activeTab === "negotiations" ? "active" : ""}" data-buyer-tab="negotiations">My Negotiations</button>
          <button type="button" class="modal-tab-btn ${activeTab === "orders" ? "active" : ""}" data-buyer-tab="orders">My Orders</button>
          <button type="button" class="modal-tab-btn" data-logout>Sign Out</button>
        </div>
      `;

      let contentHtml = bannerMsg
        ? `<div class="modal-alert modal-alert--success">${escapeHtml(bannerMsg)}</div>`
        : "";

      if (activeTab === "enquiries") {
        try {
          const data = await apiRequest(`/api/enquiries?buyer_id=${encodeURIComponent(buyer.id)}`);
          if (!data.enquiries || data.enquiries.length === 0) {
            contentHtml += `<p class="modal-notice">You have not sent any crop enquiries yet. Open any crop card in the Marketplace to send one.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.enquiries.map((e) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(e.crop_name)} (${escapeHtml(e.id)})</strong>
                  <span class="workspace-status">${escapeHtml(e.status)}</span>
                </div>
                <div class="workspace-meta">
                  Quantity: ${escapeHtml(e.requested_quantity)} ${escapeHtml(e.quantity_unit)}
                  ${e.proposed_price_display ? ` &bull; Proposed: <strong>${escapeHtml(e.proposed_price_display)}</strong>` : ""}
                </div>
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      } else if (activeTab === "negotiations") {
        try {
          const data = await apiRequest(`/api/negotiations?buyer_id=${encodeURIComponent(buyer.id)}`);
          if (!data.negotiations || data.negotiations.length === 0) {
            contentHtml += `<p class="modal-notice">No price negotiations started yet.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.negotiations.map((n) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(n.crop_name)} (${escapeHtml(n.quantity)} ${escapeHtml(n.quantity_unit)})</strong>
                  <span class="workspace-status">${escapeHtml(n.status.replace(/_/g, " "))}</span>
                </div>
                <div class="workspace-meta">
                  Current Price: <strong>${formatCropPrice(n.current_price_inr, n.price_unit)}</strong>
                </div>
                ${n.status === "pending_buyer" ? `
                  <div class="modal-inline-actions">
                    <input type="number" min="1" step="any" class="form-control" style="max-width:140px;" placeholder="Counter ₹" data-counter-input="${escapeHtml(n.id)}" />
                    <button type="button" class="btn btn-outline-primary btn-sm" data-counter-submit="${escapeHtml(n.id)}" data-actor="buyer">Counter</button>
                    <button type="button" class="btn btn-primary btn-sm" data-neg-respond="${escapeHtml(n.id)}" data-decision="accept" data-actor="buyer">Accept</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-neg-respond="${escapeHtml(n.id)}" data-decision="reject" data-actor="buyer">Reject</button>
                  </div>
                ` : ""}
                ${n.status === "accepted" ? `
                  <div class="modal-inline-actions">
                    <button type="button" class="btn btn-primary btn-sm" data-place-neg-order="${escapeHtml(n.id)}">Confirm Order at ${formatINR(n.agreed_price_inr)}/${escapeHtml(n.price_unit)}</button>
                  </div>
                ` : ""}
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      } else if (activeTab === "orders") {
        try {
          const data = await apiRequest(`/api/orders?buyer_id=${encodeURIComponent(buyer.id)}`);
          if (!data.orders || data.orders.length === 0) {
            contentHtml += `<p class="modal-notice">No orders placed yet. Open any crop card in the Marketplace to place an order.</p>`;
          } else {
            contentHtml += `<div class="workspace-list">` + data.orders.map((o) => `
              <div class="workspace-card">
                <div class="workspace-card-head">
                  <strong>${escapeHtml(o.id)} &bull; ${escapeHtml(o.crop_name)}</strong>
                  <span class="workspace-status">${escapeHtml(o.status.replace(/_/g, " "))}</span>
                </div>
                <div class="workspace-meta">
                  Farmer: ${escapeHtml(o.farmer_name)} &bull; Qty: ${escapeHtml(o.quantity)} ${escapeHtml(o.quantity_unit)} &bull;
                  Total: <strong>${formatINR(o.total_amount_inr)}</strong> (${escapeHtml(o.unit_price_display)})
                </div>
              </div>
            `).join("") + `</div>`;
          }
        } catch (err) {
          contentHtml += `<div class="modal-alert modal-alert--error">${escapeHtml(err.message)}</div>`;
        }
      }

      openModal({
        badge: `Buyer Workspace • ${buyer.id}`,
        title: `${buyer.full_name} (${buyer.buyer_type})`,
        htmlContent: tabsHtml + contentHtml
      });
    }

    // ------------------------------------------------------------------
    // Crop Details + Buyer Enquiry / Price Negotiation / Order Modal
    // ------------------------------------------------------------------
    function openCropModal(crop, activeTab = "details") {
      const session = getSession();
      const isBuyerSession = session && session.role === "buyer";
      const lotUnits = convertQuantity(Number(crop.quantity), crop.quantity_unit, crop.price_unit);
      const estimatedLotValue = formatINR(Number(crop.price_inr) * lotUnits);
      const categoryDisplay = crop.category.charAt(0).toUpperCase() + crop.category.slice(1);

      const buyerPrompt = isBuyerSession
        ? `<p class="modal-notice">Acting as Buyer: <strong>${escapeHtml(session.profile.full_name)}</strong> (${escapeHtml(session.profile.id)})</p>`
        : `
          <div class="modal-notice">
            Sign in or register as a Buyer to submit this action.
            <div class="modal-inline-actions">
              <button type="button" class="btn btn-outline-primary btn-sm" data-quick-demo-buyer="${escapeHtml(crop.id)}" data-crop-tab="${activeTab}">
                Use Demo Buyer (Ananya Verma)
              </button>
              <button type="button" class="btn btn-ghost btn-sm" data-open-buyer-reg>
                Register as Buyer
              </button>
            </div>
          </div>
        `;

      const tabsHtml = `
        <div class="modal-tabs" role="tablist">
          <button type="button" class="modal-tab-btn ${activeTab === "details" ? "active" : ""}" data-crop-modal-id="${escapeHtml(crop.id)}" data-crop-tab="details">Details</button>
          <button type="button" class="modal-tab-btn ${activeTab === "enquiry" ? "active" : ""}" data-crop-modal-id="${escapeHtml(crop.id)}" data-crop-tab="enquiry">Send Enquiry</button>
          <button type="button" class="modal-tab-btn ${activeTab === "negotiate" ? "active" : ""}" data-crop-modal-id="${escapeHtml(crop.id)}" data-crop-tab="negotiate">Negotiate Price</button>
          <button type="button" class="modal-tab-btn ${activeTab === "order" ? "active" : ""}" data-crop-modal-id="${escapeHtml(crop.id)}" data-crop-tab="order">Place Order</button>
        </div>
      `;

      let tabBody = "";
      if (activeTab === "details") {
        tabBody = `
          <p>${escapeHtml(crop.description || "Direct farm-to-buyer listing.")}</p>
          <div class="modal-detail-list">
            <div><span>Category</span><strong>${escapeHtml(categoryDisplay)}</strong></div>
            <div><span>${crop.is_demo ? "Sample Farmer" : "Farmer"}</span><strong>${escapeHtml(crop.farmer_name)}</strong></div>
            <div><span>Location</span><strong>${escapeHtml(crop.location)}</strong></div>
            <div><span>Available Quantity</span><strong>${escapeHtml(formatCropQuantity(crop))}</strong></div>
            <div><span>Indicative Price</span><strong>${formatCropPrice(crop.price_inr, crop.price_unit)}</strong></div>
            <div><span>Illustrative Lot Value</span><strong>${estimatedLotValue}</strong></div>
          </div>
        `;
      } else if (activeTab === "enquiry") {
        tabBody = `
          ${buyerPrompt}
          <form id="crop-enquiry-form" class="modal-form" data-crop-id="${escapeHtml(crop.id)}" novalidate>
            <div class="form-row-2">
              <div class="form-group">
                <label for="enq-qty">Requested Quantity *</label>
                <input id="enq-qty" name="requested_quantity" class="form-control" type="number" min="1" step="any" placeholder="e.g., 100" required />
              </div>
              <div class="form-group">
                <label for="enq-unit">Unit *</label>
                <select id="enq-unit" name="quantity_unit" class="form-control">
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="enq-price">Proposed Price in ₹ INR per ${escapeHtml(crop.price_unit)} (Optional)</label>
              <input id="enq-price" name="proposed_price_inr" class="form-control" type="number" min="1" step="any" placeholder="Listed at ₹${escapeHtml(crop.price_inr)}/${escapeHtml(crop.price_unit)}" />
            </div>
            <div class="form-group">
              <label for="enq-message">Message to Farmer</label>
              <textarea id="enq-message" name="message" class="form-control" rows="2" placeholder="Ask about harvest date, grading, or pickup"></textarea>
            </div>
            <div id="crop-action-feedback"></div>
            <button type="submit" class="btn btn-primary" ${isBuyerSession ? "" : "disabled"}>Submit Enquiry</button>
          </form>
        `;
      } else if (activeTab === "negotiate") {
        tabBody = `
          ${buyerPrompt}
          <form id="crop-negotiate-form" class="modal-form" data-crop-id="${escapeHtml(crop.id)}" novalidate>
            <div class="form-row-2">
              <div class="form-group">
                <label for="neg-qty">Quantity *</label>
                <input id="neg-qty" name="quantity" class="form-control" type="number" min="1" step="any" placeholder="e.g., 200" required />
              </div>
              <div class="form-group">
                <label for="neg-unit">Unit *</label>
                <select id="neg-unit" name="quantity_unit" class="form-control">
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="neg-offer">Your Offer Price (₹ INR / ${escapeHtml(crop.price_unit)}) *</label>
              <input id="neg-offer" name="offered_price_inr" class="form-control" type="number" min="1" step="any" placeholder="Listed at ₹${escapeHtml(crop.price_inr)}" required />
            </div>
            <div class="form-group">
              <label for="neg-note">Note for Farmer (Optional)</label>
              <input id="neg-note" name="note" class="form-control" type="text" placeholder="e.g., Weekly recurring pickup" />
            </div>
            <div id="crop-action-feedback"></div>
            <button type="submit" class="btn btn-primary" ${isBuyerSession ? "" : "disabled"}>Send Price Offer</button>
          </form>
        `;
      } else if (activeTab === "order") {
        tabBody = `
          ${buyerPrompt}
          <form id="crop-order-form" class="modal-form" data-crop-id="${escapeHtml(crop.id)}" novalidate>
            <div class="form-row-2">
              <div class="form-group">
                <label for="ord-qty">Order Quantity *</label>
                <input id="ord-qty" name="quantity" class="form-control" type="number" min="1" step="any" value="50" required />
              </div>
              <div class="form-group">
                <label for="ord-unit">Unit *</label>
                <select id="ord-unit" name="quantity_unit" class="form-control">
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label for="ord-delivery">Fulfillment Mode *</label>
              <select id="ord-delivery" name="delivery_mode" class="form-control">
                <option value="farm_pickup">Farm Pickup</option>
                <option value="direct_delivery">Direct Delivery</option>
              </select>
            </div>
            <div class="form-group">
              <label for="ord-address">Delivery / Pickup Notes</label>
              <input id="ord-address" name="delivery_address" class="form-control" type="text" placeholder="Optional address or pickup schedule" />
            </div>
            <div class="modal-notice" id="order-total-preview">
              Estimated Order Total: <strong>${formatINR(convertQuantity(50, "kg", crop.price_unit) * Number(crop.price_inr))}</strong>
            </div>
            <div id="crop-action-feedback"></div>
            <button type="submit" class="btn btn-primary" ${isBuyerSession ? "" : "disabled"}>Confirm Order</button>
          </form>
        `;
      }

      openModal({
        badge: crop.is_demo ? "Demonstration Listing" : "Live Farmer Listing",
        title: `${crop.crop_name} — ${formatCropPrice(crop.price_inr, crop.price_unit)}`,
        htmlContent: tabsHtml + tabBody
      });
    }

    const staticModalTemplates = {
      contact: () => ({
        badge: "Support Information",
        title: "Contact Farm to Fork",
        htmlContent: `
          <p>Have questions about the Farm to Fork direct farmer-to-buyer marketplace?</p>
          <div class="modal-detail-list">
            <div><span>General Inquiries</span><strong>hello@farmtofork.example</strong></div>
            <div><span>Farmer Onboarding</span><strong>farmers@farmtofork.example</strong></div>
            <div><span>Bulk &amp; Retail Buyers</span><strong>buyers@farmtofork.example</strong></div>
          </div>
        `
      }),
      help: () => ({
        badge: "Help Center",
        title: "Frequently Asked Questions",
        htmlContent: `
          <p>
            <strong>How does Farm to Fork reduce middlemen?</strong><br />
            Farmers list harvests directly so consumers, retailers, restaurants,
            supermarkets, and bulk buyers can discover crops and agree on prices
            without layered brokerage markups.
          </p>
          <p>
            <strong>How do I test crop listings, enquiries, negotiations, and orders?</strong><br />
            Register or log in as a Farmer or Buyer using the navigation buttons, or click any crop card in the Marketplace to send enquiries, negotiate prices in INR, and place orders.
          </p>
          <p>
            <strong>Are AI &amp; external weather/Firebase services active yet?</strong><br />
            No. Those integrations are planned for upcoming phases.
          </p>
        `
      }),
      privacy: () => ({
        badge: "Policy Preview",
        title: "Privacy Policy",
        htmlContent: `
          <p>Farm to Fork respects the privacy of farmers, consumers, and commercial buyers.</p>
          <div class="modal-notice">
            Current Phase 2 data is stored temporarily in Flask server memory only. Persistent database storage and authentication will be added in the next phase.
          </div>
        `
      }),
      terms: () => ({
        badge: "Policy Preview",
        title: "Terms of Use",
        htmlContent: `
          <p>Farm to Fork connects growers and buyers directly using Indian Rupees (INR) for transparent pricing.</p>
          <div class="modal-notice">
            Sample listings and prototype workflows are provided for marketplace testing during Phase 2 backend development.
          </div>
        `
      })
    };

    // Bind static trigger buttons
    document.querySelectorAll("[data-open-modal]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const type = trigger.dataset.openModal;
        const role = trigger.dataset.role || "farmer";

        if (type === "register") {
          openRegisterModal(role === "general" ? "farmer" : role);
          return;
        }
        if (type === "login") {
          openLoginOrWorkspaceModal();
          return;
        }
        const builder = staticModalTemplates[type];
        if (builder) {
          openModal(builder());
        }
      });
    });

    // Event delegation on #crop-grid for both static and dynamically rendered crop cards
    const cropGrid = document.getElementById("crop-grid");
    if (cropGrid) {
      cropGrid.addEventListener("click", (event) => {
        const btn = event.target.closest(".crop-detail-btn");
        if (!btn) return;
        const crop = findCropByTrigger(btn);
        if (crop) {
          openCropModal(crop, "details");
        }
      });
    }

    // Modal click delegation
    modalBody.addEventListener("click", async (event) => {
      const target = event.target;

      const roleSwitch = target.closest("[data-preview-role]");
      if (roleSwitch) {
        const nextRole = roleSwitch.dataset.previewRole;
        modalTitle.textContent = nextRole === "farmer" ? "Join as a Farmer" : "Join as a Buyer";
        modalBody.innerHTML = renderRegisterFormHtml(nextRole);
        return;
      }

      if (target.closest("[data-switch-to-login]")) {
        openLoginOrWorkspaceModal();
        return;
      }

      if (target.closest("[data-open-buyer-reg]")) {
        openRegisterModal("buyer");
        return;
      }

      const demoLoginBtn = target.closest("[data-demo-login]");
      if (demoLoginBtn) {
        const demoRole = demoLoginBtn.dataset.demoLogin;
        const demoPhone = demoRole === "farmer" ? "+91-9000000001" : "+91-9100000001";
        const demoPassword = demoRole === "farmer" ? "Farmer@123" : "Buyer@123";
        const feedbackEl = document.getElementById("login-feedback");
        try {
          const endpoint = demoRole === "farmer" ? "/api/farmers/login" : "/api/buyers/login";
          const data = await apiRequest(endpoint, {
            method: "POST",
            body: { phone: demoPhone, password: demoPassword }
          });
          const profile = data.farmer || data.buyer;
          setSession(demoRole, profile);
          if (demoRole === "farmer") {
            openFarmerWorkspace(profile, "list", data.message);
          } else {
            openBuyerWorkspace(profile, "enquiries", data.message);
          }
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
        return;
      }

      const quickDemoBuyerBtn = target.closest("[data-quick-demo-buyer]");
      if (quickDemoBuyerBtn) {
        const cropId = quickDemoBuyerBtn.dataset.quickDemoBuyer;
        const tab = quickDemoBuyerBtn.dataset.cropTab || "enquiry";
        try {
          const data = await apiRequest("/api/buyers/login", {
            method: "POST",
            body: { phone: "+91-9100000001", password: "Buyer@123" }
          });
          setSession("buyer", data.buyer);
          const crop = activeCrops.find((c) => c.id === cropId);
          if (crop) openCropModal(crop, tab);
        } catch (err) {
          showFeedback(document.getElementById("crop-action-feedback"), "error", err.message);
        }
        return;
      }

      if (target.closest("[data-logout]")) {
        try {
          await apiRequest("/api/auth/logout", { method: "POST" });
        } catch (_err) {
          // Clear client session even if server unreachable
        }
        clearSession();
        openLoginOrWorkspaceModal();
        return;
      }

      const farmerTabBtn = target.closest("[data-farmer-tab]");
      if (farmerTabBtn) {
        const session = getSession();
        if (session && session.role === "farmer") {
          openFarmerWorkspace(session.profile, farmerTabBtn.dataset.farmerTab);
        }
        return;
      }

      const buyerTabBtn = target.closest("[data-buyer-tab]");
      if (buyerTabBtn) {
        const session = getSession();
        if (session && session.role === "buyer") {
          openBuyerWorkspace(session.profile, buyerTabBtn.dataset.buyerTab);
        }
        return;
      }

      const cropTabBtn = target.closest("[data-crop-modal-id]");
      if (cropTabBtn) {
        const crop = activeCrops.find((c) => c.id === cropTabBtn.dataset.cropModalId);
        if (crop) {
          openCropModal(crop, cropTabBtn.dataset.cropTab);
        }
        return;
      }

      const delCropBtn = target.closest("[data-farmer-delete-crop]");
      if (delCropBtn) {
        const session = getSession();
        try {
          const res = await apiRequest(`/api/crops/${encodeURIComponent(delCropBtn.dataset.farmerDeleteCrop)}`, {
            method: "DELETE"
          });
          await loadCropsFromBackend();
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "crops", res.message);
          }
        } catch (err) {
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "crops", err.message);
          }
        }
        return;
      }

      const markEnqBtn = target.closest("[data-mark-enquiry]");
      if (markEnqBtn) {
        const session = getSession();
        try {
          const res = await apiRequest(
            `/api/enquiries/${encodeURIComponent(markEnqBtn.dataset.markEnquiry)}/status`,
            { method: "PATCH", body: { status: markEnqBtn.dataset.status } }
          );
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "enquiries", res.message);
          }
        } catch (err) {
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "enquiries", err.message);
          }
        }
        return;
      }

      const counterBtn = target.closest("[data-counter-submit]");
      if (counterBtn) {
        const negId = counterBtn.dataset.counterSubmit;
        const actorRole = counterBtn.dataset.actor;
        const inputEl = modalBody.querySelector(`[data-counter-input="${negId}"]`);
        const priceVal = Number(inputEl ? inputEl.value : 0);
        const session = getSession();
        if (!Number.isFinite(priceVal) || priceVal <= 0) {
          if (inputEl) inputEl.focus();
          return;
        }
        try {
          const res = await apiRequest(`/api/negotiations/${encodeURIComponent(negId)}/counter`, {
            method: "POST",
            body: { actor_role: actorRole, counter_price_inr: priceVal }
          });
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "negotiations", res.message);
          } else if (session && session.role === "buyer") {
            openBuyerWorkspace(session.profile, "negotiations", res.message);
          }
        } catch (err) {
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "negotiations", err.message);
          }
        }
        return;
      }

      const negRespondBtn = target.closest("[data-neg-respond]");
      if (negRespondBtn) {
        const negId = negRespondBtn.dataset.negRespond;
        const decision = negRespondBtn.dataset.decision;
        const actorRole = negRespondBtn.dataset.actor;
        const session = getSession();
        try {
          const res = await apiRequest(`/api/negotiations/${encodeURIComponent(negId)}/respond`, {
            method: "POST",
            body: { actor_role: actorRole, decision }
          });
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "negotiations", res.message);
          } else if (session && session.role === "buyer") {
            openBuyerWorkspace(session.profile, "negotiations", res.message);
          }
        } catch (_err) {
          // Handled cleanly on re-render
        }
        return;
      }

      const placeNegOrderBtn = target.closest("[data-place-neg-order]");
      if (placeNegOrderBtn) {
        const negId = placeNegOrderBtn.dataset.placeNegOrder;
        const session = getSession();
        if (!session || session.role !== "buyer") return;
        try {
          const negData = await apiRequest(`/api/negotiations/${encodeURIComponent(negId)}`);
          const neg = negData.negotiation;
          const orderRes = await apiRequest("/api/orders", {
            method: "POST",
            body: {
              crop_id: neg.crop_id,
              buyer_id: session.profile.id,
              negotiation_id: neg.id,
              quantity: neg.quantity,
              quantity_unit: neg.quantity_unit,
              delivery_mode: "farm_pickup"
            }
          });
          await loadCropsFromBackend();
          openBuyerWorkspace(
            session.profile,
            "orders",
            `${orderRes.message} Total: ${orderRes.order.total_amount_display}`
          );
        } catch (err) {
          openBuyerWorkspace(session.profile, "negotiations", err.message);
        }
        return;
      }

      const orderStatusBtn = target.closest("[data-order-status]");
      if (orderStatusBtn) {
        const session = getSession();
        try {
          const res = await apiRequest(
            `/api/orders/${encodeURIComponent(orderStatusBtn.dataset.orderStatus)}/status`,
            { method: "PATCH", body: { status: orderStatusBtn.dataset.nextStatus } }
          );
          if (session && session.role === "farmer") {
            openFarmerWorkspace(session.profile, "orders", res.message);
          }
        } catch (_err) {
          // Ignore transient error
        }
      }
    });

    // Live order total calculation in Place Order tab
    modalBody.addEventListener("input", (event) => {
      const form = document.getElementById("crop-order-form");
      if (!form || !form.contains(event.target)) return;
      const crop = activeCrops.find((c) => c.id === form.dataset.cropId);
      const previewEl = document.getElementById("order-total-preview");
      if (!crop || !previewEl) return;

      const qty = Number(form.quantity.value);
      const unit = form.quantity_unit.value;
      if (!Number.isFinite(qty) || qty <= 0) {
        previewEl.innerHTML = "Estimated Order Total: <strong>Enter a valid quantity</strong>";
        return;
      }
      const total = convertQuantity(qty, unit, crop.price_unit) * Number(crop.price_inr);
      previewEl.innerHTML = `Estimated Order Total: <strong>${formatINR(total)}</strong>`;
    });

    modalBody.addEventListener("reset", (event) => {
      if (event.target.id !== "profit-calculator-form") return;
      const results = document.getElementById("profit-calculator-results");
      const feedback = document.getElementById("profit-calculator-feedback");
      if (results) results.hidden = true;
      if (feedback) feedback.textContent = "";
    });

    // Form submit delegation inside modal
    modalBody.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.target;

      if (form.id === "profit-calculator-form") {
        const feedbackEl = document.getElementById("profit-calculator-feedback");
        const cropName = form.elements.namedItem("crop_name").value.trim();
        if (!form.reportValidity()) return;
        if (!cropName) {
          showFeedback(feedbackEl, "error", "Please enter a crop name.");
          form.elements.namedItem("crop_name").focus();
          return;
        }

        const readAmount = (name, optional = false) => {
          const value = form.elements.namedItem(name).value.trim();
          return value === "" && optional ? 0 : Number(value);
        };
        const quantity = readAmount("quantity");
        const sellingPrice = readAmount("selling_price");
        const expenses = [
          readAmount("seed_cost", true),
          readAmount("fertilizer_cost", true),
          readAmount("labour_cost", true),
          readAmount("irrigation_cost", true),
          readAmount("transport_cost", true),
          readAmount("other_cost", true)
        ];

        if (
          !Number.isFinite(quantity) ||
          quantity <= 0 ||
          !Number.isFinite(sellingPrice) ||
          sellingPrice < 0 ||
          expenses.some((amount) => !Number.isFinite(amount) || amount < 0)
        ) {
          showFeedback(feedbackEl, "error", "Enter a quantity greater than zero and valid, non-negative prices and expenses.");
          return;
        }

        const totalCost = expenses.reduce((sum, amount) => sum + amount, 0);
        const revenue = quantity * sellingPrice;
        const netProfit = revenue - totalCost;
        const costPerKg = totalCost / quantity;
        if (![totalCost, revenue, netProfit, costPerKg].every(Number.isFinite)) {
          showFeedback(feedbackEl, "error", "These values are too large to calculate safely. Please enter smaller amounts.");
          return;
        }

        document.getElementById("profit-result-crop").textContent = cropName;
        document.getElementById("profit-result-cost").textContent = formatPreciseINR(totalCost);
        document.getElementById("profit-result-revenue").textContent = formatPreciseINR(revenue);
        document.getElementById("profit-result-net").textContent = formatPreciseINR(netProfit);
        const margin = revenue > 0 ? (netProfit / revenue) * 100 : null;
        document.getElementById("profit-result-margin").textContent = margin === null
          ? "Not available (revenue is zero)"
          : Number.isFinite(margin)
            ? `${margin.toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`
            : "Not available (outside numeric range)";
        document.getElementById("profit-result-cost-per-kg").textContent = formatPreciseINR(costPerKg);
        document.getElementById("profit-result-break-even").textContent = formatPreciseINR(costPerKg);

        const netCard = document.getElementById("profit-result-net-card");
        netCard.classList.remove("profit-result--positive", "profit-result--negative", "profit-result--neutral");
        netCard.classList.add(netProfit > 0
          ? "profit-result--positive"
          : netProfit < 0
            ? "profit-result--negative"
            : "profit-result--neutral");
        document.getElementById("profit-calculator-results").hidden = false;
        if (feedbackEl) feedbackEl.textContent = "";
        return;
      }

      if (form.id === "register-form") {
        const role = form.dataset.regRole || "farmer";
        const feedbackEl = document.getElementById("register-feedback");
        const fullName = form.full_name.value.trim();
        const phone = form.phone.value.trim();
        const location = form.location.value.trim();
        const email = form.email.value.trim();
        const password = form.password.value;
        const confirmPassword = form.confirm_password.value;

        if (!fullName || !phone || !location || !password) {
          showFeedback(feedbackEl, "error", "Please fill in all required fields including password.");
          return;
        }
        if (!validatePhoneClient(phone)) {
          showFeedback(feedbackEl, "error", "Please enter a valid 10 to 15 digit phone number.");
          return;
        }
        if (password.length < 6) {
          showFeedback(feedbackEl, "error", "Password must be at least 6 characters long.");
          return;
        }
        if (password !== confirmPassword) {
          showFeedback(feedbackEl, "error", "Passwords do not match.");
          return;
        }

        try {
          if (role === "farmer") {
            const farmName = form.farm_name.value.trim();
            if (!farmName) {
              showFeedback(feedbackEl, "error", "Farm Name is required for farmers.");
              return;
            }
            const res = await apiRequest("/api/farmers/register", {
              method: "POST",
              body: {
                full_name: fullName,
                phone,
                location,
                email: email || undefined,
                farm_name: farmName,
                primary_crops: form.primary_crops.value.trim(),
                password
              }
            });
            setSession("farmer", res.farmer);
            openFarmerWorkspace(res.farmer, "list", `${res.message} Welcome, ${res.farmer.full_name}!`);
          } else {
            const res = await apiRequest("/api/buyers/register", {
              method: "POST",
              body: {
                full_name: fullName,
                phone,
                location,
                email: email || undefined,
                buyer_type: form.buyer_type.value,
                organization_name: form.organization_name.value.trim() || undefined,
                password
              }
            });
            setSession("buyer", res.buyer);
            openBuyerWorkspace(res.buyer, "enquiries", `${res.message} Welcome, ${res.buyer.full_name}!`);
          }
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
        return;
      }

      if (form.id === "login-form") {
        const feedbackEl = document.getElementById("login-feedback");
        const role = form.role.value;
        const phone = form.phone.value.trim();
        const password = form.password.value;
        if (!validatePhoneClient(phone)) {
          showFeedback(feedbackEl, "error", "Please enter a valid 10 to 15 digit registered phone number.");
          return;
        }
        if (!password) {
          showFeedback(feedbackEl, "error", "Please enter your password.");
          return;
        }
        try {
          const endpoint = role === "farmer" ? "/api/farmers/login" : "/api/buyers/login";
          const res = await apiRequest(endpoint, { method: "POST", body: { phone, password } });
          const profile = res.farmer || res.buyer;
          setSession(role, profile);
          showFeedback(feedbackEl, "success", res.message);
          if (role === "farmer") {
            openFarmerWorkspace(profile, "list", res.message);
          } else {
            openBuyerWorkspace(profile, "enquiries", res.message);
          }
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
        return;
      }

      if (form.id === "create-crop-form") {
        const session = getSession();
        const feedbackEl = document.getElementById("crop-form-feedback");
        if (!session || session.role !== "farmer") return;

        const cropName = form.crop_name.value.trim();
        const quantity = Number(form.quantity.value);
        const priceInr = Number(form.price_inr.value);
        const location = form.location.value.trim();

        if (!cropName || !location || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(priceInr) || priceInr <= 0) {
          showFeedback(feedbackEl, "error", "Please enter a crop name, location, positive quantity, and positive INR price.");
          return;
        }

        try {
          const res = await apiRequest("/api/crops", {
            method: "POST",
            body: {
              farmer_id: session.profile.id,
              crop_name: cropName,
              category: form.category.value,
              quantity,
              quantity_unit: form.quantity_unit.value,
              price_inr: priceInr,
              price_unit: form.price_unit.value,
              location,
              description: form.description.value.trim() || undefined
            }
          });
          await loadCropsFromBackend();
          openFarmerWorkspace(
            session.profile,
            "crops",
            `${res.message} Listed at ${res.crop.price_display}.`
          );
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
        return;
      }

      if (form.id === "crop-enquiry-form") {
        const session = getSession();
        const feedbackEl = document.getElementById("crop-action-feedback");
        if (!session || session.role !== "buyer") {
          showFeedback(feedbackEl, "error", "Please sign in or register as a Buyer first.");
          return;
        }
        const qty = Number(form.requested_quantity.value);
        const proposedPrice = form.proposed_price_inr.value ? Number(form.proposed_price_inr.value) : undefined;
        if (!Number.isFinite(qty) || qty <= 0) {
          showFeedback(feedbackEl, "error", "Please enter a valid positive quantity.");
          return;
        }
        try {
          const res = await apiRequest("/api/enquiries", {
            method: "POST",
            body: {
              crop_id: form.dataset.cropId,
              buyer_id: session.profile.id,
              requested_quantity: qty,
              quantity_unit: form.quantity_unit.value,
              proposed_price_inr: proposedPrice,
              message: form.message.value.trim() || undefined
            }
          });
          showFeedback(feedbackEl, "success", `${res.message} Reference ID: ${res.enquiry.id}`);
          form.reset();
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
        return;
      }

      if (form.id === "crop-negotiate-form") {
        const session = getSession();
        const feedbackEl = document.getElementById("crop-action-feedback");
        if (!session || session.role !== "buyer") {
          showFeedback(feedbackEl, "error", "Please sign in or register as a Buyer first.");
          return;
        }
        const qty = Number(form.quantity.value);
        const offeredPrice = Number(form.offered_price_inr.value);
        if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(offeredPrice) || offeredPrice <= 0) {
          showFeedback(feedbackEl, "error", "Please enter valid positive values for quantity and INR offer price.");
          return;
        }
        try {
          const res = await apiRequest("/api/negotiations", {
            method: "POST",
            body: {
              crop_id: form.dataset.cropId,
              buyer_id: session.profile.id,
              quantity: qty,
              quantity_unit: form.quantity_unit.value,
              offered_price_inr: offeredPrice,
              note: form.note.value.trim() || undefined
            }
          });
          showFeedback(
            feedbackEl,
            "success",
            `${res.message} Offer: ${res.negotiation.current_price_display} (${res.negotiation.id}).`
          );
          form.reset();
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
        return;
      }

      if (form.id === "crop-order-form") {
        const session = getSession();
        const feedbackEl = document.getElementById("crop-action-feedback");
        if (!session || session.role !== "buyer") {
          showFeedback(feedbackEl, "error", "Please sign in or register as a Buyer first.");
          return;
        }
        const qty = Number(form.quantity.value);
        if (!Number.isFinite(qty) || qty <= 0) {
          showFeedback(feedbackEl, "error", "Please enter a valid positive order quantity.");
          return;
        }
        try {
          const res = await apiRequest("/api/orders", {
            method: "POST",
            body: {
              crop_id: form.dataset.cropId,
              buyer_id: session.profile.id,
              quantity: qty,
              quantity_unit: form.quantity_unit.value,
              delivery_mode: form.delivery_mode.value,
              delivery_address: form.delivery_address.value.trim() || undefined
            }
          });
          await loadCropsFromBackend();
          showFeedback(
            feedbackEl,
            "success",
            `${res.message} Order ${res.order.id} — Total: ${res.order.total_amount_display}`
          );
        } catch (err) {
          showFeedback(feedbackEl, "error", err.message);
        }
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", closeModal);
    }

    if (confirmCloseBtn) {
      confirmCloseBtn.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });
  }
})();
