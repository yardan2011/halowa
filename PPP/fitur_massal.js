// =========================================================
// MODUL FITUR MASSAL, CUACA, NPC & CONSOLE PERINTAH (/)
// =========================================================

let hujanAktif = false;
const partikelHujan = [];
const daftarNpcMassal = [];

function buatHujan() {
  if (partikelHujan.length > 0) return;
  const geo = new THREE.BoxGeometry(0.08, 0.9, 0.08);
  const mat = new THREE.MeshBasicMaterial({ color: 0xaaddff, transparent: true, opacity: 0.65 });
  for (let i = 0; i < 180; i++) {
    const tetes = new THREE.Mesh(geo, mat);
    tetes.position.set(
      player.position.x + (Math.random() - 0.5) * 90,
      Math.random() * 40 + 5,
      player.position.z + (Math.random() - 0.5) * 90
    );
    scene.add(tetes);
    partikelHujan.push(tetes);
  }
}

function hapusHujan() {
  partikelHujan.forEach(t => scene.remove(t));
  partikelHujan.length = 0;
}

function toggleHujan(status) {
  hujanAktif = status !== undefined ? status : !hujanAktif;
  if (hujanAktif) buatHujan();
  else hapusHujan();
}

function spawnNpcMassal(jumlah = 5) {
  for (let i = 0; i < jumlah; i++) {
    const npc = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2, 1),
      new THREE.MeshStandardMaterial({ color: Math.random() * 0xffffff })
    );
    npc.position.set(
      player.position.x + (Math.random() - 0.5) * 40,
      1.1,
      player.position.z + (Math.random() - 0.5) * 40
    );
    npc.castShadow = true;
    scene.add(npc);
    daftarNpcMassal.push({ mesh: npc, arah: Math.random() * Math.PI * 2, gantiTimer: 60 });
  }
}

function hapusSemuaNpc() {
  daftarNpcMassal.forEach(n => scene.remove(n.mesh));
  daftarNpcMassal.length = 0;
}

// Console Perintah Developer (Tekan tombol / untuk buka/tutup)
const devConsoleEl = document.getElementById("dev-console");
const consoleLogEl = document.getElementById("console-log");
const consoleInputEl = document.getElementById("console-input");

function tulisLogConsole(teks) {
  if (!consoleLogEl) return;
  consoleLogEl.innerHTML += `<div>${teks}</div>`;
  consoleLogEl.scrollTop = consoleLogEl.scrollHeight;
}

window.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement !== consoleInputEl && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
    e.preventDefault();
    if (devConsoleEl) {
      const buka = devConsoleEl.style.display === "none";
      devConsoleEl.style.display = buka ? "block" : "none";
      if (buka && consoleInputEl) consoleInputEl.focus();
    }
  }
});

if (consoleInputEl) {
  consoleInputEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const raw = consoleInputEl.value.trim();
    consoleInputEl.value = "";
    if (!raw) return;

    tulisLogConsole(`> ${raw}`);
    const parts = raw.toLowerCase().split(" ");
    const cmd = parts[0];
    const arg = parseInt(parts[1]) || 0;

    if (cmd === "help") {
      tulisLogConsole("Perintah: <b>uang [jumlah]</b>, <b>hujan</b>, <b>cerah</b>, <b>npc [jumlah]</b>, <b>clearnpc</b>, <b>tp [x] [z]</b>");
    } else if (cmd === "uang") {
      totalUang += arg || 5000;
      if (typeof simpanUangKeBrowser === "function") simpanUangKeBrowser();
      else document.getElementById("uang").innerText = totalUang;
      tulisLogConsole(`💵 Uang ditambahkan! Total: $${totalUang}`);
    } else if (cmd === "hujan") {
      toggleHujan(true);
      tulisLogConsole("🌧️ Cuaca diubah menjadi hujan.");
    } else if (cmd === "cerah") {
      toggleHujan(false);
      tulisLogConsole("☀️ Cuaca kembali cerah.");
    } else if (cmd === "npc") {
      const jml = Math.min(30, arg || 5);
      spawnNpcMassal(jml);
      tulisLogConsole(`🧍 Memunculkan ${jml} NPC.`);
    } else if (cmd === "clearnpc") {
      hapusSemuaNpc();
      tulisLogConsole("🧹 Semua NPC dihapus.");
    } else if (cmd === "tp") {
      const tx = parseFloat(parts[1]) || 0;
      const tz = parseFloat(parts[2]) || 0;
      player.position.set(tx, 3, tz);
      tulisLogConsole(`🌀 Teleport ke X:${tx}, Z:${tz}`);
    } else {
      tulisLogConsole("⚠️ Perintah tidak dikenal. Ketik <b>help</b>.");
    }
  });
}

function loopFiturMassal() {
  requestAnimationFrame(loopFiturMassal);

  const elJmlObjek = document.getElementById("jml-objek");
  if (elJmlObjek && typeof semuaObjekKota !== "undefined") {
    elJmlObjek.innerText = semuaObjekKota.length;
  }

  if (hujanAktif) {
    partikelHujan.forEach(t => {
      t.position.y -= 0.85;
      if (t.position.y < 0) {
        t.position.y = 35 + Math.random() * 10;
        t.position.x = player.position.x + (Math.random() - 0.5) * 90;
        t.position.z = player.position.z + (Math.random() - 0.5) * 90;
      }
    });
  }

  daftarNpcMassal.forEach(n => {
    n.gantiTimer--;
    if (n.gantiTimer <= 0) {
      n.arah = Math.random() * Math.PI * 2;
      n.gantiTimer = 60 + Math.floor(Math.random() * 90);
    }
    n.mesh.rotation.y = n.arah;
    n.mesh.position.x -= Math.sin(n.arah) * 0.06;
    n.mesh.position.z -= Math.cos(n.arah) * 0.06;
  });
}
loopFiturMassal();
