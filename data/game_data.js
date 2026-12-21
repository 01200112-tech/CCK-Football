// =========================================================
// data/game_data.js（年末年始SP 200BOX・ペレ/シーマン/ネスタ/ヴァラン/ハキミ・シークレット対応 完全版）
// =========================================================

window.GAME_STORAGE_KEY = 'cck_football_save_v1';

// ★ガチャシーズンID
window.CURRENT_BOX_SEASONS = {
  box200: 'newyear_2027_200',
  box250: 'cross_meta_v1_250',
  box150: 'cross_meta_v1_150',
  box30:  'cross_meta_v1_30'
};

// ★ダブル・アップ・ロードマップ（8勝制）報酬テーブル
window.ROADMAP_REWARDS = [
  { stage: 1, coins: 10, tickets: 0, ticket10s: 0, label: '🪙 コイン 10枚',            aiTier: 'DIV 6相当' },
  { stage: 2, coins: 0,  tickets: 1, ticket10s: 0, label: '🎫 ガチャチケ 1枚',         aiTier: 'DIV 4相当' },
  { stage: 3, coins: 50, tickets: 1, ticket10s: 0, label: '🎫 チケ1枚 + 🪙 50枚',     aiTier: 'DIV 2相当' },
  { stage: 4, coins: 0,  tickets: 2, ticket10s: 0, label: '🎫 ガチャチケ 2枚',         aiTier: 'DIV 1相当' },
  { stage: 5, coins: 0,  tickets: 3, ticket10s: 0, label: '🎫 ガチャチケ 3枚',         aiTier: '🔥 最強AI' },
  { stage: 6, coins: 0,  tickets: 4, ticket10s: 0, label: '🎫 ガチャチケ 4枚',         aiTier: '🔥 最強AI+' },
  { stage: 7, coins: 0,  tickets: 5, ticket10s: 0, label: '🎫 ガチャチケ 5枚',         aiTier: '💀 異次元AI' },
  { stage: 8, coins: 0,  tickets: 0, ticket10s: 1, label: '💎 10連チケット 1枚',       aiTier: '👑 神域AI (FINAL)' }
];

// ポジション表記ゆれ吸収ヘルパー
window.normalizeRole = function (role) {
  const r = String(role || '').toLowerCase();
  if (r === 'lsb') return 'lb';
  if (r === 'rsb') return 'rb';
  if (r === 'lwg') return 'lw';
  if (r === 'rwg') return 'rw';
  if (r === 'cmf' || r === 'lmf' || r === 'rmf') return 'cm';
  if (r === 'amf') return 'omf';
  return r;
};

window.MASTER_PLAYERS = [
  // =========================================================
  // ⚡ 年末年始スペシャル 200BOX 当たり枠（シークレット5体：ペレ・シーマン・ネスタ・ヴァラン・ハキミ）
  // =========================================================
  {
    id: 'bt_pele', name: 'PELE (NY BT)', role: 'cf', positionDuet: ['cf', 'omf', 'lw', 'rw'], rarity: 'BIGTIME', height: 173, weight: 70,
    skills: ['blitz_curve', 'aerial_king'],
    stats: { speed: 99, shoot: 101, pass: 94, passAcc: 93, dribble: 103, heading: 92, defense: 60, stamina: 96 }
  },
  {
    id: 'ep_seaman', name: 'D. SEAMAN', role: 'gk', positionDuet: ['gk'], rarity: 'EPIC', height: 193, weight: 92,
    skills: [],
    stats: { speed: 70, shoot: 62, pass: 88, passAcc: 86, dribble: 66, heading: 68, defense: 99, stamina: 88 }
  },
  {
    id: 'ep_nesta', name: 'A. NESTA', role: 'cb', positionDuet: ['cb'], rarity: 'EPIC', height: 187, weight: 79,
    skills: ['aerial_king'],
    stats: { speed: 88, shoot: 68, pass: 82, passAcc: 82, dribble: 76, heading: 95, defense: 99, stamina: 94 }
  },
  {
    id: 'ep_varane', name: 'R. VARANE', role: 'cb', positionDuet: ['cb'], rarity: 'EPIC', height: 191, weight: 81,
    skills: ['aerial_king'],
    stats: { speed: 92, shoot: 65, pass: 80, passAcc: 80, dribble: 74, heading: 94, defense: 97, stamina: 92 }
  },
  {
    id: 'ep_hakimi', name: 'A. HAKIMI', role: 'rb', positionDuet: ['rb', 'rmf', 'rw'], rarity: 'EPIC', height: 181, weight: 73,
    skills: ['pinpoint_cross'],
    stats: { speed: 98, shoot: 80, pass: 90, passAcc: 90, dribble: 91, heading: 76, defense: 88, stamina: 97 }
  },

  // =========================================================
  // 250BOX 当たり枠（7人）
  // =========================================================
  {
    id: 'bt_lahm', name: 'P. LAHM', role: 'rb', positionDuet: ['rb', 'lb', 'dmf'], rarity: 'BIGTIME', height: 170, weight: 66,
    skills: ['pinpoint_cross'],
    stats: { speed: 92, shoot: 78, pass: 95, passAcc: 97, dribble: 90, heading: 68, defense: 96, stamina: 98 }
  },
  {
    id: 'bt_carlos_x', name: 'R. CARLOS (CROSS)', role: 'lb', positionDuet: ['lb', 'lmf'], rarity: 'BIGTIME', height: 168, weight: 70,
    skills: ['pinpoint_cross'],
    stats: { speed: 98, shoot: 96, pass: 93, passAcc: 94, dribble: 89, heading: 72, defense: 88, stamina: 97 }
  },
  {
    id: 'ep_ueda', name: 'A. UEDA', role: 'cf', positionDuet: ['cf'], rarity: 'EPIC', height: 182, weight: 76,
    skills: ['aerial_king'],
    stats: { speed: 88, shoot: 94, pass: 78, passAcc: 76, dribble: 82, heading: 99, defense: 58, stamina: 90 }
  },
  {
    id: 'ep_koller', name: 'J. KOLLER', role: 'cf', positionDuet: ['cf'], rarity: 'EPIC', height: 202, weight: 100,
    skills: ['aerial_king'],
    stats: { speed: 78, shoot: 93, pass: 80, passAcc: 78, dribble: 74, heading: 99, defense: 62, stamina: 86 }
  },
  {
    id: 'ep_beckham', name: 'D. BECKHAM', role: 'rw', positionDuet: ['rw', 'cm', 'rmf'], rarity: 'EPIC', height: 183, weight: 75,
    skills: ['pinpoint_cross'],
    stats: { speed: 84, shoot: 92, pass: 99, passAcc: 99, dribble: 85, heading: 76, defense: 72, stamina: 95 }
  },
  {
    id: 'bt_cr7', name: 'C. RONALDO (BT)', role: 'cf', positionDuet: ['cf', 'lw'], rarity: 'BIGTIME', height: 187, weight: 83,
    skills: ['aerial_king'],
    stats: { speed: 94, shoot: 98, pass: 84, passAcc: 82, dribble: 91, heading: 98, defense: 56, stamina: 92 }
  },
  {
    id: 'ep_neuer', name: 'M. NEUER', role: 'gk', positionDuet: ['gk'], rarity: 'EPIC', height: 193, weight: 92,
    skills: [],
    stats: { speed: 74, shoot: 65, pass: 92, passAcc: 91, dribble: 72, heading: 70, defense: 96, stamina: 88 }
  },

  // =========================================================
  // 150BOX 当たり枠（3人：クロスゲー）
  // =========================================================
  {
    id: 'ep_taa', name: 'T. A-ARNOLD', role: 'rb', positionDuet: ['rb', 'cm', 'dmf'], rarity: 'EPIC', height: 180, weight: 69,
    skills: ['pinpoint_cross'],
    stats: { speed: 87, shoot: 82, pass: 98, passAcc: 99, dribble: 84, heading: 70, defense: 82, stamina: 92 }
  },
  {
    id: 'ep_kostic', name: 'F. KOSTIC', role: 'lw', positionDuet: ['lw', 'lb', 'lmf'], rarity: 'EPIC', height: 184, weight: 82,
    skills: ['pinpoint_cross'],
    stats: { speed: 92, shoot: 82, pass: 93, passAcc: 95, dribble: 86, heading: 74, defense: 76, stamina: 96 }
  },
  {
    id: 'ep_kluivert', name: 'P. KLUIVERT', role: 'cf', positionDuet: ['cf'], rarity: 'EPIC', height: 188, weight: 81,
    skills: ['aerial_king'],
    stats: { speed: 89, shoot: 92, pass: 84, passAcc: 82, dribble: 86, heading: 96, defense: 60, stamina: 88 }
  },

  // =========================================================
  // 30BOX 当たり枠（1人：クロスが強いWG）
  // =========================================================
  {
    id: 'hl_sane', name: 'L. SANE', role: 'rw', positionDuet: ['rw', 'lw'], rarity: 'HIGHLIGHT', height: 183, weight: 75,
    skills: ['pinpoint_cross'],
    stats: { speed: 95, shoot: 86, pass: 87, passAcc: 90, dribble: 91, heading: 70, defense: 58, stamina: 88 }
  },

  // =========================================================
  // 既存BIGTIME / EPIC / HIGHLIGHT
  // =========================================================
  { id: 'bt_messi', name: 'L. MESSI (BT)', role: 'rw', positionDuet: ['rw', 'omf', 'cf'], rarity: 'BIGTIME', height: 170, weight: 72, skills: [], stats: { speed: 94, shoot: 98, pass: 99, passAcc: 98, dribble: 99, heading: 70, defense: 68, stamina: 88 } },
  { id: 'bt_mbappe', name: 'K. MBAPPE (BT)', role: 'cf', positionDuet: ['cf', 'lw'], rarity: 'BIGTIME', height: 178, weight: 75, skills: [], stats: { speed: 99, shoot: 96, pass: 88, passAcc: 85, dribble: 95, heading: 80, defense: 66, stamina: 92 } },
  { id: 'ep_ronaldinho', name: 'RONALDINHO', role: 'lw', positionDuet: ['lw', 'omf'], rarity: 'EPIC', height: 182, weight: 80, skills: [], stats: { speed: 92, shoot: 93, pass: 96, passAcc: 94, dribble: 99, heading: 74, defense: 62, stamina: 86 } },
  { id: 'ep_maldini', name: 'P. MALDINI', role: 'cb', positionDuet: ['cb', 'lb'], rarity: 'EPIC', height: 186, weight: 85, skills: [], stats: { speed: 88, shoot: 72, pass: 84, passAcc: 82, dribble: 78, heading: 93, defense: 99, stamina: 94 } },
  { id: 'ep_vieira', name: 'P. VIEIRA', role: 'dmf', positionDuet: ['dmf', 'cm'], rarity: 'EPIC', height: 192, weight: 83, skills: [], stats: { speed: 89, shoot: 82, pass: 86, passAcc: 84, dribble: 82, heading: 92, defense: 98, stamina: 97 } },
  { id: 'ep_pirlo', name: 'A. PIRLO', role: 'cm', positionDuet: ['cm', 'dmf', 'omf'], rarity: 'EPIC', height: 177, weight: 68, skills: [], stats: { speed: 78, shoot: 88, pass: 99, passAcc: 99, dribble: 90, heading: 64, defense: 74, stamina: 86 } },
  { id: 'ep_cafu', name: 'CAFU', role: 'rb', positionDuet: ['rb'], rarity: 'EPIC', height: 176, weight: 75, skills: [], stats: { speed: 95, shoot: 76, pass: 88, passAcc: 89, dribble: 86, heading: 72, defense: 89, stamina: 99 } },
  { id: 'ep_carlos', name: 'R. CARLOS', role: 'lb', positionDuet: ['lb'], rarity: 'EPIC', height: 168, weight: 70, skills: [], stats: { speed: 97, shoot: 95, pass: 87, passAcc: 88, dribble: 86, heading: 70, defense: 85, stamina: 96 } },
  { id: 'hl_haaland', name: 'E. HAALAND', role: 'cf', positionDuet: ['cf'], rarity: 'HIGHLIGHT', height: 195, weight: 88, skills: [], stats: { speed: 90, shoot: 94, pass: 74, passAcc: 72, dribble: 78, heading: 92, defense: 60, stamina: 86 } },
  { id: 'hl_rodri', name: 'RODRI', role: 'dmf', positionDuet: ['dmf', 'cm'], rarity: 'HIGHLIGHT', height: 191, weight: 82, skills: [], stats: { speed: 78, shoot: 82, pass: 90, passAcc: 92, dribble: 80, heading: 86, defense: 92, stamina: 91 } },
  { id: 'hl_vvd', name: 'VAN DIJK', role: 'cb', positionDuet: ['cb'], rarity: 'HIGHLIGHT', height: 193, weight: 92, skills: [], stats: { speed: 82, shoot: 72, pass: 80, passAcc: 78, dribble: 70, heading: 94, defense: 94, stamina: 87 } },

  // =========================================================
  // NORMAL（初期＆ハズレ枠）
  // =========================================================
  { id: 'n_gk1', name: 'ALISSON', role: 'gk', positionDuet: ['gk'], rarity: 'NORMAL', height: 193, weight: 91, skills: [], stats: { speed: 68, shoot: 60, pass: 82, passAcc: 80, dribble: 65, heading: 62, defense: 88, stamina: 82 } },
  { id: 'n_lb1', name: 'T. HERNANDEZ', role: 'lb', positionDuet: ['lb'], rarity: 'NORMAL', height: 184, weight: 81, skills: [], stats: { speed: 88, shoot: 74, pass: 78, passAcc: 78, dribble: 80, heading: 74, defense: 78, stamina: 86 } },
  { id: 'n_cb1', name: 'R. DIAS', role: 'cb', positionDuet: ['cb'], rarity: 'NORMAL', height: 187, weight: 83, skills: [], stats: { speed: 74, shoot: 62, pass: 72, passAcc: 72, dribble: 65, heading: 84, defense: 85, stamina: 82 } },
  { id: 'n_cb2', name: 'E. MILITAO', role: 'cb', positionDuet: ['cb', 'rb'], rarity: 'NORMAL', height: 186, weight: 78, skills: [], stats: { speed: 82, shoot: 60, pass: 70, passAcc: 70, dribble: 68, heading: 82, defense: 83, stamina: 81 } },
  { id: 'n_rb1', name: 'J. KOUNDE', role: 'rb', positionDuet: ['rb', 'cb'], rarity: 'NORMAL', height: 180, weight: 75, skills: [], stats: { speed: 81, shoot: 62, pass: 76, passAcc: 76, dribble: 74, heading: 80, defense: 84, stamina: 83 } },
  { id: 'n_dmf1', name: 'CASEMIRO', role: 'dmf', positionDuet: ['dmf', 'cb'], rarity: 'NORMAL', height: 185, weight: 84, skills: [], stats: { speed: 70, shoot: 74, pass: 78, passAcc: 77, dribble: 70, heading: 82, defense: 85, stamina: 82 } },
  { id: 'n_cm1', name: 'PEDRI', role: 'cm', positionDuet: ['cm', 'omf'], rarity: 'NORMAL', height: 174, weight: 65, skills: [], stats: { speed: 80, shoot: 74, pass: 86, passAcc: 87, dribble: 88, heading: 60, defense: 72, stamina: 84 } },
  { id: 'n_cm2', name: 'BELLINGHAM', role: 'cm', positionDuet: ['cm', 'omf', 'dmf'], rarity: 'NORMAL', height: 186, weight: 75, skills: [], stats: { speed: 82, shoot: 82, pass: 82, passAcc: 82, dribble: 84, heading: 80, defense: 80, stamina: 89 } },
  { id: 'n_lw1', name: 'VINICIUS JR', role: 'lw', positionDuet: ['lw', 'cf'], rarity: 'NORMAL', height: 176, weight: 73, skills: [], stats: { speed: 91, shoot: 80, pass: 79, passAcc: 77, dribble: 91, heading: 64, defense: 58, stamina: 84 } },
  { id: 'n_rw1', name: 'B. SAKA', role: 'rw', positionDuet: ['rw', 'lw'], rarity: 'NORMAL', height: 178, weight: 72, skills: [], stats: { speed: 86, shoot: 80, pass: 82, passAcc: 83, dribble: 86, heading: 68, defense: 68, stamina: 85 } },
  { id: 'n_cf1', name: 'L. MARTINEZ', role: 'cf', positionDuet: ['cf'], rarity: 'NORMAL', height: 174, weight: 72, skills: [], stats: { speed: 82, shoot: 85, pass: 74, passAcc: 73, dribble: 82, heading: 82, defense: 64, stamina: 82 } },
  { id: 'n_sub1', name: 'F. VALVERDE', role: 'cm', positionDuet: ['cm', 'rw', 'rb'], rarity: 'NORMAL', height: 182, weight: 78, skills: [], stats: { speed: 86, shoot: 83, pass: 81, passAcc: 80, dribble: 80, heading: 74, defense: 79, stamina: 92 } },
  { id: 'n_sub2', name: 'R. LEAO', role: 'lw', positionDuet: ['lw', 'cf'], rarity: 'NORMAL', height: 188, weight: 81, skills: [], stats: { speed: 92, shoot: 80, pass: 76, passAcc: 75, dribble: 88, heading: 78, defense: 55, stamina: 80 } },
  { id: 'n_sub3', name: 'D. RICE', role: 'dmf', positionDuet: ['dmf', 'cm', 'cb'], rarity: 'NORMAL', height: 188, weight: 80, skills: [], stats: { speed: 78, shoot: 74, pass: 81, passAcc: 82, dribble: 76, heading: 82, defense: 84, stamina: 88 } }
];

// 各BOX専用の当たり選手プール
window.GACHA_POOLS = {
  box200: ['bt_pele', 'ep_seaman', 'ep_nesta', 'ep_varane', 'ep_hakimi'],
  box250: ['bt_lahm', 'bt_carlos_x', 'ep_ueda', 'ep_koller', 'ep_beckham', 'bt_cr7', 'ep_neuer'],
  box150: ['ep_taa', 'ep_kostic', 'ep_kluivert'],
  box30:  ['hl_sane']
};

window.GameData = {
  save: null,

  getDefaultSave() {
    return {
      coins: 1200,
      gachaTickets: 0,
      ticket10s: 0,
      division: 10,
      matchMode: 'free',
      roadmapStreak: 0,
      roadmapActiveStage: 1,
      lastFreeSingleAt: 0,
      lastEventCoinAt: 0,
      missionPoints: 0,
      missionClaimed: false,
      box200: { seasonId: window.CURRENT_BOX_SEASONS.box200, remaining: 200, hitsRemaining: 5, first10Free: true },
      box250: { seasonId: window.CURRENT_BOX_SEASONS.box250, remaining: 250, hitsRemaining: 7, first10Discount: true, resetAt: Date.now() + 7 * 86400000 },
      box150: { seasonId: window.CURRENT_BOX_SEASONS.box150, remaining: 150, hitsRemaining: 3, resetAt: Date.now() + 5 * 86400000 },
      box30:  { seasonId: window.CURRENT_BOX_SEASONS.box30,  remaining: 30,  hitsRemaining: 1 },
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
    if (typeof this.save.gachaTickets !== 'number') this.save.gachaTickets = 0;
    if (typeof this.save.ticket10s !== 'number') this.save.ticket10s = 0;
    if (typeof this.save.roadmapStreak !== 'number') this.save.roadmapStreak = 0;
    if (typeof this.save.roadmapActiveStage !== 'number') this.save.roadmapActiveStage = 1;
    this.checkBoxResets();
    return this.save;
  },

  persist() {
    try { localStorage.setItem(window.GAME_STORAGE_KEY, JSON.stringify(this.save)); } catch (e) {}
  },

  // ★seasonId不一致または期限切れで自動フルリセット！
  checkBoxResets() {
    const now = Date.now();
    const seasons = window.CURRENT_BOX_SEASONS;

    if (!this.save.box200 || this.save.box200.seasonId !== seasons.box200) {
      this.save.box200 = { seasonId: seasons.box200, remaining: 200, hitsRemaining: 5, first10Free: true };
    }
    if (!this.save.box250 || this.save.box250.seasonId !== seasons.box250 || now >= this.save.box250.resetAt) {
      this.save.box250 = { seasonId: seasons.box250, remaining: 250, hitsRemaining: 7, first10Discount: true, resetAt: now + 7 * 86400000 };
    }
    if (!this.save.box150 || this.save.box150.seasonId !== seasons.box150 || now >= this.save.box150.resetAt) {
      this.save.box150 = { seasonId: seasons.box150, remaining: 150, hitsRemaining: 3, resetAt: now + 5 * 86400000 };
    }
    if (!this.save.box30 || this.save.box30.seasonId !== seasons.box30) {
      this.save.box30 = { seasonId: seasons.box30, remaining: 30, hitsRemaining: 1 };
    }
    this.persist();
  },

  // ★イベントコインは30分に1回受け取りOK！
  canClaimEventCoin() {
    const cooldown = 30 * 60 * 1000;
    return (Date.now() - (this.save.lastEventCoinAt || 0)) >= cooldown;
  },

  eventCoinRemainText() {
    const cooldown = 30 * 60 * 1000;
    const diff = cooldown - (Date.now() - (this.save.lastEventCoinAt || 0));
    if (diff <= 0) return '受取OK!';
    const m = Math.floor(diff / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    return `あと ${m}:${String(s).padStart(2, '0')}`;
  },

  claimEventCoin(amount = 300) {
    if (!this.canClaimEventCoin()) return false;
    this.save.coins += amount;
    this.save.lastEventCoinAt = Date.now();
    this.persist();
    return true;
  },

  // ★ダブル・アップ・ロードマップ（8勝制）のヘルパー
  getRoadmapReward(streak) {
    if (streak <= 0) return null;
    const idx = Math.min(8, Math.max(1, streak)) - 1;
    return window.ROADMAP_REWARDS[idx];
  },

  getRoadmapAiBoost(stage) {
    const st = Math.max(1, Math.min(8, Number(stage) || 1));
    if (st <= 4) return 1.0;
    if (st === 5) return 1.12;
    if (st === 6) return 1.18;
    if (st === 7) return 1.28;
    return 1.38;
  },

  getAwayTeamByRoadmapStage(stage = 1) {
    const st = Math.max(1, Math.min(8, Number(stage) || 1));
    const pick = (id) => this.getPlayerById(id);
    if (st === 1) return this.getAwayTeamByDivision(6);
    if (st === 2) return this.getAwayTeamByDivision(4);
    if (st === 3) return this.getAwayTeamByDivision(2);
    if (st === 4) return this.getAwayTeamByDivision(1);
    return [
      'ep_neuer', 'bt_carlos_x', 'hl_vvd', 'ep_maldini', 'bt_lahm',
      'ep_vieira', 'ep_pirlo', 'ep_taa', 'ep_beckham', 'bt_messi', 'bt_cr7'
    ].map(pick);
  },

  recordRoadmapResult(isWin) {
    if (isWin) {
      this.save.roadmapStreak = Math.min(8, (this.save.roadmapStreak || 0) + 1);
      this.save.roadmapActiveStage = Math.min(8, this.save.roadmapStreak + 1);
      this.persist();
      return { streak: this.save.roadmapStreak, clearedAll: this.save.roadmapStreak >= 8 };
    } else {
      this.save.roadmapStreak = 0;
      this.save.roadmapActiveStage = 1;
      this.persist();
      return { streak: 0, lost: true };
    }
  },

  cashoutRoadmap() {
    const streak = this.save.roadmapStreak || 0;
    const reward = this.getRoadmapReward(streak);
    if (!reward) return { error: '受け取れる報酬がありません（1勝以上が必要です）' };

    this.save.coins += reward.coins || 0;
    this.save.gachaTickets += reward.tickets || 0;
    this.save.ticket10s += reward.ticket10s || 0;
    this.save.roadmapStreak = 0;
    this.save.roadmapActiveStage = 1;
    this.persist();
    return { reward, streak };
  },

  addMissionPoint(amount = 1) {
    this.save.missionPoints = Math.min(30, (this.save.missionPoints || 0) + amount);
    this.persist();
    return this.save.missionPoints;
  },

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

  isPositionMatch(player, assignedRole) {
    if (!player || !assignedRole) return true;
    const target = window.normalizeRole(assignedRole);
    const duet = Array.isArray(player.positionDuet) && player.positionDuet.length > 0
      ? player.positionDuet.map(window.normalizeRole)
      : [window.normalizeRole(player.role)];
    return duet.includes(target);
  },

  getEffectiveStats(player, assignedRole = null) {
    const base = (player && player.stats) ? player.stats : {
      speed: 78, shoot: 78, pass: 78, passAcc: 78, dribble: 78, heading: 78, defense: 78, stamina: 78
    };
    const raw = {
      speed:   base.speed   ?? 78,
      shoot:   base.shoot   ?? 78,
      pass:    base.pass    ?? 78,
      passAcc: base.passAcc ?? base.pass ?? 78,
      dribble: base.dribble ?? base.speed ?? 78,
      heading: base.heading ?? 72,
      defense: base.defense ?? 78,
      stamina: base.stamina ?? 78
    };
    if (!assignedRole || this.isPositionMatch(player, assignedRole)) {
      return { ...raw, isOutOfPosition: false, penalty: 0 };
    }
    const clamp = (v) => Math.max(40, v - 15);
    return {
      speed:   clamp(raw.speed),
      shoot:   clamp(raw.shoot),
      pass:    clamp(raw.pass),
      passAcc: clamp(raw.passAcc),
      dribble: clamp(raw.dribble),
      heading: clamp(raw.heading),
      defense: clamp(raw.defense),
      stamina: clamp(raw.stamina),
      isOutOfPosition: true,
      penalty: -15
    };
  },

  computePhysics(player, assignedRole = null) {
    const st = this.getEffectiveStats(player, assignedRole);
    const height = (player && player.height) ? player.height : 180;
    const heightDiff = height - 180;

    return {
      maxSpeed:      6.2 + (st.speed / 100) * 4.4,
      accelRate:     10.5 + (st.speed / 100) * 5.0,
      dribbleSpeed:  6.0 + (st.dribble / 100) * 4.5,
      dribbleShield: 0.72 + (st.dribble / 100) * 0.56,
      kickSpeed:     28.0 + (st.shoot / 100) * 16.0,
      passPower:     0.85 + (st.pass / 100) * 0.35,
      passAccuracy:  0.70 + (st.passAcc / 100) * 0.30,
      headingPower:  0.78 + (st.heading / 100) * 0.52 + heightDiff * 0.008,
      aerialReach:   Math.max(-0.45, Math.min(0.95, heightDiff * 0.025)),
      defenseScale:  0.82 + (st.defense / 100) * 0.56,
      staminaScale:  0.65 + (st.stamina / 100) * 0.65,
      curlPower:     1.0 + (st.pass / 100) * 0.45,
      bodyStrength:  Math.max(0.75, 1.0 + heightDiff * 0.01),
      isOutOfPosition: st.isOutOfPosition,
      effectiveStats: st
    };
  },

  getAwayTeamByDivision(div = 10) {
    const d = Math.max(1, Math.min(10, Number(div) || 10));
    const pick = (id) => this.getPlayerById(id);

    const baseNormal = [
      'n_gk1', 'n_lb1', 'n_cb1', 'n_cb2', 'n_rb1',
      'n_dmf1', 'n_cm1', 'n_cm2', 'n_lw1', 'n_rw1', 'n_cf1'
    ];

    if (d <= 7 && d >= 5) {
      const team = [...baseNormal];
      if (d <= 7) team[10] = 'hl_haaland';
      if (d <= 6) team[5]  = 'hl_rodri';
      if (d <= 5) team[2]  = 'hl_vvd';
      return team.map(pick);
    }

    if (d <= 4 && d >= 2) {
      const team = [
        'n_gk1', 'n_lb1', 'hl_vvd', 'ep_maldini', 'n_rb1',
        'hl_rodri', 'ep_pirlo', 'n_cm2', 'ep_ronaldinho', 'hl_sane', 'hl_haaland'
      ];
      if (d <= 3) {
        team[1] = 'ep_carlos';
        team[4] = 'ep_cafu';
      }
      if (d <= 2) {
        team[0] = 'ep_neuer';
        team[5] = 'ep_vieira';
        team[10] = 'ep_ueda';
      }
      return team.map(pick);
    }

    if (d === 1) {
      return [
        'ep_neuer', 'bt_carlos_x', 'hl_vvd', 'ep_maldini', 'bt_lahm',
        'ep_vieira', 'ep_pirlo', 'ep_taa', 'ep_kostic', 'bt_messi', 'bt_cr7'
      ].map(pick);
    }

    return baseNormal.map(pick);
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

  // ★box200（初回10連無料・以降500コイン・チケ5枚）対応版 pullGacha
  pullGacha(boxType, count, isFree = false, useTicket = false) {
    const box = this.save[boxType];
    if (!box || box.remaining < count) return { error: 'BOXの残りが足りません' };

    let cost = 0;
    if (boxType === 'box200' && count === 10 && box.first10Free && !useTicket) {
      box.first10Free = false;
    } else if (isFree) {
      this.save.lastFreeSingleAt = Date.now();
    } else if (useTicket) {
      if (boxType === 'box200' && count === 10) {
        if ((this.save.gachaTickets || 0) < 5) return { error: 'ガチャチケットが足りません（10連必要: 5枚）' };
        this.save.gachaTickets -= 5;
      } else if (count === 10) {
        if ((this.save.ticket10s || 0) < 1) return { error: '10連チケットがありません' };
        this.save.ticket10s -= 1;
      } else {
        if ((this.save.gachaTickets || 0) < 1) return { error: 'ガチャチケットがありません' };
        this.save.gachaTickets -= 1;
      }
    } else {
      if (count === 10) {
        if (boxType === 'box200') cost = 500;
        else cost = (boxType === 'box250' && box.first10Discount) ? 500 : 900;
      } else {
        cost = boxType === 'box200' ? 50 : 100;
      }
      if (this.save.coins < cost) return { error: `コインが足りません（必要: ${cost}）` };
      this.save.coins -= cost;
      if (boxType === 'box250' && count === 10 && box.first10Discount) {
        box.first10Discount = false;
      }
    }

    const results = [];
    for (let i = 0; i < count; i++) {
      const hitChance = box.hitsRemaining / Math.max(1, box.remaining);
      const isHit = box.hitsRemaining > 0 && Math.random() < hitChance;
      box.remaining--;

      let picked = null;
      if (isHit) {
        box.hitsRemaining--;
        const poolIds = (window.GACHA_POOLS && window.GACHA_POOLS[boxType]) ? window.GACHA_POOLS[boxType] : [];
        const pool = poolIds.length > 0
          ? poolIds.map(id => this.getPlayerById(id))
          : window.MASTER_PLAYERS.filter(p => p.rarity !== 'NORMAL');
        picked = pool[Math.floor(Math.random() * pool.length)];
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
