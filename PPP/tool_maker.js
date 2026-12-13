const TM_STORAGE_PREFIX = "GTA_SANDBOX_TOOLS_PLOT_";
const TM_LEGACY_KEY = "GTA_SANDBOX_CUSTOM_TOOLS_V1";

let daftarCustomTools = [];
let toolSedangDieditId = null;
let toolDipakaiAktif = null;
let meshToolDiTangan = null;
let lampuSenterTool = null;
let _lastTmPlotId = null;
let _tmMouseX = window.innerWidth * 0.5;
let _tmMouseY = window.innerHeight * 0.5;
let _tmCooldownMap = {};
let _tmFilterBackpack = "";
let _tmSwingTimer = 0;
let _tmDraftParts = [];
let _tmDrawerBuka = false;

window.addEventListener("pointermove", e => {
  _tmMouseX = e.clientX;
  _tmMouseY = e.clientY;
});

const TOOL_PRESET_SCRIPTS = {
  ledak_target: [
    "if (hit && hit.point) {",
    "  ledak(hit.point, 9);",
    "} else {",
    "  const p = player.position.clone().addScaledVector(arah, 10);",
    "  ledak(p, 9);",
    "}"
  ].join("\n"),
  dash_maju: [
    "player.position.addScaledVector(arah, 7.5);",
    "bunyiSynth(520, 0.16, 'triangle', 0.08);"
  ].join("\n"),
  senter_toggle: [
    "toggleSenter();",
    "bunyiSynth(780, 0.08, 'sine', 0.05);"
  ].join("\n"),
  spawn_kursor: [
    "const pos = hit && hit.point",
    "  ? hit.point",
    "  : player.position.clone().addScaledVector(arah, 8);",
    "const b = taruhObjek('lantai', pos.x, pos.z, {",
    "  y: pos.y + 0.5, warna: tool.warna",
    "});",
    "if (b) bunyiSynth(640, 0.12, 'sine', 0.06);"
  ].join("\n")
};

function getKeyToolsPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (TM_STORAGE_PREFIX + pid) : TM_LEGACY_KEY;
}

function normalisasiTool(t) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: t.id || ("tool_" + Date.now() + "_" + acak),
    nama: t.nama || "Tool Baru",
    bentuk: t.bentuk || "pedang",
    warna: t.warna || "#38bdf8",
    warnaGagang: t.warnaGagang || "#334155",
    cooldown: Math.max(0.05, Number(t.cooldown) || 0.35),
    damage: Math.max(0, Number(t.damage) || 20),
    favorit: !!t.favorit,
    customParts: Array.isArray(t.customParts) ? t.customParts : [],
    script: t.script || ""
  };
}

function perbaruiLabelPartsTool() {
  const info = document.getElementById("tm-parts-info");
  if (!info) return;
  info.textContent = _tmDraftParts.length > 0
    ? "Model rakitan: " + _tmDraftParts.length + " blok"
    : "Model rakitan: 0 blok (pakai bentuk bawaan)";
}

function ambilModelDariEditMode() {
  const list = typeof objekTerpilihList !== "undefined"
    ? objekTerpilihList
    : [];
  if (list.length === 0) {
    alert("Pilih minimal 1 objek dulu di Edit Mode!");
    return;
  }
  const pusat = list[0].position;
  _tmDraftParts = list.map(m => ({
    jenis: m.userData.jenis || "lantai",
    dx: m.position.x - pusat.x,
    dy: m.position.y - pusat.y,
    dz: m.position.z - pusat.z,
    rx: m.rotation.x,
    ry: m.rotation.y,
    rz: m.rotation.z,
    sx: m.scale.x,
    sy: m.scale.y,
    sz: m.scale.z,
    warna: "#" + m.material.color.getHexString(),
    mat: m.userData.materialType || "plastic"
  }));
  perbaruiLabelPartsTool();
}

function simpanToolsPlot() {
  const bersih = daftarCustomTools.map(t => {
    const c = { ...t };
    delete c._fn;
    return c;
  });
  localStorage.setItem(getKeyToolsPlot(), JSON.stringify(bersih));
  renderDaftarToolUI();
  renderBackpackHotbar();
}

function muatToolsUntukPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  _lastTmPlotId = pid;
  lepasToolDiTangan();
  try {
    let raw = localStorage.getItem(getKeyToolsPlot(pid));
    if (raw === null && localStorage.getItem(TM_LEGACY_KEY)) {
      raw = localStorage.getItem(TM_LEGACY_KEY);
      localStorage.setItem(getKeyToolsPlot(pid), raw);
      localStorage.removeItem(TM_LEGACY_KEY);
    }
    const arr = raw ? JSON.parse(raw) : [];
    daftarCustomTools = arr.map(normalisasiTool);
  } catch (e) {
    daftarCustomTools = [];
  }
  renderDaftarToolUI();
  renderBackpackHotbar();
}
function bangunMeshTool3D(t) {
  if (Array.isArray(t.customParts) && t.customParts.length > 0) {
    const rakit = new THREE.Group();
    t.customParts.forEach(p => {
      const { geo, mat } = buatGeometriDanMaterial(p.jenis, p.warna);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(p.dx, p.dy, p.dz);
      m.rotation.set(p.rx, p.ry, p.rz);
      m.scale.set(p.sx, p.sy, p.sz);
      m.userData = { materialType: p.mat };
      if (typeof terapkanTipeMaterial === "function") {
        terapkanTipeMaterial(m, p.mat, p.warna);
      }
      rakit.add(m);
    });
    const box = new THREE.Box3().setFromObject(rakit);
    const ukuran = new THREE.Vector3();
    box.getSize(ukuran);
    const sisiMax = Math.max(0.01, ukuran.x, ukuran.y, ukuran.z);
    rakit.scale.setScalar(1.35 / sisiMax);
    return rakit;
  }

  const grup = new THREE.Group();
  const matGagang = new THREE.MeshStandardMaterial({
    color: t.warnaGagang || "#334155",
    roughness: 0.65
  });
  const matUtama = new THREE.MeshStandardMaterial({
    color: t.warna || "#38bdf8",
    metalness: 0.55,
    roughness: 0.25,
    emissive: t.bentuk === "senter" ? t.warna : "#000000",
    emissiveIntensity: t.bentuk === "senter" ? 0.5 : 0
  });

  const gagang = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10),
    matGagang
  );
  grup.add(gagang);

  if (t.bentuk === "pedang") {
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.07, 0.12),
      matGagang
    );
    guard.position.y = 0.24;
    const bilah = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 1.25, 0.04),
      matUtama
    );
    bilah.position.y = 0.88;
    grup.add(guard, bilah);
  } else if (t.bentuk === "tongkat") {
    const batang = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.35, 10),
      matGagang
    );
    batang.position.y = 0.55;
    const kristal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18),
      matUtama
    );
    kristal.position.y = 1.32;
    grup.add(batang, kristal);
  } else if (t.bentuk === "palu") {
    const kepala = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.28, 0.28),
      matUtama
    );
    kepala.position.y = 0.45;
    grup.add(kepala);
  } else if (t.bentuk === "pistol" || t.bentuk === "senter") {
    const laras = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.55),
      matUtama
    );
    laras.position.set(0, 0.22, -0.22);
    grup.add(laras);
  }
  return grup;
}

function lepasToolDiTangan() {
  if (meshToolDiTangan && meshToolDiTangan.parent) {
    meshToolDiTangan.parent.remove(meshToolDiTangan);
  }
  meshToolDiTangan = null;
  lampuSenterTool = null;
  toolDipakaiAktif = null;
}

function pakaiAtauLepasTool(id) {
  if (toolDipakaiAktif && toolDipakaiAktif.id === id) {
    lepasToolDiTangan();
    renderBackpackHotbar();
    return;
  }
  const t = daftarCustomTools.find(x => x.id === id);
  if (!t || typeof player === "undefined") return;
  lepasToolDiTangan();

  const mesh = bangunMeshTool3D(t);
  mesh.position.set(0.68, 0.15, -0.42);
  mesh.rotation.x = -0.35;
  player.add(mesh);
  meshToolDiTangan = mesh;
  toolDipakaiAktif = t;

  if (typeof bunyiSynth === "function") {
    bunyiSynth(540, 0.08, "triangle", 0.04);
  }
  renderBackpackHotbar();
}

function toggleSenterTool() {
  if (!meshToolDiTangan) return;
  if (!lampuSenterTool) {
    lampuSenterTool = new THREE.SpotLight(0xfffbeb, 2.4, 42, 0.48, 0.4);
    lampuSenterTool.position.set(0, 0.22, -0.45);
    const tgt = new THREE.Object3D();
    tgt.position.set(0, 0.1, -12);
    meshToolDiTangan.add(tgt);
    lampuSenterTool.target = tgt;
    meshToolDiTangan.add(lampuSenterTool);
    return;
  }
  lampuSenterTool.intensity = lampuSenterTool.intensity > 0 ? 0 : 2.4;
}

function gunakanToolAktif() {
  if (!toolDipakaiAktif) return;
  const now = performance.now();
  const siapPada = _tmCooldownMap[toolDipakaiAktif.id] || 0;
  if (now < siapPada) return;
  _tmCooldownMap[toolDipakaiAktif.id] =
    now + toolDipakaiAktif.cooldown * 1000;

  _tmSwingTimer = 0.16;

  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2(
    (_tmMouseX / window.innerWidth) * 2 - 1,
    -(_tmMouseY / window.innerHeight) * 2 + 1
  );
  let hit = null;
  if (typeof camera !== "undefined" && typeof semuaObjekKota !== "undefined") {
    ray.setFromCamera(ndc, camera);
    const listTarget = typeof ground !== "undefined"
      ? [...semuaObjekKota, ground]
      : semuaObjekKota;
    const kena = ray.intersectObjects(listTarget, false);
    if (kena.length > 0) hit = kena[0];
  }

  const yaw = typeof camYaw !== "undefined" ? camYaw : player.rotation.y;
  const arah = new THREE.Vector3(
    -Math.sin(yaw),
    0,
    -Math.cos(yaw)
  ).normalize();

  if (toolDipakaiAktif.script && toolDipakaiAktif.script.trim()) {
    try {
      if (!toolDipakaiAktif._fn) {
        toolDipakaiAktif._fn = new Function(
          "tool", "player", "scene", "arah", "hit", "globalVars",
          "sceneVars", "taruhObjek", "ledak", "bunyiSynth",
          "toggleSenter", toolDipakaiAktif.script
        );
      }
      const fnLedak = (pos = player.position, r = 8) => {
        if (typeof buatLedakan === "function") buatLedakan(pos, r);
      };
      toolDipakaiAktif._fn(
        toolDipakaiAktif,
        player,
        typeof scene !== "undefined" ? scene : null,
        arah,
        hit,
        typeof globalVars !== "undefined" ? globalVars : {},
        typeof sceneVars !== "undefined" ? sceneVars : {},
        typeof taruhObjek === "function" ? taruhObjek : () => null,
        fnLedak,
        typeof bunyiSynth === "function" ? bunyiSynth : () => {},
        toggleSenterTool
      );
    } catch (err) {
      console.warn("Tool Script Error:", err);
    }
  }
}
function pasangDragResizeToolPanel(panel, head, body, btnMin, btnMax) {
  let drag = false, sx = 0, sy = 0, ol = 0, ot = 0;
  let saved = null;

  head.style.cursor = "grab";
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
    const nx = Math.max(0, Math.min(window.innerWidth - 90, ol + e.clientX - sx));
    const ny = Math.max(0, Math.min(window.innerHeight - 40, ot + e.clientY - sy));
    panel.style.left = nx + "px";
    panel.style.top = ny + "px";
  });
  window.addEventListener("mouseup", () => {
    drag = false;
  });

  btnMin.onclick = () => {
    const mini = body.style.display === "none";
    body.style.display = mini ? "block" : "none";
    panel.style.height = mini ? "auto" : "40px";
    panel.style.resize = mini ? "both" : "none";
  };

  btnMax.onclick = () => {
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

function buatPanelToolMaker() {
  if (document.getElementById("tool-maker-modal")) return;
  const panel = document.createElement("div");
  panel.id = "tool-maker-modal";
  panel.style.cssText = [
    "position:fixed;top:56px;right:18px;width:390px;min-width:260px;",
    "min-height:140px;max-width:95vw;max-height:90vh;resize:both;",
    "overflow:auto;background:#0f172a;border:1px solid #f59e0b;",
    "border-radius:14px;box-shadow:0 18px 42px rgba(0,0,0,0.82);",
    "display:none;z-index:5750;color:#f1f5f9;font-size:0.8em;"
  ].join("");

  const html = [
    "<div id='tm-head' style='display:flex;justify-content:space-between;",
    "align-items:center;padding:8px 11px;background:#1e293b;'>",
    "<b style='color:#fbbf24;'>TOOL STUDIO PRO (T)</b>",
    "<div style='display:flex;gap:4px;'>",
    "<button id='tm-min' style='width:auto;margin:0;padding:2px 7px;'>_</button>",
    "<button id='tm-max' style='width:auto;margin:0;padding:2px 7px;'>[]</button>",
    "<button class='btn-merah' onclick='toggleModalToolMaker()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div></div>",
    "<div id='tm-body' style='padding:11px;display:grid;gap:6px;'>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;gap:5px;'>",
    "<input type='text' id='tm-nama' placeholder='Nama Tool'>",
    "<select id='tm-bentuk'>",
    "<option value='pedang'>Cadangan: Pedang</option>",
    "<option value='tongkat'>Cadangan: Tongkat</option>",
    "<option value='palu'>Cadangan: Palu</option>",
    "<option value='pistol'>Cadangan: Blaster</option>",
    "<option value='senter'>Cadangan: Senter</option></select></div>",
    "<button type='button' onclick='ambilModelDariEditMode()'",
    " style='margin:0;padding:5px 8px;background:#0284c7;'>",
    "Ambil Model dari Seleksi Edit Mode</button>",
    "<small id='tm-parts-info' style='color:#94a3b8;'>",
    "Model rakitan: 0 blok (pakai bentuk bawaan)</small>",
    "<div style='display:grid;grid-template-columns:repeat(4,1fr);gap:4px;'>",
    "<div><label>Utama</label>",
    "<input type='color' id='tm-warna' value='#38bdf8'></div>",
    "<div><label>Gagang</label>",
    "<input type='color' id='tm-gagang' value='#334155'></div>",
    "<div><label>CD (s)</label>",
    "<input type='number' id='tm-cd' step='0.05' value='0.35'></div>",
    "<div><label>DMG</label>",
    "<input type='number' id='tm-dmg' value='20'></div></div>",
    "<div style='display:flex;gap:4px;flex-wrap:wrap;'>",
    "<button type='button' onclick=\"pakaiPresetTool('ledak_target')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Ledak</button>",
    "<button type='button' onclick=\"pakaiPresetTool('dash_maju')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Dash</button>",
    "<button type='button' onclick=\"pakaiPresetTool('senter_toggle')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Senter</button>",
    "<button type='button' onclick=\"pakaiPresetTool('spawn_kursor')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Spawn</button></div>",
    "<textarea id='tm-script' rows='4'",
    " placeholder='// Script JS saat klik kiri'",
    " style='width:100%;background:#090d16;color:#4ade80;",
    "border:1px solid #f59e0b;border-radius:6px;padding:6px;",
    "font-family:monospace;'></textarea>",
    "<div style='display:flex;gap:5px;'>",
    "<button id='tm-save-btn' class='btn-hijau'",
    " onclick='simpanAtauBuatTool()'>Simpan Tool</button>",
    "<button id='tm-cancel-btn' onclick='resetFormTool()'",
    " style='display:none;width:auto;'>Batal</button></div>",
    "<div id='tm-list' style='display:grid;gap:4px;margin-top:4px;'></div>",
    "</div>"
  ];
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);
  pasangDragResizeToolPanel(
    panel,
    document.getElementById("tm-head"),
    document.getElementById("tm-body"),
    document.getElementById("tm-min"),
    document.getElementById("tm-max")
  );
}
function toggleDrawerBackpack() {
  _tmDrawerBuka = !_tmDrawerBuka;
  renderBackpackHotbar();
}

function getDaftarToolUrut() {
  return [...daftarCustomTools].sort(
    (a, b) => Number(b.favorit) - Number(a.favorit)
  );
}

function toggleModalToolMaker() {
  const modal = document.getElementById("tool-maker-modal");
  if (!modal) return;
  const buka = modal.style.display === "none";
  modal.style.display = buka ? "block" : "none";
  if (buka) {
    perbaruiLabelPartsTool();
    renderDaftarToolUI();
  }
}

function pakaiPresetTool(nama) {
  const el = document.getElementById("tm-script");
  if (el) el.value = TOOL_PRESET_SCRIPTS[nama] || "";
}

function editToolById(id) {
  const t = daftarCustomTools.find(x => x.id === id);
  if (!t) return;
  toolSedangDieditId = id;
  _tmDraftParts = [...(t.customParts || [])];
  document.getElementById("tm-nama").value = t.nama;
  document.getElementById("tm-bentuk").value = t.bentuk;
  document.getElementById("tm-warna").value = t.warna;
  document.getElementById("tm-gagang").value = t.warnaGagang;
  document.getElementById("tm-cd").value = t.cooldown;
  document.getElementById("tm-dmg").value = t.damage;
  document.getElementById("tm-script").value = t.script;
  document.getElementById("tm-save-btn").textContent = "Update Tool";
  document.getElementById("tm-cancel-btn").style.display = "block";
  perbaruiLabelPartsTool();
}

function resetFormTool() {
  toolSedangDieditId = null;
  _tmDraftParts = [];
  document.getElementById("tm-nama").value = "";
  document.getElementById("tm-script").value = "";
  document.getElementById("tm-save-btn").textContent = "Simpan Tool";
  document.getElementById("tm-cancel-btn").style.display = "none";
  perbaruiLabelPartsTool();
}

function simpanAtauBuatTool() {
  const data = normalisasiTool({
    id: toolSedangDieditId || undefined,
    nama: document.getElementById("tm-nama").value.trim() || "Tool",
    bentuk: document.getElementById("tm-bentuk").value,
    warna: document.getElementById("tm-warna").value,
    warnaGagang: document.getElementById("tm-gagang").value,
    cooldown: document.getElementById("tm-cd").value,
    damage: document.getElementById("tm-dmg").value,
    customParts: _tmDraftParts,
    script: document.getElementById("tm-script").value
  });

  if (toolSedangDieditId) {
    const idx = daftarCustomTools.findIndex(
      x => x.id === toolSedangDieditId
    );
    if (idx > -1) {
      data.favorit = daftarCustomTools[idx].favorit;
      daftarCustomTools[idx] = data;
    }
    resetFormTool();
  } else {
    daftarCustomTools.push(data);
    _tmDraftParts = [];
    perbaruiLabelPartsTool();
  }
  simpanToolsPlot();
}

function hapusToolById(id) {
  if (toolDipakaiAktif && toolDipakaiAktif.id === id) {
    lepasToolDiTangan();
  }
  daftarCustomTools = daftarCustomTools.filter(x => x.id !== id);
  if (toolSedangDieditId === id) resetFormTool();
  simpanToolsPlot();
}

function toggleFavoritTool(id, ev) {
  if (ev) ev.stopPropagation();
  const t = daftarCustomTools.find(x => x.id === id);
  if (!t) return;
  t.favorit = !t.favorit;
  simpanToolsPlot();
}

function renderDaftarToolUI() {
  const list = document.getElementById("tm-list");
  if (!list) return;
  if (daftarCustomTools.length === 0) {
    list.innerHTML = "<div style='color:#94a3b8;'>Belum ada tool.</div>";
    return;
  }
  list.innerHTML = daftarCustomTools.map(t => {
    const tag = t.customParts.length > 0
      ? t.customParts.length + " blok"
      : t.bentuk;
    return [
      "<div style='display:flex;justify-content:space-between;",
      "align-items:center;background:#1e293b;padding:5px 8px;",
      "border-radius:7px;gap:5px;'>",
      `<span><b>${t.nama}</b> [${tag}]</span>`,
      "<div style='display:flex;gap:3px;'>",
      `<button onclick="editToolById('${t.id}')"`,
      " style='width:auto;margin:0;padding:2px 6px;'>Edit</button>",
      `<button class='btn-merah' onclick="hapusToolById('${t.id}')"`,
      " style='width:auto;margin:0;padding:2px 6px;'>X</button>",
      "</div></div>"
    ].join("");
  }).join("");
}
function renderBackpackHotbar() {
  let bar = document.getElementById("tm-backpack-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "tm-backpack-bar";
    bar.style.cssText = [
      "position:fixed;bottom:10px;left:50%;",
      "transform:translateX(-50%);display:flex;",
      "align-items:center;gap:5px;padding:6px;",
      "border-radius:10px;z-index:520;",
      "background:rgba(15,23,42,0.88);",
      "border:1px solid #475569;",
      "box-shadow:0 10px 26px rgba(0,0,0,0.65);"
    ].join("");
    document.body.appendChild(bar);
  }

  let drawer = document.getElementById("tm-backpack-drawer");
  if (!drawer) {
    drawer = document.createElement("div");
    drawer.id = "tm-backpack-drawer";
    drawer.style.cssText = [
      "position:fixed;bottom:78px;left:50%;",
      "transform:translateX(-50%);width:420px;",
      "max-width:92vw;max-height:240px;overflow-y:auto;",
      "padding:10px;border-radius:12px;z-index:521;",
      "background:rgba(15,23,42,0.95);",
      "border:1px solid #64748b;display:none;",
      "box-shadow:0 14px 34px rgba(0,0,0,0.75);"
    ].join("");
    document.body.appendChild(drawer);
  }

  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (devOn) {
    bar.style.display = "none";
    drawer.style.display = "none";
    return;
  }

  bar.style.display = "flex";
  bar.innerHTML = "";

  const btnTas = document.createElement("button");
  btnTas.title = "Backpack (" + daftarCustomTools.length + ")";
  btnTas.style.cssText = [
    "position:relative;width:52px;height:52px;",
    "margin:0;padding:0;border-radius:8px;",
    "display:flex;align-items:center;justify-content:center;",
    "color:#f8fafc;",
    "background:" + (_tmDrawerBuka ? "#0284c7" : "#1e293b"),
    "border:1px solid #64748b;"
  ].join(";");
  btnTas.innerHTML = [
    "<svg width='24' height='24' viewBox='0 0 24 24' fill='none'",
    " stroke='currentColor' stroke-width='2'",
    " stroke-linecap='round' stroke-linejoin='round'>",
    "<path d='M9 6V5a3 3 0 0 1 6 0v1'/>",
    "<rect x='4' y='6' width='16' height='15' rx='4'/>",
    "<path d='M8 13h8v4H8z'/>",
    "</svg>"
  ].join("");

  const badgeTas = document.createElement("span");
  badgeTas.textContent = String(daftarCustomTools.length);
  badgeTas.style.cssText = [
    "position:absolute;top:2px;right:4px;",
    "font-size:0.65em;font-weight:700;color:#94a3b8;"
  ].join("");
  btnTas.appendChild(badgeTas);
  btnTas.onclick = toggleDrawerBackpack;
  bar.appendChild(btnTas);

  const urut = getDaftarToolUrut();
  urut.slice(0, 9).forEach((t, idx) => {
    const aktif = toolDipakaiAktif && toolDipakaiAktif.id === t.id;
    const slot = document.createElement("button");
    slot.style.cssText = [
      "position:relative;width:56px;height:52px;",
      "margin:0;padding:4px;border-radius:8px;",
      "font-size:0.68em;color:#f8fafc;",
      "overflow:hidden;text-overflow:ellipsis;",
      "background:" + (aktif ? "#0369a1" : "#1e293b"),
      "border:2px solid " + (aktif ? "#f8fafc" : t.warna)
    ].join(";");

    const no = document.createElement("span");
    no.textContent = String(idx + 1);
    no.style.cssText = [
      "position:absolute;top:2px;left:4px;",
      "font-size:0.78em;color:#94a3b8;"
    ].join("");

    const nm = document.createElement("span");
    nm.textContent = t.nama.slice(0, 7);
    nm.style.cssText = "display:block;margin-top:8px;";

    slot.append(no, nm);
    slot.onclick = () => pakaiAtauLepasTool(t.id);
    bar.appendChild(slot);
  });

  if (!_tmDrawerBuka) {
    drawer.style.display = "none";
    return;
  }

  drawer.style.display = "block";
  drawer.innerHTML = "";

  const cari = document.createElement("input");
  cari.type = "text";
  cari.placeholder = "Cari tool di Backpack...";
  cari.value = _tmFilterBackpack;
  cari.style.cssText = [
    "width:100%;margin:0 0 8px 0;padding:5px 8px;",
    "background:#090d16;color:#f8fafc;",
    "border:1px solid #334155;border-radius:6px;"
  ].join("");
  cari.oninput = e => {
    _tmFilterBackpack = e.target.value;
    renderBackpackHotbar();
  };
  drawer.appendChild(cari);

  const grid = document.createElement("div");
  grid.style.cssText = [
    "display:grid;",
    "grid-template-columns:repeat(auto-fill,minmax(92px,1fr));",
    "gap:6px;"
  ].join("");

  const hasil = urut.filter(t =>
    !_tmFilterBackpack ||
    t.nama.toLowerCase().includes(_tmFilterBackpack.toLowerCase())
  );

  hasil.forEach(t => {
    const aktif = toolDipakaiAktif && toolDipakaiAktif.id === t.id;
    const kartu = document.createElement("button");
    kartu.style.cssText = [
      "margin:0;padding:7px 6px;border-radius:8px;",
      "font-size:0.72em;color:#f8fafc;",
      "display:flex;justify-content:space-between;",
      "align-items:center;gap:4px;",
      "background:" + (aktif ? "#0369a1" : "#1e293b"),
      "border:1px solid " + t.warna
    ].join(";");

    const label = document.createElement("span");
    label.textContent = t.nama;

    const pin = document.createElement("span");
    pin.textContent = t.favorit ? "*" : "+";
    pin.style.color = t.favorit ? "#facc15" : "#64748b";
    pin.onclick = ev => toggleFavoritTool(t.id, ev);

    kartu.append(label, pin);
    kartu.onclick = () => pakaiAtauLepasTool(t.id);
    grid.appendChild(kartu);
  });

  drawer.appendChild(grid);
}

window.addEventListener("mousedown", e => {
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (devOn || e.button !== 0 || e.target.tagName !== "CANVAS") return;
  if (toolDipakaiAktif) gunakanToolAktif();
});

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (e.code === "KeyT") toggleModalToolMaker();
  if (devOn) return;
  if (e.code === "Backquote") toggleDrawerBackpack();
  if (e.key === "0" && toolDipakaiAktif) {
    lepasToolDiTangan();
    renderBackpackHotbar();
  }
  if (e.key >= "1" && e.key <= "9") {
    const target = getDaftarToolUrut()[Number(e.key) - 1];
    if (target) pakaiAtauLepasTool(target.id);
  }
});

function initToolMakerPro() {
  const editBox = document.getElementById("box-generator");
  if (editBox && !document.getElementById("btn-buka-toolmaker")) {
    const body = editBox.querySelector(".panel-body") || editBox;
    const btn = document.createElement("button");
    btn.id = "btn-buka-toolmaker";
    btn.textContent = "Tool Studio Pro (T)";
    btn.style.cssText =
      "background:#d97706;color:#fff;border:none;margin-top:6px;";
    btn.onclick = toggleModalToolMaker;
    body.appendChild(btn);
  }
  buatPanelToolMaker();
  muatToolsUntukPlot();

  let lastMs = performance.now();
  let _lastTmDevState = typeof modeDev !== "undefined" && modeDev;
  function tickTool() {
    requestAnimationFrame(tickTool);
    const now = performance.now();
    const dt = Math.min(0.05, (now - lastMs) / 1000);
    lastMs = now;
    const devOn = typeof modeDev !== "undefined" && modeDev;
    if (devOn !== _lastTmDevState) {
      _lastTmDevState = devOn;
      renderBackpackHotbar();
    }
    const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
    if (pid !== _lastTmPlotId) muatToolsUntukPlot(pid);
    if (_tmSwingTimer > 0 && meshToolDiTangan) {
      _tmSwingTimer = Math.max(0, _tmSwingTimer - dt);
      meshToolDiTangan.rotation.z =
        Math.sin((_tmSwingTimer / 0.16) * Math.PI) * 0.65;
    }
  }
  tickTool();
}

initToolMakerPro();
