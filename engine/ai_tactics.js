// =========================================================
// engine/ai_tactics.js（大型アプデv10完全版：スライディング奪取範囲のdefenseScale連動・オフザボール攻守大幅強化）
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

  // ★自分・相手の両GKで共通のポジショニング＆反応計算（全体的にマイルドにして決めやすく調整）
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
      if (isLongRange) {
        targetZ = predZ * 0.90;
      } else if (isCloseRange) {
        targetZ = ball.z * 0.35;
      } else {
        targetZ = predZ * 0.65;
      }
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

      // ★スライディングのボール奪取範囲：基本選手は狭く、ロドリなどdefenseScaleが高い当たり選手は広い！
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

  // ★ホームチーム（操作していない味方）のオフ・ザ・ボール AI 大幅強化
  updateHomeAI(homePlayers, awayPlayers, activePlayer, ball, dt) {
    const P = window.PITCH_CONST;
    const owner = ball.owner;
    const hasBallTeam = (owner && owner.team === 'home') || (!owner && ball.lastKicker && ball.lastKicker.team === 'home');
    const ballCarrier = owner || { x: ball.x, z: ball.z };

    // 守備時に一番ボールに近い非操作味方を1人だけプレス役に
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

      // パスを受けに行く動作
      if (p.receiveTimer > 0) {
        p.receiveTimer -= dt;
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const dist = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / dist) * maxSpd * 1.15, (dz / dist) * maxSpd * 1.15, dt, ball);
        continue;
      }

      let tx = p.baseX;
      let tz = p.baseZ;
      let runMult = hasBallTeam ? 1.08 : 0.96;

      if (hasBallTeam) {
        // ===== 攻撃時の動き出し強化（裏抜け・クロス待ち・パスコース作り） =====
        const ballProgress = (ball.x + P.HALF_W) / (P.HALF_W * 2); // 0(自陣) 〜 1(敵陣ゴール)

        if (p.role === 'cf') {
          // CFは常に相手ゴール方向へ裏抜け狙い！サイドにボールがあるときはニア/ファーへ絞る
          tx = Math.max(ball.x + 10, P.HALF_W * 0.42 + ballProgress * 22);
          tz = (Math.abs(ball.z) > 14) ? (ball.z > 0 ? -4.5 : 4.5) : ball.z * 0.25;
          runMult = 1.14;
        } else if (p.role === 'lw' || p.role === 'rw') {
          const sideSign = p.role === 'lw' ? -1 : 1;
          const ballOnSameSide = (ball.z * sideSign) > 8;
          if (ballOnSameSide) {
            // 同じサイドにボールがある時は大外に開いてパスコースを作る
            tx = Math.min(P.HALF_W - 6, ball.x + 12);
            tz = sideSign * (P.HALF_H - 6.5);
          } else {
            // 逆サイドにボールがある時はゴール前（ファー）へ飛び込む！
            tx = Math.min(P.HALF_W - 7, Math.max(ball.x + 11, P.HALF_W * 0.45));
            tz = sideSign * 6.5;
          }
          runMult = 1.14;
        } else if (p.role === 'cm') {
          // CMFはボール保持者の斜め前でパスを受けやすい位置へ＋前線飛び出し
          const sideSign = p.baseZ >= 0 ? 1 : -1;
          tx = Math.min(P.HALF_W - 14, ballCarrier.x + 8.5);
          tz = ballCarrier.z + sideSign * 11.5;
          runMult = 1.08;
        } else if (p.role === 'dmf') {
          // DMFはボールの少し後ろで安全なバックパスコース＆こぼれ球回収
          tx = Math.max(-P.HALF_W + 14, ballCarrier.x - 9.0);
          tz = ballCarrier.z * 0.55;
        } else if (p.role === 'lb' || p.role === 'rb') {
          const sideSign = p.role === 'lb' ? -1 : 1;
          tx = Math.min(P.HALF_W - 10, p.baseX + 24 + ball.x * 0.38);
          tz = sideSign * Math.max(16, Math.abs(p.baseZ));
          runMult = 1.10;
        } else {
          // CBはラインを少し上げてビルドアップを支える
          tx = Math.min(4, p.baseX + 12 + ball.x * 0.25);
          tz = p.baseZ + ball.z * 0.18;
        }
      } else {
        // ===== 守備時の動き出し強化（コンパクトな戻り＆プレスサポート） =====
        if (p === supporter && Math.hypot(ball.x - p.x, ball.z - p.z) < 18) {
          // ボールに一番近い非操作味方は素早くプレス＆カバー
          tx = ball.x - 2.2;
          tz = ball.z * 0.92;
          runMult = 1.04;
        } else if (p.role === 'cb') {
          // CBは素早くゴール前へ戻って中央を固める
          tx = Math.max(-P.HALF_W + 8, Math.min(-6, ball.x - 10));
          tz = (p.baseZ * 0.55) + ball.z * 0.32;
          runMult = 1.05;
        } else if (p.role === 'lb' || p.role === 'rb') {
          const sideSign = p.role === 'lb' ? -1 : 1;
          tx = Math.max(-P.HALF_W + 9, Math.min(-4, ball.x - 8));
          tz = (sideSign * 13.5) + ball.z * 0.30;
          runMult = 1.04;
        } else if (p.role === 'dmf') {
          // DMFはバイタルエリア（ペナルティエリア手前）を死守
          tx = Math.max(-P.HALF_W + 14, ball.x - 6.5);
          tz = ball.z * 0.55;
          runMult = 1.02;
        } else {
          // 前線・中盤も少し自陣へ戻ってパスコースを切る
          tx = p.baseX - 12 + ball.x * 0.34;
          tz = p.baseZ + ball.z * 0.28;
        }
      }

      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.0 ? Math.min(maxSpd * runMult, d * 2.8) : 0;
      const vx = d > 0.2 ? (dx / d) * moveSpd : 0;
      const vz = d > 0.2 ? (dz / d) * moveSpd : 0;
      this.steerPlayer(p, vx, vz, dt, ball);
    }
  },

  // ★アウェイCPU（攻守AI強化）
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
        let pushX = -14;
        if (p.role === 'lb' || p.role === 'rb') pushX = -26;
        else if (p.role === 'cm' || p.role === 'cf') pushX = -22;
        tx = p.baseX + pushX + ball.x * 0.28;
        tz = p.baseZ + ball.z * 0.22;
      } else {
        // CPU守備時もコンパクトにゴール前を絞る
        if (p.role === 'cb') {
          tx = Math.min(P.HALF_W - 8, Math.max(6, ball.x + 10));
          tz = (p.baseZ * 0.55) + ball.z * 0.30;
        } else if (p.role === 'dmf') {
          tx = Math.min(P.HALF_W - 14, ball.x + 7);
          tz = ball.z * 0.52;
        } else {
          tx = p.baseX + 12 + ball.x * 0.30;
          tz = p.baseZ + ball.z * 0.25;
        }
      }

      tx = Math.max(-P.HALF_W + 4, Math.min(P.HALF_W - 4, tx));
      tz = Math.max(-P.HALF_H + 3, Math.min(P.HALF_H - 3, tz));
      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.2 ? Math.min(maxSpd * (cpuHasBall ? 1.04 : 0.96), d * 2.6) : 0;
      this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball);
    }
  }
};
