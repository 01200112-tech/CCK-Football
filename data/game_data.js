// =========================================================
// data/game_data.js（大型アプデ完全版：8能力値・身長・適正ポジション-15・3種BOX個別プール・div連動CPU編成）
// =========================================================

window.GAME_STORAGE_KEY = 'cck_football_save_v1';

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
  // 既存BIGTIME / EPIC / HIGHLIGHT（8能力値＆身長＆positionDuet補完）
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
  // NORMAL（初期＆ハズレ枠：全選手に8能力値＆positionDuet補完）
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
  box250: ['bt_lahm', 'bt_carlos_x', 'ep_ueda', 'ep_koller', 'ep_beckham', 'bt_cr7', 'ep_neuer'],
  box150: ['ep_taa', 'ep_kostic', 'ep_kluivert'],
  box30:  ['hl_sane']
};

window.GameData = {
  save: null,

  getDefaultSave() {
    return {
      coins: 1200,
      division: 10,
      matchMode: 'free',
      lastFreeSingleAt: 0,
      lastEventCoinAt: 0,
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

  // ★適正ポジション判定（positionDuetに一致すればtrue）
  isPositionMatch(player, assignedRole) {
    if (!player || !assignedRole) return true;
    const target = window.normalizeRole(assignedRole);
    const duet = Array.isArray(player.positionDuet) && player.positionDuet.length > 0
      ? player.positionDuet.map(window.normalizeRole)
      : [window.normalizeRole(player.role)];
    return duet.includes(target);
  },

  // ★実効ステータス取得（適正外は全能力値 -15、下限40）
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

  // ★物理パラメータ算出（スピード・ドリブル分離、身長反映、適正-15反映）
  computePhysics(player, assignedRole = null) {
    const st = this.getEffectiveStats(player, assignedRole);
    const height = (player && player.height) ? player.height : 180;
    const heightDiff = height - 180; // 180cm基準

    return {
      // オフザボール＆守備時の移動速度（スピード基準）
      maxSpeed:      6.2 + (st.speed / 100) * 4.4,
      accelRate:     10.5 + (st.speed / 100) * 5.0,
      // ボール保持中の移動速度（ドリブル基準）
      dribbleSpeed:  6.0 + (st.dribble / 100) * 4.5,
      // ボールの取られにくさ（ドリブル基準：値が大きいほど奪われにくい）
      dribbleShield: 0.72 + (st.dribble / 100) * 0.56,
      // シュート・パス
      kickSpeed:     28.0 + (st.shoot / 100) * 16.0,
      passPower:     0.85 + (st.pass / 100) * 0.35,
      passAccuracy:  0.70 + (st.passAcc / 100) * 0.30,
      // 身長＆ヘディング（クロス・空中戦）
      headingPower:  0.78 + (st.heading / 100) * 0.52 + heightDiff * 0.008,
      aerialReach:   Math.max(-0.45, Math.min(0.95, heightDiff * 0.025)),
      // 守備・スタミナ・カーブ
      defenseScale:  0.82 + (st.defense / 100) * 0.56,
      staminaScale:  0.65 + (st.stamina / 100) * 0.65,
      curlPower:     1.0 + (st.pass / 100) * 0.45,
      bodyStrength:  Math.max(0.75, 1.0 + heightDiff * 0.01),
      // 適正フラグ
      isOutOfPosition: st.isOutOfPosition,
      effectiveStats: st
    };
  },

  // ★Division(1〜10)に応じた相手チーム11人の自動編成
  getAwayTeamByDivision(div = 10) {
    const d = Math.max(1, Math.min(10, Number(div) || 10));
    const pick = (id) => this.getPlayerById(id);

    // ベース（div10〜8：全員NORMAL）
    const baseNormal = [
      'n_gk1', 'n_lb1', 'n_cb1', 'n_cb2', 'n_rb1',
      'n_dmf1', 'n_cm1', 'n_cm2', 'n_lw1', 'n_rw1', 'n_cf1'
    ];

    // div7〜5：HIGHLIGHTを少しずつ投入
    if (d <= 7 && d >= 5) {
      const team = [...baseNormal];
      if (d <= 7) team[10] = 'hl_haaland';
      if (d <= 6) team[5]  = 'hl_rodri';
      if (d <= 5) team[2]  = 'hl_vvd';
      return team.map(pick);
    }

    // div4〜2：EPIC & HIGHLIGHT 主体（NORMAL少数）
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

    // div1：全員 BIGTIME / EPIC / HIGHLIGHT の最強クラス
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
