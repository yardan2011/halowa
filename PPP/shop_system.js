const STORAGE_INV_KEY = "GTA_SANDBOX_INVENTORY_V1";
const STORAGE_UANG_KEY = "GTA_SANDBOX_UANG_V1";

const OBJEK_DASAR_GRATIS = [
  { id: "lantai", label: "⬜ Lantai / Plat" },
  { id: "tangga", label: "🪜 Tangga / Ramp" },
  { id: "checkpoint", label: "🚩 Checkpoint Obby" },
  { id: "rumah", label: "🧱 Blok / Dinding" },
  { id: "gedung", label: "🏢 Pilar / Gedung" },
  { id: "jalan", label: "🛣️ Jalan Aspal" },
  { id: "pohon", label: "🌲 Pohon" },
  { id: "lampu", label: "💡 Tiang Lampu" }
];

const KATALOG_SHOP = [
  { id: "boat_motor", nama: "Boat Motor", kategori: "Mesin & Pendorong", harga: 150, ikon: "🚤", desc: "Motor penggerak standar." },
  { id: "thruster", nama: "Rocket Thruster", kategori: "Mesin & Pendorong", harga: 350, ikon: "🔥", desc: "Pendorong roket bertenaga." },
  { id: "ultra_thruster", nama: "Ultra Thruster", kategori: "Mesin & Pendorong", harga: 700, ikon: "🚀", desc: "Roket kecepatan tinggi." },
  { id: "jet_turbine", nama: "Jet Turbine", kategori: "Mesin & Pendorong", harga: 1200, ikon: "✈️", desc: "Turbin pesawat terbang!" },
  { id: "balloon_block", nama: "Balon Udara", kategori: "Mesin & Pendorong", harga: 250, ikon: "🎈", desc: "Mengangkat rakitan melayang." },
  { id: "wheel_std", nama: "Roda Mobil", kategori: "Roda & Kursi", harga: 100, ikon: "🛞", desc: "Roda kendaraan darat." },
  { id: "wheel_monster", nama: "Monster Wheel", kategori: "Roda & Kursi", harga: 280, ikon: "🚜", desc: "Roda raksasa offroad." },
  { id: "car_seat", nama: "Car Seat", kategori: "Roda & Kursi", harga: 120, ikon: "💺", desc: "Kursi kemudi kendaraan." },
  { id: "pilot_seat", nama: "Pilot Seat", kategori: "Roda & Kursi", harga: 450, ikon: "🎮", desc: "Kursi kokpit terbang!" },
  { id: "switch_btn", nama: "Push Button (Tombol)", kategori: "Senjata & Utilitas", harga: 150, ikon: "🔘", desc: "Tombol injak untuk script/pintu." },
  { id: "toggle_lever", nama: "Toggle Switch (Saklar)", kategori: "Senjata & Utilitas", harga: 200, ikon: "🎛️", desc: "Saklar klik ON/OFF permanen." },
  { id: "auto_door", nama: "Auto Door (Pintu)", kategori: "Senjata & Utilitas", harga: 300, ikon: "🚪", desc: "Pintu terbuka saat saklar ON." },
  { id: "spinner_motor", nama: "Spinner Motor", kategori: "Senjata & Utilitas", harga: 350, ikon: "🔄", desc: "Memutar objek saat saklar ON." },
  { id: "jump_pad", nama: "Jump Pad (Trampolin)", kategori: "Senjata & Utilitas", harga: 250, ikon: "🦘", desc: "Melontarkan pemain tinggi!" },
  { id: "speed_pad", nama: "Speed Booster Pad", kategori: "Senjata & Utilitas", harga: 250, ikon: "⚡", desc: "Karpet pendorong lari cepat." },
  { id: "wind_fan", nama: "Wind Fan (Kipas)", kategori: "Senjata & Utilitas", harga: 320, ikon: "🌀", desc: "Menerbangkan pemain saat ON." },
  { id: "lava_block", nama: "Lava Block (Obby)", kategori: "Senjata & Utilitas", harga: 120, ikon: "🔥", desc: "Mengembalikan pemain ke Checkpoint!" },
  { id: "spike_trap", nama: "Spike Trap (Duri)", kategori: "Senjata & Utilitas", harga: 180, ikon: "🧱", desc: "Jebakan duri rintangan Obby." },
  { id: "tnt_barrel", nama: "TNT Explosive Barrel", kategori: "Senjata & Utilitas", harga: 220, ikon: "🛢️", desc: "Tong peledak saat saklar ON." },
  { id: "spotlight_block", nama: "Spotlight Lamp", kategori: "Senjata & Utilitas", harga: 150, ikon: "💡", desc: "Lampu sorot menyala saat ON." },
  { id: "cctv_camera", nama: "Kamera CCTV", kategori: "Senjata & Utilitas", harga: 350, ikon: "📹", desc: "Kamera pengawas 3D. Bisa dianimasikan & diintip!" },
  { id: "treasure_chest", nama: "Treasure Chest", kategori: "Senjata & Utilitas", harga: 400, ikon: "💎", desc: "Peti hadiah +$500 saat disentuh." },
  { id: "cannon", nama: "Cannon (Meriam)", kategori: "Senjata & Utilitas", harga: 300, ikon: "💣", desc: "Meriam tembak tombol G." },
  { id: "big_cannon", nama: "Big Cannon", kategori: "Senjata & Utilitas", harga: 650, ikon: "💥", desc: "Meriam raksasa ledakan besar." },
  { id: "harpoon", nama: "Harpoon Launcher", kategori: "Senjata & Utilitas", harga: 400, ikon: "🪝", desc: "Peluncur jangkar penarik." },
  { id: "portal", nama: "Portal Block", kategori: "Senjata & Utilitas", harga: 800, ikon: "🌀", desc: "Teleportasi antar 2 portal!" },
  { id: "magnet", nama: "Magnet Block", kategori: "Senjata & Utilitas", harga: 500, ikon: "🧲", desc: "Tarik blok sekitar (tombol M)." },
  { id: "hinge", nama: "Hinge / Engsel", kategori: "Senjata & Utilitas", harga: 180, ikon: "⚙️", desc: "Poros sambungan mekanik." }
];
let inventoryMekanik = {};
let kategoriShopAktif = "Semua";

function initShopSystem() {
  const savedUang = localStorage.getItem(STORAGE_UANG_KEY);
  if (savedUang !== null && !isNaN(parseInt(savedUang))) totalUang = parseInt(savedUang);

  const rawInv = localStorage.getItem(STORAGE_INV_KEY);
  if (rawInv) {
    try { inventoryMekanik = JSON.parse(rawInv); } catch (e) { inventoryMekanik = {}; }
  }
  KATALOG_SHOP.forEach(item => {
    if (inventoryMekanik[item.id] === undefined) {
      inventoryMekanik[item.id] = ["car_seat", "wheel_std", "boat_motor"].includes(item.id) ? 4 : 0;
    }
  });
  simpanInventory();
  sinkronDropdownBuild();
}

function simpanUangKeBrowser() {
  localStorage.setItem(STORAGE_UANG_KEY, String(totalUang));
  const elHud = document.getElementById("uang");
  if (elHud) elHud.innerText = totalUang;
}

function simpanInventory() {
  localStorage.setItem(STORAGE_INV_KEY, JSON.stringify(inventoryMekanik));
  sinkronDropdownBuild();
}

function sinkronDropdownBuild() {
  const sel = document.getElementById("pilih-objek");
  if (!sel) return;
  const pilihanSebelumnya = sel.value;
  sel.innerHTML = "";

  const grpDasar = document.createElement("optgroup");
  grpDasar.label = "📦 Blok Dasar & Obby (Gratis)";
  OBJEK_DASAR_GRATIS.forEach(b => {
    const opt = document.createElement("option");
    opt.value = b.id; opt.textContent = b.label;
    grpDasar.appendChild(opt);
  });
  sel.appendChild(grpDasar);

  const grpShop = document.createElement("optgroup");
  grpShop.label = "🚀 Komponen Shop (Inventory)";
  KATALOG_SHOP.forEach(item => {
    const stok = inventoryMekanik[item.id] || 0;
    const opt = document.createElement("option");
    opt.value = item.id; opt.textContent = `${item.ikon} ${item.nama} (Stok: ${stok})`;
    grpShop.appendChild(opt);
  });
  sel.appendChild(grpShop);

  if (pilihanSebelumnya) sel.value = pilihanSebelumnya;
  if (!sel.value) sel.value = "lantai";
}

function toggleShopModal() {
  const modal = document.getElementById("shop-modal");
  const buka = modal.style.display === "none";
  if (buka) renderShopUI();
  modal.style.display = buka ? "flex" : "none";
}

function filterKategoriShop(kat, btnEl) {
  kategoriShopAktif = kat;
  document.querySelectorAll(".shop-tab").forEach(b => b.classList.remove("aktif"));
  if (btnEl) btnEl.classList.add("aktif");
  renderShopUI();
}

function beliItemShop(idItem, jumlah = 1) {
  const item = KATALOG_SHOP.find(i => i.id === idItem);
  if (!item) return;
  const totalHarga = item.harga * jumlah;
  if (totalUang < totalHarga) return alert(`❌ Uang tidak cukup! Butuh $${totalHarga}.`);
  totalUang -= totalHarga;
  inventoryMekanik[idItem] = (inventoryMekanik[idItem] || 0) + jumlah;
  simpanUangKeBrowser(); simpanInventory(); renderShopUI();
}

function renderShopUI() {
  const saldoEl = document.getElementById("shop-saldo");
  if (saldoEl) saldoEl.innerText = totalUang;
  const grid = document.getElementById("shop-items-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const list = kategoriShopAktif === "Semua" ? KATALOG_SHOP : KATALOG_SHOP.filter(i => i.kategori === kategoriShopAktif);
  list.forEach(item => {
    const stok = inventoryMekanik[item.id] || 0;
    const card = document.createElement("div");
    card.className = "shop-card";
    card.innerHTML = `
      <div class="shop-card-top"><span class="shop-ikon">${item.ikon}</span><span class="shop-stok">Stok: <b>${stok}</b></span></div>
      <div class="shop-nama">${item.nama}</div>
      <div class="shop-kat">${item.kategori}</div>
      <div class="shop-desc">${item.desc}</div>
      <div class="shop-buy-row">
        <button class="btn-hijau" onclick="beliItemShop('${item.id}', 1)">Beli 1 ($${item.harga})</button>
        <button onclick="beliItemShop('${item.id}', 5)">+5 ($${item.harga * 5})</button>
      </div>
    `;
    grid.appendChild(card);
  });
}

window.addEventListener("load", () => { initShopSystem(); });

// =========================================================
// MODEL 3D KAMERA CCTV & SISTEM INTIP KAMERA (lihatCCTV)
// =========================================================
if (typeof buatGeometriDanMaterial === "function" && !buatGeometriDanMaterial._cctvHooked) {
  const _asliGeoCctv = buatGeometriDanMaterial;
  buatGeometriDanMaterial = function (jenis, warnaCustom) {
    if (jenis === "cctv_camera") {
      const geo = new THREE.BoxGeometry(0.7, 0.55, 1.1);
      const mat = new THREE.MeshStandardMaterial({ color: warnaCustom || 0xf8fafc, roughness: 0.3, metalness: 0.4 });
      return { geo, mat, tinggiDasar: 0.8 };
    }
    return _asliGeoCctv(jenis, warnaCustom);
  };
  buatGeometriDanMaterial._cctvHooked = true;
}

let kameraCctvAktif = null;
let _camLookAtAsli = null;

window.lihatCCTV = function (namaCctv) {
  const target = typeof cariObjekBerdasarkanNama === "function" ? cariObjekBerdasarkanNama(namaCctv) : null;
  if (!target) return alert(`⚠️ CCTV "${namaCctv}" tidak ditemukan!`);
  kameraCctvAktif = target;

  if (typeof camera !== "undefined" && !_camLookAtAsli) {
    _camLookAtAsli = camera.lookAt.bind(camera);
    camera.lookAt = function (x, y, z) {
      if (kameraCctvAktif) {
        const posLensa = kameraCctvAktif.position.clone();
        const arahDepan = new THREE.Vector3(0, -0.15, -1).applyQuaternion(kameraCctvAktif.quaternion);
        camera.position.copy(posLensa).addScaledVector(arahDepan, 0.9);
        return _camLookAtAsli(posLensa.clone().addScaledVector(arahDepan, 15));
      }
      return _camLookAtAsli(x, y, z);
    };
  }

  let banner = document.getElementById("cctv-live-overlay");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "cctv-live-overlay";
    banner.style.cssText = "position:fixed; top:16px; left:50%; transform:translateX(-50%); background:rgba(9,13,22,0.9); border:2px solid #ef4444; color:#f8fafc; padding:8px 16px; border-radius:10px; z-index:4500; display:flex; align-items:center; gap:12px; font-family:monospace;";
    document.body.appendChild(banner);
  }
  banner.innerHTML = `<span style="color:#ef4444; font-weight:bold;">🔴 REC LIVE: ${namaCctv}</span><button class="btn-merah" onclick="keluarCCTV()" style="width:auto; margin:0; padding:3px 10px;">✖ Keluar (ESC)</button>`;
  banner.style.display = "flex";
};

window.keluarCCTV = function () {
  kameraCctvAktif = null;
  const banner = document.getElementById("cctv-live-overlay");
  if (banner) banner.style.display = "none";
};

window.addEventListener("keydown", (e) => { if (e.code === "Escape" && kameraCctvAktif) keluarCCTV(); });

(function loopCctvInline() {
  requestAnimationFrame(loopCctvInline);
  if (document.hidden) return;
  const blink = Math.floor(performance.now() / 500) % 2 === 0;
  if (typeof semuaObjekKota !== "undefined") {
    semuaObjekKota.forEach(o => {
      if (o.userData.jenis === "cctv_camera") {
        if (!o.userData.cctvBuilt) {
          o.userData.cctvBuilt = true;
          const lensa = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9 }));
          lensa.rotation.x = Math.PI / 2; lensa.position.set(0, -0.02, -0.62);
          const kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
          kaca.rotation.x = Math.PI / 2; kaca.position.set(0, -0.02, -0.73);
          const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
          led.position.set(0.22, 0.16, -0.56);
          const braket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.45), new THREE.MeshStandardMaterial({ color: 0x334155 }));
          braket.position.set(0, -0.1, 0.72);
          o.add(lensa, kaca, led, braket);
          o.userData.cctvLed = led;
        }
        if (o.userData.cctvLed) o.userData.cctvLed.visible = blink;
      }
    });
  }
})();
