const STANDARD_MATERIALS = [
  "Wechselschalter", "Ausschalter", "Schalter mit Kontrollleuchte", "Serienschalter", "Kreuzschalter", "Taster",
  "Taster mit kontrollleuchte", "Dimmer", "Steckdose", "1-fach Rahmen", "2-fach Rahmen", "3-fach Rahmen",
  "Geräteanschlussdose", "TAE UP", "TAE AP", "TV UP", "TV AP"
];

const STORAGE_KEY = "schaltsteck-current-v1";
const standardCounts = Object.fromEntries(STANDARD_MATERIALS.map(name => [name, 0]));
let specialItems = [];
let toastTimer;

const $ = id => document.getElementById(id);
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function renderStandardMaterials() {
  const host = $("standardMaterials");
  host.innerHTML = "";
  STANDARD_MATERIALS.forEach(name => {
    const row = document.createElement("div");
    row.className = "material-row";
    row.innerHTML = `
      <div class="material-name">${escapeHtml(name)}</div>
      <div class="count-value" id="count-${STANDARD_MATERIALS.indexOf(name)}">${standardCounts[name]}</div>
      <button class="counter-btn" type="button" aria-label="${escapeHtml(name)} eins weniger" data-material="${escapeHtml(name)}" data-change="-1">−</button>
      <button class="counter-btn plus" type="button" aria-label="${escapeHtml(name)} eins mehr" data-material="${escapeHtml(name)}" data-change="1">+</button>
    `;
    host.appendChild(row);
  });
}

function renderSpecialMaterials() {
  const host = $("specialMaterials");
  host.innerHTML = "";
  specialItems.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "special-card";
    card.innerHTML = `
      <div class="special-fields">
        <label class="field">
          <span>Materialname</span>
          <input type="text" data-index="${index}" data-field="name" placeholder="z. B. Bewegungsmelder" value="${escapeHtml(item.name)}">
        </label>
        <label class="field">
          <span>Modell / Programm (optional)</span>
          <input type="text" data-index="${index}" data-field="model" placeholder="z. B. Busch-Jaeger 6819" value="${escapeHtml(item.model)}">
        </label>
      </div>
      <div class="special-controls">
        <span class="special-quantity">Menge: <b>${item.count}</b></span>
        <button class="counter-btn" type="button" aria-label="Sondermaterial eins weniger" data-special-index="${index}" data-change="-1">−</button>
        <button class="counter-btn plus" type="button" aria-label="Sondermaterial eins mehr" data-special-index="${index}" data-change="1">+</button>
        <button class="remove-special" type="button" data-remove-index="${index}">Entfernen</button>
      </div>
    `;
    host.appendChild(card);
  });
}

function getTotals() {
  const standard = Object.values(standardCounts).reduce((sum, count) => sum + count, 0);
  const special = specialItems.reduce((sum, item) => sum + item.count, 0);
  return { standard, special, total: standard + special };
}

function updateTotals() {
  const totals = getTotals();
  $("totalCount").textContent = totals.total;
  $("standardTotal").textContent = totals.standard;
  $("specialTotal").textContent = totals.special;
  saveCurrent();
}

function saveCurrent() {
  const state = {
    address: $("address").value,
    location: $("location").value,
    person: $("person").value,
    counts: standardCounts,
    specialItems
  };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch (error) { console.warn("Lokales Speichern nicht möglich:", error); }
}

function loadCurrent() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved) return;
    $("address").value = saved.address || "";
    $("location").value = saved.location || "";
    $("person").value = saved.person || "";
    STANDARD_MATERIALS.forEach(name => {
      const value = Number(saved.counts?.[name] || 0);
      standardCounts[name] = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    });
    specialItems = Array.isArray(saved.specialItems)
      ? saved.specialItems.map(item => ({
          name: String(item.name || ""),
          model: String(item.model || ""),
          count: Math.max(0, Math.floor(Number(item.count) || 0))
        }))
      : [];
  } catch (error) {
    console.warn("Gespeicherte Eingaben konnten nicht geladen werden:", error);
  }
}

function resetApartment() {
  $("address").value = "";
  $("location").value = "";
  $("person").value = "";
  STANDARD_MATERIALS.forEach(name => { standardCounts[name] = 0; });
  specialItems = [];
  renderStandardMaterials();
  renderSpecialMaterials();
  updateTotals();
  showToast("Neue Wohnung ist bereit.");
}

function createPdf() {
  const address = $("address").value.trim();
  if (!address) {
    $("address").focus();
    showToast("Bitte zuerst die Wohnungsadresse eingeben.");
    return;
  }
  if (!window.jspdf?.jsPDF) {
    showToast("PDF-Bibliothek nicht geladen. Bitte Internetverbindung prüfen und Seite neu laden.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 17;
  const usableWidth = pageWidth - margin * 2;
  let y = 20;

  doc.setFillColor(20, 40, 63);
  doc.roundedRect(margin, y, usableWidth, 25, 3, 3, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.text("SchaltSteck", margin + 7, y + 10);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Materialliste", margin + 7, y + 18);
  y += 34;

  const details = [
    ["Adresse", address],
    ["Name der Person", $("person").value.trim() || "–"],
    ["Datum", new Intl.DateTimeFormat("de-DE").format(new Date())]
  ];
  doc.setTextColor(35, 48, 62);
  doc.setFontSize(10);
  details.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label}:`, margin, y);
    doc.setFont("helvetica", "normal");
    const wrapped = doc.splitTextToSize(value, usableWidth - 42);
    doc.text(wrapped, margin + 42, y);
    y += Math.max(7, wrapped.length * 5);
  });
  y += 5;

  const colX = [margin, margin + 83, margin + 145];
  const colW = [83, 62, usableWidth - 145];
  const drawHeader = () => {
    doc.setFillColor(32, 61, 92);
    doc.rect(margin, y, usableWidth, 10, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("Material", colX[0] + 3, y + 6.5);
    doc.text("Modell / Programm", colX[1] + 3, y + 6.5);
    doc.text("Anzahl", colX[2] + 3, y + 6.5);
    y += 10;
  };
  const ensureSpace = () => {
    if (y > 270) {
      doc.addPage();
      y = 18;
      drawHeader();
    }
  };

  drawHeader();
  const rows = [];
  STANDARD_MATERIALS.forEach(name => {
    if (standardCounts[name] > 0) rows.push([name, "–", String(standardCounts[name])]);
  });
  specialItems.forEach(item => {
    if (item.name.trim() || item.model.trim() || item.count > 0) {
      rows.push([item.name.trim() || "Sondermaterial", item.model.trim() || "–", String(item.count)]);
    }
  });

  if (rows.length === 0) rows.push(["Keine Materialien eingetragen", "–", "0"]);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  rows.forEach((row, index) => {
    const nameLines = doc.splitTextToSize(row[0], colW[0] - 6);
    const modelLines = doc.splitTextToSize(row[1], colW[1] - 6);
    const lineCount = Math.max(nameLines.length, modelLines.length, 1);
    const rowHeight = Math.max(9, lineCount * 4.5 + 4);
    if (y + rowHeight > 280) {
      doc.addPage();
      y = 18;
      drawHeader();
    }
    if (index % 2 === 0) {
      doc.setFillColor(244, 247, 250);
      doc.rect(margin, y, usableWidth, rowHeight, "F");
    }
    doc.setDrawColor(220, 226, 232);
    doc.rect(margin, y, usableWidth, rowHeight);
    doc.setTextColor(35, 48, 62);
    doc.text(nameLines, colX[0] + 3, y + 5.5);
    doc.text(modelLines, colX[1] + 3, y + 5.5);
    doc.text(row[2], colX[2] + 3, y + 5.5);
    y += rowHeight;
  });

  const totals = getTotals();
  if (y + 13 > 280) { doc.addPage(); y = 18; }
  doc.setFillColor(229, 235, 240);
  doc.rect(margin, y, usableWidth, 11, "F");
  doc.setFont("helvetica", "bold");
  doc.setTextColor(20, 40, 63);
  doc.text("GESAMT", margin + 3, y + 7);
  doc.text(String(totals.total), colX[2] + 3, y + 7);

  const safeName = address.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "Wohnung";
  doc.save(`SchaltSteck_${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
  showToast("PDF wurde erstellt und heruntergeladen.");
}

$("standardMaterials").addEventListener("click", event => {
  const button = event.target.closest("button[data-material]");
  if (!button) return;
  const name = button.dataset.material;
  const change = Number(button.dataset.change);
  standardCounts[name] = Math.max(0, standardCounts[name] + change);
  const index = STANDARD_MATERIALS.indexOf(name);
  $(`count-${index}`).textContent = standardCounts[name];
  updateTotals();
});

$("specialMaterials").addEventListener("input", event => {
  const input = event.target.closest("input[data-index]");
  if (!input) return;
  const item = specialItems[Number(input.dataset.index)];
  if (!item) return;
  item[input.dataset.field] = input.value;
  saveCurrent();
});

$("specialMaterials").addEventListener("click", event => {
  const counter = event.target.closest("button[data-special-index]");
  if (counter) {
    const item = specialItems[Number(counter.dataset.specialIndex)];
    if (!item) return;
    item.count = Math.max(0, item.count + Number(counter.dataset.change));
    renderSpecialMaterials();
    updateTotals();
    return;
  }
  const remove = event.target.closest("button[data-remove-index]");
  if (remove) {
    specialItems.splice(Number(remove.dataset.removeIndex), 1);
    renderSpecialMaterials();
    updateTotals();
  }
});

$("addSpecialBtn").addEventListener("click", () => {
  specialItems.push({ name: "", model: "", count: 0 });
  renderSpecialMaterials();
  updateTotals();
  const inputs = $("specialMaterials").querySelectorAll("input");
  inputs[inputs.length - 2]?.focus();
});

["address", "location", "person"].forEach(id => {
  $(id).addEventListener("input", saveCurrent);
});

$("pdfBtn").addEventListener("click", createPdf);
$("newApartmentBtn").addEventListener("click", () => $("resetDialog").showModal());
$("confirmResetBtn").addEventListener("click", event => {
  event.preventDefault();
  $("resetDialog").close();
  resetApartment();
});

loadCurrent();
renderStandardMaterials();
renderSpecialMaterials();
updateTotals();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(error => {
      console.warn("Offline-Unterstützung konnte nicht aktiviert werden:", error);
    });
  });
}
