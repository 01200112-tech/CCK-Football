// =========================================================
// data/game_data.js（スペシャルレジェンドパック対応・完全版）
// ・新30BOX / 150BOX / 250BOX ラインナップ入れ替え
// ・900コイン1回限定「スペシャルレジェンドパック（9人から1人選択）」追加
// ・特殊スキル8種対応＆課金選手ステータス底上げ
// ・ポジション適性エリア微増＆ロードマップAIブースト緩和
// =========================================================

window.GAME_STORAGE_KEY = 'cck_football_save_v1';

// ★ガチャシーズンID（更新すると自動でフルリセット）
window.CURRENT_BOX_SEASONS = {
  box200: 'newyear_2027_200',
  box250: 'super_major_v2_250',
  box150: 'super_major_v2_150',
  box30:  'super_major_v2_30'
};

// ★特殊スキル表示用ラベル＆説明（スカッド画面ダブルタップ用）
window.SKILL_LABELS = {
  blitz_curve:      { name: 'ブリッツカーブ',       desc: '急激に曲がって落ちる超絶カーブシュート' },
  low_screamer:     { name: 'ロースクリーマー',     desc: '地を這う超威力のグラウンダーシュート' },
  edge_cross:       { name: 'エッジクロス',         desc: '縦に鋭く急落下するピンポイントパス' },
  power_tackle:     { name: 'パワータックル',       desc: '奪取時に相手を豪快に吹き飛ばし長時間硬直' },
  shicless_dash:    { name: 'シクレスダッシュ',     desc: '守備時のダッシュ・プレスでスタミナ消費激減' },
  momentum_dribble: { name: 'モメンタムドリブル',   desc: '敵ペナルティエリア内でドリブル速度＆キープ力大幅UP' },
  magnet_feet:      { name: 'マグネットフィート',   desc: '周囲の相手が多いほど奪われにくくなる' },
  bullet_head:      { name: 'バレットヘッド',       desc: '攻守両面でヘディングのリーチ・高さ・威力大幅UP' },
  // 既存互換
  aerial_king:      { name: 'バレットヘッド',       desc: '攻守両面でヘディングのリーチ・高さ・威力大幅UP' },
  pinpoint_cross:   { name: 'エッジクロス',         desc: '縦に鋭く急落下するピンポイントパス' }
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

// ★スペシャルレジェンドパック（900コイン・1回限定・9人から1人選択）
window.SPECIAL_LEGEND_PACK = {
  price: 900,
  title: 'スペシャルレジェンドパック',
  candidateIds: [
    'sl_cf_blitz', 'sl_cf_low', 'sl_cf_head',
    'sl_rw_edge', 'sl_omf_mom', 'sl_dmf_mag',
    'sl_dmf_shic', 'sl_cb_pow', 'sl_rb_pow'
  ]
};

window.MASTER_PLAYERS = [
  // =========================================================
  // ★ スペシャルレジェンドパック収録（9人：ガチスカ級＆特殊スキル1つ持ち）
  // =========================================================
  {
    id: 'sl_cf_blitz', name: 'A. DEL PIERO', role: 'cf', positionDuet: ['cf', 'omf', 'lw'], rarity: 'EPIC', height: 174, weight: 73,
    skills: ['blitz_curve'],
    stats: { speed: 92, shoot: 95, pass: 88, passAcc: 89, dribble: 94, heading: 76, defense: 48, stamina: 88 }
  },
  {
    id: 'sl_cf_low', name: 'G. BATISTUTA (SL)', role: 'cf', positionDuet: ['cf', 'rw'], rarity: 'EPIC', height: 185, weight: 80,
    skills: ['low_screamer'],
    stats: { speed: 90, shoot: 96, pass: 80, passAcc: 79, dribble: 86, heading: 91, defense: 48, stamina: 87 }
  },
  {
    id: 'sl_cf_head', name: 'M. KLOSE', role: 'cf', positionDuet: ['cf', 'omf'], rarity: 'EPIC', height: 184, weight: 79,
    skills: ['bullet_head'],
    stats: { speed: 89, shoot: 92, pass: 79, passAcc: 78, dribble: 83, heading: 96, defense: 54, stamina: 90 }
  },
  {
    id: 'sl_rw_edge', name: 'D. BECKHAM (SL)', role: 'rw', positionDuet: ['rw', 'cm', 'rmf'], rarity: 'EPIC', height: 183, weight: 76,
    skills: ['edge_cross'],
    stats: { speed: 87, shoot: 92, pass: 96, passAcc: 96, dribble: 89, heading: 74, defense: 68, stamina: 94 }
  },
  {
    id: 'sl_omf_mom', name: 'R. BAGGIO', role: 'omf', positionDuet: ['omf', 'cf', 'lw'], rarity: 'EPIC', height: 174, weight: 73,
    skills: ['momentum_dribble'],
    stats: { speed: 91, shoot: 91, pass: 92, passAcc: 91, dribble: 96, heading: 70, defense: 46, stamina: 86 }
  },
  {
    id: 'sl_dmf_mag', name: 'A. PIRLO (SL)', role: 'dmf', positionDuet: ['dmf', 'cm', 'omf'], rarity: 'EPIC', height: 177, weight: 68,
    skills: ['magnet_feet'],
    stats: { speed: 82, shoot: 86, pass: 96, passAcc: 96, dribble: 92, heading: 66, defense: 78, stamina: 89 }
  },
  {
    id: 'sl_dmf_shic', name: 'G. GATTUSO', role: 'dmf', positionDuet: ['dmf', 'cm'], rarity: 'EPIC', height: 177, weight: 77,
    skills: ['shicless_dash'],
    stats: { speed: 88, shoot: 74, pass: 82, passAcc: 81, dribble: 80, heading: 80, defense: 94, stamina: 97 }
  },
  {
    id: 'sl_cb_pow', name: 'P. MALDINI (SL)', role: 'cb', positionDuet: ['cb', 'lb', 'rb'], rarity: 'EPIC', height: 186, weight: 85,
    skills: ['power_tackle'],
    stats: { speed: 89, shoot: 62, pass: 82, passAcc: 81, dribble: 78, heading: 91, defense: 96, stamina: 92 }
  },
  {
    id: 'sl_rb_pow', name: 'L. THURAM', role: 'rb', positionDuet: ['rb', 'cb'], rarity: 'EPIC', height: 185, weight: 78,
    skills: ['power_tackle'],
    stats: { speed: 92, shoot: 64, pass: 80, passAcc: 79, dribble: 82, heading: 86, defense: 94, stamina: 93 }
  },

  // =========================================================
  // ⚡ 年末年始スペシャル 200BOX 当たり枠（既存維持・新スキル互換）
  // =========================================================
  {
    id: 'bt_pele', name: 'PELE (NY BT)', role: 'cf', positionDuet: ['cf', 'omf', 'lw', 'rw'], rarity: 'BIGTIME', height: 173, weight: 70,
    skills: ['blitz_curve', 'bullet_head'],
    stats: { speed: 102, shoot: 104, pass: 96, passAcc: 95, dribble: 105, heading: 95, defense: 62, stamina: 98 }
  },
  {
    id: 'ep_seaman', name: 'D. SEAMAN', role: 'gk', positionDuet: ['gk'], rarity: 'EPIC', height: 193, weight: 92,
    skills: [],
    stats: { speed: 72, shoot: 64, pass: 90, passAcc: 88, dribble: 68, heading: 70, defense: 102, stamina: 90 }
  },
  {
    id: 'ep_nesta', name: 'A. NESTA', role: 'cb', positionDuet: ['cb', 'dmf'], rarity: 'EPIC', height: 187, weight: 79,
    skills: ['bullet_head'],
    stats: { speed: 91, shoot: 70, pass: 84, passAcc: 84, dribble: 78, heading: 98, defense: 103, stamina: 96 }
  },
  {
    id: 'ep_varane', name: 'R. VARANE', role: 'cb', positionDuet: ['cb', 'rb'], rarity: 'EPIC', height: 191, weight: 81,
    skills: ['bullet_head'],
    stats: { speed: 95, shoot: 67, pass: 82, passAcc: 82, dribble: 76, heading: 97, defense: 100, stamina: 94 }
  },
  {
    id: 'ep_hakimi', name: 'A. HAKIMI', role: 'rb', positionDuet: ['rb', 'rmf', 'rw', 'lb'], rarity: 'EPIC', height: 181, weight: 73,
    skills: ['edge_cross'],
    stats: { speed: 102, shoot: 82, pass: 93, passAcc: 93, dribble: 94, heading: 78, defense: 91, stamina: 100 }
  },

  // =========================================================
  // 250BOX 当たり枠（7人：超大型アプデ記念レジェンド）
  // =========================================================
  {
    id: 'bt_beckham', name: 'D. BECKHAM', role: 'rw', positionDuet: ['rw', 'cm', 'rmf', 'omf'], rarity: 'BIGTIME', height: 183, weight: 75,
    skills: ['blitz_curve', 'momentum_dribble'],
    stats: { speed: 95, shoot: 101, pass: 105, passAcc: 105, dribble: 99, heading: 80, defense: 78, stamina: 102 }
  },
  {
    id: 'ep_batistuta', name: 'G. BATISTUTA', role: 'cf', positionDuet: ['cf', 'rw'], rarity: 'EPIC', height: 185, weight: 78,
    skills: ['low_screamer'],
    stats: { speed: 96, shoot: 104, pass: 84, passAcc: 82, dribble: 90, heading: 95, defense: 60, stamina: 94 }
  },
  {
    id: 'ep_veron', name: 'J. VERON', role: 'cm', positionDuet: ['cm', 'dmf', 'omf'], rarity: 'EPIC', height: 186, weight: 80,
    skills: ['edge_cross'],
    stats: { speed: 88, shoot: 95, pass: 103, passAcc: 103, dribble: 92, heading: 80, defense: 84, stamina: 96 }
  },
  {
    id: 'ep_bergkamp', name: 'D. BERGKAMP', role: 'cf', positionDuet: ['cf', 'omf', 'cm'], rarity: 'EPIC', height: 183, weight: 78,
    skills: ['magnet_feet'],
    stats: { speed: 91, shoot: 99, pass: 100, passAcc: 99, dribble: 103, heading: 78, defense: 62, stamina: 92 }
  },
  {
    id: 'ep_stam', name: 'J. STAM', role: 'cb', positionDuet: ['cb', 'rb', 'dmf'], rarity: 'EPIC', height: 191, weight: 89,
    skills: ['power_tackle'],
    stats: { speed: 93, shoot: 74, pass: 80, passAcc: 80, dribble: 74, heading: 99, defense: 104, stamina: 97 }
  },
  {
    id: 'ep_davids', name: 'E. DAVIDS', role: 'dmf', positionDuet: ['dmf', 'cm', 'lb'], rarity: 'EPIC', height: 169, weight: 68,
    skills: ['shicless_dash'],
    stats: { speed: 98, shoot: 86, pass: 90, passAcc: 89, dribble: 93, heading: 76, defense: 101, stamina: 105 }
  },
  {
    id: 'ep_kluivert', name: 'P. KLUIVERT', role: 'cf', positionDuet: ['cf', 'omf'], rarity: 'EPIC', height: 188, weight: 81,
    skills: ['bullet_head'],
    stats: { speed: 94, shoot: 97, pass: 88, passAcc: 86, dribble: 91, heading: 102, defense: 62, stamina: 93 }
  },

  // =========================================================
  // 150BOX 当たり枠（3人：左利き＆キック・フィジカル職人）
  // =========================================================
  {
    id: 'bt_adriano', name: 'ADRIANO', role: 'cf', positionDuet: ['cf', 'rw', 'lw'], rarity: 'BIGTIME', height: 189, weight: 87,
    skills: ['magnet_feet', 'low_screamer'],
    stats: { speed: 97, shoot: 104, pass: 86, passAcc: 84, dribble: 96, heading: 96, defense: 58, stamina: 95 }
  },
  {
    id: 'ep_mihajlovic', name: 'S. MIHAJLOVIC', role: 'cb', positionDuet: ['cb', 'lb', 'dmf'], rarity: 'EPIC', height: 185, weight: 78,
    skills: ['power_tackle', 'bullet_head'],
    stats: { speed: 88, shoot: 97, pass: 96, passAcc: 97, dribble: 82, heading: 96, defense: 100, stamina: 95 }
  },
  {
    id: 'ep_recoba', name: 'A. RECOBA', role: 'omf', positionDuet: ['omf', 'lw', 'rw', 'cf'], rarity: 'EPIC', height: 179, weight: 75,
    skills: ['blitz_curve'],
    stats: { speed: 95, shoot: 98, pass: 97, passAcc: 98, dribble: 100, heading: 72, defense: 58, stamina: 90 }
  },

  // =========================================================
  // 30BOX 当たり枠（1人：渋い職人・エマニュエル・プティ）
  // =========================================================
  {
    id: 'hl_petit', name: 'E. PETIT', role: 'dmf', positionDuet: ['dmf', 'cm', 'lb'], rarity: 'HIGHLIGHT', height: 185, weight: 79,
    skills: ['shicless_dash'],
    stats: { speed: 90, shoot: 84, pass: 91, passAcc: 92, dribble: 86, heading: 86, defense: 96, stamina: 101 }
  },

  // =========================================================
  // 既存BIGTIME / EPIC / HIGHLIGHT（ステータス底上げ＆適性微増）
  // =========================================================
  { id: 'bt_messi', name: 'L. MESSI (BT)', role: 'rw', positionDuet: ['rw', 'omf', 'cf', 'cm'], rarity: 'BIGTIME', height: 170, weight: 72, skills: [], stats: { speed: 96, shoot: 100, pass: 101, passAcc: 100, dribble: 102, heading: 72, defense: 70, stamina: 91 } },
  { id: 'bt_mbappe', name: 'K. MBAPPE (BT)', role: 'cf', positionDuet: ['cf', 'lw', 'rw'], rarity: 'BIGTIME', height: 178, weight: 75, skills: [], stats: { speed: 102, shoot: 98, pass: 90, passAcc: 87, dribble: 97, heading: 82, defense: 68, stamina: 94 } },
  { id: 'ep_ronaldinho', name: 'RONALDINHO', role: 'lw', positionDuet: ['lw', 'omf', 'cf'], rarity: 'EPIC', height: 182, weight: 80, skills: [], stats: { speed: 94, shoot: 95, pass: 98, passAcc: 96, dribble: 102, heading: 76, defense: 64, stamina: 89 } },
  { id: 'ep_maldini', name: 'P. MALDINI', role: 'cb', positionDuet: ['cb', 'lb', 'rb'], rarity: 'EPIC', height: 186, weight: 85, skills: [], stats: { speed: 90, shoot: 74, pass: 86, passAcc: 84, dribble: 80, heading: 95, defense: 102, stamina: 96 } },
  { id: 'ep_vieira', name: 'P. VIEIRA', role: 'dmf', positionDuet: ['dmf', 'cm', 'cb'], rarity: 'EPIC', height: 192, weight: 83, skills: [], stats: { speed: 91, shoot: 84, pass: 88, passAcc: 86, dribble: 84, heading: 94, defense: 101, stamina: 99 } },
  { id: 'ep_pirlo', name: 'A. PIRLO', role: 'cm', positionDuet: ['cm', 'dmf', 'omf'], rarity: 'EPIC', height: 177, weight: 68, skills: [], stats: { speed: 80, shoot: 90, pass: 102, passAcc: 102, dribble: 92, heading: 66, defense: 76, stamina: 89 } },
  { id: 'ep_cafu', name: 'CAFU', role: 'rb', positionDuet: ['rb', 'rmf', 'rw'], rarity: 'EPIC', height: 176, weight: 75, skills: [], stats: { speed: 97, shoot: 78, pass: 90, passAcc: 91, dribble: 88, heading: 74, defense: 91, stamina: 101 } },
  { id: 'ep_carlos', name: 'R. CARLOS', role: 'lb', positionDuet: ['lb', 'lmf', 'lw'], rarity: 'EPIC', height: 168, weight: 70, skills: [], stats: { speed: 99, shoot: 98, pass: 89, passAcc: 90, dribble: 88, heading: 72, defense: 87, stamina: 98 } },
  { id: 'hl_haaland', name: 'E. HAALAND', role: 'cf', positionDuet: ['cf', 'rw'], rarity: 'HIGHLIGHT', height: 195, weight: 88, skills: [], stats: { speed: 92, shoot: 96, pass: 76, passAcc: 74, dribble: 80, heading: 94, defense: 62, stamina: 88 } },
  { id: 'hl_rodri', name: 'RODRI', role: 'dmf', positionDuet: ['dmf', 'cm', 'cb'], rarity: 'HIGHLIGHT', height: 191, weight: 82, skills: [], stats: { speed: 80, shoot: 84, pass: 92, passAcc: 94, dribble: 82, heading: 88, defense: 94, stamina: 93 } },
  { id: 'hl_vvd', name: 'VAN DIJK', role: 'cb', positionDuet: ['cb', 'dmf'], rarity: 'HIGHLIGHT', height: 193, weight: 92, skills: [], stats: { speed: 84, shoot: 74, pass: 82, passAcc: 80, dribble: 72, heading: 96, defense: 96, stamina: 89 } },

  // =========================================================
  // NORMAL（初期＆ハズレ枠：適性エリアを少しだけ拡張）
  // =========================================================
  { id: 'n_gk1', name: 'ALISSON', role: 'gk', positionDuet: ['gk'], rarity: 'NORMAL', height: 193, weight: 91, skills: [], stats: { speed: 68, shoot: 60, pass: 82, passAcc: 80, dribble: 65, heading: 62, defense: 88, stamina: 82 } },
  { id: 'n_lb1', name: 'T. HERNANDEZ', role: 'lb', positionDuet: ['lb', 'lw'], rarity: 'NORMAL', height: 184, weight: 81, skills: [], stats: { speed: 88, shoot: 74, pass: 78, passAcc: 78, dribble: 80, heading: 74, defense: 78, stamina: 86 } },
  { id: 'n_cb1', name: 'R. DIAS', role: 'cb', positionDuet: ['cb', 'dmf'], rarity: 'NORMAL', height: 187, weight: 83, skills: [], stats: { speed: 74, shoot: 62, pass: 72, passAcc: 72, dribble: 65, heading: 84, defense: 85, stamina: 82 } },
  { id: 'n_cb2', name: 'E. MILITAO', role: 'cb', positionDuet: ['cb', 'rb'], rarity: 'NORMAL', height: 186, weight: 78, skills: [], stats: { speed: 82, shoot: 60, pass: 70, passAcc: 70, dribble: 68, heading: 82, defense: 83, stamina: 81 } },
  { id: 'n_rb1', name: 'J. KOUNDE', role: 'rb', positionDuet: ['rb', 'cb'], rarity: 'NORMAL', height: 180, weight: 75, skills: [], stats: { speed: 81, shoot: 62, pass: 76, passAcc: 76, dribble: 74, heading: 80, defense: 84, stamina: 83 } },
  { id: 'n_dmf1', name: 'CASEMIRO', role: 'dmf', positionDuet: ['dmf', 'cb', 'cm'], rarity: 'NORMAL', height: 185, weight: 84, skills: [], stats: { speed: 70, shoot: 74, pass: 78, passAcc: 77, dribble: 70, heading: 82, defense: 85, stamina: 82 } },
  { id: 'n_cm1', name: 'PEDRI', role: 'cm', positionDuet: ['cm', 'omf', 'lw'], rarity: 'NORMAL', height: 174, weight: 65, skills: [], stats: { speed: 80, shoot: 74, pass: 86, passAcc: 87, dribble: 88, heading: 60, defense: 72, stamina: 84 } },
  { id: 'n_cm2', name: 'BELLINGHAM', role: 'cm', positionDuet: ['cm', 'omf', 'dmf'], rarity: 'NORMAL', height: 186, weight: 75, skills: [], stats: { speed: 82, shoot: 82, pass: 82, passAcc: 82, dribble: 84, heading: 80, defense: 80, stamina: 89 } },
  { id: 'n_lw1', name: 'VINICIUS JR', role: 'lw', positionDuet: ['lw', 'cf', 'rw'], rarity: 'NORMAL', height: 176, weight: 73, skills: [], stats: { speed: 91, shoot: 80, pass: 79, passAcc: 77, dribble: 91, heading: 64, defense: 58, stamina: 84 } },
  { id: 'n_rw1', name: 'B. SAKA', role: 'rw', positionDuet: ['rw', 'lw', 'lb'], rarity: 'NORMAL', height: 178, weight: 72, skills: [], stats: { speed: 86, shoot: 80, pass: 82, passAcc: 83, dribble: 86, heading: 68, defense: 68, stamina: 85 } },
  { id: 'n_cf1', name: 'L. MARTINEZ', role: 'cf', positionDuet: ['cf', 'omf'], rarity: 'NORMAL', height: 174, weight: 72, skills: [], stats: { speed: 82, shoot: 85, pass: 74, passAcc: 73, dribble: 82, heading: 82, defense: 64, stamina: 82 } },
  { id: 'n_sub1', name: 'F. VALVERDE', role: 'cm', positionDuet: ['cm', 'rw', 'rb', 'dmf'], rarity: 'NORMAL', height: 182, weight: 78, skills: [], stats: { speed: 86, shoot: 83, pass: 81, passAcc: 80, dribble: 80, heading: 74, defense: 79, stamina: 92 } },
  { id: 'n_sub2', name: 'R. LEAO', role: 'lw', positionDuet: ['lw', 'cf'], rarity: 'NORMAL', height: 188, weight: 81, skills: [], stats: { speed: 92, shoot: 80, pass: 76, passAcc: 75, dribble: 88, heading: 78, defense: 55, stamina: 80 } },
  { id: 'n_sub3', name: 'D. RICE', role: 'dmf', positionDuet: ['dmf', 'cm', 'cb'], rarity: 'NORMAL', height: 188, weight: 80, skills: [], stats: { speed: 78, shoot: 74, pass: 81, passAcc: 82, dribble: 76, heading: 82, defense: 84, stamina: 88 } }
];

// 各BOX専用の当たり選手プール
window.GACHA_POOLS = {
  box200: ['bt_pele', 'ep_seaman', 'ep_nesta', 'ep_varane', 'ep_hakimi'],
  box250: ['bt_beckham', 'ep_batistuta', 'ep_veron', 'ep_bergkamp', 'ep_stam', 'ep_davids', 'ep_kluivert'],
  box150: ['bt_adriano', 'ep_mihajlovic', 'ep_recoba'],
  box30:  ['hl_petit']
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
      specialLegendPackClaimed: false, // ★900コイン1回限定パック購入済みフラグ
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
    if (typeof this.save.specialLegendPackClaimed !== 'boolean') this.save.specialLegendPackClaimed = false;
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

  // ★スペシャルレジェンドパック：候補選手リスト取得
  getSpecialLegendCandidates() {
    const ids = (window.SPECIAL_LEGEND_PACK && window.SPECIAL_LEGEND_PACK.candidateIds) || [];
    return ids.map(id => this.getPlayerById(id));
  },

  // ★スペシャルレジェンドパック：900コインで購入＆指名獲得
  claimSpecialLegendPlayer(playerId) {
    if (this.save.specialLegendPackClaimed) {
      return { error: 'すでに購入済みです（1回限定）' };
    }
    const price = (window.SPECIAL_LEGEND_PACK && window.SPECIAL_LEGEND_PACK.price) || 900;
    if ((this.save.coins || 0) < price) {
      return { error: `コインが足りません（必要: ${price}）` };
    }
    const ids = (window.SPECIAL_LEGEND_PACK && window.SPECIAL_LEGEND_PACK.candidateIds) || [];
    if (!ids.includes(playerId)) {
      return { error: '対象の選手が見つかりません' };
    }

    this.save.coins -= price;
    this.save.specialLegendPackClaimed = true;
    if (!this.save.ownedIds.includes(playerId)) {
      this.save.ownedIds.push(playerId);
    }
    this.persist();
    return { player: this.getPlayerById(playerId), cost: price };
  },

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

  getRoadmapReward(streak) {
    if (streak <= 0) return null;
    const idx = Math.min(8, Math.max(1, streak)) - 1;
    return window.ROADMAP_REWARDS[idx];
  },

  getRoadmapAiBoost(stage) {
    const st = Math.max(1, Math.min(8, Number(stage) || 1));
    if (st <= 4) return 1.0;
    if (st === 5) return 1.03;
    if (st === 6) return 1.06;
    if (st === 7) return 1.09;
    return 1.12;
  },

  getAwayTeamByRoadmapStage(stage = 1) {
    const st = Math.max(1, Math.min(8, Number(stage) || 1));
    const pick = (id) => this.getPlayerById(id);
    if (st === 1) return this.getAwayTeamByDivision(6);
    if (st === 2) return this.getAwayTeamByDivision(4);
    if (st === 3) return this.getAwayTeamByDivision(2);
    if (st === 4) return this.getAwayTeamByDivision(1);
    return [
      'ep_seaman', 'ep_carlos', 'ep_stam', 'ep_nesta', 'ep_hakimi',
      'ep_davids', 'ep_veron', 'ep_mihajlovic', 'bt_beckham', 'bt_adriano', 'bt_pele'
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
      if (d <= 6) team[5]  = 'hl_petit';
      if (d <= 5) team[2]  = 'hl_vvd';
      return team.map(pick);
    }

    if (d <= 4 && d >= 2) {
      const team = [
        'n_gk1', 'n_lb1', 'hl_vvd', 'ep_maldini', 'n_rb1',
        'hl_rodri', 'ep_pirlo', 'n_cm2', 'ep_ronaldinho', 'ep_recoba', 'hl_haaland'
      ];
      if (d <= 3) {
        team[1] = 'ep_carlos';
        team[4] = 'ep_cafu';
      }
      if (d <= 2) {
        team[0] = 'ep_seaman';
        team[5] = 'ep_vieira';
        team[10] = 'ep_batistuta';
      }
      return team.map(pick);
    }

    if (d === 1) {
      return [
        'ep_seaman', 'ep_carlos', 'hl_vvd', 'ep_maldini', 'ep_hakimi',
        'ep_vieira', 'ep_veron', 'ep_mihajlovic', 'ep_recoba', 'bt_messi', 'bt_adriano'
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
