// =========================================================
// data/game_data.js
// 5能力値・3種BOXガチャ・20分無料単発・15分コイン制限・コイン・スカッド・div1〜10・ポジションデュエット・ミッション30マス管理
// =========================================================

window.GAME_STORAGE_KEY = 'cck_football_save_v1';

window.MASTER_PLAYERS = [
  // BIGTIME（250BOX 1番当たり）
  { id: 'bt_messi', name: 'L. MESSI (BT)', role: 'rw', rarity: 'BIGTIME', height: 170, weight: 72, stats: { speed: 94, shoot: 98, pass: 99, defense: 68, stamina: 88 } },
  { id: 'bt_mbappe', name: 'K. MBAPPE (BT)', role: 'cf', rarity: 'BIGTIME', height: 178, weight: 75, stats: { speed: 99, shoot: 96, pass: 88, defense: 66, stamina: 92 } },

  // EPIC（250BOX 2〜7位 / 150BOX 当たり / ミッション30マス報酬）
  { id: 'ep_ronaldinho', name: 'RONALDINHO', role: 'lw', rarity: 'EPIC', height: 182, weight: 80, stats: { speed: 92, shoot: 93, pass: 96, defense: 62, stamina: 86 } },
  { id: 'ep_maldini', name: 'P. MALDINI', role: 'cb', rarity: 'EPIC', height: 186, weight: 85, stats: { speed: 88, shoot: 72, pass: 84, defense: 99, stamina: 94 } },
  { id: 'ep_vieira', name: 'P. VIEIRA', role: 'dmf', rarity: 'EPIC', height: 192, weight: 83, stats: { speed: 89, shoot: 82, pass: 86, defense: 98, stamina: 97 } },
  { id: 'ep_pirlo', name: 'A. PIRLO', role: 'cm', rarity: 'EPIC', height: 177, weight: 68, stats: { speed: 78, shoot: 88, pass: 99, defense: 74, stamina: 86 } },
  { id: 'ep_cafu', name: 'CAFU', role: 'rb', rarity: 'EPIC', height: 176, weight: 75, stats: { speed: 95, shoot: 76, pass: 88, defense: 89, stamina: 99 } },
  { id: 'ep_carlos', name: 'R. CARLOS', role: 'lb', rarity: 'EPIC', height: 168, weight: 70, stats: { speed: 97, shoot: 95, pass: 87, defense: 85, stamina: 96 } },

  // HIGHLIGHT（30BOX 当たり）
  { id: 'hl_haaland', name: 'E. HAALAND', role: 'cf', rarity: 'HIGHLIGHT', height: 195, weight: 88, stats: { speed: 90, shoot: 94, pass: 74, defense: 60, stamina: 86 } },
  { id: 'hl_rodri', name: 'RODRI', role: 'dmf', rarity: 'HIGHLIGHT', height: 191, weight: 82, stats: { speed: 78, shoot: 82, pass: 90, defense: 92, stamina: 91 } },
  { id: 'hl_vvd', name: 'VAN DIJK', role: 'cb', rarity: 'HIGHLIGHT', height: 193, weight: 92, stats: { speed: 82, shoot: 72, pass: 80, defense: 94, stamina: 87 } },

  // NORMAL（初期＆ハズレ枠）
  { id: 'n_gk1', name: 'ALISSON', role: 'gk', rarity: 'NORMAL', height: 193, weight: 91, stats: { speed: 68, shoot: 60, pass: 82, defense: 88, stamina: 82 } },
  { id: 'n_lb1', name: 'T. HERNANDEZ', role: 'lb', rarity: 'NORMAL', height: 184, weight: 81, stats: { speed: 88, shoot: 74, pass: 78, defense: 78, stamina: 86 } },
  { id: 'n_cb1', name: 'R. DIAS', role: 'cb', rarity: 'NORMAL', height: 187, weight: 83, stats: { speed: 74, shoot: 62, pass: 72, defense: 85, stamina: 82 } },
  { id: 'n_cb2', name: 'E. MILITAO', role: 'cb', rarity: 'NORMAL', height: 186, weight: 78, stats: { speed: 82, shoot: 60, pass: 70, defense: 83, stamina: 81 } },
  { id: 'n_rb1', name: 'J. KOUNDE', role: 'rb', rarity: 'NORMAL', height: 180, weight: 75, stats: { speed: 81, shoot: 62, pass: 76, defense: 84, stamina: 83 } },
  { id: 'n_dmf1', name: 'CASEMIRO', role: 'dmf', rarity: 'NORMAL', height: 185, weight: 84, stats: { speed: 70, shoot: 74, pass: 78, defense: 85, stamina: 82 } },
  { id: 'n_cm1', name: 'PEDRI', role: 'cm', rarity: 'NORMAL', height: 174, weight: 65, stats: { speed: 80, shoot: 74, pass: 86, defense: 72, stamina: 84 } },
  { id: 'n_cm2', name: 'BELLINGHAM', role: 'cm', rarity: 'NORMAL', height: 186, weight: 75, stats: { speed: 82, shoot: 82, pass: 82, defense: 80, stamina: 89 } },
  { id: 'n_lw1', name: 'VINICIUS JR', role: 'lw', rarity: 'NORMAL', height: 176, weight: 73, stats: { speed: 91, shoot: 80, pass: 79, defense: 58, stamina: 84 } },
  { id: 'n_rw1', name: 'B. SAKA', role: 'rw', rarity: 'NORMAL', height: 178, weight: 72, stats: { speed: 86, shoot: 80, pass: 82, defense: 68, stamina: 85 } },
  { id: 'n_cf1', name: 'L. MARTINEZ', role: 'cf', rarity: 'NORMAL', height: 174, weight: 72, stats: { speed: 82, shoot: 85, pass: 74, defense: 64, stamina: 82 } },
  { id: 'n_sub1', name: 'F. VALVERDE', role: 'cm', rarity: 'NORMAL', height: 182, weight: 78, stats: { speed: 86, shoot: 83, pass: 81, defense: 79, stamina: 92 } },
  { id: 'n_sub2', name: 'R. LEAO', role: 'lw', rarity: 'NORMAL', height: 188, weight: 81, stats: { speed: 92, shoot: 80, pass: 76, defense: 55, stamina: 80 } },
  { id: 'n_sub3', name: 'D. RICE', role: 'dmf', rarity: 'NORMAL', height: 188, weight: 80, stats: { speed: 78, shoot: 74, pass: 81, defense: 84, stamina: 88 } }
];

window.GameData = {
  save: null,

  getDefaultSave() {
    return {
      coins: 1200,
      division: 10,
      matchMode: 'free',
      lastFreeSingleAt: 0,
      // ★コインがもらえるイベント（ミッション）は15分に1回
      lastEventCoinAt: 0,
      // ★ミッション（すごろく30マス）用
      missionPoints: 0,
      missionClaimed: false,
      box250: { remaining: 250, hitsRemaining: 7, first10Discount: true, resetAt: Date.now() + 7 * 86400000 },
      box150: { remaining: 150, hitsRemaining: 3, resetAt: Date.now() + 5 * 86400000 },
      box30:  { remaining: 30,  hitsRemaining: 1 },
      ownedIds: [
        'n_gk1', 'n_lb1', 'n_cb1', 'n_cb2', 'n_rb1',
        'n_dmf1', 'n_cm1', 'n_cm2', 'n_lw1', 'n_rw1', 'n_cf1',
        'n_sub1', 'n_sub2', 'n_sub3'
      ],
      starters: [
        'n_gk1', 'n_lb1', 'n_cb1', 'n_cb2', 'n_rb1',
        'n_dmf1', 'n_cm1', 'n_cm2', 'n_lw1', 'n_rw1', 'n_cf1'
      ],
      slotRoles: ['gk', 'lb', 'cb', 'cb', 'rb', 'dmf', 'cm', 'cm', 'lw', 'rw', 'cf'],
      bench: ['n_sub1', 'n_sub2', 'n_sub3']
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(window.GAME_STORAGE_KEY);
      this.save = raw ? { ...this.getDefaultSave(), ...JSON.parse(raw) } : this.getDefaultSave();
    } catch (e) {
      this.save = this.getDefaultSave();
    }
    if (!Array.isArray(this.save.slotRoles) || this.save.slotRoles.length !== 11) {
      this.save.slotRoles = ['gk', 'lb', 'cb', 'cb', 'rb', 'dmf', 'cm', 'cm', 'lw', 'rw', 'cf'];
    }
    if (typeof this.save.missionPoints !== 'number') this.save.missionPoints = 0;
    if (typeof this.save.missionClaimed !== 'boolean') this.save.missionClaimed = false;
    if (typeof this.save.lastEventCoinAt !== 'number') this.save.lastEventCoinAt = 0;
    this.checkBoxResets();
    return this.save;
  },

  persist() {
    try { localStorage.setItem(window.GAME_STORAGE_KEY, JSON.stringify(this.save)); } catch (e) {}
  },

  checkBoxResets() {
    const now = Date.now();
    if (now >= this.save.box250.resetAt) {
      this.save.box250 = { remaining: 250, hitsRemaining: 7, first10Discount: true, resetAt: now + 7 * 86400000 };
    }
    if (now >= this.save.box150.resetAt) {
      this.save.box150 = { remaining: 150, hitsRemaining: 3, resetAt: now + 5 * 86400000 };
    }
    this.persist();
  },

  // ★15分に1回だけコイン報酬を受け取れるか判定
  canClaimEventCoin() {
    return (Date.now() - (this.save.lastEventCoinAt || 0)) >= 15 * 60 * 1000;
  },

  eventCoinRemainText() {
    const diff = 15 * 60 * 1000 - (Date.now() - (this.save.lastEventCoinAt || 0));
    if (diff <= 0) return '受取OK!';
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${m}:${String(s).padStart(2, '0')}`;
  },

  claimEventCoin(amount = 50) {
    if (!this.canClaimEventCoin()) return false;
    this.save.coins += amount;
    this.save.lastEventCoinAt = Date.now();
    this.persist();
    return true;
  },

  // ★1試合終了ごとに呼ぶ：1ポイント加算（最大30）
  addMissionPoint(amount = 1) {
    this.save.missionPoints = Math.min(30, (this.save.missionPoints || 0) + amount);
    this.persist();
    return this.save.missionPoints;
  },

  // ★30ポイント到達で無料EPIC（150BOXの当たり枠と同じ強さ）を1人受け取る
  claimMissionEpic() {
    if ((this.save.missionPoints || 0) < 30) {
      return { error: 'まだ30ポイント貯まっていません！' };
    }
    if (this.save.missionClaimed) {
      return { error: 'すでに無料EPICを受け取り済みです！' };
    }
    const epicPool = window.MASTER_PLAYERS.filter(p => p.rarity === 'EPIC');
    const unowned = epicPool.filter(p => !this.save.ownedIds.includes(p.id));
    const pool = unowned.length > 0 ? unowned : epicPool;
    const picked = pool[Math.floor(Math.random() * pool.length)];

    if (!this.save.ownedIds.includes(picked.id)) {
      this.save.ownedIds.push(picked.id);
    }
    this.save.missionClaimed = true;
    this.persist();
    return { player: picked };
  },

  getPlayerById(id) {
    return window.MASTER_PLAYERS.find(p => p.id === id) || window.MASTER_PLAYERS[window.MASTER_PLAYERS.length - 1];
  },

  getReserveIds() {
    const used = new Set([...this.save.starters, ...this.save.bench]);
    return this.save.ownedIds.filter(id => !used.has(id));
  },

  computePhysics(player) {
    const st = (player && player.stats) ? player.stats : { speed: 78, shoot: 78, pass: 78, defense: 78, stamina: 78 };
    return {
      maxSpeed: 6.2 + (st.speed / 100) * 4.4,
      accelRate: 10.5 + (st.speed / 100) * 5.0,
      kickSpeed: 28.0 + (st.shoot / 100) * 16.0,
      passPower: 0.85 + (st.pass / 100) * 0.35,
      defenseScale: 0.82 + (st.defense / 100) * 0.56,
      staminaScale: 0.65 + (st.stamina / 100) * 0.65,
      curlPower: 1.0 + (st.pass / 100) * 0.45,
      bodyStrength: 1.0
    };
  },

  canFreeSingle() {
    return (Date.now() - (this.save.lastFreeSingleAt || 0)) >= 20 * 60 * 1000;
  },

  freeSingleRemainText() {
    const diff = 20 * 60 * 1000 - (Date.now() - (this.save.lastFreeSingleAt || 0));
    if (diff <= 0) return '無料OK!';
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `${m}:${String(s).padStart(2, '0')}`;
  },

  pullGacha(boxType, count, isFree = false) {
    const box = this.save[boxType];
    if (!box || box.remaining < count) return { error: 'BOXの残りが足りません' };

    let cost = 0;
    if (!isFree) {
      if (count === 10) {
        cost = (boxType === 'box250' && box.first10Discount) ? 500 : 900;
      } else {
        cost = 100;
      }
      if (this.save.coins < cost) return { error: `コインが足りません（必要: ${cost}）` };
      this.save.coins -= cost;
      if (boxType === 'box250' && count === 10 && box.first10Discount) {
        box.first10Discount = false;
      }
    } else {
      this.save.lastFreeSingleAt = Date.now();
    }

    const results = [];
    for (let i = 0; i < count; i++) {
      const hitChance = box.hitsRemaining / Math.max(1, box.remaining);
      const isHit = box.hitsRemaining > 0 && Math.random() < hitChance;
      box.remaining--;

      let picked = null;
      if (isHit) {
        box.hitsRemaining--;
        if (boxType === 'box250') {
          const isBigTime = Math.random() < 0.16;
          const pool = window.MASTER_PLAYERS.filter(p => p.rarity === (isBigTime ? 'BIGTIME' : 'EPIC'));
          picked = pool[Math.floor(Math.random() * pool.length)];
        } else if (boxType === 'box150') {
          const pool = window.MASTER_PLAYERS.filter(p => p.rarity === 'EPIC');
          picked = pool[Math.floor(Math.random() * pool.length)];
        } else {
          const pool = window.MASTER_PLAYERS.filter(p => p.rarity === 'HIGHLIGHT');
          picked = pool[Math.floor(Math.random() * pool.length)];
        }
      } else {
        const pool = window.MASTER_PLAYERS.filter(p => p.rarity === 'NORMAL');
        picked = pool[Math.floor(Math.random() * pool.length)];
      }

      if (!this.save.ownedIds.includes(picked.id)) {
        this.save.ownedIds.push(picked.id);
      }
      results.push({ player: picked, isHit });
    }

    this.persist();
    return { results, cost };
  }
};

window.GameData.load();
