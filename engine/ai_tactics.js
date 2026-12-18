// =========================================================
// engine/ai_tactics.js（大型アプデv8完全版：両GK強さ統一[至近距離弱・遠距離強]・SB/中盤オーバーラップ・CPU強化）
// =========================================================

window.AITactics = {
  getClosestPlayer(players, x, z) {
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  },

  // ★自分・相手の両GKで共通のポジショニング＆反応計算（至近距離シュートに弱く、遠距離シュートに強い）
  updateGoalkeeper(p, ball, isHome, dt) {
    const P = window.PITCH_CONST;
    const goalX = isHome ? -P.HALF_W : P.HALF_W;
    const lineX = isHome ? (-P.HALF_W + 2.2) : (P.HALF_W - 2.2);
    const maxSpd = p.phys ? p.phys.maxSpeed : 7.6;

    // ゴールからボールまでの距離
    const distToBall = Math.hypot(goalX - ball.x, ball.z);

    // 遠距離（18m以上）ならコースを読んで先回りして強く守る
    // 至近距離（14m以下）なら反応が遅く、横移動が間に合わない（＝フリーなら決めやすい）
    const isLongRange = distToBall > 18;
    const isCloseRange = distToBall < 14;

    // シュートが飛んできているかどうか（ゴールへ向かう速いボール）
    const ballSpd = Math.hypot(ball.vx, ball.vz);
    const movingToGoal = isHome ? (ball.vx < -14) : (ball.vx > 14);
    const isShotIncoming = !ball.owner && ballSpd > 16 && movingToGoal;

    let targetZ = ball.z * 0.45;
    if (isShotIncoming) {
      // ゴールライン到達時のZ座標を予測
      const tToGoal = Math.abs((lineX - ball.x) / (ball.vx || (isHome ? -1 : 1)));
      const predZ = ball.z + ball.vz * Math.min(1.5, Math.max(0, tToGoal));
      if (isLongRange) {
        // 遠距離シュート：予測コースへしっかり寄せてセーブ！
        targetZ = predZ * 0.96;
      } else if (isCloseRange) {
        // 至近距離シュート：予測が甘く反応が遅れる
        targetZ = ball.z * 0.38;
      } else {
        targetZ = predZ * 0.72;
      }
    }

    targetZ = Math.max(-P.GOAL_W * 0.44, Math.min(P.GOAL_W * 0.44, targetZ));

    const dx = lineX - p.x;
    const dz = targetZ - p.z;

    // 距離に応じた反応倍率（両GKまったく同じ数値）
    const zReact = isLongRange ? 4.8 : (isCloseRange ? 2.1 : 3.4);
    const spdMult = isLongRange ? 1.12 : (isCloseRange ? 0.78 : 0.96);

    const vx = Math.max(-maxSpd, Math.min(maxSpd, dx * 3.2));
    const vz = Math.max(-maxSpd * spdMult, Math.min(maxSpd * spdMult, dz * zReact));
    this.steerPlayer(p, vx, vz, dt, ball);
  },

  steerPlayer(p, targetVx, targetVz, dt, ball = null) {
    const P = window.PITCH_CONST;
    if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    if (p.stealCooldown > 0) p.stealCooldown = Math.max(0, p.stealCooldown - dt);
    if (p.headerTimer > 0) p.headerTimer = Math.max(0, p.headerTimer - dt);

    // スライディングを外したときだけの硬直（あと隙）
    if (p.slideRecoveryTimer > 0) {
      p.slideRecoveryTimer = Math.max(0, p.slideRecoveryTimer - dt);
      p.vx *= Math.pow(0.05, dt);
      p.vz *= Math.pow(0.05, dt);
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, p.x));
      p.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, p.z));
      return;
    }

    if (p.slideTimer > 0) {
      p.slideTimer -= dt;
      p.x += p.slideVx * dt;
      p.z += p.slideVz * dt;
      p.vx = p.slideVx;
      p.vz = p.slideVz;
      p.slideVx *= Math.pow(0.28, dt);
      p.slideVz *= Math.pow(0.28, dt);

      if (ball && ball.owner && ball.owner.team !== p.team) {
        const d = Math.hypot(ball.x - p.x, ball.z - p.z);
        if (d < 2.2) {
          const prevOwner = ball.owner;
          prevOwner.stealCooldown = 1.1;
          ball.owner = p;
          ball.vx = 0; ball.vy = 0; ball.vz = 0;
          p.slideWonBall = true;
        }
      }

      if (p.slideTimer <= 0) {
        if (p.slideWonBall) {
          p.slideRecoveryTimer = 0;
          p.slideCooldown = 0.25;
          p.slideWonBall = false;
        } else {
          p.slideRecoveryTimer = 0.95;
        }
      }
    } else {
      const accel = p.phys ? p.phys.accelRate : 13.5;
      const lerp = Math.min(1, accel * dt);
      p.vx += (targetVx - p.vx) * lerp;
      p.vz += (targetVz - p.vz) * lerp;
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      const spd = Math.hypot(p.vx, p.vz);
      if (spd > 0.35 && !p.isMatchUp) {
        p.facingX = p.vx / spd;
        p.facingZ = p.vz / spd;
        p.runCycle = (p.runCycle || 0) + spd * dt * 1.4;
      } else if (spd > 0.35) {
        p.runCycle = (p.runCycle || 0) + spd * dt * 1.4;
      }
    }

    p.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, p.x));
    p.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, p.z));
  },

  updateHomeAI(homePlayers, awayPlayers, activePlayer, ball, dt) {
    const P = window.PITCH_CONST;
    const hasBallTeam = ball.owner && ball.owner.team === 'home';

    for (let i = 0; i < homePlayers.length; i++) {
      const p = homePlayers[i];
      if (p === activePlayer) continue;
      p.isMatchUp = false;

      if (p.role === 'gk') {
        if (ball.owner === p) {
          this.steerPlayer(p, 0, 0, dt, ball);
          continue;
        }
        this.updateGoalkeeper(p, ball, true, dt);
        continue;
      }

      const maxSpd = p.phys ? p.phys.maxSpeed : 7.6;
      if (p.receiveTimer > 0) {
        p.receiveTimer -= dt;
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / dist) * maxSpd * 1.12, (dz / dist) * maxSpd * 1.12, dt, ball);
        continue;
      }

      // ★味方がボールを持ったときの攻撃参加（SBのオーバーラップ＆中盤の押し上げ）
      let pushX = hasBallTeam ? 12 : -10;
      let shiftZ = ball.z * 0.22;

      if (hasBallTeam) {
        if (p.role === 'lb' || p.role === 'rb') {
          pushX = 28;
          shiftZ = p.role === 'lb' ? -6 : 6;
        } else if (p.role === 'cm') {
          pushX = 22;
        } else if (p.role === 'dmf') {
          pushX = 16;
        } else if (p.role === 'lw' || p.role === 'rw' || p.role === 'cf') {
          pushX = 18;
        }
      }

      let tx = p.baseX + pushX + ball.x * 0.32;
      let tz = p.baseZ + shiftZ;
      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const runMult = hasBallTeam ? 1.05 : 0.90;
      const moveSpd = d > 1.2 ? Math.min(maxSpd * runMult, d * 2.5) : 0;
      const vx = d > 0.2 ? (dx / d) * moveSpd : 0;
      const vz = d > 0.2 ? (dz / d) * moveSpd : 0;
      this.steerPlayer(p, vx, vz, dt, ball);
    }
  },

  updateAwayCPU(awayPlayers, homePlayers, ball, dt) {
    const P = window.PITCH_CONST;
    const cpuHasBall = ball.owner && ball.owner.team === 'away';
    const chaser = !cpuHasBall ? this.getClosestPlayer(awayPlayers.filter(p => p.role !== 'gk'), ball.x, ball.z) : null;

    for (let i = 0; i < awayPlayers.length; i++) {
      const p = awayPlayers[i];
      const maxSpd = p.phys ? p.phys.maxSpeed : 7.8;
      p.isMatchUp = false;

      if (p.role === 'gk') {
        if (ball.owner === p) {
          p.aiThinkTimer -= dt;
          if (p.aiThinkTimer <= 0) {
            p.aiThinkTimer = 0.65;
            const mate = awayPlayers.find(m => m.role !== 'gk');
            if (mate) {
              ball.lastKicker = p;
              window.PhysicsEngine.kickBall(ball, p, mate.x, mate.z, { speed: 28, loftY: 2.2 });
            }
          }
          continue;
        }
        this.updateGoalkeeper(p, ball, false, dt);
        continue;
      }

      // ★CPU攻撃AI強化（ドリブルダッシュ・フライパス/クロス・シュート）
      if (ball.owner === p) {
        const goalDist = Math.hypot(-P.HALF_W - p.x, -p.z);
        if (goalDist < 26) {
          ball.lastKicker = p;
          const targetZ = (Math.random() - 0.5) * P.GOAL_W * 0.62;
          window.PhysicsEngine.kickBall(ball, p, -P.HALF_W, targetZ, {
            speed: goalDist < 15 ? 42 : 40,
            loftY: goalDist < 15 ? (1.2 + Math.random() * 0.9) : (1.8 + Math.random() * 1.2),
            curve: p.z > 0 ? 0.30 : -0.30
          });
          if (window.SoundFX) window.SoundFX.playKick(0.95);
          continue;
        }

        p.aiThinkTimer -= dt;
        if (p.aiThinkTimer <= 0) {
          p.aiThinkTimer = 0.75;
          const forwardMates = awayPlayers.filter(m => m !== p && m.role !== 'gk' && m.x < p.x - 5);
          if (forwardMates.length > 0 && Math.random() < 0.55) {
            const mate = forwardMates[Math.floor(Math.random() * forwardMates.length)];
            const dist = Math.hypot(mate.x - p.x, mate.z - p.z);
            ball.lastKicker = p;

            if (dist > 18 || Math.abs(p.z) > 16) {
              const g = (window.PHYSICS_CONST && window.PHYSICS_CONST.GRAVITY) ? window.PHYSICS_CONST.GRAVITY : 13.2;
              const loftY = 4.2 + Math.random() * 2.8;
              const flightTime = Math.max(0.55, (2 * loftY) / g);
              const tx = mate.x + mate.vx * Math.min(0.45, flightTime * 0.4);
              const tz = mate.z + mate.vz * Math.min(0.45, flightTime * 0.4);
              const spd = Math.max(15, Math.min(34, (Math.hypot(tx - p.x, tz - p.z) / flightTime) * 0.9));
              window.PhysicsEngine.kickBall(ball, p, tx, tz, { speed: spd, loftY });
              if (window.SoundFX) window.SoundFX.playKick(0.85);
            } else {
              window.PhysicsEngine.kickBall(ball, p, mate.x + mate.vx * 0.3, mate.z + mate.vz * 0.3, { speed: 32, loftY: 0.35 });
              if (window.SoundFX) window.SoundFX.playKick(0.7);
            }
            continue;
          }
        }

        const dx = -P.HALF_W - p.x;
        const dz = (0 - p.z) * 0.35;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        const useDash = d > 18;
        this.steerPlayer(p, (dx / d) * maxSpd * (useDash ? 1.15 : 0.96), (dz / d) * maxSpd * (useDash ? 1.15 : 0.96), dt, ball);
        continue;
      }

      // ★CPU守備AI強化（遠いときはダッシュ、近いときはマッチアップ！）
      if (p === chaser) {
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const d = Math.max(0.1, Math.hypot(dx, dz));

        if (d < 8.0 && ball.owner && ball.owner.team === 'home') {
          p.isMatchUp = true;
          p.facingX = dx / d;
          p.facingZ = dz / d;
          const coverX = ball.x + 1.4 - p.x;
          const coverZ = ball.z - p.z;
          const cd = Math.max(0.1, Math.hypot(coverX, coverZ));
          this.steerPlayer(p, (coverX / cd) * maxSpd * 0.85, (coverZ / cd) * maxSpd * 0.85, dt, ball);
        } else {
          this.steerPlayer(p, (dx / d) * maxSpd * 1.18, (dz / d) * maxSpd * 1.18, dt, ball);
        }

        const canSteal = !(p.stealCooldown > 0) && ball.owner && ball.owner.team === 'home' && !(ball.owner.slideTimer > 0);
        const stealRange = p.isMatchUp ? 1.75 : 1.35;
        if (canSteal && d < stealRange) {
          ball.owner.stealCooldown = 1.0;
          ball.owner = p;
          ball.vx = 0; ball.vy = 0; ball.vz = 0;
        }
        continue;
      }

      let pushX = cpuHasBall ? -14 : 10;
      if (cpuHasBall) {
        if (p.role === 'lb' || p.role === 'rb') pushX = -26;
        else if (p.role === 'cm') pushX = -22;
      }
      let tx = p.baseX + pushX + ball.x * 0.28;
      let tz = p.baseZ + ball.z * 0.22;
      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.4 ? Math.min(maxSpd * (cpuHasBall ? 1.02 : 0.92), d * 2.4) : 0;
      this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball);
    }
  }
};
