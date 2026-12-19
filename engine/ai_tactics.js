// =========================================================
// engine/ai_tactics.js（本格タクティカル版 v12）
// ・SBの適度なオーバーラップ（ボールサイド参加＆逆サイド絞り）
// ・中盤の空きスペース探索＆パスコース作成
// ・FWの相手DFライン裏抜けスプリント
// ・相手AIの攻守大幅強化（パス回し・展開・プレス＆カバー・対人マーク）
// ・スライディングのdefenseScale連動（通常は弱め・当たり選手は強め）
// =========================================================

window.AITactics = {
  // ---------------------------------------------------------
  // 共通ユーティリティ
  // ---------------------------------------------------------
  clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  },

  dist(ax, az, bx, bz) {
    return Math.hypot(bx - ax, bz - az);
  },

  getClosestPlayer(players, x, z, exclude = null) {
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p === exclude) continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  },

  // 味方同士の団子防止（セパレーション）
  getSeparation(p, teammates, minDist = 7.2, strength = 5.5) {
    let rx = 0;
    let rz = 0;
    for (let i = 0; i < teammates.length; i++) {
      const m = teammates[i];
      if (m === p || m.role === 'gk') continue;
      const dx = p.x - m.x;
      const dz = p.z - m.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.01 && d < minDist) {
        const push = (minDist - d) / minDist;
        rx += (dx / d) * push * strength;
        rz += (dz / d) * push * strength;
      }
    }
    return { x: rx, z: rz };
  },

  // 指定座標から一番近い相手選手までの距離（空きスペース評価用）
  getNearestOpponentDist(x, z, opponents) {
    let bestD = Infinity;
    for (let i = 0; i < opponents.length; i++) {
      const o = opponents[i];
      if (o.role === 'gk') continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < bestD) bestD = d;
    }
    return bestD;
  },

  // 相手DFラインのX座標を取得（attackDir: 1=右へ攻めるホーム, -1=左へ攻めるアウェイ）
  getOpponentDefensiveLineX(opponents, attackDir) {
    const defs = opponents.filter(o => o.role === 'cb' || o.role === 'lb' || o.role === 'rb');
    if (defs.length === 0) return attackDir * 28;
    if (attackDir === 1) {
      let maxX = -Infinity;
      for (let i = 0; i < defs.length; i++) {
        if (defs[i].x > maxX) maxX = defs[i].x;
      }
      return maxX;
    } else {
      let minX = Infinity;
      for (let i = 0; i < defs.length; i++) {
        if (defs[i].x < minX) minX = defs[i].x;
      }
      return minX;
    }
  },

  // 中盤用：ベース座標の周囲から「相手が離れていてパスが通りやすいスペース」を探す
  findOpenSpace(anchorX, anchorZ, ball, opponents, radius = 9.0, samples = 8) {
    const P = window.PITCH_CONST;
    let bestX = anchorX;
    let bestZ = anchorZ;
    let bestScore = -Infinity;

    for (let i = 0; i < samples; i++) {
      const ang = (Math.PI * 2 * i) / samples;
      const cx = this.clamp(anchorX + Math.cos(ang) * radius, -P.HALF_W + 6, P.HALF_W - 6);
      const cz = this.clamp(anchorZ + Math.sin(ang) * radius, -P.HALF_H + 5, P.HALF_H - 5);

      const oppDist = this.getNearestOpponentDist(cx, cz, opponents);
      const ballDist = Math.hypot(cx - ball.x, cz - ball.z);

      // ボールに近すぎず遠すぎず、相手から離れている場所を高評価
      const distPenalty = Math.abs(ballDist - 14.0) * 0.25;
      const score = oppDist * 1.4 - distPenalty;

      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestZ = cz;
      }
    }

    return { x: bestX, z: bestZ };
  },

  // ---------------------------------------------------------
  // ゴールキーパー制御（両チーム共通・距離別反応）
  // ---------------------------------------------------------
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

    let targetZ = ball.z * 0.48;
    if (isShotIncoming) {
      const tToGoal = Math.abs((lineX - ball.x) / (ball.vx || (isHome ? -1 : 1)));
      const predZ = ball.z + ball.vz * this.clamp(tToGoal, 0, 1.5);
      if (isLongRange) targetZ = predZ * 0.90;
      else if (isCloseRange) targetZ = ball.z * 0.38;
      else targetZ = predZ * 0.68;
    }

    targetZ = this.clamp(targetZ, -P.GOAL_W * 0.44, P.GOAL_W * 0.44);

    const dx = lineX - p.x;
    const dz = targetZ - p.z;
    const zReact = isLongRange ? 3.2 : (isCloseRange ? 1.4 : 2.3);
    const spdMult = isLongRange ? 0.88 : (isCloseRange ? 0.58 : 0.74);

    const vx = this.clamp(dx * 3.0, -maxSpd, maxSpd);
    const vz = this.clamp(dz * zReact, -maxSpd * spdMult, maxSpd * spdMult);
    this.steerPlayer(p, vx, vz, dt, ball);
  },

  // ---------------------------------------------------------
  // 移動・スライディング物理＆奪取判定（defenseScale連動）
  // ---------------------------------------------------------
  steerPlayer(p, targetVx, targetVz, dt, ball = null) {
    const P = window.PITCH_CONST;
    if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    if (p.stealCooldown > 0) p.stealCooldown = Math.max(0, p.stealCooldown - dt);
    if (p.headerTimer > 0) p.headerTimer = Math.max(0, p.headerTimer - dt);

    // スライディング外し後の硬直
    if (p.slideRecoveryTimer > 0) {
      p.slideRecoveryTimer = Math.max(0, p.slideRecoveryTimer - dt);
      p.vx *= Math.pow(0.05, dt);
      p.vz *= Math.pow(0.05, dt);
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.x = this.clamp(p.x, -P.HALF_W + 0.8, P.HALF_W - 0.8);
      p.z = this.clamp(p.z, -P.HALF_H + 0.8, P.HALF_H - 0.8);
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

      // ★スライディングの奪取範囲：通常選手は狭く、ロドリなどdefenseScaleが高い当たり選手は広い
      const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
      const defBonus = Math.max(0, defScale - 1.0);
      const slideStealRange = 1.45 + defBonus * 1.9;

      if (ball && ball.owner && ball.owner.team !== p.team) {
        const d = Math.hypot(ball.x - p.x, ball.z - p.z);
        if (d < slideStealRange) {
          const prevOwner = ball.owner;
          prevOwner.stealCooldown = 1.1;
          ball.owner = p;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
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

    p.x = this.clamp(p.x, -P.HALF_W + 0.8, P.HALF_W - 0.8);
    p.z = this.clamp(p.z, -P.HALF_H + 0.8, P.HALF_H - 0.8);
  },

  // ---------------------------------------------------------
  // ホームチーム（操作していない味方AI）
  // ---------------------------------------------------------
  updateHomeAI(homePlayers, awayPlayers, activePlayer, ball, dt) {
    const P = window.PITCH_CONST;
    const owner = ball.owner;
    const hasBallTeam = (owner && owner.team === 'home') || (!owner && ball.lastKicker && ball.lastKicker.team === 'home');
    const oppLineX = this.getOpponentDefensiveLineX(awayPlayers, 1);

    const nonGkHome = homePlayers.filter(p => p.role !== 'gk' && p !== activePlayer);
    const pressHelper = !hasBallTeam ? this.getClosestPlayer(nonGkHome, ball.x, ball.z) : null;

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

      // パス受け取り時の寄せ
      if (p.receiveTimer > 0) {
        p.receiveTimer -= dt;
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / d) * maxSpd * 1.15, (dz / d) * maxSpd * 1.15, dt, ball);
        continue;
      }

      let tx = p.baseX;
      let tz = p.baseZ;
      let runMult = hasBallTeam ? 1.08 : 0.98;

      if (hasBallTeam) {
        // ===== 攻撃時 =====
        const carrier = owner || ball;

        if (p.role === 'cf') {
          // ★FWの裏抜け：DFラインの少し手前〜裏へスプリント
          const wantsRun = (carrier.x > -10);
          tx = wantsRun ? Math.min(P.HALF_W - 6, oppLineX + 5.5) : Math.max(p.baseX + 12, oppLineX - 2.0);
          tz = p.baseZ + ball.z * 0.14;
          runMult = wantsRun ? 1.18 : 1.08;
        } else if (p.role === 'lw') {
          // 左サイドのレーンを守りながら、裏のスペースを狙う
          const ballNearLeft = ball.z < -8;
          tx = ballNearLeft
            ? Math.min(P.HALF_W - 9, Math.max(ball.x + 12, oppLineX - 1.0))
            : Math.min(P.HALF_W - 7, oppLineX + 4.0);
          tz = ballNearLeft ? -P.HALF_H + 8 : Math.min(-12, p.baseZ);
          runMult = 1.15;
        } else if (p.role === 'rw') {
          // 右サイドのレーンを守りながら、裏のスペースを狙う
          const ballNearRight = ball.z > 8;
          tx = ballNearRight
            ? Math.min(P.HALF_W - 9, Math.max(ball.x + 12, oppLineX - 1.0))
            : Math.min(P.HALF_W - 7, oppLineX + 4.0);
          tz = ballNearRight ? P.HALF_H - 8 : Math.max(12, p.baseZ);
          runMult = 1.15;
        } else if (p.role === 'cm') {
          // ★中盤は空きスペースを探してパスコースを作る
          const anchorX = Math.max(p.baseX + 8, Math.min(P.HALF_W - 15, ball.x + 9));
          const anchorZ = p.baseZ + (ball.z - p.baseZ) * 0.25;
          const open = this.findOpenSpace(anchorX, anchorZ, ball, awayPlayers, 8.5, 8);
          tx = open.x;
          tz = open.z;
          runMult = 1.10;
        } else if (p.role === 'dmf') {
          // アンカーはボールの斜め後ろの空きスペースでサポート＆バランス維持
          const anchorX = Math.max(-P.HALF_W + 16, Math.min(P.HALF_W - 22, ball.x - 4));
          const anchorZ = p.baseZ + ball.z * 0.22;
          const open = this.findOpenSpace(anchorX, anchorZ, ball, awayPlayers, 6.5, 6);
          tx = open.x;
          tz = open.z;
          runMult = 1.04;
        } else if (p.role === 'lb' || p.role === 'rb') {
          // ★サイドバックのバランス付きオーバーラップ
          // ボールと同じサイドはしっかり上がり、逆サイドはカウンター対策で絞って残る
          const isLeft = p.role === 'lb';
          const isBallSide = isLeft ? (ball.z <= 4) : (ball.z >= -4);
          if (isBallSide) {
            // 上がりすぎない上限（相手エリア手前〜中盤奥）を設定しつつ攻撃参加
            tx = Math.min(P.HALF_W - 16, Math.max(p.baseX + 18, ball.x + 6));
            tz = isLeft ? Math.min(-18, p.baseZ - 2) : Math.max(18, p.baseZ + 2);
            runMult = 1.12;
          } else {
            // 逆サイドのSBは中央寄りに絞ってリスク管理
            tx = Math.min(2, Math.max(p.baseX + 6, ball.x - 10));
            tz = isLeft ? -13 : 13;
            runMult = 1.02;
          }
        } else {
          // CBはハーフウェイ付近まで押し上げてコンパクトに
          tx = Math.max(p.baseX, Math.min(-2, ball.x - 16));
          tz = p.baseZ;
        }
      } else {
        // ===== 守備時 =====
        if (p === pressHelper && Math.hypot(ball.x - p.x, ball.z - p.z) < 16) {
          tx = ball.x - 2.0;
          tz = ball.z;
          runMult = 1.06;
        } else if (p.role === 'cb') {
          tx = Math.max(-P.HALF_W + 9, Math.min(-10, ball.x - 14));
          tz = p.baseZ + ball.z * 0.22;
        } else if (p.role === 'lb' || p.role === 'rb') {
          tx = Math.max(-P.HALF_W + 9, Math.min(-8, ball.x - 11));
          tz = p.baseZ + ball.z * 0.24;
        } else if (p.role === 'dmf') {
          tx = Math.max(-P.HALF_W + 15, Math.min(0, ball.x - 7));
          tz = p.baseZ + ball.z * 0.30;
        } else {
          tx = Math.max(-P.HALF_W + 18, p.baseX + (ball.x - p.baseX) * 0.28);
          tz = p.baseZ + ball.z * 0.20;
        }
      }

      const sep = this.getSeparation(p, homePlayers, 7.2, 5.2);
      tx = this.clamp(tx + sep.x, -P.HALF_W + 4, P.HALF_W - 4);
      tz = this.clamp(tz + sep.z, -P.HALF_H + 3, P.HALF_H - 3);

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.0 ? Math.min(maxSpd * runMult, d * 2.8) : 0;
      const vx = d > 0.2 ? (dx / d) * moveSpd : 0;
      const vz = d > 0.2 ? (dz / d) * moveSpd : 0;
      this.steerPlayer(p, vx, vz, dt, ball);
    }
  },

  // ---------------------------------------------------------
  // アウェイCPU（大幅強化：賢いパス回し・展開・プレス＆カバー・CB対人マーク）
  // ---------------------------------------------------------
  chooseBestCPUPassTarget(carrier, awayPlayers, homePlayers) {
    let bestMate = null;
    let bestScore = -Infinity;

    for (let i = 0; i < awayPlayers.length; i++) {
      const m = awayPlayers[i];
      if (m === carrier || m.role === 'gk') continue;
      const d = Math.hypot(m.x - carrier.x, m.z - carrier.z);
      if (d < 4 || d > 52) continue;

      const advance = carrier.x - m.x; // 前に進むほどプラス（左向き攻撃）
      const openSpace = this.getNearestOpponentDist(m.x, m.z, homePlayers);
      const score = advance * 0.75 + openSpace * 1.35 - Math.abs(d - 18) * 0.18;

      if (score > bestScore) {
        bestScore = score;
        bestMate = m;
      }
    }
    return bestMate;
  },

  updateAwayCPU(awayPlayers, homePlayers, ball, dt) {
    const P = window.PITCH_CONST;
    const cpuHasBall = ball.owner && ball.owner.team === 'away';
    const homeLineX = this.getOpponentDefensiveLineX(homePlayers, -1);

    const fieldAway = awayPlayers.filter(p => p.role !== 'gk');
    const chaser = !cpuHasBall ? this.getClosestPlayer(fieldAway, ball.x, ball.z) : null;
    const cover = !cpuHasBall ? this.getClosestPlayer(fieldAway, ball.x, ball.z, chaser) : null;

    const homeAttackers = homePlayers.filter(h => ['cf', 'lw', 'rw'].includes(h.role)).sort((a, b) => a.z - b.z);
    const awayCBs = awayPlayers.filter(a => a.role === 'cb').sort((a, b) => a.z - b.z);

    for (let i = 0; i < awayPlayers.length; i++) {
      const p = awayPlayers[i];
      const maxSpd = p.phys ? p.phys.maxSpeed : 7.8;
      p.isMatchUp = false;

      // GK
      if (p.role === 'gk') {
        if (ball.owner === p) {
          p.aiThinkTimer -= dt;
          if (p.aiThinkTimer <= 0) {
            p.aiThinkTimer = 0.55;
            const mate = this.chooseBestCPUPassTarget(p, awayPlayers, homePlayers) || fieldAway[0];
            if (mate) {
              ball.lastKicker = p;
              window.PhysicsEngine.kickBall(ball, p, mate.x, mate.z, { speed: 29, loftY: 2.0 });
            }
          }
          continue;
        }
        this.updateGoalkeeper(p, ball, false, dt);
        continue;
      }

      // ===== ボール保持時（攻撃判断） =====
      if (ball.owner === p) {
        const goalDist = Math.hypot(-P.HALF_W - p.x, -p.z);

        // 1. ゴール前なら積極的にコースを狙ってシュート
        if (goalDist < 27) {
          ball.lastKicker = p;
          const cornerSign = (p.z > 2) ? -1 : (p.z < -2 ? 1 : (Math.random() < 0.5 ? -1 : 1));
          const targetZ = cornerSign * P.GOAL_W * (0.37 + Math.random() * 0.10);
          window.PhysicsEngine.kickBall(ball, p, -P.HALF_W, targetZ, {
            speed: goalDist < 15 ? 44 : 42,
            loftY: goalDist < 15 ? (1.0 + Math.random() * 0.6) : (1.5 + Math.random() * 1.0),
            curve: cornerSign * -0.28
          });
          if (window.SoundFX) window.SoundFX.playKick(0.95);
          continue;
        }

        // 2. 近くに敵が来ているか、前方に空き味方がいれば素早くパス / フライクロス
        const nearestOpp = this.getNearestOpponentDist(p.x, p.z, homePlayers);
        p.aiThinkTimer -= dt;
        if (p.aiThinkTimer <= 0 || nearestOpp < 4.5) {
          p.aiThinkTimer = 0.45 + Math.random() * 0.25;
          const mate = this.chooseBestCPUPassTarget(p, awayPlayers, homePlayers);
          if (mate && (nearestOpp < 6.0 || (p.x - mate.x) > 4.0 || Math.random() < 0.45)) {
            const dist = Math.hypot(mate.x - p.x, mate.z - p.z);
            ball.lastKicker = p;

            if (dist > 20 || (Math.abs(p.z) > 15 && p.x < 10)) {
              const g = (window.PHYSICS_CONST && window.PHYSICS_CONST.GRAVITY) ? window.PHYSICS_CONST.GRAVITY : 13.2;
              const loftY = 4.4 + Math.random() * 2.4;
              const flightTime = Math.max(0.55, (2 * loftY) / g);
              const tx = mate.x + mate.vx * Math.min(0.45, flightTime * 0.4);
              const tz = mate.z + mate.vz * Math.min(0.45, flightTime * 0.4);
              const spd = this.clamp((Math.hypot(tx - p.x, tz - p.z) / flightTime) * 0.92, 16, 35);
              window.PhysicsEngine.kickBall(ball, p, tx, tz, { speed: spd, loftY });
              if (window.SoundFX) window.SoundFX.playKick(0.85);
            } else {
              window.PhysicsEngine.kickBall(ball, p, mate.x + mate.vx * 0.32, mate.z + mate.vz * 0.32, { speed: 34, loftY: 0.3 });
              if (window.SoundFX) window.SoundFX.playKick(0.72);
            }
            continue;
          }
        }

        // 3. パスを出さない時は敵を避けながらゴール方向へドリブル
        const dx = -P.HALF_W - p.x;
        const dz = (0 - p.z) * 0.32;
        const d = Math.max(0.1, Math.hypot(dx, dz));
        const useDash = nearestOpp > 6.5;
        this.steerPlayer(p, (dx / d) * maxSpd * (useDash ? 1.16 : 0.98), (dz / d) * maxSpd * (useDash ? 1.16 : 0.98), dt, ball);
        continue;
      }

      // ===== 守備：1人目プレス =====
      if (p === chaser) {
        const dx = ball.x - p.x;
        const dz = ball.z - p.z;
        const d = Math.max(0.1, Math.hypot(dx, dz));

        if (d < 7.5 && ball.owner && ball.owner.team === 'home') {
          p.isMatchUp = true;
          p.facingX = dx / d;
          p.facingZ = dz / d;
          const coverX = ball.x + 1.2 - p.x;
          const coverZ = ball.z - p.z;
          const cd = Math.max(0.1, Math.hypot(coverX, coverZ));
          this.steerPlayer(p, (coverX / cd) * maxSpd * 0.92, (coverZ / cd) * maxSpd * 0.92, dt, ball);
        } else {
          this.steerPlayer(p, (dx / d) * maxSpd * 1.22, (dz / d) * maxSpd * 1.22, dt, ball);
        }

        const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
        const canSteal = !(p.stealCooldown > 0) && ball.owner && ball.owner.team === 'home' && !(ball.owner.slideTimer > 0);
        const stealRange = (p.isMatchUp ? 1.8 : 1.4) * (0.9 + Math.max(0, defScale - 1.0) * 0.6);
        if (canSteal && d < stealRange) {
          ball.owner.stealCooldown = 1.0;
          ball.owner = p;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
        }
        continue;
      }

      // ===== 守備：2人目カバーリング（ゴール側を埋める） =====
      if (p === cover && !cpuHasBall) {
        const tx = this.clamp(ball.x + 7.5, -P.HALF_W + 8, P.HALF_W - 7);
        const tz = this.clamp(ball.z * 0.82, -P.HALF_H + 5, P.HALF_H - 5);
        const dx = tx - p.x;
        const dz = tz - p.z;
        const d = Math.hypot(dx, dz);
        const moveSpd = d > 1.0 ? Math.min(maxSpd * 1.08, d * 2.8) : 0;
        this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball);
        continue;
      }

      // ===== オフ・ザ・ボール（攻守） =====
      let tx = p.baseX;
      let tz = p.baseZ;

      if (cpuHasBall) {
        if (p.role === 'cf') {
          tx = Math.max(-P.HALF_W + 7, Math.min(homeLineX - 4.0, ball.x - 16));
          tz = p.baseZ + ball.z * 0.12;
        } else if (p.role === 'lw') {
          tx = Math.max(-P.HALF_W + 9, Math.min(homeLineX - 2.0, ball.x - 12));
          tz = Math.max(14, p.baseZ);
        } else if (p.role === 'rw') {
          tx = Math.max(-P.HALF_W + 9, Math.min(homeLineX - 2.0, ball.x - 12));
          tz = Math.min(-14, p.baseZ);
        } else if (p.role === 'cm') {
          const open = this.findOpenSpace(p.baseX - 10, p.baseZ + ball.z * 0.2, ball, homePlayers, 8.0, 8);
          tx = open.x;
          tz = open.z;
        } else {
          tx = p.baseX - 10 + (ball.x - p.baseX) * 0.25;
          tz = p.baseZ + ball.z * 0.15;
        }
      } else {
        // CBは裏抜けホームFWをしっかり対人マーク
        if (p.role === 'cb') {
          const cbIdx = awayCBs.indexOf(p);
          const markTarget = homeAttackers[cbIdx] || homeAttackers[0];
          if (markTarget) {
            tx = this.clamp(markTarget.x + 3.2, 3, P.HALF_W - 6);
            tz = markTarget.z * 0.85;
          } else {
            tx = this.clamp(ball.x + 12, 6, P.HALF_W - 8);
            tz = p.baseZ + ball.z * 0.22;
          }
        } else if (p.role === 'dmf') {
          tx = this.clamp(ball.x + 8, -4, P.HALF_W - 14);
          tz = p.baseZ + ball.z * 0.28;
        } else {
          tx = p.baseX + (ball.x - p.baseX) * 0.26;
          tz = p.baseZ + ball.z * 0.22;
        }
      }

      const sep = this.getSeparation(p, awayPlayers, 7.2, 5.2);
      tx = this.clamp(tx + sep.x, -P.HALF_W + 4, P.HALF_W - 4);
      tz = this.clamp(tz + sep.z, -P.HALF_H + 3, P.HALF_H - 3);

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.1 ? Math.min(maxSpd * (cpuHasBall ? 1.08 : 1.02), d * 2.7) : 0;
      this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball);
    }
  }
};
