// =========================================================
// main.js（移動速度0.8倍・1.2倍コート対応・自動カーソル・完全版）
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
  state: 'menu',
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
  autoSwitchTimer: 0,

  keys: {},
  touchVec: { x: 0, z: 0, active: false },
  touchDash: false,

  init() {
    window.Renderer3D.init('game-canvas-wrap');
    window.MatchHUD.init('game-hud');
    window.GameMenu.init({
      onStartMatch: () => this.startNewMatch(),
      onReturnHome: () => {
        this.state = 'menu';
        this.setTouchVisible(false);
        window.MatchHUD.hide();
        window.GameMenu.showHome();
      }
    });

    this.bindInputs();
    this.bindTouchControls();
    this.setupTeams();
    this.resetKickoff('home');

    this.lastFrameTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  setTouchVisible(show) {
    const el = document.getElementById('touch-controls');
    if (el) el.classList.toggle('active', show);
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

  bindTouchControls() {
    const stickZone = document.getElementById('stick-zone');
    const stickKnob = document.getElementById('stick-knob');
    if (stickZone && stickKnob) {
      let stickId = null;
      const maxR = 46;

      const updateStick = (clientX, clientY) => {
        const rect = stickZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        this.touchVec.x = dx / maxR;
        this.touchVec.z = dy / maxR;
        this.touchVec.active = dist > 6;
      };

      const resetStick = () => {
        stickId = null;
        stickKnob.style.transform = 'translate(0px, 0px)';
        this.touchVec.x = 0;
        this.touchVec.z = 0;
        this.touchVec.active = false;
      };

      stickZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        stickId = e.pointerId;
        stickZone.setPointerCapture(e.pointerId);
        updateStick(e.clientX, e.clientY);
      });
      stickZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== stickId) return;
        updateStick(e.clientX, e.clientY);
      });
      stickZone.addEventListener('pointerup', (e) => { if (e.pointerId === stickId) resetStick(); });
      stickZone.addEventListener('pointercancel', (e) => { if (e.pointerId === stickId) resetStick(); });
    }

    const btnPass = document.getElementById('btn-pass');
    if (btnPass) {
      let startY = 0;
      btnPass.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        startY = e.clientY;
        btnPass.classList.add('pressed');
      });
      btnPass.addEventListener('pointerup', (e) => {
        btnPass.classList.remove('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;
        const isFly = (startY - e.clientY) > 24;
        if (this.ball.owner === this.activePlayer) {
          this.doPlayerPass(this.activePlayer, false, isFly);
        } else {
          this.switchCursorToClosest();
        }
      });
    }

    const btnThru = document.getElementById('btn-through');
    if (btnThru) {
      btnThru.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        btnThru.classList.add('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;
        if (this.ball.owner === this.activePlayer) {
          this.doPlayerPass(this.activePlayer, true, false);
        }
      });
      btnThru.addEventListener('pointerup', () => btnThru.classList.remove('pressed'));
    }

    const btnShoot = document.getElementById('btn-shoot');
    if (btnShoot) {
      let startY = 0;
      btnShoot.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        startY = e.clientY;
        btnShoot.classList.add('pressed');
      });
      btnShoot.addEventListener('pointerup', (e) => {
        btnShoot.classList.remove('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;
        const isCurve = (e.clientY - startY) > 24;
        if (this.ball.owner === this.activePlayer) {
          this.doPlayerShoot(this.activePlayer, isCurve);
        } else {
          this.doPlayerSlide(this.activePlayer);
        }
      });
    }

    const btnDash = document.getElementById('btn-dash');
    if (btnDash) {
      btnDash.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.touchDash = true;
        btnDash.classList.add('pressed');
      });
      const endDash = () => {
        this.touchDash = false;
        btnDash.classList.remove('pressed');
      };
      btnDash.addEventListener('pointerup', endDash);
      btnDash.addEventListener('pointercancel', endDash);
      btnDash.addEventListener('pointerleave', endDash);
    }
  },

  getInputDir() {
    if (this.touchVec.active) {
      return { x: this.touchVec.x, z: this.touchVec.z, moving: true };
    }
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
      if (hasBall) this.doPlayerPass(p, false, false);
      else this.switchCursorToClosest();
      return;
    }
    if (code === 'KeyC' || code === 'KeyQ') {
      if (hasBall) this.doPlayerPass(p, true, false);
      return;
    }
    if (code === 'KeyF') {
      if (hasBall) this.doPlayerPass(p, false, true);
      return;
    }
    if (code === 'KeyZ' || code === 'Enter') {
      if (hasBall) this.doPlayerShoot(p, false);
      else this.doPlayerSlide(p);
    }
    if (code === 'KeyV') {
      if (hasBall) this.doPlayerShoot(p, true);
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

    const SPEED_SCALE = 0.8;  // ★全選手の移動速度を 0.8倍 に！
    const PITCH_SCALE = 1.2;  // ★コート1.2倍拡大に合わせてフォーメーション配置も広げる！

    const createPlayerObj = (slot, idx, team, roster) => {
      const data = roster[idx] || {};
      const isHome = team === 'home';
      const baseX = (isHome ? slot.x : -slot.x) * PITCH_SCALE;
      const baseZ = (isHome ? slot.z : -slot.z) * PITCH_SCALE;
      const rawPhys = (window.PLAYER_UTILS && data.id)
        ? window.PLAYER_UTILS.computePhysics(data)
        : { maxSpeed: isHome ? 9.6 : 9.8, accelRate: 13.5, kickSpeed: 38.0, curlPower: 1.25, bodyStrength: 1.0 };

      const phys = {
        ...rawPhys,
        maxSpeed: rawPhys.maxSpeed * SPEED_SCALE
      };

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
        slideCooldown: 0,
        slideVx: 0,
        slideVz: 0,
        receiveTimer: 0,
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
      p.slideCooldown = 0;
      p.receiveTimer = 0;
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
    this.autoSwitchTimer = 0;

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

    this.setTouchVisible(true);
    window.MatchHUD.show();
    window.MatchHUD.showBanner('KICK OFF!', 1.2, '#38bdf8');
    if (window.SoundFX) window.SoundFX.playWhistle(false);
  },

  doPlayerPass(p, isThrough, isFly = false) {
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
      if (dist < 2.0 || dist > 66) continue;
      const dot = (dx * dirX + dz * dirZ) / dist;
      const score = dot * 2.2 - dist * 0.022;
      if (score > bestScore) { bestScore = score; bestMate = m; }
    }

    let targetX, targetZ, passSpeed;
    if (bestMate) {
      const rawDist = Math.hypot(bestMate.x - p.x, bestMate.z - p.z);
      passSpeed = isFly ? Math.min(44, 29 + rawDist * 0.35) : Math.min(46, 30 + rawDist * 0.42);
      const leadTime = Math.min(0.65, rawDist / Math.max(10, passSpeed));

      targetX = bestMate.x + bestMate.vx * leadTime;
      targetZ = bestMate.z + bestMate.vz * leadTime;

      if (isThrough) {
        targetX += Math.max(4.5, (dirX > 0 ? 9.0 : 5.5));
        targetZ += dirZ * 3.0;
        bestMate.receiveTimer = 1.1;
      } else {
        bestMate.receiveTimer = 0.85;
      }
    } else {
      passSpeed = isFly ? 34 : 36;
      targetX = p.x + dirX * 22;
      targetZ = p.z + dirZ * 22;
    }

    window.PhysicsEngine.kickBall(this.ball, p, targetX, targetZ, {
      speed: passSpeed,
      loftY: isFly ? 6.8 : (isThrough ? 1.2 : 0.3)
    });
    if (isFly) window.MatchHUD.showBanner('FLY PASS!', 0.65, '#4ade80');
    if (window.SoundFX) window.SoundFX.playKick(isFly ? 0.82 : (isThrough ? 0.78 : 0.62));

    if (bestMate) {
      this.activePlayer = bestMate;
      this.autoSwitchTimer = 0.65;
    }
  },

  doPlayerShoot(p, isCurve = false) {
    const P = window.PITCH_CONST;
    const inp = this.getInputDir();
    const goalX = P.HALF_W;

    let targetZ = 0;
    if (inp.z < -0.2) targetZ = -3.8;
    else if (inp.z > 0.2) targetZ = 3.8;
    else targetZ = p.z >= 0 ? -3.4 : 3.4;

    let curve = 0;
    if (isCurve) {
      if (p.z >= 0) {
        targetZ = 1.8;
        curve = -0.95;
      } else {
        targetZ = -1.8;
        curve = 0.95;
      }
    } else if (Math.abs(p.z) > 6) {
      curve = p.z > 0 ? -0.35 : 0.35;
    }

    const baseKick = p.phys ? p.phys.kickSpeed : 38;
    window.PhysicsEngine.kickBall(this.ball, p, goalX, targetZ, {
      speed: isCurve ? baseKick * 1.42 : baseKick * 1.65,
      loftY: isCurve ? 3.5 : (2.4 + Math.random() * 1.2),
      curve,
      topSpin: isCurve ? 1.15 : 0.7
    });
    if (isCurve) window.MatchHUD.showBanner('CURVE SHOT!', 0.7, '#f87171');
    if (window.SoundFX) window.SoundFX.playKick(1.0);
  },

  doPlayerSlide(p) {
    if (p.slideTimer > 0 || (p.slideCooldown && p.slideCooldown > 0)) return;
    const inp = this.getInputDir();
    const dirX = inp.moving ? inp.x : p.facingX;
    const dirZ = inp.moving ? inp.z : p.facingZ;
    p.slideTimer = 0.36;
    p.slideCooldown = 1.25;
    p.slideVx = dirX * 10.8; // 0.8倍
    p.slideVz = dirZ * 10.8;
  },

  switchCursorToClosest() {
    const candidates = this.homePlayers.filter(p => p.role !== 'gk');
    const closest = window.AITactics.getClosestPlayer(candidates, this.ball.x, this.ball.z);
    if (closest) this.activePlayer = closest;
  },

  updateAutoCursor(dt) {
    if (this.autoSwitchTimer > 0) {
      this.autoSwitchTimer = Math.max(0, this.autoSwitchTimer - dt);
      return;
    }

    if (this.ball.owner && this.ball.owner.team === 'home') return;

    const candidates = this.homePlayers.filter(p => p.role !== 'gk');
    const closest = window.AITactics.getClosestPlayer(candidates, this.ball.x, this.ball.z);
    if (!closest || closest === this.activePlayer) return;

    const curDist = this.activePlayer ? Math.hypot(this.activePlayer.x - this.ball.x, this.activePlayer.z - this.ball.z) : Infinity;
    const newDist = Math.hypot(closest.x - this.ball.x, closest.z - this.ball.z);
    if (newDist + 2.0 < curDist) {
      this.activePlayer = closest;
      this.autoSwitchTimer = 0.25;
    }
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
    if (this.ball.y > 1.75) return;

    let closest = null;
    let bestD = 1.3;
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
      this.setTouchVisible(false);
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
          this.setTouchVisible(false);
          if (window.SoundFX) window.SoundFX.playWhistle(true);
          window.MatchHUD.hide();
          window.GameMenu.showResult(this.scoreHome, this.scoreAway);
        }
      }

      this.updateAutoCursor(dt);

      if (this.activePlayer) {
        const inp = this.getInputDir();
        const isDash = (this.touchDash || this.keys['ShiftLeft'] || this.keys['ShiftRight']) && inp.moving && this.activePlayer.stamina > 0.05;
        if (isDash) this.activePlayer.stamina = Math.max(0, this.activePlayer.stamina - dt * 0.22);
        else this.activePlayer.stamina = Math.min(1, this.activePlayer.stamina + dt * 0.14);

        const maxSpd = this.activePlayer.phys ? this.activePlayer.phys.maxSpeed : 7.68;
        const speedMult = isDash ? 1.22 : 0.96;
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
