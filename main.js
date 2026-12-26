// =========================================================
// main.js（超大型アプデ完全版：3大フェイント・体の向き・能力値ドリブル・守備慣性）
// ・ダブルタッチ（DASH進行方向フリック → 左スティック進行方向フリック）
// ・チョップタッチ（DASH長押し中 → 左スティックフリック）
// ・シュートキャンセル（シュートチャージ中 → 左スティックフリック）
// ・体の向きによるシュート／パスの角度ペナルティ
// ・守備ダッシュ慣性（急反転しづらくし、1対1で抜ける駆け引きを強化）
// ・能力値連動ドリブル（runCycleに合わせたタッチ＆転がり）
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
  state: 'menu', // 'menu' | 'playing' | 'goal_pause' | 'setpiece' | 'result'
  homePlayers: [],
  awayPlayers: [],
  allPlayers: [],
  activePlayer: null,
  passTargetPlayer: null,
  ball: { x: 0, y: 0.22, z: 0, vx: 0, vy: 0, vz: 0, spinX: 0, spinY: 0, spinZ: 0, owner: null, inGoalNet: false, kickIgnoreTimer: 0, lastKicker: null, lowScreamer: false },

  scoreHome: 0,
  scoreAway: 0,
  matchTime: 0,
  isGoldenGoal: false,
  goalPauseTimer: 0,
  setpiecePauseTimer: 0,
  lastFrameTime: 0,
  elapsedSec: 0,
  autoSwitchTimer: 0,

  keys: {},
  touchVec: { x: 0, z: 0, active: false },
  touchDash: false,
  touchMatchUp: false,
  lastControlMode: null,

  // ★3大フェイント用ステート
  feintState: {
    dashFlickTimer: 0,
    dashFlickDirX: 0,
    dashFlickDirZ: 0,
    lastLeftFlickTime: 0,
    prevStickX: 0,
    prevStickZ: 0,
    prevStickMag: 0,
    dashStartX: 0,
    dashStartY: 0,
    dashPointerId: null,
    dashFlickSent: false
  },

  chargeState: {
    active: false,
    type: null,
    power: 0,
    duration: 0.96,
    startY: 0,
    pointerId: null
  },

  pendingAction: null,

  hasSkill(player, skillName) {
    if (window.AITactics && typeof window.AITactics.hasSkill === 'function') {
      return window.AITactics.hasSkill(player, skillName);
    }
    return !!(player && Array.isArray(player.skills) && player.skills.includes(skillName));
  },

  init() {
    if (window.PITCH_CONST && !window.PITCH_CONST._goalScaled12) {
      window.PITCH_CONST.GOAL_W *= 1.2;
      window.PITCH_CONST.GOAL_H *= 1.2;
      window.PITCH_CONST._goalScaled12 = true;
    }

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

  isHomeAttacking() {
    if (this.ball.owner && this.ball.owner.team === 'home') return true;
    if (!this.ball.owner && this.ball.lastKicker && this.ball.lastKicker.team === 'home' && !this.ball.inGoalNet) {
      return true;
    }
    return false;
  },

  updateActionButtonLabels() {
    const mode = this.isHomeAttacking() ? 'atk' : 'def';
    if (this.lastControlMode === mode) return;
    this.lastControlMode = mode;

    const setBtn = (id, label, sub) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.innerHTML = sub ? `${label}<br><span style="font-size:9px;opacity:0.8;">${sub}</span>` : label;
    };

    if (mode === 'atk') {
      setBtn('btn-pass', 'PASS', '↑FLY');
      setBtn('btn-through', 'THRU', '');
      setBtn('btn-shoot', 'SHOOT', '↓CURVE');
      setBtn('btn-dash', 'DASH', 'フリック');
    } else {
      setBtn('btn-pass', 'SWITCH', '切替');
      setBtn('btn-through', 'MATCH', '長押し');
      setBtn('btn-shoot', 'SLIDE', '');
      setBtn('btn-dash', 'DASH', '');
    }
  },

  // ★近くの守備選手にフェイントの「逆を突かれた硬直」を与える
  stunNearbyDefenders(attacker, radius = 4.2, stunSec = 0.28) {
    const foes = attacker.team === 'home' ? this.awayPlayers : this.homePlayers;
    for (let i = 0; i < foes.length; i++) {
      const d = foes[i];
      if (d.role === 'gk') continue;
      const dist = Math.hypot(d.x - attacker.x, d.z - attacker.z);
      if (dist < radius) {
        d.stealCooldown = Math.max(d.stealCooldown || 0, stunSec + 0.35);
        d.vx *= 0.35;
        d.vz *= 0.35;
      }
    }
  },

  // ★1. ダブルタッチ
  triggerDoubleTouch(p, fx, fz) {
    if (!p || p.feintTimer > 0) return;
    p.feintTimer = 0.26;
    p.feintType = 'double_touch';
    p.stealCooldown = Math.max(p.stealCooldown || 0, 0.32);

    const len = Math.max(0.01, Math.hypot(fx, fz));
    const dx = fx / len;
    const dz = fz / len;
    const spd = ((p.phys && p.phys.dribbleSpeed) ? p.phys.dribbleSpeed : 8.2) * 1.48;
    p.vx = dx * spd;
    p.vz = dz * spd;
    p.facingX = dx;
    p.facingZ = dz;

    this.stunNearbyDefenders(p, 4.4, 0.34);
    if (window.SoundFX) window.SoundFX.playBounce(2.2);
  },

  // ★2. チョップタッチ
  triggerChopTouch(p, fx, fz) {
    if (!p || p.feintTimer > 0) return;
    p.feintTimer = 0.22;
    p.feintType = 'chop_touch';

    const len = Math.max(0.01, Math.hypot(fx, fz));
    const dx = fx / len;
    const dz = fz / len;
    const spd = ((p.phys && p.phys.dribbleSpeed) ? p.phys.dribbleSpeed : 8.2) * 1.38;
    p.vx = dx * spd;
    p.vz = dz * spd;
    p.facingX = dx;
    p.facingZ = dz;

    this.stunNearbyDefenders(p, 3.8, 0.24);
    if (window.SoundFX) window.SoundFX.playBounce(1.8);
  },

  // ★3. シュートキャンセル
  triggerShootCancel(p, fx, fz) {
    if (!p) return;
    p.feintTimer = 0.24;
    p.feintType = 'shoot_cancel';

    const len = Math.max(0.01, Math.hypot(fx, fz));
    const dx = fx / len;
    const dz = fz / len;
    const spd = ((p.phys && p.phys.dribbleSpeed) ? p.phys.dribbleSpeed : 8.2) * 1.34;
    p.vx = dx * spd;
    p.vz = dz * spd;
    p.facingX = dx;
    p.facingZ = dz;

    this.stunNearbyDefenders(p, 4.8, 0.42);
    if (window.SoundFX) window.SoundFX.playBounce(1.5);
  },

  // ★左スティックのフリック判定 → 3大フェイントへ振り分け
  onLeftStickFlick(fx, fz) {
    if (this.state !== 'playing' || !this.activePlayer) return;
    const p = this.activePlayer;
    if (this.ball.owner !== p) return;

    const now = performance.now();
    if (now - this.feintState.lastLeftFlickTime < 260) return;
    this.feintState.lastLeftFlickTime = now;

    // 1. シュートキャンセル（シュートチャージ中に左手フリック）
    if (this.chargeState.active && (this.chargeState.type === 'shoot' || this.chargeState.type === 'curve')) {
      this.resetCharge();
      this.pendingAction = null;
      this.triggerShootCancel(p, fx, fz);
      return;
    }

    // 2. ダブルタッチ（DASHを進行方向にフリックした後、左スティックも進行方向にフリック）
    if (this.feintState.dashFlickTimer > 0) {
      const fDot = fx * p.facingX + fz * p.facingZ;
      if (fDot > 0.35) {
        this.feintState.dashFlickTimer = 0;
        this.triggerDoubleTouch(p, fx, fz);
        return;
      }
    }

    // 3. チョップタッチ（DASH長押し中に左スティックをフリック）
    if (this.touchDash || this.keys['ShiftLeft'] || this.keys['ShiftRight']) {
      this.triggerChopTouch(p, fx, fz);
    }
  },

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys[code]) {
        this.keys[code] = true;
        this.onKeyDown(code);
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      this.keys[code] = false;
      this.onKeyUp(code);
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
        const nx = dx / maxR;
        const nz = dy / maxR;
        const mag = Math.hypot(nx, nz);

        // ★素早い倒し込み・方向転換をフリックとして検出
        const deltaMag = Math.hypot(nx - this.feintState.prevStickX, nz - this.feintState.prevStickZ);
        if (mag > 0.62 && (this.feintState.prevStickMag < 0.38 || deltaMag > 0.72)) {
          this.onLeftStickFlick(nx / mag, nz / mag);
        }

        this.feintState.prevStickX = nx;
        this.feintState.prevStickZ = nz;
        this.feintState.prevStickMag = mag;

        this.touchVec.x = nx;
        this.touchVec.z = nz;
        this.touchVec.active = dist > 6;
      };

      const resetStick = () => {
        stickId = null;
        stickKnob.style.transform = 'translate(0px, 0px)';
        this.touchVec.x = 0;
        this.touchVec.z = 0;
        this.touchVec.active = false;
        this.feintState.prevStickX = 0;
        this.feintState.prevStickZ = 0;
        this.feintState.prevStickMag = 0;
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
      btnPass.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        btnPass.classList.add('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;

        if (this.isHomeAttacking()) {
          this.startCharge('pass', 0.96, e.clientY, e.pointerId);
        } else {
          this.switchCursorToClosest();
        }
      });
      const releasePass = (e) => {
        btnPass.classList.remove('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;
        if (this.chargeState.active && this.chargeState.type === 'pass') {
          const isFly = (this.chargeState.startY - e.clientY) > 22;
          const power = this.chargeState.power;
          this.resetCharge();
          const type = isFly ? 'fly' : 'pass';
          if (this.ball.owner === this.activePlayer) {
            this.doPlayerPass(this.activePlayer, false, isFly, power);
          } else {
            this.pendingAction = { type, power, timer: 1.5 };
          }
        }
      };
      btnPass.addEventListener('pointerup', releasePass);
      btnPass.addEventListener('pointercancel', () => { btnPass.classList.remove('pressed'); this.resetCharge(); });
    }

    const btnThru = document.getElementById('btn-through');
    if (btnThru) {
      btnThru.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        btnThru.classList.add('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;

        if (this.isHomeAttacking()) {
          this.startCharge('through', 0.96, e.clientY, e.pointerId);
        } else {
          this.touchMatchUp = true;
        }
      });
      const releaseThru = () => {
        btnThru.classList.remove('pressed');
        this.touchMatchUp = false;
        if (this.state !== 'playing' || !this.activePlayer) return;
        if (this.chargeState.active && this.chargeState.type === 'through') {
          const power = this.chargeState.power;
          this.resetCharge();
          if (this.ball.owner === this.activePlayer) {
            this.doPlayerPass(this.activePlayer, true, false, power);
          } else {
            this.pendingAction = { type: 'through', power, timer: 1.5 };
          }
        }
      };
      btnThru.addEventListener('pointerup', releaseThru);
      btnThru.addEventListener('pointercancel', () => {
        btnThru.classList.remove('pressed');
        this.touchMatchUp = false;
        this.resetCharge();
      });
      btnThru.addEventListener('pointerleave', () => { this.touchMatchUp = false; });
    }

    const btnShoot = document.getElementById('btn-shoot');
    if (btnShoot) {
      btnShoot.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (window.SoundFX) window.SoundFX.unlock();
        btnShoot.classList.add('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;

        if (this.isHomeAttacking()) {
          if (this.canDoHeader(this.activePlayer)) {
            this.doHeaderShoot(this.activePlayer);
          } else {
            this.startCharge('shoot', 1.70, e.clientY, e.pointerId);
          }
        } else {
          this.doPlayerSlide(this.activePlayer);
        }
      });
      const releaseShoot = (e) => {
        btnShoot.classList.remove('pressed');
        if (this.state !== 'playing' || !this.activePlayer) return;
        if (this.chargeState.active && this.chargeState.type === 'shoot') {
          const isCurve = (e.clientY - this.chargeState.startY) > 22;
          const power = this.chargeState.power;
          this.resetCharge();
          const type = isCurve ? 'curve' : 'shoot';
          if (this.ball.owner === this.activePlayer) {
            this.doPlayerShoot(this.activePlayer, isCurve, power);
          } else if (this.isHomeAttacking() && this.canDoHeader(this.activePlayer)) {
            this.doHeaderShoot(this.activePlayer);
          } else {
            this.pendingAction = { type, power, timer: 1.5 };
          }
        }
      };
      btnShoot.addEventListener('pointerup', releaseShoot);
      btnShoot.addEventListener('pointercancel', () => { btnShoot.classList.remove('pressed'); this.resetCharge(); });
    }

    // ★DASHボタン：長押しダッシュ ＋ 進行方向フリックでダブルタッチ受付開始
    const btnDash = document.getElementById('btn-dash');
    if (btnDash) {
      btnDash.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.touchDash = true;
        this.feintState.dashStartX = e.clientX;
        this.feintState.dashStartY = e.clientY;
        this.feintState.dashPointerId = e.pointerId;
        this.feintState.dashFlickSent = false;
        btnDash.classList.add('pressed');
      });
      btnDash.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.feintState.dashPointerId || this.feintState.dashFlickSent) return;
        if (this.state !== 'playing' || !this.activePlayer || this.ball.owner !== this.activePlayer) return;

        const dx = e.clientX - this.feintState.dashStartX;
        const dy = e.clientY - this.feintState.dashStartY;
        const dist = Math.hypot(dx, dy);
        if (dist > 20) {
          const fx = dx / dist;
          const fz = dy / dist;
          const p = this.activePlayer;
          const dot = fx * p.facingX + fz * p.facingZ;
          if (dot > 0.3) {
            this.feintState.dashFlickSent = true;
            this.feintState.dashFlickTimer = 0.55;
            this.feintState.dashFlickDirX = fx;
            this.feintState.dashFlickDirZ = fz;
          }
        }
      });
      const endDash = () => {
        this.touchDash = false;
        this.feintState.dashPointerId = null;
        this.feintState.dashFlickSent = false;
        btnDash.classList.remove('pressed');
      };
      btnDash.addEventListener('pointerup', endDash);
      btnDash.addEventListener('pointercancel', endDash);
      btnDash.addEventListener('pointerleave', endDash);
    }
  },

  startCharge(type, duration, startY = 0, pointerId = null) {
    this.chargeState.active = true;
    this.chargeState.type = type;
    this.chargeState.duration = duration;
    this.chargeState.power = 0.08;
    this.chargeState.startY = startY;
    this.chargeState.pointerId = pointerId;
  },

  resetCharge() {
    this.chargeState.active = false;
    this.chargeState.type = null;
    this.chargeState.power = 0;
    this.chargeState.pointerId = null;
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

  onKeyDown(code) {
    if (this.state !== 'playing' || !this.activePlayer) return;
    if (window.SoundFX) window.SoundFX.unlock();

    const p = this.activePlayer;
    const attacking = this.isHomeAttacking();

    if (code === 'Space' || code === 'KeyX') {
      if (attacking) this.startCharge('pass', 0.96);
      else this.switchCursorToClosest();
      return;
    }
    if (code === 'KeyC' || code === 'KeyQ') {
      if (attacking) this.startCharge('through', 0.96);
      else this.touchMatchUp = true;
      return;
    }
    if (code === 'KeyF') {
      if (attacking) this.startCharge('fly', 1.10);
      return;
    }
    if (code === 'KeyZ' || code === 'Enter') {
      if (attacking) {
        if (this.canDoHeader(p)) this.doHeaderShoot(p);
        else this.startCharge('shoot', 1.70);
      } else {
        this.doPlayerSlide(p);
      }
    }
    if (code === 'KeyV') {
      if (attacking) this.startCharge('curve', 1.70);
    }
  },

  onKeyUp(code) {
    if (this.state !== 'playing' || !this.activePlayer) return;
    const p = this.activePlayer;

    if ((code === 'Space' || code === 'KeyX') && this.chargeState.active && this.chargeState.type === 'pass') {
      const pw = this.chargeState.power;
      this.resetCharge();
      if (this.ball.owner === p) this.doPlayerPass(p, false, false, pw);
      else this.pendingAction = { type: 'pass', power: pw, timer: 1.5 };
    }
    if (code === 'KeyC' || code === 'KeyQ') {
      this.touchMatchUp = false;
      if (this.chargeState.active && this.chargeState.type === 'through') {
        const pw = this.chargeState.power;
        this.resetCharge();
        if (this.ball.owner === p) this.doPlayerPass(p, true, false, pw);
        else this.pendingAction = { type: 'through', power: pw, timer: 1.5 };
      }
    }
    if (code === 'KeyF' && this.chargeState.active && this.chargeState.type === 'fly') {
      const pw = this.chargeState.power;
      this.resetCharge();
      if (this.ball.owner === p) this.doPlayerPass(p, false, true, pw);
      else this.pendingAction = { type: 'fly', power: pw, timer: 1.5 };
    }
    if ((code === 'KeyZ' || code === 'Enter') && this.chargeState.active && this.chargeState.type === 'shoot') {
      const pw = this.chargeState.power;
      this.resetCharge();
      if (this.ball.owner === p) this.doPlayerShoot(p, false, pw);
      else if (this.isHomeAttacking() && this.canDoHeader(p)) this.doHeaderShoot(p);
      else this.pendingAction = { type: 'shoot', power: pw, timer: 1.5 };
    }
    if (code === 'KeyV' && this.chargeState.active && this.chargeState.type === 'curve') {
      const pw = this.chargeState.power;
      this.resetCharge();
      if (this.ball.owner === p) this.doPlayerShoot(p, true, pw);
      else this.pendingAction = { type: 'curve', power: pw, timer: 1.5 };
    }
  },

  canDoHeader(p) {
    if (!p || this.ball.owner || this.ball.inGoalNet) return false;
    const isBullet = this.hasSkill(p, 'bullet_head');
    const reach = (p.phys && typeof p.phys.aerialReach === 'number') ? p.phys.aerialReach : 0;
    const maxH = 3.8 + Math.max(0, reach * 1.15) + (isBullet ? 1.15 : 0);
    if (this.ball.y < 0.65 || this.ball.y > maxH) return false;
    const dist = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
    return dist < (4.8 + Math.max(0, reach * 0.8) + (isBullet ? 1.45 : 0));
  },

  doHeaderShoot(p) {
    const P = window.PITCH_CONST;
    const inp = this.getInputDir();
    const goalX = P.HALF_W;
    const halfGW = P.GOAL_W / 2;
    const isBullet = this.hasSkill(p, 'bullet_head');

    let targetZ = 0;
    if (inp.z < -0.2) targetZ = -halfGW * 0.68;
    else if (inp.z > 0.2) targetZ = halfGW * 0.68;
    else targetZ = p.z >= 0 ? -halfGW * 0.58 : halfGW * 0.58;

    const dx = this.ball.x - p.x;
    const dz = this.ball.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.5 && dist < (isBullet ? 6.2 : 5.4)) {
      p.x += (dx / dist) * Math.min(isBullet ? 2.1 : 1.4, dist * 0.55);
      p.z += (dz / dist) * Math.min(isBullet ? 2.1 : 1.4, dist * 0.55);
    }

    p.headerTimer = 0.45;
    this.pendingAction = null;
    this.ball.lastKicker = p;

    const headPow = (p.phys && p.phys.headingPower) ? p.phys.headingPower : 1.0;
    const headSpeed = Math.max(34, Math.min(62, (isBullet ? 52 : 42) * headPow));

    window.PhysicsEngine.kickBall(this.ball, p, goalX, targetZ, {
      speed: headSpeed,
      loftY: isBullet ? -2.6 : -1.8,
      topSpin: isBullet ? 2.1 : 1.4
    });
    if (window.SoundFX) window.SoundFX.playKick(1.0);
  },

  findBestPassTarget(p) {
    if (!p) return null;
    const inp = this.getInputDir();
    const dirX = inp.moving ? inp.x : p.facingX;
    const dirZ = inp.moving ? inp.z : p.facingZ;

    let bestMate = null;
    let bestScore = -999;
    for (let i = 0; i < this.homePlayers.length; i++) {
      const m = this.homePlayers[i];
      if (m === p) continue;
      const dx = m.x - p.x;
      const dz = m.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.0 || dist > 78) continue;
      const dot = (dx * dirX + dz * dirZ) / dist;
      const score = dot * 2.4 - dist * 0.015;
      if (score > bestScore) { bestScore = score; bestMate = m; }
    }
    return bestMate;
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

    const hasGameData = !!(window.GameData && window.GameData.save && Array.isArray(window.GameData.save.starters));
    const homeRoster = hasGameData
      ? window.GameData.save.starters.map(id => window.GameData.getPlayerById(id))
      : ((window.PLAYER_UTILS && window.PLAYER_UTILS.getDefaultTeam) ? window.PLAYER_UTILS.getDefaultTeam('home') : []);
    const homeSlotRoles = (hasGameData && Array.isArray(window.GameData.save.slotRoles))
      ? window.GameData.save.slotRoles
      : [];
    const homeSlotCoords = (hasGameData && Array.isArray(window.GameData.save.slotCoords))
      ? window.GameData.save.slotCoords
      : null;

    const matchMode = (hasGameData && window.GameData.save.matchMode) ? window.GameData.save.matchMode : 'free';
    const currentDiv = (hasGameData && window.GameData.save.division) ? window.GameData.save.division : 10;

    let awayRoster = [];
    if (matchMode === 'boss' && Array.isArray(window.PLAYER_DB)) {
      const legends = window.PLAYER_DB.filter(pl => (pl.rarity === 'BIGTIME' || pl.rarity === 'EPIC') && Array.isArray(pl.skills) && pl.skills.length > 0);
      const others = window.PLAYER_DB.filter(pl => pl.rarity === 'EPIC' || pl.rarity === 'BIGTIME');
      const pool = legends.length >= 11 ? legends : [...legends, ...others];
      for (let i = 0; i < 11; i++) {
        awayRoster.push(pool[i % Math.max(1, pool.length)] || {});
      }
    } else if (hasGameData && matchMode === 'roadmap' && typeof window.GameData.getAwayTeamByRoadmapStage === 'function') {
      const stage = window.GameData.save.roadmapActiveStage || 1;
      awayRoster = window.GameData.getAwayTeamByRoadmapStage(stage);
    } else if (hasGameData && typeof window.GameData.getAwayTeamByDivision === 'function') {
      awayRoster = window.GameData.getAwayTeamByDivision(currentDiv);
    } else {
      awayRoster = (window.PLAYER_UTILS && window.PLAYER_UTILS.getDefaultTeam) ? window.PLAYER_UTILS.getDefaultTeam('away') : [];
    }

    const SPEED_SCALE = matchMode === 'street3' ? 0.92 : 0.8;
    const bossBoost = (matchMode === 'boss') ? 1.06 : 1.0;
    const PITCH_SCALE = 1.2;

    const createPlayerObj = (slot, idx, team, roster) => {
      const data = roster[idx] || {};
      const isHome = team === 'home';
      const role = (isHome && homeSlotRoles[idx]) ? homeSlotRoles[idx] : (slot.role || 'cm');

      let baseX, baseZ;
      if (isHome && homeSlotCoords && homeSlotCoords[idx]) {
        const c = homeSlotCoords[idx];
        baseX = (50 - c.top) * 1.04 * PITCH_SCALE;
        baseZ = (c.left - 50) * 0.62 * PITCH_SCALE;
      } else {
        baseX = (isHome ? slot.x : -slot.x) * PITCH_SCALE;
        baseZ = (isHome ? slot.z : -slot.z) * PITCH_SCALE;
      }

      let rawPhys;
      if (hasGameData && data.stats) {
        rawPhys = window.GameData.computePhysics(data, role);
      } else if (window.PLAYER_UTILS && data.id) {
        rawPhys = window.PLAYER_UTILS.computePhysics(data);
      } else {
        rawPhys = {
          maxSpeed: 9.6, dribbleSpeed: 9.4, dribbleShield: 1.0, accelRate: 13.5,
          kickSpeed: 38.0, passPower: 1.0, passAccuracy: 0.92, headingPower: 1.0,
          aerialReach: 0, defenseScale: 1.0, staminaScale: 1.0, curlPower: 1.25, bodyStrength: 1.0
        };
      }

      const phys = {
        ...rawPhys,
        maxSpeed: rawPhys.maxSpeed * SPEED_SCALE * (isHome ? 1.0 : bossBoost),
        dribbleSpeed: (rawPhys.dribbleSpeed || rawPhys.maxSpeed) * SPEED_SCALE * (isHome ? 1.0 : bossBoost),
        dribbleShield: rawPhys.dribbleShield || 1.0,
        passPower: rawPhys.passPower || 1.0,
        passAccuracy: rawPhys.passAccuracy || 0.92,
        headingPower: rawPhys.headingPower || 1.0,
        aerialReach: rawPhys.aerialReach || 0,
        defenseScale: (rawPhys.defenseScale || 1.0) * (isHome ? 1.0 : bossBoost),
        staminaScale: rawPhys.staminaScale || 1.0
      };

      return {
        id: data.id || `${team}_${idx}`,
        name: data.name || (isHome ? `PLAYER ${idx + 1}` : `CPU ${idx + 1}`),
        role,
        pos: role.toUpperCase(),
        team,
        skills: Array.isArray(data.skills) ? data.skills : [],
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
        slideRecoveryTimer: 0,
        slideWonBall: false,
        stealCooldown: 0,
        feintTimer: 0,
        feintType: null,
        fallTimer: 0,
        knockVx: 0,
        knockVz: 0,
        slideVx: 0,
        slideVz: 0,
        headerTimer: 0,
        receiveTimer: 0,
        aiThinkTimer: 0.25,
        isMatchUp: false
      };
    };

    const fullHome = homeForm.map((slot, i) => createPlayerObj(slot, i, 'home', homeRoster));
    const fullAway = awayForm.map((slot, i) => createPlayerObj(slot, i, 'away', awayRoster));

    if (matchMode === 'street3') {
      const pick3 = (arr) => {
        const gk = arr.find(p => p.role === 'gk') || arr[0];
        const cf = arr.find(p => p.role === 'cf') || arr[arr.length - 1];
        const mid = arr.find(p => ['cm', 'cmf', 'dmf', 'omf', 'amf', 'cb'].includes(p.role) && p !== gk && p !== cf) || arr[1];
        return [gk, mid, cf];
      };
      this.homePlayers = pick3(fullHome);
      this.awayPlayers = pick3(fullAway);
    } else {
      this.homePlayers = fullHome;
      this.awayPlayers = fullAway;
    }

    this.allPlayers = [...this.homePlayers, ...this.awayPlayers];

    window.Renderer3D.syncPlayersList(this.allPlayers);
    this.activePlayer = this.homePlayers.find(p => p.role === 'cf') || this.homePlayers[this.homePlayers.length - 1] || this.homePlayers[0];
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
      p.slideRecoveryTimer = 0;
      p.slideWonBall = false;
      p.stealCooldown = 0;
      p.feintTimer = 0;
      p.feintType = null;
      p.fallTimer = 0;
      p.knockVx = 0;
      p.knockVz = 0;
      p.headerTimer = 0;
      p.receiveTimer = 0;
      p.isMatchUp = false;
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
    this.ball.lowScreamer = false;
    this.ball.kickIgnoreTimer = 0;
    this.autoSwitchTimer = 0;
    this.passTargetPlayer = null;
    this.pendingAction = null;
    this.resetCharge();

    const striker = kickoffTeam === 'home'
      ? (this.homePlayers.find(p => p.role === 'cf') || this.homePlayers[this.homePlayers.length - 1])
      : (this.awayPlayers.find(p => p.role === 'cf') || this.awayPlayers[this.awayPlayers.length - 1]);

    if (striker) {
      striker.x = kickoffTeam === 'home' ? -0.6 : 0.6;
      striker.z = 0;
      this.ball.owner = striker;
      this.ball.lastKicker = striker;
      if (kickoffTeam === 'home') this.activePlayer = striker;
    }
  },

  checkOutOfBounds() {
    if (this.ball.inGoalNet || this.ball.owner) return;
    const P = window.PITCH_CONST;
    const lastTeam = (this.ball.lastKicker && this.ball.lastKicker.team) ? this.ball.lastKicker.team : 'home';
    const restartTeam = lastTeam === 'home' ? 'away' : 'home';

    if (Math.abs(this.ball.z) > P.HALF_H + 0.5) {
      const zPos = this.ball.z > 0 ? P.HALF_H - 1.2 : -P.HALF_H + 1.2;
      const xPos = Math.max(-P.HALF_W + 2, Math.min(P.HALF_W - 2, this.ball.x));
      this.triggerSetPiece('THROW IN', restartTeam, xPos, zPos);
      return;
    }

    if (Math.abs(this.ball.x) > P.HALF_W + 0.6) {
      const isRightSide = this.ball.x > 0;
      if ((isRightSide && lastTeam === 'away') || (!isRightSide && lastTeam === 'home')) {
        const cx = isRightSide ? P.HALF_W - 1.4 : -P.HALF_W + 1.4;
        const cz = this.ball.z >= 0 ? P.HALF_H - 1.4 : -P.HALF_H + 1.4;
        this.triggerSetPiece('CORNER KICK', restartTeam, cx, cz);
      } else {
        const gx = isRightSide ? P.HALF_W - 5.5 : -P.HALF_W + 5.5;
        this.triggerSetPiece('GOAL KICK', restartTeam, gx, 0);
      }
    }
  },

  triggerSetPiece(label, team, x, z) {
    this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
    this.ball.x = x; this.ball.y = window.PITCH_CONST.BALL_R; this.ball.z = z;
    this.ball.kickIgnoreTimer = 0;
    this.ball.lowScreamer = false;
    this.pendingAction = null;
    this.passTargetPlayer = null;
    this.resetCharge();

    const teamPlayers = team === 'home' ? this.homePlayers : this.awayPlayers;
    let kicker = null;
    if (label === 'GOAL KICK') {
      kicker = teamPlayers.find(p => p.role === 'gk') || teamPlayers[0];
    } else {
      kicker = window.AITactics.getClosestPlayer(teamPlayers.filter(p => p.role !== 'gk'), x, z) || teamPlayers[0];
    }

    kicker.x = x;
    kicker.z = z;
    kicker.vx = 0; kicker.vz = 0;
    kicker.facingX = team === 'home' ? 1 : -1;
    kicker.facingZ = 0;
    this.ball.owner = kicker;
    this.ball.lastKicker = kicker;

    if (team === 'home') {
      this.activePlayer = kicker;
    }

    window.MatchHUD.showBanner(`${label}!`, 1.4, team === 'home' ? '#38bdf8' : '#f87171');
    if (window.SoundFX) window.SoundFX.playWhistle(false);
  },

  startNewMatch() {
    this.scoreHome = 0;
    this.scoreAway = 0;
    this.matchTime = 0;
    this.isGoldenGoal = false;
    this.lastControlMode = null;
    this.setupTeams();
    this.resetKickoff('home');
    this.state = 'playing';

    this.setTouchVisible(true);
    window.MatchHUD.show();
    const mode = (window.GameData && window.GameData.save && window.GameData.save.matchMode) ? window.GameData.save.matchMode : 'free';
    const banner = mode === 'street3' ? '3vs3 KICK OFF!' : (mode === 'boss' ? 'BOSS MATCH!' : 'KICK OFF!');
    const bColor = mode === 'boss' ? '#ef4444' : (mode === 'street3' ? '#4ade80' : '#38bdf8');
    window.MatchHUD.showBanner(banner, 1.2, bColor);
    if (window.SoundFX) window.SoundFX.playWhistle(false);
  },

  doPlayerPass(p, isThrough, isFly = false, power = 0.5) {
    const inp = this.getInputDir();
    const dirX = inp.moving ? inp.x : p.facingX;
    const dirZ = inp.moving ? inp.z : p.facingZ;
    const pw = Math.max(0.15, Math.min(1.0, power));
    const passMul = (p.phys && p.phys.passPower) ? p.phys.passPower : 1.0;
    const passAcc = (p.phys && p.phys.passAccuracy) ? p.phys.passAccuracy : 0.92;
    const isEdgeCross = isFly && this.hasSkill(p, 'edge_cross');

    const bestMate = this.findBestPassTarget(p);
    let targetX, targetZ, passSpeed, loftY;

    if (bestMate) {
      const rawDist = Math.hypot(bestMate.x - p.x, bestMate.z - p.z);
      if (isFly) {
        const g = (window.PHYSICS_CONST && window.PHYSICS_CONST.GRAVITY) ? window.PHYSICS_CONST.GRAVITY : 13.2;
        loftY = isEdgeCross ? (5.4 + pw * 5.2) : (6.2 + pw * 7.8);
        const flightTime = Math.max(0.60, (2 * loftY) / g);
        const leadScale = Math.min(0.45, flightTime * 0.35);
        targetX = bestMate.x + bestMate.vx * leadScale;
        targetZ = bestMate.z + bestMate.vz * leadScale;
        const exactDist = Math.hypot(targetX - p.x, targetZ - p.z);
        passSpeed = Math.max(16, Math.min(42, (exactDist / flightTime) * (isEdgeCross ? 1.18 : 0.96) * passMul));
        bestMate.receiveTimer = 2.0;
      } else {
        passSpeed = (24 + rawDist * 0.30 + pw * 16) * passMul;
        const leadTime = Math.min(0.75, rawDist / Math.max(10, passSpeed));
        targetX = bestMate.x + bestMate.vx * leadTime;
        targetZ = bestMate.z + bestMate.vz * leadTime;
        loftY = isThrough ? (0.6 + pw * 1.4) : 0.25;
        if (isThrough) {
          targetX += (4.5 + pw * 7.5) * (dirX >= -0.1 ? 1 : -0.5);
          targetZ += dirZ * (2.5 + pw * 3.0);
          bestMate.receiveTimer = 1.3;
        } else {
          bestMate.receiveTimer = 1.05;
        }
      }
      this.passTargetPlayer = bestMate;
    } else {
      passSpeed = (isFly ? (isEdgeCross ? (24 + pw * 18) : (18 + pw * 16)) : (24 + pw * 20)) * passMul;
      targetX = p.x + dirX * (16 + pw * 16);
      targetZ = p.z + dirZ * (16 + pw * 16);
      loftY = isFly ? (isEdgeCross ? (5.4 + pw * 5.2) : (6.2 + pw * 7.8)) : 0.25;
      this.passTargetPlayer = null;
    }

    const spread = Math.max(0, (1.0 - passAcc) * (isFly ? 4.8 : 2.6));
    if (spread > 0.05) {
      targetX += (Math.random() - 0.5) * spread * 2;
      targetZ += (Math.random() - 0.5) * spread * 2;
    }

    this.ball.lastKicker = p;
    window.PhysicsEngine.kickBall(this.ball, p, targetX, targetZ, {
      speed: passSpeed,
      loftY,
      topSpin: isEdgeCross ? 1.55 : 0
    });
    if (window.SoundFX) window.SoundFX.playKick(isFly ? 0.85 : (isThrough ? 0.78 : 0.62));

    if (bestMate) {
      this.activePlayer = bestMate;
      this.autoSwitchTimer = 0.65;
    }
  },

  doPlayerShoot(p, isCurve = false, power = 0.6) {
    const P = window.PITCH_CONST;
    const inp = this.getInputDir();
    const goalX = P.HALF_W;
    const halfGW = P.GOAL_W / 2;
    const pw = Math.max(0.15, Math.min(1.0, power));

    const hasBlitzCurve = this.hasSkill(p, 'blitz_curve');
    const hasLowScreamer = this.hasSkill(p, 'low_screamer');

    let targetZ = 0;
    if (inp.z < -0.2) targetZ = -halfGW * 0.75;
    else if (inp.z > 0.2) targetZ = halfGW * 0.75;
    else targetZ = p.z >= 0 ? -halfGW * 0.72 : halfGW * 0.72;

    // ★体の向きとゴール方向の角度ペナルティ（後ろ向きシュートは威力・精度ダウン）
    const gdx = goalX - p.x;
    const gdz = targetZ - p.z;
    const gDist = Math.max(0.1, Math.hypot(gdx, gdz));
    const facingDot = (p.facingX * gdx + p.facingZ * gdz) / gDist;
    let bodyPowerMult = 1.0;
    if (facingDot < 0.0) {
      // ほぼ真後ろ〜斜め後ろ向き
      bodyPowerMult = 0.52;
      targetZ += (Math.random() - 0.5) * 6.5;
    } else if (facingDot < 0.45) {
      // 真横付近
      bodyPowerMult = 0.80;
      targetZ += (Math.random() - 0.5) * 2.2;
    }

    let curve = 0;
    let topSpin = 0.45 + pw * 0.35;
    let isBlitz = false;
    let isLow = false;

    if (isCurve) {
      if (hasBlitzCurve) {
        isBlitz = true;
        if (p.z >= 0) {
          targetZ = halfGW * 0.44;
          curve = -(1.95 + pw * 1.15);
        } else {
          targetZ = -halfGW * 0.44;
          curve = (1.95 + pw * 1.15);
        }
        topSpin = 0.75 + pw * 0.42;
      } else {
        if (p.z >= 0) {
          targetZ = halfGW * 0.52;
          curve = -(0.65 + pw * 0.45);
        } else {
          targetZ = -halfGW * 0.52;
          curve = (0.65 + pw * 0.45);
        }
        topSpin = 0.65 + pw * 0.35;
      }
    } else if (hasLowScreamer) {
      isLow = true;
      topSpin = 0.1;
      curve = 0;
    } else if (Math.abs(p.z) > 6) {
      curve = p.z > 0 ? -0.35 : 0.35;
    }

    const baseKick = p.phys ? p.phys.kickSpeed : 38;
    const rawSpeed = isBlitz
      ? baseKick * (1.18 + pw * 0.62)
      : (isLow
        ? baseKick * (1.30 + pw * 0.80)
        : (isCurve ? baseKick * (1.02 + pw * 0.50) : baseKick * (1.12 + pw * 0.78)));
    const shootSpeed = rawSpeed * bodyPowerMult;

    const loftY = isBlitz
      ? (5.2 + pw * 3.8)
      : (isLow
        ? 0.16
        : (isCurve ? (2.6 + pw * 2.4) : (2.2 + pw * 3.2)));

    this.ball.lastKicker = p;
    window.PhysicsEngine.kickBall(this.ball, p, goalX, targetZ, {
      speed: shootSpeed,
      loftY,
      curve,
      topSpin,
      lowScreamer: isLow
    });
    if (window.SoundFX) window.SoundFX.playKick(isLow ? 1.0 : (0.85 + pw * 0.25));
  },

  doPlayerSlide(p) {
    if (p.slideTimer > 0 || p.slideRecoveryTimer > 0 || (p.slideCooldown && p.slideCooldown > 0)) return;
    const inp = this.getInputDir();
    const dirX = inp.moving ? inp.x : p.facingX;
    const dirZ = inp.moving ? inp.z : p.facingZ;

    const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
    const defBonus = Math.max(0, defScale - 1.0);

    p.slideTimer = 0.28 + defBonus * 0.22;
    p.slideCooldown = Math.max(2.6, 4.4 - defBonus * 1.8);
    p.slideWonBall = false;

    const slideSpeed = 9.2 + defBonus * 8.5;
    p.slideVx = dirX * slideSpeed;
    p.slideVz = dirZ * slideSpeed;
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

    if (this.ball.owner && this.ball.owner.team === 'home') {
      if (this.ball.owner.role === 'gk' && this.activePlayer !== this.ball.owner) {
        this.activePlayer = this.ball.owner;
      }
      return;
    }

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

  // ★能力値連動ドリブル（ただの走りから脱却）
  updateBallAttachment() {
    const owner = this.ball.owner;
    if (!owner) return;

    const spd = Math.hypot(owner.vx || 0, owner.vz || 0);
    const isMoving = spd > 0.6;
    const baseDrib = (owner.phys && owner.phys.dribbleSpeed) ? owner.phys.dribbleSpeed : 7.5;
    const isDash = isMoving && spd > baseDrib * 1.05;

    const touchWave = isMoving ? Math.abs(Math.sin((owner.runCycle || 0) * 1.35)) : 0;
    const baseOffset = 0.62;
    const pushDist = isDash ? 0.68 : (isMoving ? 0.34 : 0.0);
    const offset = baseOffset + touchWave * pushDist;

    const sideWave = isMoving ? Math.sin((owner.runCycle || 0) * 0.68) * 0.14 : 0;
    const sideX = -owner.facingZ * sideWave;
    const sideZ = owner.facingX * sideWave;

    const targetX = owner.x + owner.facingX * offset + sideX;
    const targetZ = owner.z + owner.facingZ * offset + sideZ;

    this.ball.x += (targetX - this.ball.x) * 0.45;
    this.ball.z += (targetZ - this.ball.z) * 0.45;
    this.ball.y = window.PITCH_CONST.BALL_R + (isMoving ? touchWave * 0.05 : 0);

    if (isMoving) {
      this.ball.spinX = spd * 0.4;
    }
  },

  executePendingAction(p) {
    if (!this.pendingAction || p.team !== 'home') return;
    const act = this.pendingAction;
    this.pendingAction = null;
    if (act.type === 'pass') this.doPlayerPass(p, false, false, act.power);
    else if (act.type === 'through') this.doPlayerPass(p, true, false, act.power);
    else if (act.type === 'fly') this.doPlayerPass(p, false, true, act.power);
    else if (act.type === 'shoot') this.doPlayerShoot(p, false, act.power);
    else if (act.type === 'curve') this.doPlayerShoot(p, true, act.power);
  },

  checkLooseBallPickup() {
    if (this.ball.owner || this.ball.kickIgnoreTimer > 0 || this.ball.inGoalNet) return;

    const ballSpeed = Math.hypot(this.ball.vx, this.ball.vz);
    const isHardShot = ballSpeed > 36;
    const isOpponentPass = (p) => this.ball.lastKicker && this.ball.lastKicker.team !== p.team && !isHardShot;

    let closest = null;
    let bestD = 999;

    for (let i = 0; i < this.allPlayers.length; i++) {
      const p = this.allPlayers[i];
      if (p.fallTimer > 0) continue;
      const isGK = p.role === 'gk';

      if (isGK) {
        if (this.ball.y > 4.0) continue;
        const gkRange = isHardShot ? 3.4 : 2.9;
        const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
        if (d < gkRange && d < bestD) { bestD = d; closest = p; }
        continue;
      }

      if (this.ball.y > 1.85) continue;
      const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;

      const interceptBonus = (isOpponentPass(p) && this.ball.y < 1.15) ? (p.isMatchUp ? 0.22 : 0.08) : 0;
      const baseRange = (p.isMatchUp ? 1.62 : 1.40) * (0.85 + defScale * 0.14) + interceptBonus;
      const pickupRange = isHardShot ? baseRange * 0.42 : baseRange;
      const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
      if (d < pickupRange && d < bestD) { bestD = d; closest = p; }
    }

    if (closest) {
      this.ball.owner = closest;
      this.ball.lastKicker = closest;
      this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
      this.ball.lowScreamer = false;
      this.passTargetPlayer = null;
      if (closest.team === 'home') {
        this.activePlayer = closest;
        if (this.pendingAction) {
          this.executePendingAction(closest);
        }
      } else {
        this.pendingAction = null;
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

      if (this.feintState.dashFlickTimer > 0) {
        this.feintState.dashFlickTimer = Math.max(0, this.feintState.dashFlickTimer - dt);
      }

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

      if (this.chargeState.active) {
        this.chargeState.power = Math.min(1.0, this.chargeState.power + dt / Math.max(0.1, this.chargeState.duration));
      }

      if (this.pendingAction) {
        this.pendingAction.timer -= dt;
        if (this.isHomeAttacking() && this.activePlayer && (this.pendingAction.type === 'shoot' || this.pendingAction.type === 'curve') && this.canDoHeader(this.activePlayer)) {
          this.doHeaderShoot(this.activePlayer);
        } else if (this.pendingAction.timer <= 0) {
          this.pendingAction = null;
        }
      }

      this.updateAutoCursor(dt);
      this.updateActionButtonLabels();

      if (this.activePlayer && this.chargeState.active && ['pass', 'through', 'fly'].includes(this.chargeState.type)) {
        this.passTargetPlayer = this.findBestPassTarget(this.activePlayer);
      } else if (this.ball.owner) {
        this.passTargetPlayer = null;
      }

      if (this.activePlayer) {
        const p = this.activePlayer;
        if (p.feintTimer > 0) p.feintTimer = Math.max(0, p.feintTimer - dt);

        const inp = this.getInputDir();
        const attackingNow = this.isHomeAttacking();
        const isDash = (this.touchDash || this.keys['ShiftLeft'] || this.keys['ShiftRight']) && inp.moving && p.stamina > 0.05;
        const staScale = (p.phys && p.phys.staminaScale) ? p.phys.staminaScale : 1.0;

        const isShiclessDef = !attackingNow && this.hasSkill(p, 'shicless_dash');
        const staDrainMult = isShiclessDef ? 0.35 : 1.0;
        if (isDash) p.stamina = Math.max(0, p.stamina - (dt * 0.22 * staDrainMult) / staScale);
        else p.stamina = Math.min(1, p.stamina + dt * 0.14);

        const hasBall = this.ball.owner === p;
        p.isMatchUp = !attackingNow && !hasBall && this.touchMatchUp;

        const isMomentum = hasBall
          && this.hasSkill(p, 'momentum_dribble')
          && window.AITactics.isInOpponentPenaltyBox(p);

        const baseMoveSpd = hasBall
          ? ((p.phys && p.phys.dribbleSpeed) ? p.phys.dribbleSpeed : 7.5)
          : ((p.phys && p.phys.maxSpeed) ? p.phys.maxSpeed : 7.68);
        const moveSpd = isMomentum ? baseMoveSpd * 1.22 : baseMoveSpd;

        let targetVx = inp.x * moveSpd * (isDash ? 1.22 : 0.96);
        let targetVz = inp.z * moveSpd * (isDash ? 1.22 : 0.96);

        // ★守備ダッシュ時の慣性（急反転しづらくして、フェイントや切り返しで抜ける）
        if (!attackingNow && isDash && inp.moving) {
          targetVx = p.vx * 0.62 + targetVx * 0.38;
          targetVz = p.vz * 0.62 + targetVz * 0.38;
        }

        if (p.feintTimer > 0) {
          // フェイント発動中は加速方向を維持してキレを出す
          targetVx = p.vx;
          targetVz = p.vz;
        } else if (this.chargeState.active && hasBall) {
          const decel = this.chargeState.type === 'shoot' || this.chargeState.type === 'curve'
            ? Math.pow(0.06, dt)
            : Math.pow(0.16, dt);
          targetVx = p.vx * decel;
          targetVz = p.vz * decel;
        } else if (p.isMatchUp) {
          const bx = this.ball.x - p.x;
          const bz = this.ball.z - p.z;
          const bDist = Math.hypot(bx, bz);
          if (bDist > 0.1) {
            p.facingX = bx / bDist;
            p.facingZ = bz / bDist;
          }
          const coverX = this.ball.x - 1.5 - p.x;
          const coverZ = this.ball.z - p.z;
          const cDist = Math.max(0.1, Math.hypot(coverX, coverZ));
          const assistVx = (coverX / cDist) * moveSpd * 0.45;
          const assistVz = (coverZ / cDist) * moveSpd * 0.45;
          targetVx = (inp.x * moveSpd * 0.88 + assistVx) * 0.62;
          targetVz = (inp.z * moveSpd * 0.88 + assistVz) * 0.62;

          const defScale = (p.phys && p.phys.defenseScale) ? p.phys.defenseScale : 1.0;
          const ownerShield = (this.ball.owner && window.AITactics.getEffectiveDribbleShield)
            ? window.AITactics.getEffectiveDribbleShield(this.ball.owner, this.homePlayers)
            : ((this.ball.owner && this.ball.owner.phys && this.ball.owner.phys.dribbleShield) ? this.ball.owner.phys.dribbleShield : 1.0);
          const stealRange = (1.32 + Math.max(0, defScale - 1.0) * 0.75) / Math.max(0.78, ownerShield);
          const oDist = this.ball.owner
            ? Math.hypot(this.ball.owner.x - p.x, this.ball.owner.z - p.z)
            : 999;
          const bodyStealRange = 1.18 / Math.max(0.82, ownerShield);

          if (this.ball.owner && this.ball.owner.team === 'away' && (bDist < stealRange || oDist < bodyStealRange)) {
            const prevOwner = this.ball.owner;
            if (window.AITactics && window.AITactics.applyStealKnockback) {
              window.AITactics.applyStealKnockback(p, prevOwner);
            } else {
              prevOwner.stealCooldown = 1.1;
            }
            this.ball.owner = p;
            this.ball.lastKicker = p;
            this.ball.vx = 0; this.ball.vy = 0; this.ball.vz = 0;
          }
        }

        window.AITactics.steerPlayer(p, targetVx, targetVz, dt, this.ball, this.awayPlayers);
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
      this.checkOutOfBounds();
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

    window.Renderer3D.renderFrame(
      this.allPlayers,
      this.ball,
      this.state === 'playing' ? this.activePlayer : null,
      dt,
      this.elapsedSec,
      this.passTargetPlayer
    );
    window.MatchHUD.update({
      scoreHome: this.scoreHome,
      scoreAway: this.scoreAway,
      matchTime: this.matchTime,
      isGoldenGoal: this.isGoldenGoal,
      activePlayer: this.activePlayer,
      allPlayers: this.allPlayers,
      ball: this.ball,
      chargeState: this.chargeState
    }, dt);

    requestAnimationFrame((t) => this.loop(t));
  }
};
window.addEventListener('DOMContentLoaded', () => {
  GameApp.init();
});
