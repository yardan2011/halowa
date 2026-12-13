const STORAGE_PLOT_KEY = "GTA_SANDBOX_PLOTS_V1";
let daftarPlot = [];
let plotAktifId = null;
let snapshotEditMode = [];
let snapshotSceneVars = {};
const grupVisualPlot = new THREE.Group();
scene.add(grupVisualPlot);

const LOKASI_PLOT = { x: 0, z: 0, lebar: 60, panjang: 60 };

if (typeof mobil !== "undefined") mobil.visible = false;
if (typeof uangItem !== "undefined") uangItem.visible = false;

function rekamSnapshotEditMode() {
  if (typeof rakitanAktif !== "undefined" && rakitanAktif) return;
  if (typeof sceneVars !== "undefined") snapshotSceneVars = JSON.parse(JSON.stringify(sceneVars));
  snapshotEditMode = semuaObjekKota.map(m => ({
    jenis: m.userData.jenis,
    namaCustom: m.userData.namaCustom || "",
    folder: m.userData.folder || "Folder Utama",
    triggerBy: m.userData.triggerBy || "",
    objVars: JSON.parse(JSON.stringify(m.userData.objVars || {})),
    x: m.position.x, y: m.position.y, z: m.position.z,
    warna: "#" + m.material.color.getHexString(),
    materialType: m.userData.materialType || "plastic",
    customScript: m.userData.customScript || "",
    rx: (m.rotation.x * 180) / Math.PI,
    ry: (m.rotation.y * 180) / Math.PI,
    rz: (m.rotation.z * 180) / Math.PI,
    sx: m.scale.x, sy: m.scale.y, sz: m.scale.z,
    anchored: !!m.userData.anchored,
    collision: m.userData.collision,
    shadow: m.userData.shadow
  }));
}

function pulihkanDariSnapshotEditMode() {
  if (typeof sceneVars !== "undefined") {
    sceneVars = JSON.parse(JSON.stringify(snapshotSceneVars || {}));
    if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
  }
  if (snapshotEditMode.length === 0) return;
  for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
  semuaObjekKota.length = 0;

  snapshotEditMode.forEach(d => {
    const m = taruhObjek(d.jenis, d.x, d.z, d);
    if (m) {
      m.userData.milikPlot = true;
      m.userData.namaCustom = d.namaCustom || "";
      m.userData.folder = d.folder || "Folder Utama";
      m.userData.triggerBy = d.triggerBy || "";
      m.userData.objVars = JSON.parse(JSON.stringify(d.objVars || {}));
      m.userData.customScript = d.customScript || "";
    }
  });
}

function initPlotSystem() {
  const raw = localStorage.getItem(STORAGE_PLOT_KEY);
  if (raw) { try { daftarPlot = JSON.parse(raw); } catch (e) { daftarPlot = []; } }
  if (daftarPlot.length === 0) {
    daftarPlot = [{ id: "plot_" + Date.now(), nama: "Plot Kosong #1", tanggal: new Date().toLocaleDateString("id-ID"), objek: [], vars: {} }];
    simpanSemuaDataPlot();
  }
  renderDaftarPlotUI();
}

function simpanSemuaDataPlot() { localStorage.setItem(STORAGE_PLOT_KEY, JSON.stringify(daftarPlot)); }
function renderDaftarPlotUI() {
  const container = document.getElementById("plot-list-container");
  if (!container) return;
  container.innerHTML = "";

  daftarPlot.forEach((plot) => {
    const isAktif = plot.id === plotAktifId;
    const statusIsi = plot.objek.length === 0 ? "Baseplate Kosong (0 Blok)" : `${plot.objek.length} Blok Terpasang`;
    const card = document.createElement("div");
    card.className = "plot-card" + (isAktif ? " aktif" : "");
    card.innerHTML = `
      <div class="plot-info">
        <b>⬜ ${plot.nama} ${isAktif ? '<span class="badge-aktif">AKTIF</span>' : ""}</b>
        <small>🧱 ${statusIsi} | 📅 ${plot.tanggal}</small>
      </div>
      <div class="plot-actions">
        <button class="btn-hijau" onclick="pilihDanMuatPlot('${plot.id}')">▶️ Pilih</button>
        <button onclick="renamePlot('${plot.id}')">✏️ Rename</button>
        <button onclick="copyPlot('${plot.id}')">📋 Copy</button>
        <button class="btn-merah" onclick="deletePlot('${plot.id}')">🗑️ Hapus</button>
      </div>
    `;
    container.appendChild(card);
  });
}

function tambahPlotBaru() {
  const inputNama = document.getElementById("input-nama-plot-baru");
  const nama = inputNama.value.trim() || ("Plot Kosong #" + (daftarPlot.length + 1));
  inputNama.value = "";
  daftarPlot.push({ id: "plot_" + Date.now() + "_" + Math.floor(Math.random() * 1000), nama, tanggal: new Date().toLocaleDateString("id-ID"), objek: [], vars: {} });
  simpanSemuaDataPlot(); renderDaftarPlotUI();
}

function renamePlot(id) {
  const plot = daftarPlot.find(p => p.id === id);
  if (!plot) return;
  const namaBaru = prompt("Masukkan nama baru untuk plot ini:", plot.nama);
  if (namaBaru === null) return;
  const bersih = namaBaru.trim();
  if (!bersih) return alert("⚠️ Nama plot tidak boleh kosong!");
  plot.nama = bersih; simpanSemuaDataPlot(); renderDaftarPlotUI();
  if (plotAktifId === id) { const hudEl = document.getElementById("hud-plot-nama"); if (hudEl) hudEl.innerText = plot.nama; }
}

function pilihDanMuatPlot(id) {
  const plot = daftarPlot.find(p => p.id === id);
  if (!plot) return;

  if (typeof rakitanAktif !== "undefined" && rakitanAktif) {
    scene.remove(rakitanAktif.grup); rakitanAktif = null; mengemudiRakitan = false;
    const btn = document.getElementById("btn-launch-rakitan");
    if (btn) { btn.innerText = "🚀 Launch Rakitan"; btn.style.background = "#00cc88"; btn.style.color = "#000"; }
  }

  plotAktifId = id;
  for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
  semuaObjekKota.length = 0;

  if (typeof sceneVars !== "undefined") {
    sceneVars = JSON.parse(JSON.stringify(plot.vars || {}));
    if (typeof updateLeaderboardUI === "function") updateLeaderboardUI(true);
  }

  buatBaseplatePlot();
  plot.objek.forEach(d => {
    const m = taruhObjek(d.jenis, LOKASI_PLOT.x + d.relX, LOKASI_PLOT.z + d.relZ, {
      y: d.y, warna: d.warna, materialType: d.materialType || "plastic",
      rx: d.rx, ry: d.ry, rz: d.rz, sx: d.sx, sy: d.sy, sz: d.sz,
      anchored: d.anchored, collision: d.collision, shadow: d.shadow
    });
    if (m) {
      m.userData.milikPlot = true;
      m.userData.namaCustom = d.namaCustom || "";
      m.userData.folder = d.folder || "Folder Utama";
      m.userData.triggerBy = d.triggerBy || "";
      m.userData.objVars = JSON.parse(JSON.stringify(d.objVars || {}));
      m.userData.customScript = d.customScript || "";
    }
  });

  rekamSnapshotEditMode();
  diDalamMobil = false; player.visible = true; player.position.set(0, 1.1, 0);
  document.getElementById("plot-modal").style.display = "none";
  document.getElementById("hud-plot-nama").innerText = plot.nama;
  renderDaftarPlotUI();
}
function savePlotAktif() {
  if (!plotAktifId) return alert("Pilih plot terlebih dahulu!");
  if (typeof rakitanAktif !== "undefined" && rakitanAktif) return alert("⚠️ Klik 'Kembalikan ke Plot' dulu sebelum Save!");
  const plot = daftarPlot.find(p => p.id === plotAktifId);
  if (!plot) return;

  rekamSnapshotEditMode();
  plot.vars = typeof sceneVars !== "undefined" ? JSON.parse(JSON.stringify(sceneVars)) : {};
  plot.objek = semuaObjekKota.map(m => {
    m.userData.milikPlot = true;
    return {
      jenis: m.userData.jenis,
      namaCustom: m.userData.namaCustom || "",
      folder: m.userData.folder || "Folder Utama",
      triggerBy: m.userData.triggerBy || "",
      objVars: JSON.parse(JSON.stringify(m.userData.objVars || {})),
      relX: m.position.x - LOKASI_PLOT.x, y: m.position.y, relZ: m.position.z - LOKASI_PLOT.z,
      warna: "#" + m.material.color.getHexString(),
      materialType: m.userData.materialType || "plastic",
      customScript: m.userData.customScript || "",
      rx: (m.rotation.x * 180) / Math.PI, ry: (m.rotation.y * 180) / Math.PI, rz: (m.rotation.z * 180) / Math.PI,
      sx: m.scale.x, sy: m.scale.y, sz: m.scale.z,
      anchored: !!m.userData.anchored, collision: m.userData.collision, shadow: m.userData.shadow
    };
  });

  plot.tanggal = new Date().toLocaleDateString("id-ID");
  simpanSemuaDataPlot(); renderDaftarPlotUI();
  alert(`✅ Plot "${plot.nama}" berhasil disimpan! (${plot.objek.length} blok)`);
}

function kosongkanPlotAktif() {
  if (!confirm("Kosongkan semua blok di atas baseplate ini?")) return;
  for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
  semuaObjekKota.length = 0; snapshotEditMode = [];
  hapusGagang3D(); hapusHighlight();
}

function copyPlot(id) {
  const sumber = daftarPlot.find(p => p.id === id);
  if (!sumber) return;
  daftarPlot.push({ id: "plot_" + Date.now() + "_" + Math.floor(Math.random() * 1000), nama: sumber.nama + " (Copy)", tanggal: new Date().toLocaleDateString("id-ID"), objek: JSON.parse(JSON.stringify(sumber.objek)), vars: JSON.parse(JSON.stringify(sumber.vars || {})) });
  simpanSemuaDataPlot(); renderDaftarPlotUI();
}

function deletePlot(id) {
  if (daftarPlot.length <= 1) return alert("⚠️ Minimal harus menyisakan 1 plot!");
  const target = daftarPlot.find(p => p.id === id);
  if (!target || !confirm(`Yakin ingin menghapus "${target.nama}" secara permanen?`)) return;
  daftarPlot = daftarPlot.filter(p => p.id !== id);
  simpanSemuaDataPlot();
  if (plotAktifId === id) pilihDanMuatPlot(daftarPlot[0].id);
  else renderDaftarPlotUI();
}

function exportBlueprintPlot() { rekamSnapshotEditMode(); prompt("Salin (Ctrl+C) kode Blueprint:", btoa(JSON.stringify(snapshotEditMode))); }

function importBlueprintPlot() {
  const kode = prompt("Tempel (Ctrl+V) kode Blueprint di sini:");
  if (!kode) return;
  try {
    const data = JSON.parse(atob(kode.trim()));
    for (let i = semuaObjekKota.length - 1; i >= 0; i--) scene.remove(semuaObjekKota[i]);
    semuaObjekKota.length = 0;
    data.forEach(d => {
      const m = taruhObjek(d.jenis, d.x, d.z, d);
      if (m) { m.userData.namaCustom = d.namaCustom || ""; m.userData.triggerBy = d.triggerBy || ""; m.userData.objVars = d.objVars || {}; m.userData.customScript = d.customScript || ""; }
    });
    rekamSnapshotEditMode(); alert("✅ Blueprint berhasil dimuat!");
  } catch (e) { alert("❌ Kode Blueprint tidak valid!"); }
}

function spawnPresetJetTempur() {
  if (typeof rakitanAktif !== "undefined" && rakitanAktif) kembalikanRakitanKePlot();
  [
    { jenis: "lantai", x: 0, y: 0.6, z: 0, sx: 0.7, sy: 1, sz: 1.4, warna: "#334155", materialType: "metal", anchored: false },
    { jenis: "pilot_seat", x: 0, y: 1.5, z: -1, warna: "#0ea5e9", anchored: false },
    { jenis: "jet_turbine", x: -2.2, y: 1.2, z: 2.5, warna: "#e2e8f0", anchored: false },
    { jenis: "jet_turbine", x: 2.2, y: 1.2, z: 2.5, warna: "#e2e8f0", anchored: false },
    { jenis: "big_cannon", x: 0, y: 1.2, z: -4.2, warna: "#ef4444", anchored: false },
    { jenis: "magnet", x: 0, y: 1.2, z: 3.5, warna: "#f59e0b", anchored: false }
  ].forEach(d => taruhObjek(d.jenis, d.x, d.z, d));
  rekamSnapshotEditMode(); alert("✈️ Preset Jet Tempur siap! Klik '🚀 Launch Rakitan' untuk terbang!");
}

function buatBaseplatePlot() {
  while (grupVisualPlot.children.length > 0) grupVisualPlot.remove(grupVisualPlot.children[0]);
  const baseplate = new THREE.Mesh(new THREE.BoxGeometry(LOKASI_PLOT.lebar, 0.2, LOKASI_PLOT.panjang), new THREE.MeshStandardMaterial({ color: 0x555b61 }));
  baseplate.position.set(LOKASI_PLOT.x, 0.1, LOKASI_PLOT.z); baseplate.receiveShadow = true;
  grupVisualPlot.add(baseplate);
}

function toggleMenuPlot() {
  const modal = document.getElementById("plot-modal");
  const buka = modal.style.display === "none";
  if (buka) renderDaftarPlotUI();
  modal.style.display = buka ? "flex" : "none";
}

window.addEventListener("keydown", (e) => {
  if (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA") return;
  if (e.code === "KeyP") toggleMenuPlot();
});

initPlotSystem();
