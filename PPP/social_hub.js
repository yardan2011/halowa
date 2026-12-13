const SOC_UID_KEY = "GTA_SANDBOX_USER_ID";
const SOC_SESSION_KEY = "GTA_SANDBOX_SESSION_UID";
const SOC_ACCOUNTS_KEY = "GTA_SANDBOX_ACCOUNTS_V1";
const SOC_PROFILES_KEY = "GTA_SANDBOX_PROFILES_V1";
const SOC_PUB_KEY = "GTA_SANDBOX_PUB_PLOTS_V1";
const SOC_FRIENDS_KEY = "GTA_SANDBOX_FRIENDS_V1";
const SOC_CHAT_KEY = "GTA_SANDBOX_CHAT_ROOMS_V1";
const SOC_PRIV_PREFIX = "GTA_SANDBOX_PLOTS_USER_";
const SOC_CHAN = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("GTA_SANDBOX_SOCIAL_BUS")
  : null;

function socBaca(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function socTulis(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
  if (SOC_CHAN) SOC_CHAN.postMessage({ key, ts: Date.now() });
}

function socGetUid() {
  return (
    localStorage.getItem(SOC_SESSION_KEY) ||
    localStorage.getItem(SOC_UID_KEY) ||
    "usr_default"
  );
}

function socAvatarSekarang() {
  if (typeof configAvatarPemain !== "undefined" && configAvatarPemain) {
    return JSON.parse(JSON.stringify(configAvatarPemain));
  }
  return {
    preset: "r6",
    kulit: "#facc15",
    baju: "#0284c7",
    celana: "#1e293b",
    topi: "none",
    kacamata: "none",
    punggung: "none"
  };
}

function socPastikanProfilSaya() {
  const uid = socGetUid();
  const map = socBaca(SOC_PROFILES_KEY, {});
  const curRoom = typeof socGetRoomIdAktif === "function"
    ? socGetRoomIdAktif()
    : "lobby";
  if (!map[uid]) {
    const ekor = uid.slice(-4);
    map[uid] = {
      userId: uid,
      username: uid.replace(/^usr_/, "") || "user_" + ekor,
      displayName: uid.replace(/^usr_/, "") || "User #" + ekor,
      bio: "Pemain Sandbox",
      avatar: socAvatarSekarang(),
      status: "online",
      sedangDiPlotId: curRoom
    };
  } else {
    map[uid].avatar = socAvatarSekarang();
    map[uid].status = "online";
    map[uid].sedangDiPlotId = curRoom;
  }
  socTulis(SOC_PROFILES_KEY, map);
  return map[uid];
}

async function socHashPass(teks) {
  const raw = String(teks || "");
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const buf = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode("gta_sbx:" + raw)
    );
    return Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return btoa("gta_sbx:" + raw);
}

async function socDaftarAkun(usernameIn, passwordIn, displayIn) {
  const user = String(usernameIn || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
  const pass = String(passwordIn || "");
  if (user.length < 3) return { ok: false, msg: "Username minimal 3 huruf/angka." };
  if (pass.length < 4) return { ok: false, msg: "Password minimal 4 karakter." };

  const accs = socBaca(SOC_ACCOUNTS_KEY, {});
  if (accs[user]) return { ok: false, msg: "Username sudah dipakai." };

  const uid = "usr_" + user;
  accs[user] = {
    userId: uid,
    username: user,
    displayName: String(displayIn || "").trim() || user,
    passHash: await socHashPass(pass)
  };
  socTulis(SOC_ACCOUNTS_KEY, accs);

  const profs = socBaca(SOC_PROFILES_KEY, {});
  profs[uid] = {
    userId: uid,
    username: user,
    displayName: accs[user].displayName,
    bio: "Pemain Sandbox",
    avatar: socAvatarSekarang(),
    status: "online",
    sedangDiPlotId: "lobby"
  };
  socTulis(SOC_PROFILES_KEY, profs);
  return socMasukAkun(user, pass);
}

async function socMasukAkun(usernameIn, passwordIn) {
  const user = String(usernameIn || "").trim().toLowerCase().replace(/^@/, "");
  const pass = String(passwordIn || "");
  const accs = socBaca(SOC_ACCOUNTS_KEY, {});
  const data = accs[user];
  if (!data) return { ok: false, msg: "Akun tidak ditemukan." };
  if ((await socHashPass(pass)) !== data.passHash) {
    return { ok: false, msg: "Password salah." };
  }
  const lama = localStorage.getItem(SOC_SESSION_KEY);
  if (lama && typeof socSimpanPlotKeAkun === "function") {
    socSimpanPlotKeAkun(lama);
  }
  localStorage.setItem(SOC_SESSION_KEY, data.userId);
  localStorage.setItem(SOC_UID_KEY, data.userId);
  if (typeof socMuatPlotMilikAkun === "function") {
    socMuatPlotMilikAkun(data.userId, false);
  }
  socPastikanProfilSaya();
  const gate = document.getElementById("soc-auth-gate");
  if (gate) gate.style.display = "none";
  if (typeof renderSocialHubUI === "function") renderSocialHubUI();
  return { ok: true, msg: "Login berhasil sebagai @" + user };
}

function socLogoutAkun() {
  const aktif = localStorage.getItem(SOC_SESSION_KEY);
  if (aktif && typeof socSimpanPlotKeAkun === "function") {
    socSimpanPlotKeAkun(aktif);
  }
  localStorage.removeItem(SOC_SESSION_KEY);
  socBukaGateAuth();
}
window.socLogoutAkun = socLogoutAkun;
let _socUidPlotAktif = null;

function socKeyPlotPribadi(uid) {
  return SOC_PRIV_PREFIX + (uid || socGetUid());
}

function socSimpanPlotKeAkun(uid) {
  if (typeof daftarPlot === "undefined") return;
  const pribadi = daftarPlot.filter(p => !p.isOnlineCopy);
  localStorage.setItem(socKeyPlotPribadi(uid), JSON.stringify(pribadi));
}

function socMuatPlotMilikAkun(uid, autoMasuk = false) {
  if (typeof daftarPlot === "undefined") return;
  const targetUid = uid || socGetUid();
  if (_socUidPlotAktif && _socUidPlotAktif !== targetUid) {
    socSimpanPlotKeAkun(_socUidPlotAktif);
  }
  _socUidPlotAktif = targetUid;

  const keyUser = socKeyPlotPribadi(targetUid);
  let data = socBaca(keyUser, null);
  if (!Array.isArray(data) || !data.length) {
    data = Array.of({
      id: "plot_" + targetUid + "_" + Date.now(),
      nama: "Plot Pribadi #" + targetUid.slice(-4),
      tanggal: new Date().toLocaleDateString("id-ID"),
      ownerId: targetUid,
      modePlot: "pribadi",
      trustedEditors: Array.of(),
      objek: Array.of(),
      vars: {}
    });
    localStorage.setItem(keyUser, JSON.stringify(data));
  }

  daftarPlot.length = 0;
  data.forEach(p => {
    daftarPlot.push({
      ...p,
      ownerId: targetUid,
      modePlot: "pribadi",
      isOnlineCopy: false
    });
  });

  if (typeof renderDaftarPlotUI === "function") renderDaftarPlotUI();
  if (autoMasuk && typeof pilihDanMuatPlot === "function" && daftarPlot.length) {
    pilihDanMuatPlot(daftarPlot.at(0).id);
  }
}

if (typeof simpanSemuaDataPlot === "function" && !simpanSemuaDataPlot._perUserHooked) {
  const _asliSimpanAll = simpanSemuaDataPlot;
  simpanSemuaDataPlot = function () {
    _asliSimpanAll();
    socSimpanPlotKeAkun(_socUidPlotAktif || socGetUid());
  };
  simpanSemuaDataPlot._perUserHooked = true;
}

function socGetRoomIdAktif() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) return "lobby";
  const me = socGetUid();
  if (typeof daftarPlot !== "undefined") {
    const p = daftarPlot.find(x => x.id === plotAktifId);
    if (p) {
      if (p.isOnlineCopy && p.sourcePubId) return "pub:" + p.sourcePubId;
      return "priv:" + (p.ownerId || me) + ":" + p.id;
    }
  }
  return "priv:" + me + ":" + plotAktifId;
}
window.socGetRoomIdAktif = socGetRoomIdAktif;

function socInfoIzinPlot(idPlot) {
  const pid = idPlot || (typeof plotAktifId !== "undefined" ? plotAktifId : null);
  if (!pid || typeof daftarPlot === "undefined") {
    return { bolehEdit: true, isOwner: true, plot: null };
  }
  const plot = daftarPlot.find(p => p.id === pid);
  if (!plot) return { bolehEdit: true, isOwner: true, plot: null };
  const me = socPastikanProfilSaya();
  if (!plot.ownerId) {
    plot.ownerId = me.userId;
    if (!Array.isArray(plot.trustedEditors)) plot.trustedEditors = Array.of();
  }
  const trusted = Array.isArray(plot.trustedEditors) ? plot.trustedEditors : Array.of();
  const isOwner = plot.ownerId === me.userId;
  const isTrusted = trusted.some(
    t => t === me.userId || t.toLowerCase() === me.username.toLowerCase()
  );
  return { bolehEdit: isOwner || isTrusted, isOwner, plot };
}
window.socBolehEditPlotAktif = () => socInfoIzinPlot().bolehEdit;

function socUbahTrustedPlot(targetInput, tambah) {
  const info = socInfoIzinPlot();
  if (!info.isOwner || !info.plot) return false;
  const bersih = String(targetInput || "").trim().replace(/^@/, "");
  if (!bersih) return false;
  const list = Array.isArray(info.plot.trustedEditors)
    ? info.plot.trustedEditors.slice()
    : Array.of();
  info.plot.trustedEditors = tambah
    ? Array.from(new Set(list.concat(Array.of(bersih))))
    : list.filter(x => x !== bersih);
  if (typeof simpanSemuaDataPlot === "function") simpanSemuaDataPlot();
  return true;
}

window.addEventListener("keydown", e => {
  if (e.code !== "KeyE") return;
  const tag = document.activeElement.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (!socInfoIzinPlot().bolehEdit) {
    e.stopImmediatePropagation();
    e.preventDefault();
    const st = document.getElementById("status");
    if (st) st.innerText = "Mode Pengunjung (Hanya Owner & Trusted yang bisa edit)";
  }
}, true);

if (typeof savePlotAktif === "function" && !savePlotAktif._aclHooked) {
  const _asliSavePlot = savePlotAktif;
  savePlotAktif = function () {
    if (!socInfoIzinPlot().bolehEdit) {
      alert("Hanya owner atau builder trusted yang bisa menyimpan plot ini.");
      return;
    }
    _asliSavePlot();
  };
  savePlotAktif._aclHooked = true;
}
function socAmbilThumbnailCanvas() {
  try {
    const cv = typeof renderer !== "undefined" && renderer
      ? renderer.domElement
      : document.querySelector("canvas");
    if (!cv) return "";
    const mini = document.createElement("canvas");
    mini.width = 240;
    mini.height = 120;
    mini.getContext("2d").drawImage(cv, 0, 0, 240, 120);
    return mini.toDataURL("image/jpeg", 0.68);
  } catch (e) {
    return "";
  }
}

function socBundelPlotAktif() {
  if (typeof plotAktifId === "undefined" || !plotAktifId) return null;
  if (typeof daftarPlot === "undefined") return null;
  const plot = daftarPlot.find(p => p.id === plotAktifId);
  if (!plot) return null;
  const pid = plot.id;
  return {
    plot: JSON.parse(JSON.stringify(plot)),
    extra: {
      anims: localStorage.getItem("GTA_SANDBOX_ANIMS_PLOT_" + pid),
      npcs: localStorage.getItem("GTA_SANDBOX_NPCS_PLOT_" + pid),
      gui: localStorage.getItem("GTA_SANDBOX_GUI_PLOT_" + pid),
      guiDirs: localStorage.getItem("GTA_SANDBOX_GUI_DIRS_" + pid),
      tools: localStorage.getItem("GTA_SANDBOX_TOOLS_PLOT_" + pid),
      plugins: localStorage.getItem("GTA_SANDBOX_PLUGINS_PLOT_" + pid)
    }
  };
}

function socPublishPlotAktif(deskripsi) {
  const info = socInfoIzinPlot();
  if (!info.isOwner) {
    alert("Hanya owner plot yang bisa publish!");
    return null;
  }
  const paket = socBundelPlotAktif();
  if (!paket) return null;
  const me = socPastikanProfilSaya();
  const list = socBaca(SOC_PUB_KEY, Array.of());
  const pubId = "pub_" + paket.plot.id;
  const idx = list.findIndex(x => x.pubId === pubId);
  const entri = {
    pubId,
    authorId: me.userId,
    authorName: me.displayName,
    trustedEditors: Array.isArray(paket.plot.trustedEditors)
      ? paket.plot.trustedEditors.slice()
      : Array.of(),
    nama: paket.plot.nama,
    deskripsi: String(deskripsi || "").trim() || "Plot Sandbox",
    jumlahBlok: (paket.plot.objek || Array.of()).length,
    thumb: socAmbilThumbnailCanvas(),
    visits: idx > -1 ? (list.at(idx).visits || 0) : 0,
    bundle: paket
  };
  if (idx > -1) list.splice(idx, 1, entri);
  else list.unshift(entri);
  socTulis(SOC_PUB_KEY, list);
  return entri;
}

function socMainkanPlotPub(pubId) {
  const list = socBaca(SOC_PUB_KEY, Array.of());
  const entri = list.find(x => x.pubId === pubId);
  if (!entri || !entri.bundle || typeof daftarPlot === "undefined") return;
  entri.visits = (entri.visits || 0) + 1;
  socTulis(SOC_PUB_KEY, list);

  const newId = "plot_play_" + pubId;
  const klon = JSON.parse(JSON.stringify(entri.bundle.plot));
  klon.id = newId;
  klon.nama = entri.nama + " (Online)";
  klon.ownerId = entri.authorId;
  klon.trustedEditors = Array.isArray(entri.trustedEditors)
    ? entri.trustedEditors.slice()
    : Array.of();
  klon.isOnlineCopy = true;
  klon.modePlot = "online";
  klon.sourcePubId = pubId;

  const lamaIdx = daftarPlot.findIndex(x => x.id === newId);
  if (lamaIdx > -1) daftarPlot.splice(lamaIdx, 1, klon);
  else daftarPlot.push(klon);

  const ex = entri.bundle.extra || {};
  if (ex.anims) localStorage.setItem("GTA_SANDBOX_ANIMS_PLOT_" + newId, ex.anims);
  if (ex.npcs) localStorage.setItem("GTA_SANDBOX_NPCS_PLOT_" + newId, ex.npcs);
  if (ex.gui) localStorage.setItem("GTA_SANDBOX_GUI_PLOT_" + newId, ex.gui);
  if (ex.guiDirs) localStorage.setItem("GTA_SANDBOX_GUI_DIRS_" + newId, ex.guiDirs);
  if (ex.tools) localStorage.setItem("GTA_SANDBOX_TOOLS_PLOT_" + newId, ex.tools);
  if (ex.plugins) localStorage.setItem("GTA_SANDBOX_PLUGINS_PLOT_" + newId, ex.plugins);

  if (typeof pilihDanMuatPlot === "function") pilihDanMuatPlot(newId);
  if (!socInfoIzinPlot().bolehEdit && typeof modeDev !== "undefined" && modeDev) {
    modeDev = false;
    const devUi = document.getElementById("dev-ui-container");
    if (devUi) devUi.style.display = "none";
  }
  socPastikanProfilSaya();
}

function socForkOnlineKePribadi(pubId) {
  const entri = socBaca(SOC_PUB_KEY, Array.of()).find(x => x.pubId === pubId);
  if (!entri || !entri.bundle || typeof daftarPlot === "undefined") return;
  const me = socPastikanProfilSaya();
  const newId = "plot_" + me.userId + "_" + Date.now();
  const klon = JSON.parse(JSON.stringify(entri.bundle.plot));
  klon.id = newId;
  klon.nama = entri.nama + " (Pribadi)";
  klon.ownerId = me.userId;
  klon.isOnlineCopy = false;
  klon.modePlot = "pribadi";
  klon.sourcePubId = "";
  klon.trustedEditors = Array.of();
  daftarPlot.push(klon);
  socSimpanPlotKeAkun(me.userId);
  if (typeof pilihDanMuatPlot === "function") pilihDanMuatPlot(newId);
}

function socTambahFriend(targetInput) {
  const me = socPastikanProfilSaya();
  const raw = String(targetInput || "").trim().replace(/^@/, "");
  if (!raw || raw === me.userId || raw === me.username) return false;
  const rels = socBaca(SOC_FRIENDS_KEY, Array.of());
  const profiles = socBaca(SOC_PROFILES_KEY, {});
  const found = Object.values(profiles).find(
    p => p.userId === raw || p.username.toLowerCase() === raw.toLowerCase()
  );
  const toId = found ? found.userId : raw;
  const ada = rels.some(
    r => (r.from === me.userId && r.to === toId) ||
         (r.from === toId && r.to === me.userId)
  );
  if (ada) return false;
  rels.push({ id: "fr_" + Date.now(), from: me.userId, to: toId, status: "accepted" });
  socTulis(SOC_FRIENDS_KEY, rels);
  return true;
}

function socHapusFriend(relId) {
  socTulis(
    SOC_FRIENDS_KEY,
    socBaca(SOC_FRIENDS_KEY, Array.of()).filter(r => r.id !== relId)
  );
}

function socKirimChat(teks) {
  const isi = String(teks || "").trim();
  if (!isi) return;
  const me = socPastikanProfilSaya();
  const room = socGetRoomIdAktif();
  const all = socBaca(SOC_CHAT_KEY, {});
  if (!Array.isArray(all[room])) all[room] = Array.of();
  all[room].push({
    uid: me.userId,
    nama: me.displayName,
    teks: isi.slice(0, 180),
    jam: new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit"
    })
  });
  if (all[room].length > 60) all[room].splice(0, all[room].length - 60);
  socTulis(SOC_CHAT_KEY, all);
}
let socTabAktif = "profil";

function socBukaGateAuth() {
  let gate = document.getElementById("soc-auth-gate");
  if (!gate) {
    gate = document.createElement("div");
    gate.id = "soc-auth-gate";
    gate.style.cssText = Array.of(
      "position:fixed;inset:0;z-index:99999;",
      "background:rgba(9,13,22,0.92);backdrop-filter:blur(8px);",
      "display:flex;align-items:center;justify-content:center;"
    ).join("");
    gate.innerHTML = Array.of(
      "<div style='width:340px;max-width:92vw;background:#0f172a;",
      "border:1px solid #38bdf8;border-radius:14px;padding:18px;",
      "display:grid;gap:8px;color:#f8fafc;font-size:0.86em;'>",
      "<b style='font-size:1.15em;color:#38bdf8;'>AKUN SANDBOX</b>",
      "<input id='auth-user' type='text' placeholder='Username (huruf/angka)'>",
      "<input id='auth-disp' type='text' placeholder='Nama tampilan (untuk Sign Up)'>",
      "<input id='auth-pass' type='password' placeholder='Password (min 4 karakter)'>",
      "<div id='auth-msg' style='color:#f87171;min-height:16px;font-size:0.85em;'></div>",
      "<div style='display:grid;grid-template-columns:1fr 1fr;gap:6px;'>",
      "<button id='auth-btn-in' type='button' class='btn-hijau' style='margin:0;'>Sign In</button>",
      "<button id='auth-btn-up' type='button' style='margin:0;background:#0284c7;'>Sign Up</button>",
      "</div></div>"
    ).join("");
    document.body.appendChild(gate);

    const elU = document.getElementById("auth-user");
    const elD = document.getElementById("auth-disp");
    const elP = document.getElementById("auth-pass");
    const elM = document.getElementById("auth-msg");
    document.getElementById("auth-btn-in").onclick = async () => {
      elM.textContent = (await socMasukAkun(elU.value, elP.value)).msg;
    };
    document.getElementById("auth-btn-up").onclick = async () => {
      elM.textContent = (await socDaftarAkun(elU.value, elP.value, elD.value)).msg;
    };
  }
  gate.style.display = "flex";
}

function toggleModalSocialHub() {
  const el = document.getElementById("soc-hub-modal");
  if (!el) return;
  const buka = getComputedStyle(el).display === "none";
  el.style.display = buka ? "block" : "none";
  if (buka) renderSocialHubUI();
}
window.toggleModalSocialHub = toggleModalSocialHub;

function buatModalSocialHub() {
  if (!document.getElementById("btn-buka-social")) {
    const hudBody = document.querySelector("#hud .panel-body");
    if (hudBody) {
      const btn = document.createElement("button");
      btn.id = "btn-buka-social";
      btn.textContent = "Social & Publish";
      btn.style.cssText =
        "background:linear-gradient(135deg,#0ea5e9,#6366f1);color:#fff;border:none;";
      btn.onclick = toggleModalSocialHub;
      hudBody.appendChild(btn);
    }
  }
  if (document.getElementById("soc-hub-modal")) return;
  const panel = document.createElement("div");
  panel.id = "soc-hub-modal";
  panel.className = "draggable-panel";
  panel.style.cssText = Array.of(
    "position:fixed;top:62px;left:50%;transform:translateX(-50%);",
    "width:460px;max-width:95vw;max-height:82vh;overflow:auto;",
    "background:#0f172a;border:1px solid #38bdf8;border-radius:14px;",
    "z-index:5850;display:none;color:#f1f5f9;font-size:0.8em;",
    "box-shadow:0 18px 44px rgba(0,0,0,0.85);"
  ).join("");
  panel.innerHTML = Array.of(
    "<div class='panel-header'>",
    "<span>SOCIAL HUB</span>",
    "<button class='btn-merah' onclick='toggleModalSocialHub()'",
    " style='width:auto;margin:0;padding:2px 8px;'>X</button>",
    "</div>",
    "<div class='panel-body' id='soc-hub-body' style='display:grid;gap:7px;'></div>"
  ).join("");
  document.body.appendChild(panel);
  if (typeof aktifkanDraggablePanels === "function") aktifkanDraggablePanels();
}

function renderSocialHubUI() {
  const body = document.getElementById("soc-hub-body");
  if (!body) return;
  const me = socPastikanProfilSaya();
  body.innerHTML = "";

  const nav = document.createElement("div");
  nav.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:4px;";
  Array.of(
    Array.of("profil", "Profil"),
    Array.of("jelajah", "Publish"),
    Array.of("friend", "Friend"),
    Array.of("chat", "Chat")
  ).forEach(pair => {
    const k = pair.at(0);
    const b = document.createElement("button");
    b.textContent = pair.at(1);
    b.style.cssText =
      "margin:0;padding:5px;background:" + (socTabAktif === k ? "#0284c7" : "#1e293b") + ";";
    b.onclick = () => {
      socTabAktif = k;
      renderSocialHubUI();
    };
    nav.appendChild(b);
  });
  body.appendChild(nav);

  if (socTabAktif === "profil") {
    socRenderTabProfil(body, me);
  } else {
    socRenderTabLainnya(body, me);
  }
}
function socRenderTabProfil(body, me) {
  const box = document.createElement("div");
  box.style.cssText = "background:#1e293b;padding:8px;border-radius:8px;display:grid;gap:5px;";
  box.innerHTML =
    "<div>Akun: <b>@" + me.username + "</b> (" + me.userId + ")</div>" +
    "<div>Avatar: <b>" + (me.avatar.preset || "r6") + "</b> | Topi: " + (me.avatar.topi || "none") + "</div>";
  const inDisp = document.createElement("input");
  inDisp.type = "text";
  inDisp.value = me.displayName;
  const inBio = document.createElement("input");
  inBio.type = "text";
  inBio.value = me.bio;
  const btnSimpan = document.createElement("button");
  btnSimpan.className = "btn-hijau";
  btnSimpan.textContent = "Simpan Profil";
  btnSimpan.onclick = () => {
    const map = socBaca(SOC_PROFILES_KEY, {});
    map[me.userId] = {
      ...me,
      displayName: inDisp.value.trim() || me.displayName,
      bio: inBio.value.trim(),
      avatar: socAvatarSekarang()
    };
    socTulis(SOC_PROFILES_KEY, map);
    renderSocialHubUI();
  };
  box.append(inDisp, inBio, btnSimpan);

  const info = socInfoIzinPlot();
  if (info.plot && info.isOwner) {
    const inTr = document.createElement("input");
    inTr.type = "text";
    inTr.placeholder = "Tambah @username builder trusted...";
    const bTr = document.createElement("button");
    bTr.textContent = "+ Beri Izin Edit (Trusted)";
    bTr.onclick = () => {
      socUbahTrustedPlot(inTr.value, true);
      renderSocialHubUI();
    };
    box.append(inTr, bTr);
    (info.plot.trustedEditors || Array.of()).forEach(uid => {
      const row = document.createElement("div");
      row.style.cssText = "display:flex;justify-content:space-between;align-items:center;";
      row.innerHTML = "<span>" + uid + "</span>";
      const del = document.createElement("button");
      del.className = "btn-merah";
      del.textContent = "Cabut";
      del.style.cssText = "width:auto;margin:0;padding:2px 7px;";
      del.onclick = () => {
        socUbahTrustedPlot(uid, false);
        renderSocialHubUI();
      };
      row.appendChild(del);
      box.appendChild(row);
    });
  }

  const btnOut = document.createElement("button");
  btnOut.className = "btn-merah";
  btnOut.textContent = "Sign Out / Ganti Akun";
  btnOut.onclick = socLogoutAkun;
  box.appendChild(btnOut);
  body.appendChild(box);
}

function socRenderTabLainnya(body, me) {
  if (socTabAktif === "jelajah") {
    const inDesc = document.createElement("input");
    inDesc.type = "text";
    inDesc.placeholder = "Deskripsi & tag (Obby / PvP / Kendaraan / Santai)...";
    const btnPub = document.createElement("button");
    btnPub.className = "btn-hijau";
    btnPub.textContent = "Publish Plot Aktif";
    btnPub.onclick = () => {
      socPublishPlotAktif(inDesc.value);
      renderSocialHubUI();
    };
    body.append(inDesc, btnPub);
  } else if (socTabAktif === "friend") {
    const inFr = document.createElement("input");
    inFr.type = "text";
    inFr.placeholder = "Masukkan @username...";
    const btnAdd = document.createElement("button");
    btnAdd.className = "btn-hijau";
    btnAdd.textContent = "Tambah Teman";
    btnAdd.onclick = () => {
      socTambahFriend(inFr.value);
      inFr.value = "";
      renderSocialHubUI();
    };
    body.append(inFr, btnAdd);
    const profiles = socBaca(SOC_PROFILES_KEY, {});
    socBaca(SOC_FRIENDS_KEY, Array.of())
      .filter(r => r.from === me.userId || r.to === me.userId)
      .forEach(r => {
        const oid = r.from === me.userId ? r.to : r.from;
        const p = profiles[oid];
        const row = document.createElement("div");
        row.style.cssText =
          "display:flex;justify-content:space-between;align-items:center;" +
          "background:#1e293b;padding:6px 8px;border-radius:8px;";
        row.innerHTML =
          "<span><b>" + (p ? p.displayName : oid) + "</b> (" + (p ? p.status : "offline") + ")</span>";
        const btnDel = document.createElement("button");
        btnDel.className = "btn-merah";
        btnDel.textContent = "Hapus";
        btnDel.style.cssText = "width:auto;margin:0;padding:2px 7px;";
        btnDel.onclick = () => {
          socHapusFriend(r.id);
          renderSocialHubUI();
        };
        row.appendChild(btnDel);
        body.appendChild(row);
      });
  } else if (socTabAktif === "chat") {
    const room = socGetRoomIdAktif();
    const log = document.createElement("div");
    log.style.cssText =
      "max-height:190px;overflow-y:auto;background:#090d16;" +
      "padding:7px;border-radius:8px;display:grid;gap:4px;";
    (socBaca(SOC_CHAT_KEY, {})[room] || Array.of()).forEach(m => {
      const line = document.createElement("div");
      line.innerHTML =
        "<small style='color:#64748b;'>[" + m.jam + "]</small> " +
        "<b style='color:#38bdf8;'>" + m.nama + ":</b> " + m.teks;
      log.appendChild(line);
    });
    const inMsg = document.createElement("input");
    inMsg.type = "text";
    inMsg.placeholder = "Pesan di " + room + "...";
    const btnSend = document.createElement("button");
    btnSend.className = "btn-hijau";
    btnSend.textContent = "Kirim";
    const kirim = () => {
      socKirimChat(inMsg.value);
      inMsg.value = "";
      renderSocialHubUI();
    };
    btnSend.onclick = kirim;
    inMsg.onkeydown = e => {
      if (e.key === "Enter") kirim();
    };
    body.append(log, inMsg, btnSend);
  }
}
let _socTabV2 = "pribadi";
let _socLobbyCari = "";
let _socLobbyTag = "Semua";

function socRefreshPlotTabsV2() {
  const listPrib = document.getElementById("plot-list-container");
  if (!listPrib) return;
  let bar = document.getElementById("soc-plot-tabs-bar");
  let contOnl = document.getElementById("soc-plot-online-pane");
  let contJel = document.getElementById("soc-plot-jelajah-pane");

  if (!bar) {
    bar = document.createElement("div");
    bar.id = "soc-plot-tabs-bar";
    bar.style.cssText =
      "display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0 10px 0;";
    Array.of(
      Array.of("pribadi", "Plot Pribadi"),
      Array.of("online", "Plot Online"),
      Array.of("jelajah", "Jelajahi")
    ).forEach(pair => {
      const k = pair.at(0);
      const b = document.createElement("button");
      b.id = "soc-v2-tab-" + k;
      b.type = "button";
      b.textContent = pair.at(1);
      b.style.cssText = "margin:0;padding:8px 6px;font-weight:800;";
      b.onclick = () => {
        _socTabV2 = k;
        socRefreshPlotTabsV2();
      };
      bar.appendChild(b);
    });
    listPrib.parentNode.insertBefore(bar, listPrib);
  }
  if (!contOnl) {
    contOnl = document.createElement("div");
    contOnl.id = "soc-plot-online-pane";
    contOnl.style.cssText = "display:none;gap:8px;";
    listPrib.parentNode.insertBefore(contOnl, listPrib.nextSibling);
  }
  if (!contJel) {
    contJel = document.createElement("div");
    contJel.id = "soc-plot-jelajah-pane";
    contJel.style.cssText = "display:none;gap:8px;";
    listPrib.parentNode.insertBefore(contJel, contOnl.nextSibling);
  }

  Array.of("pribadi", "online", "jelajah").forEach(k => {
    const b = document.getElementById("soc-v2-tab-" + k);
    if (!b) return;
    b.style.background = _socTabV2 === k ? "#0284c7" : "#1e293b";
    b.style.color = _socTabV2 === k ? "#f8fafc" : "#cbd5e1";
  });

  listPrib.style.display = _socTabV2 === "pribadi" ? "" : "none";
  contOnl.style.display = _socTabV2 === "online" ? "grid" : "none";
  contJel.style.display = _socTabV2 === "jelajah" ? "grid" : "none";

  const semuaPub = socBaca(SOC_PUB_KEY, Array.of());
  if (_socTabV2 === "online") {
    contOnl.innerHTML = "";
    semuaPub.forEach(item => {
      const card = document.createElement("div");
      card.style.cssText =
        "display:grid;grid-template-columns:100px 1fr auto;gap:8px;align-items:center;" +
        "background:#1e293b;padding:7px;border-radius:10px;";
      const th = document.createElement("div");
      th.style.cssText =
        "width:100px;height:54px;border-radius:6px;overflow:hidden;" +
        "background:linear-gradient(135deg,#0284c7,#4f46e5);";
      if (item.thumb) {
        const img = document.createElement("img");
        img.src = item.thumb;
        img.style.cssText = "width:100%;height:100%;object-fit:cover;";
        th.appendChild(img);
      }
      const meta = document.createElement("div");
      meta.innerHTML =
        "<b>" + item.nama + "</b><br><small style='color:#38bdf8;'>Owner: " +
        item.authorName + " | " + (item.jumlahBlok || 0) + " blok</small>";
      const aksi = document.createElement("div");
      aksi.style.cssText = "display:grid;gap:4px;";
      const bJoin = document.createElement("button");
      bJoin.className = "btn-hijau";
      bJoin.textContent = "Join";
      bJoin.style.cssText = "margin:0;padding:4px 8px;width:auto;";
      bJoin.onclick = () => socMainkanPlotPub(item.pubId);
      const bFork = document.createElement("button");
      bFork.textContent = "Salin";
      bFork.style.cssText = "margin:0;padding:4px 8px;width:auto;";
      bFork.onclick = () => socForkOnlineKePribadi(item.pubId);
      aksi.append(bJoin, bFork);
      card.append(th, meta, aksi);
      contOnl.appendChild(card);
    });
  } else if (_socTabV2 === "jelajah") {
    contJel.innerHTML = "";
    const inp = document.createElement("input");
    inp.type = "text";
    inp.placeholder = "Cari dunia / creator...";
    inp.value = _socLobbyCari;
    inp.oninput = () => {
      _socLobbyCari = inp.value;
      socRefreshPlotTabsV2();
    };
    const tags = document.createElement("div");
    tags.style.cssText = "display:flex;gap:5px;flex-wrap:wrap;";
    Array.of("Semua", "Obby", "PvP", "Kendaraan", "Santai").forEach(tg => {
      const bt = document.createElement("button");
      bt.textContent = tg;
      bt.style.cssText =
        "width:auto;margin:0;padding:3px 9px;border-radius:999px;background:" +
        (_socLobbyTag === tg ? "#0284c7" : "#1e293b") + ";";
      bt.onclick = () => {
        _socLobbyTag = tg;
        socRefreshPlotTabsV2();
      };
      tags.appendChild(bt);
    });
    const grid = document.createElement("div");
    grid.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:8px;";
    const q = _socLobbyCari.trim().toLowerCase();
    semuaPub
      .filter(it => {
        const gab = (it.nama + " " + it.authorName + " " + it.deskripsi).toLowerCase();
        return (!q || gab.includes(q)) &&
          (_socLobbyTag === "Semua" || gab.includes(_socLobbyTag.toLowerCase()));
      })
      .forEach(it => {
        const c = document.createElement("div");
        c.style.cssText =
          "background:#1e293b;border-radius:10px;padding:8px;display:grid;gap:4px;";
        c.innerHTML =
          "<b>" + it.nama + "</b><small style='color:#38bdf8;'>by " + it.authorName +
          "</small><small style='color:#94a3b8;'>" + it.deskripsi + "</small>";
        const bp = document.createElement("button");
        bp.className = "btn-hijau";
        bp.textContent = "PLAY";
        bp.style.margin = "0";
        bp.onclick = () => socMainkanPlotPub(it.pubId);
        c.appendChild(bp);
        grid.appendChild(c);
      });
    contJel.append(inp, tags, grid);
  }
}
const _socRemoteAvatars = new Map();
const _socTabId = "tab_" + Math.random().toString(36).slice(2, 8);
const _socPosBus = typeof BroadcastChannel !== "undefined"
  ? new BroadcastChannel("GTA_SANDBOX_AVATAR_POS")
  : null;

if (_socPosBus) {
  _socPosBus.onmessage = ev => {
    const d = ev.data;
    if (!d || d.tabId === _socTabId || typeof scene === "undefined") return;
    if ((d.roomId || "lobby") !== socGetRoomIdAktif()) {
      const lama = _socRemoteAvatars.get(d.tabId);
      if (lama) {
        scene.remove(lama.rig);
        _socRemoteAvatars.delete(d.tabId);
      }
      return;
    }
    let entri = _socRemoteAvatars.get(d.tabId);
    if (!entri) {
      const rig = typeof bangunRigR6 === "function"
        ? bangunRigR6(d.avatar || socAvatarSekarang())
        : new THREE.Mesh(
            new THREE.BoxGeometry(1, 2, 1),
            new THREE.MeshStandardMaterial({ color: 0xa855f7 })
          );
      scene.add(rig);
      entri = {
        rig,
        target: new THREE.Vector3(d.x, d.y, d.z),
        ry: d.ry || 0,
        limbs: {},
        lastMs: performance.now()
      };
      _socRemoteAvatars.set(d.tabId, entri);
    }
    entri.target.set(d.x, d.y, d.z);
    entri.ry = d.ry || 0;
    entri.limbs = d.limbs || {};
    entri.lastMs = performance.now();
  };
}

setInterval(() => {
  socRefreshPlotTabsV2();
  if (!_socPosBus || typeof player === "undefined") return;
  const me = socPastikanProfilSaya();
  const limbs = {};
  const rig = player.userData && player.userData.rigR6;
  const srcLimbs = rig && rig.userData && rig.userData.limbs;
  if (srcLimbs) {
    Object.keys(srcLimbs).forEach(k => {
      const desc = Object.getOwnPropertyDescriptor(srcLimbs, k);
      const n = desc && desc.value;
      if (n) limbs[k] = { rx: n.rotation.x, ry: n.rotation.y, rz: n.rotation.z };
    });
  }
  _socPosBus.postMessage({
    tabId: _socTabId,
    roomId: socGetRoomIdAktif(),
    nama: me.displayName,
    avatar: socAvatarSekarang(),
    x: player.position.x,
    y: player.position.y,
    z: player.position.z,
    ry: player.rotation.y,
    limbs
  });
}, 120);

(function loopAvatarRemote() {
  requestAnimationFrame(loopAvatarRemote);
  const now = performance.now();
  _socRemoteAvatars.forEach((entri, key) => {
    if (now - entri.lastMs > 4000) {
      if (typeof scene !== "undefined") scene.remove(entri.rig);
      _socRemoteAvatars.delete(key);
      return;
    }
    entri.rig.position.lerp(entri.target, 0.25);
    entri.rig.rotation.y = entri.ry;
    const limbs = entri.rig.userData && entri.rig.userData.limbs;
    if (limbs && entri.limbs) {
      Object.keys(entri.limbs).forEach(k => {
        const desc = Object.getOwnPropertyDescriptor(limbs, k);
        const node = desc && desc.value;
        const src = Object.getOwnPropertyDescriptor(entri.limbs, k);
        const p = src && src.value;
        if (node && p) node.rotation.set(p.rx, p.ry, p.rz);
      });
    }
  });
})();

buatModalSocialHub();
if (!localStorage.getItem(SOC_SESSION_KEY)) {
  socBukaGateAuth();
} else {
  const uid = localStorage.getItem(SOC_SESSION_KEY);
  localStorage.setItem(SOC_UID_KEY, uid);
  socMuatPlotMilikAkun(uid, false);
  socPastikanProfilSaya();
}
socRefreshPlotTabsV2();
if (typeof socPublishPlotAktif === "function" && !socPublishPlotAktif._notifHooked) {
  const _asliPubNotif = socPublishPlotAktif;
  socPublishPlotAktif = function (deskripsi) {
    try {
      const hasil = _asliPubNotif(deskripsi);
      if (!hasil) {
        alert("Gagal publish: pilih dulu salah satu Plot Pribadi milikmu.");
        return null;
      }
      if (typeof socRefreshPlotTabsV2 === "function") socRefreshPlotTabsV2();
      alert(
        "Berhasil publish: " + hasil.nama +
        " (ID: " + hasil.pubId + "). Cek di bawah atau di tab Plot Online / Jelajahi."
      );
      return hasil;
    } catch (err) {
      alert("Gagal publish (storage penuh/error): " + err.message);
      return null;
    }
  };
  socPublishPlotAktif._notifHooked = true;
}

if (typeof socRenderTabLainnya === "function" && !socRenderTabLainnya._pubListHooked) {
  const _asliTabLain = socRenderTabLainnya;
  socRenderTabLainnya = function (body, me) {
    _asliTabLain(body, me);
    if (socTabAktif !== "jelajah") return;
    const daftar = socBaca(SOC_PUB_KEY, Array.of());
    const info = document.createElement("div");
    info.style.cssText = "font-size:0.8em;color:#38bdf8;margin-top:4px;";
    info.textContent = "Plot ter-publish di browser ini: " + daftar.length;
    body.appendChild(info);

    daftar.forEach(item => {
      const card = document.createElement("div");
      card.style.cssText =
        "background:#1e293b;padding:8px;border-radius:8px;display:grid;gap:4px;";
      card.innerHTML =
        "<b>" + item.nama + "</b>" +
        "<small style='color:#94a3b8;'>Owner: " + item.authorName +
        " | " + (item.jumlahBlok || 0) + " blok</small>";
      const btnPlay = document.createElement("button");
      btnPlay.type = "button";
      btnPlay.className = "btn-hijau";
      btnPlay.textContent = "Mainkan / Join";
      btnPlay.style.margin = "0";
      btnPlay.onclick = () => socMainkanPlotPub(item.pubId);
      card.appendChild(btnPlay);
      body.appendChild(card);
    });
  };
  socRenderTabLainnya._pubListHooked = true;
}
let _socChatMini = false;

function socRenderChatKananTengah() {
  let box = document.getElementById("soc-chat-dock");
  if (!box) {
    box = document.createElement("div");
    box.id = "soc-chat-dock";
    box.style.cssText = Array.of(
      "position:fixed;right:12px;top:50%;transform:translateY(-50%);",
      "width:270px;max-width:86vw;z-index:5400;",
      "background:rgba(15,23,42,0.88);backdrop-filter:blur(12px);",
      "-webkit-backdrop-filter:blur(12px);",
      "border:1px solid rgba(56,189,248,0.45);border-radius:14px;",
      "box-shadow:0 14px 36px rgba(0,0,0,0.65);color:#f1f5f9;",
      "font-size:12px;overflow:hidden;pointer-events:auto;"
    ).join("");
    document.body.appendChild(box);
  }

  const devOn = typeof modeDev !== "undefined" && modeDev;
  box.style.display = devOn ? "none" : "block";
  if (devOn) return;

  const room = typeof socGetRoomIdAktif === "function"
    ? socGetRoomIdAktif()
    : "lobby";
  const labelRoom = room.length > 18 ? room.slice(0, 18) + "..." : room;
  const me = socPastikanProfilSaya();
  const msgs = socBaca(SOC_CHAT_KEY, {})[room] || Array.of();

  box.style.width = _socChatMini ? "128px" : "270px";
  box.innerHTML = "";

  const head = document.createElement("div");
  head.style.cssText = Array.of(
    "display:flex;justify-content:space-between;align-items:center;",
    "padding:7px 10px;gap:6px;",
    "background:linear-gradient(90deg,rgba(2,132,199,0.35),rgba(79,70,229,0.35));",
    "border-bottom:1px solid rgba(56,189,248,0.28);"
  ).join("");

  const title = document.createElement("div");
  title.style.cssText = "display:grid;line-height:1.15;overflow:hidden;";
  title.innerHTML =
    "<b style='color:#38bdf8;font-size:11px;'>CHAT ROOM</b>" +
    "<small style='color:#94a3b8;font-size:10px;white-space:nowrap;" +
    "overflow:hidden;text-overflow:ellipsis;'>" + labelRoom + "</small>";

  const btnMin = document.createElement("button");
  btnMin.type = "button";
  btnMin.textContent = _socChatMini ? "+" : "-";
  btnMin.style.cssText = Array.of(
    "width:auto;margin:0;padding:1px 7px;border-radius:6px;",
    "background:rgba(30,41,59,0.9);color:#f8fafc;"
  ).join("");
  btnMin.onclick = () => {
    _socChatMini = !_socChatMini;
    socRenderChatKananTengah();
  };
  head.append(title, btnMin);
  box.appendChild(head);

  if (_socChatMini) return;

  const list = document.createElement("div");
  list.style.cssText = Array.of(
    "height:210px;overflow-y:auto;padding:8px;",
    "display:flex;flex-direction:column;gap:6px;",
    "background:rgba(9,13,22,0.55);"
  ).join("");

  if (!msgs.length) {
    const ksg = document.createElement("div");
    ksg.style.cssText =
      "margin:auto;color:#64748b;font-size:11px;text-align:center;";
    ksg.textContent = "Belum ada pesan di room ini.";
    list.appendChild(ksg);
  } else {
    msgs.forEach(m => {
      const milikSaya = m.uid === me.userId;
      const wrap = document.createElement("div");
      wrap.style.cssText = Array.of(
        "display:flex;flex-direction:column;",
        "align-items:" + (milikSaya ? "flex-end" : "flex-start")
      ).join(";");

      const meta = document.createElement("small");
      meta.style.cssText = "font-size:9px;color:#94a3b8;margin:0 3px 2px 3px;";
      meta.textContent = (milikSaya ? "Kamu" : m.nama) + " · " + m.jam;

      const bubble = document.createElement("div");
      bubble.style.cssText = Array.of(
        "max-width:88%;padding:6px 9px;border-radius:10px;",
        "word-break:break-word;line-height:1.3;font-size:11.5px;",
        milikSaya
          ? "background:linear-gradient(135deg,#0284c7,#4f46e5);color:#fff;border-bottom-right-radius:3px;"
          : "background:#1e293b;color:#f1f5f9;border:1px solid #334155;border-bottom-left-radius:3px;"
      ).join("");
      bubble.textContent = m.teks;

      wrap.append(meta, bubble);
      list.appendChild(wrap);
    });
  }
  box.appendChild(list);
  list.scrollTop = list.scrollHeight;

  const foot = document.createElement("div");
  foot.style.cssText = Array.of(
    "display:grid;grid-template-columns:1fr auto;gap:5px;",
    "padding:7px;background:rgba(15,23,42,0.95);",
    "border-top:1px solid rgba(56,189,248,0.22);"
  ).join("");

  const inp = document.createElement("input");
  inp.type = "text";
  inp.placeholder = "Ketik pesan...";
  inp.style.cssText = Array.of(
    "margin:0;padding:6px 8px;border-radius:8px;font-size:11.5px;",
    "background:#090d16;color:#f8fafc;border:1px solid #334155;"
  ).join("");

  const btnSend = document.createElement("button");
  btnSend.type = "button";
  btnSend.textContent = "Kirim";
  btnSend.style.cssText = Array.of(
    "width:auto;margin:0;padding:6px 10px;border-radius:8px;border:none;",
    "background:linear-gradient(135deg,#10b981,#059669);",
    "color:#022c22;font-weight:800;"
  ).join("");

  const kirim = () => {
    const val = inp.value.trim();
    if (!val) return;
    inp.value = "";
    socKirimChat(val);
    socRenderChatKananTengah();
  };
  btnSend.onclick = kirim;
  inp.onkeydown = e => {
    e.stopPropagation();
    if (e.key === "Enter") kirim();
  };

  foot.append(inp, btnSend);
  box.appendChild(foot);
}

if (typeof SOC_CHAN !== "undefined" && SOC_CHAN) {
  SOC_CHAN.addEventListener("message", ev => {
    if (ev.data && ev.data.key === SOC_CHAT_KEY) {
      socRenderChatKananTengah();
    }
  });
}
window.addEventListener("storage", ev => {
  if (!ev.key || ev.key === SOC_CHAT_KEY) {
    socRenderChatKananTengah();
  }
});

let _socLastChatRoom = "";
let _socLastChatDev = null;
setInterval(() => {
  const room = typeof socGetRoomIdAktif === "function"
    ? socGetRoomIdAktif()
    : "lobby";
  const devOn = typeof modeDev !== "undefined" && modeDev;
  if (room !== _socLastChatRoom || devOn !== _socLastChatDev) {
    _socLastChatRoom = room;
    _socLastChatDev = devOn;
    socRenderChatKananTengah();
  }
}, 250);

socRenderChatKananTengah();
if (typeof socLogoutAkun === "function" && !socLogoutAkun._fixHilangHooked) {
  const _asliLogout = socLogoutAkun;
  socLogoutAkun = function () {
    const aktif = localStorage.getItem(SOC_SESSION_KEY);
    if (
      aktif &&
      typeof savePlotAktif === "function" &&
      typeof socInfoIzinPlot === "function" &&
      socInfoIzinPlot().bolehEdit
    ) {
      try {
        savePlotAktif();
      } catch (e) {}
    }
    if (aktif && typeof socSimpanPlotKeAkun === "function") {
      socSimpanPlotKeAkun(aktif);
    }
    _socUidPlotAktif = null;
    _asliLogout();
  };
  window.socLogoutAkun = socLogoutAkun;
  socLogoutAkun._fixHilangHooked = true;
}

if (typeof socMuatPlotMilikAkun === "function" && !socMuatPlotMilikAkun._fixHilangHooked) {
  const _asliMuatAkun = socMuatPlotMilikAkun;
  socMuatPlotMilikAkun = function (uid, autoMasuk = false) {
    const targetUid = uid || socGetUid();
    _socUidPlotAktif = targetUid;
    const keyUser = socKeyPlotPribadi(targetUid);
    const tersimpan = socBaca(keyUser, null);
    if (Array.isArray(tersimpan) && tersimpan.length > 0 && typeof daftarPlot !== "undefined") {
      daftarPlot.length = 0;
      tersimpan.forEach(p => {
        daftarPlot.push({
          ...p,
          ownerId: targetUid,
          modePlot: "pribadi",
          isOnlineCopy: false
        });
      });
      if (typeof renderDaftarPlotUI === "function") renderDaftarPlotUI();
      if (autoMasuk && typeof pilihDanMuatPlot === "function") {
        pilihDanMuatPlot(daftarPlot.at(0).id);
      }
      return;
    }
    _asliMuatAkun(targetUid, autoMasuk);
  };
  socMuatPlotMilikAkun._fixHilangHooked = true;
}
function socTogglePopupProfilLuar() {
  let pop = document.getElementById("soc-profil-luar-modal");
  if (!pop) {
    pop = document.createElement("div");
    pop.id = "soc-profil-luar-modal";
    pop.style.cssText = Array.of(
      "position:fixed;inset:0;z-index:99990;",
      "background:rgba(9,13,22,0.82);backdrop-filter:blur(6px);",
      "display:none;align-items:center;justify-content:center;"
    ).join("");
    document.body.appendChild(pop);
  }
  const buka = getComputedStyle(pop).display === "none";
  if (!buka) {
    pop.style.display = "none";
    return;
  }

  const me = socPastikanProfilSaya();
  pop.innerHTML = "";

  const card = document.createElement("div");
  card.style.cssText = Array.of(
    "width:340px;max-width:92vw;background:#0f172a;",
    "border:1px solid #38bdf8;border-radius:14px;padding:16px;",
    "display:grid;gap:8px;color:#f8fafc;font-size:0.84em;"
  ).join("");

  const head = document.createElement("div");
  head.style.cssText =
    "display:flex;justify-content:space-between;align-items:center;";
  head.innerHTML = "<b style='color:#38bdf8;font-size:1.05em;'>PROFIL AKUN</b>";
  const btnX = document.createElement("button");
  btnX.type = "button";
  btnX.className = "btn-merah";
  btnX.textContent = "X";
  btnX.style.cssText = "width:auto;margin:0;padding:2px 8px;";
  btnX.onclick = () => { pop.style.display = "none"; };
  head.appendChild(btnX);

  const meta = document.createElement("div");
  meta.style.cssText =
    "background:#1e293b;padding:8px;border-radius:8px;display:grid;gap:2px;";
  meta.innerHTML =
    "<span>Username: <b>@" + me.username + "</b></span>" +
    "<small style='color:#94a3b8;'>ID: " + me.userId + "</small>" +
    "<small style='color:#94a3b8;'>Avatar: " + (me.avatar.preset || "r6") +
    " | Topi: " + (me.avatar.topi || "none") + "</small>";

  const inDisp = document.createElement("input");
  inDisp.type = "text";
  inDisp.value = me.displayName;
  inDisp.placeholder = "Nama tampilan";
  inDisp.style.margin = "0";

  const inBio = document.createElement("input");
  inBio.type = "text";
  inBio.value = me.bio;
  inBio.placeholder = "Bio singkat";
  inBio.style.margin = "0";

  const btnSimpan = document.createElement("button");
  btnSimpan.type = "button";
  btnSimpan.className = "btn-hijau";
  btnSimpan.textContent = "Simpan Profil";
  btnSimpan.style.margin = "0";
  btnSimpan.onclick = () => {
    const map = socBaca(SOC_PROFILES_KEY, {});
    map[me.userId] = {
      ...me,
      displayName: inDisp.value.trim() || me.displayName,
      bio: inBio.value.trim(),
      avatar: socAvatarSekarang()
    };
    socTulis(SOC_PROFILES_KEY, map);
    socPasangTombolAkunDiPilihPlot();
    pop.style.display = "none";
  };

  const btnOut = document.createElement("button");
  btnOut.type = "button";
  btnOut.className = "btn-merah";
  btnOut.textContent = "Sign Out / Ganti Akun";
  btnOut.style.margin = "0";
  btnOut.onclick = () => {
    pop.style.display = "none";
    if (typeof socLogoutAkun === "function") socLogoutAkun();
  };

  card.append(head, meta, inDisp, inBio, btnSimpan, btnOut);
  pop.appendChild(card);
  pop.style.display = "flex";
}

function socPasangTombolAkunDiPilihPlot() {
  const win = document.getElementById("plot-window");
  const listPrib = document.getElementById("plot-list-container");
  if (!win || !listPrib) return;

  let bar = document.getElementById("soc-plot-akun-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "soc-plot-akun-bar";
    bar.style.cssText = Array.of(
      "display:flex;justify-content:space-between;align-items:center;gap:6px;",
      "background:#1e293b;border:1px solid rgba(56,189,248,0.35);",
      "padding:6px 9px;border-radius:10px;margin:6px 0;font-size:0.8em;"
    ).join("");
    const anchor = document.getElementById("soc-plot-tabs-bar") || listPrib;
    anchor.parentNode.insertBefore(bar, anchor);
  }

  const me = socPastikanProfilSaya();
  bar.innerHTML = "";

  const label = document.createElement("span");
  label.style.cssText =
    "color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
  label.innerHTML =
    "<b style='color:#38bdf8;'>" + me.displayName + "</b> (@" + me.username + ")";

  const btnProfil = document.createElement("button");
  btnProfil.type = "button";
  btnProfil.textContent = "Profil / Akun";
  btnProfil.style.cssText =
    "width:auto;margin:0;padding:4px 9px;font-size:0.9em;" +
    "background:#0284c7;color:#fff;flex-shrink:0;";
  btnProfil.onclick = socTogglePopupProfilLuar;

  bar.append(label, btnProfil);
}

socPasangTombolAkunDiPilihPlot();
setInterval(socPasangTombolAkunDiPilihPlot, 400);
function socSedangDiLuarPlot() {
  const modal = document.getElementById("plot-modal");
  const win = document.getElementById("plot-window");
  const modalTampil = !!modal && getComputedStyle(modal).display !== "none";
  const winTampil = !!win && getComputedStyle(win).display !== "none";
  const belumPilih = typeof plotAktifId === "undefined" || !plotAktifId;
  return modalTampil || winTampil || belumPilih;
}

if (
  typeof socRenderChatKananTengah === "function" &&
  !socRenderChatKananTengah._guardPlotHooked
) {
  const _asliRenderChat = socRenderChatKananTengah;
  socRenderChatKananTengah = function () {
    const devOn = typeof modeDev !== "undefined" && modeDev;
    if (devOn || socSedangDiLuarPlot()) {
      const box = document.getElementById("soc-chat-dock");
      if (box) box.style.display = "none";
      return;
    }
    _asliRenderChat();
  };
  socRenderChatKananTengah._guardPlotHooked = true;
}

setInterval(() => {
  const box = document.getElementById("soc-chat-dock");
  const devOn = typeof modeDev !== "undefined" && modeDev;
  const sembunyi = devOn || socSedangDiLuarPlot();
  if (sembunyi) {
    if (box) box.style.display = "none";
  } else if (box && getComputedStyle(box).display === "none") {
    socRenderChatKananTengah();
  }
}, 200);

socRenderChatKananTengah();
let _socLastPubSig = "";

if (typeof socRefreshPlotTabsV2 === "function" && !socRefreshPlotTabsV2._stableHooked) {
  const _asliRefreshV2 = socRefreshPlotTabsV2;
  socRefreshPlotTabsV2 = function (paksa = false) {
    const rawPub = localStorage.getItem(SOC_PUB_KEY) || "[]";
    const sigSekarang =
      _socTabV2 + "|" + _socLobbyTag + "|" + _socLobbyCari + "|" + rawPub.length + "|" + rawPub.slice(-40);
    const contOnl = document.getElementById("soc-plot-online-pane");
    const contJel = document.getElementById("soc-plot-jelajah-pane");
    const sudahAdaBar = !!document.getElementById("soc-plot-tabs-bar");
    if (!paksa && sudahAdaBar && sigSekarang === _socLastPubSig) {
      if (contOnl) contOnl.style.display = _socTabV2 === "online" ? "grid" : "none";
      if (contJel) contJel.style.display = _socTabV2 === "jelajah" ? "grid" : "none";
      const listPrib = document.getElementById("plot-list-container");
      if (listPrib) listPrib.style.display = _socTabV2 === "pribadi" ? "" : "none";
      return;
    }
    _socLastPubSig = sigSekarang;
    _asliRefreshV2();

    if (_socTabV2 === "jelajah" && contJel) {
      const daftar = socBaca(SOC_PUB_KEY, Array.of());
      const info = document.createElement("div");
      info.style.cssText =
        "display:flex;justify-content:space-between;align-items:center;" +
        "font-size:11px;color:#38bdf8;background:#0f172a;padding:6px 8px;border-radius:8px;";
      info.innerHTML =
        "<span>Total game ter-publish di browser ini: <b>" + daftar.length + "</b></span>";
      const btnRef = document.createElement("button");
      btnRef.type = "button";
      btnRef.textContent = "Refresh";
      btnRef.style.cssText = "width:auto;margin:0;padding:2px 8px;";
      btnRef.onclick = () => socRefreshPlotTabsV2(true);
      info.appendChild(btnRef);
      contJel.insertBefore(info, contJel.firstChild);
    }
  };
  socRefreshPlotTabsV2._stableHooked = true;
}

if (typeof socPublishPlotAktif === "function" && !socPublishPlotAktif._sigHooked) {
  const _asliPubSig = socPublishPlotAktif;
  socPublishPlotAktif = function (deskripsi) {
    const res = _asliPubSig(deskripsi);
    _socLastPubSig = "";
    if (typeof socRefreshPlotTabsV2 === "function") socRefreshPlotTabsV2(true);
    return res;
  };
  socPublishPlotAktif._sigHooked = true;
}
