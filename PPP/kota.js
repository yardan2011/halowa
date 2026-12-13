const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.FogExp2(0x87ceeb, 0.0052);

const matahari = new THREE.DirectionalLight(0xffffff, 1.05);
matahari.position.set(40, 65, 40);
matahari.castShadow = true;
matahari.shadow.mapSize.set(1024, 1024);
matahari.shadow.bias = -0.0005;
scene.add(matahari);

const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.65);
scene.add(hemiLight);
scene.add(new THREE.AmbientLight(0x475569, 0.35));

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(500, 500),
  new THREE.MeshStandardMaterial({ color: 0x3a5f3a, visible: false })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const semuaObjekKota = [];
const _cacheDetailMat = {};

const PRESET_ATMOSFER = {
  siang: {
    bg: 0x87ceeb, fog: 0x87ceeb, density: 0.0052,
    sun: 0xffffff, sunInt: 1.05, sky: 0xdbeafe, gnd: 0x334155
  },
  sore: {
    bg: 0xf97316, fog: 0xfb923c, density: 0.0068,
    sun: 0xfed7aa, sunInt: 0.85, sky: 0xfdba74, gnd: 0x431407
  },
  malam: {
    bg: 0x090d16, fog: 0x0f172a, density: 0.0085,
    sun: 0x93c5fd, sunInt: 0.32, sky: 0x1e293b, gnd: 0x020617
  },
  neon: {
    bg: 0x0b0720, fog: 0x1e1b4b, density: 0.0078,
    sun: 0x38bdf8, sunInt: 0.55, sky: 0xc084fc, gnd: 0x090d16
  }
};

function setAtmosferScene(mode = "siang") {
  const p = PRESET_ATMOSFER[mode] || PRESET_ATMOSFER.siang;
  scene.background.setHex(p.bg);
  scene.fog.color.setHex(p.fog);
  scene.fog.density = p.density;
  matahari.color.setHex(p.sun);
  matahari.intensity = p.sunInt;
  hemiLight.color.setHex(p.sky);
  hemiLight.groundColor.setHex(p.gnd);
}

function terapkanTipeMaterial(mesh, tipeMat, warnaHex) {
  const tipe = tipeMat || "plastic";
  const mat = mesh.material;
  if (warnaHex) mat.color.set(warnaHex);

  mat.transparent = false;
  mat.opacity = 1.0;
  mat.metalness = 0.1;
  mat.roughness = 0.58;
  mat.wireframe = false;
  mat.emissive.setHex(0x000000);
  mat.emissiveIntensity = 0;

  if (tipe === "wood") {
    mat.roughness = 0.88;
    mat.metalness = 0.02;
  } else if (tipe === "metal") {
    mat.metalness = 0.82;
    mat.roughness = 0.2;
  } else if (tipe === "glass") {
    mat.transparent = true;
    mat.opacity = 0.4;
    mat.roughness = 0.08;
    mat.metalness = 0.25;
  } else if (tipe === "neon") {
    mat.emissive.copy(mat.color);
    mat.emissiveIntensity = 0.9;
  } else if (tipe === "lava") {
    mat.emissive.setHex(0xdc2626);
    mat.emissiveIntensity = 0.95;
    mat.roughness = 0.45;
  } else if (tipe === "hologram") {
    mat.transparent = true;
    mat.opacity = 0.48;
    mat.emissive.copy(mat.color);
    mat.emissiveIntensity = 0.75;
    mat.wireframe = true;
  } else if (tipe === "stone") {
    mat.roughness = 0.96;
    mat.metalness = 0.0;
  }

  mat.needsUpdate = true;
  if (mesh.userData) mesh.userData.materialType = tipe;
}

function ambilMatDetail(colorHex, emissiveHex = 0x000000) {
  const key = colorHex + "_" + emissiveHex;
  if (!_cacheDetailMat[key]) {
    _cacheDetailMat[key] = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      metalness: 0.4,
      roughness: 0.4
    });
  }
  return _cacheDetailMat[key];
}

function tambahDetailMesh(
  parent, geo, colorHex, x, y, z,
  rx = 0, ry = 0, rz = 0, emissiveHex = 0x000000, unikMat = false
) {
  const mat = unikMat
    ? new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: emissiveHex,
        metalness: 0.4,
        roughness: 0.4
      })
    : ambilMatDetail(colorHex, emissiveHex);
  const part = new THREE.Mesh(geo, mat);
  part.position.set(x, y, z);
  part.rotation.set(rx, ry, rz);
  part.castShadow = false;
  parent.add(part);
  return part;
}
const SPEK_BLOK = {
  lantai: { h: 0.5, c: 0x999999, g: () => new THREE.BoxGeometry(6, 0.5, 6) },
  tangga: { h: 0.5, c: 0xb5895a, g: () => new THREE.BoxGeometry(4, 0.5, 8) },
  gedung: { h: 18, c: 0x557799, g: () => new THREE.BoxGeometry(6, 18, 6) },
  rumah: { h: 4, c: 0xd9825b, g: () => new THREE.BoxGeometry(5, 4, 5) },
  jalan: { h: 0.1, c: 0x222222, g: () => new THREE.BoxGeometry(8, 0.1, 8) },
  pohon: { h: 6, c: 0x1e7b1e, g: () => new THREE.ConeGeometry(2, 6, 8) },
  lampu: {
    h: 5, c: 0xffff88, em: 0xffaa00,
    g: () => new THREE.CylinderGeometry(0.2, 0.2, 5, 10)
  },
  checkpoint: {
    h: 0.4, c: 0x38bdf8, em: 0x0369a1,
    g: () => new THREE.BoxGeometry(3.2, 0.4, 3.2)
  },
  lava_block: {
    h: 0.5, c: 0xff4500, em: 0xdc2626, emI: 0.9,
    g: () => new THREE.BoxGeometry(4.0, 0.5, 4.0)
  },
  switch_btn: {
    h: 0.4, c: 0x334155, mt: 0.6,
    g: () => new THREE.BoxGeometry(2.2, 0.4, 2.2)
  },
  toggle_lever: {
    h: 0.5, c: 0x1e293b, mt: 0.6,
    g: () => new THREE.BoxGeometry(1.4, 0.5, 1.8)
  },
  spinner_motor: {
    h: 0.7, c: 0x0284c7, mt: 0.7,
    g: () => new THREE.CylinderGeometry(1.3, 1.4, 0.7, 16)
  },
  jump_pad: {
    h: 0.4, c: 0x10b981, em: 0x047857,
    g: () => new THREE.CylinderGeometry(1.5, 1.7, 0.4, 20)
  },
  speed_pad: {
    h: 0.25, c: 0x06b6d4, em: 0x0e7490,
    g: () => new THREE.BoxGeometry(3.5, 0.25, 5.5)
  },
  tnt_barrel: {
    h: 2.0, c: 0xdc2626,
    g: () => new THREE.CylinderGeometry(0.85, 0.85, 2.0, 16)
  },
  spotlight_block: {
    h: 1.2, c: 0x334155, mt: 0.7,
    g: () => new THREE.BoxGeometry(1.2, 1.2, 1.4)
  },
  wind_fan: {
    h: 0.7, c: 0x475569, mt: 0.7,
    g: () => new THREE.CylinderGeometry(1.9, 1.9, 0.7, 20)
  },
  spike_trap: {
    h: 0.3, c: 0x334155,
    g: () => new THREE.BoxGeometry(2.4, 0.3, 2.4)
  },
  auto_door: {
    h: 5.0, c: 0x475569, mt: 0.6,
    g: () => new THREE.BoxGeometry(5.5, 5.0, 0.5)
  },
  treasure_chest: {
    h: 1.3, c: 0x92400e,
    g: () => new THREE.BoxGeometry(2.0, 1.3, 1.4)
  },
  boat_motor: {
    h: 1.4, c: 0x1d4ed8, mt: 0.6,
    g: () => new THREE.BoxGeometry(1.3, 1.4, 1.8)
  },
  thruster: {
    h: 1.4, c: 0xdc2626, mt: 0.5, rotX: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.55, 0.7, 2.0, 16)
  },
  ultra_thruster: {
    h: 1.8, c: 0x6d28d9, mt: 0.6, rotX: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.75, 0.95, 2.8, 20)
  },
  jet_turbine: {
    h: 2.0, c: 0xf1f5f9, mt: 0.75, rg: 0.25, rotX: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.95, 0.9, 3.4, 24)
  },
  balloon_block: {
    h: 2.6, c: 0xf43f5e,
    g: () => new THREE.SphereGeometry(1.3, 18, 18)
  },
  wheel_std: {
    h: 1.6, c: 0x18181b, rotZ: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.8, 0.8, 0.65, 20)
  },
  wheel_monster: {
    h: 2.8, c: 0x09090b, rotZ: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(1.4, 1.4, 1.15, 24)
  },
  car_seat: {
    h: 0.6, c: 0x78350f,
    g: () => new THREE.BoxGeometry(1.5, 0.6, 1.6)
  },
  pilot_seat: {
    h: 0.7, c: 0x1e3a8a,
    g: () => new THREE.BoxGeometry(1.7, 0.7, 1.8)
  },
  cannon: {
    h: 1.2, c: 0x27272a, mt: 0.8, rotX: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.38, 0.52, 2.4, 16)
  },
  big_cannon: {
    h: 1.8, c: 0x18181b, mt: 0.85, rotX: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.62, 0.85, 3.4, 20)
  },
  harpoon: {
    h: 1.1, c: 0xd97706, rotX: Math.PI / 2,
    g: () => new THREE.CylinderGeometry(0.35, 0.45, 1.8, 12)
  },
  portal: {
    h: 4.0, c: 0x00f5d4, em: 0x00bbf9,
    g: () => new THREE.TorusGeometry(1.6, 0.32, 12, 28)
  },
  magnet: {
    h: 1.4, c: 0xdc2626, mt: 0.6,
    g: () => new THREE.BoxGeometry(1.5, 1.4, 1.5)
  },
  hinge: {
    h: 0.8, c: 0xf59e0b, mt: 0.7,
    g: () => new THREE.CylinderGeometry(0.55, 0.55, 0.8, 16)
  }
};

function buatGeometriDanMaterial(jenis, warnaCustom) {
  const s = SPEK_BLOK[jenis];
  if (!s) {
    return {
      geo: new THREE.BoxGeometry(2, 2, 2),
      mat: new THREE.MeshStandardMaterial({ color: warnaCustom || 0x8899aa }),
      tinggiDasar: 2
    };
  }
  const geo = s.g();
  if (s.rotX) geo.rotateX(s.rotX);
  if (s.rotZ) geo.rotateZ(s.rotZ);
  const opsiMat = { color: warnaCustom || s.c };
  if (s.em !== undefined) opsiMat.emissive = s.em;
  if (s.emI !== undefined) opsiMat.emissiveIntensity = s.emI;
  if (s.mt !== undefined) opsiMat.metalness = s.mt;
  if (s.rg !== undefined) opsiMat.roughness = s.rg;
  return {
    geo,
    mat: new THREE.MeshStandardMaterial(opsiMat),
    tinggiDasar: s.h
  };
}
const NON_SOLID_BLOK = new Set([
  "jalan", "portal", "switch_btn", "toggle_lever",
  "jump_pad", "speed_pad", "wind_fan", "spike_trap",
  "treasure_chest", "checkpoint", "lava_block"
]);

const AUTO_ANCHOR_BLOK = new Set([
  "switch_btn", "toggle_lever", "spinner_motor",
  "jump_pad", "speed_pad", "spotlight_block",
  "wind_fan", "spike_trap", "auto_door",
  "treasure_chest", "checkpoint", "lava_block"
]);

function pasangDetailBuildABoat(mesh, jenis) {
  if (jenis === "checkpoint") {
    tambahDetailMesh(
      mesh,
      new THREE.CylinderGeometry(0.08, 0.08, 2.8, 10),
      0xe2e8f0, -1.2, 1.5, -1.2
    );
    mesh.userData.partIndikator = tambahDetailMesh(
      mesh,
      new THREE.BoxGeometry(1.1, 0.65, 0.08),
      0x22c55e, -0.65, 2.55, -1.2,
      0, 0, 0, 0x15803d, true
    );
  } else if (jenis === "lava_block") {
    tambahDetailMesh(
      mesh,
      new THREE.BoxGeometry(3.4, 0.08, 3.4),
      0xfacc15, 0, 0.27, 0,
      0, 0, 0, 0xf97316
    );
  } else if (jenis === "switch_btn") {
    mesh.userData.partIndikator = tambahDetailMesh(
      mesh,
      new THREE.CylinderGeometry(0.75, 0.85, 0.35, 16),
      0xff2244, 0, 0.3, 0,
      0, 0, 0, 0x440000, true
    );
  } else if (jenis === "toggle_lever") {
    mesh.userData.partIndikator = tambahDetailMesh(
      mesh,
      new THREE.BoxGeometry(0.25, 1.3, 0.25),
      0xf59e0b, 0, 0.65, 0,
      -0.45, 0, 0, 0x331100, true
    );
  } else if (jenis === "spinner_motor") {
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(3.2, 0.25, 0.45), 0x38bdf8, 0, 0.45, 0
    );
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(0.45, 0.25, 3.2), 0x38bdf8, 0, 0.45, 0
    );
  } else if (jenis === "jet_turbine") {
    tambahDetailMesh(
      mesh, new THREE.CylinderGeometry(0.7, 0.7, 0.3, 20),
      0x0284c7, 0, 0, -1.75, Math.PI / 2, 0, 0, 0x00aaff
    );
    tambahDetailMesh(
      mesh, new THREE.CylinderGeometry(0.65, 0.8, 0.4, 20),
      0x00ffff, 0, 0, 1.75, Math.PI / 2, 0, 0, 0x00ffff
    );
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(2.6, 0.15, 1.2), 0x94a3b8, 0, 0, 0.2
    );
  } else if (jenis === "thruster" || jenis === "ultra_thruster") {
    tambahDetailMesh(
      mesh, new THREE.ConeGeometry(0.65, 0.9, 16),
      0x1e293b, 0, 0, 1.2, Math.PI / 2
    );
  } else if (jenis === "car_seat" || jenis === "pilot_seat") {
    const c = jenis === "pilot_seat" ? 0x1d4ed8 : 0x92400e;
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(1.5, 1.3, 0.3), c, 0, 0.8, 0.65
    );
    if (jenis === "pilot_seat") {
      tambahDetailMesh(
        mesh, new THREE.CylinderGeometry(0.08, 0.08, 0.7),
        0x38bdf8, 0, 0.55, -0.55, 0.3, 0, 0, 0x0088ff
      );
    }
  } else if (jenis === "wheel_std" || jenis === "wheel_monster") {
    const r = jenis === "wheel_monster" ? 0.75 : 0.42;
    const w = jenis === "wheel_monster" ? 1.22 : 0.7;
    tambahDetailMesh(
      mesh, new THREE.CylinderGeometry(r, r, w, 16),
      0xe2e8f0, 0, 0, 0, 0, 0, Math.PI / 2
    );
  } else if (jenis === "cannon" || jenis === "big_cannon") {
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(1.3, 0.6, 1.6), 0x78350f, 0, -0.5, 0
    );
  } else if (jenis === "tnt_barrel") {
    tambahDetailMesh(
      mesh, new THREE.CylinderGeometry(0.88, 0.88, 0.25, 16),
      0x18181b, 0, 0.55, 0
    );
    tambahDetailMesh(
      mesh, new THREE.CylinderGeometry(0.88, 0.88, 0.25, 16),
      0x18181b, 0, -0.55, 0
    );
  } else if (jenis === "treasure_chest") {
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(2.06, 0.25, 1.46),
      0xfbbf24, 0, 0.2, 0, 0, 0, 0, 0x78350f
    );
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(0.35, 0.4, 0.15),
      0xfef08a, 0, 0.1, -0.72, 0, 0, 0, 0xca8a04
    );
  } else if (jenis === "auto_door") {
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(5.6, 0.3, 0.6), 0xf59e0b, 0, 2.35, 0
    );
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(5.6, 0.3, 0.6), 0xf59e0b, 0, -2.35, 0
    );
  } else if (jenis === "wind_fan") {
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(3.2, 0.15, 0.5), 0x38bdf8, 0, 0.4, 0
    );
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(0.5, 0.15, 3.2), 0x38bdf8, 0, 0.4, 0
    );
  } else if (jenis === "spike_trap") {
    [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6], [0, 0]]
      .forEach(([sx, sz]) => {
        tambahDetailMesh(
          mesh, new THREE.ConeGeometry(0.28, 1.1, 6),
          0xdc2626, sx, 0.65, sz
        );
      });
  } else if (jenis === "spotlight_block") {
    mesh.userData.partIndikator = tambahDetailMesh(
      mesh, new THREE.CylinderGeometry(0.45, 0.45, 0.2, 16),
      0x475569, 0, 0, -0.72, Math.PI / 2, 0, 0, 0x000000, true
    );
  } else if (jenis === "magnet") {
    tambahDetailMesh(
      mesh, new THREE.BoxGeometry(1.55, 0.35, 1.55), 0xe2e8f0, 0, 0.55, 0
    );
  } else if (jenis === "harpoon") {
    tambahDetailMesh(
      mesh, new THREE.ConeGeometry(0.45, 1.1, 8),
      0xfbbf24, 0, 0, -1.3, -Math.PI / 2
    );
  }
}

function taruhObjek(jenis, x, z, opsi = {}) {
  const { geo, mat, tinggiDasar } = buatGeometriDanMaterial(jenis, opsi.warna);
  const mesh = new THREE.Mesh(geo, mat);

  const sx = opsi.sx || 1;
  const sy = opsi.sy || 1;
  const sz = opsi.sz || 1;
  mesh.scale.set(sx, sy, sz);

  const defaultY = jenis === "tangga" ? 2 : (tinggiDasar * sy) / 2;
  mesh.position.set(x, opsi.y !== undefined ? opsi.y : defaultY, z);

  const deg = Math.PI / 180;
  const defRx = (jenis === "tangga" && opsi.rx === undefined)
    ? 30
    : (opsi.rx || 0);
  mesh.rotation.set(
    defRx * deg,
    (opsi.ry || opsi.rot || 0) * deg,
    (opsi.rz || 0) * deg
  );

  const pakaiAnchor = opsi.anchored !== undefined
    ? opsi.anchored
    : AUTO_ANCHOR_BLOK.has(jenis);
  const pakaiShadow = opsi.shadow !== undefined ? opsi.shadow : true;
  const pakaiCollision = opsi.collision !== undefined
    ? opsi.collision
    : !NON_SOLID_BLOK.has(jenis);

  mesh.castShadow = pakaiShadow;
  mesh.receiveShadow = pakaiShadow;

  const tipeMat = opsi.materialType || "plastic";
  mesh.userData = {
    bisaDiedit: true,
    jenis,
    tinggiDasar,
    anchored: pakaiAnchor,
    velY: 0,
    collision: pakaiCollision,
    shadow: pakaiShadow,
    materialType: tipeMat,
    customScript: opsi.customScript || "",
    triggerBy: opsi.triggerBy || "",
    warnaHex: opsi.warna || "#" + mesh.material.color.getHexString()
  };

  pasangDetailBuildABoat(mesh, jenis);
  if (opsi.materialType) terapkanTipeMaterial(mesh, tipeMat);
  scene.add(mesh);
  semuaObjekKota.push(mesh);
  return mesh;
}
