// =========================================================
// engine/ai_tactics.js（修正版v11：団子解消・レーン分離・CB対人マーク・攻守切り替え改善・defenseScale連動）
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

  // 味方同士が団子にならないための反発ベクトル（セパレーション）
  getSeparation(p, teammates, minDist = 6.5) {
    let rx = 0, rz = 0;
    for (let i = 0; i < teammates.length; i++) {
      const m = teammates[i];
      if (m === p || m.role === 'gk') continue;
      const dx = p.x - m.x;
      const dz = p.z - m.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.01 && d < minDist) {
        const push = (minDist - d) / minDist;
        rx += (dx / d) * push * 5.0;
        rz += (dz / d) * push * 5.0;
      }
    }
    return { x: rx, z: rz };
  },

  // 両GK共通のポジショニング＆反応計算
  updateGoalkeeper(p, ball, isHome, dt) {
    const P = window.PITCH_CONST;
    const goalX = isHome ? -P.HALF_W : P.HALF_W;
    const lineX = isHome ? (-P.HALF_W + 2.2) : (P.HALF_W - 2.2);
    const maxSpd = p.phys ? p.phys.maxSpeed : 7.6;

    const distToBall = Math.hypot(goalX - ball.x, ball.z);
    const isLongRange = distToBall > 18;
    const isCloseRange = distToBall < 14;

    const ballSpd = Math.hypot(ball.vx, ball.vz);
    const movingToGoal = isHome ? (ball.vx < -14) : (ball.vx > 14);
    const isShotIncoming = !ball.owner && ballSpd > 16 && movingToGoal;

    let targetZ = ball.z * 0.45;
    if (isShotIncoming) {
      const tToGoal = Math.abs((lineX - ball.x) / (ball.vx || (isHome ? -1 : 1)));
      const predZ = ball.z + ball.vz * Math.min(1.5, Math.max(0, tToGoal));
      if (isLongRange) targetZ = predZ * 0.90;
      else if (isCloseRange) targetZ = ball.z * 0.35;
      else targetZ = predZ * 0.65;
    }

    targetZ = Math.max(-P.GOAL_W * 0.44, Math.min(P.GOAL_W * 0.44, targetZ));

    const dx = lineX - p.x;
    const dz = targetZ - p.z;

    const zReact = isLongRange ? 3.2 : (isCloseRange ? 1.3 : 2.2);
    const spdMult = isLongRange ? 0.88 : (isCloseRange ? 0.55 : 0.72);

    const vx = Math.max(-maxSpd, Math.min(maxSpd, dx * 3.0));
    const vz = Math.max(-maxSpd * spdMult, Math.min(maxSpd * spdMult, dz * zReact));
    this.steerPlayer(p, vx, vz, dt, ball);
  },

  steerPlayer(p, targetVx, targetVz, dt, ball = null) {
    const P = window.PITCH_CONST;
    if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    if (p.stealCooldown > 0) p.stealCooldown = Math.max(0, p.stealCooldown - dt);
    if (p.headerTimer > 0) p.headerTimer = Math.max(0, p.headerTimer - dt);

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

      // スライディングのボール奪取範囲：基本選手は狭く、ロドリなどdefenseScaleが高い当たり選手は広い
      const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
      const defBonus = Math.max(0, defScale - 1.0);
      const slideStealRange = 1.45 + defBonus * 1.9;

      if (ball && ball.owner && ball.owner.team !== p.team) {
        const d = Math.hypot(ball.x - p.x, ball.z - p.z);
        if (d < slideStealRange) {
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
          p.slideCooldown = Math.max(0.6, 1.4 - defBonus * 0.8);
          p.slideWonBall = false;
        } else {
          p.slideRecoveryTimer = Math.max(0.7, 1.2 - defBonus * 0.45);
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

  // ホームチーム（操作していない味方）のオフ・ザ・ボール AI
  updateHomeAI(homePlayers, awayPlayers, activePlayer, ball, dt) {
    const P = window.PITCH_CONST;
    const owner = ball.owner;
    const hasBallTeam = (owner && owner.team === 'home') || (!owner && ball.lastKicker && ball.lastKicker.team === 'home');

    // 守備時に一番ボールに近い非操作味方1人だけプレス役に
    const nonGkHome = homePlayers.filter(p => p.role !== 'gk' && p !== activePlayer);
    const supporter = !hasBallTeam ? this.getClosestPlayer(nonGkHome, ball.x, ball.z) : null;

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
        this.steerPlayer(p, (dx / dist) * maxSpd * 1.15, (dz / dist) * maxSpd * 1.15, dt, ball);
        continue;
      }

      // 自分のベースのレーン（左・中・右）をしっかり維持
      let tx = p.baseX;
      let tz = p.baseZ;
      let runMult = hasBallTeam ? 1.06 : 0.96;

      if (hasBallTeam) {
        // ===== 攻撃時：全員「前へ」＋「自分のレーンを保つ」 =====
        if (p.role === 'cf') {
          tx = Math.max(p.baseX + 14, Math.min(P.HALF_W - 8, ball.x + 18));
          tz = p.baseZ + ball.z * 0.12;
          runMult = 1.12;
        } else if (p.role === 'lw') {
          tx = Math.max(p.baseX + 12, Math.min(P.HALF_W - 10, ball.x + 14));
          tz = Math.min(-14, p.baseZ); // 左サイドレーンを死守してCFと重ならない
          runMult = 1.12;
        } else if (p.role === 'rw') {
          tx = Math.max(p.baseX + 12, Math.min(P.HALF_W - 10, ball.x + 14));
          tz = Math.max(14, p.baseZ);  // 右サイドレーンを死守してCFと重ならない
          runMult = 1.12;
        } else if (p.role === 'cm') {
          tx = Math.max(p.baseX + 10, Math.min(P.HALF_W - 16, ball.x + 10));
          tz = p.baseZ + ball.z * 0.15;
          runMult = 1.08;
        } else if (p.role === 'dmf') {
          tx = Math.max(p.baseX + 6, Math.min(P.HALF_W - 22, ball.x + 4));
          tz = p.baseZ + ball.z * 0.2;
        } else if (p.role === 'lb' || p.role === 'rb') {
          tx = Math.max(p.baseX + 12, Math.min(P.HALF_W - 18, ball.x + 4));
          tz = p.baseZ;
          runMult = 1.06;
        } else {
          // CBは自陣〜ハーフウェイ付近でバランス維持
          tx = Math.max(p.baseX, Math.min(0, ball.x - 16));
          tz = p.baseZ;
        }
      } else {
        // ===== 守備時：自分の陣形（baseX, baseZ）を保ちつつボール側へスライド（団子にしない） =====
        if (p === supporter && Math.hypot(ball.x - p.x, ball.z - p.z) < 15) {
          tx = ball.x - 1.8;
          tz = ball.z;
          runMult = 1.05;
        } else if (p.role === 'cb') {
          tx = Math.max(-P.HALF_W + 9, Math.min(-10, ball.x - 14));
          tz = p.baseZ + ball.z * 0.22; // 自分の左右の位置関係を維持
        } else if (p.role === 'lb' || p.role === 'rb') {
          tx = Math.max(-P.HALF_W + 9, Math.min(-8, ball.x - 11));
          tz = p.baseZ + ball.z * 0.22;
        } else if (p.role === 'dmf') {
          tx = Math.max(-P.HALF_W + 15, Math.min(0, ball.x - 7));
          tz = p.baseZ + ball.z * 0.30;
        } else {
          tx = Math.max(-P.HALF_W + 18, p.baseX + (ball.x - p.baseX) * 0.28);
          tz = p.baseZ + ball.z * 0.20;
        }
      }

      // 味方同士の反発（団子防止）を加算
      const sep = this.getSeparation(p, homePlayers, 7.0);
      tx += sep.x;
      tz += sep.z;

      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.2 ? Math.min(maxSpd * runMult, d * 2.6) : 0;
      const vx = d > 0.2 ? (dx / d) * moveSpd : 0;
      const vz = d > 0.2 ? (dz / d) * moveSpd : 0;
      this.steerPlayer(p, vx, vz, dt, ball);
    }
  },

  // アウェイCPU（CB対人マーク強化・団子解消）
  updateAwayCPU(awayPlayers, homePlayers, ball, dt) {
    const P = window.PITCH_CONST;
    const cpuHasBall = ball.owner && ball.owner.team === 'away';
    const chaser = !cpuHasBall ? this.getClosestPlayer(awayPlayers.filter(p => p.role !== 'gk'), ball.x, ball.z) : null;

    // CPUのCBがマークすべきホームの前線（CF/LW/RW）を取得
    const homeAttackers = homePlayers.filter(h => ['cf', 'lw', 'rw'].includes(h.role)).sort((a, b) => a.z - b.z);
    const awayCBs = awayPlayers.filter(a => a.role === 'cb').sort((a, b) => a.z - b.z);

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

      if (ball.owner === p) {
        const goalDist = Math.hypot(-P.HALF_W - p.x, -p.z);
        if (goalDist < 26) {
          ball.lastKicker = p;
          const cornerSign = (p.z > 2) ? -1 : (p.z < -2 ? 1 : (Math.random() < 0.5 ? -1 : 1));
          const targetZ = cornerSign * P.GOAL_W * (0.36 + Math.random() * 0.11);
          window.PhysicsEngine.kickBall(ball, p, -P.HALF_W, targetZ, {
            speed: goalDist < 15 ? 43 : 41,
            loftY: goalDist < 15 ? (1.0 + Math.random() * 0.7) : (1.6 + Math.random() * 1.0),
            curve: cornerSign * -0.25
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

      let tx = p.baseX;
      let tz = p.baseZ;
      if (cpuHasBall) {
        if (p.role === 'cf') {
          tx = Math.min(p.baseX - 14, Math.max(-P.HALF_W + 8, ball.x - 16));
          tz = p.baseZ;
        } else if (p.role === 'lw') {
          tx = Math.min(p.baseX - 12, Math.max(-P.HALF_W + 10, ball.x - 12));
          tz = Math.max(14, p.baseZ);
        } else if (p.role === 'rw') {
          tx = Math.min(p.baseX - 12, Math.max(-P.HALF_W + 10, ball.x - 12));
          tz = Math.min(-14, p.baseZ);
        } else {
          tx = p.baseX - 10 + (ball.x - p.baseX) * 0.25;
          tz = p.baseZ + ball.z * 0.15;
        }
      } else {
        // CPU守備時：CBは裏に抜けたホームFWをしっかり対人マーク！
        if (p.role === 'cb') {
          const cbIdx = awayCBs.indexOf(p);
          const markTarget = homeAttackers[cbIdx] || homeAttackers[0];
          if (markTarget) {
            tx = Math.min(P.HALF_W - 6, Math.max(4, markTarget.x + 3.5));
            tz = markTarget.z * 0.85;
          } else {
            tx = Math.min(P.HALF_W - 8, Math.max(6, ball.x + 12));
            tz = p.baseZ + ball.z * 0.22;
          }
        } else if (p.role === 'dmf') {
          tx = Math.min(P.HALF_W - 14, ball.x + 8);
          tz = p.baseZ + ball.z * 0.28;
        } else {
          tx = p.baseX + (ball.x - p.baseX) * 0.25;
          tz = p.baseZ + ball.z * 0.20;
        }
      }

      const sep = this.getSeparation(p, awayPlayers, 7.0);
      tx += sep.x;
      tz += sep.z;

      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.2 ? Math.min(maxSpd * (cpuHasBall ? 1.04 : 0.98), d * 2.6) : 0;
      this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball);
    }
  }
};
