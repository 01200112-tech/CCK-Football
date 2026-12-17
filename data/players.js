// =========================================================
// data/players.js  [Part 1/3]
// プロ仕様 選手データベース（ガチャ＆3D試合エンジン共通）
// ・height(cm) / weight(kg) を3Dモデルの体格と空中戦に直結
// ・全能力値が物理演算・AI思考・シュート精度に反映される
// =========================================================

window.PLAYER_DB = {
  // -------------------------------------------------------
  // レアリティ定義（ガチャ演出・カードフレーム色・出現率）
  // -------------------------------------------------------
  rarities: {
    BIGTIME: { label: 'BIGTIME', color: '#facc15', glow: '#f59e0b', order: 4 },
    EPIC:    { label: 'EPIC',    color: '#c084fc', glow: '#9333ea', order: 3 },
    WEEKLY:  { label: 'FEATURED',color: '#38bdf8', glow: '#0284c7', order: 2 },
    STANDARD:{ label: 'STANDARD',color: '#94a3b8', glow: '#475569', order: 1 }
  },

  // -------------------------------------------------------
  // BIGTIME / EPIC 当たり枠（ガチャの目玉・ぶっ壊れ性能）
  // -------------------------------------------------------
  legends: [
    {
      id: 'bt_001',
      name: 'リオネル・神の子',
      pos: 'RWG',
      rarity: 'BIGTIME',
      ovr: 105,
      height: 170,
      weight: 72,
      foot: 'left',
      playStyle: 'チャンスメイカー',
      stats: {
        speed: 94, accel: 98, stamina: 88,
        dribble: 99, ballCtrl: 99,
        shortPass: 95, longPass: 90,
        finishing: 97, kickPower: 91, curl: 99,
        heading: 72, jump: 75, physical: 76,
        defense: 48, intercept: 52, gk: 40
      },
      skills: ['コントロールカーブ', 'ダブルタッチ', 'スルーパス', 'ワンタッチシュート']
    },
    {
      id: 'bt_002',
      name: 'クリスティアーノ・皇帝',
      pos: 'CF',
      rarity: 'BIGTIME',
      ovr: 104,
      height: 187,
      weight: 84,
      foot: 'right',
      playStyle: 'ラインブレイカー',
      stats: {
        speed: 96, accel: 94, stamina: 90,
        dribble: 91, ballCtrl: 92,
        shortPass: 82, longPass: 80,
        finishing: 99, kickPower: 99, curl: 90,
        heading: 99, jump: 99, physical: 93,
        defense: 42, intercept: 45, gk: 40
      },
      skills: ['ライジングシュート', 'エアバトル', 'ヘッダー', '無回転シュート']
    },
    {
      id: 'bt_003',
      name: 'パオロ・鉄壁の門番',
      pos: 'CB',
      rarity: 'BIGTIME',
      ovr: 103,
      height: 186,
      weight: 82,
      foot: 'right',
      playStyle: 'ビルドアップ',
      stats: {
        speed: 90, accel: 88, stamina: 93,
        dribble: 78, ballCtrl: 82,
        shortPass: 85, longPass: 84,
        finishing: 58, kickPower: 82, curl: 68,
        heading: 95, jump: 94, physical: 96,
        defense: 99, intercept: 99, gk: 40
      },
      skills: ['インターセプト', 'マンマーク', 'ブロッカー', 'エアバトル']
    },
    {
      id: 'ep_001',
      name: 'ネイマール・魔術師',
      pos: 'LWG',
      rarity: 'EPIC',
      ovr: 102,
      height: 175,
      weight: 68,
      foot: 'right',
      playStyle: 'ウイングストライカー',
      stats: {
        speed: 93, accel: 97, stamina: 86,
        dribble: 99, ballCtrl: 98,
        shortPass: 91, longPass: 86,
        finishing: 93, kickPower: 88, curl: 96,
        heading: 68, jump: 74, physical: 70,
        defense: 44, intercept: 48, gk: 40
      },
      skills: ['ダブルタッチ', 'ルーレット', 'コントロールカーブ', 'スルーパス']
    },
    {
      id: 'ep_002',
      name: 'シャビ・司令塔',
      pos: 'CMF',
      rarity: 'EPIC',
      ovr: 101,
      height: 170,
      weight: 68,
      foot: 'right',
      playStyle: 'プレーメイカー',
      stats: {
        speed: 83, accel: 86, stamina: 96,
        dribble: 94, ballCtrl: 97,
        shortPass: 99, longPass: 98,
        finishing: 78, kickPower: 82, curl: 92,
        heading: 62, jump: 68, physical: 72,
        defense: 78, intercept: 86, gk: 40
      },
      skills: ['ワンタッチパス', 'スルーパス', 'ピンポイントクロス', 'バックスピンロブ']
    },
    {
      id: 'ep_003',
      name: 'オリバー・守護神',
      pos: 'GK',
      rarity: 'EPIC',
      ovr: 100,
      height: 193,
      weight: 91,
      foot: 'right',
      playStyle: '守備的GK',
      stats: {
        speed: 68, accel: 70, stamina: 85,
        dribble: 55, ballCtrl: 60,
        shortPass: 70, longPass: 82,
        finishing: 35, kickPower: 92, curl: 55,
        heading: 70, jump: 95, physical: 94,
        defense: 65, intercept: 68, gk: 99
      },
      skills: ['低弾道パントキック', 'GKロングスロー', 'PKストッパー']
    }
  ]
};
// =========================================================
// data/players.js  [Part 2/3]
// FEATURED（週間注目選手）＆ 初期スタメン11人（STANDARD）
// ※Part 1/3 の一番下（}; の後ろ）にそのまま貼り付けてOK
// =========================================================

window.PLAYER_DB.featured = [
  {
    id: 'ft_001',
    name: 'キリアン・音速の矢',
    pos: 'CF',
    rarity: 'WEEKLY',
    ovr: 98,
    height: 178,
    weight: 75,
    foot: 'right',
    playStyle: 'ラインブレイカー',
    stats: {
      speed: 99, accel: 99, stamina: 88,
      dribble: 94, ballCtrl: 91,
      shortPass: 82, longPass: 78,
      finishing: 94, kickPower: 93, curl: 85,
      heading: 78, jump: 84, physical: 82,
      defense: 40, intercept: 42, gk: 40
    },
    skills: ['ライジングシュート', 'ダブルタッチ', 'シザーズ']
  },
  {
    id: 'ft_002',
    name: 'ケビン・精密機械',
    pos: 'OMF',
    rarity: 'WEEKLY',
    ovr: 97,
    height: 181,
    weight: 70,
    foot: 'right',
    playStyle: 'チャンスメイカー',
    stats: {
      speed: 84, accel: 82, stamina: 92,
      dribble: 89, ballCtrl: 93,
      shortPass: 97, longPass: 98,
      finishing: 86, kickPower: 94, curl: 93,
      heading: 70, jump: 72, physical: 80,
      defense: 68, intercept: 74, gk: 40
    },
    skills: ['スルーパス', 'ピンポイントクロス', 'ミドルシュート']
  },
  {
    id: 'ft_003',
    name: 'フィルジル・空中戦の王',
    pos: 'CB',
    rarity: 'WEEKLY',
    ovr: 97,
    height: 193,
    weight: 92,
    foot: 'right',
    playStyle: 'ビルドアップ',
    stats: {
      speed: 84, accel: 78, stamina: 88,
      dribble: 72, ballCtrl: 78,
      shortPass: 82, longPass: 86,
      finishing: 62, kickPower: 85, curl: 65,
      heading: 96, jump: 94, physical: 98,
      defense: 96, intercept: 95, gk: 40
    },
    skills: ['エアバトル', 'インターセプト', 'ブロッカー']
  },
  {
    id: 'ft_004',
    name: 'ジュード・万能の心臓',
    pos: 'CMF',
    rarity: 'WEEKLY',
    ovr: 96,
    height: 186,
    weight: 75,
    foot: 'right',
    playStyle: 'ボックス・トゥ・ボックス',
    stats: {
      speed: 88, accel: 89, stamina: 97,
      dribble: 90, ballCtrl: 91,
      shortPass: 90, longPass: 86,
      finishing: 87, kickPower: 86, curl: 82,
      heading: 84, jump: 86, physical: 89,
      defense: 84, intercept: 86, gk: 40
    },
    skills: ['闘争心', 'ワンタッチパス', '飛び出し']
  }
];

window.PLAYER_DB.starters = [
  {
    id: 'st_gk', name: '田中・守護', pos: 'GK', rarity: 'STANDARD', ovr: 78,
    height: 188, weight: 82, foot: 'right', playStyle: '攻撃的GK',
    stats: { speed: 62, accel: 64, stamina: 80, dribble: 52, ballCtrl: 55, shortPass: 66, longPass: 72, finishing: 32, kickPower: 80, curl: 50, heading: 65, jump: 82, physical: 80, defense: 58, intercept: 60, gk: 80 },
    skills: ['低弾道パントキック']
  },
  {
    id: 'st_lb', name: '佐藤・左SB', pos: 'LB', rarity: 'STANDARD', ovr: 77,
    height: 175, weight: 70, foot: 'left', playStyle: '攻撃的SB',
    stats: { speed: 84, accel: 85, stamina: 86, dribble: 76, ballCtrl: 75, shortPass: 76, longPass: 75, finishing: 58, kickPower: 74, curl: 72, heading: 68, jump: 72, physical: 72, defense: 74, intercept: 73, gk: 40 },
    skills: ['ピンポイントクロス']
  },
  {
    id: 'st_cb1', name: '鈴木・左CB', pos: 'CB', rarity: 'STANDARD', ovr: 79,
    height: 185, weight: 79, foot: 'right', playStyle: 'ハードプレス',
    stats: { speed: 74, accel: 72, stamina: 82, dribble: 62, ballCtrl: 66, shortPass: 72, longPass: 70, finishing: 48, kickPower: 75, curl: 55, heading: 82, jump: 83, physical: 84, defense: 80, intercept: 79, gk: 40 },
    skills: ['マンマーク']
  },
  {
    id: 'st_cb2', name: '高橋・右CB', pos: 'CB', rarity: 'STANDARD', ovr: 79,
    height: 187, weight: 81, foot: 'right', playStyle: 'ビルドアップ',
    stats: { speed: 75, accel: 73, stamina: 82, dribble: 65, ballCtrl: 69, shortPass: 76, longPass: 77, finishing: 46, kickPower: 76, curl: 58, heading: 83, jump: 82, physical: 83, defense: 81, intercept: 80, gk: 40 },
    skills: ['インターセプト']
  },
  {
    id: 'st_rb', name: '伊藤・右SB', pos: 'RB', rarity: 'STANDARD', ovr: 77,
    height: 176, weight: 71, foot: 'right', playStyle: 'インナーラップSB',
    stats: { speed: 83, accel: 84, stamina: 87, dribble: 75, ballCtrl: 76, shortPass: 77, longPass: 76, finishing: 56, kickPower: 74, curl: 70, heading: 69, jump: 73, physical: 74, defense: 75, intercept: 75, gk: 40 },
    skills: ['インターセプト']
  },
  {
    id: 'st_dmf', name: '渡辺・アンカー', pos: 'DMF', rarity: 'STANDARD', ovr: 80,
    height: 182, weight: 76, foot: 'right', playStyle: 'アンカー',
    stats: { speed: 76, accel: 75, stamina: 89, dribble: 74, ballCtrl: 78, shortPass: 82, longPass: 80, finishing: 62, kickPower: 78, curl: 68, heading: 76, jump: 78, physical: 82, defense: 82, intercept: 83, gk: 40 },
    skills: ['ワンタッチパス', 'インターセプト']
  },
  {
    id: 'st_cmf1', name: '山本・左MF', pos: 'CMF', rarity: 'STANDARD', ovr: 79,
    height: 177, weight: 70, foot: 'left', playStyle: 'ボックス・トゥ・ボックス',
    stats: { speed: 80, accel: 81, stamina: 88, dribble: 80, ballCtrl: 81, shortPass: 82, longPass: 79, finishing: 70, kickPower: 76, curl: 76, heading: 68, jump: 72, physical: 74, defense: 72, intercept: 74, gk: 40 },
    skills: ['スルーパス']
  },
  {
    id: 'st_cmf2', name: '中村・右MF', pos: 'CMF', rarity: 'STANDARD', ovr: 79,
    height: 176, weight: 69, foot: 'right', playStyle: 'プレーメイカー',
    stats: { speed: 78, accel: 80, stamina: 86, dribble: 81, ballCtrl: 82, shortPass: 84, longPass: 82, finishing: 72, kickPower: 75, curl: 80, heading: 65, jump: 70, physical: 71, defense: 70, intercept: 72, gk: 40 },
    skills: ['ワンタッチパス']
  },
  {
    id: 'st_lwg', name: '小林・左WG', pos: 'LWG', rarity: 'STANDARD', ovr: 80,
    height: 174, weight: 67, foot: 'right', playStyle: 'ウイングストライカー',
    stats: { speed: 87, accel: 89, stamina: 82, dribble: 83, ballCtrl: 82, shortPass: 75, longPass: 72
            // =========================================================
// data/players.js  [Part 3/3]
// 相手CPU最強チーム（レジェンド級11人）＆ ヘルパー関数
// ※Part 2/3 の一番下にそのまま貼り付けて保存すれば完成！
// =========================================================

window.PLAYER_DB.cpuLegend = [
  {
    id: 'cpu_gk', name: 'CPU 守護神', pos: 'GK', rarity: 'EPIC', ovr: 96,
    height: 194, weight: 90, foot: 'right', playStyle: '攻撃的GK',
    stats: { speed: 70, accel: 72, stamina: 90, dribble: 60, ballCtrl: 64, shortPass: 76, longPass: 84, finishing: 35, kickPower: 90, curl: 55, heading: 72, jump: 94, physical: 92, defense: 68, intercept: 72, gk: 96 },
    skills: ['低弾道パントキック', 'PKストッパー']
  },
  {
    id: 'cpu_lb', name: 'CPU 左SB', pos: 'LB', rarity: 'WEEKLY', ovr: 93,
    height: 179, weight: 74, foot: 'left', playStyle: '攻撃的SB',
    stats: { speed: 95, accel: 94, stamina: 95, dribble: 86, ballCtrl: 86, shortPass: 86, longPass: 85, finishing: 70, kickPower: 85, curl: 82, heading: 76, jump: 80, physical: 82, defense: 88, intercept: 89, gk: 40 },
    skills: ['インターセプト', 'ピンポイントクロス']
  },
  {
    id: 'cpu_cb1', name: 'CPU 左CB', pos: 'CB', rarity: 'EPIC', ovr: 95,
    height: 191, weight: 88, foot: 'right', playStyle: 'ハードプレス',
    stats: { speed: 88, accel: 86, stamina: 92, dribble: 74, ballCtrl: 78, shortPass: 82, longPass: 84, finishing: 58, kickPower: 84, curl: 62, heading: 94, jump: 93, physical: 96, defense: 95, intercept: 95, gk: 40 },
    skills: ['マンマーク', 'ブロッカー', 'エアバトル']
  },
  {
    id: 'cpu_cb2', name: 'CPU 右CB', pos: 'CB', rarity: 'EPIC', ovr: 95,
    height: 190, weight: 86, foot: 'right', playStyle: 'ビルドアップ',
    stats: { speed: 89, accel: 87, stamina: 92, dribble: 76, ballCtrl: 80, shortPass: 85, longPass: 86, finishing: 56, kickPower: 84, curl: 64, heading: 93, jump: 92, physical: 95, defense: 96, intercept: 96, gk: 40 },
    skills: ['インターセプト', 'ブロッカー', 'エアバトル']
  },
  {
    id: 'cpu_rb', name: 'CPU 右SB', pos: 'RB', rarity: 'WEEKLY', ovr: 93,
    height: 180, weight: 75, foot: 'right', playStyle: '攻撃的SB',
    stats: { speed: 94, accel: 94, stamina: 95, dribble: 85, ballCtrl: 85, shortPass: 87, longPass: 86, finishing: 68, kickPower: 84, curl: 80, heading: 77, jump: 81, physical: 83, defense: 89, intercept: 90, gk: 40 },
    skills: ['インターセプト', 'ピンポイントクロス']
  },
  {
    id: 'cpu_dmf', name: 'CPU アンカー', pos: 'DMF', rarity: 'EPIC', ovr: 95,
    height: 186, weight: 82, foot: 'right', playStyle: 'アンカー',
    stats: { speed: 86, accel: 86, stamina: 97, dribble: 84, ballCtrl: 88, shortPass: 92, longPass: 91, finishing: 72, kickPower: 88, curl: 76, heading: 86, jump: 86, physical: 92, defense: 94, intercept: 95, gk: 40 },
    skills: ['インターセプト', 'ワンタッチパス', 'ブロッカー']
  },
  {
    id: 'cpu_cmf1', name: 'CPU 左MF', pos: 'CMF', rarity: 'WEEKLY', ovr: 94,
    height: 178, weight: 72, foot: 'left', playStyle: 'ボックス・トゥ・ボックス',
    stats: { speed: 90, accel: 91, stamina: 96, dribble: 91, ballCtrl: 92, shortPass: 93, longPass: 90, finishing: 84, kickPower: 86, curl: 86, heading: 74, jump: 78, physical: 82, defense: 84, intercept: 86, gk: 40 },
    skills: ['スルーパス', 'ワンタッチパス', '闘争心']
  },
  {
    id: 'cpu_cmf2', name: 'CPU 右MF', pos: 'CMF', rarity: 'WEEKLY', ovr: 94,
    height: 180, weight: 74, foot: 'right', playStyle: 'プレーメイカー',
    stats: { speed: 89, accel: 90, stamina: 95, dribble: 92, ballCtrl: 93, shortPass: 95, longPass: 93, finishing: 83, kickPower: 87, curl: 88, heading: 73, jump: 77, physical: 80, defense: 82, intercept: 85, gk: 40 },
    skills: ['スルーパス', 'ワンタッチパス', 'コントロールカーブ']
  },
  {
    id: 'cpu_lwg', name: 'CPU 左WG', pos: 'LWG', rarity: 'EPIC', ovr: 96,
    height: 177, weight: 72, foot: 'right', playStyle: 'ウイングストライカー',
    stats: { speed: 97, accel: 98, stamina: 90, dribble: 95, ballCtrl: 94, shortPass: 87, longPass: 84, finishing: 92, kickPower: 90, curl: 92, heading: 74, jump: 80, physical: 78, defense: 50, intercept: 54, gk: 40 },
    skills: ['ダブルタッチ', 'コントロールカーブ', 'ライジングシュート']
  },
  {
    id: 'cpu_cf', name: 'CPU エース', pos: 'CF', rarity: 'EPIC', ovr: 97,
    height: 188, weight: 85, foot: 'right', playStyle: 'ラインブレイカー',
    stats: { speed: 96, accel: 95, stamina: 92, dribble: 90, ballCtrl: 91, shortPass: 84, longPass: 78, finishing: 97, kickPower: 96, curl: 88, heading: 94, jump: 94, physical: 93, defense: 46, intercept: 50, gk: 40 },
    skills: ['ライジングシュート', 'ワンタッチシュート', 'エアバトル']
  },
  {
    id: 'cpu_rwg', name: 'CPU 右WG', pos: 'RWG', rarity: 'EPIC', ovr: 96,
    height: 175, weight: 70, foot: 'left', playStyle: 'チャンスメイカー',
    stats: { speed: 95, accel: 97, stamina: 90, dribble: 96, ballCtrl: 95, shortPass: 90, longPass: 86, finishing: 92, kickPower: 89, curl: 95, heading: 72, jump: 78, physical: 76, defense: 52, intercept: 55, gk: 40 },
    skills: ['コントロールカーブ', 'ダブルタッチ', 'スルーパス']
  }
];

// ---------------------------------------------------------
// ヘルパー関数（ID検索・ガチャプール取得・物理値への変換）
// ---------------------------------------------------------
window.PLAYER_DB.getAllPlayers = function () {
  return [
    ...this.legends,
    ...this.featured,
    ...this.starters
  ];
};

window.PLAYER_DB.getById = function (id) {
  return this.getAllPlayers().find(p => p.id === id) ||
    this.cpuLegend.find(p => p.id === id) || null;
};

window.PLAYER_DB.getGachaPool = function () {
  // BIGTIME / EPIC / WEEKLY をガチャ排出対象として返す
  return [...this.legends, ...this.featured];
};

window.PLAYER_DB.getPhysicsProfile = function (player) {
  const s = player.stats;
  return {
    // 身長(cm)を3Dモデルスケールへ変換（基準180cm = 1.0）
    modelScaleY: Math.max(0.88, Math.min(1.12, player.height / 180)),
    // 体重とフィジカルで当たり強さを決定
    bodyStrength: (player.weight / 75) * 0.45 + (s.physical / 100) * 0.55,
    // 最高速度(m/s)
    maxSpeed: 7.2 + (s.speed / 100) * 3.1,
    // 加速力
    accelRate: 8.0 + (s.accel / 100) * 10.0,
    // キック初速(m/s)
    kickSpeed: 24 + (s.kickPower / 100) * 16,
    // カーブ（マグヌス効果）係数
    curlPower: (s.curl / 100) * 1.4,
    // インターセプト半径(m)
    interceptReach: 1.05 + (s.intercept / 100) * 0.95
  };
};
