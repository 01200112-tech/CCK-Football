// =========================================================
// engine/physics3d.js（ブリッツカーブ縦落ち＆横カーブ物理修正・完全版）
// ・トップスピンの叩きつけすぎを修正し、理想の放物線→急落下を実現
// ・エフェクトなし・物理軌道と威力で特殊スキルを体感
// ・ロースクリーマー（地を這う超高速＆低摩擦グラウンダー対応）
// ・パワータックル吹っ飛び時の衝突引っかかり軽減
// =========================================================

window.PITCH_CONST = {
  W: 126.0,          // 105.0 × 1.2 = 126.0
  H: 81.6,           // 68.0 × 1.2 = 81.6
  HALF_W: 63.0,      // 126.0 / 2
  HALF_H: 40.8,      // 81.6 / 2
  GOAL_W: 10.5,      // 拡大ゴール幅
  GOAL_H: 3.2,       // 拡大ゴール高さ
  GOAL_DEPTH: 2.2,
  BALL_R: 0.22
};

window.PHYSICS_CONST = {
  GRAVITY: 9.81 * 1.35,
  AIR_DRAG: 0.011,
  MAGNUS_COEFF: 0.34, // カーブのキレ
  TOPSPIN_COEFF: 0.085, // ★縦落ち専用係数（叩きつけすぎ防止）
  GRASS_BOUNCE: 0.58,
  GRASS_FRICTION: 0.84,
  ROLL_DRAG: 0.66,
  SPIN_DECAY_AIR: 0.42,
  SPIN_DECAY_GRASS: 2.0,
  POST_BOUNCE: 0.78
};

window.PhysicsEngine = {
  createBallState() {
    return {
      x: 0, y: window.PITCH_CONST.BALL_R, z: 0,
      vx: 0, vy: 0, vz: 0,
      spinX: 0, spinY: 0, spinZ: 0,
      owner: null,
      lastKicker: null,
      kickIgnoreTimer: 0,
      inGoalNet: false,
      lowScreamer: false
    };
  },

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
    ball.lowScreamer = false;
  },

  stepBall(ball, dt, callbacks = {}) {
    const P = window.PITCH_CONST;
    const C = window.PHYSICS_CONST;

    if (ball.kickIgnoreTimer > 0) {
      ball.kickIgnoreTimer = Math.max(0, ball.kickIgnoreTimer - dt);
    }

    if (ball.owner) return;

    if (ball.inGoalNet) {
      ball.vx *= Math.pow(0.08, dt);
      ball.vz *= Math.pow(0.08, dt);
      ball.vy -= C.GRAVITY * dt;
      ball.x += ball.vx * dt;
      ball.y = Math.max(P.BALL_R, ball.y + ball.vy * dt);
      ball.z += ball.vz * dt;
      ball.lowScreamer = false;
      return;
    }

    // 1. 空気抵抗（ロースクリーマー中は空気抵抗を軽減して伸びる）
    const speed = Math.hypot(ball.vx, ball.vy, ball.vz);
    if (speed > 0.01) {
      const dragCoeff = ball.lowScreamer ? C.AIR_DRAG * 0.45 : C.AIR_DRAG;
      const drag = dragCoeff * speed * dt;
      const factor = Math.max(0.2, 1 - Math.min(0.35, drag));
      ball.vx *= factor;
      ball.vy *= factor;
      ball.vz *= factor;
    }

    // 2. マグヌス効果（横カーブ＋綺麗な放物線からの急落下）
    const inAir = ball.y > P.BALL_R + 0.02;
    if (inAir && speed > 1.0) {
      const effSpeed = Math.min(46, speed);
      const nx = ball.vx / speed;
      const nz = ball.vz / speed;
      const magnusForce = ball.spinY * effSpeed * C.MAGNUS_COEFF * dt;
      ball.vx += -nz * magnusForce;
      ball.vz += nx * magnusForce;

      // ★縦落ち（トップスピン）は専用係数で調整し、打ち上げ直後の叩きつけを防止
      // 最高点付近〜下降中（vyが小さい時）に強く落ちることで本物のブリッツカーブ軌道になる
      const dropPhase = ball.vy < 2.2 ? 1.45 : 0.45;
      const horizSpeed = Math.min(46, Math.hypot(ball.vx, ball.vz));
      ball.vy -= ball.spinX * horizSpeed * C.TOPSPIN_COEFF * dropPhase * dt;
    }

    // 3. 重力
    ball.vy -= C.GRAVITY * dt;

    // 4. 座標更新
    const prevX = ball.x;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;

    // 5. 芝生接地・バウンド・転がり摩擦
    if (ball.y <= P.BALL_R) {
      ball.y = P.BALL_R;
      if (ball.vy < -1.1) {
        ball.vy = -ball.vy * (ball.lowScreamer ? 0.35 : C.GRASS_BOUNCE);
        const fric = ball.lowScreamer ? 0.96 : C.GRASS_FRICTION;
        ball.vx *= fric;
        ball.vz *= fric;
        if (callbacks.onBounce) callbacks.onBounce(Math.abs(ball.vy));
      } else {
        ball.vy = 0;
        const rollDrag = ball.lowScreamer ? C.ROLL_DRAG * 0.25 : C.ROLL_DRAG;
        const rollFactor = Math.max(0, 1 - rollDrag * dt);
        ball.vx *= rollFactor;
        ball.vz *= rollFactor;
      }
      const spinDecay = Math.pow(1 / (1 + C.SPIN_DECAY_GRASS), dt);
      ball.spinX *= spinDecay;
      ball.spinY *= spinDecay;
      ball.spinZ *= spinDecay;
      if (speed < 14) ball.lowScreamer = false;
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

      if (Math.abs(absZ - halfGW) < postR + P.BALL_R && ball.y < P.GOAL_H + postR) {
        ball.x = goalX - Math.sign(goalX) * (P.BALL_R + 0.05);
        ball.vx = -ball.vx * C.POST_BOUNCE;
        ball.vz += (Math.random() - 0.5) * 4;
        ball.lowScreamer = false;
        if (callbacks.onPostHit) callbacks.onPostHit();
        return false;
      }

      if (absZ <= halfGW && Math.abs(ball.y - P.GOAL_H) < postR + P.BALL_R) {
        ball.x = goalX - Math.sign(goalX) * (P.BALL_R + 0.05);
        ball.vx = -ball.vx * C.POST_BOUNCE;
        ball.vy = Math.abs(ball.vy) * 0.65 + 2.0;
        ball.lowScreamer = false;
        if (callbacks.onPostHit) callbacks.onPostHit();
        return false;
      }

      if (absZ < halfGW - P.BALL_R * 0.3 && ball.y < P.GOAL_H - P.BALL_R * 0.2) {
        ball.inGoalNet = true;
        ball.lowScreamer = false;
        if (callbacks.onGoal) callbacks.onGoal(teamScored);
        return true;
      }
      return false;
    };

    if (checkGoalSide(P.HALF_W, 'home')) return;
    if (checkGoalSide(-P.HALF_W, 'away')) return;

    // 7. ピッチ外反射
    if (Math.abs(ball.x) > P.HALF_W + 0.5) {
      ball.x = Math.sign(ball.x) * (P.HALF_W + 0.4);
      ball.vx = -ball.vx * 0.38;
      ball.lowScreamer = false;
    }
    if (Math.abs(ball.z) > P.HALF_H + 0.5) {
      ball.z = Math.sign(ball.z) * (P.HALF_H + 0.4);
      ball.vz = -ball.vz * 0.38;
      ball.lowScreamer = false;
    }
  },

  kickBall(ball, kicker, targetX, targetZ, options = {}) {
    const {
      speed = 32,
      loftY = 0,
      curve = 0,
      topSpin = 0,
      lowScreamer = false
    } = options;

    const dx = targetX - ball.x;
    const dz = targetZ - ball.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));

    ball.owner = null;
    ball.inGoalNet = false;
    ball.lastKicker = kicker;
    ball.kickIgnoreTimer = 0.22;
    ball.lowScreamer = !!lowScreamer;

    ball.vx = (dx / dist) * speed;
    ball.vz = (dz / dist) * speed;
    ball.vy = loftY;

    const curlMult = (kicker && kicker.phys) ? kicker.phys.curlPower : 1.0;
    ball.spinY = curve * curlMult * 1.65;
    ball.spinX = topSpin * 1.35;
    ball.spinZ = 0;
  },

  resolvePlayerCollisions(players) {
    const minDist = 0.78;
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

          const strA = a.phys ? a.phys.bodyStrength : 1.0;
          const strB = b.phys ? b.phys.bodyStrength : 1.0;
          const total = strA + strB;
          let pushA = strB / total;
          let pushB = strA / total;

          if (a.fallTimer > 0 && !(b.fallTimer > 0)) { pushA = 0.85; pushB = 0.15; }
          else if (b.fallTimer > 0 && !(a.fallTimer > 0)) { pushA = 0.15; pushB = 0.85; }

          a.x -= nx * overlap * pushA;
          a.z -= nz * overlap * pushA;
          b.x += nx * overlap * pushB;
          b.z += nz * overlap * pushB;

          const P = window.PITCH_CONST;
          a.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, a.x));
          a.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, a.z));
          b.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, b.x));
          b.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, b.z));
        }
      }
    }
  }
};
