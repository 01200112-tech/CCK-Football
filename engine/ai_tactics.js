// =========================================================
// engine/ai_tactics.js（CMF守備参加強化＆CB・SBライン押し上げ版）
// ・ホーム守備時のCMF/LMF/RMFが中盤に戻ってパスコース遮断＆積極プレス
// ・ホーム守備時のCB/SBが自陣ゴール前で引きこもらないようにラインを押し上げ
// ・相手AIの「パス回しすぎ」を解消（ドリブルで仕掛けるように変更）
// ・特殊スキル連動：パワータックル / マグネットフィート / モメンタムドリブル
// =========================================================

window.AITactics = {
  clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  },

  dist(ax, az, bx, bz) {
    return Math.hypot(bx - ax, bz - az);
  },

  hasSkill(player, skillName) {
    if (!player || !Array.isArray(player.skills)) return false;
    if (player.skills.includes(skillName)) return true;
    if (skillName === 'bullet_head' && player.skills.includes('aerial_king')) return true;
    if (skillName === 'edge_cross' && player.skills.includes('pinpoint_cross')) return true;
    return false;
  },

  countNearbyOpponents(p, opponents, radius = 6.5) {
    let count = 0;
    for (let i = 0; i < opponents.length; i++) {
      const o = opponents[i];
      if (o.role === 'gk') continue;
      if (Math.hypot(o.x - p.x, o.z - p.z) < radius) count++;
    }
    return count;
  },

  isInOpponentPenaltyBox(p) {
    const P = window.PITCH_CONST;
    const inZ = Math.abs(p.z) <= 22.0;
    if (p.team === 'home') {
      return p.x >= P.HALF_W - 19.5 && inZ;
    }
    return p.x <= -P.HALF_W + 19.5 && inZ;
  },

  getEffectiveDribbleShield(owner, allOpponents) {
    let shield = (owner && owner.phys && owner.phys.dribbleShield) ? owner.phys.dribbleShield : 1.0;
    if (this.hasSkill(owner, 'momentum_dribble') && this.isInOpponentPenaltyBox(owner)) {
      shield *= 1.45;
    }
    if (this.hasSkill(owner, 'magnet_feet') && Array.isArray(allOpponents)) {
      const nearby = this.countNearbyOpponents(owner, allOpponents, 7.0);
      if (nearby >= 1) {
        shield *= 1 + Math.min(3, nearby) * 0.28;
      }
    }
    return shield;
  },

  applyStealKnockback(attacker, victim) {
    if (!victim) return;
    const isPower = this.hasSkill(attacker, 'power_tackle');
    const dx = victim.x - attacker.x;
    const dz = victim.z - attacker.z;
    const d = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / d;
    const nz = dz / d;

    const pushSpd = isPower ? 16.5 : 7.8;
    victim.fallTimer = isPower ? 0.95 : 0.50;
    victim.stealCooldown = isPower ? 1.55 : 1.15;
    victim.knockVx = nx * pushSpd;
    victim.knockVz = nz * pushSpd;
    victim.vx = victim.knockVx;
    victim.vz = victim.knockVz;
  },

  getRoadmapBoost() {
    if (!window.GameData || !window.GameData.save) return 1.0;
    if (window.GameData.save.matchMode !== 'roadmap') return 1.0;
    const stage = window.GameData.save.roadmapActiveStage || 1;
    if (typeof window.GameData.getRoadmapAiBoost === 'function') {
      return window.GameData.getRoadmapAiBoost(stage);
    }
    return 1.0;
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

  getPassLaneMinDist(ax, az, bx, bz, opponents) {
    const abx = bx - ax;
    const abz = bz - az;
    const abLenSq = abx * abx + abz * abz;
    if (abLenSq < 0.01) return 999;

    let minDist = Infinity;
    for (let i = 0; i < opponents.length; i++) {
      const o = opponents[i];
      if (o.role === 'gk') continue;
      const t = this.clamp(((o.x - ax) * abx + (o.z - az) * abz) / abLenSq, 0.1, 0.9);
      const px = ax + abx * t;
      const pz = az + abz * t;
      const d = Math.hypot(o.x - px, o.z - pz);
      if (d < minDist) minDist = d;
    }
    return minDist;
  },

  getOpponentDefensiveLineX(opponents, attackDir) {
    const defs = opponents.filter(o =>
      ['cb', 'lb', 'rb', 'lsb', 'rsb'].includes(o.role)
    );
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

  // オフサイドライン算出用（フィールドプレーヤーで最も自陣寄りの選手＝最後尾DF）
  getSecondLastOpponentX(opponents, attackDir) {
    const xs = opponents.map(o => o.x).sort((a, b) => attackDir === 1 ? (b - a) : (a - b));
    return xs.length >= 2 ? xs[1] : (xs[0] || attackDir * 28);
  },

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

  updateGoalkeeper(p, ball, isHome, dt) {
    const P = window.PITCH_CONST;
    const goalX = isHome ? -P.HALF_W : P.HALF_W;
    const lineX = isHome ? (-P.HALF_W + 2.2) : (P.HALF_W - 2.2);
    const boost = !isHome ? this.getRoadmapBoost() : 1.0;
    const maxSpd = (p.phys ? p.phys.maxSpeed : 7.6) * (isHome ? 1.0 : Math.min(1.12, 1.0 + (boost - 1.0) * 0.5));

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
      else if (isCloseRange) targetZ = ball.z * (isHome ? 0.38 : Math.min(0.62, 0.38 + (boost - 1.0) * 0.5));
      else targetZ = predZ * 0.68;
    }

    targetZ = this.clamp(targetZ, -P.GOAL_W * 0.44, P.GOAL_W * 0.44);

    const dx = lineX - p.x;
    const dz = targetZ - p.z;
    const zReact = (isLongRange ? 3.2 : (isCloseRange ? 1.4 : 2.3)) * (isHome ? 1.0 : boost);
    const spdMult = isLongRange ? 0.88 : (isCloseRange ? 0.58 : 0.74);

    const vx = this.clamp(dx * 3.0, -maxSpd, maxSpd);
    const vz = this.clamp(dz * zReact, -maxSpd * spdMult, maxSpd * spdMult);
    this.steerPlayer(p, vx, vz, dt, ball);
  },

  steerPlayer(p, targetVx, targetVz, dt, ball = null, allOpponents = null) {
    const P = window.PITCH_CONST;
    if (p.slideCooldown > 0) p.slideCooldown = Math.max(0, p.slideCooldown - dt);
    if (p.stealCooldown > 0) p.stealCooldown = Math.max(0, p.stealCooldown - dt);
    if (p.headerTimer > 0) p.headerTimer = Math.max(0, p.headerTimer - dt);

    if (p.fallTimer > 0) {
      p.fallTimer = Math.max(0, p.fallTimer - dt);
      p.x += (p.knockVx || 0) * dt;
      p.z += (p.knockVz || 0) * dt;
      p.knockVx = (p.knockVx || 0) * Math.pow(0.08, dt);
      p.knockVz = (p.knockVz || 0) * Math.pow(0.08, dt);
      p.vx = p.knockVx;
      p.vz = p.knockVz;
      p.x = this.clamp(p.x, -P.HALF_W + 0.8, P.HALF_W - 0.8);
      p.z = this.clamp(p.z, -P.HALF_H + 0.8, P.HALF_H - 0.8);
      return;
    }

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

      const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
      const defBonus = Math.max(0, defScale - 1.0);
      const ownerShield = (ball && ball.owner)
        ? this.getEffectiveDribbleShield(ball.owner, allOpponents)
        : 1.0;
      const slideStealRange = (1.18 + defBonus * 1.15) / Math.max(0.78, ownerShield);

      if (ball && ball.owner && ball.owner.team !== p.team) {
        const d = Math.hypot(ball.x - p.x, ball.z - p.z);
        const od = Math.hypot(ball.owner.x - p.x, ball.owner.z - p.z);
        if (d < slideStealRange || od < 1.12 / Math.max(0.85, ownerShield)) {
          const prevOwner = ball.owner;
          this.applyStealKnockback(p, prevOwner);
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
          p.slideCooldown = Math.max(0.7, 1.5 - defBonus * 0.7);
          p.slideWonBall = false;
        } else {
          p.slideRecoveryTimer = Math.max(0.75, 1.25 - defBonus * 0.4);
        }
      }
    } else {
      const accel = p.phys ? p.phys.accelRate : 13.5;
      const hasBallNow = ball && ball.owner === p;
      const isMomentum = hasBallNow && this.hasSkill(p, 'momentum_dribble') && this.isInOpponentPenaltyBox(p);
      const dribbleAccelMult = isMomentum ? 1.55 : (hasBallNow ? 1.18 : 1.0);
      const lerp = Math.min(1, accel * dribbleAccelMult * dt);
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
  // ホームチーム（★CMF守備参加強化＆CB/SBライン押し上げ）
  // ---------------------------------------------------------
  updateHomeAI(homePlayers, awayPlayers, activePlayer, ball, dt) {
    const P = window.PITCH_CONST;
    const owner = ball.owner;
    const hasBallTeam = (owner && owner.team === 'home') || (!owner && ball.lastKicker && ball.lastKicker.team === 'home');
    const oppLineX = this.getOpponentDefensiveLineX(awayPlayers, 1);

    const nonGkHome = homePlayers.filter(p => p.role !== 'gk' && p !== activePlayer);
    const pressHelper = !hasBallTeam ? this.getClosestPlayer(nonGkHome, ball.x, ball.z) : null;

    // マーク対象となる相手攻撃陣を抽出
    const awayAttackers = awayPlayers
      .filter(a => ['cf', 'lw', 'lwg', 'rw', 'rwg', 'omf', 'amf'].includes(a.role))
      .sort((a, b) => a.z - b.z);
    const homeCBs = homePlayers.filter(h => h.role === 'cb').sort((a, b) => a.z - b.z);
    const awayLeftWing = awayPlayers.find(a => a.role === 'lw' || a.role === 'lwg' || a.role === 'lmf');
    const awayRightWing = awayPlayers.find(a => a.role === 'rw' || a.role === 'rwg' || a.role === 'rmf');

    for (let i = 0; i < homePlayers.length; i++) {
      const p = homePlayers[i];
      if (p === activePlayer) continue;
      p.isMatchUp = false;

      if (p.role === 'gk') {
        if (ball.owner === p) {
          this.steerPlayer(p, 0, 0, dt, ball, awayPlayers);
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
        const d = Math.max(0.1, Math.hypot(dx, dz));
        this.steerPlayer(p, (dx / d) * maxSpd * 1.15, (dz / d) * maxSpd * 1.15, dt, ball, awayPlayers);
        continue;
      }

      let tx = p.baseX;
      let tz = p.baseZ;
      let runMult = hasBallTeam ? 1.08 : 1.04;
      const r = p.role;

      if (hasBallTeam) {
        const carrier = owner || ball;

        if (r === 'cf') {
          const wantsRun = (carrier.x > -10);
          tx = wantsRun ? Math.min(P.HALF_W - 6, oppLineX + 5.5) : Math.max(p.baseX + 12, oppLineX - 2.0);
          tz = p.baseZ + ball.z * 0.14;
          runMult = wantsRun ? 1.18 : 1.08;
        } else if (r === 'lw' || r === 'lwg') {
          const ballNearLeft = ball.z < -8;
          tx = ballNearLeft
            ? Math.min(P.HALF_W - 9, Math.max(ball.x + 12, oppLineX - 1.0))
            : Math.min(P.HALF_W - 7, oppLineX + 4.0);
          tz = ballNearLeft ? -P.HALF_H + 8 : Math.min(-12, p.baseZ);
          runMult = 1.15;
        } else if (r === 'rw' || r === 'rwg') {
          const ballNearRight = ball.z > 8;
          tx = ballNearRight
            ? Math.min(P.HALF_W - 9, Math.max(ball.x + 12, oppLineX - 1.0))
            : Math.min(P.HALF_W - 7, oppLineX + 4.0);
          tz = ballNearRight ? P.HALF_H - 8 : Math.max(12, p.baseZ);
          runMult = 1.15;
        } else if (r === 'omf' || r === 'amf') {
          const anchorX = Math.min(P.HALF_W - 10, Math.max(p.baseX + 14, oppLineX - 4.5));
          const anchorZ = ball.z * 0.35;
          const open = this.findOpenSpace(anchorX, anchorZ, ball, awayPlayers, 7.5, 8);
          tx = open.x;
          tz = open.z;
          runMult = 1.16;
        } else if (r === 'cm' || r === 'cmf' || r === 'lmf' || r === 'rmf') {
          const anchorX = Math.max(p.baseX + 8, Math.min(P.HALF_W - 15, ball.x + 9));
          const anchorZ = p.baseZ + (ball.z - p.baseZ) * 0.25;
          const open = this.findOpenSpace(anchorX, anchorZ, ball, awayPlayers, 8.5, 8);
          tx = open.x;
          tz = open.z;
          runMult = 1.10;
        } else if (r === 'dmf') {
          const anchorX = Math.max(-P.HALF_W + 16, Math.min(P.HALF_W - 22, ball.x - 4));
          const anchorZ = p.baseZ + ball.z * 0.22;
          const open = this.findOpenSpace(anchorX, anchorZ, ball, awayPlayers, 6.5, 6);
          tx = open.x;
          tz = open.z;
          runMult = 1.04;
        } else if (r === 'lb' || r === 'lsb' || r === 'rb' || r === 'rsb') {
          const isLeft = (r === 'lb' || r === 'lsb');
          const isBallSide = isLeft ? (ball.z <= 4) : (ball.z >= -4);
          if (isBallSide) {
            tx = Math.min(P.HALF_W - 16, Math.max(p.baseX + 18, ball.x + 6));
            tz = isLeft ? Math.min(-18, p.baseZ - 2) : Math.max(18, p.baseZ + 2);
            runMult = 1.12;
          } else {
            tx = Math.min(2, Math.max(p.baseX + 6, ball.x - 10));
            tz = isLeft ? -13 : 13;
            runMult = 1.02;
          }
        } else {
          tx = Math.max(p.baseX, Math.min(-2, ball.x - 16));
          tz = p.baseZ;
        }
      } else {
        // ===== ★守備時：ボール位置に合わせてラインを押し上げ＆しっかりマーク =====
        const lineFloor = Math.max(-P.HALF_W + 10, ball.x - 22);
        const distToBall = Math.hypot(ball.x - p.x, ball.z - p.z);

        if (p === pressHelper && distToBall < 14) {
          tx = ball.x - 1.5;
          tz = ball.z;
          runMult = 1.14;
        } else if (r === 'cb') {
          const cbIdx = homeCBs.indexOf(p);
          const markTarget = awayAttackers[cbIdx] || awayAttackers[0];
          if (markTarget) {
            // ゴール前に引きこもらず、lineFloorより下がりすぎないように相手FWをマーク
            tx = this.clamp(markTarget.x - 3.0, lineFloor, -2);
            tz = markTarget.z * 0.85;
          } else {
            tx = this.clamp(ball.x - 14, lineFloor, -4);
            tz = p.baseZ + ball.z * 0.25;
          }
          runMult = 1.15;
        } else if (r === 'lb' || r === 'lsb') {
          // 相手右ウイング（ホームから見て左サイド）の裏をケアしつつライン連動
          if (awayRightWing) {
            tx = this.clamp(Math.min(awayRightWing.x - 2.8, ball.x - 6), lineFloor, -2);
            tz = this.clamp(awayRightWing.z * 0.9, -P.HALF_H + 4, -8);
          } else {
            tx = this.clamp(ball.x - 12, lineFloor, -4);
            tz = p.baseZ + ball.z * 0.24;
          }
          runMult = 1.12;
        } else if (r === 'rb' || r === 'rsb') {
          // 相手左ウイング（ホームから見て右サイド）の裏をケアしつつライン連動
          if (awayLeftWing) {
            tx = this.clamp(Math.min(awayLeftWing.x - 2.8, ball.x - 6), lineFloor, -2);
            tz = this.clamp(awayLeftWing.z * 0.9, 8, P.HALF_H - 4);
          } else {
            tx = this.clamp(ball.x - 12, lineFloor, -4);
            tz = p.baseZ + ball.z * 0.24;
          }
          runMult = 1.12;
        } else if (r === 'dmf') {
          // バイタルエリアを埋めて中央パスコースを遮断
          tx = Math.max(-P.HALF_W + 14, Math.min(-2, ball.x - 6));
          tz = ball.z * 0.45;
          runMult = 1.10;
        } else if (r === 'cm' || r === 'cmf' || r === 'lmf' || r === 'rmf') {
          // ★CMF/LMF/RMFの守備参加を大幅強化：自陣へしっかり戻り、ボール保持者に寄せてパスコースを遮断
          if (distToBall < 11) {
            tx = ball.x - 2.2;
            tz = ball.z;
            runMult = 1.16;
          } else {
            tx = this.clamp(ball.x - 4.5, -P.HALF_W + 14, 14);
            tz = p.baseZ * 0.52 + ball.z * 0.48;
            runMult = 1.14;
          }
        } else {
          tx = Math.max(-P.HALF_W + 18, p.baseX + (ball.x - p.baseX) * 0.28);
          tz = p.baseZ + ball.z * 0.20;
        }
      }

      const sep = this.getSeparation(p, homePlayers, 6.8, 4.8);
      tx = this.clamp(tx + sep.x, -P.HALF_W + 4, P.HALF_W - 4);
      tz = this.clamp(tz + sep.z, -P.HALF_H + 3, P.HALF_H - 3);

      const dx = tx - p.x;
      const dz = tz - p.z;
      const d = Math.hypot(dx, dz);
      const moveSpd = d > 1.0 ? Math.min(maxSpd * runMult, d * 2.9) : 0;
      const vx = d > 0.2 ? (dx / d) * moveSpd : 0;
      const vz = d > 0.2 ? (dz / d) * moveSpd : 0;
      this.steerPlayer(p, vx, vz, dt, ball, awayPlayers);
    }
  },

  // ---------------------------------------------------------
  // アウェイCPU（★パス回しすぎを解消し、ドリブルで仕掛けるように変更）
  // ---------------------------------------------------------
  chooseBestCPUPassTarget(carrier, awayPlayers, homePlayers) {
    let bestMate = null;
    let bestScore = -Infinity;

    for (let i = 0; i < awayPlayers.length; i++) {
      const m = awayPlayers[i];
      if (m === carrier || m.role === 'gk') continue;
      const d = Math.hypot(m.x - carrier.x, m.z - carrier.z);
      if (d < 4 || d > 52) continue;

      const advance = carrier.x - m.x;
      const openSpace = this.getNearestOpponentDist(m.x, m.z, homePlayers);
      const laneClear = this.getPassLaneMinDist(carrier.x, carrier.z, m.x, m.z, homePlayers);
      const lanePenalty = laneClear < 2.6 ? -18 : (laneClear < 4.5 ? -6 : 4);

      const score = advance * 0.72 + openSpace * 1.45 + lanePenalty - Math.abs(d - 18) * 0.16;

      if (score > bestScore) {
        bestScore = score;
        bestMate = m;
      }
    }
    return bestMate;
  },

  updateAwayCPU(awayPlayers, homePlayers, ball, dt) {
    const P = window.PITCH_CONST;
    const boost = this.getRoadmapBoost();
    const cpuHasBall = ball.owner && ball.owner.team === 'away';
    const homeLineX = this.getOpponentDefensiveLineX(homePlayers, -1);

    const fieldAway = awayPlayers.filter(p => p.role !== 'gk');
    const chaser = !cpuHasBall ? this.getClosestPlayer(fieldAway, ball.x, ball.z) : null;
    const cover = !cpuHasBall ? this.getClosestPlayer(fieldAway, ball.x, ball.z, chaser) : null;

    const homeAttackers = homePlayers
      .filter(h => ['cf', 'lw', 'lwg', 'rw', 'rwg', 'omf', 'amf'].includes(h.role))
      .sort((a, b) => a.z - b.z);
    const awayCBs = awayPlayers.filter(a => a.role === 'cb').sort((a, b) => a.z - b.z);

    for (let i = 0; i < awayPlayers.length; i++) {
      const p = awayPlayers[i];
      const maxSpd = (p.phys ? p.phys.maxSpeed : 7.8) * boost;
      const dribbleSpd = ((p.phys && p.phys.dribbleSpeed) ? p.phys.dribbleSpeed : maxSpd) * boost;
      const passAcc = Math.min(1.0, ((p.phys && p.phys.passAccuracy) ? p.phys.passAccuracy : 0.92) + 0.04);
      p.isMatchUp = false;

      if (p.role === 'gk') {
        if (ball.owner === p) {
          p.aiThinkTimer -= dt;
          if (p.aiThinkTimer <= 0) {
            p.aiThinkTimer = 0.65;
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

      if (ball.owner === p) {
        const goalDist = Math.hypot(-P.HALF_W - p.x, -p.z);

        // 1. ゴール前ならシュート
        if (goalDist < 28) {
          ball.lastKicker = p;
          const cornerSign = (p.z > 2) ? -1 : (p.z < -2 ? 1 : (Math.random() < 0.5 ? -1 : 1));
          const targetZ = cornerSign * P.GOAL_W * (0.37 + Math.random() * 0.10);
          const isLow = this.hasSkill(p, 'low_screamer');
          const shotSpd = (isLow ? 50 : (goalDist < 15 ? 44 : 42)) * Math.min(1.12, boost);
          window.PhysicsEngine.kickBall(ball, p, -P.HALF_W, targetZ, {
            speed: shotSpd,
            loftY: isLow ? 0.18 : (goalDist < 15 ? 1.1 : 1.7),
            curve: this.hasSkill(p, 'blitz_curve') ? cornerSign * -0.95 : cornerSign * -0.32,
            topSpin: this.hasSkill(p, 'blitz_curve') ? 0.95 : 0.1,
            lowScreamer: isLow
          });
          if (window.SoundFX) window.SoundFX.playKick(0.95);
          continue;
        }

        // 2. ★パス回しすぎを解消：敵がすぐ近く(3.8m以内)まで詰めてきた時だけパスを検討
        const nearestOpp = this.getNearestOpponentDist(p.x, p.z, homePlayers);
        p.aiThinkTimer -= dt;
        const mustEscape = nearestOpp < 3.8;
        const occasionalPass = (p.aiThinkTimer <= 0 && nearestOpp < 6.5 && Math.random() < 0.35);

        if (mustEscape || occasionalPass) {
          p.aiThinkTimer = 1.25 + Math.random() * 0.75; // クールダウンを長めにして連続パスを抑制
          const mate = this.chooseBestCPUPassTarget(p, awayPlayers, homePlayers);
          if (mate) {
            const dist = Math.hypot(mate.x - p.x, mate.z - p.z);
            ball.lastKicker = p;
            const spread = Math.max(0, (1.0 - passAcc) * 3.0);
            const jitterX = (Math.random() - 0.5) * spread * 2;
            const jitterZ = (Math.random() - 0.5) * spread * 2;

            if (dist > 20 || (Math.abs(p.z) > 15 && p.x < 10)) {
              const g = (window.PHYSICS_CONST && window.PHYSICS_CONST.GRAVITY) ? window.PHYSICS_CONST.GRAVITY : 13.2;
              const isEdge = this.hasSkill(p, 'edge_cross');
              const loftY = isEdge ? 4.8 : (4.4 + Math.random() * 2.0);
              const flightTime = Math.max(0.50, (2 * loftY) / g);
              const tx = mate.x + mate.vx * Math.min(0.45, flightTime * 0.4) + jitterX;
              const tz = mate.z + mate.vz * Math.min(0.45, flightTime * 0.4) + jitterZ;
              const spd = this.clamp((Math.hypot(tx - p.x, tz - p.z) / flightTime) * 0.96, 16, 40);
              window.PhysicsEngine.kickBall(ball, p, tx, tz, { speed: spd, loftY, topSpin: isEdge ? 1.45 : 0 });
              if (window.SoundFX) window.SoundFX.playKick(0.85);
            } else {
              window.PhysicsEngine.kickBall(ball, p, mate.x + mate.vx * 0.32 + jitterX, mate.z + mate.vz * 0.32 + jitterZ, { speed: 32, loftY: 0.3 });
              if (window.SoundFX) window.SoundFX.playKick(0.72);
            }
            continue;
          }
        }

        // 3. 基本はドリブルでゴール方向へ仕掛ける
        const closestDef = this.getClosestPlayer(homePlayers.filter(h => h.role !== 'gk'), p.x, p.z);
        let dx = -P.HALF_W - p.x;
        let dz = (0 - p.z) * 0.32;
        if (closestDef) {
          const defDist = Math.hypot(closestDef.x - p.x, closestDef.z - p.z);
          if (defDist < 8.5 && closestDef.x < p.x) {
            const evadeSign = (p.z >= closestDef.z) ? 1 : -1;
            dz += evadeSign * 14.0;
          }
        }
        const d = Math.max(0.1, Math.hypot(dx, dz));
        const isMomentum = this.hasSkill(p, 'momentum_dribble') && this.isInOpponentPenaltyBox(p);
        const dribbleMult = isMomentum ? 1.24 : (nearestOpp > 6.5 ? 1.12 : 1.00);
        this.steerPlayer(p, (dx / d) * dribbleSpd * dribbleMult, (dz / d) * dribbleSpd * dribbleMult, dt, ball, homePlayers);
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
          this.steerPlayer(p, (coverX / cd) * maxSpd * 0.92, (coverZ / cd) * maxSpd * 0.92, dt, ball, homePlayers);
        } else {
          this.steerPlayer(p, (dx / d) * maxSpd * 1.16, (dz / d) * maxSpd * 1.16, dt, ball, homePlayers);
        }

        const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
        const ownerShield = (ball.owner)
          ? this.getEffectiveDribbleShield(ball.owner, awayPlayers)
          : 1.0;
        const canSteal = !(p.stealCooldown > 0) && ball.owner && ball.owner.team === 'home' && !(ball.owner.slideTimer > 0);
        const stealRange = ((p.isMatchUp ? 1.42 : 1.18) * (0.9 + Math.max(0, defScale - 1.0) * 0.45)) / Math.max(0.78, ownerShield);
        const oDist = ball.owner ? Math.hypot(ball.owner.x - p.x, ball.owner.z - p.z) : 999;
        const bodyStealRange = 1.16 / Math.max(0.82, ownerShield);

        if (canSteal && (d < stealRange || oDist < bodyStealRange)) {
          this.applyStealKnockback(p, ball.owner);
          ball.owner = p;
          ball.vx = 0;
          ball.vy = 0;
          ball.vz = 0;
        }
        continue;
      }

      if (p === cover && !cpuHasBall) {
        const tx = this.clamp(ball.x + 8.5, -P.HALF_W + 8, P.HALF_W - 7);
        const tz = this.clamp(ball.z * 0.65, -P.HALF_H + 5, P.HALF_H - 5);
        const dx = tx - p.x;
        const dz = tz - p.z;
        const d = Math.hypot(dx, dz);
        const moveSpd = d > 1.0 ? Math.min(maxSpd * 1.08, d * 2.8) : 0;
        this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball, homePlayers);
        continue;
      }

      let tx = p.baseX;
      let tz = p.baseZ;
      const r = p.role;

      if (cpuHasBall) {
        if (r === 'cf') {
          tx = Math.max(-P.HALF_W + 7, Math.min(homeLineX - 4.0, ball.x - 16));
          tz = p.baseZ + ball.z * 0.12;
        } else if (r === 'lw' || r === 'lwg') {
          tx = Math.max(-P.HALF_W + 9, Math.min(homeLineX - 2.0, ball.x - 12));
          tz = Math.max(14, p.baseZ);
        } else if (r === 'rw' || r === 'rwg') {
          tx = Math.max(-P.HALF_W + 9, Math.min(homeLineX - 2.0, ball.x - 12));
          tz = Math.min(-14, p.baseZ);
        } else if (r === 'omf' || r === 'amf') {
          const open = this.findOpenSpace(homeLineX + 4.0, ball.z * 0.35, ball, homePlayers, 7.5, 8);
          tx = open.x;
          tz = open.z;
        } else if (r === 'cm' || r === 'cmf' || r === 'lmf' || r === 'rmf') {
          const open = this.findOpenSpace(p.baseX - 10, p.baseZ + ball.z * 0.2, ball, homePlayers, 8.0, 8);
          tx = open.x;
          tz = open.z;
        } else {
          tx = p.baseX - 10 + (ball.x - p.baseX) * 0.25;
          tz = p.baseZ + ball.z * 0.15;
        }
      } else {
        if (r === 'cb') {
          const cbIdx = awayCBs.indexOf(p);
          const markTarget = homeAttackers[cbIdx] || homeAttackers[0];
          if (markTarget) {
            tx = this.clamp(markTarget.x + 3.2, 3, P.HALF_W - 6);
            tz = markTarget.z * 0.85;
          } else {
            tx = this.clamp(ball.x + 12, 6, P.HALF_W - 8);
            tz = p.baseZ + ball.z * 0.22;
          }
        } else if (r === 'dmf') {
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
      this.steerPlayer(p, d > 0.2 ? (dx / d) * moveSpd : 0, d > 0.2 ? (dz / d) * moveSpd : 0, dt, ball, homePlayers);
    }
  }
};
