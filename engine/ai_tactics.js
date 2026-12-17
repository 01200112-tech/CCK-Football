// =========================================================
// engine/ai_tactics.js（スライディング成功時あと隙ゼロ・即奪い返しバグ修正・完全版）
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
          prevOwner.stealCooldown = 1.1; // 奪われた相手は1.1秒間奪い返せない
          ball.owner = p;
          ball.vx = 0; ball.vy = 0; ball.vz = 0;
          p.slideWonBall = true; // ★ボールを取れたフラグON！
        }
      }

      if (p.slideTimer <= 0) {
        if (p.slideWonBall) {
          // ★ボールを取れたときはあと隙なし＆すぐ次の行動ができる！
          p.slideRecoveryTimer = 0;
          p.slideCooldown = 0.25;
          p.slideWonBall = false;
        } else {
          // 外したときだけあと隙が発生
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

      if (p.role === 'gk') {
        if (ball.owner === p) {
          this.steerPlayer(p, 0, 0, dt, ball);
          continue;
        }
        const targetX = -P.HALF_W + 2.2;
        const targetZ = Math.max(-P.GOAL_W * 0.42, Math.min(P.GOAL_W * 0.42, ball.z * 0.45));
        const dx = targetX - p.x;
        const dz = targetZ - p.z;
        const spd = p.phys ? p.phys.maxSpeed : 7.5;
        this.steerPlayer(p, Math.max(-spd, Math.min(spd, dx * 3.0)), Math.max(-spd, Math.min(spd, dz * 3.5)), dt, ball);
        continue;
      }

      const maxSpd = p.phys ? p.phys.maxSpeed : 7.6;
      if (p.receiveTimer > 0) {
        p.receiveTimer -= dt;
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / dist) * maxSpd * 1.05, (dz / dist) * maxSpd * 1.05, dt, ball);
        continue;
      }

      let tx = p.baseX + (hasBallTeam ? 10 : -8) + ball.x * 0.25;
      let tz = p.baseZ + ball.z * 0.2;
      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.5 ? Math.min(maxSpd * 0.85, d * 2.2) : 0;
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

      if (p.role === 'gk') {
        if (ball.owner === p) {
          p.aiThinkTimer -= dt;
          if (p.aiThinkTimer <= 0) {
            p.aiThinkTimer = 0.65;
            const mate = awayPlayers.find(m => m.role !== 'gk');
            if (mate) {
              window.PhysicsEngine.kickBall(ball, p, mate.x, mate.z, { speed: 28, loftY: 2.2 });
            }
          }
          continue;
        }
        const targetX = P.HALF_W - 2.2;
        const targetZ = Math.max(-P.GOAL_W * 0.42, Math.min(P.GOAL_W * 0.42, ball.z * 0.45));
        const dx = targetX - p.x;
        const dz = targetZ - p.z;
        this.steerPlayer(p, Math.max(-maxSpd, Math.min(maxSpd, dx * 3.0)), Math.max(-maxSpd, Math.min(maxSpd, dz * 3.5)), dt, ball);
        continue;
      }

      if (ball.owner === p) {
        const goalDist = Math.hypot(-P.HALF_W - p.x, -p.z);
        if (goalDist < 26) {
          window.PhysicsEngine.kickBall(ball, p, -P.HALF_W, (Math.random() - 0.5) * P.GOAL_W * 0.6, {
            speed: 38,
            loftY: 2.2 + Math.random() * 1.4
          });
          if (window.SoundFX) window.SoundFX.playKick(0.95);
          continue;
        }
        p.aiThinkTimer -= dt;
        if (p.aiThinkTimer <= 0) {
          p.aiThinkTimer = 0.9;
          const forwardMate = awayPlayers.find(m => m !== p && m.role !== 'gk' && m.x < p.x - 6);
          if (forwardMate && Math.random() < 0.45) {
            window.PhysicsEngine.kickBall(ball, p, forwardMate.x, forwardMate.z, { speed: 30, loftY: 0.4 });
            continue;
          }
        }
        const dx = -P.HALF_W - p.x;
        const dz = (0 - p.z) * 0.4;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / d) * maxSpd * 0.92, (dz / d) * maxSpd * 0.92, dt, ball);
        continue;
      }

      if (p === chaser) {
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / d) * maxSpd * 0.95, (dz / d) * maxSpd * 0.95, dt, ball);
        // 奪われた直後(stealCooldown)やスライディング中の相手からは即奪い返せない
        const canSteal = !(p.stealCooldown > 0) && ball.owner && ball.owner.team === 'home' && !(ball.owner.slideTimer > 0);
        if (canSteal && d < 1.25) {
          ball.owner = p;
          ball.vx = 0; ball.vy = 0; ball.vz = 0;
        }
        continue;
      }

      let tx = p.baseX + (cpuHasBall ? -10 : 8) + ball.x * 0.25;
      let tz = p.baseZ + ball.z * 0.2;
      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.5 ? Math.min(maxSpd * 0.85, d * 2.2) : 0;
      this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball);
    }
  }
};
