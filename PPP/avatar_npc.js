const STORAGE_AVATAR_KEY = "GTA_SANDBOX_AVATAR_R6_V1";
const NPC_PLOT_PREFIX = "GTA_SANDBOX_NPCS_PLOT_";

let configAvatarPemain = {
  preset: "r6",
  kulit: "#facc15",
  baju: "#0284c7",
  celana: "#1e293b",
  topi: "none",
  kacamata: "none",
  punggung: "none"
};

let daftarNpcPlot = [];
let npcSedangDieditId = null;
let npcChatAktifId = null;
let npcChatBarisIdx = 0;
let npcBalasanAktif = "";
let _lastNpcPlotId = null;
let _lastNpcFrameMs = performance.now();
let _lastPlayerPos = new THREE.Vector3();

const NPC_PRESET_SCRIPT = {
  ikuti: [
    "if (jarak > 2.6 && jarak < 35) {",
    "  const dx = player.position.x - npc.mesh.position.x;",
    "  const dz = player.position.z - npc.mesh.position.z;",
    "  npc.mesh.rotation.y = Math.atan2(-dx, -dz);",
    "  npc.mesh.position.x += (dx / jarak) * 4.2 * dt;",
    "  npc.mesh.position.z += (dz / jarak) * 4.2 * dt;",
    "}"
  ].join("\n"),
  hantu: [
    "const melayang = Math.sin(waktu * 4.5) * 0.45;",
    "if (jarak < 40 && jarak > 1.8) {",
    "  const dx = player.position.x - npc.mesh.position.x;",
    "  const dz = player.position.z - npc.mesh.position.z;",
    "  npc.mesh.rotation.y = Math.atan2(-dx, -dz);",
    "  npc.mesh.position.x += (dx / jarak) * 5.2 * dt;",
    "  npc.mesh.position.z += (dz / jarak) * 5.2 * dt;",
    "}",
    "npc.mesh.position.y = player.position.y + 0.9 + melayang;",
    "if (jarak < 3.2) say('Jangan menoleh ke belakang...');"
  ].join("\n"),
  jaga_jarak: [
    "if (jarak < 5) {",
    "  const dx = npc.mesh.position.x - player.position.x;",
    "  const dz = npc.mesh.position.z - player.position.z;",
    "  npc.mesh.rotation.y = Math.atan2(-dx, -dz);",
    "  npc.mesh.position.x += (dx / Math.max(0.1, jarak)) * 3.8 * dt;",
    "  npc.mesh.position.z += (dz / Math.max(0.1, jarak)) * 3.8 * dt;",
    "}"
  ].join("\n")
};

function terapkanPresetKeCfg(namaPreset, cfgAsal) {
  const dasar = { ...cfgAsal, preset: namaPreset };
  if (namaPreset === "granny") {
    dasar.kulit = "#d6d3d1";
    dasar.baju = "#78716c";
    dasar.celana = "#44403c";
  } else if (namaPreset === "slender") {
    dasar.kulit = "#f8fafc";
    dasar.baju = "#090d16";
    dasar.celana = "#090d16";
  } else if (namaPreset === "jason") {
    dasar.kulit = "#cbd5e1";
    dasar.baju = "#1e3a2f";
    dasar.celana = "#1e293b";
  } else if (namaPreset === "ghost") {
    dasar.kulit = "#e0f2fe";
    dasar.baju = "#bae6fd";
    dasar.celana = "#7dd3fc";
  }
  return dasar;
}

function bangunRigR6(cfgInput) {
  const preset = (cfgInput && cfgInput.preset) || "r6";
  const cfg = terapkanPresetKeCfg(preset, cfgInput || {});
  const rig = new THREE.Group();
  const isGhost = preset === "ghost";

  const buatMat = (hex, rough) => new THREE.MeshStandardMaterial({
    color: hex,
    roughness: rough,
    transparent: isGhost,
    opacity: isGhost ? 0.58 : 1,
    emissive: isGhost ? 0x38bdf8 : 0x000000,
    emissiveIntensity: isGhost ? 0.45 : 0
  });

  const matKulit = buatMat(cfg.kulit || "#facc15", 0.5);
  const matBaju = buatMat(cfg.baju || "#0284c7", 0.6);
  const matCelana = buatMat(cfg.celana || "#1e293b", 0.7);

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.9, 0.48),
    matBaju
  );
  torso.position.y = 0.05;
  torso.castShadow = !isGhost;
  rig.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.52, 0.56),
    matKulit
  );
  head.castShadow = !isGhost;
  headGroup.add(head);

  if (preset !== "slender") {
    const mataGeo = new THREE.BoxGeometry(0.08, 0.1, 0.04);
    const mataMat = new THREE.MeshBasicMaterial({
      color: preset === "granny" ? 0xffffff : 0x090d16
    });
    const mataL = new THREE.Mesh(mataGeo, mataMat);
    mataL.position.set(-0.13, 0.04, -0.28);
    const mataR = new THREE.Mesh(mataGeo, mataMat);
    mataR.position.set(0.13, 0.04, -0.28);
    headGroup.add(mataL, mataR);
  }
  rig.add(headGroup);

  const armL = new THREE.Group();
  armL.position.set(-0.68, 0.45, 0);
  const meshArmL = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.88, 0.42),
    preset === "slender" ? matBaju : matKulit
  );
  meshArmL.position.y = -0.38;
  armL.add(meshArmL);
  rig.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.68, 0.45, 0);
  const meshArmR = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.88, 0.42),
    preset === "slender" ? matBaju : matKulit
  );
  meshArmR.position.y = -0.38;
  armR.add(meshArmR);
  rig.add(armR);

  const legL = new THREE.Group();
  legL.position.set(-0.24, -0.4, 0);
  const meshLegL = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.6, 0.44),
    matCelana
  );
  meshLegL.position.y = -0.3;
  legL.add(meshLegL);
  rig.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.24, -0.4, 0);
  const meshLegR = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.6, 0.44),
    matCelana
  );
  meshLegR.position.y = -0.3;
  legR.add(meshLegR);
  rig.add(legR);

  pasangDetailPresetKarakter(preset, headGroup, torso, meshArmR, rig);
  pasangCosmeticsKeRig(headGroup, torso, cfg);

  rig.userData.limbs = { headGroup, torso, armL, armR, legL, legR };
  return rig;
}
function pasangDetailPresetKarakter(preset, headGroup, torso, armR, rig) {
  if (preset === "slender") {
    rig.scale.set(0.84, 1.48, 0.84);
    const dasi = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.56, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    dasi.position.set(0, 0.05, -0.26);
    torso.add(dasi);
  } else if (preset === "granny") {
    rig.scale.set(0.95, 0.92, 0.95);
    const sanggul = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af })
    );
    sanggul.position.set(0, 0.24, 0.28);
    headGroup.add(sanggul);
    const tongkat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.04, 1.45, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    tongkat.position.set(0, -0.55, -0.32);
    tongkat.rotation.x = 0.25;
    armR.add(tongkat);
  } else if (preset === "jason") {
    rig.scale.set(1.12, 1.12, 1.12);
    const topeng = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.52, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    topeng.position.set(0, 0.02, -0.29);
    const tanda = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.14, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xdc2626 })
    );
    tanda.position.set(0, 0.14, -0.3);
    headGroup.add(topeng, tanda);
    const bilah = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.05, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.85,
        roughness: 0.2
      })
    );
    bilah.position.set(0, -0.45, -0.45);
    bilah.rotation.x = Math.PI / 2;
    armR.add(bilah);
  } else if (preset === "ghost") {
    const jubah = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 1.25, 12),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.42
      })
    );
    jubah.position.set(0, -0.35, 0);
    torso.add(jubah);
  }
}

function pasangCosmeticsKeRig(headGroup, torso, cfg) {
  if (cfg.topi === "cap") {
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.18, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xef4444 })
    );
    cap.position.set(0, 0.3, 0);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.06, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xdc2626 })
    );
    visor.position.set(0, 0.24, -0.38);
    headGroup.add(cap, visor);
  } else if (cfg.topi === "crown") {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.24, 0.22, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0x854d0e,
        metalness: 0.8
      })
    );
    crown.position.set(0, 0.35, 0);
    headGroup.add(crown);
  } else if (cfg.topi === "halo") {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.46, 0);
    headGroup.add(halo);
  } else if (cfg.topi === "wizard") {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0x6d28d9 })
    );
    brim.position.set(0, 0.27, 0);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.65, 16),
      new THREE.MeshStandardMaterial({ color: 0x7c3aed })
    );
    cone.position.set(0, 0.6, 0);
    headGroup.add(brim, cone);
  }

  if (cfg.kacamata === "shades") {
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.14, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0x090d16,
        metalness: 0.9,
        roughness: 0.1
      })
    );
    glass.position.set(0, 0.04, -0.27);
    headGroup.add(glass);
  } else if (cfg.kacamata === "cyber") {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.15, 0.14),
      new THREE.MeshStandardMaterial({
        color: 0x00ffcc,
        emissive: 0x00aa88
      })
    );
    visor.position.set(0, 0.04, -0.27);
    headGroup.add(visor);
  }

  if (cfg.punggung === "wings") {
    const matWing = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4
    });
    const wL = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.55, 0.08),
      matWing
    );
    wL.position.set(-0.55, 0.15, 0.32);
    wL.rotation.y = 0.35;
    const wR = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.55, 0.08),
      matWing
    );
    wR.position.set(0.55, 0.15, 0.32);
    wR.rotation.y = -0.35;
    torso.add(wL, wR);
  } else if (cfg.punggung === "jetpack_cos") {
    const tabL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
    );
    tabL.position.set(-0.2, 0.05, 0.34);
    const tabR = tabL.clone();
    tabR.position.x = 0.2;
    torso.add(tabL, tabR);
  } else if (cfg.punggung === "sword_back") {
    const bilah = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.35, 0.06),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xbe123c
      })
    );
    bilah.position.set(0, 0.1, 0.3);
    bilah.rotation.z = 0.55;
    torso.add(bilah);
  }
}

function terapkanAvatarKePlayer() {
  if (typeof player === "undefined") return;
  player.material.transparent = true;
  player.material.opacity = 0;
  player.castShadow = false;
  if (player.userData.rigR6) player.remove(player.userData.rigR6);
  const rigBaru = bangunRigR6(configAvatarPemain);
  player.add(rigBaru);
  player.userData.rigR6 = rigBaru;
  _lastPlayerPos.copy(player.position);
}

function simpanConfigAvatar() {
  localStorage.setItem(
    STORAGE_AVATAR_KEY,
    JSON.stringify(configAvatarPemain)
  );
  terapkanAvatarKePlayer();
}
function pasangKontrolJendelaPro(panel, headerEl, bodyEl, btnMin, btnMax) {
  let drag = false, sx = 0, sy = 0, ol = 0, ot = 0;
  let tersimpanUkuran = null;

  headerEl.style.cursor = "grab";
  headerEl.addEventListener("mousedown", e => {
    if (e.target.tagName === "BUTTON") return;
    drag = true;
    const r = panel.getBoundingClientRect();
    panel.style.transform = "none";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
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
    const mini = bodyEl.style.display === "none";
    bodyEl.style.display = mini ? "block" : "none";
    panel.style.height = mini ? "auto" : "42px";
    panel.style.resize = mini ? "both" : "none";
  };

  btnMax.onclick = () => {
    if (!tersimpanUkuran) {
      tersimpanUkuran = {
        w: panel.style.width,
        h: panel.style.height,
        l: panel.style.left,
        t: panel.style.top
      };
      bodyEl.style.display = "block";
      panel.style.left = "2vw";
      panel.style.top = "2vh";
      panel.style.width = "96vw";
      panel.style.height = "92vh";
    } else {
      panel.style.width = tersimpanUkuran.w;
      panel.style.height = tersimpanUkuran.h;
      panel.style.left = tersimpanUkuran.l;
      panel.style.top = tersimpanUkuran.t;
      tersimpanUkuran = null;
    }
  };
}

function buatUIAvatarDanNpc() {
  const hudBody = document.querySelector("#hud .panel-body");
  if (hudBody && !document.getElementById("btn-buka-avatar")) {
    const btnAv = document.createElement("button");
    btnAv.id = "btn-buka-avatar";
    btnAv.textContent = "Avatar & Cosmetics";
    btnAv.style.cssText = [
      "background:linear-gradient(135deg,#ec4899,#be185d);",
      "color:#fff;border:none;"
    ].join("");
    btnAv.onclick = toggleModalAvatar;
    hudBody.appendChild(btnAv);
  }

  const editBox = document.getElementById("box-generator");
  if (editBox && !document.getElementById("btn-buka-npc-maker")) {
    const body = editBox.querySelector(".panel-body") || editBox;
    const btnNpc = document.createElement("button");
    btnNpc.id = "btn-buka-npc-maker";
    btnNpc.textContent = "NPC Studio Pro (N)";
    btnNpc.style.cssText = [
      "background:linear-gradient(135deg,#14b8a6,#0f766e);",
      "color:#fff;border:none;margin-top:6px;"
    ].join("");
    btnNpc.onclick = toggleModalNpc;
    body.appendChild(btnNpc);
  }

  if (!document.getElementById("avatar-modal")) buatPanelAvatarPro();
  if (!document.getElementById("npc-modal")) buatPanelNpcPro();
}
function buatPanelAvatarPro() {
  const panel = document.createElement("div");
  panel.id = "avatar-modal";
  panel.style.cssText = [
    "position:fixed;top:60px;left:24px;width:420px;min-width:260px;",
    "min-height:140px;max-width:96vw;max-height:92vh;resize:both;",
    "overflow:auto;background:#0f172a;border:1px solid #ec4899;",
    "border-radius:14px;box-shadow:0 18px 45px rgba(0,0,0,0.8);",
    "display:none;z-index:5700;color:#f1f5f9;"
  ].join("");

  const html = [];
  html.push(
    "<div id='av-head' style='display:flex;justify-content:space-between;",
    "align-items:center;padding:8px 12px;background:#1e293b;'>",
    "<b style='color:#f472b6;font-size:0.9em;'>AVATAR & KARAKTER R6</b>",
    "<div style='display:flex;gap:4px;'>",
    "<button id='av-min' style='width:auto;margin:0;padding:2px 7px;'>_</button>",
    "<button id='av-max' style='width:auto;margin:0;padding:2px 7px;'>[]</button>",
    "<button class='btn-merah' onclick='toggleModalAvatar()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div></div>",
    "<div id='av-body' style='padding:12px;'>",
    "<label style='font-size:0.76em;color:#38bdf8;'>Preset Karakter:</label>",
    "<select id='av-preset' onchange='updateAvatarDariUI()'>",
    "<option value='r6'>R6 Standar</option>",
    "<option value='granny'>Granny</option>",
    "<option value='slender'>Slender</option>",
    "<option value='jason'>Jason</option>",
    "<option value='ghost'>Hantu Melayang</option></select>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:6px;margin:8px 0;'>",
    "<div><label style='font-size:0.72em;'>Kulit:</label>",
    "<input type='color' id='av-kulit' onchange='updateAvatarDariUI()'></div>",
    "<div><label style='font-size:0.72em;'>Baju:</label>",
    "<input type='color' id='av-baju' onchange='updateAvatarDariUI()'></div>",
    "<div><label style='font-size:0.72em;'>Celana:</label>",
    "<input type='color' id='av-celana' onchange='updateAvatarDariUI()'></div>",
    "</div>",
    "<label style='font-size:0.75em;'>Topi:</label>",
    "<select id='av-topi' onchange='updateAvatarDariUI()'>",
    "<option value='none'>None</option><option value='cap'>Cap</option>",
    "<option value='crown'>Crown</option><option value='halo'>Halo</option>",
    "<option value='wizard'>Wizard</option></select>",
    "<label style='font-size:0.75em;'>Kacamata:</label>",
    "<select id='av-kacamata' onchange='updateAvatarDariUI()'>",
    "<option value='none'>None</option><option value='shades'>Shades</option>",
    "<option value='cyber'>Cyber</option></select>",
    "<label style='font-size:0.75em;'>Punggung:</label>",
    "<select id='av-punggung' onchange='updateAvatarDariUI()'>",
    "<option value='none'>None</option><option value='wings'>Wings</option>",
    "<option value='jetpack_cos'>Jetpack</option>",
    "<option value='sword_back'>Sword</option></select></div>"
  );
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);
  pasangKontrolJendelaPro(
    panel,
    document.getElementById("av-head"),
    document.getElementById("av-body"),
    document.getElementById("av-min"),
    document.getElementById("av-max")
  );
}

function buatPanelNpcPro() {
  const panel = document.createElement("div");
  panel.id = "npc-modal";
  panel.style.cssText = [
    "position:fixed;top:52px;right:20px;width:500px;min-width:290px;",
    "min-height:180px;max-width:96vw;max-height:92vh;resize:both;",
    "overflow:auto;background:#0f172a;border:1px solid #14b8a6;",
    "border-radius:14px;box-shadow:0 18px 45px rgba(0,0,0,0.85);",
    "display:none;z-index:5700;color:#f1f5f9;"
  ].join("");

  const html = [];
  html.push(
    "<div id='npc-head' style='display:flex;justify-content:space-between;",
    "align-items:center;padding:8px 12px;background:#1e293b;'>",
    "<b style='color:#2dd4bf;font-size:0.9em;'>NPC STUDIO PRO (PER-PLOT)</b>",
    "<div style='display:flex;gap:4px;'>",
    "<button id='npc-min' style='width:auto;margin:0;padding:2px 7px;'>_</button>",
    "<button id='npc-max' style='width:auto;margin:0;padding:2px 7px;'>[]</button>",
    "<button class='btn-merah' onclick='toggleModalNpc()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div></div>",
    "<div id='npc-body' style='padding:12px;font-size:0.8em;'>",
    "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>",
    "<div><label>Nama NPC:</label>",
    "<input type='text' id='npc-nama' placeholder='Granny / Slender'></div>",
    "<div><label>Preset Karakter:</label>",
    "<select id='npc-preset'>",
    "<option value='r6'>R6 Standar</option>",
    "<option value='granny'>Granny</option>",
    "<option value='slender'>Slender</option>",
    "<option value='jason'>Jason</option>",
    "<option value='ghost'>Hantu Melayang</option></select></div></div>",
    "<label style='display:block;margin-top:5px;'>Mode Perilaku:</label>",
    "<select id='npc-perilaku'>",
    "<option value='diam'>Diam di Tempat</option>",
    "<option value='patroli'>Patroli Acak</option>",
    "<option value='follow'>Ikuti Pemain</option>",
    "<option value='ghost'>Hantu Mengejar (Melayang)</option>",
    "<option value='script'>Jalankan Script Custom</option></select>",
    "<label style='display:block;margin-top:5px;'>",
    "Dialog (&gt; Opsi | Balasan):</label>",
    "<textarea id='npc-dialog' rows='3'",
    " placeholder='Halo!\n> Ikut aku | Siap jalan!'",
    " style='width:100%;background:#090d16;color:#f8fafc;",
    "border:1px solid #14b8a6;border-radius:6px;padding:6px;'></textarea>",
    "<div style='display:flex;gap:4px;margin-top:5px;flex-wrap:wrap;'>",
    "<button type='button' onclick=\"isiPresetScriptNpc('ikuti')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Script Ikuti</button>",
    "<button type='button' onclick=\"isiPresetScriptNpc('hantu')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Script Hantu</button>",
    "<button type='button' onclick=\"isiPresetScriptNpc('jaga_jarak')\"",
    " style='width:auto;margin:0;padding:3px 7px;'>Jaga Jarak</button>",
    "</div>",
    "<textarea id='npc-script' rows='4'",
    " placeholder='// Script JS NPC (npc, player, jarak, dt, waktu, say)'",
    " style='width:100%;margin-top:4px;background:#090d16;color:#4ade80;",
    "border:1px solid #38bdf8;border-radius:6px;padding:6px;",
    "font-family:monospace;font-size:0.84em;'></textarea>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:5px;margin-top:6px;'>",
    "<div><label>Kulit:</label>",
    "<input type='color' id='npc-kulit' value='#facc15'></div>",
    "<div><label>Baju:</label>",
    "<input type='color' id='npc-baju' value='#ef4444'></div>",
    "<div><label>Celana:</label>",
    "<input type='color' id='npc-celana' value='#1e293b'></div></div>",
    "<div style='display:grid;grid-template-columns:repeat(3,1fr);",
    "gap:5px;margin-top:6px;'>",
    "<select id='npc-topi'><option value='none'>Topi: None</option>",
    "<option value='cap'>Cap</option><option value='crown'>Crown</option>",
    "<option value='halo'>Halo</option>",
    "<option value='wizard'>Wizard</option></select>",
    "<select id='npc-kacamata'><option value='none'>Mata: Polos</option>",
    "<option value='shades'>Shades</option>",
    "<option value='cyber'>Cyber</option></select>",
    "<select id='npc-punggung'><option value='none'>Punggung: None</option>",
    "<option value='wings'>Wings</option>",
    "<option value='jetpack_cos'>Jetpack</option>",
    "<option value='sword_back'>Sword</option></select></div>",
    "<div style='display:flex;gap:6px;margin-top:8px;'>",
    "<button id='btn-simpan-npc' class='btn-hijau'",
    " onclick='simpanAtauSpawnNpc()'>Spawn NPC Baru</button>",
    "<button id='btn-batal-edit-npc' onclick='resetFormNpc()'",
    " style='display:none;width:auto;'>Batal Edit</button></div>",
    "<div style='margin-top:10px;font-weight:bold;color:#38bdf8;'>",
    "Daftar NPC di Plot Ini:</div>",
    "<div id='npc-list-container' style='display:flex;",
    "flex-direction:column;gap:5px;margin-top:5px;'></div></div>"
  );
  panel.innerHTML = html.join("");
  document.body.appendChild(panel);
  pasangKontrolJendelaPro(
    panel,
    document.getElementById("npc-head"),
    document.getElementById("npc-body"),
    document.getElementById("npc-min"),
    document.getElementById("npc-max")
  );
}
function toggleModalAvatar() {
  const modal = document.getElementById("avatar-modal");
  if (!modal) return;
  const buka = modal.style.display === "none";
  if (buka) {
    document.getElementById("av-preset").value =
      configAvatarPemain.preset || "r6";
    document.getElementById("av-kulit").value = configAvatarPemain.kulit;
    document.getElementById("av-baju").value = configAvatarPemain.baju;
    document.getElementById("av-celana").value = configAvatarPemain.celana;
    document.getElementById("av-topi").value = configAvatarPemain.topi;
    document.getElementById("av-kacamata").value = configAvatarPemain.kacamata;
    document.getElementById("av-punggung").value = configAvatarPemain.punggung;
  }
  modal.style.display = buka ? "block" : "none";
}

function updateAvatarDariUI() {
  configAvatarPemain.preset = document.getElementById("av-preset").value;
  configAvatarPemain.kulit = document.getElementById("av-kulit").value;
  configAvatarPemain.baju = document.getElementById("av-baju").value;
  configAvatarPemain.celana = document.getElementById("av-celana").value;
  configAvatarPemain.topi = document.getElementById("av-topi").value;
  configAvatarPemain.kacamata = document.getElementById("av-kacamata").value;
  configAvatarPemain.punggung = document.getElementById("av-punggung").value;
  simpanConfigAvatar();
}

function isiPresetScriptNpc(kunci) {
  const el = document.getElementById("npc-script");
  if (el) el.value = NPC_PRESET_SCRIPT[kunci] || "";
  const sel = document.getElementById("npc-perilaku");
  if (sel) sel.value = "script";
}

function kompilasiScriptNpc(kode) {
  if (!kode || !kode.trim()) return null;
  return new Function(
    "npc", "rig", "player", "jarak", "dt", "waktu", "say",
    kode
  );
}

function getStorageKeyNpcPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  return pid ? (NPC_PLOT_PREFIX + pid) : null;
}

function bersihkanMeshNpcDiScene() {
  daftarNpcPlot.forEach(n => {
    if (n.mesh && typeof scene !== "undefined") scene.remove(n.mesh);
  });
  daftarNpcPlot = [];
}

function simpanDataNpcPlot() {
  const key = getStorageKeyNpcPlot();
  if (!key) return;
  const serial = daftarNpcPlot.map(n => ({
    id: n.id,
    nama: n.nama,
    perilaku: n.perilaku,
    dialog: n.dialog,
    script: n.script || "",
    x: n.mesh.position.x,
    y: n.mesh.position.y,
    z: n.mesh.position.z,
    ry: n.mesh.rotation.y,
    cfg: n.cfg
  }));
  localStorage.setItem(key, JSON.stringify(serial));
  renderDaftarNpcUI();
}

function muatDataNpcUntukPlot(idPlot) {
  const pid = idPlot ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  _lastNpcPlotId = pid;
  npcChatAktifId = null;
  npcBalasanAktif = "";
  bersihkanMeshNpcDiScene();
  if (!pid) {
    renderDaftarNpcUI();
    return;
  }
  try {
    const raw = localStorage.getItem(getStorageKeyNpcPlot(pid));
    if (raw) JSON.parse(raw).forEach(d => buatObjekNpcDiScene(d));
  } catch (e) {}
  renderDaftarNpcUI();
}

function buatObjekNpcDiScene(data) {
  const rig = bangunRigR6(data.cfg || {});
  rig.position.set(data.x || 0, data.y || 1.2, data.z || 0);
  rig.rotation.y = data.ry || 0;
  scene.add(rig);

  let fn = null;
  try { fn = kompilasiScriptNpc(data.script || ""); } catch (e) {}

  daftarNpcPlot.push({
    id: data.id,
    nama: data.nama,
    perilaku: data.perilaku || "diam",
    dialog: data.dialog || "",
    script: data.script || "",
    compiledFn: fn,
    pesanPaksa: "",
    cfg: data.cfg || { preset: "r6" },
    mesh: rig,
    arah: data.ry || 0,
    timer: 60
  });
}

function toggleModalNpc() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot terlebih dahulu!");
  }
  const modal = document.getElementById("npc-modal");
  if (!modal) return;
  const buka = modal.style.display === "none";
  if (buka) renderDaftarNpcUI();
  modal.style.display = buka ? "block" : "none";
}

function mulaiEditNpc(id) {
  const n = daftarNpcPlot.find(x => x.id === id);
  if (!n) return;
  npcSedangDieditId = id;
  document.getElementById("npc-nama").value = n.nama;
  document.getElementById("npc-preset").value =
    (n.cfg && n.cfg.preset) || "r6";
  document.getElementById("npc-perilaku").value = n.perilaku || "diam";
  document.getElementById("npc-dialog").value = n.dialog || "";
  document.getElementById("npc-script").value = n.script || "";
  document.getElementById("npc-kulit").value =
    (n.cfg && n.cfg.kulit) || "#facc15";
  document.getElementById("npc-baju").value =
    (n.cfg && n.cfg.baju) || "#ef4444";
  document.getElementById("npc-celana").value =
    (n.cfg && n.cfg.celana) || "#1e293b";
  document.getElementById("npc-topi").value =
    (n.cfg && n.cfg.topi) || "none";
  document.getElementById("npc-kacamata").value =
    (n.cfg && n.cfg.kacamata) || "none";
  document.getElementById("npc-punggung").value =
    (n.cfg && n.cfg.punggung) || "none";
  document.getElementById("btn-simpan-npc").textContent =
    "Simpan Perubahan NPC";
  document.getElementById("btn-batal-edit-npc").style.display = "block";
}

function resetFormNpc() {
  npcSedangDieditId = null;
  document.getElementById("npc-nama").value = "";
  document.getElementById("npc-dialog").value = "";
  document.getElementById("npc-script").value = "";
  document.getElementById("btn-simpan-npc").textContent = "Spawn NPC Baru";
  document.getElementById("btn-batal-edit-npc").style.display = "none";
}

function simpanAtauSpawnNpc() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) {
    return alert("Pilih Plot dulu!");
  }
  const nama = document.getElementById("npc-nama").value.trim() ||
    ("NPC #" + (daftarNpcPlot.length + 1));
  const perilaku = document.getElementById("npc-perilaku").value;
  const dialog = document.getElementById("npc-dialog").value.trim();
  const script = document.getElementById("npc-script").value.trim();
  const cfg = {
    preset: document.getElementById("npc-preset").value,
    kulit: document.getElementById("npc-kulit").value,
    baju: document.getElementById("npc-baju").value,
    celana: document.getElementById("npc-celana").value,
    topi: document.getElementById("npc-topi").value,
    kacamata: document.getElementById("npc-kacamata").value,
    punggung: document.getElementById("npc-punggung").value
  };

  let fn = null;
  try {
    fn = kompilasiScriptNpc(script);
  } catch (err) {
    return alert("Script NPC Error: " + err.message);
  }

  if (npcSedangDieditId) {
    const target = daftarNpcPlot.find(x => x.id === npcSedangDieditId);
    if (target) {
      const posLama = target.mesh.position.clone();
      const rotLama = target.mesh.rotation.y;
      scene.remove(target.mesh);
      const rigBaru = bangunRigR6(cfg);
      rigBaru.position.copy(posLama);
      rigBaru.rotation.y = rotLama;
      scene.add(rigBaru);
      target.nama = nama;
      target.perilaku = perilaku;
      target.dialog = dialog;
      target.script = script;
      target.compiledFn = fn;
      target.cfg = cfg;
      target.mesh = rigBaru;
    }
    resetFormNpc();
  } else {
    buatObjekNpcDiScene({
      id: "npc_" + Date.now(),
      nama,
      perilaku,
      dialog,
      script,
      cfg,
      x: player.position.x + 2.2,
      y: player.position.y,
      z: player.position.z,
      ry: player.rotation.y
    });
  }
  simpanDataNpcPlot();
}

function hapusNpcById(id) {
  const idx = daftarNpcPlot.findIndex(n => n.id === id);
  if (idx > -1) {
    scene.remove(daftarNpcPlot[idx].mesh);
    daftarNpcPlot.splice(idx, 1);
    if (npcSedangDieditId === id) resetFormNpc();
    simpanDataNpcPlot();
  }
}

function renderDaftarNpcUI() {
  const list = document.getElementById("npc-list-container");
  if (!list) return;
  if (daftarNpcPlot.length === 0) {
    list.innerHTML = "<div style='color:#94a3b8;'>Belum ada NPC.</div>";
    return;
  }
  list.innerHTML = daftarNpcPlot.map(n => {
    const pr = (n.cfg && n.cfg.preset) || "r6";
    return [
      "<div style='display:flex;justify-content:space-between;",
      "align-items:center;background:#1e293b;padding:6px 8px;",
      "border-radius:8px;gap:6px;'>",
      `<span><b>${n.nama}</b> [${pr} | ${n.perilaku}]</span>`,
      "<div style='display:flex;gap:4px;'>",
      `<button onclick="mulaiEditNpc('${n.id}')"`,
      " style='width:auto;margin:0;padding:2px 7px;'>Edit</button>",
      `<button class='btn-merah' onclick="hapusNpcById('${n.id}')"`,
      " style='width:auto;margin:0;padding:2px 7px;'>X</button>",
      "</div></div>"
    ].join("");
  }).join("");
}
function animasikanRigR6(rig, gerak, udara, pegangTool, waktu) {
  if (!rig || !rig.userData.limbs) return;
  const { armL, armR, legL, legR } = rig.userData.limbs;

  if (udara) {
    armL.rotation.x = 2.6;
    armR.rotation.x = 2.6;
    legL.rotation.x = 0.4;
    legR.rotation.x = -0.3;
  } else if (gerak) {
    const ayun = Math.sin(waktu * 12) * 0.75;
    legL.rotation.x = ayun;
    legR.rotation.x = -ayun;
    armL.rotation.x = -ayun;
    armR.rotation.x = pegangTool ? 1.35 : ayun;
  } else {
    legL.rotation.x = 0;
    legR.rotation.x = 0;
    armL.rotation.x = Math.sin(waktu * 2) * 0.05;
    armR.rotation.x = pegangTool ? 1.35 : -Math.sin(waktu * 2) * 0.05;
  }
}

function tampilkanChatNpc(npcDekat) {
  let box = document.getElementById("npc-dialog-bubble");
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (!npcDekat || devOn) {
    if (box) box.style.display = "none";
    npcChatAktifId = null;
    npcBalasanAktif = "";
    return;
  }

  const sumber = npcDekat.pesanPaksa || npcDekat.dialog || "";
  const semuaBaris = sumber
    .split("\n")
    .map(s => s.trim())
    .filter(Boolean);
  const barisNpc = semuaBaris.filter(s => !s.startsWith(">"));
  const pilihanUser = semuaBaris
    .filter(s => s.startsWith(">"))
    .map(s => {
      const potong = s.slice(1).split("|");
      return {
        label: (potong[0] || "Jawab").trim(),
        jawab: (potong[1] || "...").trim()
      };
    });

  if (barisNpc.length === 0 && pilihanUser.length === 0) {
    if (box) box.style.display = "none";
    return;
  }

  if (npcChatAktifId !== npcDekat.id) {
    npcChatAktifId = npcDekat.id;
    npcChatBarisIdx = 0;
    npcBalasanAktif = "";
  }

  if (!box) {
    box = document.createElement("div");
    box.id = "npc-dialog-bubble";
    box.style.cssText = [
      "position:fixed;bottom:76px;left:50%;",
      "transform:translateX(-50%);width:420px;max-width:92vw;",
      "background:#0f172a;border:1px solid #2dd4bf;",
      "color:#f1f5f9;padding:10px 14px;border-radius:12px;",
      "font-size:0.86em;z-index:920;",
      "box-shadow:0 10px 28px rgba(0,0,0,0.7);"
    ].join("");
    document.body.appendChild(box);
  }

  const teksTampil = npcBalasanAktif ||
    barisNpc[npcChatBarisIdx % Math.max(1, barisNpc.length)] ||
    "";
  const tanda = npcDekat.id + "|" + npcChatBarisIdx + "|" +
    teksTampil + "|" + pilihanUser.length;
  box.style.display = "block";
  if (box.dataset.renderKey === tanda) return;
  box.dataset.renderKey = tanda;
  box.innerHTML = "";

  const judul = document.createElement("div");
  judul.style.cssText =
    "color:#2dd4bf;font-weight:bold;margin-bottom:4px;";
  judul.textContent = npcDekat.nama;

  const isi = document.createElement("div");
  isi.textContent = teksTampil;
  box.append(judul, isi);

  const barisBtn = document.createElement("div");
  barisBtn.style.cssText =
    "display:flex;gap:5px;flex-wrap:wrap;margin-top:7px;";

  if (!npcBalasanAktif && barisNpc.length > 1) {
    const btnNext = document.createElement("button");
    btnNext.textContent = "Lanjut";
    btnNext.style.cssText =
      "width:auto;margin:0;padding:3px 9px;background:#0f766e;";
    btnNext.onclick = () => {
      npcChatBarisIdx = (npcChatBarisIdx + 1) % barisNpc.length;
    };
    barisBtn.appendChild(btnNext);
  }

  pilihanUser.forEach(opt => {
    const btn = document.createElement("button");
    btn.textContent = opt.label;
    btn.style.cssText =
      "width:auto;margin:0;padding:3px 9px;background:#1e293b;";
    btn.onclick = () => {
      npcBalasanAktif = opt.jawab;
    };
    barisBtn.appendChild(btn);
  });

  if (npcBalasanAktif) {
    const btnUlang = document.createElement("button");
    btnUlang.textContent = "Ulang";
    btnUlang.style.cssText =
      "width:auto;margin:0;padding:3px 9px;background:#334155;";
    btnUlang.onclick = () => {
      npcBalasanAktif = "";
      npcChatBarisIdx = 0;
    };
    barisBtn.appendChild(btnUlang);
  }

  if (barisBtn.children.length > 0) box.appendChild(barisBtn);
}

function loopAvatarDanNpc() {
  requestAnimationFrame(loopAvatarDanNpc);
  if (document.hidden) return;

  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - _lastNpcFrameMs) / 1000));
  _lastNpcFrameMs = now;
  const waktu = now * 0.001;

  const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
  if (pid !== _lastNpcPlotId) muatDataNpcUntukPlot(pid);

  if (typeof player !== "undefined" && player.userData.rigR6) {
    const gerak = Math.hypot(
      player.position.x - _lastPlayerPos.x,
      player.position.z - _lastPlayerPos.z
    ) > 0.01;
    _lastPlayerPos.copy(player.position);
    const udara = typeof diTanah !== "undefined" ? !diTanah : false;
    const pegang = typeof toolDipakaiAktif !== "undefined" &&
      !!toolDipakaiAktif;
    animasikanRigR6(player.userData.rigR6, gerak, udara, pegang, waktu);
  }

  let npcChatKandidat = null;
  const devOn = typeof modeDev !== "undefined" && modeDev;

  daftarNpcPlot.forEach(n => {
    const awalX = n.mesh.position.x;
    const awalZ = n.mesh.position.z;
    const jarak = typeof player !== "undefined"
      ? player.position.distanceTo(n.mesh.position)
      : 999;
    n.pesanPaksa = "";

    if (!devOn) {
      if (n.perilaku === "patroli") {
        n.timer--;
        if (n.timer <= 0) {
          n.arah = Math.random() * Math.PI * 2;
          n.timer = 80 + Math.floor(Math.random() * 100);
        }
        n.mesh.rotation.y = n.arah;
        n.mesh.position.x -= Math.sin(n.arah) * 2.6 * dt;
        n.mesh.position.z -= Math.cos(n.arah) * 2.6 * dt;
        if (typeof cariTinggiLantai === "function") {
          n.mesh.position.y = cariTinggiLantai(
            n.mesh.position.x,
            n.mesh.position.y,
            n.mesh.position.z,
            2
          );
        }
      } else if (n.perilaku === "follow" && jarak > 2.4 && jarak < 35) {
        const dx = player.position.x - n.mesh.position.x;
        const dz = player.position.z - n.mesh.position.z;
        n.mesh.rotation.y = Math.atan2(-dx, -dz);
        n.mesh.position.x += (dx / jarak) * 4.2 * dt;
        n.mesh.position.z += (dz / jarak) * 4.2 * dt;
      } else if (n.perilaku === "ghost" && jarak < 40) {
        const dx = player.position.x - n.mesh.position.x;
        const dz = player.position.z - n.mesh.position.z;
        n.mesh.rotation.y = Math.atan2(-dx, -dz);
        if (jarak > 1.8) {
          n.mesh.position.x += (dx / jarak) * 5.0 * dt;
          n.mesh.position.z += (dz / jarak) * 5.0 * dt;
        }
        n.mesh.position.y = player.position.y + 0.8 +
          Math.sin(waktu * 4.5) * 0.45;
      } else if (n.perilaku === "script" && n.compiledFn) {
        try {
          n.compiledFn(
            n,
            n.mesh,
            player,
            jarak,
            dt,
            waktu,
            teks => { n.pesanPaksa = String(teks || ""); }
          );
        } catch (err) {}
      }
    }

    const bergerak = Math.hypot(
      n.mesh.position.x - awalX,
      n.mesh.position.z - awalZ
    ) > 0.004;
    animasikanRigR6(n.mesh, bergerak, false, false, waktu);

    const punyaChat = !!(n.pesanPaksa || n.dialog);
    if (punyaChat && jarak < 4.6 && !npcChatKandidat) {
      npcChatKandidat = n;
    }
  });

  tampilkanChatNpc(npcChatKandidat);
}

window.addEventListener("keydown", e => {
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (e.code === "KeyN") toggleModalNpc();
});

function initAvatarDanNpc() {
  try {
    const raw = localStorage.getItem(STORAGE_AVATAR_KEY);
    if (raw) Object.assign(configAvatarPemain, JSON.parse(raw));
  } catch (e) {}

  terapkanAvatarKePlayer();
  buatUIAvatarDanNpc();
  muatDataNpcUntukPlot();
  loopAvatarDanNpc();
}

initAvatarDanNpc();
