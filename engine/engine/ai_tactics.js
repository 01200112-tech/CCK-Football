// =========================================================
// engine/ai_tactics.js  [Part 1/3]
// プロ仕様 戦術AIエンジン
// ・滑らかな加速/減速ステアリング
// ・スライディングタックル移動＆ボール奪取判定
// ・GK専用AI（角度を切るポジショニング＆1対1飛び出し）
// =========================================================

window.AITactics = {
  // 選手の移動ステアリング（加速力とスライディング状態を考慮）
  steerPlayer(p, targetVx, targetVz, dt, ball, onStealCallback) {
    const P = window.PITCH_CONST;

    // スライディング中の処理
    if (p.slideTimer > 0) {
      p.slideTimer -= dt;
      const ratio = Math.max(0, p.slideTimer / 0.34);
      p.vx = p.slideVx * ratio;
      p.vz = p.slideVz * ratio;
      p.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, p.x + p.vx * dt));
      p.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, p.z + p.vz * dt));

      // スライディング奪取判定
      if (ball && Math.hypot(p.x - ball.x, p.z - ball.z) < 2.25 && ball.y < 1.25) {
        if (!ball.owner || ball.owner.team !== p.team) {
          ball.owner = p;
          ball.vx = 0; ball.vy = 0; ball.vz = 0;
          if (onStealCallback) onStealCallback(p, 'slide');
        }
      }
      return;
    }

    // 選手の加速能力(accelRate)に応じた滑らかな速度変化
    const accel = p.phys ? p.phys.accelRate : 12.0;
    const blend = Math.min(1, accel * dt);
    p.vx += (targetVx - p.vx) * blend;
    p.vz += (targetVz - p.vz) * blend;

    const spd = Math.hypot(p.vx, p.vz);
    if (spd > 0.25) {
      p.facingX = p.vx / spd;
      p.facingZ = p.vz / spd;
      p.runCycle += spd * dt * 2.15;
    }

    p.x = Math.max(-P.HALF_W + 0.8, Math.min(P.HALF_W - 0.8, p.x + p.vx * dt));
    p.z = Math.max(-P.HALF_H + 0.8, Math.min(P.HALF_H - 0.8, p.z + p.vz * dt));
  },

  // 指定座標(tx, tz)に向かって移動するヘルパー
  moveToward(p, tx, tz, speedMult, dt, ball, onStealCallback) {
    const maxSpd = p.phys ? p.phys.maxSpeed : 9.0;
    const dx = tx - p.x;
    const dz = tz - p.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.35) {
      const spd = maxSpd * speedMult;
      this.steerPlayer(p, (dx / dist) * spd, (dz / dist) * spd, dt, ball, onStealCallback);
    } else {
      this.steerPlayer(p, 0, 0, dt, ball, onStealCallback);
    }
  },

  // 座標から一番近い選手を返す
  getClosestPlayer(list, x, z) {
    let best = list[0] || null;
    let bestD = Infinity;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  },

  // GK専用AI（シュートコースを切るポジショニング＋1対1飛び出し）
  updateGK(gk, ball, dt) {
    const P = window.PITCH_CONST;
    const isHome = gk.team === 'home';
    const goalX = isHome ? -P.HALF_W : P.HALF_W;
    const dir = isHome ? 1 : -1;

    const halfGW = P.GOAL_W / 2 - 0.55;
    const targetZ = Math.max(-halfGW, Math.min(halfGW, ball.z * 0.88));

    // 1対1の判定（相手がペナルティエリア付近まで侵入してきたら飛び出してコースを消す）
    const oppHasBall = ball.owner && ball.owner.team !== gk.team;
    const distToGoal = Math.abs(ball.x - goalX);
    const oneOnOne = oppHasBall && distToGoal < 19 && Math.abs(ball.z) < 13;

    const targetX = oneOnOne
      ? goalX + dir * Math.min(7.5, distToGoal * 0.48)
      : goalX + dir * 2.3;

    this.moveToward(gk, targetX, targetZ, oneOnOne ? 1.05 : 0.92, dt, ball);
  }

// =========================================================
// engine/ai_tactics.js  [Part 2/3]
// 自チーム（HOME）戦術AI：ショートカウンター
// ・ボール保持時は前線が裏へ全力スプリント
// ・中盤が斜め前/後ろにパスコース（三角形）を作る
// ・非保持時は戦術ラインを保ちつつボールへアプローチ
// ※Part 1/3 の一番下にそのまま貼り付けてOK
// =========================================================

window.AITactics.updateHomeAI = function (homePlayers, awayPlayers, activePlayer, ball, dt, onStealCallback) {
  const homeAttacking = ball.owner && ball.owner.team === 'home';
  const carrier = ball.owner || ball;

  // 味方の中でボールに一番近い選手（自動カーソル外でもカバーに走る）
  const fieldPlayers = homePlayers.filter(p => p.role !== 'gk');
  const closestToBall = this.getClosestPlayer(fieldPlayers, ball.x, ball.z);

  for (let i = 0; i < homePlayers.length; i++) {
    const p = homePlayers[i];
    if (p === activePlayer) continue; // プレイヤー操作中はAIスキップ

    if (p.role === 'gk') {
      this.updateGK(p, ball, dt);
      continue;
    }

    // 1. ルーズボール時：一番近い味方が全力で回収に走る
    if (!ball.owner && p === closestToBall) {
      this.moveToward(p, ball.x, ball.z, 1.02, dt, ball, onStealCallback);
      continue;
    }

    // 2. 戦術フォーメーションから目標座標を算出
    const target = window.FORMATION_UTILS.computeTacticalTarget({
      baseX: p.baseX,
      baseZ: p.baseZ,
      role: p.role,
      team: 'home',
      ballX: ball.x,
      ballZ: ball.z,
      isAttacking: homeAttacking,
      carrierX: carrier.x,
      carrierZ: carrier.z,
      styleId: window.MATCH_CONFIG.homeStyle,
      levelId: window.MATCH_CONFIG.homeLevel
    });

    // 3. 役割ごとのスピード補正
    let speedMult = 0.88;
    if (homeAttacking) {
      // ショートカウンター時は前線と中盤の上がりを高速化
      const behavior = window.ROLE_BEHAVIORS[p.role] || { attackRun: 0.5 };
      if (behavior.attackRun >= 0.8) speedMult = 1.02; // 裏抜け全力スプリント
      else if (behavior.supportWeight >= 0.8) speedMult = 0.94;
    } else {
      // 守備時：ボールに近い選手はプレス意識高め
      const distBall = Math.hypot(p.x - ball.x, p.z - ball.z);
      if (distBall < 14) {
        speedMult = 0.96;
      }
    }

    this.moveToward(p, target.x, target.z, speedMult, dt, ball, onStealCallback);
  }

// =========================================================
// engine/ai_tactics.js  [Part 3/3]
// 相手CPU最強チーム（AWAY / LEGEND）戦術AI
// ・1人目猛プレス ＋ 2人目カバーシャドウ（パスコース遮断）
// ・状況判断シュート（コントロールカーブ）＆ スルーパス判断
// ※Part 2/3 の一番下にそのまま貼り付けて保存すれば完成！
// =========================================================

window.AITactics.updateAwayCPU = function (awayPlayers, homePlayers, ball, dt, onStealCallback, onShootCallback, onPassCallback) {
  const P = window.PITCH_CONST;
  const fieldCPU = awayPlayers.filter(p => p.role !== 'gk');
  const awayAttacking = ball.owner && ball.owner.team === 'away';
  const carrier = ball.owner;

  // ボールに近い順にCPUを並べる（1人目=プレス, 2人目=カバーシャドウ）
  const sortedByBall = [...fieldCPU].sort(
    (a, b) => Math.hypot(a.x - ball.x, a.z - ball.z) - Math.hypot(b.x - ball.x, b.z - ball.z)
  );
  const presser = sortedByBall[0];
  const shadowDef = sortedByBall[1];

  for (let i = 0; i < awayPlayers.length; i++) {
    const p = awayPlayers[i];
    if (p.role === 'gk') {
      this.updateGK(p, ball, dt);
      continue;
    }

    // -------------------------------------------------------
    // A. 自分がボールを持っている時（最強CPUの攻撃判断）
    // -------------------------------------------------------
    if (awayAttacking && carrier === p) {
      p.aiThinkTimer = (p.aiThinkTimer || 0) - dt;
      const goalX = -P.HALF_W; // awayは左ゴール(-X)へ攻める
      const distGoal = Math.hypot(p.x - goalX, p.z);

      if (p.aiThinkTimer <= 0) {
        p.aiThinkTimer = 0.22 + Math.random() * 0.20; // レジェンド級の判断速度

        // 1. シュートチャンス判定（28m以内なら積極的に狙う）
        if (distGoal < 28 && p.x < -18) {
          const targetZ = p.z >= 0 ? -2.75 : 2.75; // GKの逆サイドの隅を狙う
          const useCurve = Math.abs(p.z) > 6;
          if (onShootCallback) {
            onShootCallback(p, goalX, targetZ, useCurve ? (p.z > 0 ? 0.65 : -0.65) : 0);
          } else {
            window.PhysicsEngine.kickBall(ball, p, goalX, targetZ, {
              speed: p.phys ? p.phys.kickSpeed * 0.96 : 33,
              loftY: 2.2 + Math.random() * 2.4,
              curve: useCurve ? (p.z > 0 ? 0.65 : -0.65) : 0,
              topSpin: 0.45
            });
          }
          continue;
        }

        // 2. パス＆スルーパス判断（前にいてフリーな味方を探す）
        const closestHome = this.getClosestPlayer(homePlayers, p.x, p.z);
        const underPress = closestHome && Math.hypot(closestHome.x - p.x, closestHome.z - p.z) < 5.5;

        let bestMate = null;
        let bestScore = -999;
        for (let m = 0; m < fieldCPU.length; m++) {
          const mate = fieldCPU[m];
          if (mate === p) continue;
          const d = Math.hypot(mate.x - p.x, mate.z - p.z);
          if (d < 5 || d > 36) continue;
          const advance = p.x - mate.x; // 前にいるほど高評価
          const nearestDef = this.getClosestPlayer(homePlayers, mate.x, mate.z);
          const space = nearestDef ? Math.hypot(nearestDef.x - mate.x, nearestDef.z - mate.z) : 12;
          const score = advance * 0.9 + space * 1.4 - d * 0.15;
          if (score > bestScore) { bestScore = score; bestMate = mate; }
        }

        if (bestMate && (underPress || (bestScore > 12 && Math.random() < 0.68))) {
          const leadX = bestMate.x - 4.2; // スルーパス気味に前へ出す
          const leadZ = bestMate.z;
          if (onPassCallback) {
            onPassCallback(p, leadX, leadZ);
          } else {
            window.PhysicsEngine.kickBall(ball, p, leadX, leadZ, {
              speed: 25 + Math.min(10, Math.hypot(leadX - p.x, leadZ - p.z) * 0.25),
              loftY: 0.4
            });
          }
          continue;
        }
      }

      // パスもシュートもしない時はゴールへ向かって高速ドリブル
      const dirX = goalX - p.x;
      const dirZ = (0 - p.z) * 0.5;
      const len = Math.max(0.1, Math.hypot(dirX, dirZ));
      this.moveToward(p, p.x + (dirX / len) * 6, p.z + (dirZ / len) * 6, 0.96, dt, ball, onStealCallback);
      continue;
    }

    // -------------------------------------------------------
    // B. 守備時：1人目猛プレス ＋ 2人目カバーシャドウ
    // -------------------------------------------------------
    if (!awayAttacking) {
      // 1人目：ボールホルダー（またはルーズボール）へ全力プレス＆奪取
      if (p === presser) {
        this.moveToward(p, ball.x, ball.z, 1.03, dt, ball, onStealCallback);
        if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.35 && ball.y < 1.1) {
          if (!ball.owner || ball.owner.team === 'home') {
            ball.owner = p;
            ball.vx = 0; ball.vy = 0; ball.vz = 0;
            if (onStealCallback) onStealCallback(p, 'press');
          }
        }
        continue;
      }

      // 2人目：一番危険な味方（パスコース）を先読みして塞ぐ
      if (p === shadowDef && carrier && carrier.team === 'home') {
        const threat = homePlayers.find(h => h !== carrier && h.role !== 'gk' && h.x > carrier.x - 2);
        if (threat) {
          const midX = (carrier.x + threat.x) * 0.5;
          const midZ = (carrier.z + threat.z) * 0.5;
          this.moveToward(p, midX, midZ, 0.96, dt, ball, onStealCallback);
          continue;
        }
      }
    }

    // -------------------------------------------------------
    // C. それ以外のCPU：戦術フォーメーション座標へ連動移動
    // -------------------------------------------------------
    const target = window.FORMATION_UTILS.computeTacticalTarget({
      baseX: p.baseX,
      baseZ: p.baseZ,
      role: p.role,
      team: 'away',
      ballX: ball.x,
      ballZ: ball.z,
      isAttacking: awayAttacking,
      carrierX: carrier ? carrier.x : ball.x,
      carrierZ: carrier ? carrier.z : ball.z,
      styleId: window.MATCH_CONFIG.awayStyle,
      levelId: window.MATCH_CONFIG.awayLevel
    });

    this.moveToward(p, target.x, target.z, awayAttacking ? 0.96 : 0.91, dt, ball, onStealCallback);
  }
};};};
