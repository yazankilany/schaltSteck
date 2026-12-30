
"use strict";

// ==========================================
// SCHALTSTECK - MATERIAL COUNTING APP
// ==========================================

const STORAGE_KEY = "schaltsteck_data_v2";

// 17 standard materials
const DEFAULT_MATERIALS = [
  "Wechselschalter",
  "Ausschalter",
  "Schalter mit Kontrollleuchte",
  "Serienschalter",
  "Kreuzschalter",
  "Taster",
  "Taster mit Kontrollleuchte",
  "Dimmer",
  "Steckdose",
  "1-fach Rahmen",
  "2-fach Rahmen",
  "3-fach Rahmen",
  "Geräteanschlussdose",
  "TAE UP",
  "TAE AP",
  "TV UP",
  "TV AP"
];

// ==========================================
// APP STATE
// ==========================================

let state = {
  address: "",
  person: "",
  comment: "",
  standard: DEFAULT_MATERIALS.map(name => ({
    name,
    quantity: 0
  })),
  special: []
};

// ==========================================
// HTML ELEMENTS
// ==========================================

const addressInput = document.getElementById("address");
const personInput = document.getElementById("person");
const commentInput = document.getElementById("apartmentComment");

const standardContainer =
  document.getElementById("standardMaterials");

const specialContainer =
  document.getElementById("specialMaterials");

const addSpecialBtn =
  document.getElementById("addSpecialBtn");

const newApartmentBtn =
  document.getElementById("newApartmentBtn");

const resetDialog =
  document.getElementById("resetDialog");

const totalCount =
  document.getElementById("totalCount");

const standardTotal =
  document.getElementById("standardTotal");

const specialTotal =
  document.getElementById("specialTotal");

const pdfBtn =
  document.getElementById("pdfBtn");

const toast =
  document.getElementById("toast");

// ==========================================
// HELPERS
// ==========================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

let toastTimer;

function showToast(message) {
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// ==========================================
// SAVE AND LOAD
// ==========================================

function saveData() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );
  } catch (error) {
    console.error("Speichern fehlgeschlagen:", error);
    showToast("Speichern fehlgeschlagen!");
  }
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) return;

    const data = JSON.parse(saved);

    state.address =
      typeof data.address === "string" ? data.address : "";

    state.person =
      typeof data.person === "string" ? data.person : "";

    state.comment =
      typeof data.comment === "string" ? data.comment : "";

    // Always use the current standard material list.
    state.standard = DEFAULT_MATERIALS.map(name => {
      const old = Array.isArray(data.standard)
        ? data.standard.find(item => item.name === name)
        : null;

      return {
        name,
        quantity: Math.max(
          0,
          Math.floor(Number(old?.quantity) || 0)
        )
      };
    });

    // Restore custom materials.
    state.special = Array.isArray(data.special)
      ? data.special.map(item => ({
          id: item.id || createId(),
          name: String(item.name || ""),
          model: String(item.model || ""),
          quantity: Math.max(
            0,
            Math.floor(Number(item.quantity) || 0)
          )
        }))
      : [];

  } catch (error) {
    console.error("Laden fehlgeschlagen:", error);
  }
}

// ==========================================
// RENDER STANDARD MATERIALS
// ==========================================

function renderStandardMaterials() {
  standardContainer.innerHTML = state.standard.map(
    (item, index) => `
      <div class="material-row">
        <div class="material-name">
          ${escapeHTML(item.name)}
        </div>

        <div class="quantity-controls">
          <button
            type="button"
            class="quantity-btn"
            data-type="standard"
            data-index="${index}"
            data-action="minus"
            aria-label="${escapeHTML(item.name)} verringern"
          >−</button>

          <span class="quantity-value">
            ${item.quantity}
          </span>

          <button
            type="button"
            class="quantity-btn"
            data-type="standard"
            data-index="${index}"
            data-action="plus"
            aria-label="${escapeHTML(item.name)} erhöhen"
          >+</button>
        </div>
      </div>
    `
  ).join("");
}

// ==========================================
// RENDER SPECIAL MATERIALS
// ==========================================

function renderSpecialMaterials() {
  if (state.special.length === 0) {
    specialContainer.innerHTML = `
      <p class="empty-special">
        Noch kein Sondermaterial vorhanden.
      </p>
    `;
    return;
  }

  specialContainer.innerHTML = state.special.map(
    item => `
      <div class="special-material-row"
           data-id="${escapeHTML(item.id)}">

        <div class="special-inputs">

          <input
            type="text"
            class="special-name"
            data-field="name"
            data-id="${escapeHTML(item.id)}"
            value="${escapeHTML(item.name)}"
            placeholder="Materialname"
            aria-label="Sondermaterial Name"
          >

          <input
            type="text"
            class="special-model"
            data-field="model"
            data-id="${escapeHTML(item.id)}"
            value="${escapeHTML(item.model)}"
            placeholder="Modell / Programm (optional)"
            aria-label="Modell oder Programm"
          >

        </div>

        <div class="special-actions">

          <div class="quantity-controls">

            <button
              type="button"
              class="quantity-btn"
              data-type="special"
              data-id="${escapeHTML(item.id)}"
              data-action="minus"
              aria-label="Menge verringern"
            >−</button>

            <span class="quantity-value">
              ${item.quantity}
            </span>

            <button
              type="button"
              class="quantity-btn"
              data-type="special"
              data-id="${escapeHTML(item.id)}"
              data-action="plus"
              aria-label="Menge erhöhen"
            >+</button>

          </div>

          <button
            type="button"
            class="delete-special"
            data-action="delete"
            data-id="${escapeHTML(item.id)}"
            aria-label="Sondermaterial löschen"
            title="Material löschen"
          >🗑</button>

        </div>
      </div>
    `
  ).join("");
}

// ==========================================
// UPDATE SUMMARY
// ==========================================

function updateSummary() {
  const standardSum = state.standard.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const specialSum = state.special.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  totalCount.textContent = standardSum + specialSum;
  standardTotal.textContent = standardSum;
  specialTotal.textContent = specialSum;
}

// ==========================================
// RENDER EVERYTHING
// ==========================================

function renderApp() {
  renderStandardMaterials();
  renderSpecialMaterials();
  updateSummary();
}

// ==========================================
// QUANTITY BUTTONS
// ==========================================

document.addEventListener("click", event => {
  const button = event.target.closest("button");

  if (!button) return;

  const action = button.dataset.action;

  if (action === "plus" || action === "minus") {
    const amount = action === "plus" ? 1 : -1;

    if (button.dataset.type === "standard") {
      const index = Number(button.dataset.index);
      const item = state.standard[index];

      if (item) {
        item.quantity = Math.max(
          0,
          item.quantity + amount
        );
      }
    }

    if (button.dataset.type === "special") {
      const item = state.special.find(
        entry => entry.id === button.dataset.id
      );

      if (item) {
        item.quantity = Math.max(
          0,
          item.quantity + amount
        );
      }
    }

    renderApp();
    saveData();
  }

  if (action === "delete") {
    const id = button.dataset.id;

    state.special = state.special.filter(
      item => item.id !== id
    );

    renderApp();
    saveData();

    showToast("Sondermaterial gelöscht.");
  }
});

// ==========================================
// ADD SPECIAL MATERIAL
// ==========================================

addSpecialBtn.addEventListener("click", () => {
  state.special.push({
    id: createId(),
    name: "",
    model: "",
    quantity: 0
  });

  renderSpecialMaterials();
  saveData();

  const inputs = specialContainer.querySelectorAll(
    ".special-name"
  );

  inputs[inputs.length - 1]?.focus();
});

// ==========================================
// SPECIAL MATERIAL INPUTS
// ==========================================

specialContainer.addEventListener("input", event => {
  const input = event.target.closest(
    "input[data-field]"
  );

  if (!input) return;

  const item = state.special.find(
    entry => entry.id === input.dataset.id
  );

  if (!item) return;

  item[input.dataset.field] = input.value;

  saveData();
});

// ==========================================
// APARTMENT INFORMATION
// ==========================================

addressInput.addEventListener("input", () => {
  state.address = addressInput.value;
  saveData();
});

personInput.addEventListener("input", () => {
  state.person = personInput.value;
  saveData();
});

if (commentInput) {
  commentInput.addEventListener("input", () => {
    state.comment = commentInput.value;
    saveData();
  });
}

// ==========================================
// NEW APARTMENT
// ==========================================

newApartmentBtn.addEventListener("click", () => {
  resetDialog.showModal();
});

resetDialog.addEventListener("close", () => {
  if (resetDialog.returnValue !== "confirm") return;

  // Clear apartment details.
  state.address = "";
  state.person = "";
  state.comment = "";

  // Reset standard quantities.
  state.standard.forEach(item => {
    item.quantity = 0;
  });

  // Keep custom material names and models,
  // but reset their quantities.
  state.special.forEach(item => {
    item.quantity = 0;
  });

  addressInput.value = "";
  personInput.value = "";

  if (commentInput) {
    commentInput.value = "";
  }

  renderApp();
  saveData();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

  showToast("Neue Wohnung wurde vorbereitet.");
});

// ==========================================
// PDF EXPORT
// ==========================================

function createPDF() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast("PDF-Bibliothek konnte nicht geladen werden.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const margin = 15;
  const lineHeight = 7;

  let y = 20;

  function checkPage(needed = 10) {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 20;
    }
  }

  function writeText(text, options = {}) {
    const fontSize = options.fontSize || 10;
    const maxWidth = pageWidth - margin * 2;

    doc.setFontSize(fontSize);

    const lines = doc.splitTextToSize(
      String(text),
      maxWidth
    );

    const height = lines.length * lineHeight;

    checkPage(height);

    doc.text(lines, margin, y);
    y += height;
  }

  function writeSection(title) {
    checkPage(18);

    y += 4;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text(title, margin, y);

    y += 8;

    doc.setDrawColor(190);
    doc.line(margin, y, pageWidth - margin, y);

    y += 7;

    doc.setFont("helvetica", "normal");
  }

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("SchaltSteck", margin, y);

  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Elektro - Materialzaehlung", margin, y);

  y += 12;

  // Apartment information
  writeSection("Wohnungsdaten");

  writeText("Adresse: " + (state.address || "-"));
  writeText("Mitarbeiter/in: " + (state.person || "-"));
  writeText(
    "Datum: " + new Date().toLocaleDateString("de-DE")
  );

  // Standard materials
  writeSection("Standardmaterial");

  doc.setFont("helvetica", "bold");
  doc.text("Material", margin, y);
  doc.text("Stueck", pageWidth - margin - 10, y, {
    align: "right"
  });

  y += 5;

  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");

  state.standard.forEach(item => {
    checkPage(9);

    doc.text(item.name, margin, y);

    doc.text(
      String(item.quantity),
      pageWidth - margin - 10,
      y,
      { align: "right" }
    );

    y += 7;
  });

  // Special materials
  writeSection("Sondermaterial");

  if (state.special.length === 0) {
    writeText("Kein Sondermaterial eingetragen.");
  } else {
    doc.setFont("helvetica", "bold");
    doc.text("Material / Modell", margin, y);
    doc.text("Stueck", pageWidth - margin - 10, y, {
      align: "right"
    });

    y += 5;
    doc.line(margin, y, pageWidth - margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");

    state.special.forEach(item => {
      const label = item.name || "Unbenanntes Material";
      const model = item.model
        ? " - " + item.model
        : "";

      const lines = doc.splitTextToSize(
        label + model,
        pageWidth - margin * 2 - 30
      );

      const height = Math.max(7, lines.length * 5);

      checkPage(height + 2);

      doc.text(lines, margin, y);

      doc.text(
        String(item.quantity),
        pageWidth - margin - 10,
        y,
        { align: "right" }
      );

      y += height;
    });
  }

  // Summary
  const standardSum = state.standard.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const specialSum = state.special.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  checkPage(25);

  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);

  doc.text(
    "Gesamtstueckzahl: " + (standardSum + specialSum),
    margin,
    y
  );

  y += 8;

  doc.setFontSize(10);

  doc.text(
    "Standard: " + standardSum +
    " | Sondermaterial: " + specialSum,
    margin,
    y
  );

  // Comments
  if (state.comment.trim()) {
    writeSection("Bemerkungen / Kommentar");
    writeText(state.comment);
  }

  // Footer on all pages
  const pageCount = doc.internal.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    doc.text(
      "SchaltSteck - Materialzaehlung",
      margin,
      pageHeight - 10
    );

    doc.text(
      "Seite " + page + " / " + pageCount,
      pageWidth - margin,
      pageHeight - 10,
      { align: "right" }
    );
  }

  // Safe filename
  const safeAddress = (state.address || "Wohnung")
    .replace(/[^\p{L}\p{N}-]+/gu, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);

  doc.save("SchaltSteck_" + safeAddress + ".pdf");

  showToast("PDF wurde erstellt.");
}

pdfBtn.addEventListener("click", createPDF);

// ==========================================
// INITIALIZE APP
// ==========================================

loadData();

addressInput.value = state.address;
personInput.value = state.person;

if (commentInput) {
  commentInput.value = state.comment;
}

renderApp();
