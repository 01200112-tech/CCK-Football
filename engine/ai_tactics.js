// =========================================================
// engine/ai_tactics.js
// 選手移動制御・自チームAI・レジェンド級CPU戦術AI
// =========================================================

window.AITactics = {
  // 一番ボールに近い選手を探す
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

  // 目標速度に向けて滑らかに加速・移動・スライディングさせる
  steerPlayer(p, targetVx, targetVz, dt, ball) {
    const P = window.PITCH_CONST;

    // スライディング中
    if (p.slideTimer && p.slideTimer > 0) {
      p.slideTimer -= dt;
      p.vx = p.slideVx;
      p.vz = p.slideVz;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.slideVx *= Math.pow(0.25, dt);
      p.slideVz *= Math.pow(0.25, dt);

      // スライディングで相手からボール奪取
      if (ball && ball.owner && ball.owner.team !== p.team) {
        if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.55) {
          ball.owner = p;
          ball.vx = 0;
          ball.vz = 0;
        }
      }
    } else {
      const accel = p.phys ? p.phys.accelRate : 12.0;
      const rate = Math.min(1, accel * dt);
      p.vx += (targetVx - p.vx) * rate;
      p.vz += (targetVz - p.vz) * rate;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
    }

    // ピッチ外に出ないように制限
    p.x = Math.max(-P.HALF_W - 1.5, Math.min(P.HALF_W + 1.5, p.x));
    p.z = Math.max(-P.HALF_H - 1.5, Math.min(P.HALF_H + 1.5, p.z));

    const spd = Math.hypot(p.vx, p.vz);
    if (spd > 0.35) {
      p.facingX = p.vx / spd;
      p.facingZ = p.vz / spd;
      p.runCycle = (p.runCycle || 0) + spd * dt * 1.4;
    }
  },

  // ゴールキーパーの自動セービング移動
  updateGK(gk, ball, dt, isHome) {
    const P = window.PITCH_CONST;
    const goalX = isHome ? -P.HALF_W + 1.6 : P.HALF_W - 1.6;
    const targetZ = Math.max(-3.6, Math.min(3.6, ball.z * 0.72));
    const dx = goalX - gk.x;
    const dz = targetZ - gk.z;
    const dist = Math.hypot(dx, dz);
    const spd = Math.min(8.5, dist * 5.0);
    this.steerPlayer(gk, dist > 0.1 ? (dx / dist) * spd : 0, dist > 0.1 ? (dz / dist) * spd : 0, dt, ball);

    // ボールを持ったら味方へパス
    if (ball.owner === gk) {
      gk.aiThinkTimer = (gk.aiThinkTimer || 0.4) - dt;
      if (gk.aiThinkTimer <= 0) {
        const kickDirX = isHome ? 1 : -1;
        window.PhysicsEngine.kickBall(ball, gk, gk.x + kickDirX * 26, (Math.random() - 0.5) * 14, {
          speed: 26,
          loftY: 2.2
        });
        if (window.SoundFX) window.SoundFX.playKick(0.65);
        gk.aiThinkTimer = 0.6;
      }
    }
  },

  // 自チーム（操作していない味方10人）のAI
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

      // 陣形ベース＋ボール位置に応じた連動シフト
      let tx = p.baseX + ballX * (hasPossession ? 0.35 : 0.25);
      let tz = p.baseZ + ball.z * 0.2;

      if (hasPossession && (p.role === 'cf' || p.role === 'lw' || p.role === 'rw')) {
        tx = Math.min(46, tx + 10);
      }

      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);
      const maxSpd = p.phys ? p.phys.maxSpeed * 0.85 : 7.8;
      const spd = dist > 0.6 ? Math.min(maxSpd, dist * 2.6) : 0;

      this.steerPlayer(p, dist > 0.6 ? (dx / dist) * spd : 0, dist > 0.6 ? (dz / dist) * spd : 0, dt, ball);
    }
  },

  // 最強CPU（AWAY）の戦術AI
  updateAwayCPU(awayPlayers, homePlayers, ball, dt) {
    const P = window.PITCH_CONST;
    const owner = ball.owner;
    const cpuHasBall = owner && owner.team === 'away';
    const chasers = awayPlayers.filter(p => p.role !== 'gk');
    const closestChaser = this.getClosestPlayer(chasers, ball.x, ball.z);

    for (let i = 0; i < awayPlayers.length; i++) {
      const p = awayPlayers[i];
      if (p.role === 'gk') {
        this.updateGK(p, ball, dt, false);
        continue;
      }

      // 自分がボールを持っている時：ドリブル・パス・シュート判断
      if (owner === p) {
        const goalX = -P.HALF_W;
        const distToGoal = Math.hypot(goalX - p.x, 0 - p.z);

        p.aiThinkTimer = (p.aiThinkTimer || 0.45) - dt;
        if (distToGoal < 25) {
          // シュート圏内なら強烈なシュート
          const targetZ = p.z >= 0 ? -2.4 : 2.4;
          window.PhysicsEngine.kickBall(ball, p, goalX, targetZ, {
            speed: p.phys ? p.phys.kickSpeed : 34,
            loftY: 2.2 + Math.random() * 1.4,
            curve: p.z > 5 ? 0.55 : (p.z < -5 ? -0.55 : 0)
          });
          if (window.SoundFX) window.SoundFX.playKick(0.95);
          p.aiThinkTimer = 0.55;
        } else if (p.aiThinkTimer <= 0 && Math.random() < 0.6) {
          // 前方の味方へパス
          const forwardMates = awayPlayers.filter(m => m !== p && m.role !== 'gk' && m.x < p.x - 2);
          if (forwardMates.length > 0) {
            const mate = forwardMates[Math.floor(Math.random() * forwardMates.length)];
            window.PhysicsEngine.kickBall(ball, p, mate.x - 2, mate.z, { speed: 24, loftY: 0.4 });
            if (window.SoundFX) window.SoundFX.playKick(0.6);
          }
          p.aiThinkTimer = 0.65;
        }

        // ゴールに向かってドリブル
        const dx = goalX - p.x;
        const dz = (0 - p.z) * 0.4;
        const len = Math.hypot(dx, dz) || 1;
        const spd = p.phys ? p.phys.maxSpeed * 0.92 : 8.5;
        this.steerPlayer(p, (dx / len) * spd, (dz / len) * spd, dt, ball);
        continue;
      }

      // ボールを持っていない時
      let tx = p.baseX + ball.x * (cpuHasBall ? 0.35 : 0.25);
      let tz = p.baseZ + ball.z * 0.22;

      if (!cpuHasBall && p === closestChaser) {
        // 一番近いCPUがボールホルダーへ猛プレス
        tx = ball.x;
        tz = ball.z;
      } else if (cpuHasBall && (p.role === 'cf' || p.role === 'lw' || p.role === 'rw')) {
        tx = Math.max(-46, tx - 10);
      }

      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);
      const maxSpd = p.phys ? p.phys.maxSpeed * (p === closestChaser ? 0.95 : 0.85) : 8.2;
      const spd = dist > 0.5 ? Math.min(maxSpd, dist * 2.8) : 0;

      this.steerPlayer(p, dist > 0.5 ? (dx / dist) * spd : 0, dist > 0.5 ? (dz / dist) * spd : 0, dt, ball);
    }
  }
};
