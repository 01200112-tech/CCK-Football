// =========================================================
// data/players.js
// 選手データ・物理パラメータ算出・デフォルトチーム編成
// =========================================================

window.PLAYERS_DB = [
  // --- HOME (YOU) ---
  { id: 'h_gk',  name: 'DONNARUMMA', pos: 'GK',  role: 'gk',  height: 196, weight: 90, speed: 68, accel: 66, kick: 82, curl: 60, body: 92 },
  { id: 'h_lb',  name: 'THEO',       pos: 'LB',  role: 'lb',  height: 184, weight: 81, speed: 94, accel: 92, kick: 85, curl: 78, body: 83 },
  { id: 'h_cb1', name: 'VAN DIJK',   pos: 'CB',  role: 'cb',  height: 193, weight: 92, speed: 82, accel: 76, kick: 80, curl: 68, body: 95 },
  { id: 'h_cb2', name: 'SALIBA',     pos: 'CB',  role: 'cb',  height: 192, weight: 85, speed: 84, accel: 80, kick: 77, curl: 65, body: 90 },
  { id: 'h_rb',  name: 'HAKIMI',     pos: 'RB',  role: 'rb',  height: 181, weight: 73, speed: 95, accel: 94, kick: 82, curl: 79, body: 78 },
  { id: 'h_dmf', name: 'RODRI',      pos: 'DMF', role: 'dmf', height: 191, weight: 82, speed: 76, accel: 74, kick: 88, curl: 80, body: 90 },
  { id: 'h_cm1', name: 'BELLINGHAM', pos: 'CMF', role: 'cm',  height: 186, weight: 75, speed: 87, accel: 86, kick: 86, curl: 82, body: 86 },
  { id: 'h_cm2', name: 'PEDRI',      pos: 'CMF', role: 'cm',  height: 174, weight: 60, speed: 83, accel: 88, kick: 80, curl: 86, body: 68 },
  { id: 'h_lw',  name: 'VINICIUS',   pos: 'LWG', role: 'lw',  height: 176, weight: 73, speed: 96, accel: 97, kick: 84, curl: 88, body: 74 },
  { id: 'h_rw',  name: 'MESSI',      pos: 'RWG', role: 'rw',  height: 170, weight: 72, speed: 84, accel: 91, kick: 90, curl: 97, body: 75 },
  { id: 'h_cf',  name: 'MBAPPE',     pos: 'CF',  role: 'cf',  height: 178, weight: 75, speed: 97, accel: 96, kick: 92, curl: 85, body: 80 },

  // --- AWAY (LEGEND CPU) ---
  { id: 'a_gk',  name: 'COURTOIS',   pos: 'GK',  role: 'gk',  height: 200, weight: 96, speed: 65, accel: 62, kick: 83, curl: 58, body: 94 },
  { id: 'a_lb',  name: 'DAVIES',     pos: 'LB',  role: 'lb',  height: 183, weight: 75, speed: 96, accel: 95, kick: 81, curl: 76, body: 79 },
  { id: 'a_cb1', name: 'RUDIGER',    pos: 'CB',  role: 'cb',  height: 190, weight: 85, speed: 86, accel: 80, kick: 78, curl: 62, body: 92 },
  { id: 'a_cb2', name: 'DIAS',       pos: 'CB',  role: 'cb',  height: 187, weight: 82, speed: 80, accel: 77, kick: 79, curl: 65, body: 91 },
  { id: 'a_rb',  name: 'WALKER',     pos: 'RB',  role: 'rb',  height: 183, weight: 83, speed: 93, accel: 89, kick: 82, curl: 74, body: 87 },
  { id: 'a_dmf', name: 'RICE',       pos: 'DMF', role: 'dmf', height: 188, weight: 80, speed: 80, accel: 78, kick: 85, curl: 78, body: 88 },
  { id: 'a_cm1', name: 'DE BRUYNE',  pos: 'CMF', role: 'cm',  height: 181, weight: 70, speed: 80, accel: 81, kick: 94, curl: 95, body: 78 },
  { id: 'a_cm2', name: 'VALVERDE',   pos: 'CMF', role: 'cm',  height: 182, weight: 78, speed: 90, accel: 88, kick: 93, curl: 82, body: 84 },
  { id: 'a_lw',  name: 'SON',        pos: 'LWG', role: 'lw',  height: 183, weight: 78, speed: 91, accel: 90, kick: 91, curl: 92, body: 78 },
  { id: 'a_rw',  name: 'SALAH',      pos: 'RWG', role: 'rw',  height: 175, weight: 71, speed: 92, accel: 93, kick: 88, curl: 91, body: 76 },
  { id: 'a_cf',  name: 'HAALAND',    pos: 'CF',  role: 'cf',  height: 195, weight: 94, speed: 93, accel: 87, kick: 96, curl: 78, body: 96 }
];

window.PLAYER_UTILS = {
  // 能力値から物理パラメータを計算
  computePhysics(p) {
    return {
      maxSpeed:     7.8 + (p.speed / 100) * 3.0,
      accelRate:    9.5 + (p.accel / 100) * 6.0,
      kickSpeed:    26.0 + (p.kick / 100) * 11.5,
      curlPower:    0.7 + (p.curl / 100) * 0.85,
      bodyStrength: 0.75 + (p.body / 100) * 0.55
    };
  },

  // チームごとの11人を取得
  getDefaultTeam(team = 'home') {
    const prefix = team === 'home' ? 'h_' : 'a_';
    return window.PLAYERS_DB.filter(p => p.id.startsWith(prefix));
  }
};
