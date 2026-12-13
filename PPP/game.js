const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25)); // Hemat GPU & RAM Firefox
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const player = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial({ color: 0x00ffcc }));
player.position.set(0, 1.2, 0);
player.castShadow = true;
scene.add(player);

const mobil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 4.2), new THREE.MeshStandardMaterial({ color: 0xff2222 }));
mobil.position.set(-4, 0.6, -6);
mobil.castShadow = true;
mobil.visible = false;
scene.add(mobil);

const uangItem = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffd700 }));
uangItem.position.set(6, 4.5, 10.5);
uangItem.visible = false;
scene.add(uangItem);

let diDalamMobil = false, totalUang = 2500, velY = 0, keys = {}, diTanah = true;
let modeFirstPerson = false, camYaw = 0, camPitch = 0.25, sedangPutarKamera = false;
const downRay = new THREE.Raycaster(), wallRay = new THREE.Raycaster(), upRay = new THREE.Raycaster();

window.addEventListener("blur", () => { keys = {}; sedangPutarKamera = false; });
window.addEventListener("mousedown", (e) => {
  if (e.target.tagName !== "CANVAS") {
    if (!e.target.classList.contains("mob-btn")) keys = {};
    return;
  }
  if (!modeDev && (e.button === 0 || e.button === 2)) sedangPutarKamera = true;
});
window.addEventListener("mouseup", () => { sedangPutarKamera = false; });
window.addEventListener("contextmenu", (e) => { if (!modeDev) e.preventDefault(); });

window.addEventListener("mousemove", (e) => {
  if (typeof modeFreecam !== "undefined" && modeFreecam) return;
  if (!modeDev && sedangPutarKamera) {
    camYaw -= e.movementX * 0.006;
    camPitch = Math.max(modeFirstPerson ? -1.4 : -0.2, Math.min(1.4, camPitch + e.movementY * 0.006));
  }
});

window.addEventListener("keydown", (e) => {
  if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
  keys[e.code] = true;
  if (e.code === "KeyC" && !e.ctrlKey) {
    modeFirstPerson = !modeFirstPerson;
    player.visible = !diDalamMobil && !modeFirstPerson;
    camPitch = modeFirstPerson ? 0 : 0.25;
  }
  if (e.code === "KeyF" && !modeFreecam && mobil.visible) {
    if (!diDalamMobil && player.position.distanceTo(mobil.position) < 4.5) {
      diDalamMobil = true; player.visible = false;
      document.getElementById("status").innerText = "Mengemudi";
    } else if (diDalamMobil) {
      diDalamMobil = false; player.visible = !modeFirstPerson;
      player.position.set(mobil.position.x + 2.5, mobil.position.y + 1, mobil.position.z);
      document.getElementById("status").innerText = "Jalan Kaki";
    }
  }
});
window.addEventListener("keyup", (e) => { keys[e.code] = false; });
function cariTinggiLantai(x, ySekarang, z, tinggiAktor) {
  const objekSolid = semuaObjekKota.filter(o => o.userData.collision && o.visible);
  const pijakanPlot = typeof grupVisualPlot !== "undefined" ? grupVisualPlot.children : [];
  const titikAsal = new THREE.Vector3(x, ySekarang + 0.35, z);
  downRay.set(titikAsal, new THREE.Vector3(0, -1, 0));
  const kena = downRay.intersectObjects([ground, ...pijakanPlot, ...objekSolid]);
  if (kena.length > 0) return kena[0].point.y + (tinggiAktor / 2);
  return tinggiAktor / 2;
}

function cekBenturanAtas(x, ySekarang, z, tinggiAktor, jarakNaik) {
  const objekSolid = semuaObjekKota.filter(o => o.userData.collision && o.visible);
  if (objekSolid.length === 0) return null;
  const titikDada = new THREE.Vector3(x, ySekarang, z);
  upRay.set(titikDada, new THREE.Vector3(0, 1, 0));
  const kena = upRay.intersectObjects(objekSolid);
  const batasKepala = (tinggiAktor / 2) + Math.max(0.15, jarakNaik);
  if (kena.length > 0 && kena[0].distance <= batasKepala) {
    return kena[0].point.y - (tinggiAktor / 2) - 0.02;
  }
  return null;
}

function nabrakDinding(posBaru, arahGerak, radius, tinggiKaki) {
  if (arahGerak.lengthSq() === 0) return false;
  const objekSolid = semuaObjekKota.filter(o => o.userData.collision && o.visible);
  const titikPinggang = new THREE.Vector3(posBaru.x, tinggiKaki + 0.85, posBaru.z);
  wallRay.set(titikPinggang, arahGerak.clone().normalize());
  const kena = wallRay.intersectObjects(objekSolid);
  return kena.length > 0 && kena[0].distance < radius;
}

function animate() {
  requestAnimationFrame(animate);
  if (typeof modeFreecam !== "undefined" && modeFreecam) updateFreecam(keys);
  else if (typeof mengemudiRakitan === "undefined" || !mengemudiRakitan) {
    if (diDalamMobil) {
      const lamaPos = mobil.position.clone();
      const arahMobil = new THREE.Vector3(-Math.sin(mobil.rotation.y), 0, -Math.cos(mobil.rotation.y));
      if (keys["KeyW"]) {
        mobil.position.addScaledVector(arahMobil, 0.6);
        if (keys["KeyA"]) mobil.rotation.y += 0.04;
        if (keys["KeyD"]) mobil.rotation.y -= 0.04;
      }
      if (keys["KeyS"]) mobil.position.addScaledVector(arahMobil, -0.35);
      if (nabrakDinding(mobil.position, arahMobil, 2.2, mobil.position.y - 0.6)) mobil.position.copy(lamaPos);
      mobil.position.y = cariTinggiLantai(mobil.position.x, mobil.position.y, mobil.position.z, 1.2);
    } else {
      const speed = 0.24;
      const majuX = -Math.sin(camYaw), majuZ = -Math.cos(camYaw);
      const kananX = Math.cos(camYaw), kananZ = -Math.sin(camYaw);
      const gerakVec = new THREE.Vector3(0, 0, 0);

      if (keys["KeyW"]) { gerakVec.x += majuX; gerakVec.z += majuZ; }
      if (keys["KeyS"]) { gerakVec.x -= majuX; gerakVec.z -= majuZ; }
      if (keys["KeyA"]) { gerakVec.x -= kananX; gerakVec.z -= kananZ; }
      if (keys["KeyD"]) { gerakVec.x += kananX; gerakVec.z += kananZ; }

      if (gerakVec.lengthSq() > 0) {
        gerakVec.normalize();
        player.rotation.y = camYaw;
        const targetPos = player.position.clone().addScaledVector(gerakVec, speed);
        if (!nabrakDinding(targetPos, gerakVec, 0.65, player.position.y - 1)) {
          player.position.x = targetPos.x;
          player.position.z = targetPos.z;
        }
      }

      const targetY = cariTinggiLantai(player.position.x, player.position.y, player.position.z, 2);
      if (keys["Space"] && diTanah) { velY = 0.28; diTanah = false; }

      // Cek benturan kepala ke atas saat melompat ke bawah objek solid (Collision = ON)
      if (velY > 0) {
        const batasAtapY = cekBenturanAtas(player.position.x, player.position.y, player.position.z, 2, velY);
        if (batasAtapY !== null && player.position.y + velY >= batasAtapY) {
          player.position.y = Math.max(targetY, batasAtapY);
          velY = 0;
        } else {
          player.position.y += velY;
        }
      } else {
        player.position.y += velY;
      }

      if (player.position.y > targetY + 0.05) { velY -= 0.016; diTanah = false; }
      else { player.position.y = targetY; velY = 0; diTanah = true; }
    }
    const target = diDalamMobil ? mobil : player;
    if (modeFirstPerson) {
      camera.rotation.order = "YXZ";
      camera.position.set(target.position.x, target.position.y + (diDalamMobil ? 0.9 : 0.7), target.position.z);
      camera.rotation.y = camYaw; camera.rotation.x = -camPitch;
    } else {
      const jarak = diDalamMobil ? 11 : 8;
      camera.position.set(
        target.position.x + jarak * Math.sin(camYaw) * Math.cos(camPitch),
        Math.max(0.8, target.position.y + jarak * Math.sin(camPitch) + 2),
        target.position.z + jarak * Math.cos(camYaw) * Math.cos(camPitch)
      );
      camera.lookAt(target.position.x, target.position.y + 1, target.position.z);
    }
  }

  if (typeof modeDev !== "undefined" && modeDev) {
    document.getElementById("info-koordinat").innerText = `X:${Math.round(camera.position.x)} Y:${Math.round(camera.position.y)} Z:${Math.round(camera.position.z)}`;
  }
  renderer.render(scene, camera);
}
animate();

// =========================================================
// KONTROL SENTUH MOBILE & KLIK TOMBOL LAYAR (HP + PC)
// =========================================================
function toggleMobileUI() {
  const el = document.getElementById("mobile-controls");
  if (!el) return;
  el.style.display = (el.style.display === "none") ? "block" : "none";
}

if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
  const el = document.getElementById("mobile-controls");
  if (el) el.style.display = "block";
}

document.querySelectorAll(".mob-btn[data-key]").forEach(btn => {
  const kode = btn.getAttribute("data-key");
  const tekan = (e) => { e.preventDefault(); e.stopPropagation(); keys[kode] = true; };
  const lepas = (e) => { e.preventDefault(); e.stopPropagation(); keys[kode] = false; };

  btn.addEventListener("touchstart", tekan, { passive: false });
  btn.addEventListener("touchend", lepas, { passive: false });
  btn.addEventListener("touchcancel", lepas, { passive: false });
  btn.addEventListener("mousedown", tekan);
  btn.addEventListener("mouseup", lepas);
  btn.addEventListener("mouseleave", lepas);
});

let touchLastX = 0, touchLastY = 0, pinchDistAwal = 0;

renderer.domElement.addEventListener("touchstart", (e) => {
  if (e.touches.length === 1) {
    const t = e.touches[0];
    touchLastX = t.clientX; touchLastY = t.clientY;
    if (modeDev) {
      window.dispatchEvent(new MouseEvent("mousemove", { clientX: t.clientX, clientY: t.clientY }));
      window.dispatchEvent(new MouseEvent("mousedown", { button: 0, clientX: t.clientX, clientY: t.clientY }));
    }
  } else if (e.touches.length === 2) {
    pinchDistAwal = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  }
}, { passive: true });

renderer.domElement.addEventListener("touchmove", (e) => {
  if (e.touches.length === 1) {
    const t = e.touches[0];
    if (modeDev) {
      window.dispatchEvent(new MouseEvent("mousemove", {
        clientX: t.clientX, clientY: t.clientY,
        movementX: t.clientX - touchLastX, movementY: t.clientY - touchLastY
      }));
    } else {
      camYaw -= (t.clientX - touchLastX) * 0.007;
      camPitch = Math.max(-0.2, Math.min(1.4, camPitch + (t.clientY - touchLastY) * 0.007));
    }
    touchLastX = t.clientX; touchLastY = t.clientY;
  } else if (e.touches.length === 2) {
    const distBaru = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    camera.fov = Math.max(45, Math.min(100, camera.fov + (pinchDistAwal - distBaru) * 0.05));
    camera.updateProjectionMatrix();
    pinchDistAwal = distBaru;
  }
}, { passive: true });

renderer.domElement.addEventListener("touchend", () => {
  if (modeDev) window.dispatchEvent(new MouseEvent("mouseup", { button: 0 }));
}, { passive: true });
