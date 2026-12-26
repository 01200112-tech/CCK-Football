// =========================================================
// engine/renderer3d.js（画面揺れゼロ・体ごとドリブル前傾対応版）
// ・カメラはボール保持者がいる時オーナー座標を追従（揺れ・酔い防止）
// ・ゴール付近のカメラズーム切替を滑らかに補間
// ・移動速度に応じて上半身が自然に前傾する「体ごとドリブル」表現
// ・身長差強調・ヘディングジャンプ高度連動・パス先ターゲットリング
// =========================================================

window.Renderer3D = {
  scene: null,
  camera: null,
  renderer: null,
  ballMesh: null,
  cursorMesh: null,
  passTargetMesh: null,
  headerEffects: [],
  playerMeshes: new Map(),

  init(containerId = 'game-canvas-wrap') {
    const container = document.getElementById(containerId) || document.body;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1622);
    this.scene.fog = new THREE.Fog(0x0b1622, 105, 240);

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 360);
    this.camera.position.set(0, 30, 46);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
    this.scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xffffff, 0.95);
    sunLight.position.set(42, 75, 45);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 200;
    const d = 76;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    this.scene.add(sunLight);

    this.buildPitch();
    this.buildGoal(-window.PITCH_CONST.HALF_W, 1);
    this.buildGoal(window.PITCH_CONST.HALF_W, -1);
    this.buildBall();
    this.buildCursor();
    this.buildPassTarget();

    window.addEventListener('resize', () => this.onResize(container));
  },

  onResize(container) {
    if (!this.renderer || !this.camera) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  },

  buildPitch() {
    const P = window.PITCH_CONST;
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 830;
    const ctx = canvas.getContext('2d');

    const stripes = 20;
    const sw = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1d7536' : '#23853f';
      ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 5;
    const padX = 30, padY = 26;
    const pw = canvas.width - padX * 2;
    const ph = canvas.height - padY * 2;

    ctx.strokeRect(padX, padY, pw, ph);
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, padY);
    ctx.lineTo(canvas.width / 2, canvas.height - padY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 6, 0, Math.PI * 2);
    ctx.fill();

    const penW = 168, penH = 420;
    const goalAreaW = 60, goalAreaH = 200;
    ctx.strokeRect(padX, (canvas.height - penH) / 2, penW, penH);
    ctx.strokeRect(canvas.width - padX - penW, (canvas.height - penH) / 2, penW, penH);
    ctx.strokeRect(padX, (canvas.height - goalAreaH) / 2, goalAreaW, goalAreaH);
    ctx.strokeRect(canvas.width - padX - goalAreaW, (canvas.height - goalAreaH) / 2, goalAreaW, goalAreaH);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(P.W + 8, P.H + 8);
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const pitch = new THREE.Mesh(geo, mat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    this.scene.add(pitch);
  },

  buildGoal(goalX, inwardDir) {
    const P = window.PITCH_CONST;
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.2 });
    const postR = 0.16;
    const goalW = P.GOAL_W;
    const goalH = P.GOAL_H;
    const goalD = P.GOAL_DEPTH;
    const halfW = goalW / 2;

    const postGeo = new THREE.CylinderGeometry(postR, postR, goalH, 12);
    const p1 = new THREE.Mesh(postGeo, postMat);
    p1.position.set(0, goalH / 2, -halfW);
    p1.castShadow = true;
    const p2 = p1.clone();
    p2.position.z = halfW;

    const barGeo = new THREE.CylinderGeometry(postR, postR, goalW + postR * 2, 12);
    const bar = new THREE.Mesh(barGeo, postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, goalH, 0);
    bar.castShadow = true;

    const netMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.34, side: THREE.DoubleSide
    });

    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(goalW, goalH, 12, 5), netMat);
    backNet.rotation.y = Math.PI / 2;
    backNet.position.set(-inwardDir * goalD, goalH / 2, 0);

    const topNet = new THREE.Mesh(new THREE.PlaneGeometry(goalD, goalW, 4, 12), netMat);
    topNet.rotation.x = Math.PI / 2;
    topNet.position.set(-inwardDir * (goalD / 2), goalH, 0);

    const sideNetGeo = new THREE.PlaneGeometry(goalD, goalH, 4, 5);
    const sideNet1 = new THREE.Mesh(sideNetGeo, netMat);
    sideNet1.position.set(-inwardDir * (goalD / 2), goalH / 2, -halfW);
    const sideNet2 = sideNet1.clone();
    sideNet2.position.z = halfW;

    group.add(p1, p2, bar, backNet, topNet, sideNet1, sideNet2);
    group.position.set(goalX, 0, 0);
    this.scene.add(group);
  },

  createBallTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = '#111827';
    const spots = [
      [32, 32], [96, 32], [160, 32], [224, 32],
      [64, 64], [128, 64], [192, 64],
      [32, 96], [96, 96], [160, 96], [224, 96]
    ];
    for (const [x, y] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  },

  buildBall() {
    const visualR = window.PITCH_CONST.BALL_R * 1.18;
    const geo = new THREE.SphereGeometry(visualR, 24, 24);
    const mat = new THREE.MeshStandardMaterial({
      map: this.createBallTexture(),
      roughness: 0.32,
      metalness: 0.05
    });
    this.ballMesh = new THREE.Mesh(geo, mat);
    this.ballMesh.castShadow = true;
    this.ballMesh.position.set(0, visualR, 0);
    this.scene.add(this.ballMesh);
  },

  buildCursor() {
    const geo = new THREE.RingGeometry(0.95, 1.28, 32);
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 });
    this.cursorMesh = new THREE.Mesh(geo, mat);
    this.cursorMesh.rotation.x = -Math.PI / 2;
    this.cursorMesh.position.y = 0.06;
    this.scene.add(this.cursorMesh);
  },

  buildPassTarget() {
    const geo = new THREE.RingGeometry(0.85, 1.22, 32);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    this.passTargetMesh = new THREE.Mesh(geo, mat);
    this.passTargetMesh.rotation.x = -Math.PI / 2;
    this.passTargetMesh.position.y = 0.07;
    this.passTargetMesh.visible = false;
    this.scene.add(this.passTargetMesh);
  },

  spawnHeaderEffect(x, y, z) {
    if (!this.scene) return;
    const geo = new THREE.RingGeometry(0.28, 0.52, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(x, Math.max(1.8, y), z);
    ring.lookAt(this.camera ? this.camera.position : new THREE.Vector3(0, 30, 46));
    this.scene.add(ring);

    const flashGeo = new THREE.SphereGeometry(0.42, 12, 12);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);
    flash.position.set(x, Math.max(1.8, y), z);
    this.scene.add(flash);

    this.headerEffects.push({ ring, flash, life: 0.42, maxLife: 0.42 });
  },

  updateHeaderEffects(dt) {
    for (let i = this.headerEffects.length - 1; i >= 0; i--) {
      const fx = this.headerEffects[i];
      fx.life -= dt;
      const t = 1 - Math.max(0, fx.life / fx.maxLife);
      const scale = 1.0 + t * 3.8;
      fx.ring.scale.set(scale, scale, 1);
      fx.ring.material.opacity = Math.max(0, 0.95 * (1 - t));
      if (this.camera) fx.ring.lookAt(this.camera.position);

      const fScale = 1.0 + t * 1.4;
      fx.flash.scale.set(fScale, fScale, fScale);
      fx.flash.material.opacity = Math.max(0, 0.9 * (1 - t * 1.6));

      if (fx.life <= 0) {
        this.scene.remove(fx.ring);
        this.scene.remove(fx.flash);
        this.headerEffects.splice(i, 1);
      }
    }
  },

  getKitColors(player) {
    if (player.role === 'gk') {
      return player.team === 'home'
        ? { shirt: 0xfacc15, accent: 0x1e293b, shorts: 0x1e293b, sock: 0xfacc15, glove: 0xffffff }
        : { shirt: 0x10b981, accent: 0x064e3b, shorts: 0x064e3b, sock: 0x10b981, glove: 0xf8fafc };
    }
    return player.team === 'home'
      ? { shirt: 0x2563eb, accent: 0xffffff, shorts: 0xf8fafc, sock: 0x1d4ed8, glove: null }
      : { shirt: 0xdc2626, accent: 0x111827, shorts: 0x111827, sock: 0xb91c1c, glove: null };
  },

  createPlayerMesh(player) {
    const group = new THREE.Group();
    const kit = this.getKitColors(player);

    const hScale = player.height
      ? Math.max(0.85, Math.min(1.26, 1.0 + ((player.height - 180) / 180) * 1.95))
      : 1.0;
    const wScale = player.weight
      ? Math.max(0.88, Math.min(1.20, player.weight / 75))
      : 1.0;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.85 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: kit.shirt, roughness: 0.48 });
    const accentMat = new THREE.MeshStandardMaterial({ color: kit.accent, roughness: 0.45 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: kit.shorts, roughness: 0.6 });
    const sockMat = new THREE.MeshStandardMaterial({ color: kit.sock, roughness: 0.6 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.15 });

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 10), skinMat);
    neck.position.y = 1.54;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), skinMat);
    head.position.y = 1.72;
    head.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.74, -0.02);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.56, 12), shirtMat);
    torso.scale.set(1.08, 1.0, 0.72);
    torso.position.y = 1.24;
    torso.castShadow = true;
    const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.04), accentMat);
    chestStripe.position.set(0, 1.32, 0.16);

    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.24, 12), shortsMat);
    shorts.scale.set(1.05, 1.0, 0.78);
    shorts.position.y = 0.88;
    shorts.castShadow = true;

    const makeArm = (side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.29, 1.46, 0);
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), shirtMat);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.22, 10), shirtMat);
      sleeve.position.y = -0.10;
      sleeve.castShadow = true;
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.28, 10), skinMat);
      forearm.position.y = -0.32;
      forearm.castShadow = true;
      const handMat = kit.glove ? new THREE.MeshStandardMaterial({ color: kit.glove, roughness: 0.4 }) : skinMat;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(kit.glove ? 0.078 : 0.058, 8, 8), handMat);
      hand.position.y = -0.47;
      armGroup.add(shoulder, sleeve, forearm, hand);
      return armGroup;
    };
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    const makeLeg = (side) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(side * 0.115, 0.78, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.082, 0.34, 10), shortsMat);
      thigh.position.y = -0.15;
      thigh.castShadow = true;
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 8), skinMat);
      knee.position.y = -0.34;
      const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.062, 0.36, 10), sockMat);
      calf.position.y = -0.52;
      calf.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.28), bootMat);
      boot.position.set(0, -0.71, 0.05);
      boot.castShadow = true;
      legGroup.add(thigh, knee, calf, boot);
      return legGroup;
    };
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    group.add(neck, head, hair, torso, chestStripe, shorts, leftArm, rightArm, leftLeg, rightLeg);
    group.scale.set(wScale, hScale, wScale);

    group.userData = { leftArm, rightArm, leftLeg, rightLeg, head, hair };
    this.scene.add(group);
    this.playerMeshes.set(player, group);
    return group;
  },

  syncPlayersList(players) {
    this.playerMeshes.forEach((mesh) => this.scene.remove(mesh));
    this.playerMeshes.clear();
    for (let i = 0; i < players.length; i++) {
      this.createPlayerMesh(players[i]);
    }
  },

  updatePlayerVisual(p) {
    const mesh = this.playerMeshes.get(p);
    if (!mesh) return;

    mesh.position.set(p.x, 0, p.z);

    if (p.facingX !== undefined && p.facingZ !== undefined) {
      mesh.rotation.y = Math.atan2(p.facingX, p.facingZ);
    }

    const { leftArm, rightArm, leftLeg, rightLeg } = mesh.userData;

    if (p.slideTimer > 0) {
      mesh.rotation.x = -0.82;
      mesh.position.y = 0.22;
      return;
    }

    if (p.headerTimer > 0) {
      const progress = Math.min(1, p.headerTimer / 0.45);
      const reach = (p.phys && typeof p.phys.aerialReach === 'number') ? p.phys.aerialReach : 0;
      const jumpH = Math.sin(progress * Math.PI) * (1.35 + Math.max(0, reach * 0.45));
      mesh.position.y = Math.max(0.15, jumpH);
      mesh.rotation.x = 0.65 * Math.sin(progress * Math.PI);
      leftArm.rotation.x = -1.2;
      rightArm.rotation.x = -1.2;
      leftLeg.rotation.x = -0.45;
      rightLeg.rotation.x = 0.35;
      if (!p._headerFxSpawned) {
        p._headerFxSpawned = true;
        this.spawnHeaderEffect(p.x, mesh.position.y + 1.85, p.z);
      }
      return;
    } else {
      p._headerFxSpawned = false;
    }

    // ★走る速さに合わせて上半身を自然に前傾（体ごとドリブルしている感）
    const spd = Math.hypot(p.vx || 0, p.vz || 0);
    const targetLean = spd > 0.35 ? Math.min(0.24, spd * 0.022) : 0;
    mesh.rotation.x += (targetLean - mesh.rotation.x) * 0.18;

    if (spd > 0.35) {
      const swing = Math.sin(p.runCycle || 0) * Math.min(0.88, spd * 0.095);
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.85;
      rightArm.rotation.x = swing * 0.85;
    } else {
      leftLeg.rotation.x *= 0.8;
      rightLeg.rotation.x *= 0.8;
      leftArm.rotation.x *= 0.8;
      rightArm.rotation.x *= 0.8;
    }
  },

  updateBallVisual(ball, dt) {
    if (!this.ballMesh) return;
    const visualR = window.PITCH_CONST.BALL_R * 1.18;
    this.ballMesh.position.set(ball.x, Math.max(visualR, ball.y), ball.z);

    const spd = Math.hypot(ball.vx || 0, ball.vz || 0);
    if (spd > 0.1 || Math.abs(ball.spinY || 0) > 0.1) {
      this.ballMesh.rotation.z -= (ball.vx || 0) * dt * 1.5;
      this.ballMesh.rotation.x += (ball.vz || 0) * dt * 1.5;
      this.ballMesh.rotation.y += (ball.spinY || 0) * dt * 2.2;
    }
  },

  updateCursor(activePlayer, timeSec) {
    if (!this.cursorMesh) return;
    if (!activePlayer) {
      this.cursorMesh.visible = false;
      return;
    }
    this.cursorMesh.visible = true;
    this.cursorMesh.position.set(activePlayer.x, 0.06, activePlayer.z);
    const pulse = 1.0 + Math.sin(timeSec * 6.0) * 0.06;
    this.cursorMesh.scale.set(pulse, pulse, 1);
  },

  updatePassTarget(targetPlayer, timeSec) {
    if (!this.passTargetMesh) return;
    if (!targetPlayer) {
      this.passTargetMesh.visible = false;
      return;
    }
    this.passTargetMesh.visible = true;
    this.passTargetMesh.position.set(targetPlayer.x, 0.07, targetPlayer.z);
    const pulse = 1.0 + Math.sin(timeSec * 9.0) * 0.12;
    this.passTargetMesh.scale.set(pulse, pulse, 1);
  },

  // ★画面揺れゼロの滑らかカメラ
  updateCamera(ball, dt) {
    if (!this.camera) return;

    // 誰かがボールを持っている時は、ボールの細かい揺れではなく「持ち主の座標」を追う
    const focusX = ball.owner ? ball.owner.x : ball.x;
    const focusZ = ball.owner ? ball.owner.z : ball.z;

    // ゴール前のズーム切替を「段差なし」で滑らかに補間
    const goalBlend = Math.max(0, Math.min(1, (Math.abs(focusX) - 28) / 18));
    const camHeight = 29.5 - goalBlend * 6.5;
    const camDistZ = 45.0 - goalBlend * 9.0;

    const targetCamX = Math.max(-44, Math.min(44, focusX * 0.72));
    const targetCamZ = Math.max(-18, Math.min(22, focusZ * 0.45)) + camDistZ;

    const lerpRate = Math.min(1, dt * 3.6);
    this.camera.position.x += (targetCamX - this.camera.position.x) * lerpRate;
    this.camera.position.y += (camHeight - this.camera.position.y) * lerpRate;
    this.camera.position.z += (targetCamZ - this.camera.position.z) * lerpRate;

    const lookX = Math.max(-52, Math.min(52, focusX * 0.85));
    const lookZ = Math.max(-22, Math.min(22, focusZ * 0.55));
    this.camera.lookAt(lookX, 0.5, lookZ);
  },

  renderFrame(players, ball, activePlayer, dt, timeSec = 0, passTargetPlayer = null) {
    if (!this.renderer || !this.scene || !this.camera) return;

    for (let i = 0; i < players.length; i++) {
      this.updatePlayerVisual(players[i]);
    }
    this.updateHeaderEffects(dt);
    this.updateBallVisual(ball, dt);
    this.updateCursor(activePlayer, timeSec);
    this.updatePassTarget(passTargetPlayer, timeSec);
    this.updateCamera(ball, dt);

    this.renderer.render(this.scene, this.camera);
  }
};
