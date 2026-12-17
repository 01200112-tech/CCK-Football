// =========================================================
// ui/hud.js（UI被り解消・溜めパワーゲージバー・ミニマップ・完全版）
// =========================================================

window.MatchHUD = {
  root: null,
  els: {},
  radarCtx: null,
  bannerTimer: 0,

  init(containerId = 'game-hud') {
    let el = document.getElementById(containerId);
    if (!el) {
      el = document.createElement('div');
      el.id = containerId;
      document.body.appendChild(el);
    }
    this.root = el;

    this.root.style.cssText = `
      position: fixed; inset: 0; pointer-events: none;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #fff; z-index: 20; display: none;
    `;

    this.root.innerHTML = `
      <!-- 左上：操作中選手名＆スタミナバー（スティックと被らない位置） -->
      <div style="
        position: absolute; top: 14px; left: 16px;
        background: rgba(15,23,42,0.85);
        border-left: 4px solid #38bdf8;
        padding: 7px 12px; border-radius: 0 8px 8px 0;
        min-width: 150px;
        box-shadow: 0 6px 18px rgba(0,0,0,0.38);
        backdrop-filter: blur(6px);
      ">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span id="hud-player-name" style="font-size: 13px; font-weight: 800; white-space:nowrap;">PLAYER</span>
          <span id="hud-player-pos" style="font-size: 11px; font-weight: 700; color: #38bdf8;">CF</span>
        </div>
        <div style="margin-top: 5px; width: 100%; height: 6px; background: rgba(255,255,255,0.18); border-radius: 4px; overflow: hidden;">
          <div id="hud-stamina" style="width: 100%; height: 100%; background: linear-gradient(90deg, #22c55e, #86efac); transition: width 0.1s linear;"></div>
        </div>
      </div>

      <!-- 上部中央：スコアボード -->
      <div style="
        position: absolute; top: 14px; left: 50%; transform: translateX(-50%);
        display: flex; align-items: center; gap: 0;
        background: rgba(15, 23, 42, 0.88);
        border: 1px solid rgba(255,255,255,0.16);
        border-radius: 10px; overflow: hidden;
        box-shadow: 0 8px 24px rgba(0,0,0,0.45);
        backdrop-filter: blur(8px);
      ">
        <div style="padding: 8px 16px; background: linear-gradient(90deg, #1d4ed8, #2563eb); font-weight: 800; font-size: 14px; letter-spacing: 0.04em;">
          YOU
        </div>
        <div id="hud-score" style="padding: 6px 18px; font-size: 22px; font-weight: 900; letter-spacing: 0.12em; background: #0f172a;">
          0 - 0
        </div>
        <div style="padding: 8px 16px; background: linear-gradient(90deg, #dc2626, #b91c1c); font-weight: 800; font-size: 14px; letter-spacing: 0.04em;">
          CPU
        </div>
        <div id="hud-timer" style="padding: 8px 14px; font-size: 15px; font-weight: 700; color: #facc15; background: rgba(30,41,59,0.95); min-width: 68px; text-align: center;">
          00:00
        </div>
      </div>

      <!-- 中央イベントバナー（GOAL!! / KICK OFF / FULL TIME） -->
      <div id="hud-banner" style="
        position: absolute; top: 36%; left: 50%; transform: translate(-50%, -50%) scale(0.9);
        padding: 14px 42px; border-radius: 12px;
        background: linear-gradient(135deg, rgba(15,23,42,0.94), rgba(30,41,59,0.92));
        border: 2px solid #facc15;
        font-size: 40px; font-weight: 900; letter-spacing: 0.12em; color: #facc15;
        text-shadow: 0 4px 18px rgba(250,204,21,0.5);
        box-shadow: 0 12px 40px rgba(0,0,0,0.65);
        opacity: 0; transition: opacity 0.2s ease, transform 0.2s ease;
        white-space: nowrap;
      ">GOAL!!</div>

      <!-- ★パス・シュート溜めパワーゲージバー（レーダーのすぐ上） -->
      <div id="hud-charge-wrap" style="
        position: absolute; bottom: 162px; left: 50%; transform: translateX(-50%);
        width: 210px; padding: 6px 10px; border-radius: 8px;
        background: rgba(15,23,42,0.88);
        border: 1px solid rgba(255,255,255,0.22);
        box-shadow: 0 6px 18px rgba(0,0,0,0.45);
        opacity: 0; transition: opacity 0.1s ease;
      ">
        <div style="display:flex; justify-content:space-between; font-size:10px; font-weight:800; letter-spacing:0.06em; margin-bottom:4px;">
          <span id="hud-charge-label" style="color:#facc15;">POWER</span>
          <span id="hud-charge-pct" style="color:#e2e8f0;">0%</span>
        </div>
        <div style="width:100%; height:8px; background:rgba(255,255,255,0.16); border-radius:4px; overflow:hidden;">
          <div id="hud-charge-fill" style="width:0%; height:100%; background:linear-gradient(90deg, #22c55e, #facc15, #ef4444);"></div>
        </div>
      </div>

      <!-- 中央下：ミニマップ（レーダー） -->
      <canvas id="hud-radar" width="210" height="136" style="
        position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%);
        border-radius: 8px;
        border: 1.5px solid rgba(255,255,255,0.3);
        background: rgba(15, 45, 25, 0.78);
        box-shadow: 0 6px 20px rgba(0,0,0,0.45);
      "></canvas>
    `;

    this.els = {
      score: document.getElementById('hud-score'),
      timer: document.getElementById('hud-timer'),
      banner: document.getElementById('hud-banner'),
      playerName: document.getElementById('hud-player-name'),
      playerPos: document.getElementById('hud-player-pos'),
      stamina: document.getElementById('hud-stamina'),
      chargeWrap: document.getElementById('hud-charge-wrap'),
      chargeLabel: document.getElementById('hud-charge-label'),
      chargePct: document.getElementById('hud-charge-pct'),
      chargeFill: document.getElementById('hud-charge-fill'),
      radar: document.getElementById('hud-radar')
    };
    this.radarCtx = this.els.radar.getContext('2d');
  },

  show() {
    if (this.root) this.root.style.display = 'block';
  },

  hide() {
    if (this.root) this.root.style.display = 'none';
  },

  showBanner(text, duration = 1.6, color = '#facc15') {
    if (!this.els.banner) return;
    this.els.banner.textContent = text;
    this.els.banner.style.color = color;
    this.els.banner.style.borderColor = color;
    this.els.banner.style.opacity = '1';
    this.els.banner.style.transform = 'translate(-50%, -50%) scale(1)';
    this.bannerTimer = duration;
  },

  update(state, dt) {
    if (!this.root || this.root.style.display === 'none') return;

    // スコア更新
    this.els.score.textContent = `${state.scoreHome} - ${state.scoreAway}`;

    // タイマー更新（MM:SS）
    const sec = Math.max(0, Math.floor(state.matchTime));
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    this.els.timer.textContent = state.isGoldenGoal ? `ET ${m}:${s}` : `${m}:${s}`;

    // アクティブ選手情報＆スタミナ
    if (state.activePlayer) {
      this.els.playerName.textContent = state.activePlayer.name || 'PLAYER';
      this.els.playerPos.textContent = state.activePlayer.pos || state.activePlayer.role.toUpperCase();
      const stam = Math.max(0, Math.min(100, (state.activePlayer.stamina !== undefined ? state.activePlayer.stamina : 1) * 100));
      this.els.stamina.style.width = `${stam}%`;
      this.els.stamina.style.background = stam > 35
        ? 'linear-gradient(90deg, #22c55e, #86efac)'
        : 'linear-gradient(90deg, #ef4444, #f97316)';
    }

    // パワーゲージ更新
    if (this.els.chargeWrap) {
      const cs = state.chargeState;
      if (cs && cs.active) {
        const pct = Math.round(Math.max(0, Math.min(1, cs.power)) * 100);
        const labelMap = {
          pass: 'PASS',
          through: 'THROUGH',
          fly: 'FLY PASS',
          shoot: 'SHOOT',
          curve: 'CURVE'
        };
        this.els.chargeLabel.textContent = labelMap[cs.type] || 'POWER';
        this.els.chargePct.textContent = `${pct}%`;
        this.els.chargeFill.style.width = `${pct}%`;
        this.els.chargeWrap.style.opacity = '1';
      } else {
        this.els.chargeWrap.style.opacity = '0';
      }
    }

    // バナー自動非表示
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.els.banner.style.opacity = '0';
        this.els.banner.style.transform = 'translate(-50%, -50%) scale(0.9)';
      }
    }

    // ミニマップ描画
    this.drawRadar(state.allPlayers, state.ball, state.activePlayer);
  },

  drawRadar(players, ball, activePlayer) {
    const ctx = this.radarCtx;
    if (!ctx) return;
    const w = this.els.radar.width;
    const h = this.els.radar.height;
    const P = window.PITCH_CONST;

    ctx.clearRect(0, 0, w, h);

    // ピッチ白線
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(w / 2, 4);
    ctx.lineTo(w / 2, h - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
    ctx.stroke();

    const toX = (x) => ((x + P.HALF_W) / P.W) * (w - 12) + 6;
    const toY = (z) => ((z + P.HALF_H) / P.H) * (h - 12) + 6;

    // 選手ドット
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      const rx = toX(p.x);
      const ry = toY(p.z);
      ctx.beginPath();
      ctx.arc(rx, ry, p === activePlayer ? 4.5 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = p.team === 'home' ? '#38bdf8' : '#ef4444';
      ctx.fill();
      if (p === activePlayer) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // ボール
    if (ball) {
      ctx.beginPath();
      ctx.arc(toX(ball.x), toY(ball.z), 3.0, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
    }
  }
};
