// =========================================================
// main.js
// 全エンジン統合・入力制御・試合進行ループ（完全版）
// =========================================================

window.MATCH_CONFIG = window.MATCH_CONFIG || {
  homeFormation: '4-3-3',
  awayFormation: '4-3-3',
  homeStyle: 'short_counter',
  awayStyle: 'short_counter',
  homeLevel: 'normal',
  awayLevel: 'legend',
  matchDurationSec: 180
};

const GameApp = {
  state: 'menu', // 'menu' | 'playing' | 'goal_pause' | 'result'
  homePlayers: [],
  awayPlayers: [],
  allPlayers: [],
  activePlayer: null,
  ball: { x: 0, y: 0.22, z: 0, vx: 0, vy: 0, vz: 0, spinX: 0, spinY: 0, spinZ: 0, owner: null, inGoalNet: false, kickIgnoreTimer: 0, lastKicker: null },

  scoreHome: 0,
  scoreAway: 0,
  matchTime: 0,
  isGoldenGoal: false,
  goalPauseTimer: 0,
  lastFrameTime: 0,
  elapsedSec: 0,

  keys: {},

  init() {
    window.Renderer3D.init('game-canvas-wrap');
    window.MatchHUD.init('game-hud');
    window.GameMenu.init({
      onStartMatch: () => this.startNewMatch(),
      onReturnHome: () => {
        this.state = 'menu';
        window.MatchHUD.hide();
        window.GameMenu.showHome();
      }
    });

    this.bindInputs();
    this.setupTeams();
    this.resetKickoff('home');

    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys[code]) {
        this.keys[code] = true;
        this.onKeyTap(code);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  },

  getInputDir() {
    let x = 0, z = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA']) x -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) x += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) z -= 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) z += 1;
    const len = Math.hypot(x, z);
    if (len > 0) { x /= len; z /= len; }
    return { x, z, moving: len > 0 };
  },

  onKeyTap(code) {
    if (this.state !== 'playing' || !this.activePlayer) return;
    if (window.SoundFX) window.SoundFX.unlock();

    const p = this.activePlayer;
    const hasBall = this.ball.owner === p;

    if (code === 'Space' || code === 'KeyX') {
      if (hasBall) {
        this.doPlayerPass(p, false);
      } else {
        this.switchCursorToClosest();
      }
      return;
    }

    if (code === 'KeyC' || code === 'KeyQ') {
      if (hasBall) {
        this.doPlayerPass(p, true);
      }
      return;
    }

    if (code === 'KeyZ' || code === 'Enter') {
      if (hasBall) {
        this.doPlayerShoot(p);
      } else {
        this.doPlayerSlide(p);
      }
    }
  },

  setupTeams() {
    const fallbackForms = {
      '4-3-3': [
        { role: 'gk',  pos: 'GK',  x: -44, z:   0 },
        { role: 'lb',  pos: 'LB',  x: -30, z: -22 },
        { role: 'cb',  pos: 'CB',  x: -32, z:  -8 },
        { role: 'cb',  pos: 'CB',  x: -32, z:   8 },
        { role: 'rb',  pos: 'RB',  x: -30, z:  22 },
        { role: 'dmf', pos: 'DMF', x: -16, z:   0 },
        { role: 'cm',  pos: 'CMF', x:  -6, z: -13 },
        { role: 'cm',  pos: 'CMF', x:  -6, z:  13 },
        { role: 'lw',  pos: 'LWG', x:  12, z: -20 },
        { role: 'rw',  pos: 'RWG', x:  12, z:  20 },
        { role: 'cf',  pos: 'CF',  x:  16, z:   0 }
      ],
      '4-4-2': [
        { role: 'gk',  pos: 'GK',  x: -44, z:   0 },
        { role: 'lb',  pos: 'LB',  x: -30, z: -22 },
        { role: 'cb',  pos: 'CB',  x: -32, z:  -8 },
        { role: 'cb',  pos: 'CB',  x: -32, z:   8 },
        { role: 'rb',  pos: 'RB',  x: -30, z:  22 },
        { role: 'cm',  pos: 'LMF', x:  -8, z: -20 },
        { role: 'dmf', pos: 'CMF', x: -12, z:  -7 },
        { role: 'cm',  pos: 'CMF', x: -12, z:   7 },
        { role: 'cm',  pos: 'RMF', x:  -8, z:  20 },
        { role: 'cf',  pos: 'CF',  x:  14, z:  -8 },
        { role: 'cf',  pos: 'CF',  x:  14, z:   8 }
      ],
      '4-2-3-1': [
        { role: 'gk',  pos: 'GK',  x: -44, z:   0 },
        { role: 'lb',  pos: 'LB',  x: -30, z: -22 },
        { role: 'cb',  pos: 'CB',  x: -32, z:  -8 },
        { role: 'cb',  pos: 'CB',  x: -32, z:   8 },
        { role: 'rb',  pos: 'RB',  x: -30, z:  22 },
        { role: 'dmf', pos: 'DMF', x: -18, z:  -8 },
        { role: 'dmf', pos: 'DMF', x: -18, z:   8 },
        { role: 'lw',  pos: 'LMF', x:   0, z: -20 },
        { role: 'cm',  pos: 'AMF', x:   2, z:   0 },
        { role: 'rw',  pos: 'RMF', x:   0, z:  20 },
        { role: 'cf',  pos: 'CF',  x:  16, z:   0 }
      ]
    };

    const FORMS = window.FORMATIONS || fallbackForms;
    const homeForm = FORMS[window.MATCH_CONFIG.homeFormation] || FORMS['4-3-3'];
    const awayForm = FORMS[window.MATCH_CONFIG.awayFormation] || FORMS['4-3-3'];
    const homeRoster = (window.PLAYER_UTILS && window.PLAYER_UTILS.getDefaultTeam)
      ? window.PLAYER_UTILS.getDefaultTeam('home')
      : [];
    const awayRoster = (window.PLAYER_UTILS && window.PLAYER_UTILS.getDefaultTeam)
      ? window.PLAYER_UTILS.getDefaultTeam('away')
      : [];

    const createPlayerObj = (slot, idx, team, roster) => {
      const data = roster[idx] || {};
      const isHome = team === 'home';
      const baseX = isHome ? slot.x : -slot.x;
      const baseZ = isHome ? slot.z : -slot.z;
      const phys = (window.PLAYER_UTILS && data.id)
        ? window.PLAYER_UTILS.computePhysics(data)
        : { maxSpeed: isHome ? 9.4 : 9.6, accelRate: 13.0, kickSpeed: 33.5, curlPower: 1.15, bodyStrength: 1.0 };

      return {
        id: data.id || `${team}_${idx}`,
        name: data.name || (isHome ? `PLAYER ${idx + 1}` : `CPU ${idx + 1}`),
        role: slot.role || 'cm',
        pos: slot.pos || (slot.role || 'CM').toUpperCase(),
        team,
        height: data.height || 180,
        weight: data.weight || 75,
        phys,
        baseX,
        baseZ,
        x: baseX,
        z: baseZ,
        vx: 0,
        vz: 0,
        facingX: isHome ? 1 : -1,
        facingZ: 0,
        runCycle: 0,
        stamina: 1.0,
        slideTimer: 0,
        slideVx: 0,
        slideVz: 0,
        aiThinkTimer: 0.25
      };
    };

    this.homePlayers = homeForm.map((slot, i) => createPlayerObj(slot, i, 'home', homeRoster));
    this.awayPlayers = awayForm.map((slot, i) => createPlayerObj(slot, i, 'away', awayRoster));
    this.allPlayers = [...this.homePlayers, ...this.awayPlayers];

    window.Renderer3D.syncPlayersList(this.allPlayers);
    this.activePlayer = this.homePlayers.find(p => p.role === 'cf') || this.homePlayers[0];
  },

  resetKickoff(kickoffTeam = 'home') {
    for (let i = 0; i < this.allPlayers.length; i++) {
      const p = this.allPlayers[i];
      p.x = p.baseX * 0.85;
      p.z = p.baseZ;
      p.vx = 0;
      p.vz = 0;
      p.slideTimer = 0;
      p.facingX = p.team === 'home' ? 1 : -1;
      p.facingZ = 0;
    }

    this.ball.x = 0;
    this.ball.y = window.PITCH_CONST.BALL_R;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;
    this.ball.spinX = 0;
    this.ball.spinY = 0;
    this.ball.spinZ = 0;
    this.ball.inGoalNet = false;
    this.ball.kickIgnoreTimer = 0;

    const striker = kickoffTeam === 'home'
      ? (this.homePlayers.find(p => p.role === 'cf') || this.homePlayers[this.homePlayers.length - 1])
      : (this.awayPlayers.find(p => p.role === 'cf') || this.awayPlayers[this.awayPlayers.length - 1]);

    if (striker) {
      striker.x = kickoffTeam === 'home' ? -0.6 : 0.6;
      striker.z = 0;
      this.ball.owner = striker;
      if (kickoffTeam === 'home') this.activePlayer = striker;
    }
  },

  startNewMatch() {
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.matchTime = 0;
    this.isGoldenGoal = false;
    this.setupTeams();
    this.resetKickoff('home');
    this.state = 'playing';

    window.MatchHUD.show();
    window.MatchHUD.showBanner('KICK OFF!', 1.2, '#38bdf8');
    if (window.SoundFX) window.SoundFX.playWhistle(false);
  },

  doPlayerPass(p, isThrough) {
    const inp = this.getInputDir();
    const dirX = inp.moving ? inp.x : p.facingX;
    const dirZ = inp.moving ? inp.z : p.facingZ;

    let bestMate = null;
    let bestScore = -999;
    for (let i = 0; i < this.homePlayers.length; i++) {
      const m = this.homePlayers[i];
      if (m === p || m.role === 'gk') continue;
      const dx = m.x - p.x;
      const dz = m.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.0 || dist > 45) continue;
      const dot = (dx * dirX + dz * dirZ) / dist;
      const score = dot * 2.2 - dist * 0.025;
      if (score > bestScore) { bestScore = score; bestMate = m; }
    }

    const targetX = bestMate ? bestMate.x + (isThrough ? 7.5 : 0.5) : p.x + dirX * 16;
    const targetZ = bestMate ? bestMate.z : p.z + dirZ * 16;
    const passDist = Math.hypot(targetX - p.x, targetZ - p.z);

    window.PhysicsEngine.kickBall(this.ball, p, targetX, targetZ, {
      speed: Math.min(34, 21 + passDist * 0.35),
      loftY: isThrough ? 1.1 : 0.3
    });
    if (window.SoundFX) window.SoundFX.playKick(isThrough ? 0.72 : 0.52);

    if (bestMate) {
      this.activePlayer = bestMate;
    }
  },

  doPlayerShoot(p) {
    const P = window.PITCH_CONST;
    const inp = this.getInputDir();
    const goalX = P.HALF_W;
    let targetZ = 0;
    if (inp.z < -0.2) targetZ = -2.8;
    else if (inp.z > 0.2) targetZ = 2.8;
    else targetZ = p.z >= 0 ? -2.4 : 2.4;

    const curve = Math.abs(p.z) > 6 ? (p.z > 0 ? -0.68 : 0.68) : 0;

    window.PhysicsEngine.kickBall(this.ball, p, goalX, targetZ, {
      speed: p.phys ? p.phys.kickSpeed * 1.04 : 35,
      loftY: 2.4 + Math.random() * 1.6,
      curve,
      topSpin: 0.5
    });
    if (window.SoundFX) window.SoundFX.playKick(1.0);
  },

  doPlayerSlide(p) {
    if (p.slideTimer > 0) return;
    const inp = this.getInputDir();
    const dirX = inp.moving ? inp.x : p.facingX;
    const dirZ = inp.moving ? inp.z : p.facingZ;
    p.slideTimer = 0.34;
    p.slideVx = dirX * 15.5;
    p.slideVz = dirZ * 15.5;
  },

  switchCursorToClosest() {
    const candidates = this.homePlayers.filter(p => p.role !== 'gk');
    const closest = window.AITactics.getClosestPlayer(candidates, this.ball.x, this.ball.z);
    if (closest) this.activePlayer = closest;
  },

  updateBallAttachment() {
    const owner = this.ball.owner;
    if (!owner) return;
    const offset = 0.72;
    this.ball.x = owner.x + owner.facingX * offset;
    this.ball.z = owner.z + owner.facingZ * offset;
    this.ball.y = window.PITCH_CONST.BALL_R;
  },

  checkLooseBallPickup() {
    if (this.ball.owner || this.ball.kickIgnoreTimer > 0 || this.ball.inGoalNet) return;
    if (this.ball.y > 1.55) return;

    let closest = null;
    let bestD = 1.25;
    for (let i = 0; i < this.allPlayers.length; i++) {
      const p = this.allPlayers[i];
      const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
      if (d < bestD) { bestD = d; closest = p; }
    }
    if (closest) {
      this.ball.owner = closest;
      this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
      if (closest.team === 'home' && closest.role !== 'gk') {
        this.activePlayer = closest;
      }
    }
  },

  onGoalScored(scoringTeam) {
    if (this.state !== 'playing') return;
    if (scoringTeam === 'home') {
      this.scoreHome++;
      window.MatchHUD.showBanner('GOAL!! YOU SCORED!', 2.2, '#facc15');
    } else {
      this.scoreAway++;
      window.MatchHUD.showBanner('GOAL... CPU SCORED', 2.2, '#f87171');
    }
    if (window.SoundFX) window.SoundFX.playGoalCheer();

    if (this.isGoldenGoal) {
      this.state = 'result';
      setTimeout(() => {
        window.MatchHUD.hide();
        window.GameMenu.showResult(this.scoreHome, this.scoreAway);
      }, 1800);
      return;
    }

    this.state = 'goal_pause';
    this.goalPauseTimer = 2.2;
    this.nextKickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
  },

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    this.elapsedSec += dt;

    if (this.state === 'playing') {
      this.matchTime += dt;

      if (!this.isGoldenGoal && this.matchTime >= window.MATCH_CONFIG.matchDurationSec) {
        if (this.scoreHome === this.scoreAway) {
          this.isGoldenGoal = true;
          window.MatchHUD.showBanner('GOLDEN GOAL!!', 1.8, '#facc15');
          if (window.SoundFX) window.SoundFX.playWhistle(false);
        } else {
          this.state = 'result';
          if (window.SoundFX) window.SoundFX.playWhistle(true);
          window.MatchHUD.hide();
          window.GameMenu.showResult(this.scoreHome, this.scoreAway);
        }
      }

      if (this.activePlayer) {
        const inp = this.getInputDir();
        const isDash = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && inp.moving && this.activePlayer.stamina > 0.05;
        if (isDash) this.activePlayer.stamina = Math.max(0, this.activePlayer.stamina - dt * 0.22);
        else this.activePlayer.stamina = Math.min(1, this.activePlayer.stamina + dt * 0.14);

        const maxSpd = this.activePlayer.phys ? this.activePlayer.phys.maxSpeed : 9.4;
        const speedMult = isDash ? 1.18 : 0.94;
        window.AITactics.steerPlayer(
          this.activePlayer,
          inp.x * maxSpd * speedMult,
          inp.z * maxSpd * speedMult,
          dt,
          this.ball
        );
      }

      window.AITactics.updateHomeAI(this.homePlayers, this.awayPlayers, this.activePlayer, this.ball, dt);
      window.AITactics.updateAwayCPU(this.awayPlayers, this.homePlayers, this.ball, dt);

      window.PhysicsEngine.resolvePlayerCollisions(this.allPlayers);
      this.checkLooseBallPickup();
      this.updateBallAttachment();
      window.PhysicsEngine.stepBall(this.ball, dt, {
        onBounce: (v) => { if (window.SoundFX) window.SoundFX.playBounce(v); },
        onPostHit: () => { if (window.SoundFX) window.SoundFX.playPostHit(); },
        onGoal: (team) => this.onGoalScored(team)
      });
    } else if (this.state === 'goal_pause') {
      this.goalPauseTimer -= dt;
      window.PhysicsEngine.stepBall(this.ball, dt);
      if (this.goalPauseTimer <= 0) {
        this.resetKickoff(this.nextKickoffTeam || 'home');
        this.state = 'playing';
        window.MatchHUD.showBanner('KICK OFF!', 1.0, '#38bdf8');
        if (window.SoundFX) window.SoundFX.playWhistle(false);
      }
    }

    window.Renderer3D.renderFrame(this.allPlayers, this.ball, this.state === 'playing' ? this.activePlayer : null, dt, this.elapsedSec);
    window.MatchHUD.update({
      scoreHome: this.scoreHome,
      scoreAway: this.scoreAway,
      matchTime: this.matchTime,
      isGoldenGoal: this.isGoldenGoal,
      activePlayer: this.activePlayer,
      allPlayers: this.allPlayers,
      ball: this.ball
    }, dt);

    requestAnimationFrame((t) => this.loop(t));
  }
};

window.addEventListener('DOMContentLoaded', () => {
  GameApp.init();
});
