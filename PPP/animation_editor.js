const ANIM_PLOT_KEY = "GTA_SANDBOX_ANIMS_PLOT_";
const ANIM_FPS = 30;
const ANIM_SENDI = Array.of(
  "root", "headGroup", "torso", "armL", "armR", "legL", "legR"
);
const ANIM_EASING = Array.of(
  "CubicV2", "Linear", "Constant", "Elastic", "Bounce"
);
const ANIM_ARAH = Array.of("InOut", "In", "Out");

let daftarAnim = Array.of();
let animIdAktif = null;
let animFrame = 0;
let animPlay = false;
let animSendi = "armR";
let animMode = "rotate";
let animKfPilih = null;
let animDragMode = null;
let animDragStar = null;
let animTrackEl = null;
let animHeadEl = null;
let animClipboardKf = null;
let _lastAnimPid = null;
let _lastAnimMs = performance.now();

function vec0() {
  return Array.of(0, 0, 0);
}

function vec1() {
  return Array.of(1, 1, 1);
}

function keyAnimPlot(pid) {
  const id = pid ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : "");
  return ANIM_PLOT_KEY + (id || "default");
}

function animDefault(nama) {
  const acak = Math.floor(Math.random() * 999);
  return {
    id: "anim_" + Date.now() + "_" + acak,
    nama: nama || "Emote Lambaian",
    targetTipe: "player",
    targetNama: "player",
    durasi: 60,
    fps: ANIM_FPS,
    loop: true,
    euler: "YXZ",
    keyframes: Array.of(
      {
        frame: 0,
        sendi: "armR",
        pos: vec0(),
        rot: vec0(),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      },
      {
        frame: 20,
        sendi: "armR",
        pos: vec0(),
        rot: Array.of(2.5, 0, 0.35),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      },
      {
        frame: 40,
        sendi: "armR",
        pos: vec0(),
        rot: Array.of(2.5, 0, -0.25),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      },
      {
        frame: 60,
        sendi: "armR",
        pos: vec0(),
        rot: vec0(),
        scl: vec1(),
        easing: "CubicV2",
        arah: "InOut"
      }
    )
  };
}

function getAnim() {
  return daftarAnim.find(a => a.id === animIdAktif) ||
    daftarAnim.at(0) ||
    null;
}

function saveAnim() {
  localStorage.setItem(keyAnimPlot(), JSON.stringify(daftarAnim));
}

function loadAnim(pid) {
  _lastAnimPid = pid ||
    (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  try {
    const raw = localStorage.getItem(keyAnimPlot(_lastAnimPid));
    daftarAnim = raw ? JSON.parse(raw) : Array.of();
  } catch (e) {
    daftarAnim = Array.of();
  }
  if (!daftarAnim.length) {
    daftarAnim.push(animDefault("Emote Lambaian"));
  }
  animIdAktif = daftarAnim.at(0).id;
  animKfPilih = null;
}

Object.defineProperty(window, "animasiSedangDiputar", {
  configurable: true,
  get() {
    const a = getAnim();
    return (animPlay || !!animDragMode) && a
      ? Array.of({ anim: a })
      : Array.of();
  }
});

function hitungEase(t, gaya, arah) {
  const x = Math.max(0, Math.min(1, t));
  if (gaya === "Constant") return x < 1 ? 0 : 1;
  if (gaya === "Linear") return x;
  const f = u => {
    if (gaya === "Bounce") {
      if (u < 1 / 2.75) return 7.5625 * u * u;
      if (u < 2 / 2.75) {
        return 7.5625 * (u -= 1.5 / 2.75) * u + 0.75;
      }
      if (u < 2.5 / 2.75) {
        return 7.5625 * (u -= 2.25 / 2.75) * u + 0.9375;
      }
      return 7.5625 * (u -= 2.625 / 2.75) * u + 0.984375;
    }
    if (gaya === "Elastic") {
      if (u === 0 || u === 1) return u;
      return Math.pow(2, -10 * u) *
        Math.sin((u * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
    }
    return u < 0.5
      ? 4 * u * u * u
      : 1 - Math.pow(-2 * u + 2, 3) / 2;
  };
  if (arah === "In") return 1 - f(1 - x);
  if (arah === "InOut") {
    return x < 0.5
      ? (1 - f(1 - 2 * x)) * 0.5
      : (1 + f(2 * x - 1)) * 0.5;
  }
  return f(x);
}
function daftarTargetAnim(tipe) {
  if (tipe === "player") {
    return Array.of({ value: "player", label: "Player (Avatar R6)" });
  }
  if (tipe === "npc" && typeof daftarNpcPlot !== "undefined") {
    return daftarNpcPlot.map(n => ({
      value: n.id,
      label: n.nama + " (" + ((n.cfg && n.cfg.preset) || "r6") + ")"
    }));
  }
  if (tipe === "folder" && typeof semuaObjekKota !== "undefined") {
    const dasar = typeof daftarFolderOutliner !== "undefined"
      ? daftarFolderOutliner
      : Array.of("Folder Utama");
    const gabung = dasar.concat(
      semuaObjekKota.map(o => o.userData.folder || "Folder Utama")
    );
    const unik = Array.from(new Set(gabung));
    return unik.map(f => ({ value: f, label: "Folder: " + f }));
  }
  if (tipe === "object" && typeof semuaObjekKota !== "undefined") {
    return semuaObjekKota.map((m, i) => {
      const nm = m.userData.namaCustom || m.userData.jenis;
      return { value: nm, label: nm + " (#" + (i + 1) + ")" };
    });
  }
  return Array.of();
}

function cariDaftarNodeTarget(anim, sendi) {
  if (!anim) return Array.of();
  if (anim.targetTipe === "folder" && typeof semuaObjekKota !== "undefined") {
    return semuaObjekKota.filter(
      o => (o.userData.folder || "Folder Utama") === anim.targetNama
    );
  }
  let root = null;
  if (anim.targetTipe === "player" && typeof player !== "undefined") {
    root = player.userData.rigR6 || player;
  } else if (
    anim.targetTipe === "npc" &&
    typeof daftarNpcPlot !== "undefined"
  ) {
    const npc = daftarNpcPlot.find(
      n => n.id === anim.targetNama || n.nama === anim.targetNama
    );
    if (npc && npc.mesh) root = npc.mesh;
  } else if (
    anim.targetTipe === "object" &&
    typeof semuaObjekKota !== "undefined"
  ) {
    root = semuaObjekKota.find(
      m => (m.userData.namaCustom || m.userData.jenis) === anim.targetNama
    ) || null;
  }
  if (!root) return Array.of();
  if (sendi === "root") return Array.of(root);
  const limbs = root.userData && root.userData.limbs;
  if (limbs && Object.prototype.hasOwnProperty.call(limbs, sendi)) {
    const desc = Object.getOwnPropertyDescriptor(limbs, sendi);
    return Array.of((desc && desc.value) || root);
  }
  return Array.of(root);
}

function cariNodeSendi(anim, sendi) {
  return cariDaftarNodeTarget(anim, sendi).at(0) || null;
}

function isRigKarakter(anim) {
  return !!anim && (anim.targetTipe === "player" || anim.targetTipe === "npc");
}

function sampelPose(anim, sendi, frame) {
  const list = anim.keyframes
    .filter(k => k.sendi === sendi)
    .sort((a, b) => a.frame - b.frame);
  if (!list.length) {
    return { pos: vec0(), rot: vec0(), scl: vec1() };
  }
  if (frame <= list.at(0).frame) {
    const f0 = list.at(0);
    return {
      pos: (f0.pos || vec0()).slice(),
      rot: (f0.rot || vec0()).slice(),
      scl: (f0.scl || vec1()).slice()
    };
  }
  const last = list.at(-1);
  if (frame >= last.frame) {
    return {
      pos: (last.pos || vec0()).slice(),
      rot: (last.rot || vec0()).slice(),
      scl: (last.scl || vec1()).slice()
    };
  }
  for (let i = 0; i < list.length - 1; i++) {
    const a = list.at(i);
    const b = list.at(i + 1);
    if (frame >= a.frame && frame <= b.frame) {
      const span = Math.max(0.001, b.frame - a.frame);
      const u = hitungEase(
        (frame - a.frame) / span,
        a.easing || "CubicV2",
        a.arah || "InOut"
      );
      const pA = a.pos || vec0();
      const pB = b.pos || vec0();
      const rA = a.rot || vec0();
      const rB = b.rot || vec0();
      const sA = a.scl || vec1();
      const sB = b.scl || vec1();
      return {
        pos: Array.of(
          pA.at(0) + (pB.at(0) - pA.at(0)) * u,
          pA.at(1) + (pB.at(1) - pA.at(1)) * u,
          pA.at(2) + (pB.at(2) - pA.at(2)) * u
        ),
        rot: Array.of(
          rA.at(0) + (rB.at(0) - rA.at(0)) * u,
          rA.at(1) + (rB.at(1) - rA.at(1)) * u,
          rA.at(2) + (rB.at(2) - rA.at(2)) * u
        ),
        scl: Array.of(
          sA.at(0) + (sB.at(0) - sA.at(0)) * u,
          sA.at(1) + (sB.at(1) - sA.at(1)) * u,
          sA.at(2) + (sB.at(2) - sA.at(2)) * u
        )
      };
    }
  }
  return { pos: vec0(), rot: vec0(), scl: vec1() };
}

function terapkanPoseAnim(anim, frame) {
  if (!anim) return;
  const sendiList = isRigKarakter(anim) ? ANIM_SENDI : Array.of("root");
  sendiList.forEach(s => {
    const nodes = cariDaftarNodeTarget(anim, s);
    if (!nodes.length) return;
    const p = sampelPose(anim, s, frame);
    nodes.forEach(node => {
      if (!node.userData._basePos) {
        node.userData._basePos = Array.of(
          node.position.x,
          node.position.y,
          node.position.z
        );
      }
      if (!node.userData._baseScl) {
        node.userData._baseScl = Array.of(
          node.scale.x,
          node.scale.y,
          node.scale.z
        );
      }
      node.matrixAutoUpdate = true;
      const b = node.userData._basePos;
      const bs = node.userData._baseScl;
      node.position.set(
        b.at(0) + p.pos.at(0),
        b.at(1) + p.pos.at(1),
        b.at(2) + p.pos.at(2)
      );
      node.rotation.order = anim.euler || "YXZ";
      node.rotation.set(p.rot.at(0), p.rot.at(1), p.rot.at(2));
      node.scale.set(
        bs.at(0) * p.scl.at(0),
        bs.at(1) * p.scl.at(1),
        bs.at(2) * p.scl.at(2)
      );
    });
  });
  const modalAnim = document.getElementById("anim-studio-modal");
  if (
    modalAnim &&
    getComputedStyle(modalAnim).display !== "none" &&
    typeof updateGimbalAnim3D === "function"
  ) {
    updateGimbalAnim3D();
  } else if (typeof gimbalGroupAnim !== "undefined") {
    gimbalGroupAnim.visible = false;
  }
}

function simpanPoseKeFrame(anim, sendi, field, arr) {
  const f = Math.max(0, Math.min(anim.durasi, Math.round(animFrame)));
  let kf = anim.keyframes.find(
    k => k.sendi === sendi && k.frame === f
  );
  if (!kf) {
    const cur = sampelPose(anim, sendi, f);
    kf = {
      frame: f,
      sendi,
      pos: cur.pos.slice(),
      rot: cur.rot.slice(),
      scl: cur.scl.slice(),
      easing: (animKfPilih && animKfPilih.easing) || "CubicV2",
      arah: (animKfPilih && animKfPilih.arah) || "InOut"
    };
    anim.keyframes.push(kf);
  }
  if (field === "pos") kf.pos = arr.slice();
  if (field === "rot") kf.rot = arr.slice();
  if (field === "scl") kf.scl = arr.slice();
  animKfPilih = kf;
  saveAnim();
  terapkanPoseAnim(anim, f);
}

window.playAnim = function (nama, ulang = true) {
  const anim = daftarAnim.find(a => a.nama === nama);
  if (!anim) return false;
  animIdAktif = anim.id;
  if (ulang) animFrame = 0;
  animPlay = true;
  return true;
};

window.stopAnim = function () {
  animPlay = false;
  if (typeof gimbalGroupAnim !== "undefined") {
    gimbalGroupAnim.visible = false;
  }
};

window.salinEmoteKePlayer = function (idAnim) {
  const src = daftarAnim.find(a => a.id === idAnim) || getAnim();
  if (!src) return;
  const baru = JSON.parse(JSON.stringify(src));
  baru.id = "anim_" + Date.now() + "_" + Math.floor(Math.random() * 999);
  baru.nama = src.nama + " (Player)";
  baru.targetTipe = "player";
  baru.targetNama = "player";
  daftarAnim.push(baru);
  animIdAktif = baru.id;
  saveAnim();
  renderAnimUI();
};
const gimbalGroupAnim = new THREE.Group();
gimbalGroupAnim.visible = false;
if (typeof scene !== "undefined") scene.add(gimbalGroupAnim);

const gimbalHandlesAnim = Array.of();
const gimbalRay = new THREE.Raycaster();
const gimbalMouse = new THREE.Vector2();
let gimbalDragAxis = null;
let gimbalDragStartX = 0;
let gimbalDragStartY = 0;
let gimbalStartVec = vec0();

(function bangunGimbal3DAnim() {
  const sumbuSpek = Array.of(
    {
      axis: 0,
      warna: 0xef4444,
      rot: Array.of(0, 0, -Math.PI / 2),
      pos: Array.of(1.15, 0, 0)
    },
    {
      axis: 1,
      warna: 0x22c55e,
      rot: vec0(),
      pos: Array.of(0, 1.15, 0)
    },
    {
      axis: 2,
      warna: 0x3b82f6,
      rot: Array.of(Math.PI / 2, 0, 0),
      pos: Array.of(0, 0, 1.15)
    }
  );
  sumbuSpek.forEach(s => {
    const mat = new THREE.MeshBasicMaterial({
      color: s.warna,
      depthTest: false,
      transparent: true,
      opacity: 0.92
    });
    const batang = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 1.15, 10),
      mat
    );
    batang.position.set(
      s.pos.at(0) * 0.5,
      s.pos.at(1) * 0.5,
      s.pos.at(2) * 0.5
    );
    batang.rotation.set(s.rot.at(0), s.rot.at(1), s.rot.at(2));
    batang.renderOrder = 1200;
    batang.userData = { animAxis: s.axis };

    const ujung = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 14),
      mat
    );
    ujung.position.set(s.pos.at(0), s.pos.at(1), s.pos.at(2));
    ujung.renderOrder = 1201;
    ujung.userData = { animAxis: s.axis };

    const cincin = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.025, 8, 36),
      new THREE.MeshBasicMaterial({
        color: s.warna,
        depthTest: false,
        transparent: true,
        opacity: 0.55
      })
    );
    if (s.axis === 0) cincin.rotation.y = Math.PI / 2;
    if (s.axis === 1) cincin.rotation.x = Math.PI / 2;
    cincin.renderOrder = 1199;
    cincin.userData = { animAxis: s.axis };

    gimbalGroupAnim.add(batang, ujung, cincin);
    gimbalHandlesAnim.push(batang, ujung, cincin);
  });
})();

function updateGimbalAnim3D() {
  const modal = document.getElementById("anim-studio-modal");
  const terbuka = !!modal && getComputedStyle(modal).display !== "none";
  const anim = getAnim();
  if (!terbuka || !anim) {
    gimbalGroupAnim.visible = false;
    return;
  }
  const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
  const node = cariNodeSendi(anim, sendiAktif);
  if (!node) {
    gimbalGroupAnim.visible = false;
    return;
  }
  const wp = new THREE.Vector3();
  node.getWorldPosition(wp);
  gimbalGroupAnim.position.copy(wp);
  gimbalGroupAnim.visible = true;
}

window.addEventListener("pointerdown", e => {
  const modal = document.getElementById("anim-studio-modal");
  if (!modal || getComputedStyle(modal).display === "none") return;
  if (e.target.tagName !== "CANVAS" || e.button !== 0) return;
  if (typeof camera === "undefined") return;

  gimbalMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  gimbalMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  gimbalRay.setFromCamera(gimbalMouse, camera);
  const kena = gimbalRay.intersectObjects(gimbalHandlesAnim, false);
  if (!kena.length) return;

  e.stopImmediatePropagation();
  e.preventDefault();
  const anim = getAnim();
  if (!anim) return;
  const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
  const field = animMode === "translate"
    ? "pos"
    : (animMode === "scale" ? "scl" : "rot");
  const cur = sampelPose(anim, sendiAktif, animFrame);
  gimbalDragAxis = kena.at(0).object.userData.animAxis;
  gimbalDragStartX = e.clientX;
  gimbalDragStartY = e.clientY;
  const dasar = field === "pos"
    ? cur.pos
    : (field === "scl" ? cur.scl : cur.rot);
  gimbalStartVec = dasar.slice();
}, true);

window.addEventListener("pointermove", e => {
  if (gimbalDragAxis === null) return;
  const anim = getAnim();
  if (!anim) return;
  const sendiAktif = isRigKarakter(anim) ? animSendi : "root";
  const field = animMode === "translate"
    ? "pos"
    : (animMode === "scale" ? "scl" : "rot");
  const deltaPx = (e.clientX - gimbalDragStartX) - (e.clientY - gimbalDragStartY);
  const faktor = field === "rot" ? 0.015 : (field === "scl" ? 0.008 : 0.02);
  const next = gimbalStartVec.slice();
  const val = next.at(gimbalDragAxis) + deltaPx * faktor;
  next.splice(gimbalDragAxis, 1, field === "scl" ? Math.max(0.1, val) : val);
  simpanPoseKeFrame(anim, sendiAktif, field, next);
  renderAnimUI();
});

window.addEventListener("pointerup", () => {
  gimbalDragAxis = null;
});
function toggleModalAnimator() {
  const el = document.getElementById("anim-studio-modal");
  if (!el) return;
  const buka = getComputedStyle(el).display === "none";
  el.style.display = buka ? "block" : "none";
  if (buka) {
    renderAnimUI();
    updateGimbalAnim3D();
  } else {
    gimbalGroupAnim.visible = false;
  }
}
window.toggleModalAnimator = toggleModalAnimator;
window.bukaAnimationEditor = toggleModalAnimator;

function pasangTombolAnim() {
  const box = document.getElementById("box-generator");
  let btn = document.getElementById("btn-buka-animator");
  if (!btn) {
    btn = document.createElement("button");
    btn.id = "btn-buka-animator";
    btn.textContent = "Animation Editor Pro";
    btn.onclick = toggleModalAnimator;
  }
  if (box) {
    const body = box.querySelector(".panel-body") || box;
    btn.style.cssText = Array.of(
      "background:linear-gradient(135deg,#0284c7,#6366f1);",
      "color:#fff;border:none;margin-top:6px;"
    ).join("");
    if (body.lastElementChild !== btn) {
      body.appendChild(btn);
    }
    return;
  }
  if (!btn.parentNode) {
    btn.style.cssText = Array.of(
      "position:fixed;left:14px;bottom:14px;width:auto;margin:0;",
      "padding:8px 12px;border-radius:10px;z-index:9998;",
      "background:#0284c7;color:#fff;border:1px solid #38bdf8;"
    ).join("");
    document.body.appendChild(btn);
  }
}

function buatPanelAnim() {
  if (document.getElementById("anim-studio-modal")) return;
  const panel = document.createElement("div");
  panel.id = "anim-studio-modal";
  panel.style.cssText = Array.of(
    "position:fixed;bottom:16px;left:16px;width:540px;",
    "max-width:96vw;max-height:84vh;overflow-y:auto;resize:both;",
    "background:#0f172a;color:#f8fafc;",
    "border:2px solid #38bdf8;border-radius:12px;",
    "z-index:9999;display:none;pointer-events:auto;",
    "font-size:12px;box-shadow:0 16px 42px rgba(0,0,0,0.85);"
  ).join("");
  panel.addEventListener("pointerdown", e => e.stopPropagation());

  const head = document.createElement("div");
  head.style.cssText = Array.of(
    "display:flex;justify-content:space-between;align-items:center;",
    "padding:8px 10px;background:#1e293b;cursor:grab;",
    "border-radius:10px 10px 0 0;user-select:none;"
  ).join("");
  head.innerHTML =
    "<b style='color:#38bdf8;'>MOON ANIMATOR PRO X (3D GIMBAL)</b>";

  const btnX = document.createElement("button");
  btnX.textContent = "X";
  btnX.style.cssText =
    "width:auto;margin:0;padding:2px 8px;background:#dc2626;color:#fff;";
  btnX.onclick = toggleModalAnimator;
  head.appendChild(btnX);

  const body = document.createElement("div");
  body.id = "anim-body";
  body.style.cssText = "padding:10px;display:grid;gap:7px;";

  panel.append(head, body);
  document.body.appendChild(panel);

  let dragPanel = false;
  let sx = 0, sy = 0, ol = 0, ot = 0;

  head.addEventListener("pointerdown", e => {
    if (e.target === btnX) return;
    dragPanel = true;
    const r = panel.getBoundingClientRect();
    panel.style.bottom = "auto";
    panel.style.left = r.left + "px";
    panel.style.top = r.top + "px";
    sx = e.clientX;
    sy = e.clientY;
    ol = r.left;
    ot = r.top;
  });

  window.addEventListener("pointermove", e => {
    if (dragPanel) {
      panel.style.left =
        Math.max(0, Math.min(window.innerWidth - 100, ol + e.clientX - sx)) + "px";
      panel.style.top =
        Math.max(0, Math.min(window.innerHeight - 40, ot + e.clientY - sy)) + "px";
      return;
    }
    if (!animDragMode || !animTrackEl) return;
    const anim = getAnim();
    if (!anim) return;
    const r = animTrackEl.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const f = Math.round(u * anim.durasi);
    const pct = (f / Math.max(1, anim.durasi)) * 100 + "%";
    const info = document.getElementById("anim-frame-info");

    if (animDragMode === "star" && animKfPilih && animDragStar) {
      animKfPilih.frame = f;
      animDragStar.style.left = pct;
      animFrame = f;
      if (animHeadEl) animHeadEl.style.left = pct;
      if (info) {
        info.textContent = "Frame " + f + " / " + anim.durasi +
          " (" + (f / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      }
      terapkanPoseAnim(anim, f);
    } else if (animDragMode === "scrub" && animHeadEl) {
      animFrame = f;
      animHeadEl.style.left = pct;
      if (info) {
        info.textContent = "Frame " + f + " / " + anim.durasi +
          " (" + (f / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
      }
      terapkanPoseAnim(anim, f);
    }
  });

  window.addEventListener("pointerup", () => {
    if (animDragMode === "star") {
      saveAnim();
      renderAnimUI();
    }
    dragPanel = false;
    animDragMode = null;
    animDragStar = null;
  });
}
function buatBintangKeyframe(kf, durasi) {
  const star = document.createElement("div");
  const pct = (kf.frame / Math.max(1, durasi)) * 100;
  const dipilih = kf === animKfPilih;
  const warna = dipilih ? "#facc15" : "#38bdf8";
  star.title =
    "Frame " + kf.frame + " (" + kf.easing + " " + (kf.arah || "InOut") +
    ") - drag geser, 2x klik hapus";
  star.style.cssText = Array.of(
    "position:absolute;top:11px;width:20px;height:20px;",
    "margin-left:-10px;cursor:grab;user-select:none;",
    "display:flex;align-items:center;justify-content:center;",
    "left:" + pct + "%"
  ).join("");
  star.innerHTML = Array.of(
    "<svg width='17' height='17' viewBox='0 0 24 24'",
    " fill='" + warna + "' stroke='#0f172a' stroke-width='1.6'>",
    "<polygon points='12 2 15.1 8.3 22 9.3 17 14.1 ",
    "18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2'/>",
    "</svg>"
  ).join("");
  return star;
}

function renderAnimUI() {
  const body = document.getElementById("anim-body");
  const anim = getAnim();
  if (!body || !anim) return;
  body.innerHTML = "";

  const rigMode = isRigKarakter(anim);
  const sendiAktif = rigMode ? animSendi : "root";
  const kfDiFrame = anim.keyframes.find(
    k => k.sendi === sendiAktif && k.frame === Math.round(animFrame)
  );
  if (kfDiFrame) animKfPilih = kfDiFrame;

  const rowTop = document.createElement("div");
  rowTop.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";

  const selAnim = document.createElement("select");
  selAnim.style.cssText = "width:auto;margin:0;flex:1;";
  daftarAnim.forEach(a => {
    const o = document.createElement("option");
    o.value = a.id;
    o.textContent = a.nama + " (" + a.targetTipe + ")";
    selAnim.appendChild(o);
  });
  selAnim.value = anim.id;
  selAnim.onchange = () => {
    animIdAktif = selAnim.value;
    animFrame = 0;
    animKfPilih = null;
    renderAnimUI();
  };

  const btnNew = document.createElement("button");
  btnNew.textContent = "+ Baru";
  btnNew.style.cssText = "width:auto;margin:0;padding:4px 8px;";
  btnNew.onclick = () => {
    const nm = prompt("Nama animasi:", "Emote " + (daftarAnim.length + 1));
    if (!nm) return;
    const baru = animDefault(nm);
    daftarAnim.push(baru);
    animIdAktif = baru.id;
    saveAnim();
    renderAnimUI();
  };

  const btnEmote = document.createElement("button");
  btnEmote.textContent = "-> Player";
  btnEmote.style.cssText =
    "width:auto;margin:0;padding:4px 8px;background:#7e22ce;";
  btnEmote.onclick = () => window.salinEmoteKePlayer(anim.id);

  const btnPlay = document.createElement("button");
  btnPlay.textContent = animPlay ? "Pause" : "Play";
  btnPlay.style.cssText =
    "width:auto;margin:0;padding:4px 10px;background:#16a34a;";
  btnPlay.onclick = () => {
    animPlay = !animPlay;
    btnPlay.textContent = animPlay ? "Pause" : "Play";
  };

  rowTop.append(selAnim, btnNew, btnEmote, btnPlay);
  body.appendChild(rowTop);

  const rowTarget = document.createElement("div");
  rowTarget.style.cssText =
    "display:grid;grid-template-columns:110px 1fr 74px 58px auto;gap:4px;" +
    "align-items:center;";

  const selTipe = document.createElement("select");
  selTipe.style.margin = "0";
  Array.of(
    Array.of("player", "Player"),
    Array.of("npc", "NPC"),
    Array.of("object", "Objek 3D"),
    Array.of("folder", "Grup Folder")
  ).forEach(pair => {
    const o = document.createElement("option");
    o.value = pair.at(0);
    o.textContent = pair.at(1);
    selTipe.appendChild(o);
  });
  selTipe.value = anim.targetTipe || "player";

  const selNama = document.createElement("select");
  selNama.style.margin = "0";
  const opsiTarget = daftarTargetAnim(selTipe.value);
  opsiTarget.forEach(item => {
    const o = document.createElement("option");
    o.value = item.value;
    o.textContent = item.label;
    selNama.appendChild(o);
  });
  if (opsiTarget.some(x => x.value === anim.targetNama)) {
    selNama.value = anim.targetNama;
  } else if (opsiTarget.length) {
    anim.targetNama = opsiTarget.at(0).value;
    selNama.value = anim.targetNama;
  }

  selTipe.onchange = () => {
    anim.targetTipe = selTipe.value;
    const listBaru = daftarTargetAnim(anim.targetTipe);
    anim.targetNama = listBaru.length ? listBaru.at(0).value : "";
    saveAnim();
    renderAnimUI();
  };
  selNama.onchange = () => {
    anim.targetNama = selNama.value;
    saveAnim();
    terapkanPoseAnim(anim, animFrame);
  };

  const inpDur = document.createElement("input");
  inpDur.type = "number";
  inpDur.min = "10";
  inpDur.max = "1800";
  inpDur.value = String(anim.durasi || 60);
  inpDur.style.margin = "0";
  inpDur.onchange = () => {
    anim.durasi = Math.max(10, parseInt(inpDur.value, 10) || 60);
    if (animFrame > anim.durasi) animFrame = anim.durasi;
    saveAnim();
    renderAnimUI();
  };

  const inpFps = document.createElement("input");
  inpFps.type = "number";
  inpFps.min = "5";
  inpFps.max = "120";
  inpFps.value = String(anim.fps || ANIM_FPS);
  inpFps.style.margin = "0";
  inpFps.onchange = () => {
    anim.fps = Math.max(5, Math.min(120, parseInt(inpFps.value, 10) || 30));
    saveAnim();
    renderAnimUI();
  };

  const btnLoop = document.createElement("button");
  btnLoop.textContent = anim.loop ? "Loop: ON" : "Loop: OFF";
  btnLoop.style.cssText =
    "width:auto;margin:0;padding:4px 7px;background:" +
    (anim.loop ? "#0284c7" : "#334155") + ";";
  btnLoop.onclick = () => {
    anim.loop = !anim.loop;
    saveAnim();
    renderAnimUI();
  };

  rowTarget.append(selTipe, selNama, inpDur, inpFps, btnLoop);
  body.appendChild(rowTarget);
  renderAnimControlsBagian(body, anim, rigMode, sendiAktif);
}
function renderAnimControlsBagian(body, anim, rigMode, sendiAktif) {
  const rowPart = document.createElement("div");
  rowPart.style.cssText =
    "display:grid;grid-template-columns:1fr 1fr 1fr 80px;gap:4px;";

  const selSendi = document.createElement("select");
  selSendi.style.margin = "0";
  (rigMode ? ANIM_SENDI : Array.of("root")).forEach(s => {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = s;
    selSendi.appendChild(o);
  });
  selSendi.value = sendiAktif;
  selSendi.onchange = () => {
    animSendi = selSendi.value;
    animKfPilih = null;
    renderAnimUI();
    updateGimbalAnim3D();
  };

  const selMode = document.createElement("select");
  selMode.style.margin = "0";
  Array.of(
    Array.of("rotate", "Rotate (Gimbal)"),
    Array.of("translate", "Move (Gimbal)"),
    Array.of("scale", "Size (Gimbal)")
  ).forEach(pair => {
    const o = document.createElement("option");
    o.value = pair.at(0);
    o.textContent = pair.at(1);
    selMode.appendChild(o);
  });
  selMode.value = animMode;
  selMode.onchange = () => {
    animMode = selMode.value;
    renderAnimUI();
  };

  const selEase = document.createElement("select");
  selEase.style.margin = "0";
  ANIM_EASING.forEach(e => {
    const o = document.createElement("option");
    o.value = e;
    o.textContent = e;
    selEase.appendChild(o);
  });
  selEase.value = (animKfPilih && animKfPilih.easing) || "CubicV2";
  selEase.onchange = () => {
    if (animKfPilih) {
      animKfPilih.easing = selEase.value;
      saveAnim();
    }
  };

  const selArah = document.createElement("select");
  selArah.style.margin = "0";
  ANIM_ARAH.forEach(d => {
    const o = document.createElement("option");
    o.value = d;
    o.textContent = d;
    selArah.appendChild(o);
  });
  selArah.value = (animKfPilih && animKfPilih.arah) || "InOut";
  selArah.onchange = () => {
    if (animKfPilih) {
      animKfPilih.arah = selArah.value;
      saveAnim();
    }
  };

  rowPart.append(selSendi, selMode, selEase, selArah);
  body.appendChild(rowPart);

  const field = animMode === "translate"
    ? "pos"
    : (animMode === "scale" ? "scl" : "rot");
  const sampled = sampelPose(anim, sendiAktif, animFrame);
  const sumber = field === "pos"
    ? sampled.pos
    : (field === "scl" ? sampled.scl : sampled.rot);
  const cur = sumber.slice();
  const minV = field === "scl" ? 0.1 : (field === "pos" ? -10 : -3.14);
  const maxV = field === "scl" ? 4 : (field === "pos" ? 10 : 3.14);

  Array.of("X", "Y", "Z").forEach((axis, i) => {
    const wrap = document.createElement("label");
    wrap.style.cssText =
      "display:grid;grid-template-columns:22px 1fr 48px;gap:6px;" +
      "align-items:center;";
    const sp = document.createElement("span");
    sp.textContent = axis;
    const rng = document.createElement("input");
    rng.type = "range";
    rng.min = String(minV);
    rng.max = String(maxV);
    rng.step = "0.02";
    rng.value = String(cur.at(i));
    rng.style.margin = "0";
    const num = document.createElement("span");
    num.textContent = cur.at(i).toFixed(2);
    rng.oninput = () => {
      cur.splice(i, 1, parseFloat(rng.value));
      num.textContent = cur.at(i).toFixed(2);
      simpanPoseKeFrame(anim, sendiAktif, field, cur);
    };
    wrap.append(sp, rng, num);
    body.appendChild(wrap);
  });

  const rowKf = document.createElement("div");
  rowKf.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";
  const tombolAksi = Array.of(
    Array.of("+ Keyframe", () => {
      simpanPoseKeFrame(anim, sendiAktif, field, cur);
      renderAnimUI();
    }),
    Array.of("Copy KF", () => {
      if (animKfPilih) {
        animClipboardKf = JSON.parse(JSON.stringify(animKfPilih));
      }
    }),
    Array.of("Paste KF", () => {
      if (!animClipboardKf) return;
      const f = Math.round(animFrame);
      anim.keyframes = anim.keyframes.filter(
        k => !(k.sendi === sendiAktif && k.frame === f)
      );
      const baru = JSON.parse(JSON.stringify(animClipboardKf));
      baru.frame = f;
      baru.sendi = sendiAktif;
      anim.keyframes.push(baru);
      animKfPilih = baru;
      saveAnim();
      terapkanPoseAnim(anim, f);
      renderAnimUI();
    }),
    Array.of("Mirror L<->R", () => {
      const pasangan = new Map(
        Array.of(
          Array.of("armL", "armR"),
          Array.of("armR", "armL"),
          Array.of("legL", "legR"),
          Array.of("legR", "legL")
        )
      );
      const lawan = pasangan.get(sendiAktif);
      if (!lawan) return;
      const p = sampelPose(anim, sendiAktif, animFrame);
      simpanPoseKeFrame(
        anim,
        lawan,
        "rot",
        Array.of(p.rot.at(0), -p.rot.at(1), -p.rot.at(2))
      );
      animSendi = lawan;
      renderAnimUI();
    }),
    Array.of("Reset Part", () => {
      simpanPoseKeFrame(
        anim,
        sendiAktif,
        field,
        field === "scl" ? vec1() : vec0()
      );
      renderAnimUI();
    })
  );
  tombolAksi.forEach(pair => {
    const b = document.createElement("button");
    b.textContent = pair.at(0);
    b.style.cssText = "width:auto;margin:0;padding:3px 7px;";
    b.onclick = pair.at(1);
    rowKf.appendChild(b);
  });
  body.appendChild(rowKf);
  renderAnimTimelineBagian(body, anim, sendiAktif);
}
function renderAnimTimelineBagian(body, anim, sendiAktif) {
  const infoFrame = document.createElement("div");
  infoFrame.id = "anim-frame-info";
  infoFrame.style.cssText =
    "display:flex;justify-content:space-between;" +
    "font-size:11px;color:#94a3b8;";
  infoFrame.textContent =
    "Frame " + Math.round(animFrame) + " / " + anim.durasi +
    " (" + (animFrame / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
  body.appendChild(infoFrame);

  const track = document.createElement("div");
  track.style.cssText = Array.of(
    "position:relative;height:52px;background:#090d16;",
    "border:1px solid #38bdf8;border-radius:8px;",
    "cursor:ew-resize;user-select:none;"
  ).join("");
  animTrackEl = track;

  Array.of(0, 0.25, 0.5, 0.75, 1).forEach(r => {
    const tick = document.createElement("span");
    tick.textContent = String(Math.round(r * anim.durasi));
    tick.style.cssText = Array.of(
      "position:absolute;bottom:2px;font-size:9px;",
      "color:#64748b;pointer-events:none;",
      "left:" + (r * 93 + 1.5) + "%"
    ).join("");
    track.appendChild(tick);
  });

  const head = document.createElement("div");
  head.style.cssText = Array.of(
    "position:absolute;top:0;bottom:0;width:3px;",
    "background:#facc15;pointer-events:none;",
    "left:" + (animFrame / Math.max(1, anim.durasi)) * 100 + "%"
  ).join("");
  animHeadEl = head;
  track.appendChild(head);

  track.onpointerdown = e => {
    animDragMode = "scrub";
    const r = track.getBoundingClientRect();
    const u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    animFrame = Math.round(u * anim.durasi);
    head.style.left = (animFrame / Math.max(1, anim.durasi)) * 100 + "%";
    infoFrame.textContent =
      "Frame " + animFrame + " / " + anim.durasi +
      " (" + (animFrame / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
    terapkanPoseAnim(anim, animFrame);
  };

  anim.keyframes
    .filter(k => k.sendi === sendiAktif)
    .forEach(kf => {
      const star = buatBintangKeyframe(kf, anim.durasi);
      star.onpointerdown = ev => {
        ev.stopPropagation();
        animKfPilih = kf;
        animDragMode = "star";
        animDragStar = star;
      };
      star.ondblclick = ev => {
        ev.stopPropagation();
        anim.keyframes = anim.keyframes.filter(x => x !== kf);
        saveAnim();
        renderAnimUI();
      };
      track.appendChild(star);
    });

  body.appendChild(track);
}

loadAnim();
buatPanelAnim();
pasangTombolAnim();

(function loopAnim() {
  requestAnimationFrame(loopAnim);
  const now = performance.now();
  const dt = Math.min(0.05, (now - _lastAnimMs) / 1000);
  _lastAnimMs = now;
  pasangTombolAnim();
  const pid = typeof plotAktifId !== "undefined" ? plotAktifId : null;
  if (pid !== _lastAnimPid) {
    loadAnim(pid);
    renderAnimUI();
  }
  const anim = getAnim();
  if (!anim) return;
  if (animPlay) {
    animFrame += dt * (anim.fps || ANIM_FPS);
    if (animFrame > anim.durasi) {
      animFrame = anim.loop ? 0 : anim.durasi;
      if (!anim.loop) animPlay = false;
    }
    if (animHeadEl) {
      animHeadEl.style.left =
        (animFrame / Math.max(1, anim.durasi)) * 100 + "%";
    }
    const info = document.getElementById("anim-frame-info");
    if (info) {
      info.textContent =
        "Frame " + Math.round(animFrame) + " / " + anim.durasi +
        " (" + (animFrame / (anim.fps || ANIM_FPS)).toFixed(2) + "s)";
    }
    terapkanPoseAnim(anim, animFrame);
  }
  updateGimbalAnim3D();
})();
