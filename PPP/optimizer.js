const OPT_STORAGE_KEY = "GTA_SANDBOX_OPTIMIZER_V2";

const PRESET_OPTIMIZER = {
  ultra: {
    dpr: 2.0,
    shadow: true,
    cullDist: 260,
    shadowDist: 95,
    fogDensity: 0.0042,
    freezeStatic: false
  },
  seimbang: {
    dpr: 1.5,
    shadow: true,
    cullDist: 165,
    shadowDist: 55,
    fogDensity: 0.0056,
    freezeStatic: true
  },
  ringan: {
    dpr: 1.0,
    shadow: false,
    cullDist: 110,
    shadowDist: 0,
    fogDensity: 0.0078,
    freezeStatic: true
  },
  kentang: {
    dpr: 0.75,
    shadow: false,
    cullDist: 72,
    shadowDist: 0,
    fogDensity: 0.0115,
    freezeStatic: true
  }
};

let cfgOptimizer = {
  preset: "seimbang",
  autoFps: true,
  targetFps: 45,
  cullAktif: true,
  hudTampil: false
};

let _optFrameCount = 0;
let _optLastSampleMs = performance.now();
let _optFpsSaatIni = 60;
let _optMsFrame = 16.6;
let _optObjekTampil = 0;
let _optObjekCull = 0;
let _optCooldownAuto = 0;
let _optTickCull = 0;

function muatConfigOptimizer() {
  try {
    const raw = localStorage.getItem(OPT_STORAGE_KEY);
    if (raw) {
      Object.assign(cfgOptimizer, JSON.parse(raw));
    }
  } catch (e) {}
}

function simpanConfigOptimizer() {
  try {
    localStorage.setItem(
      OPT_STORAGE_KEY,
      JSON.stringify(cfgOptimizer)
    );
  } catch (e) {}
}

function ambilSpekOptimizer() {
  return PRESET_OPTIMIZER[cfgOptimizer.preset] ||
    PRESET_OPTIMIZER.seimbang;
}

function terapkanPresetOptimizer(namaPreset, simpan = true) {
  if (!PRESET_OPTIMIZER[namaPreset]) return;
  cfgOptimizer.preset = namaPreset;
  const spek = ambilSpekOptimizer();

  if (typeof renderer !== "undefined" && renderer) {
    const dprMax = Math.min(
      spek.dpr,
      window.devicePixelRatio || 1
    );
    renderer.setPixelRatio(Math.max(0.65, dprMax));
    if (renderer.shadowMap) {
      renderer.shadowMap.enabled = !!spek.shadow;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  if (typeof matahari !== "undefined" && matahari) {
    matahari.castShadow = !!spek.shadow;
  }

  if (typeof scene !== "undefined" && scene && scene.fog) {
    if (scene.fog.density !== undefined) {
      scene.fog.density = spek.fogDensity;
    }
  }

  if (simpan) simpanConfigOptimizer();
  sinkronTampilanPanelOptimizer();
}
function updateCullingDanLodOptimizer() {
  if (typeof semuaObjekKota === "undefined") return;
  if (typeof camera === "undefined" || !camera) return;

  const spek = ambilSpekOptimizer();
  const devOn = typeof modeDev !== "undefined" && modeDev;
  const cx = camera.position.x;
  const cy = camera.position.y;
  const cz = camera.position.z;
  const cullSq = spek.cullDist * spek.cullDist;
  const shdSq = spek.shadowDist * spek.shadowDist;

  let tampil = 0;
  let terCull = 0;

  semuaObjekKota.forEach(m => {
    if (!m || !m.position) return;

    if (devOn || !cfgOptimizer.cullAktif) {
      if (m.userData._culledByOpt) {
        m.visible = true;
        m.userData._culledByOpt = false;
      }
      tampil++;
      return;
    }

    const dx = m.position.x - cx;
    const dy = m.position.y - cy;
    const dz = m.position.z - cz;
    const distSq = dx * dx + dy * dy + dz * dz;

    const wajibAktif =
      m.userData.jenis === "portal" ||
      m.userData.jenis === "checkpoint" ||
      !!m.userData.customScript;

    if (!wajibAktif && distSq > cullSq) {
      if (m.visible) {
        m.visible = false;
        m.userData._culledByOpt = true;
      }
      terCull++;
      return;
    }

    if (m.userData._culledByOpt) {
      m.visible = true;
      m.userData._culledByOpt = false;
    }
    tampil++;

    const mauBayangan =
      spek.shadow &&
      m.userData.shadow !== false &&
      distSq <= shdSq;
    if (m.castShadow !== mauBayangan) {
      m.castShadow = mauBayangan;
    }

    const statis =
      spek.freezeStatic &&
      !!m.userData.anchored &&
      !m.userData.customScript &&
      m.userData.jenis !== "auto_door" &&
      m.userData.jenis !== "spinner_motor" &&
      m.userData.jenis !== "wind_fan";

    if (statis) {
      if (m.matrixAutoUpdate) {
        m.updateMatrix();
        m.matrixAutoUpdate = false;
      }
    } else if (!m.matrixAutoUpdate) {
      m.matrixAutoUpdate = true;
    }
  });

  _optObjekTampil = tampil;
  _optObjekCull = terCull;
}

function bersihkanMemoriOptimizer() {
  if (typeof daftarApiJet !== "undefined") {
    while (daftarApiJet.length > 24) {
      const item = daftarApiJet.shift();
      if (item && item.mesh && typeof scene !== "undefined") {
        scene.remove(item.mesh);
      }
    }
  }
  if (typeof daftarLedakan !== "undefined") {
    while (daftarLedakan.length > 32) {
      const item = daftarLedakan.shift();
      if (item && item.mesh && typeof scene !== "undefined") {
        scene.remove(item.mesh);
      }
    }
  }
  if (typeof renderer !== "undefined" && renderer.renderLists) {
    renderer.renderLists.dispose();
  }
  if (typeof status === "undefined") {
    const st = document.getElementById("status");
    if (st) st.innerText = "Memori render dibersihkan";
  }
  sinkronTampilanPanelOptimizer();
}
function buatPanelOptimizer() {
  if (document.getElementById("opt-pro-panel")) return;

  const panel = document.createElement("div");
  panel.id = "opt-pro-panel";
  panel.style.cssText = [
    "position:fixed;top:14px;left:14px;width:270px;",
    "background:rgba(15,23,42,0.94);",
    "border:1px solid #22c55e;border-radius:12px;",
    "color:#f1f5f9;font-size:0.78em;z-index:5800;",
    "box-shadow:0 12px 30px rgba(0,0,0,0.65);",
    "display:none;overflow:hidden;"
  ].join("");

  const html = [
    "<div id='opt-head' style='display:flex;",
    "justify-content:space-between;align-items:center;",
    "padding:7px 10px;background:#1e293b;cursor:grab;'>",
    "<b style='color:#4ade80;'>OPTIMIZER PRO (F8)</b>",
    "<button onclick='togglePanelOptimizer()'",
    " style='width:auto;margin:0;padding:1px 7px;'>X</button>",
    "</div>",
    "<div style='padding:9px;display:grid;gap:6px;'>",
    "<div id='opt-stats' style='font-family:monospace;",
    "background:#090d16;padding:6px;border-radius:6px;",
    "color:#86efac;'>FPS: 60 | 16.6 ms</div>",
    "<select id='opt-preset'",
    " onchange='terapkanPresetOptimizer(this.value)'>",
    "<option value='ultra'>Preset: Ultra</option>",
    "<option value='seimbang'>Preset: Seimbang</option>",
    "<option value='ringan'>Preset: Ringan</option>",
    "<option value='kentang'>Preset: Kentang</option>",
    "</select>",
    "<label style='display:flex;gap:6px;align-items:center;'>",
    "<input type='checkbox' id='opt-autofps'",
    " onchange='ubahOpsiOptimizer()'>",
    "<span>Auto-FPS Governor</span></label>",
    "<label style='display:flex;gap:6px;align-items:center;'>",
    "<input type='checkbox' id='opt-cull'",
    " onchange='ubahOpsiOptimizer()'>",
    "<span>Smart Culling & LOD</span></label>",
    "<button onclick='bersihkanMemoriOptimizer()'",
    " style='margin:0;padding:5px;background:#0f766e;'>",
    "Bersihkan Memori GPU</button></div>"
  ];
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);

  let drag = false, sx = 0, sy = 0, ol = 0, ot = 0;
  const head = document.getElementById("opt-head");
  head.addEventListener("mousedown", e => {
    if (e.target.tagName === "BUTTON") return;
    drag = true;
    const r = panel.getBoundingClientRect();
    sx = e.clientX;
    sy = e.clientY;
    ol = r.left;
    ot = r.top;
  });
  window.addEventListener("mousemove", e => {
    if (!drag) return;
    const nx = Math.max(0, ol + e.clientX - sx);
    const ny = Math.max(0, ot + e.clientY - sy);
    panel.style.left = nx + "px";
    panel.style.top = ny + "px";
  });
  window.addEventListener("mouseup", () => {
    drag = false;
  });
}

function ubahOpsiOptimizer() {
  const cbAuto = document.getElementById("opt-autofps");
  const cbCull = document.getElementById("opt-cull");
  if (cbAuto) cfgOptimizer.autoFps = cbAuto.checked;
  if (cbCull) cfgOptimizer.cullAktif = cbCull.checked;
  simpanConfigOptimizer();
  updateCullingDanLodOptimizer();
}

function sinkronTampilanPanelOptimizer() {
  const sel = document.getElementById("opt-preset");
  const cbAuto = document.getElementById("opt-autofps");
  const cbCull = document.getElementById("opt-cull");
  if (sel) sel.value = cfgOptimizer.preset;
  if (cbAuto) cbAuto.checked = !!cfgOptimizer.autoFps;
  if (cbCull) cbCull.checked = !!cfgOptimizer.cullAktif;

  const statEl = document.getElementById("opt-stats");
  if (!statEl) return;
  const info = typeof renderer !== "undefined" && renderer.info
    ? renderer.info
    : null;
  const calls = info && info.render ? info.render.calls : 0;
  const geo = info && info.memory ? info.memory.geometries : 0;
  statEl.textContent =
    "FPS: " + Math.round(_optFpsSaatIni) +
    " | " + _optMsFrame.toFixed(1) + " ms\n" +
    "Tampil: " + _optObjekTampil +
    " | Cull: " + _optObjekCull + "\n" +
    "Draw: " + calls + " | Geo: " + geo;
}

function togglePanelOptimizer() {
  const panel = document.getElementById("opt-pro-panel");
  if (!panel) return;
  const buka = panel.style.display === "none";
  cfgOptimizer.hudTampil = buka;
  panel.style.display = buka ? "block" : "none";
  simpanConfigOptimizer();
  if (buka) sinkronTampilanPanelOptimizer();
}

function jalankanAutoGovernorOptimizer() {
  if (!cfgOptimizer.autoFps) return;
  if (_optCooldownAuto > 0) {
    _optCooldownAuto--;
    return;
  }
  const urutan = ["ultra", "seimbang", "ringan", "kentang"];
  const idx = urutan.indexOf(cfgOptimizer.preset);
  if (idx < 0) return;

  if (_optFpsSaatIni < cfgOptimizer.targetFps - 10 && idx < 3) {
    terapkanPresetOptimizer(urutan[idx + 1], false);
    _optCooldownAuto = 4;
  } else if (_optFpsSaatIni > cfgOptimizer.targetFps + 12 && idx > 0) {
    terapkanPresetOptimizer(urutan[idx - 1], false);
    _optCooldownAuto = 6;
  }
}

function loopOptimizerPro() {
  requestAnimationFrame(loopOptimizerPro);
  if (document.hidden) return;

  _optFrameCount++;
  _optTickCull++;
  if (_optTickCull % 10 === 0) {
    updateCullingDanLodOptimizer();
  }

  const now = performance.now();
  const selisih = now - _optLastSampleMs;
  if (selisih >= 800) {
    _optFpsSaatIni = (_optFrameCount * 1000) / selisih;
    _optMsFrame = selisih / Math.max(1, _optFrameCount);
    _optFrameCount = 0;
    _optLastSampleMs = now;
    jalankanAutoGovernorOptimizer();
    if (cfgOptimizer.hudTampil) {
      sinkronTampilanPanelOptimizer();
    }
  }
}

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "F8") {
    e.preventDefault();
    togglePanelOptimizer();
  }
});

function initOptimizerPro() {
  muatConfigOptimizer();
  buatPanelOptimizer();
  terapkanPresetOptimizer(cfgOptimizer.preset, false);
  const panel = document.getElementById("opt-pro-panel");
  if (panel && cfgOptimizer.hudTampil) {
    panel.style.display = "block";
  }
  loopOptimizerPro();
}

initOptimizerPro();
