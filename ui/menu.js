// =========================================================
// ui/menu.js
// ホーム画面・戦術/フォーメーション選択・試合終了リザルト画面
// =========================================================

window.GameMenu = {
  root: null,
  onStartMatch: null,
  onReturnHome: null,

  init(callbacks = {}) {
    this.onStartMatch = callbacks.onStartMatch || (() => {});
    this.onReturnHome = callbacks.onReturnHome || (() => {});

    let el = document.getElementById('game-menu');
    if (!el) {
      el = document.createElement('div');
      el.id = 'game-menu';
      document.body.appendChild(el);
    }
    this.root = el;
    this.root.style.cssText = `
      position: fixed; inset: 0; z-index: 30;
      display: flex; align-items: center; justify-content: center;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #f8fafc;
      background: radial-gradient(circle at center, rgba(15, 23, 42, 0.72), rgba(2, 6, 23, 0.94));
      backdrop-filter: blur(6px);
    `;

    this.renderHome();
  },

  showHome() {
    if (!this.root) return;
    this.renderHome();
    this.root.style.display = 'flex';
  },

  hide() {
    if (this.root) this.root.style.display = 'none';
  },

  renderHome() {
    const cfg = window.MATCH_CONFIG || {
      homeFormation: '4-3-3',
      homeStyle: 'short_counter',
      homeLevel: 'normal'
    };

    this.root.innerHTML = `
      <div style="
        width: min(92vw, 540px);
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(56, 189, 248, 0.35);
        border-radius: 16px;
        padding: 32px 28px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.65);
        text-align: center;
      ">
        <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.25em; color: #38bdf8; margin-bottom: 6px;">
          3D TACTICAL SOCCER
        </div>
        <h1 style="
          margin: 0 0 24px; font-size: 38px; font-weight: 900; letter-spacing: 0.05em;
          background: linear-gradient(90deg, #ffffff, #38bdf8);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        ">CCK FOOTBALL</h1>

        <div style="display: grid; gap: 12px; text-align: left; margin-bottom: 24px;">
          <label style="display:flex; justify-content:space-between; align-items:center; background:rgba(30,41,59,0.8); padding:10px 14px; border-radius:10px;">
            <span style="font-size:13px; font-weight:700; color:#cbd5e1;">フォーメーション</span>
            <select id="menu-formation" style="background:#0f172a; color:#fff; border:1px solid #475569; border-radius:6px; padding:6px 10px; font-weight:700;">
              <option value="4-3-3" ${cfg.homeFormation === '4-3-3' ? 'selected' : ''}>4-3-3（バランス）</option>
              <option value="4-2-1-3" ${cfg.homeFormation === '4-2-1-3' ? 'selected' : ''}>4-2-1-3（超攻撃型）</option>
            </select>
          </label>

          <label style="display:flex; justify-content:space-between; align-items:center; background:rgba(30,41,59,0.8); padding:10px 14px; border-radius:10px;">
            <span style="font-size:13px; font-weight:700; color:#cbd5e1;">チーム戦術</span>
            <select id="menu-style" style="background:#0f172a; color:#fff; border:1px solid #475569; border-radius:6px; padding:6px 10px; font-weight:700;">
              <option value="short_counter" ${cfg.homeStyle === 'short_counter' ? 'selected' : ''}>ショートカウンター</option>
              <option value="possession" ${cfg.homeStyle === 'possession' ? 'selected' : ''}>ポゼッション</option>
              <option value="long_ball" ${cfg.homeStyle === 'long_ball' ? 'selected' : ''}>ロングボール</option>
            </select>
          </label>

          <div style="display:flex; justify-content:space-between; align-items:center; background:rgba(127,29,29,0.35); border:1px solid rgba(239,68,68,0.4); padding:10px 14px; border-radius:10px;">
            <span style="font-size:13px; font-weight:700; color:#fca5a5;">対戦相手CPU</span>
            <span style="font-size:13px; font-weight:900; color:#f87171;">LEGEND（最強）</span>
          </div>
        </div>

        <button id="menu-start-btn" style="
          width: 100%; padding: 15px 0; border: none; border-radius: 10px;
          background: linear-gradient(90deg, #2563eb, #0ea5e9);
          color: #fff; font-size: 18px; font-weight: 900; letter-spacing: 0.12em;
          cursor: pointer; box-shadow: 0 8px 24px rgba(14,165,233,0.45);
          transition: transform 0.12s ease;
        ">KICK OFF</button>

        <div style="margin-top: 14px; font-size: 11px; color: #94a3b8;">
          WASD/矢印：移動 ｜ Shift：ダッシュ ｜ Space/X：パス ｜ C/W：スルー ｜ Z/Enter：シュート
        </div>
      </div>
    `;

    document.getElementById('menu-start-btn').addEventListener('click', () => {
      if (window.SoundFX) window.SoundFX.unlock();
      const form = document.getElementById('menu-formation').value;
      const style = document.getElementById('menu-style').value;
      if (window.MATCH_CONFIG) {
        window.MATCH_CONFIG.homeFormation = form;
        window.MATCH_CONFIG.homeStyle = style;
      }
      this.hide();
      this.onStartMatch();
    });
  },

  showResult(scoreHome, scoreAway) {
    if (!this.root) return;
    const isWin = scoreHome > scoreAway;
    const isDraw = scoreHome === scoreAway;
    const title = isWin ? 'VICTORY!!' : (isDraw ? 'DRAW' : 'DEFEAT...');
    const color = isWin ? '#facc15' : (isDraw ? '#38bdf8' : '#f87171');

    this.root.innerHTML = `
      <div style="
        width: min(92vw, 440px);
        background: rgba(15, 23, 42, 0.94);
        border: 2px solid ${color};
        border-radius: 16px;
        padding: 32px 24px;
        box-shadow: 0 24px 60px rgba(0,0,0,0.7);
        text-align: center;
      ">
        <div style="font-size: 12px; font-weight: 800; letter-spacing: 0.2em; color: #94a3b8;">FULL TIME</div>
        <h2 style="margin: 8px 0 18px; font-size: 40px; font-weight: 900; color: ${color};">${title}</h2>
        <div style="font-size: 46px; font-weight: 900; letter-spacing: 0.12em; margin-bottom: 24px;">
          ${scoreHome} - ${scoreAway}
        </div>
        <div style="display:flex; gap:10px;">
          <button id="res-rematch-btn" style="
            flex:1; padding: 13px 0; border:none; border-radius:10px;
            background: linear-gradient(90deg, #2563eb, #0ea5e9);
            color:#fff; font-size:15px; font-weight:800; cursor:pointer;
          ">もう1試合</button>
          <button id="res-home-btn" style="
            flex:1; padding: 13px 0; border:1px solid #475569; border-radius:10px;
            background: rgba(30,41,59,0.9);
            color:#e2e8f0; font-size:15px; font-weight:800; cursor:pointer;
          ">ホームへ</button>
        </div>
      </div>
    `;
    this.root.style.display = 'flex';

    document.getElementById('res-rematch-btn').addEventListener('click', () => {
      this.hide();
      this.onStartMatch();
    });
    document.getElementById('res-home-btn').addEventListener('click', () => {
      this.onReturnHome();
    });
  }
};
