// =========================================================
// engine/renderer3d.js  [Part 1/3]
// 3D描画エンジン（Three.js）
// ・シーン / カメラ / レンダラー / スタジアム照明
// ・芝生ストライプ＆白線・立体ゴールポスト＆ネット
// =========================================================

window.Renderer3D = {
  scene: null,
  camera: null,
  renderer: null,
  ballMesh: null,
  cursorMesh: null,
  playerMeshes: new Map(), // player -> Three.Group

  init(containerId = 'game-canvas-wrap') {
    const container = document.getElementById(containerId) || document.body;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. シーン作成（ナイトゲームの少し澄んだ空気感）
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1622);
    this.scene.fog = new THREE.Fog(0x0b1622, 85, 190);

    // 2. カメラ（ダイナミックワイド：少し引きのテレビ中継アングル）
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 300);
    this.camera.position.set(0, 28, 42);
    this.camera.lookAt(0, 0, 0);

    // 3. レンダラー（影・アンチエイリアス有効）
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // 4. スタジアム照明
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.62);
    this.scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xffffff, 0.95);
    sunLight.position.set(35, 65, 38);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 160;
    const d = 62;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    this.scene.add(sunLight);

    // 5. ピッチ・ゴール・ボール・カーソル生成
    this.buildPitch();
    this.buildGoal(-window.PITCH_CONST.HALF_W, 1);
    this.buildGoal(window.PITCH_CONST.HALF_W, -1);
    this.buildBall();
    this.buildCursor();

    // リサイズ対応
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
    // Canvasでリアルな縞模様の芝生テクスチャ＋白線を生成
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 664;
    const ctx = canvas.getContext('2d');

    // 芝生ストライプ
    const stripes = 18;
    const sw = canvas.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1f7a38' : '#248740';
      ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
    }

    // 白線描画ヘルパー
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    const padX = 24, padY = 22;
    const pw = canvas.width - padX * 2;
    const ph = canvas.height - padY * 2;

    // 外枠
    ctx.strokeRect(padX, padY, pw, ph);
    // ハーフウェーライン
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, padY);
    ctx.lineTo(canvas.width / 2, canvas.height - padY);
    ctx.stroke();
    // センターサークル
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 85, 0, Math.PI * 2);
    ctx.stroke();
    // 左右ペナルティエリア
    const penW = 152, penH = 380;
    const goalAreaW = 54, goalAreaH = 180;
    ctx.strokeRect(padX, (canvas.height - penH) / 2, penW, penH);
    ctx.strokeRect(canvas.width - padX - penW, (canvas.height - penH) / 2, penW, penH);
    ctx.strokeRect(padX, (canvas.height - goalAreaH) / 2, goalAreaW, goalAreaH);
    ctx.strokeRect(canvas.width - padX - goalAreaW, (canvas.height - goalAreaH) / 2, goalAreaW, goalAreaH);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(P.W + 6, P.H + 6);
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const pitch = new THREE.Mesh(geo, mat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    this.scene.add(pitch);
  },

  buildGoal(goalX, inwardDir) {
    const P = window.PITCH_CONST;
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.2 });
    const postR = 0.14;
    const halfW = P.GOAL_W / 2;

    // 左・右ポスト
    const postGeo = new THREE.CylinderGeometry(postR, postR, P.GOAL_H, 12);
    const p1 = new THREE.Mesh(postGeo, postMat);
    p1.position.set(0, P.GOAL_H / 2, -halfW);
    p1.castShadow = true;
    const p2 = p1.clone();
    p2.position.z = halfW;

    // クロスバー
    const barGeo = new THREE.CylinderGeometry(postR, postR, P.GOAL_W + postR * 2, 12);
    const bar = new THREE.Mesh(barGeo, postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, P.GOAL_H, 0);
    bar.castShadow = true;

    // 簡易ネット（半透明グリッド）
    const netMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0, wireframe: true, transparent: true, opacity: 0.28, side: THREE.DoubleSide
    });
    const backNet = new THREE.Mesh(new THREE.PlaneGeometry(P.GOAL_W, P.GOAL_H, 10, 4), netMat);
    backNet.rotation.y = Math.PI / 2;
    backNet.position.set(-inwardDir * P.GOAL_DEPTH, P.GOAL_H / 2, 0);

    group.add(p1, p2, bar, backNet);
    group.position.set(goalX, 0, 0);
    this.scene.add(group);
  },

  buildBall() {
    const geo = new THREE.SphereGeometry(window.PITCH_CONST.BALL_R * 1.45, 20, 20);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    this.ballMesh = new THREE.Mesh(geo, mat);
    this.ballMesh.castShadow = true;
    this.ballMesh.position.set(0, window.PITCH_CONST.BALL_R * 1.45, 0);
    this.scene.add(this.ballMesh);
  },

  buildCursor() {
    const geo = new THREE.RingGeometry(0.95, 1.25, 28);
    const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    this.cursorMesh = new THREE.Mesh(geo, mat);
    this.cursorMesh.rotation.x = -Math.PI / 2;
    this.cursorMesh.position.y = 0.06;
    this.scene.add(this.cursorMesh);
  }
};
// =========================================================
// engine/renderer3d.js  [Part 2/3]
// 3D選手モデル生成（身長・体重スケール反映）＆ 走行アニメーション
// ※Part 1/3 の一番下にそのまま貼り付けてOK
// =========================================================

// チームカラー定義（HOME: ロイヤルブルー / AWAY: クリムゾンレッド / GK: 専用カラー）
window.Renderer3D.getKitColors = function (player) {
  if (player.role === 'gk') {
    return player.team === 'home'
      ? { shirt: 0xfacc15, shorts: 0x1e293b } // 味方GK: イエロー
      : { shirt: 0x10b981, shorts: 0x064e3b }; // 相手GK: エメラルド
  }
  return player.team === 'home'
    ? { shirt: 0x2563eb, shorts: 0xf8fafc }   // HOME: ブルー × ホワイト
    : { shirt: 0xdc2626, shorts: 0x111827 };  // AWAY: レッド × ブラック
};

// 1人分の3D選手モデルを生成
window.Renderer3D.createPlayerMesh = function (player) {
  const group = new THREE.Group();
  const kit = this.getKitColors(player);

  // 身長・体重から体格スケールを計算（180cm・75kgを基準1.0）
  const hScale = player.height ? Math.max(0.88, Math.min(1.16, player.height / 180)) : 1.0;
  const wScale = player.weight ? Math.max(0.88, Math.min(1.18, player.weight / 75)) : 1.0;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: kit.shirt, roughness: 0.55 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: kit.shorts, roughness: 0.65 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 });

  // 頭
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), skinMat);
  head.position.y = 1.68;
  head.castShadow = true;

  // 胴体（ユニフォーム）
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.28), shirtMat);
  torso.position.y = 1.22;
  torso.castShadow = true;

  // ショーツ
  const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.27), shortsMat);
  shorts.position.y = 0.85;
  shorts.castShadow = true;

  // 腕（ピボットを肩の位置に合わせる）
  const armGeo = new THREE.BoxGeometry(0.14, 0.52, 0.14);
  armGeo.translate(0, -0.22, 0);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.31, 1.46, 0);
  leftArm.castShadow = true;

  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.31, 1.46, 0);
  rightArm.castShadow = true;

  // 脚（ピボットを股関節の位置に合わせる）
  const legGeo = new THREE.BoxGeometry(0.17, 0.72, 0.18);
  legGeo.translate(0, -0.34, 0);
  const leftLeg = new THREE.Mesh(legGeo, skinMat);
  leftLeg.position.set(-0.12, 0.74, 0);
  leftLeg.castShadow = true;

  const rightLeg = new THREE.Mesh(legGeo, skinMat);
  rightLeg.position.set(0.12, 0.74, 0);
  rightLeg.castShadow = true;

  // スパイク
  const bootGeo = new THREE.BoxGeometry(0.18, 0.10, 0.28);
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(0, -0.68, 0.05);
  leftLeg.add(leftBoot);

  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(0, -0.68, 0.05);
  rightLeg.add(rightBoot);

  group.add(head, torso, shorts, leftArm, rightArm, leftLeg, rightLeg);
  group.scale.set(wScale, hScale, wScale);

  // アニメーション用に子パーツを保存
  group.userData = { leftArm, rightArm, leftLeg, rightLeg };
  this.scene.add(group);
  this.playerMeshes.set(player, group);
  return group;
};

// 全選手メッシュをまとめて登録
window.Renderer3D.syncPlayersList = function (players) {
  // 既存の古いメッシュをクリア
  this.playerMeshes.forEach((mesh) => this.scene.remove(mesh));
  this.playerMeshes.clear();

  for (let i = 0; i < players.length; i++) {
    this.createPlayerMesh(players[i]);
  }
};

// 1人分の座標・向き・走行アニメーションを更新
window.Renderer3D.updatePlayerVisual = function (p) {
  const mesh = this.playerMeshes.get(p);
  if (!mesh) return;

  mesh.position.set(p.x, 0, p.z);

  // 進行方向（facingX, facingZ）へ回転
  if (p.facingX !== undefined && p.facingZ !== undefined) {
    mesh.rotation.y = Math.atan2(p.facingX, p.facingZ);
  }

  // スライディング中は体を倒す
  if (p.slideTimer > 0) {
    mesh.rotation.x = -0.78;
    mesh.position.y = 0.22;
    return;
  }
  mesh.rotation.x = 0;

  // 走行スピードに応じた腕・脚スイング
  const spd = Math.hypot(p.vx || 0, p.vz || 0);
  const { leftArm, rightArm, leftLeg, rightLeg } = mesh.userData;
  if (spd > 0.35) {
    const swing = Math.sin(p.runCycle || 0) * Math.min(0.85, spd * 0.085);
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
};
// =========================================================
// engine/renderer3d.js  [Part 3/3]
// ダイナミックワイドカメラ追従・ボール回転・統合レンダリング
// ※Part 2/3 の一番下にそのまま貼り付けて保存すれば完成！
// =========================================================

// ボールの位置・回転を反映
window.Renderer3D.updateBallVisual = function (ball, dt) {
  if (!this.ballMesh) return;
  const visualR = window.PITCH_CONST.BALL_R * 1.45;
  this.ballMesh.position.set(ball.x, Math.max(visualR, ball.y), ball.z);

  // 転がり＆スピンに合わせた回転演出
  const spd = Math.hypot(ball.vx || 0, ball.vz || 0);
  if (spd > 0.1 || Math.abs(ball.spinY || 0) > 0.1) {
    this.ballMesh.rotation.z -= (ball.vx || 0) * dt * 1.4;
    this.ballMesh.rotation.x += (ball.vz || 0) * dt * 1.4;
    this.ballMesh.rotation.y += (ball.spinY || 0) * dt * 2.0;
  }
};

// アクティブ選手の足元カーソルを更新
window.Renderer3D.updateCursor = function (activePlayer, timeSec) {
  if (!this.cursorMesh) return;
  if (!activePlayer) {
    this.cursorMesh.visible = false;
    return;
  }
  this.cursorMesh.visible = true;
  this.cursorMesh.position.set(activePlayer.x, 0.06, activePlayer.z);
  // さりげない脈動アニメ
  const pulse = 1.0 + Math.sin(timeSec * 6.0) * 0.06;
  this.cursorMesh.scale.set(pulse, pulse, 1);
};

// ダイナミックワイドカメラ（ボールを滑らかに追従＋ゴール前は少し寄る）
window.Renderer3D.updateCamera = function (ball, dt) {
  if (!this.camera) return;

  const isNearGoal = Math.abs(ball.x) > 30;
  const camHeight = isNearGoal ? 22.0 : 27.5;
  const camDistZ = isNearGoal ? 34.0 : 41.5;

  const targetCamX = Math.max(-36, Math.min(36, ball.x * 0.72));
  const targetCamZ = Math.max(-14, Math.min(18, ball.z * 0.45)) + camDistZ;

  const lerpRate = Math.min(1, dt * 4.2);
  this.camera.position.x += (targetCamX - this.camera.position.x) * lerpRate;
  this.camera.position.y += (camHeight - this.camera.position.y) * lerpRate;
  this.camera.position.z += (targetCamZ - this.camera.position.z) * lerpRate;

  const lookX = Math.max(-44, Math.min(44, ball.x * 0.85));
  const lookZ = Math.max(-18, Math.min(18, ball.z * 0.55));
  this.camera.lookAt(lookX, 0.5, lookZ);
};

// 毎フレーム呼ぶ統合レンダリング関数
window.Renderer3D.renderFrame = function (players, ball, activePlayer, dt, timeSec = 0) {
  if (!this.renderer || !this.scene || !this.camera) return;

  for (let i = 0; i < players.length; i++) {
    this.updatePlayerVisual(players[i]);
  }
  this.updateBallVisual(ball, dt);
  this.updateCursor(activePlayer, timeSec);
  this.updateCamera(ball, dt);

  this.renderer.render(this.scene, this.camera);
};
