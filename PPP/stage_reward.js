const PLG_CATALOG_KEY = "GTA_SANDBOX_PLUGINS_PUBLISHED_V1";
const PLG_REPO_KEY = "GTA_SANDBOX_PLUGIN_REPO_V1";
const PLG_PLOT_PREFIX = "GTA_SANDBOX_PLUGINS_PLOT_";

let katalogPluginPub = [];
let daftarPluginLokal = [];
let pluginEditId = null;
let pluginTabAktif = "buat";
let pluginCariPub = "";
let pluginFilterKat = "semua";
let _lastPlgPlotId = null;

const PRESET_PLUGIN_SCRIPTS = {
  rapikan_grid: [
    "seleksi.forEach(m => {",
    "  m.position.x = Math.round(m.position.x);",
    "  m.position.z = Math.round(m.position.z);",
    "});",
    "notif('Seleksi dirapikan ke grid 1 unit');"
  ].join("\n"),
  warnai_acak: [
    "const palet = ['#38bdf8','#f43f5e','#22c55e','#facc15'];",
    "seleksi.forEach((m, i) => {",
    "  m.material.color.set(palet[i % palet.length]);",
    "});",
    "notif('Warna acak ke ' + seleksi.length + ' blok');"
  ].join("\n"),
  buka_animator: [
    "const fn = window.toggleModalAnimator ||",
    "  window.bukaAnimationEditor;",
    "if (typeof fn === 'function') fn();",
    "else notif('Panel Animator belum dimuat');"
  ].join("\n"),
  archimedes: [
    "if (!seleksi.length) return notif('Pilih 1 blok dulu!');",
    "const jml = parseInt(prompt('Segmen:', '6'), 10);",
    "const degIn = parseFloat(prompt('Sudut (deg):', '15'));",
    "const dy = parseFloat(prompt('Naik Y:', '0')) || 0;",
    "if (!jml || isNaN(degIn)) return;",
    "const a = seleksi[0];",
    "const rad = degIn * Math.PI / 180;",
    "const d = 180 / Math.PI;",
    "const sz = new THREE.Box3().setFromObject(a)",
    "  .getSize(new THREE.Vector3());",
    "const pjg = Math.max(0.5, sz.z);",
    "let x = a.position.x, y = a.position.y;",
    "let z = a.position.z, ry = a.rotation.y;",
    "for (let i = 0; i < jml; i++) {",
    "  const ry2 = ry + rad;",
    "  const mid = ry + rad * 0.5;",
    "  x -= Math.sin(mid) * pjg;",
    "  z -= Math.cos(mid) * pjg;",
    "  y += dy;",
    "  taruhObjek(a.userData.jenis, x, z, {",
    "    y, warna: '#' + a.material.color.getHexString(),",
    "    rx: a.rotation.x * d, ry: ry2 * d,",
    "    rz: a.rotation.z * d, sx: a.scale.x,",
    "    sy: a.scale.y, sz: a.scale.z, anchored: true,",
    "    collision: a.userData.collision,",
    "    shadow: a.userData.shadow,",
    "    materialType: a.userData.materialType",
    "  });",
    "  ry = ry2;",
    "}",
    "notif('Archimedes: ' + jml + ' segmen');"
  ].join("\n")
};

function getKeyPluginPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return PLG_PLOT_PREFIX + (pid || "default");
}

function bacaRepoPlugin() {
  try {
    const raw = localStorage.getItem(PLG_REPO_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function tulisRepoPlugin(repo) {
  localStorage.setItem(PLG_REPO_KEY, JSON.stringify(repo));
}

function normalisasiMetaPub(p) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: p.id || ("plg_" + Date.now() + "_" + acak),
    nama: String(p.nama || "Plugin Baru").trim() || "Plugin Baru",
    deskripsi: String(p.deskripsi || "").trim(),
    kategori: p.kategori || "Build",
    versi: Math.max(1, parseInt(p.versi, 10) || 1),
    ukuran: Number(p.ukuran) || 0,
    diarsip: !!p.diarsip
  };
}

function normalisasiPluginPlot(p) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: p.id || ("plg_" + Date.now() + "_" + acak),
    nama: String(p.nama || "Plugin Baru").trim() || "Plugin Baru",
    deskripsi: String(p.deskripsi || "").trim(),
    kategori: p.kategori || "Build",
    versi: Math.max(1, parseInt(p.versi, 10) || 1),
    sumber: p.sumber === "published" ? "published" : "plot",
    aktif: p.aktif !== false,
    runs: Math.max(0, parseInt(p.runs, 10) || 0),
    script: String(p.script || "")
  };
}

function setLogPlugin(teks, error = false) {
  const el = document.getElementById("plg-log");
  if (el) {
    el.style.color = error ? "#f87171" : "#86efac";
    el.textContent = teks;
  }
  const st = document.getElementById("status");
  if (st) st.innerText = "[Plugin] " + teks;
}

function muatSemuaPlugin(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  _lastPlgPlotId = pid;

  try {
    const rawCat = localStorage.getItem(PLG_CATALOG_KEY);
    const arrCat = rawCat ? JSON.parse(rawCat) : [];
    const repo = bacaRepoPlugin();
    let berubah = false;
    katalogPluginPub = arrCat.map(item => {
      const meta = normalisasiMetaPub(item);
      if (item.script && !repo[meta.id]) {
        repo[meta.id] = String(item.script);
        meta.ukuran = repo[meta.id].length;
        berubah = true;
      }
      return meta;
    });
    if (berubah) {
      tulisRepoPlugin(repo);
      localStorage.setItem(
        PLG_CATALOG_KEY,
        JSON.stringify(katalogPluginPub)
      );
    }
  } catch (e) {
    katalogPluginPub = [];
  }

  try {
    const rawLok = localStorage.getItem(getKeyPluginPlot(pid));
    const arrLok = rawLok ? JSON.parse(rawLok) : [];
    daftarPluginLokal = arrLok.map(normalisasiPluginPlot);
  } catch (e) {
    daftarPluginLokal = [];
  }

  renderDaftarPluginUI();
}

function simpanKatalogPub() {
  localStorage.setItem(
    PLG_CATALOG_KEY,
    JSON.stringify(katalogPluginPub)
  );
}

function simpanPluginPlot() {
  localStorage.setItem(
    getKeyPluginPlot(),
    JSON.stringify(daftarPluginLokal)
  );
}

function downloadPluginKePlot(id) {
  const meta = katalogPluginPub.find(x => x.id === id);
  if (!meta) return;
  const repo = bacaRepoPlugin();
  const kode = repo[id];
  if (typeof kode !== "string") {
    setLogPlugin("Arsip script tidak ditemukan.", true);
    return;
  }

  const idx = daftarPluginLokal.findIndex(x => x.id === id);
  const paket = normalisasiPluginPlot({
    id: meta.id,
    nama: meta.nama,
    deskripsi: meta.deskripsi,
    kategori: meta.kategori,
    versi: meta.versi,
    sumber: "published",
    aktif: true,
    runs: idx > -1 ? daftarPluginLokal[idx].runs : 0,
    script: kode
  });

  if (idx > -1) daftarPluginLokal[idx] = paket;
  else daftarPluginLokal.push(paket);

  simpanPluginPlot();
  setLogPlugin("Terpasang: " + meta.nama + " v" + meta.versi);
  renderDaftarPluginUI();
}

function jalankanPluginPlot(id) {
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (!devOn) {
    setLogPlugin("Aktifkan Edit Mode dulu!", true);
    return;
  }
  const plg = daftarPluginLokal.find(x => x.id === id);
  if (!plg || !plg.script.trim()) return;
  if (plg.aktif === false) {
    setLogPlugin(plg.nama + " sedang OFF.", true);
    return;
  }

  try {
    const fn = new Function(
      "plugin", "scene", "semuaObjek", "seleksi",
      "taruhObjek", "globalVars", "sceneVars", "notif",
      plg.script
    );
    fn(
      plg,
      typeof scene !== "undefined" ? scene : null,
      typeof semuaObjekKota !== "undefined" ? semuaObjekKota : [],
      typeof objekTerpilihList !== "undefined"
        ? objekTerpilihList
        : [],
      typeof taruhObjek === "function" ? taruhObjek : () => null,
      typeof globalVars !== "undefined" ? globalVars : {},
      typeof sceneVars !== "undefined" ? sceneVars : {},
      pesan => setLogPlugin(pesan, false)
    );
    plg.runs = (plg.runs || 0) + 1;
    simpanPluginPlot();
    renderDaftarPluginUI();
  } catch (err) {
    setLogPlugin("Error (" + plg.nama + "): " + err.message, true);
  }
}
function buatTombolSampingPlugin() {
  const lama = document.getElementById("btn-side-plugin");
  if (lama && lama.dataset.docked === "1") return;
  if (lama) lama.remove();

  const editBox = document.getElementById("box-generator");
  if (!editBox) return;
  const body = editBox.querySelector(".panel-body") || editBox;

  const btn = document.createElement("button");
  btn.id = "btn-side-plugin";
  btn.dataset.docked = "1";
  btn.textContent = "Plugin Studio (P)";
  btn.style.cssText = [
    "background:linear-gradient(135deg,#9333ea,#6d28d9);",
    "color:#fff;border:none;margin-top:6px;"
  ].join("");
  btn.onclick = toggleModalPlugin;

  const npcBtn = document.getElementById("btn-buka-npc-maker");
  if (npcBtn && npcBtn.parentNode === body) {
    npcBtn.insertAdjacentElement("afterend", btn);
  } else {
    body.appendChild(btn);
  }
}

function buatPanelPluginStudio() {
  if (document.getElementById("plugin-studio-modal")) return;
  const panel = document.createElement("div");
  panel.id = "plugin-studio-modal";
  panel.style.cssText = [
    "position:fixed;top:60px;right:96px;width:430px;",
    "min-width:270px;min-height:160px;max-width:95vw;",
    "max-height:88vh;resize:both;overflow:auto;",
    "background:#0f172a;border:1px solid #a855f7;",
    "border-radius:14px;display:none;z-index:5760;",
    "box-shadow:0 18px 42px rgba(0,0,0,0.84);",
    "color:#f1f5f9;font-size:0.8em;"
  ].join("");

  const html = [
    "<div id='plg-head' style='display:flex;",
    "justify-content:space-between;align-items:center;",
    "padding:8px 11px;background:#1e293b;cursor:grab;'>",
    "<b style='color:#c084fc;'>PLUGIN STUDIO PRO (P)</b>",
    "<div style='display:flex;gap:4px;'>",
    "<button id='plg-min' style='width:auto;margin:0;",
    "padding:2px 7px;'>_</button>",
    "<button id='plg-max' style='width:auto;margin:0;",
    "padding:2px 7px;'>[]</button>",
    "<button class='btn-merah' onclick='toggleModalPlugin()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div></div>",
    "<div id='plg-body' style='padding:10px;display:grid;",
    "gap:7px;'>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:4px;'>",
    "<button id='plg-tab-buat'",
    " onclick=\"pilihTabPlugin('buat')\"",
    " style='margin:0;padding:5px;'>Buat / Edit</button>",
    "<button id='plg-tab-jelajah'",
    " onclick=\"pilihTabPlugin('jelajah')\"",
    " style='margin:0;padding:5px;'>Jelajah</button>",
    "<button id='plg-tab-plot'",
    " onclick=\"pilihTabPlugin('plot')\"",
    " style='margin:0;padding:5px;'>Terpasang</button></div>",
    "<div id='plg-sec-buat' style='display:grid;gap:6px;'>",
    "<div style='display:grid;grid-template-columns:2fr 1fr;",
    "gap:5px;'>",
    "<input type='text' id='plg-nama'",
    " placeholder='Nama Plugin'>",
    "<select id='plg-kat'>",
    "<option value='Build'>Build</option>",
    "<option value='Animasi'>Animasi</option>",
    "<option value='Utilitas'>Utilitas</option></select></div>",
    "<input type='text' id='plg-desc'",
    " placeholder='Deskripsi singkat (tampil di Jelajah)'>",
    "<select id='plg-scope'>",
    "<option value='plot'>Khusus Plot Ini (Privat)</option>",
    "<option value='published'>Publish ke Katalog</option>",
    "</select>",
    "<div style='display:flex;gap:4px;flex-wrap:wrap;'>",
    "<button type='button'",
    " onclick=\"pakaiPresetPlugin('archimedes')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>",
    "Archimedes</button>",
    "<button type='button'",
    " onclick=\"pakaiPresetPlugin('rapikan_grid')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>",
    "Grid 1u</button>",
    "<button type='button'",
    " onclick=\"pakaiPresetPlugin('warnai_acak')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>",
    "Warna Acak</button>",
    "<button type='button'",
    " onclick=\"pakaiPresetPlugin('buka_animator')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>",
    "Animator</button></div>",
    "<textarea id='plg-script' rows='5'",
    " placeholder='// Script JS (seleksi, semuaObjek, notif)'",
    " style='width:100%;background:#090d16;color:#4ade80;",
    "border:1px solid #a855f7;border-radius:6px;padding:6px;",
    "font-family:monospace;'></textarea>",
    "<div style='display:flex;gap:5px;'>",
    "<button id='plg-save-btn' class='btn-hijau'",
    " onclick='simpanAtauUpdatePlugin()'>Simpan Plugin</button>",
    "<button id='plg-cancel-btn' onclick='resetFormPlugin()'",
    " style='display:none;width:auto;'>Batal</button></div>",
    "</div>",
    "<div id='plg-sec-jelajah' style='display:none;gap:6px;'>",
    "<div style='display:grid;grid-template-columns:2fr 1fr;",
    "gap:5px;'>",
    "<input type='text' id='plg-cari'",
    " placeholder='Cari katalog / arsip...'",
    " oninput='cariPluginPublished(this.value)'>",
    "<select onchange='ubahFilterKatPlugin(this.value)'>",
    "<option value='semua'>Semua</option>",
    "<option value='Build'>Build</option>",
    "<option value='Animasi'>Animasi</option>",
    "<option value='Utilitas'>Utilitas</option></select></div>",
    "<div style='display:flex;gap:5px;'>",
    "<button type='button' onclick='exportRepoPluginJson()'",
    " style='margin:0;padding:4px 8px;background:#0f766e;'>",
    "Export JSON</button>",
    "<button type='button' onclick='importRepoPluginJson()'",
    " style='margin:0;padding:4px 8px;background:#334155;'>",
    "Import JSON</button></div>",
    "<div id='plg-list-pub' style='display:grid;gap:5px;'>",
    "</div></div>",
    "<div id='plg-sec-plot' style='display:none;gap:5px;'>",
    "<div id='plg-list-plot' style='display:grid;gap:5px;'>",
    "</div></div>",
    "<div id='plg-log' style='font-family:monospace;",
    "font-size:0.86em;color:#86efac;background:#090d16;",
    "padding:5px 7px;border-radius:6px;'>Siap.</div></div>"
  ];
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);

  let drag = false, sx = 0, sy = 0, ol = 0, ot = 0;
  let saved = null;
  const head = document.getElementById("plg-head");
  const body = document.getElementById("plg-body");

  head.addEventListener("mousedown", e => {
    if (e.target.tagName === "BUTTON") return;
    drag = true;
    const r = panel.getBoundingClientRect();
    panel.style.right = "auto";
    panel.style.left = r.left + "px";
    panel.style.top = r.top + "px";
    sx = e.clientX;
    sy = e.clientY;
    ol = r.left;
    ot = r.top;
  });
  window.addEventListener("mousemove", e => {
    if (!drag) return;
    panel.style.left = Math.max(0, ol + e.clientX - sx) + "px";
    panel.style.top = Math.max(0, ot + e.clientY - sy) + "px";
  });
  window.addEventListener("mouseup", () => {
    drag = false;
  });
  document.getElementById("plg-min").onclick = () => {
    const mini = body.style.display === "none";
    body.style.display = mini ? "block" : "none";
    panel.style.height = mini ? "auto" : "40px";
    panel.style.resize = mini ? "both" : "none";
  };
  document.getElementById("plg-max").onclick = () => {
    if (!saved) {
      saved = {
        w: panel.style.width,
        h: panel.style.height,
        l: panel.style.left,
        t: panel.style.top
      };
      body.style.display = "block";
      panel.style.left = "3vw";
      panel.style.top = "3vh";
      panel.style.width = "94vw";
      panel.style.height = "88vh";
    } else {
      panel.style.width = saved.w;
      panel.style.height = saved.h;
      panel.style.left = saved.l;
      panel.style.top = saved.t;
      saved = null;
    }
  };
}
function pilihTabPlugin(tab) {
  pluginTabAktif = tab;
  ["buat", "jelajah", "plot"].forEach(nama => {
    const sec = document.getElementById("plg-sec-" + nama);
    const btn = document.getElementById("plg-tab-" + nama);
    if (sec) sec.style.display = nama === tab ? "grid" : "none";
    if (btn) {
      btn.style.background = nama === tab ? "#7e22ce" : "#1e293b";
    }
  });
  renderDaftarPluginUI();
}

function cariPluginPublished(teks) {
  pluginCariPub = String(teks || "").toLowerCase();
  renderDaftarPluginUI();
}

function ubahFilterKatPlugin(kat) {
  pluginFilterKat = kat || "semua";
  renderDaftarPluginUI();
}

function toggleModalPlugin() {
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (!devOn) {
    alert("Buka Edit Mode dulu untuk memakai Plugin Studio!");
    return;
  }
  const modal = document.getElementById("plugin-studio-modal");
  if (!modal) return;
  const buka = modal.style.display === "none";
  modal.style.display = buka ? "block" : "none";
  if (buka) pilihTabPlugin(pluginTabAktif);
}

function pakaiPresetPlugin(kunci) {
  const el = document.getElementById("plg-script");
  if (el) el.value = PRESET_PLUGIN_SCRIPTS[kunci] || "";
}

function editPluginById(id, sumber) {
  if (sumber === "published") {
    const meta = katalogPluginPub.find(x => x.id === id);
    const repo = bacaRepoPlugin();
    if (!meta) return;
    pluginEditId = id;
    document.getElementById("plg-nama").value = meta.nama;
    document.getElementById("plg-kat").value = meta.kategori;
    document.getElementById("plg-desc").value = meta.deskripsi;
    document.getElementById("plg-scope").value = "published";
    document.getElementById("plg-script").value = repo[id] || "";
  } else {
    const p = daftarPluginLokal.find(x => x.id === id);
    if (!p) return;
    pluginEditId = id;
    document.getElementById("plg-nama").value = p.nama;
    document.getElementById("plg-kat").value = p.kategori;
    document.getElementById("plg-desc").value = p.deskripsi;
    document.getElementById("plg-scope").value = p.sumber;
    document.getElementById("plg-script").value = p.script;
  }
  document.getElementById("plg-save-btn").textContent =
    "Update Plugin";
  document.getElementById("plg-cancel-btn").style.display =
    "block";
  pilihTabPlugin("buat");
}

function resetFormPlugin() {
  pluginEditId = null;
  document.getElementById("plg-nama").value = "";
  document.getElementById("plg-desc").value = "";
  document.getElementById("plg-script").value = "";
  document.getElementById("plg-save-btn").textContent =
    "Simpan Plugin";
  document.getElementById("plg-cancel-btn").style.display =
    "none";
}

function simpanAtauUpdatePlugin() {
  const script = document.getElementById("plg-script").value;
  try {
    new Function(
      "plugin", "scene", "semuaObjek", "seleksi",
      "taruhObjek", "globalVars", "sceneVars", "notif",
      script
    );
  } catch (err) {
    setLogPlugin("Syntax Error: " + err.message, true);
    return;
  }

  const acak = Math.floor(Math.random() * 999);
  const id = pluginEditId || ("plg_" + Date.now() + "_" + acak);
  const nama = document.getElementById("plg-nama").value.trim() ||
    "Plugin Baru";
  const kategori = document.getElementById("plg-kat").value;
  const deskripsi = document.getElementById("plg-desc").value.trim();
  const scopeBaru = document.getElementById("plg-scope").value;

  const repo = bacaRepoPlugin();
  repo[id] = script;
  tulisRepoPlugin(repo);

  if (scopeBaru === "published") {
    const idx = katalogPluginPub.findIndex(x => x.id === id);
    const versiBaru = idx > -1 ? katalogPluginPub[idx].versi + 1 : 1;
    const meta = normalisasiMetaPub({
      id, nama, kategori, deskripsi,
      versi: versiBaru, ukuran: script.length, diarsip: false
    });
    if (idx > -1) katalogPluginPub[idx] = meta;
    else katalogPluginPub.push(meta);
    simpanKatalogPub();
    setLogPlugin("Published " + nama + " v" + versiBaru);
    resetFormPlugin();
    pilihTabPlugin("jelajah");
  } else {
    const idx = daftarPluginLokal.findIndex(x => x.id === id);
    const versiBaru = idx > -1 ? daftarPluginLokal[idx].versi + 1 : 1;
    const paket = normalisasiPluginPlot({
      id, nama, kategori, deskripsi,
      versi: versiBaru, sumber: "plot", aktif: true, script
    });
    if (idx > -1) daftarPluginLokal[idx] = paket;
    else daftarPluginLokal.push(paket);
    simpanPluginPlot();
    setLogPlugin("Disimpan lokal: " + nama + " v" + versiBaru);
    resetFormPlugin();
    pilihTabPlugin("plot");
  }
  renderDaftarPluginUI();
}

function clonePluginKePlot(id) {
  const repo = bacaRepoPlugin();
  const meta = katalogPluginPub.find(x => x.id === id);
  const kode = repo[id];
  if (!meta || typeof kode !== "string") return;
  const acak = Math.floor(Math.random() * 999);
  const baru = normalisasiPluginPlot({
    id: "plg_" + Date.now() + "_" + acak,
    nama: meta.nama + " (Copy)",
    deskripsi: meta.deskripsi,
    kategori: meta.kategori,
    versi: 1,
    sumber: "plot",
    aktif: true,
    script: kode
  });
  daftarPluginLokal.push(baru);
  simpanPluginPlot();
  setLogPlugin("Clone dibuat: " + baru.nama);
  pilihTabPlugin("plot");
}

function exportRepoPluginJson() {
  const paket = {
    katalog: katalogPluginPub,
    repo: bacaRepoPlugin()
  };
  const blob = new Blob(
    [JSON.stringify(paket, null, 2)],
    { type: "application/json" }
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "plugins_backup.json";
  a.click();
  URL.revokeObjectURL(a.href);
  setLogPlugin("Backup plugins_backup.json diunduh.");
}

function importRepoPluginJson() {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = ".json,application/json";
  inp.onchange = () => {
    const file = inp.files && inp.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || "{}"));
        const repo = bacaRepoPlugin();
        if (data.repo && typeof data.repo === "object") {
          Object.assign(repo, data.repo);
          tulisRepoPlugin(repo);
        }
        if (Array.isArray(data.katalog)) {
          data.katalog.forEach(item => {
            const meta = normalisasiMetaPub(item);
            const idx = katalogPluginPub.findIndex(
              x => x.id === meta.id
            );
            if (idx > -1) katalogPluginPub[idx] = meta;
            else katalogPluginPub.push(meta);
          });
          simpanKatalogPub();
        }
        renderDaftarPluginUI();
        setLogPlugin("Import JSON berhasil.");
      } catch (err) {
        setLogPlugin("JSON tidak valid: " + err.message, true);
      }
    };
    reader.readAsText(file);
  };
  inp.click();
}
function publishDariPlot(id) {
  const p = daftarPluginLokal.find(x => x.id === id);
  if (!p) return;
  const repo = bacaRepoPlugin();
  repo[id] = p.script;
  tulisRepoPlugin(repo);

  const idx = katalogPluginPub.findIndex(x => x.id === id);
  const versi = idx > -1 ? katalogPluginPub[idx].versi + 1 : p.versi;
  const meta = normalisasiMetaPub({
    id: p.id, nama: p.nama, deskripsi: p.deskripsi,
    kategori: p.kategori, versi,
    ukuran: p.script.length, diarsip: false
  });
  if (idx > -1) katalogPluginPub[idx] = meta;
  else katalogPluginPub.push(meta);
  p.sumber = "published";
  p.versi = versi;

  simpanKatalogPub();
  simpanPluginPlot();
  setLogPlugin("Published " + p.nama + " v" + versi);
  renderDaftarPluginUI();
}

function hapusPluginDariPlot(id) {
  const p = daftarPluginLokal.find(x => x.id === id);
  if (p) {
    const repo = bacaRepoPlugin();
    if (!repo[id]) {
      repo[id] = p.script;
      tulisRepoPlugin(repo);
    }
    const ada = katalogPluginPub.some(x => x.id === id);
    if (!ada) {
      katalogPluginPub.push(normalisasiMetaPub({
        id: p.id, nama: p.nama, deskripsi: p.deskripsi,
        kategori: p.kategori, versi: p.versi,
        ukuran: p.script.length, diarsip: true
      }));
      simpanKatalogPub();
    }
  }
  daftarPluginLokal = daftarPluginLokal.filter(x => x.id !== id);
  if (pluginEditId === id) resetFormPlugin();
  simpanPluginPlot();
  setLogPlugin("Dihapus dari plot (bisa Download Ulang).");
  renderDaftarPluginUI();
}

function hapusAtauPulihkanKatalog(id) {
  const meta = katalogPluginPub.find(x => x.id === id);
  if (!meta) return;
  meta.diarsip = !meta.diarsip;
  simpanKatalogPub();
  renderDaftarPluginUI();
}

function toggleAktifPlugin(id) {
  const p = daftarPluginLokal.find(x => x.id === id);
  if (!p) return;
  p.aktif = p.aktif === false;
  simpanPluginPlot();
  renderDaftarPluginUI();
}

function renderKartuKatalog(m) {
  const terpasang = daftarPluginLokal.some(x => x.id === m.id);
  const lblDl = terpasang ? "Download Ulang" : "Download";
  const lblArs = m.diarsip ? "Pulihkan" : "Arsip";
  const kb = (m.ukuran / 1024).toFixed(1) + " KB";
  const ket = m.deskripsi
    ? `<small style='color:#94a3b8;'>${m.deskripsi}</small>`
    : "";
  return [
    "<div style='display:grid;gap:4px;background:#1e293b;",
    `padding:6px 8px;border-radius:8px;opacity:${m.diarsip ? 0.65 : 1};'>`,
    `<div><b>${m.nama}</b> v${m.versi} `,
    `<small>[${m.kategori} | ${kb}]</small></div>`,
    ket,
    "<div style='display:flex;gap:3px;flex-wrap:wrap;'>",
    `<button onclick="downloadPluginKePlot('${m.id}')"`,
    " style='width:auto;margin:0;padding:2px 7px;",
    `background:#0284c7;'>${lblDl}</button>`,
    `<button onclick="clonePluginKePlot('${m.id}')"`,
    " style='width:auto;margin:0;padding:2px 6px;",
    "background:#334155;'>Clone</button>",
    `<button onclick="editPluginById('${m.id}','published')"`,
    " style='width:auto;margin:0;padding:2px 6px;'>Edit</button>",
    "<button class='btn-merah'",
    ` onclick="hapusAtauPulihkanKatalog('${m.id}')"`,
    ` style='width:auto;margin:0;padding:2px 6px;'>${lblArs}</button>`,
    "</div></div>"
  ].join("");
}

function renderKartuTerpasang(p) {
  const aktif = p.aktif !== false;
  const lblAktif = aktif ? "ON" : "OFF";
  const warnaAktif = aktif ? "#0284c7" : "#475569";
  const meta = katalogPluginPub.find(x => x.id === p.id);
  const adaUpdate = meta && meta.versi > p.versi;
  const btnUpd = adaUpdate
    ? `<button onclick="downloadPluginKePlot('${p.id}')"` +
      " style='width:auto;margin:0;padding:2px 6px;" +
      `background:#d97706;'>Update v${meta.versi}</button>`
    : "";
  return [
    "<div style='display:grid;gap:4px;background:#1e293b;",
    `padding:6px 8px;border-radius:8px;opacity:${aktif ? 1 : 0.65};'>`,
    `<div><b>${p.nama}</b> v${p.versi} `,
    `<small>[${p.kategori} | ${p.runs || 0}x]</small></div>`,
    "<div style='display:flex;gap:3px;flex-wrap:wrap;'>",
    `<button onclick="toggleAktifPlugin('${p.id}')"`,
    " style='width:auto;margin:0;padding:2px 6px;",
    `background:${warnaAktif};'>${lblAktif}</button>`,
    `<button onclick="jalankanPluginPlot('${p.id}')"`,
    " style='width:auto;margin:0;padding:2px 6px;",
    "background:#16a34a;'>Run</button>",
    btnUpd,
    `<button onclick="publishDariPlot('${p.id}')"`,
    " style='width:auto;margin:0;padding:2px 6px;",
    "background:#7e22ce;'>Publish</button>",
    `<button onclick="editPluginById('${p.id}','plot')"`,
    " style='width:auto;margin:0;padding:2px 6px;'>Edit</button>",
    "<button class='btn-merah'",
    ` onclick="hapusPluginDariPlot('${p.id}')"`,
    " style='width:auto;margin:0;padding:2px 6px;'>Hapus</button>",
    "</div></div>"
  ].join("");
}

function renderDaftarPluginUI() {
  const elPub = document.getElementById("plg-list-pub");
  const elLok = document.getElementById("plg-list-plot");

  if (elPub) {
    const hasil = katalogPluginPub.filter(m => {
      const cocokKat = pluginFilterKat === "semua" ||
        m.kategori === pluginFilterKat;
      if (!cocokKat) return false;
      if (!pluginCariPub) return true;
      const gab = (m.nama + " " + m.deskripsi).toLowerCase();
      return gab.includes(pluginCariPub);
    });
    elPub.innerHTML = hasil.length > 0
      ? hasil.map(renderKartuKatalog).join("")
      : "<div style='color:#94a3b8;'>Belum ada plugin cocok.</div>";
  }

  if (elLok) {
    elLok.innerHTML = daftarPluginLokal.length > 0
      ? daftarPluginLokal.map(renderKartuTerpasang).join("")
      : "<div style='color:#94a3b8;'>Belum install plugin.</div>";
  }
}

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (e.code === "KeyP" && devOn) {
    toggleModalPlugin();
  }
});

function initPluginStudio() {
  buatTombolSampingPlugin();
  buatPanelPluginStudio();
  muatSemuaPlugin();

  setInterval(() => {
    const pid = typeof plotAktifId !== "undefined"
      ? plotAktifId
      : null;
    if (pid !== _lastPlgPlotId) {
      muatSemuaPlugin(pid);
    }
    buatTombolSampingPlugin();
    const btn = document.getElementById("btn-side-plugin");
    const npcBtn = document.getElementById("btn-buka-npc-maker");
    if (btn && npcBtn && btn.previousElementSibling !== npcBtn) {
      npcBtn.insertAdjacentElement("afterend", btn);
    }
    const devOn = typeof modeDev !== "undefined" && modeDev;
    const modal = document.getElementById("plugin-studio-modal");
    if (!devOn && modal && modal.style.display !== "none") {
      modal.style.display = "none";
    }
  }, 200);
}

initPluginStudio();
