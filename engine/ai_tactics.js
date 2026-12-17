// =========================================================
// engine/ai_tactics.js
// 選手移動制御・自チームAI・ガチ強化版CPU戦術AI & GK
// =========================================================

window.AITactics = {
  getClosestPlayer(players, tx, tz) {
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const d = Math.hypot(p.x - tx, p.z - tz);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  },

  steerPlayer(p, targetVx, targetVz, dt, ball) {
    const P = window.PITCH_CONST;

    if (p.slideTimer && p.slideTimer > 0) {
      p.slideTimer -= dt;
      p.vx = p.slideVx;
      p.vz = p.slideVz;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.slideVx *= Math.pow(0.25, dt);
      p.slideVz *= Math.pow(0.25, dt);

      if (ball && ball.owner && ball.owner.team !== p.team) {
        if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.85) {
          ball.owner = p;
          ball.vx = 0;
          ball.vz = 0;
        }
      }
    } else {
      const accel = p.phys ? p.phys.accelRate : 13.0;
      const rate = Math.min(1, accel * dt);
      p.vx += (targetVx - p.vx) * rate;
      p.vz += (targetVz - p.vz) * rate;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
    }

    p.x = Math.max(-P.HALF_W - 1.5, Math.min(P.HALF_W + 1.5, p.x));
    p.z = Math.max(-P.HALF_H - 1.5, Math.min(P.HALF_H + 1.5, p.z));

    const spd = Math.hypot(p.vx, p.vz);
    if (spd > 0.35) {
      p.facingX = p.vx / spd;
      p.facingZ = p.vz / spd;
      p.runCycle = (p.runCycle || 0) + spd * dt * 1.4;
    }
  },

  // ガチ強化版ゴールキーパー
  updateGK(gk, ball, dt, isHome) {
    const P = window.PITCH_CONST;
    const goalX = isHome ? -P.HALF_W + 1.8 : P.HALF_W - 1.8;
    // ボールの軌道に合わせて先読み移動
    const predictedZ = ball.z + (ball.owner ? 0 : ball.vz * 0.14);
    const targetZ = Math.max(-4.1, Math.min(4.1, predictedZ * 0.92));
    const dx = goalX - gk.x;
    const dz = targetZ - gk.z;
    const dist = Math.hypot(dx, dz);
    const spd = Math.min(13.5, dist * 8.5);
    this.steerPlayer(gk, dist > 0.08 ? (dx / dist) * spd : 0, dist > 0.08 ? (dz / dist) * spd : 0, dt, ball);

    // 飛んでくるシュートを体でセーブ（弾く判定）
    if (!ball.owner && !ball.inGoalNet && ball.y < 2.8) {
      const distToBall = Math.hypot(gk.x - ball.x, gk.z - ball.z);
      const movingTowardGoal = isHome ? ball.vx < -4 : ball.vx > 4;
      if (distToBall < 1.85 && movingTowardGoal) {
        ball.owner = gk;
        ball.vx = 0; ball.vy = 0; ball.vz = 0;
        if (window.SoundFX) window.SoundFX.playBounce(0.9);
      }
    }

    if (ball.owner === gk) {
      gk.aiThinkTimer = (gk.aiThinkTimer || 0.35) - dt;
      if (gk.aiThinkTimer <= 0) {
        const kickDirX = isHome ? 1 : -1;
        window.PhysicsEngine.kickBall(ball, gk, gk.x + kickDirX * 32, (Math.random() - 0.5) * 16, {
          speed: 34,
          loftY: 2.8
        });
        if (window.SoundFX) window.SoundFX.playKick(0.75);
        gk.aiThinkTimer = 0.55;
      }
    }
  },

  updateHomeAI(homePlayers, awayPlayers, activePlayer, ball, dt) {
    const ballX = ball.x;
    const hasPossession = ball.owner && ball.owner.team === 'home';

    for (let i = 0; i < homePlayers.length; i++) {
      const p = homePlayers[i];
      if (p === activePlayer) continue;
      if (p.role === 'gk') {
        this.updateGK(p, ball, dt, true);
        continue;
      }

      let tx = p.baseX + ballX * (hasPossession ? 0.42 : 0.32);
      let tz = p.baseZ + ball.z * 0.25;

      if (hasPossession && (p.role === 'cf' || p.role === 'lw' || p.role === 'rw')) {
        tx = Math.min(46, tx + 13);
      }

      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);
      const maxSpd = p.phys ? p.phys.maxSpeed * 0.92 : 8.6;
      const spd = dist > 0.5 ? Math.min(maxSpd, dist * 3.0) : 0;

      this.steerPlayer(p, dist > 0.5 ? (dx / dist) * spd : 0, dist > 0.5 ? (dz / dist) * spd : 0, dt, ball);
    }
  },

  // ガチ強化版CPU（プレス強化・鋭いパス・隅へのコントロールシュート）
  updateAwayCPU(awayPlayers, homePlayers, ball, dt) {
    const P = window.PITCH_CONST;
    const owner = ball.owner;
    const cpuHasBall = owner && owner.team === 'away';
    const chasers = awayPlayers.filter(p => p.role !== 'gk');
    const sortedByDist = [...chasers].sort(
      (a, b) => Math.hypot(a.x - ball.x, a.z - ball.z) - Math.hypot(b.x - ball.x, b.z - ball.z)
    );
    const firstPresser = sortedByDist[0];
    const secondPresser = sortedByDist[1];

    for (let i = 0; i < awayPlayers.length; i++) {
      const p = awayPlayers[i];
      if (p.role === 'gk') {
        this.updateGK(p, ball, dt, false);
        continue;
      }

      if (owner === p) {
        const goalX = -P.HALF_W;
        const distToGoal = Math.hypot(goalX - p.x, 0 - p.z);

        p.aiThinkTimer = (p.aiThinkTimer || 0.32) - dt;
        if (distToGoal < 28) {
          const targetZ = p.z >= 0 ? -3.1 : 3.1;
          window.PhysicsEngine.kickBall(ball, p, goalX, targetZ, {
            speed: p.phys ? p.phys.kickSpeed * 1.18 : 42,
            loftY: 2.0 + Math.random() * 1.4,
            curve: p.z > 4 ? 0.72 : (p.z < -4 ? -0.72 : 0)
          });
          if (window.SoundFX) window.SoundFX.playKick(0.95);
          p.aiThinkTimer = 0.45;
        } else if (p.aiThinkTimer <= 0 && Math.random() < 0.7) {
          const forwardMates = awayPlayers.filter(m => m !== p && m.role !== 'gk' && m.x < p.x - 2);
          if (forwardMates.length > 0) {
            const mate = forwardMates[Math.floor(Math.random() * forwardMates.length)];
            window.PhysicsEngine.kickBall(ball, p, mate.x - 3, mate.z, { speed: 32, loftY: 0.5 });
            if (window.SoundFX) window.SoundFX.playKick(0.65);
          }
          p.aiThinkTimer = 0.5;
        }

        const dx = goalX - p.x;
        const dz = (0 - p.z) * 0.45;
        const len = Math.hypot(dx, dz) || 1;
        const spd = p.phys ? p.phys.maxSpeed * 1.04 : 9.8;
        this.steerPlayer(p, (dx / len) * spd, (dz / len) * spd, dt, ball);
        continue;
      }

      let tx = p.baseX + ball.x * (cpuHasBall ? 0.42 : 0.34);
      let tz = p.baseZ + ball.z * 0.28;

      if (!cpuHasBall) {
        if (p === firstPresser) {
          tx = ball.x;
          tz = ball.z;
          // 近くに来たらボール奪取チャレンジ
          if (owner && Math.hypot(p.x - owner.x, p.z - owner.z) < 1.35) {
            ball.owner = p;
            ball.vx = 0; ball.vz = 0;
          }
        } else if (p === secondPresser) {
          // 2人目がゴール側のカバーに入る
          tx = (ball.x + P.HALF_W) * 0.5 - 6;
          tz = ball.z * 0.75;
        }
      } else if (p.role === 'cf' || p.role === 'lw' || p.role === 'rw') {
        tx = Math.max(-46, tx - 14);
      }

      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);
      const isPresser = (!cpuHasBall && (p === firstPresser || p === secondPresser));
      const maxSpd = p.phys ? p.phys.maxSpeed * (isPresser ? 1.08 : 0.94) : 9.4;
      const spd = dist > 0.4 ? Math.min(maxSpd, dist * 3.4) : 0;

      this.steerPlayer(p, dist > 0.4 ? (dx / dist) * spd : 0, dist > 0.4 ? (dz / dist) * spd : 0, dt, ball);
    }
  }
};
