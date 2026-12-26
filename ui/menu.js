// =========================================================
// ui/menu.js（1on1廃止＆ミッション3試合ごとコインチケット＆3択無料EPIC・完全版）
// ・1on1 キングを廃止（しあい選択は「3vs3 ストリート」「ボスラッシュ」の2列）
// ・ミッション：3試合ごとにコインチケット抽選
//   (40%:50 / 30%:100 / 10%:500 / 5%ずつ:1000, 2000, 3000, 5000)
// ・ミッション30マス達成：3体から選べる無料EPIC（レオン / アグエロ / ファン・ダイク）
// ・スペシャルレジェンドパック（900コイン・1回限定）＆各種BOX＆スカッド詳細維持
// =========================================================

window.GameMenu = {
  root: null,
  onStartMatch: null,
  onReturnHome: null,
  selectedStarterIdx: null,
  leftDrawer: null,
  duetMode: false,
  lastTapTime: 0,
  lastTapIdx: -1,

  // 30試合達成時の無料EPIC候補（3体）
  missionEpicCandidates: [
    {
      id: 'mission_epic_leao',
      name: 'ラファエル・レオン',
      role: 'lwg',
      rarity: 'EPIC',
      height: 188,
      weight: 81,
      skills: ['blitz_curve'],
      skillLabel: 'ブリッツカーブ',
      desc: 'サイドから切り込んで狙うブリッツカーブが武器。能力値は課金選手より控えめ。',
      stats: { speed: 91, shoot: 83, pass: 79, passAcc: 78, dribble: 89, heading: 76, defense: 52, stamina: 84 }
    },
    {
      id: 'mission_epic_aguero',
      name: 'セルヒオ・アグエロ',
      role: 'cf',
      rarity: 'EPIC',
      height: 173,
      weight: 70,
      skills: ['magnet_feet', 'low_screamer'],
      skillLabel: 'マグネットフィート＆ロースクリーマー',
      desc: '2つの特殊スキルを持つ決定力の鬼。能力値はレオンより少しだけ控えめ。',
      stats: { speed: 85, shoot: 86, pass: 77, passAcc: 78, dribble: 85, heading: 72, defense: 45, stamina: 80 }
    },
    {
      id: 'mission_epic_vandijk',
      name: 'フィルジル・ファン・ダイク',
      role: 'cb',
      rarity: 'EPIC',
      height: 193,
      weight: 92,
      skills: ['power_tackle'],
      skillLabel: 'パワータックル',
      desc: '193cmの長身とパワータックルでゴール前を守る守備の要（おすすめ枠）。',
      stats: { speed: 80, shoot: 62, pass: 78, passAcc: 80, dribble: 74, heading: 89, defense: 89, stamina: 84 }
    }
  ],

  // コインチケット抽選（合計100%）
  rollMissionCoinTicket() {
    const r = Math.random();
    if (r < 0.40) return 50;    // 40%
    if (r < 0.70) return 100;   // 30%
    if (r < 0.80) return 500;   // 10%
    if (r < 0.85) return 1000;  //  5%
    if (r < 0.90) return 2000;  //  5%
    if (r < 0.95) return 3000;  //  5%
    return 5000;                //  5%
  },

  pitchSlots433: [
    { role: 'gk',  top: 88, left: 50 },
    { role: 'lsb', top: 68, left: 16 },
    { role: 'cb',  top: 72, left: 38 },
    { role: 'cb',  top: 72, left: 62 },
    { role: 'rsb', top: 68, left: 84 },
    { role: 'dmf', top: 52, left: 50 },
    { role: 'cmf', top: 38, left: 28 },
    { role: 'cmf', top: 38, left: 72 },
    { role: 'lwg', top: 15, left: 20 },
    { role: 'rwg', top: 15, left: 80 },
    { role: 'cf',  top: 14, left: 50 }
  ],

  formatRoleLabel(role) {
    const r = String(role || '').toUpperCase();
    if (r === 'LB') return 'LSB';
    if (r === 'RB') return 'RSB';
    if (r === 'CM') return 'CMF';
    if (r === 'LM') return 'LMF';
    if (r === 'RM') return 'RMF';
    if (r === 'LW') return 'LWG';
    if (r === 'RW') return 'RWG';
    if (r === 'AMF') return 'OMF';
    return r;
  },

  getRoleFromCoord(top, left) {
    if (top >= 82 && left >= 38 && left <= 62) return 'gk';
    if (top >= 62) {
      if (left < 28) return 'lsb';
      if (left > 72) return 'rsb';
      return 'cb';
    }
    if (top >= 47) {
      if (left < 28) return 'lmf';
      if (left > 72) return 'rmf';
      return 'dmf';
    }
    if (top >= 35) {
      if (left < 28) return 'lmf';
      if (left > 72) return 'rmf';
      return 'cmf';
    }
    if (top >= 23) {
      if (left < 28) return 'lwg';
      if (left > 72) return 'rwg';
      return 'omf';
    }
    if (left < 32) return 'lwg';
    if (left > 68) return 'rwg';
    return 'cf';
  },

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
      width: 100vw; height: 100vh;
      display: flex; flex-direction: column;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #f8fafc;
      background: radial-gradient(circle at top, #0f2942 0%, #071320 55%, #020617 100%);
      overflow: hidden;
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

  showPlayerDetail(player, assignedRole = null) {
    if (!player) return;
    const old = document.getElementById('player-detail-modal');
    if (old) old.remove();

    const st = window.GameData.getEffectiveStats
      ? window.GameData.getEffectiveStats(player, assignedRole)
      : (player.stats || {});
    const isFit = !st.isOutOfPosition;
    const skills = Array.isArray(player.skills) ? player.skills : [];
    const labels = window.SKILL_LABELS || {};
    const duet = Array.isArray(player.positionDuet) && player.positionDuet.length > 0
      ? player.positionDuet.map(r => this.formatRoleLabel(r)).join(' / ')
      : this.formatRoleLabel(player.role);

    const rarityColor = player.rarity === 'BIGTIME' ? '#f59e0b'
      : (player.rarity === 'EPIC' ? '#a855f7'
      : (player.rarity === 'HIGHLIGHT' ? '#0ea5e9' : '#94a3b8'));

    const statRows = [
      ['スピード', st.speed ?? 78],
      ['シュート', st.shoot ?? 78],
      ['パス威力', st.pass ?? 78],
      ['パス精度', st.passAcc ?? 78],
      ['ドリブル', st.dribble ?? 78],
      ['ヘディング', st.heading ?? 72],
      ['ディフェンス', st.defense ?? 78],
      ['スタミナ', st.stamina ?? 78]
    ];

    const modal = document.createElement('div');
    modal.id = 'player-detail-modal';
    modal.style.cssText = `
      position: fixed; inset: 0; z-index: 60;
      background: rgba(2,6,23,0.78);
      display: flex; align-items: center; justify-content: center;
      padding: 16px;
    `;
    modal.innerHTML = `
      <div style="
        width: min(94vw, 390px);
        background: #0f172a;
        border: 2px solid ${rarityColor};
        border-radius: 16px;
        padding: 18px;
        color: #f8fafc;
        box-shadow: 0 20px 50px rgba(0,0,0,0.7);
      ">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
          <div>
            <div style="font-size:11px; font-weight:900; color:${rarityColor}; letter-spacing:0.08em;">${player.rarity}</div>
            <div style="font-size:22px; font-weight:900; margin-top:2px;">${player.name}</div>
            <div style="font-size:12px; color:#cbd5e1; margin-top:4px;">
              身長 <b style="color:#fde047;">${player.height || 180}cm</b>
              ／ 体重 ${player.weight || 75}kg
              ／ 適性: <b style="color:#38bdf8;">${duet}</b>
            </div>
            ${!isFit ? `<div style="font-size:11px; font-weight:900; color:#f87171; margin-top:4px;">※現在の配置（${this.formatRoleLabel(assignedRole)}）は適性外（全能力 -15）</div>` : ''}
          </div>
          <button id="close-player-detail" style="padding:6px 11px; border-radius:8px; border:1px solid #475569; background:#1e293b; color:#fff; font-weight:900; cursor:pointer;">×</button>
        </div>

        <div style="margin-top:14px; padding:10px 12px; border-radius:10px; background:rgba(30,41,59,0.9); border:1px solid #334155;">
          <div style="font-size:12px; font-weight:900; color:#38bdf8; margin-bottom:6px;">特殊スキル</div>
          ${skills.length > 0
            ? skills.map(sk => {
                const info = labels[sk] || { name: sk, desc: '特殊スキル' };
                return `
                  <div style="margin-bottom:6px;">
                    <div style="font-size:13px; font-weight:900; color:#fde047;">・${info.name}</div>
                    <div style="font-size:11px; color:#cbd5e1; margin-left:10px;">${info.desc}</div>
                  </div>
                `;
              }).join('')
            : `<div style="font-size:12px; color:#94a3b8;">なし</div>`
          }
        </div>

        <div style="margin-top:14px; display:grid; grid-template-columns:1fr 1fr; gap:8px;">
          ${statRows.map(([label, val]) => {
            const valColor = val >= 98 ? '#fde047' : (val >= 90 ? '#4ade80' : (val >= 80 ? '#38bdf8' : '#e2e8f0'));
            return `
              <div style="background:rgba(30,41,59,0.85); border:1px solid #334155; border-radius:8px; padding:7px 10px; display:flex; justify-content:space-between; align-items:center;">
                <span style="font-size:11px; color:#cbd5e1; font-weight:700;">${label}</span>
                <span style="font-size:15px; font-weight:900; color:${valColor};">${val}</span>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    const close = () => modal.remove();
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.getElementById('close-player-detail').addEventListener('click', close);
  },

  topBarHtml(title, backBtn = false) {
    const s = window.GameData.save;
    const coins = s.coins;
    const t1 = s.gachaTickets || 0;
    const t10 = s.ticket10s || 0;
    const div = s.division;
    return `
      <div style="
        flex-shrink:0; height:52px; padding:0 16px;
        display:flex; justify-content:space-between; align-items:center;
        background:rgba(2,6,23,0.75); border-bottom:1px solid rgba(56,189,248,0.28);
      ">
        <div style="display:flex; align-items:center; gap:10px;">
          ${backBtn ? `<button id="nav-back-home" style="padding:6px 14px; border-radius:8px; border:1px solid #475569; background:#1e293b; color:#fff; font-weight:800; cursor:pointer;">← 戻る</button>` : ''}
          <span style="font-size:18px; font-weight:900; letter-spacing:0.06em; color:#38bdf8;">${title}</span>
        </div>
        <div style="display:flex; gap:8px; font-size:12px; font-weight:800;">
          <span style="background:rgba(30,41,59,0.95); border:1px solid #475569; padding:4px 10px; border-radius:999px;">DIV ${div}</span>
          <span style="background:rgba(14,165,233,0.22); border:1px solid #38bdf8; color:#bae6fd; padding:4px 10px; border-radius:999px;">🎫 ${t1}</span>
          <span style="background:rgba(168,85,247,0.25); border:1px solid #c084fc; color:#f3e8ff; padding:4px 10px; border-radius:999px;">💎 ${t10}</span>
          <span style="background:rgba(202,138,4,0.25); border:1px solid #facc15; color:#fde047; padding:4px 10px; border-radius:999px;">🪙 ${coins}</span>
        </div>
      </div>
    `;
  },

  renderHome() {
    const s = window.GameData.save;
    const freeReady = window.GameData.canFreeSingle();
    const freeText = window.GameData.freeSingleRemainText();
    const mPts = s.missionPoints || 0;
    const mBadge = s.missionClaimed ? '受取済' : (mPts >= 30 ? '受取OK!' : `${mPts}/30 PT`);
    const nyBox = s.box200 || { remaining: 200, hitsRemaining: 5, first10Free: true };
    const slClaimed = !!s.specialLegendPackClaimed;

    this.root.innerHTML = `
      ${this.topBarHtml('CCK FOOTBALL', false)}
      <div style="flex:1; display:flex; flex-direction:column; gap:12px; padding:12px 14px; min-height:0;">
        <div style="
          flex:1.25; display:flex; flex-direction:column;
          border:1px solid rgba(56,189,248,0.3); border-radius:16px;
          padding:12px; background:rgba(15,23,42,0.72); min-height:0;
        ">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-shrink:0;">
            <span style="font-size:14px; font-weight:900; color:#e2e8f0; letter-spacing:0.05em;">GACHA & PACK（超大型アプデ記念開催中！）</span>
            <span style="font-size:13px; font-weight:800; color:${freeReady ? '#4ade80' : '#facc15'};">
              20分無料単発: ${freeText}
            </span>
          </div>
          <div style="flex:1; display:grid; grid-template-columns:repeat(5, 1fr); gap:10px; min-height:0;">
            ${this.gachaCardHtml(
              'slpack',
              '👑SPレジェンド',
              slClaimed ? '購入済' : '1回限定',
              '9人から1人確定指名！',
              slClaimed ? '受取済み' : '🪙 900 確定',
              slClaimed ? '#64748b' : '#22c55e'
            )}
            ${this.gachaCardHtml(
              'box200',
              '⚡年末年始SP⚡',
              `${nyBox.remaining}/200`,
              'シークレット当たり5体',
              nyBox.first10Free ? '初回10連 無料!' : '10連 500 / チケ5',
              '#ef4444'
            )}
            ${this.gachaCardHtml('box250', 'LEGEND 250 BOX', `${s.box250.remaining}/250`, 'ベッカム＆伝説7体', s.box250.first10Discount ? '初回10連 500' : '10連 900', '#f59e0b')}
            ${this.gachaCardHtml('box150', 'LEFTY EPIC 150', `${s.box150.remaining}/150`, 'アドリアーノ他・当たり3体', '10連 900', '#a855f7')}
            ${this.gachaCardHtml('box30', 'HIGHLIGHT 30 BOX', `${s.box30.remaining}/30`, 'プティ・当たり1体', '10連 900', '#0ea5e9')}
          </div>
        </div>

        <div style="flex:0.65; display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; min-height:92px;">
          <button id="home-btn-match" style="border-radius:16px; border:none; background:linear-gradient(135deg,#2563eb,#0ea5e9); color:#fff; font-size:28px; font-weight:900; letter-spacing:0.08em; cursor:pointer; box-shadow:0 10px 28px rgba(14,165,233,0.4);">しあい</button>
          <button id="home-btn-team" style="border-radius:16px; border:2px solid #38bdf8; background:rgba(30,41,59,0.92); color:#fff; font-size:28px; font-weight:900; letter-spacing:0.08em; cursor:pointer;">チーム</button>
          <button id="home-btn-mission" style="position:relative; border-radius:16px; border:2px solid #ef4444; background:linear-gradient(135deg,rgba(153,27,27,0.78),rgba(69,10,10,0.92)); color:#fff; font-size:28px; font-weight:900; letter-spacing:0.08em; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;">
            <span>ミッション</span>
            <span style="font-size:12px; font-weight:900; color:${mPts >= 30 && !s.missionClaimed ? '#fde047' : '#fca5a5'}; background:rgba(0,0,0,0.45); padding:2px 10px; border-radius:999px;">${mBadge}</span>
          </button>
        </div>
      </div>
    `;

    document.getElementById('open-slpack').addEventListener('click', () => this.renderSpecialLegendPack());
    ['box200', 'box250', 'box150', 'box30'].forEach((id) => {
      document.getElementById(`open-${id}`).addEventListener('click', () => this.renderGachaDetail(id));
    });
    document.getElementById('home-btn-match').addEventListener('click', () => this.renderMatchSelect());
    document.getElementById('home-btn-team').addEventListener('click', () => {
      this.leftDrawer = null;
      this.selectedStarterIdx = null;
      this.duetMode = false;
      this.renderTeam();
    });
    document.getElementById('home-btn-mission').addEventListener('click', () => this.renderMission());
  },

  renderSpecialLegendPack() {
    const s = window.GameData.save;
    const claimed = !!s.specialLegendPackClaimed;
    const price = (window.SPECIAL_LEGEND_PACK && window.SPECIAL_LEGEND_PACK.price) || 900;
    const canAfford = (s.coins || 0) >= price;
    const candidates = window.GameData.getSpecialLegendCandidates
      ? window.GameData.getSpecialLegendCandidates()
      : [];
    const labels = window.SKILL_LABELS || {};

    this.root.innerHTML = `
      ${this.topBarHtml('👑 スペシャルレジェンドパック（1回限定）', true)}
      <div style="flex:1; display:flex; flex-direction:column; padding:14px; gap:12px; overflow-y:auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 16px; border-radius:14px; background:rgba(15,23,42,0.9); border:2px solid ${claimed ? '#64748b' : '#22c55e'};">
          <div>
            <div style="font-size:16px; font-weight:900; color:${claimed ? '#94a3b8' : '#4ade80'};">
              ${claimed ? 'このパックは購入済みです（1回限定）' : '900コインで好きな1人を確定獲得！'}
            </div>
            <div style="font-size:12px; color:#cbd5e1; margin-top:2px;">ガチスカ級の能力＋<b>特殊スキル1つ</b>を持った9人のレジェンドから1人を選べます。</div>
          </div>
          <div style="font-size:18px; font-weight:900; color:#fde047;">🪙 ${price}</div>
        </div>

        <div id="sl-result-area"></div>

        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">
          ${candidates.map(p => {
            const skKey = (p.skills && p.skills[0]) || '';
            const skInfo = labels[skKey] || { name: skKey || 'なし', desc: '' };
            const isOwned = (s.ownedIds || []).includes(p.id);
            const btnDisabled = claimed || !canAfford;
            return `
              <div style="border:2px solid #a855f7; border-radius:14px; background:rgba(15,23,42,0.92); padding:12px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-size:10px; font-weight:900; color:#a855f7;">${p.rarity}</span>
                    <span style="font-size:11px; font-weight:900; color:#38bdf8;">${this.formatRoleLabel(p.role)} / ${p.height}cm</span>
                  </div>
                  <div style="font-size:16px; font-weight:900; color:#fff; margin-top:2px;">${p.name}</div>
                  <div style="margin-top:6px; padding:5px 8px; border-radius:8px; background:rgba(30,41,59,0.9); border:1px solid #475569;">
                    <div style="font-size:11px; font-weight:900; color:#fde047;">★ ${skInfo.name}</div>
                    <div style="font-size:10px; color:#cbd5e1; margin-top:2px;">${skInfo.desc}</div>
                  </div>
                </div>
                <div style="display:flex; gap:6px;">
                  <button class="sl-btn-detail" data-id="${p.id}" style="padding:8px 10px; border-radius:8px; border:1px solid #38bdf8; background:#0f172a; color:#38bdf8; font-size:12px; font-weight:900; cursor:pointer;">詳細</button>
                  <button class="sl-btn-pick" data-id="${p.id}" ${btnDisabled ? 'disabled' : ''} style="
                    flex:1; padding:8px 10px; border-radius:8px; border:none;
                    background:${btnDisabled ? '#334155' : 'linear-gradient(90deg,#22c55e,#16a34a)'};
                    color:#fff; font-size:12px; font-weight:900; cursor:${btnDisabled ? 'not-allowed' : 'pointer'};
                  ">
                    ${claimed ? '購入済' : (isOwned ? '再指名 (900)' : '指名獲得 (900)')}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());

    this.root.querySelectorAll('.sl-btn-detail').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = window.GameData.getPlayerById(btn.dataset.id);
        this.showPlayerDetail(p, null);
      });
    });

    this.root.querySelectorAll('.sl-btn-pick').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = window.GameData.getPlayerById(btn.dataset.id);
        if (!p) return;
        const ok = confirm(`「${p.name}」を 900 コインで確定獲得しますか？\n（※スペシャルレジェンドパックは1回限定です）`);
        if (!ok) return;
        const res = window.GameData.claimSpecialLegendPlayer(p.id);
        if (res.error) { alert(res.error); return; }
        this.renderSpecialLegendPack();
        const area = document.getElementById('sl-result-area');
        if (area && res.player) {
          area.innerHTML = `
            <div style="padding:12px 16px; border-radius:12px; background:rgba(21,128,61,0.45); border:2px solid #4ade80; font-size:15px; font-weight:900; color:#fde047; text-align:center;">
              🎉 ${res.player.rarity}「${res.player.name}」を獲得しました！チーム画面から編成しよう！
            </div>
          `;
        }
      });
    });
  },

  // ★ミッション（3試合ごとコインチケット＆30マス目3択無料EPIC）
  renderMission() {
    const s = window.GameData.save;
    const pts = Math.min(30, s.missionPoints || 0);
    const claimed = !!s.missionClaimed;
    const canClaim = pts >= 30 && !claimed;

    const makeRow = (nums, isReverse) => {
      const list = isReverse ? [...nums].reverse() : nums;
      return `
        <div style="display:flex; align-items:center; justify-content:space-between; width:100%; position:relative;">
          ${list.map((n, i) => {
            const done = n <= pts;
            const isGoal = n === 30;
            const isCoinTicket = !isGoal && (n % 3 === 0);
            const connector = i < list.length - 1
              ? `<div style="flex:1; height:6px; background:${(isReverse ? list[i + 1] <= pts : done && n < pts) ? '#ef4444' : '#475569'}; margin:0 2px; border-radius:3px;"></div>`
              : '';
            return `
              <div style="
                width:${isGoal ? '52px' : '40px'}; height:${isGoal ? '52px' : '40px'};
                border-radius:50%; flex-shrink:0;
                display:flex; flex-direction:column; align-items:center; justify-content:center;
                font-size:${isGoal ? '10px' : (isCoinTicket ? '10px' : '12px')}; font-weight:900;
                border:3px solid ${isGoal ? '#facc15' : (isCoinTicket ? '#38bdf8' : (done ? '#fca5a5' : '#64748b'))};
                background:${done ? 'repeating-linear-gradient(135deg,#ef4444 0px,#ef4444 6px,#b91c1c 6px,#b91c1c 12px)' : (isCoinTicket ? 'rgba(14,116,144,0.65)' : 'rgba(30,41,59,0.92)')};
                color:${isGoal ? '#fde047' : '#fff'};
                box-shadow:${done ? '0 0 12px rgba(239,68,68,0.75)' : (isGoal ? '0 0 16px rgba(250,204,21,0.5)' : (isCoinTicket ? '0 0 8px rgba(56,189,248,0.4)' : 'none'))};
              ">${isGoal ? 'むりょう<br>EPIC' : (isCoinTicket ? `🪙${n}` : n)}</div>
              ${connector}
            `;
          }).join('')}
        </div>
      `;
    };

    const rowTop = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
    const rowMid = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    const rowBot = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    this.root.innerHTML = `
      ${this.topBarHtml('ミッション（30マスボード）', true)}
      <div style="flex:1; display:flex; flex-direction:column; padding:14px; gap:12px; overflow-y:auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 14px; border-radius:14px; background:rgba(15,23,42,0.88); border:1px solid #ef4444;">
          <div>
            <div style="font-size:14px; font-weight:900; color:#fff;">3試合ごとに🪙コインチケット（最大5000コイン）！</div>
            <div style="font-size:11px; color:#cbd5e1; margin-top:2px;">30マス達成で <b>レオン / アグエロ / ファン・ダイク</b> から好きな無料EPIC 1体を獲得！</div>
          </div>
          <div style="font-size:22px; font-weight:900; color:#f87171;">${pts} / 30</div>
        </div>

        <div style="
          border-radius:16px; padding:18px 16px;
          background:rgba(15,23,42,0.92); border:2px solid rgba(248,113,113,0.45);
          display:flex; flex-direction:column; justify-content:space-between; gap:6px;
        ">
          ${makeRow(rowTop, false)}
          <div style="height:20px; display:flex; align-items:center; padding-left:16px;">
            <div style="width:6px; height:100%; background:${pts >= 21 ? '#ef4444' : '#475569'}; border-radius:3px;"></div>
          </div>
          ${makeRow(rowMid, true)}
          <div style="height:20px; display:flex; align-items:center; justify-content:flex-end; padding-right:16px;">
            <div style="width:6px; height:100%; background:${pts >= 11 ? '#ef4444' : '#475569'}; border-radius:3px;"></div>
          </div>
          ${makeRow(rowBot, false)}
        </div>

        <div style="font-size:12px; font-weight:900; color:#fde047; margin-top:2px;">★ 30マス達成で選べる無料EPIC（3体）</div>
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">
          ${this.missionEpicCandidates.map(c => `
            <div style="border:2px solid ${canClaim ? '#facc15' : '#475569'}; border-radius:12px; background:rgba(15,23,42,0.92); padding:10px; display:flex; flex-direction:column; justify-content:space-between; gap:6px;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size:10px; font-weight:900; color:#a855f7;">EPIC</span>
                  <span style="font-size:10px; font-weight:900; color:#38bdf8;">${this.formatRoleLabel(c.role)} / ${c.height}cm</span>
                </div>
                <div style="font-size:14px; font-weight:900; color:#fff; margin-top:2px;">${c.name}</div>
                <div style="font-size:10px; font-weight:900; color:#fde047; margin-top:4px;">★ ${c.skillLabel}</div>
                <div style="font-size:10px; color:#cbd5e1; margin-top:2px; line-height:1.4;">${c.desc}</div>
              </div>
              <button class="btn-pick-mission-epic" data-id="${c.id}" ${canClaim ? '' : 'disabled'} style="
                padding:8px; border-radius:8px; border:none;
                background:${canClaim ? 'linear-gradient(90deg,#f59e0b,#ef4444)' : '#334155'};
                color:#fff; font-size:12px; font-weight:900; cursor:${canClaim ? 'pointer' : 'not-allowed'};
              ">
                ${claimed ? '受取済' : (canClaim ? 'この選手を受け取る!' : `あと ${30 - pts} 試合`)}
              </button>
            </div>
          `).join('')}
        </div>
        <div id="mission-reward-area" style="font-size:14px; font-weight:900; color:#fde047; text-align:center;"></div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());

    this.root.querySelectorAll('.btn-pick-mission-epic').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!canClaim) return;
        const picked = this.missionEpicCandidates.find(c => c.id === btn.dataset.id);
        if (!picked) return;

        // PLAYER_DB に未登録なら追加してチーム画面でも使えるようにする
        if (Array.isArray(window.PLAYER_DB) && !window.PLAYER_DB.some(p => p.id === picked.id)) {
          window.PLAYER_DB.push({
            id: picked.id,
            name: picked.name,
            role: picked.role,
            rarity: picked.rarity,
            height: picked.height,
            weight: picked.weight,
            skills: [...picked.skills],
            stats: { ...picked.stats }
          });
        }
        if (!window.GameData.save.ownedIds.includes(picked.id)) {
          window.GameData.save.ownedIds.push(picked.id);
        }
        window.GameData.save.missionClaimed = true;
        window.GameData.persist();

        this.renderMission();
        const area = document.getElementById('mission-reward-area');
        if (area) {
          area.innerHTML = `🎉 無料EPIC「${picked.name}」を獲得しました！チーム画面から編成しよう！`;
        }
      });
    });
  },

  renderRoadmap() {
    const s = window.GameData.save;
    const streak = s.roadmapStreak || 0;
    const nextStage = Math.min(8, streak + 1);
    const currentReward = streak > 0 ? window.GameData.getRoadmapReward(streak) : null;
    const rewards = window.ROADMAP_REWARDS || [];

    this.root.innerHTML = `
      ${this.topBarHtml('ダブル・アップ・ロードマップ（8勝制）', true)}
      <div style="flex:1; display:flex; flex-direction:column; padding:14px; gap:12px; overflow-y:auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 16px; border-radius:14px; background:rgba(15,23,42,0.9); border:2px solid #f59e0b;">
          <div>
            <div style="font-size:16px; font-weight:900; color:#fde047;">連勝するほど報酬が豪華に！負けると0勝にリセット</div>
            <div style="font-size:12px; color:#cbd5e1; margin-top:2px;">5勝目から<b>賢い最強AI</b>、7〜8勝目は<b>異次元〜神域AI</b>が待ち受ける！</div>
          </div>
          <div style="font-size:24px; font-weight:900; color:#38bdf8;">${streak} 連勝中</div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px;">
          ${rewards.map(r => {
            const cleared = r.stage <= streak;
            const isNext = r.stage === nextStage && streak < 8;
            const border = cleared ? '#4ade80' : (isNext ? '#facc15' : (r.stage >= 7 ? '#ef4444' : '#475569'));
            const bg = cleared ? 'rgba(21,128,61,0.35)' : (isNext ? 'rgba(113,63,18,0.45)' : 'rgba(15,23,42,0.85)');
            return `
              <div style="border:2px solid ${border}; background:${bg}; border-radius:12px; padding:10px; text-align:center;">
                <div style="font-size:11px; font-weight:900; color:${cleared ? '#4ade80' : (isNext ? '#fde047' : '#94a3b8')};">
                  STAGE ${r.stage} ${cleared ? '✓' : (isNext ? '◀ 次戦' : '')}
                </div>
                <div style="font-size:13px; font-weight:900; color:#fff; margin-top:6px;">${r.label}</div>
                <div style="font-size:11px; font-weight:800; color:${r.stage >= 7 ? '#f87171' : (r.stage >= 5 ? '#fb923c' : '#38bdf8')}; margin-top:4px;">${r.aiTier}</div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="display:flex; gap:12px; margin-top:auto; flex-wrap:wrap;">
          <button id="btn-roadmap-cashout" ${streak <= 0 ? 'disabled' : ''} style="
            flex:1; min-width:200px; padding:16px; border-radius:12px; border:2px solid ${streak > 0 ? '#4ade80' : '#475569'};
            background:${streak > 0 ? 'rgba(21,128,61,0.88)' : '#334155'};
            color:#fff; font-size:16px; font-weight:900; cursor:${streak > 0 ? 'pointer' : 'not-allowed'};
          ">
            ${currentReward ? `報酬受取＆撤退<br><span style="font-size:12px; color:#bbf7d0;">(${currentReward.label})</span>` : '1勝以上で受取可能'}
          </button>

          <button id="btn-roadmap-next" ${streak >= 8 ? 'disabled' : ''} style="
            flex:1.4; min-width:220px; padding:16px; border-radius:12px; border:none;
            background:${streak >= 8 ? '#334155' : 'linear-gradient(90deg,#f59e0b,#ef4444)'};
            color:#fff; font-size:18px; font-weight:900; cursor:${streak >= 8 ? 'not-allowed' : 'pointer'};
          ">
            ${streak >= 8 ? '全ステージ制覇！報酬を受け取ろう' : `⚔ STAGE ${nextStage} に挑戦！`}
          </button>
        </div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderMatchSelect());

    const cashBtn = document.getElementById('btn-roadmap-cashout');
    if (cashBtn && streak > 0) {
      cashBtn.addEventListener('click', () => {
        const res = window.GameData.cashoutRoadmap();
        if (res.error) { alert(res.error); return; }
        alert(`報酬を受け取りました！\n${res.reward.label}`);
        this.renderRoadmap();
      });
    }

    const nextBtn = document.getElementById('btn-roadmap-next');
    if (nextBtn && streak < 8) {
      nextBtn.addEventListener('click', () => {
        if (window.SoundFX) window.SoundFX.unlock();
        window.GameData.save.matchMode = 'roadmap';
        window.GameData.save.roadmapActiveStage = nextStage;
        window.GameData.persist();
        this.hide();
        this.onStartMatch();
      });
    }
  },

  gachaCardHtml(id, title, remain, sub, price, color) {
    return `
      <div id="open-${id}" style="
        position:relative; height:100%; border:2px solid ${color}; border-radius:14px;
        background:linear-gradient(180deg, rgba(30,41,59,0.92) 0%, rgba(2,6,23,0.95) 100%);
        display:flex; flex-direction:column; align-items:center; justify-content:center;
        cursor:pointer; padding:10px; text-align:center;
      ">
        <div style="position:absolute; top:8px; right:8px; font-size:10px; font-weight:900; background:rgba(0,0,0,0.75); border:1px solid ${color}; padding:3px 7px; border-radius:8px; color:${color};">${remain}</div>
        <div style="font-size:20px; font-weight:900; color:#fff; letter-spacing:0.04em;">${id === 'slpack' ? 'パック' : 'ガチャ'}</div>
        <div style="font-size:12px; font-weight:900; color:${color}; margin-top:4px;">${title}</div>
        <div style="font-size:10px; color:#94a3b8; margin-top:6px;">${sub}</div>
        <div style="font-size:11px; font-weight:900; color:#fde047; margin-top:10px; background:rgba(0,0,0,0.5); padding:4px 10px; border-radius:999px;">${price}</div>
      </div>
    `;
  },

  renderGachaDetail(boxType) {
    const s = window.GameData.save;
    const box = s[boxType];
    const isNY = boxType === 'box200';
    const freeReady = window.GameData.canFreeSingle();
    const t1 = s.gachaTickets || 0;
    const t10 = s.ticket10s || 0;
    const cost1 = isNY ? 50 : 100;
    const cost10 = isNY ? 500 : ((boxType === 'box250' && box.first10Discount) ? 500 : 900);
    const label = isNY
      ? '⚡ 年末年始スペシャル 200BOX ⚡'
      : (boxType === 'box250' ? 'LEGEND 250 BOX (ベッカム他)' : (boxType === 'box150' ? 'LEFTY EPIC 150 (アドリアーノ他)' : 'HIGHLIGHT 30 BOX (プティ)'));

    const poolIds = (window.GACHA_POOLS && window.GACHA_POOLS[boxType]) ? window.GACHA_POOLS[boxType] : [];
    const pickupPlayers = poolIds.map(id => window.GameData.getPlayerById(id));
    const labels = window.SKILL_LABELS || {};

    this.root.innerHTML = `
      ${this.topBarHtml(label, true)}
      <div style="flex:1; display:flex; flex-direction:column; padding:16px; gap:12px; overflow-y:auto;">
        <div style="text-align:center; padding:14px; border-radius:14px; background:rgba(15,23,42,0.85); border:1px solid ${isNY ? '#ef4444' : '#334155'};">
          <div style="font-size:32px; font-weight:900; color:#facc15;">残り ${box.remaining} 体</div>
          <div style="font-size:14px; color:#cbd5e1; margin-top:4px;">アタリ枠 残り <b style="color:#38bdf8;">${box.hitsRemaining}</b> 体</div>
        </div>

        ${pickupPlayers.length > 0 ? `
          <div style="padding:10px 12px; border-radius:12px; background:rgba(15,23,42,0.82); border:1px solid rgba(250,204,21,0.35);">
            <div style="font-size:12px; font-weight:900; color:#fde047; margin-bottom:6px;">
              ${isNY ? `★ 当たり枠：シークレット（${pickupPlayers.length}名）` : `★ 当たり枠ピックアップ（${pickupPlayers.length}名）`}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">
              ${isNY
                ? pickupPlayers.map(() => `
                  <div style="font-size:11px; font-weight:900; padding:4px 12px; border-radius:999px; background:rgba(69,10,10,0.9); border:1px solid #ef4444; color:#fde047;">
                    ？？？ <span style="color:#fca5a5;">(SECRET)</span>
                  </div>
                `).join('')
                : pickupPlayers.map(pl => {
                  const skText = (pl.skills || []).map(k => (labels[k] ? labels[k].name : k)).join(' / ');
                  return `
                    <div style="font-size:11px; font-weight:800; padding:4px 10px; border-radius:999px; background:rgba(30,41,59,0.95); border:1px solid #facc15; color:#fff;">
                      ${pl.name} <span style="color:#38bdf8;">(${this.formatRoleLabel(pl.role)} / ${pl.height}cm)</span>
                      ${skText ? `<span style="color:#fde047;"> [${skText}]</span>` : ''}
                    </div>
                  `;
                }).join('')
              }
            </div>
          </div>
        ` : ''}

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:10px;">
          <button id="pull-free" ${freeReady ? '' : 'disabled'} style="padding:13px; border-radius:12px; border:none; background:${freeReady ? '#22c55e' : '#334155'}; color:#fff; font-size:14px; font-weight:900; cursor:${freeReady ? 'pointer' : 'not-allowed'};">
            ${freeReady ? '無料単発!' : `次回 ${window.GameData.freeSingleRemainText()}`}
          </button>
          <button id="pull-t1" ${t1 > 0 ? '' : 'disabled'} style="padding:13px; border-radius:12px; border:none; background:${t1 > 0 ? '#0284c7' : '#334155'}; color:#fff; font-size:14px; font-weight:900; cursor:${t1 > 0 ? 'pointer' : 'not-allowed'};">
            🎫 単発チケ (${t1})
          </button>
          <button id="pull-t10" ${(isNY ? t1 >= 5 : t10 > 0) ? '' : 'disabled'} style="padding:13px; border-radius:12px; border:none; background:${(isNY ? t1 >= 5 : t10 > 0) ? '#9333ea' : '#334155'}; color:#fff; font-size:14px; font-weight:900; cursor:${(isNY ? t1 >= 5 : t10 > 0) ? 'pointer' : 'not-allowed'};">
            ${isNY ? `🎫 10連 (チケ5枚 / 所持${t1})` : `💎 10連チケ (${t10})`}
          </button>
          <button id="pull-1" style="padding:13px; border-radius:12px; border:none; background:#0ea5e9; color:#fff; font-size:14px; font-weight:900; cursor:pointer;">単発 (${cost1})</button>
          <button id="pull-10" style="padding:13px; border-radius:12px; border:none; background:${(isNY && box.first10Free) ? 'linear-gradient(90deg,#22c55e,#16a34a)' : 'linear-gradient(90deg,#f59e0b,#ef4444)'}; color:#fff; font-size:14px; font-weight:900; cursor:pointer;">
            ${(isNY && box.first10Free) ? '初回10連 無料!!' : `10連 (${cost10})`}
          </button>
        </div>
        <div id="gacha-result-area"></div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());

    const doPull = (count, isFree, useTicket = false) => {
      const res = window.GameData.pullGacha(boxType, count, isFree, useTicket);
      if (res.error) { alert(res.error); return; }
      const hasHit = res.results.some(r => r.isHit);
      this.renderGachaDetail(boxType);
      const area = document.getElementById('gacha-result-area');
      area.innerHTML = `
        <div style="font-size:15px; font-weight:900; color:${hasHit ? '#facc15' : '#cbd5e1'}; margin-bottom:10px;">
          ${hasHit ? 'アタリ選手獲得！' : '獲得結果'}
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(135px, 1fr)); gap:10px;">
          ${res.results.map(r => `
            <div style="border:2px solid ${r.isHit ? '#facc15' : '#475569'}; background:${r.isHit ? 'rgba(113,63,18,0.55)' : 'rgba(30,41,59,0.9)'}; border-radius:12px; padding:10px; text-align:center;">
              <div style="font-size:10px; font-weight:900; color:${r.isHit ? '#fde047' : '#94a3b8'};">${r.player.rarity}</div>
              <div style="font-size:13px; font-weight:900; color:#fff; margin-top:3px;">${r.player.name}</div>
              <div style="font-size:11px; color:#38bdf8; margin-top:2px;">${this.formatRoleLabel(r.player.role)} / ${r.player.height || 180}cm</div>
            </div>
          `).join('')}
        </div>
      `;
    };

    document.getElementById('pull-free').addEventListener('click', () => { if (freeReady) doPull(1, true, false); });
    document.getElementById('pull-t1').addEventListener('click', () => { if (t1 > 0) doPull(1, false, true); });
    document.getElementById('pull-t10').addEventListener('click', () => {
      if (isNY) {
        if (t1 >= 5) doPull(10, false, true);
      } else {
        if (t10 > 0) doPull(10, false, true);
      }
    });
    document.getElementById('pull-1').addEventListener('click', () => doPull(1, false, false));
    document.getElementById('pull-10').addEventListener('click', () => doPull(10, false, false));
  },

  // ★しあい選択（1on1廃止 → 3vs3ストリート / ボスラッシュ の2列）
  renderMatchSelect() {
    const s = window.GameData.save;
    const cfg = window.MATCH_CONFIG || { homeFormation: '4-3-3' };
    const coinReady = window.GameData.canClaimEventCoin();
    const coinText = window.GameData.eventCoinRemainText();

    this.root.innerHTML = `
      ${this.topBarHtml('しあい選択', true)}
      <div style="flex:1; display:flex; flex-direction:column; gap:12px; padding:14px; overflow-y:auto;">

        <!-- 通常＆既存モード（4列） -->
        <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:12px;">
          <div style="border:2px solid #38bdf8; border-radius:16px; padding:14px; background:rgba(15,23,42,0.88); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div style="font-size:20px; font-weight:900;">div戦</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:6px; line-height:1.5;">現在 <b>DIV ${s.division}</b><br>divに応じて相手が強くなる！</div>
            </div>
            <button id="start-div" style="padding:11px; border:none; border-radius:10px; background:#0ea5e9; color:#fff; font-size:14px; font-weight:900; cursor:pointer;">DIV挑戦</button>
          </div>

          <div style="border:2px solid #f59e0b; border-radius:16px; padding:14px; background:rgba(120,53,15,0.38); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div style="font-size:19px; font-weight:900; color:#fde047;">ロードマップ</div>
              <div style="font-size:12px; color:#fef08a; margin-top:6px; line-height:1.5;">
                8連勝で<b>10連チケ</b>!<br>
                現在 <b>${s.roadmapStreak || 0} 連勝中</b><br>
                負けると0勝に戻る度胸試し！
              </div>
            </div>
            <button id="open-roadmap" style="padding:11px; border:none; border-radius:10px; background:linear-gradient(90deg,#f59e0b,#ef4444); color:#fff; font-size:14px; font-weight:900; cursor:pointer;">挑戦する</button>
          </div>

          <div style="border:2px solid #facc15; border-radius:16px; padding:14px; background:rgba(113,63,18,0.32); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div style="font-size:19px; font-weight:900; color:#fde047;">コインイベント</div>
              <div style="font-size:12px; color:#fef08a; margin-top:6px; line-height:1.5;">
                勝利で<b>コイン300</b>GET!<br>
                30分に1回受取可能<br>
                <b style="color:${coinReady ? '#4ade80' : '#f87171'};">${coinText}</b>
              </div>
            </div>
            <button id="start-event" style="padding:11px; border:none; border-radius:10px; background:#facc15; color:#0f172a; font-size:14px; font-weight:900; cursor:pointer;">イベント開始</button>
          </div>

          <div style="border:2px solid #94a3b8; border-radius:16px; padding:14px; background:rgba(15,23,42,0.88); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div style="font-size:20px; font-weight:900;">フリー戦</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:6px; line-height:1.5;">自由に試合できるよ</div>
              <select id="menu-formation" style="margin-top:8px; width:100%; background:#0f172a; color:#fff; border:1px solid #475569; border-radius:8px; padding:5px; font-weight:700;">
                <option value="4-3-3" ${cfg.homeFormation === '4-3-3' ? 'selected' : ''}>4-3-3</option>
                <option value="4-2-1-3" ${cfg.homeFormation === '4-2-1-3' ? 'selected' : ''}>4-2-1-3</option>
              </select>
            </div>
            <button id="start-free" style="padding:11px; border:none; border-radius:10px; background:#2563eb; color:#fff; font-size:14px; font-weight:900; cursor:pointer;">KICK OFF</button>
          </div>
        </div>

        <!-- ★新モード（2列：3vs3ストリート / ボスラッシュ） -->
        <div style="font-size:13px; font-weight:900; color:#38bdf8; letter-spacing:0.06em; margin-top:4px;">★ NEW SPECIAL MODES</div>
        <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:12px;">
          <div style="border:2px solid #22c55e; border-radius:16px; padding:16px; background:linear-gradient(135deg,rgba(20,83,45,0.45),rgba(15,23,42,0.92)); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div style="font-size:11px; font-weight:900; color:#4ade80;">NEW・高速少人数戦</div>
              <div style="font-size:20px; font-weight:900; color:#fff; margin-top:2px;">3vs3 ストリート</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:6px; line-height:1.5;">
                狭いコートで<b>ドリブル＆1on1メイン</b>！<br>
                報酬：コイン +100
              </div>
            </div>
            <button id="start-street3" style="padding:12px; border:none; border-radius:10px; background:linear-gradient(90deg,#22c55e,#16a34a); color:#fff; font-size:15px; font-weight:900; cursor:pointer;">3vs3 出撃!</button>
          </div>

          <div style="border:2px solid #ef4444; border-radius:16px; padding:16px; background:linear-gradient(135deg,rgba(127,29,29,0.5),rgba(15,23,42,0.92)); display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
            <div>
              <div style="font-size:11px; font-weight:900; color:#fca5a5;">NEW・最強CPU戦</div>
              <div style="font-size:20px; font-weight:900; color:#fff; margin-top:2px;">ボスラッシュ</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:6px; line-height:1.5;">
                特殊スキル持ちだらけの<b>異次元レジェンド戦</b>！<br>
                報酬：コイン +300 ＆ チケ1枚
              </div>
            </div>
            <button id="start-boss" style="padding:12px; border:none; border-radius:10px; background:linear-gradient(90deg,#ef4444,#b91c1c); color:#fff; font-size:15px; font-weight:900; cursor:pointer;">ボスに挑む!</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());
    document.getElementById('open-roadmap').addEventListener('click', () => this.renderRoadmap());
    const launch = (mode) => {
      if (window.SoundFX) window.SoundFX.unlock();
      window.GameData.save.matchMode = mode;
      window.GameData.persist();
      const formEl = document.getElementById('menu-formation');
      if (window.MATCH_CONFIG && formEl) {
        window.MATCH_CONFIG.homeFormation = formEl.value;
      }
      this.hide();
      this.onStartMatch();
    };
    document.getElementById('start-div').addEventListener('click', () => launch('div'));
    document.getElementById('start-event').addEventListener('click', () => launch('event'));
    document.getElementById('start-free').addEventListener('click', () => launch('free'));
    document.getElementById('start-street3').addEventListener('click', () => launch('street3'));
    document.getElementById('start-boss').addEventListener('click', () => launch('boss'));
  },

  renderTeam() {
    const s = window.GameData.save;
    if (!Array.isArray(s.slotCoords) || s.slotCoords.length !== 11) {
      s.slotCoords = this.pitchSlots433.map(sl => ({ top: sl.top, left: sl.left }));
    }
    s.slotRoles = s.slotCoords.map(c => this.getRoleFromCoord(c.top, c.left));
    window.GameData.persist();

    const reserveIds = window.GameData.getReserveIds();

    this.root.innerHTML = `
      ${this.topBarHtml('チーム（スカッド編成）', true)}
      <div style="flex:1; display:grid; grid-template-columns:155px 1fr; gap:10px; padding:10px; min-height:0; position:relative;">

        <div style="display:flex; flex-direction:column; gap:10px; min-height:0;">
          <button id="btn-open-bench" style="
            flex:1; border-radius:14px;
            border:2px solid ${this.leftDrawer === 'bench' ? '#38bdf8' : '#475569'};
            background:${this.leftDrawer === 'bench' ? 'rgba(14,165,233,0.28)' : 'rgba(15,23,42,0.92)'};
            color:#fff; font-size:15px; font-weight:900; cursor:pointer; padding:10px;
          ">ベンチメンバー<br>一覧<br><span style="font-size:12px; color:#38bdf8;">(${s.bench.length})</span></button>

          <button id="btn-open-reserve" style="
            flex:1; border-radius:14px;
            border:2px solid ${this.leftDrawer === 'reserve' ? '#38bdf8' : '#475569'};
            background:${this.leftDrawer === 'reserve' ? 'rgba(14,165,233,0.28)' : 'rgba(15,23,42,0.92)'};
            color:#fff; font-size:15px; font-weight:900; cursor:pointer; padding:10px;
          ">ベンチ外<br>メンバー<br><span style="font-size:12px; color:#94a3b8;">(${reserveIds.length})</span></button>
        </div>

        <div id="team-pitch" style="
          position:relative; border-radius:16px; border:2px solid rgba(255,255,255,0.45);
          background:repeating-linear-gradient(0deg, #1b6e35 0px, #1b6e35 36px, #217f3e 36px, #217f3e 72px);
          overflow:hidden; min-height:0; touch-action:none;
        ">
          <div style="position:absolute; top:50%; left:0; right:0; height:2px; background:rgba(255,255,255,0.35);"></div>
          <div style="position:absolute; top:50%; left:50%; width:90px; height:90px; margin:-45px 0 0 -45px; border:2px solid rgba(255,255,255,0.35); border-radius:50%;"></div>
          <div style="position:absolute; top:0; left:24%; right:24%; height:18%; border:2px solid rgba(255,255,255,0.35); border-top:none;"></div>
          <div style="position:absolute; bottom:0; left:24%; right:24%; height:18%; border:2px solid rgba(255,255,255,0.35); border-bottom:none;"></div>

          ${s.slotCoords.map((coord, idx) => {
            const p = window.GameData.getPlayerById(s.starters[idx]);
            const assignedRole = s.slotRoles[idx];
            const showRole = this.formatRoleLabel(assignedRole);
            const isSel = this.selectedStarterIdx === idx;
            const isFit = window.GameData.isPositionMatch ? window.GameData.isPositionMatch(p, assignedRole) : true;
            const rarityColor = p.rarity === 'BIGTIME' ? '#f59e0b' : (p.rarity === 'EPIC' ? '#a855f7' : (p.rarity === 'HIGHLIGHT' ? '#0ea5e9' : '#e2e8f0'));
            const borderColor = isSel ? '#fde047' : (!isFit ? '#f87171' : (this.duetMode ? '#4ade80' : rarityColor));

            return `
              <div class="pitch-node" data-idx="${idx}" style="
                position:absolute; top:${coord.top}%; left:${coord.left}%;
                transform:translate(-50%, -50%);
                display:flex; flex-direction:column; align-items:center;
                cursor:${this.duetMode ? 'grab' : 'pointer'}; z-index:4; touch-action:none;
              ">
                <div class="node-circle" style="
                  width:48px; height:48px; border-radius:50%;
                  border:3px solid ${borderColor};
                  background:rgba(15,23,42,0.92);
                  box-shadow:${isSel ? '0 0 18px #fde047' : (!isFit ? '0 0 12px rgba(248,113,113,0.7)' : '0 4px 10px rgba(0,0,0,0.6)')};
                  display:flex; align-items:center; justify-content:center;
                  font-size:11px; font-weight:900; color:${!isFit ? '#f87171' : rarityColor};
                ">${showRole}</div>
                <div style="
                  margin-top:2px; background:rgba(2,6,23,0.88); color:#fff;
                  padding:1px 6px; border-radius:4px; font-size:9px; font-weight:800; white-space:nowrap;
                ">
                  ${p.name.split(' ').slice(-1)[0]}${!isFit ? ' <span style="color:#f87171;">-15</span>' : ''}
                </div>
              </div>
            `;
          }).join('')}

          <button id="btn-pos-duet" style="
            position:absolute; left:14px; bottom:14px; z-index:6;
            width:58px; height:58px; border-radius:50%;
            border:2px solid ${this.duetMode ? '#4ade80' : '#fff'};
            background:${this.duetMode ? 'rgba(21,128,61,0.92)' : 'rgba(15,23,42,0.82)'};
            color:#fff; font-size:26px; font-weight:900; cursor:pointer;
            box-shadow:0 6px 18px rgba(0,0,0,0.55);
          " title="ポジションデュエット">✥</button>

          <div style="position:absolute; left:80px; bottom:24px; z-index:5; font-size:11px; font-weight:800; background:rgba(2,6,23,0.78); padding:4px 10px; border-radius:999px; color:${this.duetMode ? '#4ade80' : '#e2e8f0'};">
            ${this.duetMode ? 'ON：長押し移動中 適正＝緑 / 適正外＝赤(-15)' : '選手をダブルタップで詳細表示（スキル・能力・身長）'}
          </div>

          ${this.leftDrawer ? `
            <div style="
              position:absolute; top:10px; left:10px; bottom:80px; width:min(78%, 340px);
              background:rgba(15,23,42,0.96); border:2px solid #38bdf8; border-radius:14px;
              padding:12px; z-index:10; display:flex; flex-direction:column;
            ">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span style="font-size:14px; font-weight:900; color:#38bdf8;">${this.leftDrawer === 'bench' ? 'ベンチメンバー一覧' : 'ベンチ外メンバー一覧'}</span>
                <button id="close-drawer" style="padding:3px 9px; border-radius:6px; border:1px solid #475569; background:#1e293b; color:#fff; font-weight:800; cursor:pointer;">×</button>
              </div>
              <div style="flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:6px;">
                ${(this.leftDrawer === 'bench' ? s.bench : reserveIds).map((id, idx) => {
                  const p = window.GameData.getPlayerById(id);
                  const st = p.stats || {};
                  return `
                    <div class="drawer-player" data-idx="${idx}" data-id="${id}" style="border:1px solid #334155; border-radius:10px; padding:8px 10px; background:rgba(30,41,59,0.92); cursor:pointer;">
                      <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; font-weight:900;">
                        <span style="color:#fff;">${p.name} <span style="color:#94a3b8; font-size:10px;">(${p.height || 180}cm)</span></span>
                        <div style="display:flex; align-items:center; gap:6px;">
                          <span style="color:#38bdf8;">${this.formatRoleLabel(p.role)} / ${p.rarity}</span>
                          <button class="btn-drawer-detail" data-id="${id}" style="padding:2px 6px; border-radius:5px; border:1px solid #38bdf8; background:#0f172a; color:#38bdf8; font-size:10px; font-weight:900; cursor:pointer;">詳細</button>
                        </div>
                      </div>
                      <div style="font-size:10px; color:#cbd5e1; margin-top:3px; line-height:1.4;">
                        速${st.speed ?? 78} 蹴${st.shoot ?? 78} パ${st.pass ?? 78} 精${st.passAcc ?? 78} ド${st.dribble ?? 78} 頭${st.heading ?? 72} 守${st.defense ?? 78} 体${st.stamina ?? 78}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());
    document.getElementById('btn-open-bench').addEventListener('click', () => {
      this.leftDrawer = this.leftDrawer === 'bench' ? null : 'bench';
      this.renderTeam();
    });
    document.getElementById('btn-open-reserve').addEventListener('click', () => {
      this.leftDrawer = this.leftDrawer === 'reserve' ? null : 'reserve';
      this.renderTeam();
    });
    document.getElementById('btn-pos-duet').addEventListener('click', () => {
      this.duetMode = !this.duetMode;
      this.selectedStarterIdx = null;
      this.renderTeam();
    });

    const closeBtn = document.getElementById('close-drawer');
    if (closeBtn) closeBtn.addEventListener('click', () => { this.leftDrawer = null; this.renderTeam(); });

    const pitchEl = document.getElementById('team-pitch');

    this.root.querySelectorAll('.pitch-node').forEach(node => {
      const idx = Number(node.dataset.idx);
      const playerObj = window.GameData.getPlayerById(s.starters[idx]);
      let holdTimer = null;
      let dragging = false;

      node.addEventListener('pointerdown', (e) => {
        if (!this.duetMode) {
          const now = Date.now();
          if (this.lastTapIdx === idx && (now - this.lastTapTime) < 320) {
            this.lastTapIdx = -1;
            this.lastTapTime = 0;
            this.selectedStarterIdx = null;
            this.showPlayerDetail(playerObj, s.slotRoles[idx]);
            return;
          }
          this.lastTapIdx = idx;
          this.lastTapTime = now;

          if (this.selectedStarterIdx === null) {
            this.selectedStarterIdx = idx;
          } else if (this.selectedStarterIdx !== idx) {
            const tmp = s.starters[this.selectedStarterIdx];
            s.starters[this.selectedStarterIdx] = s.starters[idx];
            s.starters[idx] = tmp;
            this.selectedStarterIdx = null;
            window.GameData.persist();
          } else {
            this.selectedStarterIdx = null;
          }
          this.renderTeam();
          return;
        }

        e.preventDefault();
        node.setPointerCapture(e.pointerId);

        holdTimer = setTimeout(() => {
          dragging = true;
          node.style.zIndex = '25';
          node.style.cursor = 'grabbing';
          const circle = node.querySelector('.node-circle');
          if (circle) {
            const isFit = window.GameData.isPositionMatch ? window.GameData.isPositionMatch(playerObj, s.slotRoles[idx]) : true;
            const c = isFit ? '#4ade80' : '#f87171';
            circle.style.transform = 'scale(1.22)';
            circle.style.borderColor = c;
            circle.style.color = c;
            circle.style.boxShadow = `0 0 22px ${c}`;
          }
        }, 150);
      });

      node.addEventListener('pointermove', (e) => {
        if (!dragging || !pitchEl) return;
        const rect = pitchEl.getBoundingClientRect();
        const leftPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
        const topPct = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
        node.style.left = `${leftPct}%`;
        node.style.top = `${topPct}%`;

        const liveRole = this.getRoleFromCoord(topPct, leftPct);
        const circle = node.querySelector('.node-circle');
        if (circle) {
          circle.textContent = this.formatRoleLabel(liveRole);
          const isFit = window.GameData.isPositionMatch ? window.GameData.isPositionMatch(playerObj, liveRole) : true;
          const c = isFit ? '#4ade80' : '#f87171';
          circle.style.borderColor = c;
          circle.style.color = c;
          circle.style.boxShadow = `0 0 22px ${c}`;
        }
      });

      const endHold = (e) => {
        if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
        if (!dragging || !pitchEl) return;
        dragging = false;

        const rect = pitchEl.getBoundingClientRect();
        const dropLeft = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
        const dropTop = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));

        let swapTargetIdx = -1;
        let bestDist = 11;
        for (let i = 0; i < s.slotCoords.length; i++) {
          if (i === idx) continue;
          const d = Math.hypot(s.slotCoords[i].left - dropLeft, s.slotCoords[i].top - dropTop);
          if (d < bestDist) {
            bestDist = d;
            swapTargetIdx = i;
          }
        }

        if (swapTargetIdx !== -1) {
          const tmp = s.starters[idx];
          s.starters[idx] = s.starters[swapTargetIdx];
          s.starters[swapTargetIdx] = tmp;
        } else {
          s.slotCoords[idx] = { top: dropTop, left: dropLeft };
          s.slotRoles[idx] = this.getRoleFromCoord(dropTop, dropLeft);
        }
        window.GameData.persist();
        this.renderTeam();
      };

      node.addEventListener('pointerup', endHold);
      node.addEventListener('pointercancel', endHold);
    });

    this.root.querySelectorAll('.btn-drawer-detail').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const p = window.GameData.getPlayerById(btn.dataset.id);
        this.showPlayerDetail(p, null);
      });
    });

    this.root.querySelectorAll('.drawer-player').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.dataset.id;
        const idx = Number(card.dataset.idx);
        const targetStarterIdx = this.selectedStarterIdx !== null ? this.selectedStarterIdx : 10;
        const outId = s.starters[targetStarterIdx];
        s.starters[targetStarterIdx] = id;
        if (this.leftDrawer === 'bench') {
          s.bench[idx] = outId;
        } else if (!s.bench.includes(outId)) {
          s.bench.push(outId);
        }
        this.selectedStarterIdx = null;
        this.leftDrawer = null;
        window.GameData.persist();
        this.renderTeam();
      });
    });
  },

  showResult(scoreHome, scoreAway) {
    if (!this.root) return;
    const isWin = scoreHome > scoreAway;
    const isDraw = scoreHome === scoreAway;
    const title = isWin ? 'VICTORY!!' : (isDraw ? 'DRAW' : 'DEFEAT...');
    const color = isWin ? '#facc15' : (isDraw ? '#38bdf8' : '#f87171');

    const newPts = window.GameData.addMissionPoint ? window.GameData.addMissionPoint(1) : 0;

    // ★3試合ごとにコインチケット抽選！
    let ticketText = '';
    if (newPts > 0 && newPts <= 27 && newPts % 3 === 0) {
      const bonusCoin = this.rollMissionCoinTicket();
      window.GameData.save.coins = (window.GameData.save.coins || 0) + bonusCoin;
      ticketText = ` ／ 🎫コインチケット開封！🪙 +${bonusCoin} コイン!`;
    }

    let rewardText = `ミッション +1 PT（${newPts} / 30）${ticketText}`;
    const mode = window.GameData.save.matchMode || 'free';
    if (mode === 'roadmap') {
      const rm = window.GameData.recordRoadmapResult(isWin);
      if (isWin) {
        const rw = window.GameData.getRoadmapReward(rm.streak);
        rewardText = rm.clearedAll
          ? `👑 全8勝制覇！ロードマップ画面で報酬（${rw.label}）を受け取ろう！${ticketText}`
          : `🔥 ${rm.streak}連勝達成！現在報酬: ${rw.label} / ミッション +1 PT${ticketText}`;
      } else {
        rewardText = `連勝ストップ…0勝にリセットされました / ミッション +1 PT（${newPts}/30）${ticketText}`;
      }
    } else if (isWin && mode === 'event') {
      if (window.GameData.claimEventCoin(300)) {
        rewardText = `報酬: 🪙 +300 コイン! / ミッション +1 PT（${newPts}/30）${ticketText}`;
      } else {
        rewardText = `※30分クールタイム中（次回: ${window.GameData.eventCoinRemainText()}） / ミッション +1 PT${ticketText}`;
      }
    } else if (isWin && mode === 'div' && window.GameData.save.division > 1) {
      window.GameData.save.division--;
      window.GameData.save.coins += 20;
      rewardText = `DIV ${window.GameData.save.division} 昇格! 🪙 +20 / ミッション +1 PT（${newPts}/30）${ticketText}`;
    } else if (isWin && mode === 'street3') {
      window.GameData.save.coins += 100;
      rewardText = `🔥 3vs3 勝利！🪙 +100 / ミッション +1 PT（${newPts}/30）${ticketText}`;
    } else if (isWin && mode === 'boss') {
      window.GameData.save.coins += 300;
      window.GameData.save.gachaTickets = (window.GameData.save.gachaTickets || 0) + 1;
      rewardText = `👑 ボス撃破！🪙 +300 ＆ 🎫 チケ1枚 / ミッション +1 PT（${newPts}/30）${ticketText}`;
    }
    window.GameData.persist();

    this.root.innerHTML = `
      <div style="margin:auto; width:min(92vw, 440px); background:rgba(15,23,42,0.95); border:2px solid ${color}; border-radius:16px; padding:28px 24px; text-align:center;">
        <div style="font-size:12px; font-weight:800; letter-spacing:0.2em; color:#94a3b8;">FULL TIME</div>
        <h2 style="margin:8px 0 12px; font-size:38px; font-weight:900; color:${color};">${title}</h2>
        <div style="font-size:44px; font-weight:900; letter-spacing:0.12em; margin-bottom:10px;">${scoreHome} - ${scoreAway}</div>
        <div style="font-size:14px; font-weight:900; color:#fde047; margin-bottom:16px; line-height:1.5;">${rewardText}</div>
        <div style="display:flex; gap:10px;">
          <button id="res-rematch-btn" style="flex:1; padding:13px 0; border:none; border-radius:10px; background:linear-gradient(90deg,#2563eb,#0ea5e9); color:#fff; font-size:15px; font-weight:800; cursor:pointer;">${mode === 'roadmap' ? 'ロードマップへ' : 'もう1試合'}</button>
          <button id="res-home-btn" style="flex:1; padding:13px 0; border:1px solid #475569; border-radius:10px; background:rgba(30,41,59,0.9); color:#e2e8f0; font-size:15px; font-weight:800; cursor:pointer;">ホームへ</button>
        </div>
      </div>
    `;
    this.root.style.display = 'flex';

    document.getElementById('res-rematch-btn').addEventListener('click', () => {
      if (mode === 'roadmap') {
        this.renderRoadmap();
      } else {
        this.hide();
        this.onStartMatch();
      }
    });
    document.getElementById('res-home-btn').addEventListener('click', () => {
      this.onReturnHome();
    });
  }
};
