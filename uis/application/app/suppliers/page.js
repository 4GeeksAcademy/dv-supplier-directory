const COUNTRY_CURRENCY = {
  Colombia: "COP",
  USA: "USD",
};

const CATEGORY_LABELS = {
  carne: "Carne",
  verduras_y_hortalizas: "Verduras y hortalizas",
  salsas_y_condimentos: "Salsas y condimentos",
  bebidas: "Bebidas",
  packaging: "Packaging",
  productos_limpieza: "Productos de limpieza",
  lacteos: "Lacteos",
  carbon_y_combustible: "Carbon y combustible",
};

const STATUS_LABELS = {
  active: "Activo",
  suspended: "Suspendido",
};

const state = {
  suppliers: [],
  countryFilter: "",
  categoryFilter: "",
};

const elements = {
  homeLink: document.querySelector('[data-route="home"]'),
  suppliersLink: document.querySelector('[data-route="suppliers"]'),
  panels: Array.from(document.querySelectorAll(".route-panel")),
  tableBody: document.getElementById("suppliersTableBody"),
  countryFilter: document.getElementById("countryFilter"),
  categoryFilter: document.getElementById("categoryFilter"),
  feedback: document.getElementById("feedback"),
  form: document.getElementById("supplierForm"),
  formError: document.getElementById("formError"),
  countryInput: document.getElementById("country"),
  currencyInput: document.getElementById("currency"),
  statusInput: document.getElementById("status"),
  categoriesField: document.getElementById("categoriesField"),
  refreshButton: document.getElementById("refreshButton"),
  apiBaseUrl: document.getElementById("apiBaseUrl"),
  saveApiUrlButton: document.getElementById("saveApiUrlButton"),
};

init();

function init() {
  setupMenuRouting();
  setupFormOptions();
  setupFilters();
  setupApiBaseUrl();
  setupActions();
  loadSuppliers();
}

function setupMenuRouting() {
  const applyRoute = () => {
    const route = window.location.hash === "#suppliers" ? "suppliers" : "home";
    for (const panel of elements.panels) {
      panel.classList.remove("route-panel-active");
    }
    document.getElementById(route).classList.add("route-panel-active");

    for (const link of [elements.homeLink, elements.suppliersLink]) {
      link.classList.toggle("nav-link-active", link.dataset.route === route);
    }
  };

  window.addEventListener("hashchange", applyRoute);
  applyRoute();
}

function setupFormOptions() {
  const countries = Object.keys(COUNTRY_CURRENCY);
  for (const country of countries) {
    const optionForm = new Option(country, country);
    const optionFilter = new Option(country, country);
    elements.countryInput.add(optionForm);
    elements.countryFilter.add(optionFilter);
  }

  for (const [value, label] of Object.entries(CATEGORY_LABELS)) {
    const option = new Option(label, value);
    elements.categoryFilter.add(option);

    const checkboxLabel = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "categories";
    checkbox.value = value;
    checkboxLabel.append(checkbox, document.createTextNode(label));
    elements.categoriesField.appendChild(checkboxLabel);
  }

  for (const [value, label] of Object.entries(STATUS_LABELS)) {
    const option = new Option(label, value);
    elements.statusInput.add(option);
  }

  elements.countryInput.value = countries[0];
  syncCurrencyByCountry();
}

function setupFilters() {
  elements.countryFilter.addEventListener("change", () => {
    state.countryFilter = elements.countryFilter.value;
    renderTable();
  });

  elements.categoryFilter.addEventListener("change", () => {
    state.categoryFilter = elements.categoryFilter.value;
    renderTable();
  });

  elements.countryInput.addEventListener("change", syncCurrencyByCountry);
}

function setupApiBaseUrl() {
  const saved = localStorage.getItem("supplierApiBaseUrl");
  const resolved = saved || resolveApiBaseUrl();
  elements.apiBaseUrl.value = resolved;
}

function setupActions() {
  elements.form.addEventListener("submit", onCreateSupplier);
  elements.refreshButton.addEventListener("click", loadSuppliers);
  elements.saveApiUrlButton.addEventListener("click", () => {
    const cleanValue = elements.apiBaseUrl.value.trim().replace(/\/$/, "");
    if (!cleanValue) {
      showFeedback("error", "Debes indicar una URL base valida.");
      return;
    }

    localStorage.setItem("supplierApiBaseUrl", cleanValue);
    showFeedback("success", "URL guardada. Recargando proveedores...");
    loadSuppliers();
  });
}

function getApiBaseUrl() {
  return (elements.apiBaseUrl.value.trim() || "http://localhost:8000").replace(/\/$/, "");
}

function resolveApiBaseUrl() {
  const fromQuery = new URLSearchParams(window.location.search).get("apiBaseUrl");
  if (fromQuery && fromQuery.trim()) {
    return fromQuery.trim().replace(/\/$/, "");
  }

  const fromEnv =
    typeof window.SUPPLIER_API_BASE_URL === "string"
      ? window.SUPPLIER_API_BASE_URL.trim()
      : "";
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }

  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return "http://localhost:8000";
  }

  if (host.endsWith(".app.github.dev")) {
    const apiHost = host.replace(/-\d+\.app\.github\.dev$/, "-8000.app.github.dev");
    return `${window.location.protocol}//${apiHost}`;
  }

  return "http://localhost:8000";
}

function syncCurrencyByCountry() {
  const country = elements.countryInput.value;
  elements.currencyInput.value = COUNTRY_CURRENCY[country] || "";
}

async function loadSuppliers() {
  showFeedback("", "Cargando proveedores...");
  try {
    const response = await fetch(`${getApiBaseUrl()}/suppliers`);
    if (!response.ok) {
      throw new Error(`Error al cargar proveedores: ${response.status}`);
    }

    const data = await response.json();
    state.suppliers = data;
    renderTable();
    showFeedback("success", `Se cargaron ${data.length} proveedores.`);
  } catch (error) {
    showFeedback("error", `No se pudo cargar el listado. ${error.message}`);
  }
}

function getFilteredSuppliers() {
  return state.suppliers.filter((supplier) => {
    const countryMatch = !state.countryFilter || supplier.country === state.countryFilter;
    const categoryMatch =
      !state.categoryFilter || (supplier.categories || []).includes(state.categoryFilter);

    return countryMatch && categoryMatch;
  });
}

function renderTable() {
  const suppliers = getFilteredSuppliers();
  elements.tableBody.innerHTML = "";

  if (!suppliers.length) {
    const row = document.createElement("tr");
    row.innerHTML =
      '<td colspan="7">No hay proveedores que coincidan con los filtros seleccionados.</td>';
    elements.tableBody.appendChild(row);
    return;
  }

  for (const supplier of suppliers) {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${escapeHtml(supplier.name)}</td>
      <td>${escapeHtml(supplier.country)}</td>
      <td>${supplier.categories.map((category) => escapeHtml(CATEGORY_LABELS[category] || category)).join(", ")}</td>
      <td>${formatRate(supplier.rate_per_unit, supplier.currency)}</td>
      <td>
        <span class="status-badge ${supplier.status}">${escapeHtml(STATUS_LABELS[supplier.status] || supplier.status)}</span>
      </td>
      <td>
        <div class="rate-actions">
          <input type="number" min="0.01" step="0.01" aria-label="Nueva tarifa de ${escapeHtml(supplier.name)}" value="${Number(supplier.rate_per_unit)}" />
          <button class="ghost-button" type="button">Guardar</button>
        </div>
      </td>
      <td>
        <div class="status-actions">
          <button class="ghost-button" type="button">${supplier.status === "active" ? "Suspender" : "Activar"}</button>
        </div>
      </td>
    `;

    const rateInput = row.querySelector(".rate-actions input");
    const rateButton = row.querySelector(".rate-actions button");
    rateButton.addEventListener("click", () => {
      const nextRate = Number.parseFloat(rateInput.value);
      updateSupplierRate(supplier.id, nextRate);
    });

    const statusButton = row.querySelector(".status-actions button");
    statusButton.addEventListener("click", () => {
      const nextStatus = supplier.status === "active" ? "suspended" : "active";
      updateSupplierStatus(supplier.id, nextStatus);
    });

    elements.tableBody.appendChild(row);
  }
}

function formatRate(rate, currency) {
  try {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(rate);
  } catch {
    return `${rate} ${currency}`;
  }
}

async function onCreateSupplier(event) {
  event.preventDefault();
  elements.formError.textContent = "";

  const formData = new FormData(elements.form);
  const categories = formData.getAll("categories");

  if (!categories.length) {
    elements.formError.textContent = "Selecciona al menos una categoria.";
    return;
  }

  const payload = {
    name: String(formData.get("name") || "").trim(),
    country: String(formData.get("country") || ""),
    categories,
    rate_per_unit: Number.parseFloat(String(formData.get("rate_per_unit") || "0")),
    currency: String(formData.get("currency") || ""),
    status: String(formData.get("status") || "active"),
    contact_email: normalizeOptionalField(formData.get("contact_email")),
    notes: normalizeOptionalField(formData.get("notes")),
  };

  try {
    const response = await fetch(`${getApiBaseUrl()}/suppliers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const message = await parseApiError(response);
      throw new Error(message);
    }

    const created = await response.json();
    state.suppliers = [created, ...state.suppliers];
    renderTable();
    elements.form.reset();
    elements.countryInput.value = Object.keys(COUNTRY_CURRENCY)[0];
    syncCurrencyByCountry();
    showFeedback("success", "Proveedor creado correctamente.");
  } catch (error) {
    elements.formError.textContent = error.message;
  }
}

async function updateSupplierRate(supplierId, nextRate) {
  if (!Number.isFinite(nextRate) || nextRate <= 0) {
    showFeedback("error", "La tarifa debe ser mayor que 0.");
    return;
  }

  try {
    const response = await fetch(`${getApiBaseUrl()}/suppliers/${supplierId}/rate`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rate_per_unit: nextRate }),
    });

    if (!response.ok) {
      const message = await parseApiError(response);
      throw new Error(message);
    }

    const updated = await response.json();
    updateSupplierInState(updated);
    showFeedback("success", `Tarifa actualizada para ${updated.name}.`);
  } catch (error) {
    showFeedback("error", `No se pudo actualizar la tarifa. ${error.message}`);
  }
}

async function updateSupplierStatus(supplierId, nextStatus) {
  try {
    const response = await fetch(`${getApiBaseUrl()}/suppliers/${supplierId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });

    if (!response.ok) {
      const message = await parseApiError(response);
      throw new Error(message);
    }

    const updated = await response.json();
    updateSupplierInState(updated);
    showFeedback(
      "success",
      `Estado actualizado: ${updated.name} ahora esta ${STATUS_LABELS[updated.status]}.`
    );
  } catch (error) {
    showFeedback("error", `No se pudo cambiar el estado. ${error.message}`);
  }
}

function updateSupplierInState(updatedSupplier) {
  state.suppliers = state.suppliers.map((supplier) =>
    supplier.id === updatedSupplier.id ? updatedSupplier : supplier
  );
  renderTable();
}

function showFeedback(type, message) {
  elements.feedback.className = `feedback ${type}`.trim();
  elements.feedback.textContent = message;
}

async function parseApiError(response) {
  try {
    const payload = await response.json();
    if (typeof payload?.detail === "string") {
      return payload.detail;
    }

    if (Array.isArray(payload?.detail)) {
      return payload.detail.map((item) => item?.msg || JSON.stringify(item)).join(" | ");
    }

    return `Error ${response.status}`;
  } catch {
    return `Error ${response.status}`;
  }
}

function normalizeOptionalField(rawValue) {
  const value = String(rawValue || "").trim();
  return value ? value : null;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
