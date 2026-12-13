const LEGACY_GUI_KEY = "GTA_SANDBOX_CUSTOM_GUI_V1";
const GUI_PLOT_PREFIX = "GTA_SANDBOX_GUI_PLOT_";
const GUI_FOLDERS_PREFIX = "GTA_SANDBOX_GUI_DIRS_";

let daftarGuiElements = [];
let daftarGuiFolders = ["Utama"];
let folderGuiTersembunyi = {};
let guiTerpilihId = null;
let modeGuiEditor = false;
let dragGuiState = null;
let _lastGuiPlotId = null;
const _guiWorldCache = {};

function getKeyGuiPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (GUI_PLOT_PREFIX + pid) : LEGACY_GUI_KEY;
}

function getKeyGuiFolders(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (GUI_FOLDERS_PREFIX + pid) : (GUI_FOLDERS_PREFIX + "def");
}

function transpileGuiScript(kode) {
  const reDeclInit =
    /\b(int|double|float|boolean|String|long|short|byte|char)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=/g;
  const reDecl =
    /\b(int|double|float|boolean|String|long|short|byte|char)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*;/g;
  return String(kode || "")
    .replace(/System\.out\.println\s*\(/g, "cetakLogGui(")
    .replace(reDeclInit, "let $2 =")
    .replace(reDecl, "let $2;")
    .replace(/\b(\d+(?:\.\d+)?)[fFdDlL]\b/g, "$1");
}

function normalisasiElemenGui(g) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: g.id || ("gui_" + Date.now() + "_" + acak),
    nama: g.nama || "UI_Item",
    displayType: g.displayType || "screen",
    tipe: g.tipe || "button",
    folder: g.folder || "Utama",
    target3D: g.target3D || "",
    linkedObjFolder: g.linkedObjFolder || "",
    offsetY3D: g.offsetY3D !== undefined ? Number(g.offsetY3D) : 2.2,
    teks: g.teks !== undefined ? g.teks : "",
    imgUrl: g.imgUrl || "",
    unitMode: g.unitMode || "px",
    x: Number(g.x) || 40,
    y: Number(g.y) || 40,
    w: Math.max(4, Number(g.w) || 150),
    h: Math.max(4, Number(g.h) || 44),
    bg: g.bg || "#0284c7",
    bg2: g.bg2 || "",
    color: g.color || "#ffffff",
    strokeColor: g.strokeColor || "#38bdf8",
    strokeWidth: Number(g.strokeWidth) || 0,
    radius: g.radius !== undefined ? Number(g.radius) : 10,
    padding: g.padding !== undefined ? Number(g.padding) : 8,
    shadow: g.shadow !== undefined ? !!g.shadow : true,
    tween: g.tween || "none",
    sliderMin: g.sliderMin !== undefined ? Number(g.sliderMin) : 0,
    sliderMax: g.sliderMax !== undefined ? Number(g.sliderMax) : 100,
    sliderVal: g.sliderVal !== undefined ? Number(g.sliderVal) : 50,
    sliderVar: g.sliderVar || "Volume",
    script: g.script || "",
    hidden: !!g.hidden
  };
}

function bersihkanCacheWorldGui() {
  Object.keys(_guiWorldCache).forEach(k => {
    const entry = _guiWorldCache[k];
    if (entry.sprite && typeof scene !== "undefined") {
      scene.remove(entry.sprite);
    }
    if (entry.plane && entry.plane.parent) {
      entry.plane.parent.remove(entry.plane);
    }
    if (entry.tex) entry.tex.dispose();
    if (entry.mat) entry.mat.dispose();
    delete _guiWorldCache[k];
  });
}

function muatDataGuiUntukPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  _lastGuiPlotId = pid;
  guiTerpilihId = null;
  bersihkanCacheWorldGui();

  if (!pid) {
    daftarGuiElements = [];
    daftarGuiFolders = ["Utama"];
    renderSemuaGuiDiLayar();
    return;
  }

  try {
    let raw = localStorage.getItem(getKeyGuiPlot(pid));
    if (raw === null && localStorage.getItem(LEGACY_GUI_KEY)) {
      raw = localStorage.getItem(LEGACY_GUI_KEY);
      localStorage.setItem(getKeyGuiPlot(pid), raw);
      localStorage.removeItem(LEGACY_GUI_KEY);
    }
    const parsed = raw ? JSON.parse(raw) : [];
    daftarGuiElements = parsed.map(normalisasiElemenGui);
  } catch (e) {
    daftarGuiElements = [];
  }

  try {
    const rawDirs = localStorage.getItem(getKeyGuiFolders(pid));
    daftarGuiFolders = rawDirs ? JSON.parse(rawDirs) : ["Utama"];
    if (!daftarGuiFolders.includes("Utama")) {
      daftarGuiFolders.unshift("Utama");
    }
  } catch (e) {
    daftarGuiFolders = ["Utama"];
  }

  isiFormPropertiGui();
  renderDaftarLayerGui();
  renderSemuaGuiDiLayar();
}

function simpanDataGui() {
  const clean = daftarGuiElements.map(g => {
    const copy = { ...g };
    delete copy._compiledFn;
    return copy;
  });
  localStorage.setItem(getKeyGuiPlot(), JSON.stringify(clean));
  localStorage.setItem(getKeyGuiFolders(), JSON.stringify(daftarGuiFolders));
  renderSemuaGuiDiLayar();
  renderDaftarLayerGui();
}

function initGuiEditor() {
  suntikStyleAnimasiGui();
  buatLayerRenderGui();
  buatPanelGuiEditor();
  suntikTombolGuiEditor();
  kaitkanEventPlotUntukGui();
  muatDataGuiUntukPlot();
}
function suntikStyleAnimasiGui() {
  if (document.getElementById("gui-pro-keyframes")) return;
  const st = document.createElement("style");
  st.id = "gui-pro-keyframes";
  st.textContent = [
    "@keyframes guiFadeIn{from{opacity:0}to{opacity:1}}",
    "@keyframes guiSlideUp{",
    "from{opacity:0;transform:translateY(14px)}",
    "to{opacity:1;transform:translateY(0)}}",
    "@keyframes guiPulse{",
    "0%,100%{transform:scale(1)}",
    "50%{transform:scale(1.04)}}"
  ].join("");
  document.head.appendChild(st);
}

function kaitkanEventPlotUntukGui() {
  const adaPilih = typeof pilihDanMuatPlot === "function";
  if (adaPilih && !pilihDanMuatPlot._guiHooked) {
    const asli = pilihDanMuatPlot;
    pilihDanMuatPlot = function (id) {
      asli(id);
      muatDataGuiUntukPlot(id);
    };
    pilihDanMuatPlot._guiHooked = true;
  }

  const adaCopy = typeof copyPlot === "function";
  if (adaCopy && !copyPlot._guiHooked) {
    const asli = copyPlot;
    copyPlot = function (id) {
      const sebelum = typeof daftarPlot !== "undefined"
        ? daftarPlot.map(p => p.id)
        : [];
      asli(id);
      if (typeof daftarPlot === "undefined") return;
      const baru = daftarPlot.find(p => !sebelum.includes(p.id));
      if (!baru) return;
      const rawEl = localStorage.getItem(getKeyGuiPlot(id));
      const rawDir = localStorage.getItem(getKeyGuiFolders(id));
      if (rawEl) localStorage.setItem(getKeyGuiPlot(baru.id), rawEl);
      if (rawDir) localStorage.setItem(getKeyGuiFolders(baru.id), rawDir);
    };
    copyPlot._guiHooked = true;
  }

  const adaDel = typeof deletePlot === "function";
  if (adaDel && !deletePlot._guiHooked) {
    const asli = deletePlot;
    deletePlot = function (id) {
      asli(id);
      localStorage.removeItem(getKeyGuiPlot(id));
      localStorage.removeItem(getKeyGuiFolders(id));
      muatDataGuiUntukPlot();
    };
    deletePlot._guiHooked = true;
  }
}

function suntikTombolGuiEditor() {
  const editBox = document.getElementById("box-generator");
  const belumAda = !document.getElementById("btn-buka-guieditor");
  if (editBox && belumAda) {
    const body = editBox.querySelector(".panel-body") || editBox;
    const btn = document.createElement("button");
    btn.id = "btn-buka-guieditor";
    btn.textContent = "🎨 UI Studio Pro (U)";
    btn.style.cssText = [
      "background:linear-gradient(135deg,#0284c7,#2563eb);",
      "color:#fff;border:none;margin-top:6px;"
    ].join("");
    btn.onclick = toggleGuiEditor;
    body.appendChild(btn);
  }
}

function buatLayerRenderGui() {
  if (document.getElementById("custom-gui-canvas")) return;
  const layer = document.createElement("div");
  layer.id = "custom-gui-canvas";
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:450;";
  document.body.appendChild(layer);
}
function buatPanelGuiEditor() {
  if (document.getElementById("gui-editor-panel")) return;
  const panel = document.createElement("div");
  panel.id = "gui-editor-panel";
  panel.style.cssText = [
    "position:fixed;top:52px;right:12px;width:360px;",
    "max-width:95vw;max-height:87vh;overflow-y:auto;",
    "background:#0f172a;border:1px solid #38bdf8;",
    "border-radius:14px;padding:12px;",
    "box-shadow:0 16px 40px rgba(0,0,0,0.8);",
    "z-index:5600;display:none;color:#f1f5f9;"
  ].join("");

  const b = [];
  b.push(
    "<div style='display:flex;justify-content:space-between;",
    "align-items:center;margin-bottom:8px;'>",
    "<b style='color:#38bdf8;'>UI STUDIO PRO (PER-PLOT)</b>",
    "<button class='btn-merah' onclick='toggleGuiEditor()'",
    " style='width:auto;margin:0;padding:3px 9px;'>X (U)</button>",
    "</div>"
  );
  b.push(
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-bottom:6px;'>",
    "<button class='btn-hijau'",
    " onclick=\"tambahElemenGui('button')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Button</button>",
    "<button onclick=\"tambahElemenGui('label')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Label</button>",
    "<button onclick=\"tambahElemenGui('frame')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Frame</button>",
    "<button onclick=\"tambahElemenGui('image')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Image</button>",
    "<button onclick=\"tambahElemenGui('slider')\"",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Slider</button>",
    "<button onclick='buatFolderGuiBaru()'",
    " style='margin:0;padding:5px 3px;font-size:0.73em;'>",
    "+Grup</button></div>"
  );
  b.push(
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:4px;margin-bottom:8px;'>",
    "<button onclick='bukaGeneratorAiGui()'",
    " style='margin:0;padding:5px;font-size:0.73em;",
    "background:#1d4ed8;'>AI Draft HUD</button>",
    "<button onclick='imporJsonGui()'",
    " style='margin:0;padding:5px;font-size:0.73em;",
    "background:#334155;'>Import JSON</button></div>"
  );
  b.push(
    "<div id='gui-prop-form' style='display:none;",
    "background:#1e293b;padding:9px;border-radius:10px;",
    "border:1px solid #38bdf855;margin-bottom:9px;",
    "font-size:0.78em;'>",
    "<div style='display:flex;justify-content:space-between;",
    "align-items:center;margin-bottom:5px;'>",
    "<b style='color:#38bdf8;'>Properti UI</b>",
    "<button class='btn-merah'",
    " onclick='hapusElemenGuiTerpilih()'",
    " style='width:auto;margin:0;padding:2px 7px;'>",
    "Hapus</button></div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:5px;'>",
    "<div><label>Jenis UI:</label>",
    "<select id='gp-display' onchange='updatePropertiGui()'>",
    "<option value='screen'>ScreenGui (Layar)</option>",
    "<option value='surface'>SurfaceGui (Part)</option>",
    "<option value='billboard'>BillboardGui (3D)</option>",
    "</select></div>",
    "<div><label>Grup / Folder UI:</label>",
    "<select id='gp-folder' onchange='updatePropertiGui()'>",
    "</select></div></div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:5px;margin-top:4px;'>",
    "<div><label>Nama ID:</label>",
    "<input type='text' id='gp-nama'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Target Part 3D:</label>",
    "<input type='text' id='gp-target3d'",
    " placeholder='Nama Part' oninput='updatePropertiGui()'>",
    "</div></div>",
    "<label style='display:block;margin-top:4px;'>",
    "Tautkan Folder Objek 3D (opsional):</label>",
    "<input type='text' id='gp-linkobj'",
    " placeholder='Folder Utama' oninput='updatePropertiGui()'>",
    "<label style='display:block;margin-top:4px;'>",
    "Teks ({globalVars.Koin}):</label>",
    "<input type='text' id='gp-teks'",
    " oninput='updatePropertiGui()'>",
    "<label style='display:block;margin-top:4px;'>",
    "URL Gambar / Upload Lokal:</label>",
    "<input type='text' id='gp-img' placeholder='https://...'",
    " oninput='updatePropertiGui()'>",
    "<input type='file' id='gp-img-file' accept='image/*'",
    " onchange='uploadGambarGui(this)'",
    " style='margin-top:3px;'>",
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-top:4px;'>",
    "<div><label>Satuan:</label>",
    "<select id='gp-unit' onchange='updatePropertiGui()'>",
    "<option value='px'>px</option>",
    "<option value='%'>% Layar</option></select></div>",
    "<div><label>Lebar:</label>",
    "<input type='number' id='gp-w'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Tinggi:</label>",
    "<input type='number' id='gp-h'",
    " oninput='updatePropertiGui()'></div></div>",
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-top:4px;'>",
    "<div><label>Latar 1:</label>",
    "<input type='color' id='gp-bg'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Gradasi:</label>",
    "<input type='color' id='gp-bg2'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Teks:</label>",
    "<input type='color' id='gp-color'",
    " oninput='updatePropertiGui()'></div></div>",
    "<div style='display:grid;",
    "grid-template-columns:repeat(3,1fr);gap:4px;",
    "margin-top:4px;'>",
    "<div><label>Stroke:</label>",
    "<input type='color' id='gp-stroke'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Tebal:</label>",
    "<input type='number' id='gp-strokew' min='0' max='10'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Radius:</label>",
    "<input type='number' id='gp-radius' min='0' max='60'",
    " oninput='updatePropertiGui()'></div></div>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;",
    "gap:5px;margin-top:4px;'>",
    "<div><label>Padding (px):</label>",
    "<input type='number' id='gp-pad' min='0' max='40'",
    " oninput='updatePropertiGui()'></div>",
    "<div><label>Tween / Animasi:</label>",
    "<select id='gp-tween' onchange='updatePropertiGui()'>",
    "<option value='none'>Tanpa Tween</option>",
    "<option value='fade'>Fade In</option>",
    "<option value='slide'>Slide Up</option>",
    "<option value='pulse'>Pulse</option></select>",
    "</div></div>",
    "<label class='checkbox-label'>",
    "<input type='checkbox' id='gp-shadow'",
    " onchange='updatePropertiGui()'>",
    "<span>Bayangan Jatuh (Drop Shadow)</span></label>",
    "<label class='checkbox-label'>",
    "<input type='checkbox' id='gp-hidden'",
    " onchange='updatePropertiGui()'>",
    "<span>Sembunyikan Elemen UI (Hide)</span></label>",
    "<label style='display:block;margin-top:5px;color:#fb923c;'>",
    "Script Klik / Slider (Java / JS):</label>",
    "<textarea id='gp-script' rows='3'",
    " onchange='updatePropertiGui()'",
    " style='width:100%;background:#090d16;color:#4ade80;",
    "border:1px solid #38bdf8;border-radius:6px;padding:5px;",
    "font-family:monospace;font-size:0.82em;'></textarea>",
    "</div>",
    "<b style='font-size:0.8em;color:#cbd5e1;'>",
    "Grup dan Elemen UI:</b>",
    "<div id='gui-layer-list' style='display:flex;",
    "flex-direction:column;gap:4px;margin-top:5px;'></div>"
  );

  panel.innerHTML = b.join("");
  document.body.appendChild(panel);
}
function buatFolderGuiBaru() {
  const nama = prompt("Nama Grup / Folder UI baru:");
  if (!nama || !nama.trim()) return;
  const bersih = nama.trim();
  if (!daftarGuiFolders.includes(bersih)) {
    daftarGuiFolders.push(bersih);
  }
  const aktif = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (aktif) aktif.folder = bersih;
  simpanDataGui();
  isiFormPropertiGui();
}

function toggleVisibilitasFolderGui(namaFolder) {
  folderGuiTersembunyi[namaFolder] = !folderGuiTersembunyi[namaFolder];
  const sembunyi = !!folderGuiTersembunyi[namaFolder];

  if (typeof semuaObjekKota !== "undefined") {
    const linked = new Set(
      daftarGuiElements
        .filter(g => g.folder === namaFolder && g.linkedObjFolder)
        .map(g => g.linkedObjFolder)
    );
    semuaObjekKota.forEach(o => {
      const f = o.userData.folder || "Folder Utama";
      if (linked.has(f)) o.visible = !sembunyi;
    });
  }
  renderSemuaGuiDiLayar();
  renderDaftarLayerGui();
}

function toggleHideElemenGui(id, ev) {
  if (ev) ev.stopPropagation();
  const el = daftarGuiElements.find(g => g.id === id);
  if (!el) return;
  el.hidden = !el.hidden;
  if (guiTerpilihId === id) {
    const cbHide = document.getElementById("gp-hidden");
    if (cbHide) cbHide.checked = el.hidden;
  }
  simpanDataGui();
}

function bukaGeneratorAiGui() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const namaGrup = "HUD_Otomatis";
  if (!daftarGuiFolders.includes(namaGrup)) {
    daftarGuiFolders.push(namaGrup);
  }

  const preset = [
    {
      nama: "Bar_Koin",
      tipe: "label",
      folder: namaGrup,
      unitMode: "%",
      x: 2, y: 84, w: 22, h: 7,
      bg: "#0f172a", bg2: "#1e293b",
      teks: "Koin: {globalVars.Koin}",
      tween: "slide"
    },
    {
      nama: "Slider_Audio",
      tipe: "slider",
      folder: namaGrup,
      unitMode: "%",
      x: 26, y: 84, w: 24, h: 7,
      bg: "#1e293b", bg2: "#0f172a",
      teks: "Audio",
      sliderVar: "Audio",
      tween: "fade"
    }
  ];
  preset.forEach(p => daftarGuiElements.push(normalisasiElemenGui(p)));
  simpanDataGui();
}

function imporJsonGui() {
  const raw = prompt("Tempel JSON array elemen UI:");
  if (!raw) return;
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) throw new Error("Harus array JSON");
    arr.forEach(item => {
      const el = normalisasiElemenGui(item);
      if (!daftarGuiFolders.includes(el.folder)) {
        daftarGuiFolders.push(el.folder);
      }
      daftarGuiElements.push(el);
    });
    simpanDataGui();
  } catch (e) {
    alert("Format JSON tidak valid: " + e.message);
  }
}

function uploadGambarGui(inputEl) {
  const file = inputEl && inputEl.files ? inputEl.files[0] : null;
  const el = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (!file || !el) return;
  const reader = new FileReader();
  reader.onload = () => {
    el.imgUrl = String(reader.result || "");
    const inpUrl = document.getElementById("gp-img");
    if (inpUrl) inpUrl.value = el.imgUrl;
    simpanDataGui();
  };
  reader.readAsDataURL(file);
}
function toggleGuiEditor() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const panel = document.getElementById("gui-editor-panel");
  if (!panel) return;
  modeGuiEditor = panel.style.display === "none";
  panel.style.display = modeGuiEditor ? "block" : "none";
  if (modeGuiEditor) {
    renderDaftarLayerGui();
    isiFormPropertiGui();
  }
  renderSemuaGuiDiLayar();
}

function tambahElemenGui(tipe) {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const teksAwal = tipe === "button"
    ? "Klik Saya"
    : (tipe === "label"
      ? "Koin: {globalVars.Koin}"
      : (tipe === "slider" ? "Level" : ""));
  const baru = normalisasiElemenGui({
    tipe,
    nama: tipe.toUpperCase() + "_" + (daftarGuiElements.length + 1),
    folder: daftarGuiFolders[0] || "Utama",
    teks: teksAwal,
    x: Math.round(window.innerWidth / 2 - 75),
    y: Math.round(window.innerHeight / 2 - 24),
    w: tipe === "frame" ? 210 : (tipe === "image" ? 120 : 155),
    h: tipe === "frame" ? 130 : (tipe === "image" ? 120 : 44),
    bg: tipe === "button" ? "#0284c7" : "#1e293b",
    bg2: tipe === "button" ? "#1d4ed8" : "#0f172a",
    script: tipe === "button"
      ? 'globalVars["Koin"] = (globalVars["Koin"] || 0) + 1;'
      : ""
  });
  daftarGuiElements.push(baru);
  guiTerpilihId = baru.id;
  simpanDataGui();
  isiFormPropertiGui();
}

function pilihElemenGui(id) {
  guiTerpilihId = id;
  isiFormPropertiGui();
  renderDaftarLayerGui();
  renderSemuaGuiDiLayar();
}

function isiFormPropertiGui() {
  const form = document.getElementById("gui-prop-form");
  const el = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (!form || !el) {
    if (form) form.style.display = "none";
    return;
  }
  form.style.display = "block";
  const selDir = document.getElementById("gp-folder");
  selDir.innerHTML = daftarGuiFolders
    .map(f => `<option value="${f}">${f}</option>`)
    .join("");

  document.getElementById("gp-display").value = el.displayType;
  selDir.value = el.folder;
  document.getElementById("gp-nama").value = el.nama;
  document.getElementById("gp-target3d").value = el.target3D;
  document.getElementById("gp-linkobj").value = el.linkedObjFolder;
  document.getElementById("gp-teks").value = el.teks;
  document.getElementById("gp-img").value = el.imgUrl;
  document.getElementById("gp-unit").value = el.unitMode;
  document.getElementById("gp-w").value = el.w;
  document.getElementById("gp-h").value = el.h;
  document.getElementById("gp-bg").value = el.bg;
  document.getElementById("gp-bg2").value = el.bg2 || el.bg;
  document.getElementById("gp-color").value = el.color;
  document.getElementById("gp-stroke").value = el.strokeColor;
  document.getElementById("gp-strokew").value = el.strokeWidth;
  document.getElementById("gp-radius").value = el.radius;
  document.getElementById("gp-pad").value = el.padding;
  document.getElementById("gp-tween").value = el.tween;
  document.getElementById("gp-shadow").checked = !!el.shadow;
  const cbHide = document.getElementById("gp-hidden");
  if (cbHide) cbHide.checked = !!el.hidden;
  document.getElementById("gp-script").value = el.script || "";
}

function updatePropertiGui() {
  const el = daftarGuiElements.find(g => g.id === guiTerpilihId);
  if (!el) return;
  el.displayType = document.getElementById("gp-display").value;
  el.folder = document.getElementById("gp-folder").value || "Utama";
  el.nama = document.getElementById("gp-nama").value;
  el.target3D = document.getElementById("gp-target3d").value.trim();
  el.linkedObjFolder = document.getElementById("gp-linkobj").value.trim();
  el.teks = document.getElementById("gp-teks").value;
  el.imgUrl = document.getElementById("gp-img").value.trim();
  el.unitMode = document.getElementById("gp-unit").value;
  el.w = Math.max(4, Number(document.getElementById("gp-w").value) || 100);
  el.h = Math.max(4, Number(document.getElementById("gp-h").value) || 36);
  el.bg = document.getElementById("gp-bg").value;
  el.bg2 = document.getElementById("gp-bg2").value;
  el.color = document.getElementById("gp-color").value;
  el.strokeColor = document.getElementById("gp-stroke").value;
  el.strokeWidth = Number(document.getElementById("gp-strokew").value) || 0;
  el.radius = Number(document.getElementById("gp-radius").value) || 0;
  el.padding = Number(document.getElementById("gp-pad").value) || 0;
  el.tween = document.getElementById("gp-tween").value;
  el.shadow = document.getElementById("gp-shadow").checked;
  const cbHide = document.getElementById("gp-hidden");
  if (cbHide) el.hidden = cbHide.checked;
  el.script = document.getElementById("gp-script").value;
  el._compiledFn = null;
  simpanDataGui();
}

function hapusElemenGuiTerpilih() {
  if (!guiTerpilihId) return;
  daftarGuiElements = daftarGuiElements.filter(g => g.id !== guiTerpilihId);
  guiTerpilihId = null;
  bersihkanCacheWorldGui();
  isiFormPropertiGui();
  simpanDataGui();
}
function renderDaftarLayerGui() {
  const list = document.getElementById("gui-layer-list");
  if (!list) return;
  const semuaDir = [
    ...new Set([
      ...daftarGuiFolders,
      ...daftarGuiElements.map(g => g.folder || "Utama")
    ])
  ];

  list.innerHTML = semuaDir.map(dir => {
    const isi = daftarGuiElements.filter(
      g => (g.folder || "Utama") === dir
    );
    const hideDir = !!folderGuiTersembunyi[dir];
    const itemsHtml = isi.map(g => {
      const sel = g.id === guiTerpilihId;
      const tag = g.displayType === "screen"
        ? "SCR"
        : (g.displayType === "surface" ? "SRF" : "BLB");
      const labelMata = g.hidden ? "Show" : "Hide";
      const warnaItem = sel ? "#0284c7" : "#0f172a";
      return [
        `<div onclick="pilihElemenGui('${g.id}')"`,
        " style='padding:4px 8px 4px 16px;border-radius:6px;",
        "cursor:pointer;font-size:0.76em;display:flex;",
        "justify-content:space-between;align-items:center;",
        `opacity:${g.hidden ? 0.55 : 1};background:${warnaItem};'>`,
        `<span>[${tag}] ${g.nama}</span>`,
        `<span onclick="toggleHideElemenGui('${g.id}', event)"`,
        " style='padding:1px 6px;background:#334155;",
        `border-radius:4px;'>${labelMata}</span></div>`
      ].join("");
    }).join("");

    const labelDir = hideDir ? "Show" : "Hide";
    return [
      "<div style='background:#1e293b;border-radius:6px;padding:4px;'>",
      `<div onclick="toggleVisibilitasFolderGui('${dir}')"`,
      " style='display:flex;justify-content:space-between;",
      "cursor:pointer;font-size:0.78em;color:#38bdf8;",
      "font-weight:bold;padding:2px 4px;'>",
      `<span>[${dir}] (${isi.length})</span>`,
      `<span>${labelDir}</span></div>`,
      `${itemsHtml}</div>`
    ].join("");
  }).join("");
}

function formatTeksDenganVariabel(template) {
  if (!template) return "";
  return String(template).replace(
    /\{(globalVars|sceneVars|extVars)\.([a-zA-Z0-9_]+)\}/g,
    (_, scope, key) => {
      const store = scope === "globalVars"
        ? (typeof globalVars !== "undefined" ? globalVars : {})
        : (scope === "sceneVars"
          ? (typeof sceneVars !== "undefined" ? sceneVars : {})
          : (typeof extVars !== "undefined" ? extVars : {}));
      return store[key] !== undefined ? store[key] : 0;
    }
  );
}

function jalankanScriptGui(elData, nilaiInput) {
  if (!elData.script || !elData.script.trim()) return;
  try {
    if (!elData._compiledFn) {
      elData._compiledFn = new Function(
        "player", "scene", "globalVars", "sceneVars", "extVars",
        "saklar", "tombol", "cari", "ledak", "bunyiSynth",
        "simpanGlobalVars", "cetakLogGui", "value",
        transpileGuiScript(elData.script)
      );
    }
    const helperCari = n => typeof cariObjekBerdasarkanNama === "function"
      ? cariObjekBerdasarkanNama(n)
      : null;
    const helperLedak = (pos = player.position, r = 7) => {
      if (typeof buatLedakan === "function") buatLedakan(pos, r);
    };
    const helperLog = p => {
      if (typeof tulisLogConsole === "function") {
        tulisLogConsole("[GUI] " + p);
      }
    };
    elData._compiledFn(
      typeof player !== "undefined" ? player : null,
      typeof scene !== "undefined" ? scene : null,
      typeof globalVars !== "undefined" ? globalVars : {},
      typeof sceneVars !== "undefined" ? sceneVars : {},
      typeof extVars !== "undefined" ? extVars : {},
      typeof statusSaklarNama !== "undefined" ? statusSaklarNama : {},
      typeof statusTombolNama !== "undefined" ? statusTombolNama : {},
      helperCari,
      helperLedak,
      typeof bunyiSynth === "function" ? bunyiSynth : () => {},
      typeof simpanGlobalVars === "function" ? simpanGlobalVars : () => {},
      helperLog,
      nilaiInput
    );
    if (typeof updateLeaderboardUI === "function") {
      updateLeaderboardUI(true);
    }
    renderSemuaGuiDiLayar();
  } catch (err) {
    console.warn("GUI Script Error:", err);
  }
}
function gambarKanvasWorldGui(canvas, g) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, g.bg || "#0f172a");
  grad.addColorStop(1, g.bg2 || g.bg || "#1e293b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (g.strokeWidth > 0) {
    ctx.strokeStyle = g.strokeColor || "#38bdf8";
    ctx.lineWidth = g.strokeWidth * 2;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  }
  ctx.fillStyle = g.color || "#ffffff";
  ctx.font = "bold 28px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    formatTeksDenganVariabel(g.teks || g.nama),
    canvas.width / 2,
    canvas.height / 2
  );
}

function sinkronWorldGui3D() {
  if (typeof scene === "undefined" ||
      typeof cariObjekBerdasarkanNama !== "function") {
    return;
  }
  daftarGuiElements.forEach(g => {
    if (g.displayType === "screen") return;
    const hide = g.hidden || !!folderGuiTersembunyi[g.folder || "Utama"];
    const target = g.target3D ? cariObjekBerdasarkanNama(g.target3D) : null;
    if (!target || hide) {
      const old = _guiWorldCache[g.id];
      if (old && old.sprite) old.sprite.visible = false;
      if (old && old.plane) old.plane.visible = false;
      return;
    }

    let entry = _guiWorldCache[g.id];
    if (!entry) {
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 160;
      const tex = new THREE.CanvasTexture(cv);
      entry = { cv, tex, sprite: null, plane: null, mat: null };
      _guiWorldCache[g.id] = entry;
    }
    gambarKanvasWorldGui(entry.cv, g);
    entry.tex.needsUpdate = true;

    if (g.displayType === "billboard") {
      if (!entry.sprite) {
        entry.mat = new THREE.SpriteMaterial({
          map: entry.tex,
          transparent: true
        });
        entry.sprite = new THREE.Sprite(entry.mat);
        entry.sprite.scale.set(3.8, 1.2, 1);
        scene.add(entry.sprite);
      }
      entry.sprite.visible = true;
      entry.sprite.position.set(
        target.position.x,
        target.position.y + g.offsetY3D,
        target.position.z
      );
    } else if (g.displayType === "surface") {
      if (!entry.plane) {
        entry.mat = new THREE.MeshBasicMaterial({
          map: entry.tex,
          transparent: true,
          side: THREE.DoubleSide
        });
        entry.plane = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 1.1),
          entry.mat
        );
        entry.plane.position.set(0, 0, -1.05);
        target.add(entry.plane);
      } else if (entry.plane.parent !== target) {
        target.add(entry.plane);
      }
      entry.plane.visible = true;
    }
  });
}
function renderSemuaGuiDiLayar() {
  const canvas = document.getElementById("custom-gui-canvas");
  if (!canvas) return;
  canvas.innerHTML = "";
  if (typeof plotAktifId === "undefined" || !plotAktifId) return;
  if (typeof modeDev !== "undefined" && modeDev && !modeGuiEditor) return;

  daftarGuiElements.forEach(g => {
    if (g.displayType !== "screen") return;
    if (g.hidden || folderGuiTersembunyi[g.folder || "Utama"]) return;

    const unit = g.unitMode === "%" ? "%" : "px";
    const dom = document.createElement(g.tipe === "button" ? "button" : "div");
    dom.dataset.guiId = g.id;

    const animCss = g.tween === "fade"
      ? "guiFadeIn 0.35s ease"
      : (g.tween === "slide"
        ? "guiSlideUp 0.35s ease"
        : (g.tween === "pulse" ? "guiPulse 1.6s infinite" : "none"));
    const bgCss = g.bg2
      ? `linear-gradient(135deg,${g.bg},${g.bg2})`
      : g.bg;
    const borderCss = modeGuiEditor && g.id === guiTerpilihId
      ? "2px dashed #fde047"
      : `${g.strokeWidth}px solid ${g.strokeColor}`;
    const shadowCss = g.shadow ? "0 8px 22px rgba(0,0,0,0.45)" : "none";

    dom.style.cssText = [
      "position:fixed",
      `left:${g.x}${unit}`,
      `top:${g.y}${unit}`,
      `width:${g.w}${unit}`,
      `height:${g.h}${unit}`,
      `background:${bgCss}`,
      `color:${g.color}`,
      `border:${borderCss}`,
      `border-radius:${g.radius}px`,
      `padding:${g.padding}px`,
      `box-shadow:${shadowCss}`,
      `animation:${animCss}`,
      "display:flex;align-items:center;justify-content:center;gap:6px",
      "font-weight:700;font-size:0.88em;pointer-events:auto",
      `z-index:${g.tipe === "frame" ? 451 : 455};margin:0;overflow:hidden`
    ].join(";");

    if (g.tipe === "image" && g.imgUrl) {
      const img = document.createElement("img");
      img.src = g.imgUrl;
      img.style.cssText = "width:100%;height:100%;object-fit:contain;";
      dom.appendChild(img);
    } else if (g.tipe === "slider") {
      const lbl = document.createElement("span");
      lbl.textContent = formatTeksDenganVariabel(g.teks || "Slider");
      const rng = document.createElement("input");
      rng.type = "range";
      rng.min = g.sliderMin;
      rng.max = g.sliderMax;
      rng.value = g.sliderVal;
      rng.style.width = "60%";
      rng.oninput = e => {
        g.sliderVal = Number(e.target.value);
        if (typeof globalVars !== "undefined") {
          globalVars[g.sliderVar || "Slider"] = g.sliderVal;
        }
        jalankanScriptGui(g, g.sliderVal);
      };
      dom.append(lbl, rng);
    } else {
      dom.textContent = formatTeksDenganVariabel(g.teks);
    }

    if (modeGuiEditor) {
      dom.onmousedown = e => {
        if (e.target.tagName === "INPUT") return;
        e.stopPropagation();
        pilihElemenGui(g.id);
        dragGuiState = {
          id: g.id,
          startX: e.clientX,
          startY: e.clientY,
          origX: g.x,
          origY: g.y
        };
      };
    } else if (g.tipe === "button") {
      dom.onclick = e => {
        e.stopPropagation();
        jalankanScriptGui(g, true);
      };
    }
    canvas.appendChild(dom);
  });
  sinkronWorldGui3D();
}

window.addEventListener("mousemove", e => {
  if (!dragGuiState) return;
  const el = daftarGuiElements.find(g => g.id === dragGuiState.id);
  if (!el) return;
  const dx = e.clientX - dragGuiState.startX;
  const dy = e.clientY - dragGuiState.startY;
  if (el.unitMode === "%") {
    const px = dragGuiState.origX + (dx / window.innerWidth) * 100;
    const py = dragGuiState.origY + (dy / window.innerHeight) * 100;
    el.x = Math.max(0, Math.min(95, Math.round(px)));
    el.y = Math.max(0, Math.min(95, Math.round(py)));
  } else {
    const maxX = window.innerWidth - 30;
    const maxY = window.innerHeight - 20;
    el.x = Math.max(0, Math.min(maxX, dragGuiState.origX + dx));
    el.y = Math.max(0, Math.min(maxY, dragGuiState.origY + dy));
  }
  const dom = document.querySelector(`[data-gui-id="${el.id}"]`);
  const unit = el.unitMode === "%" ? "%" : "px";
  if (dom) {
    dom.style.left = el.x + unit;
    dom.style.top = el.y + unit;
  }
});

window.addEventListener("mouseup", () => {
  if (dragGuiState) {
    dragGuiState = null;
    simpanDataGui();
  }
});

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "KeyU") {
    const devOn = typeof modeDev !== "undefined" && modeDev;
    if (devOn || modeGuiEditor) toggleGuiEditor();
  }
  if (e.code === "KeyE") {
    setTimeout(() => {
      const devOff = typeof modeDev !== "undefined" && !modeDev;
      if (devOff && modeGuiEditor) {
        modeGuiEditor = false;
        const panel = document.getElementById("gui-editor-panel");
        if (panel) panel.style.display = "none";
      }
      renderSemuaGuiDiLayar();
    }, 30);
  }
});

setInterval(() => {
  const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
  if (pid !== _lastGuiPlotId) muatDataGuiUntukPlot(pid);
  sinkronWorldGui3D();

  const adaTemplate = daftarGuiElements.some(
    g => g.displayType === "screen" && g.teks && g.teks.includes("{")
  );
  if (!modeGuiEditor && adaTemplate) {
    document
      .querySelectorAll("#custom-gui-canvas [data-gui-id]")
      .forEach(dom => {
        const g = daftarGuiElements.find(i => i.id === dom.dataset.guiId);
        if (g && g.tipe !== "image" && g.tipe !== "slider") {
          dom.textContent = formatTeksDenganVariabel(g.teks);
        }
      });
  }
}, 250);

initGuiEditor();
