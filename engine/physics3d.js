// =========================================================
// engine/physics3d.js  [Part 1/3]
// プロ仕様 3Dサッカー物理エンジン
// ・マグヌス効果（カーブ・ドライブ回転）
// ・空気抵抗・芝生バウンド・転がり摩擦
// ・ポスト反射・ゴール判定
// =========================================================

window.PITCH_CONST = {
  W: 105.0,          // X軸: -52.5 〜 +52.5 (右がhome攻撃方向)
  H: 68.0,           // Z軸: -34.0 〜 +34.0
  HALF_W: 52.5,
  HALF_H: 34.0,
  GOAL_W: 7.32,      // ゴール幅 (Z: -3.66 〜 +3.66)
  GOAL_H: 2.44,      // ゴール高さ
  GOAL_DEPTH: 2.2,
  BALL_R: 0.22       // リアルサイズ基準 (描画時は視認性のため少し大きめでもOK)
};

window.PHYSICS_CONST = {
  GRAVITY: 9.81 * 1.45,  // ゲームで気持ちいい放物線になる重力補正
  AIR_DRAG: 0.16,        // 空気抵抗係数
  MAGNUS_COEFF: 0.34,    // 回転による曲がり・落ち方（カーブ/ドライブ）
  GRASS_BOUNCE: 0.56,    // 芝生でのバウンド反発係数
  GRASS_FRICTION: 0.78,  // バウンド時の横減衰
  ROLL_DRAG: 1.45,       // 地面を転がる時の摩擦
  SPIN_DECAY_AIR: 0.4,   // 空中の回転減衰
  SPIN_DECAY_GRASS: 2.2, // 芝生接地時の回転減衰
  POST_BOUNCE: 0.72      // ポスト・バー直撃時の反発係数
};

window.PhysicsEngine = {
  // ボールの物理状態オブジェクトを生成
  createBallState() {
    return {
      x: 0, y: window.PITCH_CONST.BALL_R, z: 0,
      vx: 0, vy: 0, vz: 0,
      // 回転角速度 (rad/s): spinY=横カーブ, spinX=縦ドライブ/バックスピン
      spinX: 0, spinY: 0, spinZ: 0,
      owner: null,
      lastKicker: null,
      kickIgnoreTimer: 0,
      inGoalNet: false
    };
  },

  // ボールの速度・回転・座標をリセット
  resetBall(ball, x = 0, z = 0) {
    ball.x = x;
    ball.y = window.PITCH_CONST.BALL_R;
    ball.z = z;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.spinX = 0; ball.spinY = 0; ball.spinZ = 0;
    ball.owner = null;
    ball.lastKicker = null;
    ball.kickIgnoreTimer = 0;
    ball.inGoalNet = false;
  }
};
// =========================================================
// engine/physics3d.js  [Part 2/3]
// メイン物理ステップ（マグヌス効果・空気抵抗・バウンド・ポスト反射）
// ※Part 1/3 の一番下にそのまま貼り付けてOK
// =========================================================

window.PhysicsEngine.stepBall = function (ball, dt, callbacks = {}) {
  const P = window.PITCH_CONST;
  const C = window.PHYSICS_CONST;

  if (ball.kickIgnoreTimer > 0) {
    ball.kickIgnoreTimer = Math.max(0, ball.kickIgnoreTimer - dt);
  }

  // 誰かがドリブル保持中なら物理移動をスキップ（足元追従はrenderer/match側）
  if (ball.owner) return;

  // ゴールネットに入った後の減速処理
  if (ball.inGoalNet) {
    ball.vx *= Math.pow(0.08, dt);
    ball.vz *= Math.pow(0.08, dt);
    ball.vy -= C.GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y = Math.max(P.BALL_R, ball.y + ball.vy * dt);
    ball.z += ball.vz * dt;
    return;
  }

  // 1. 空気抵抗（速度の2乗に比例するリアルな減速）
  const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
  if (speed > 0.01) {
    const drag = C.AIR_DRAG * speed * dt;
    const factor = Math.max(0, 1 - drag);
    ball.vx *= factor;
    ball.vy *= factor;
    ball.vz *= factor;
  }

  // 2. マグヌス効果（スピンによるカーブ・ドライブ変化）
  const inAir = ball.y > P.BALL_R + 0.03;
  if (inAir && speed > 1.0) {
    // spinY(横回転): 進行方向に対して横へ曲げる（コントロールカーブ）
    const magnusX = (-ball.vz * ball.spinY) * C.MAGNUS_COEFF * dt;
    const magnusZ = (ball.vx * ball.spinY) * C.MAGNUS_COEFF * dt;
    ball.vx += magnusX;
    ball.vz += magnusZ;

    // spinX(縦回転): プラスでドライブ(急降下)、マイナスでバックスピン(浮き上がる)
    const horizSpeed = Math.hypot(ball.vx, ball.vz);
    ball.vy -= ball.spinX * horizSpeed * (C.MAGNUS_COEFF * 0.45) * dt;
  }

  // 3. 重力
  ball.vy -= C.GRAVITY * dt;

  // 4. 座標更新（サブステップ前の移動）
  const prevX = ball.x;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // 5. 芝生接地・バウンド・転がり摩擦
  if (ball.y <= P.BALL_R) {
    ball.y = P.BALL_R;
    if (ball.vy < -1.1) {
      // バウンド
      ball.vy = -ball.vy * C.GRASS_BOUNCE;
      ball.vx *= C.GRASS_FRICTION;
      ball.vz *= C.GRASS_FRICTION;
      if (callbacks.onBounce) callbacks.onBounce(Math.abs(ball.vy));
    } else {
      // 芝生の上を転がる摩擦
      ball.vy = 0;
      const rollFactor = Math.max(0, 1 - C.ROLL_DRAG * dt);
      ball.vx *= rollFactor;
      ball.vz *= rollFactor;
    }
    const spinDecay = Math.pow(1 / (1 + C.SPIN_DECAY_GRASS), dt);
    ball.spinX *= spinDecay;
    ball.spinY *= spinDecay;
    ball.spinZ *= spinDecay;
  } else {
    const airSpinDecay = Math.pow(1 / (1 + C.SPIN_DECAY_AIR), dt);
    ball.spinX *= airSpinDecay;
    ball.spinY *= airSpinDecay;
    ball.spinZ *= airSpinDecay;
  }

  // 6. ゴールポスト・クロスバー反射判定＆ゴール判定
  const halfGW = P.GOAL_W / 2;
  const postR = 0.14;
  const checkGoalSide = (goalX, teamScored) => {
    const crossedLine = (goalX > 0 && prevX <= goalX && ball.x > goalX) ||
                        (goalX < 0 && prevX >= goalX && ball.x < goalX);
    if (!crossedLine) return false;

    const absZ = Math.abs(ball.z);

    // 左・右ゴールポスト直撃
    if (Math.abs(absZ - halfGW) < postR + P.BALL_R && ball.y < P.GOAL_H + postR) {
      ball.x = goalX - Math.sign(goalX) * (P.BALL_R + 0.05);
      ball.vx = -ball.vx * C.POST_BOUNCE;
      ball.vz += (Math.random() - 0.5) * 4;
      if (callbacks.onPostHit) callbacks.onPostHit();
      return false;
    }

    // クロスバー直撃
    if (absZ <= halfGW && Math.abs(ball.y - P.GOAL_H) < postR + P.BALL_R) {
      ball.x = goalX - Math.sign(goalX) * (P.BALL_R + 0.05);
      ball.vx = -ball.vx * C.POST_BOUNCE;
      ball.vy = Math.abs(ball.vy) * 0.65 + 2.0;
      if (callbacks.onPostHit) callbacks.onPostHit();
      return false;
    }

    // ゴールイン！
    if (absZ < halfGW - P.BALL_R * 0.3 && ball.y < P.GOAL_H - P.BALL_R * 0.2) {
      ball.inGoalNet = true;
      if (callbacks.onGoal) callbacks.onGoal(teamScored);
      return true;
    }
    return false;
  };

  if (checkGoalSide(P.HALF_W, 'home')) return;
  if (checkGoalSide(-P.HALF_W, 'away')) return;

  // 7. タッチライン・ゴールライン外の簡易バウンド処理（テンポ重視）
  if (Math.abs(ball.x) > P.HALF_W + 0.5) {
    ball.x = Math.sign(ball.x) * (P.HALF_W + 0.4);
    ball.vx = -ball.vx * 0.38;
  }
  if (Math.abs(ball.z) > P.HALF_H + 0.5) {
    ball.z = Math.sign(ball.z) * (P.HALF_H + 0.4);
    ball.vz = -ball.vz * 0.38;
  }
};
// =========================================================
// engine/physics3d.js  [Part 3/3]
// キック軌道計算（スピン付き）＆ 選手同士のフィジカル衝突判定
// ※Part 2/3 の一番下にそのまま貼り付けて保存すれば完成！
// =========================================================

// 目標座標に向けてスピン（カーブ/ドライブ）付きのキックを放つ
window.PhysicsEngine.kickBall = function (ball, kicker, targetX, targetZ, options = {}) {
  const {
    speed = 28,
    loftY = 0,
    curve = 0,       // 正で左カーブ、負で右カーブ
    topSpin = 0      // 正でドライブ(急降下)、負でバックスピン
  } = options;

  const dx = targetX - ball.x;
  const dz = targetZ - ball.z;
  const dist = Math.max(0.1, Math.hypot(dx, dz));

  ball.owner = null;
  ball.inGoalNet = false;
  ball.lastKicker = kicker;
  ball.kickIgnoreTimer = 0.24;

  ball.vx = (dx / dist) * speed;
  ball.vz = (dz / dist) * speed;
  ball.vy = loftY;

  // 選手のカーブ能力をマグヌス効果の回転量へ反映
  const curlMult = (kicker && kicker.phys) ? kicker.phys.curlPower : 1.0;
  ball.spinY = curve * curlMult * 2.2;
  ball.spinX = topSpin * 2.0;
  ball.spinZ = 0;
};

// 全選手同士の円柱カプセル衝突＆フィジカル押し合い解決
window.PhysicsEngine.resolvePlayerCollisions = function (players) {
  const minDist = 0.92; // 選手の肩幅・接触距離(m)
  const n = players.length;

  for (let i = 0; i < n; i++) {
    const a = players[i];
    for (let j = i + 1; j < n; j++) {
      const b = players[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.001 && dist < minDist) {
        const overlap = minDist - dist;
        const nx = dx / dist;
        const nz = dz / dist;

        // フィジカル値（体重×フィジカル）で押し負け割合を計算
        const strA = a.phys ? a.phys.bodyStrength : 1.0;
        const strB = b.phys ? b.phys.bodyStrength : 1.0;
        const total = strA + strB;
        const pushA = strB / total;
        const pushB = strA / total;

        a.x -= nx * overlap * pushA;
        a.z -= nz * overlap * pushA;
        b.x += nx * overlap * pushB;
        b.z += nz * overlap * pushB;

        // ピッチ外へのはみ出し防止
        const P = window.PITCH_CONST;
        a.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, a.x));
        a.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, a.z));
        b.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, b.x));
        b.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, b.z));
      }
    }
  }
};
