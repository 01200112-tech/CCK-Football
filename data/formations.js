// =========================================================
// data/formations.js  [Part 1/3]
// 戦術スタイル定義・確定試合設定（10分 / ゴールデンゴール / 最強CPU）
// =========================================================

window.MATCH_CONFIG = {
  // 確定ルール
  totalRealSec: 600,       // 10分（前半300秒 / 後半300秒）
  halfRealSec: 300,
  goldenGoal: true,        // 同点なら先に点取った方の即勝利
  passAssistLv: 2,         // Lv.2（セミオート）
  autoCursorChange: true,  // 自動カーソル切替
  cameraMode: 'normal',    // 普通（ダイナミックワイド）

  // チーム戦術
  homeStyle: 'short_counter',
  homeLevel: 'normal',
  awayStyle: 'short_counter',
  awayLevel: 'attacking',
  cpuStrength: 'legend'    // 最強
};

window.TACTICS_DB = {
  // -------------------------------------------------------
  // チームスタイル補正値
  // AIのサポート距離・裏抜け頻度・DFラインの高さを数値で制御
  // -------------------------------------------------------
  styles: {
    short_counter: {
      name: 'ショートカウンター',
      description: 'ボールを奪った瞬間に前線が裏を狙い、中盤が素早く三角形のサポートを作る。',
      attackPushX: 16,         // 攻撃時の全体の押し上げ幅(m)
      fwRunDepth: 24,          // 前線(CF/WG)が裏を狙う深さ(m)
      supportRadius: 11,       // 中盤がパスコースを作る距離(m)
      defenseLineX: -24,       // 守備ブロックの基準ライン(m)
      pressTriggerDist: 16,    // プレスを開始する距離(m)
      compactnessZ: 0.78       // 守備時の横のコンパクトさ（小さいほど中央を絞る）
    },
    possession: {
      name: 'ポゼッション',
      description: '短いパスで崩す。常にボールホルダーの周囲に複数のサポートを作る。',
      attackPushX: 10,
      fwRunDepth: 12,
      supportRadius: 8.5,
      defenseLineX: -18,
      pressTriggerDist: 13,
      compactnessZ: 0.84
    },
    long_counter: {
      name: 'ロングカウンター',
      description: '自陣に引いて守り、奪ったら一気に前線のスペースへロングボールを蹴り込む。',
      attackPushX: 12,
      fwRunDepth: 30,
      supportRadius: 14,
      defenseLineX: -32,
      pressTriggerDist: 11,
      compactnessZ: 0.72
    }
  },

  // -------------------------------------------------------
  // 攻守レベル補正（普通 / 攻撃的 / 守備的）
  // -------------------------------------------------------
  levels: {
    defensive: { name: '守備的', lineOffsetX: -7, pressSpeedMult: 0.92, attackCommit: 0.7 },
    normal:    { name: '普通',   lineOffsetX: 0,  pressSpeedMult: 1.00, attackCommit: 1.0 },
    attacking: { name: '攻撃的', lineOffsetX: 8,  pressSpeedMult: 1.10, attackCommit: 1.25 }
  }
};
// =========================================================
// data/formations.js  [Part 2/3]
// フォーメーション基準座標（4-3-3 / 4-2-1-3）＆ ポジション役割定義
// ※座標は自陣を左(-X)、敵陣を右(+X)とするメートル基準
// ※ピッチサイズ: X=-52.5〜+52.5 / Z=-34〜+34
// =========================================================

window.FORMATIONS_DB = {
  // -------------------------------------------------------
  // 4-3-3（バランス＆ショートカウンターの基本形）
  // -------------------------------------------------------
  '4-3-3': {
    name: '4-3-3（ショートカウンター推奨）',
    slots: [
      { pos: 'GK',  x: -49.5, z:   0.0, role: 'gk' },
      { pos: 'LB',  x: -30.0, z: -20.0, role: 'fullback' },
      { pos: 'CB',  x: -32.0, z:  -7.5, role: 'centerback' },
      { pos: 'CB',  x: -32.0, z:   7.5, role: 'centerback' },
      { pos: 'RB',  x: -30.0, z:  20.0, role: 'fullback' },
      { pos: 'DMF', x: -18.0, z:   0.0, role: 'anchor' },
      { pos: 'CMF', x:  -9.0, z: -12.0, role: 'mid_support' },
      { pos: 'CMF', x:  -9.0, z:  12.0, role: 'mid_support' },
      { pos: 'LWG', x:   4.0, z: -19.0, role: 'winger' },
      { pos: 'CF',  x:   7.0, z:   0.0, role: 'striker' },
      { pos: 'RWG', x:   4.0, z:  19.0, role: 'winger' }
    ]
  },

  // -------------------------------------------------------
  // 4-2-1-3（攻撃特化：最強CPUのデフォルト布陣）
  // -------------------------------------------------------
  '4-2-1-3': {
    name: '4-2-1-3（ハイプレス・超攻撃型）',
    slots: [
      { pos: 'GK',  x: -49.5, z:   0.0, role: 'gk' },
      { pos: 'LB',  x: -28.0, z: -21.0, role: 'fullback' },
      { pos: 'CB',  x: -30.0, z:  -7.0, role: 'centerback' },
      { pos: 'CB',  x: -30.0, z:   7.0, role: 'centerback' },
      { pos: 'RB',  x: -28.0, z:  21.0, role: 'fullback' },
      { pos: 'DMF', x: -17.0, z:  -8.0, role: 'anchor' },
      { pos: 'DMF', x: -17.0, z:   8.0, role: 'anchor' },
      { pos: 'OMF', x:  -2.0, z:   0.0, role: 'playmaker' },
      { pos: 'LWG', x:   6.0, z: -18.0, role: 'winger' },
      { pos: 'CF',  x:   9.0, z:   0.0, role: 'striker' },
      { pos: 'RWG', x:   6.0, z:  18.0, role: 'winger' }
    ]
  }
};

// ポジションごとのAI行動ウェイト（攻撃時の裏抜け度・サポート意識）
window.ROLE_BEHAVIORS = {
  gk:          { attackRun: 0.0, supportWeight: 0.0, defendDepth: 1.0 },
  centerback:  { attackRun: 0.15, supportWeight: 0.4, defendDepth: 0.95 },
  fullback:    { attackRun: 0.55, supportWeight: 0.7, defendDepth: 0.85 },
  anchor:      { attackRun: 0.25, supportWeight: 0.9, defendDepth: 0.80 },
  mid_support: { attackRun: 0.65, supportWeight: 1.0, defendDepth: 0.60 },
  playmaker:   { attackRun: 0.80, supportWeight: 0.95, defendDepth: 0.45 },
  winger:      { attackRun: 0.95, supportWeight: 0.65, defendDepth: 0.35 },
  striker:     { attackRun: 1.00, supportWeight: 0.50, defendDepth: 0.25 }
};
// =========================================================
// data/formations.js  [Part 3/3]
// AI座標計算ヘルパー関数（攻撃押し上げ・三角形サポート・守備ブロック）
// ※Part 2/3 の一番下にそのまま貼り付けて保存すれば完成！
// =========================================================

window.FORMATION_UTILS = {
  // チーム（home: 右向き+1 / away: 左向き-1）に応じた基準スロット座標を取得
  getBaseSlotPosition(formationId, slotIndex, team) {
    const form = window.FORMATIONS_DB[formationId] || window.FORMATIONS_DB['4-3-3'];
    const slot = form.slots[slotIndex] || form.slots[0];
    const dir = team === 'home' ? 1 : -1;
    return {
      x: slot.x * dir,
      z: slot.z * dir,
      pos: slot.pos,
      role: slot.role
    };
  },

  // 現在の戦術・ボール位置・役割からAIが狙うべき目標座標(targetX, targetZ)を算出
  computeTacticalTarget(params) {
    const {
      baseX, baseZ, role, team,
      ballX, ballZ,
      isAttacking,
      carrierX, carrierZ,
      styleId, levelId
    } = params;

    const dir = team === 'home' ? 1 : -1;
    const style = window.TACTICS_DB.styles[styleId] || window.TACTICS_DB.styles.short_counter;
    const level = window.TACTICS_DB.levels[levelId] || window.TACTICS_DB.levels.normal;
    const behavior = window.ROLE_BEHAVIORS[role] || window.ROLE_BEHAVIORS.mid_support;

    // 1. 攻撃時（ボール保持中）
    if (isAttacking) {
      let targetX = baseX + (style.attackPushX * level.attackCommit) * dir;
      let targetZ = baseZ;

      // 前線（CF / WG）：オフサイドライン付近まで一気に裏を狙う
      if (behavior.attackRun >= 0.8) {
        const deepX = carrierX + (style.fwRunDepth * dir);
        targetX = dir === 1 ? Math.max(targetX, deepX) : Math.min(targetX, deepX);
        targetZ = role === 'striker' ? ballZ * 0.35 : baseZ * 0.85;
      }
      // 中盤（CMF / DMF / OMF）：ボールホルダーの斜め前・後ろに三角形のサポートを作る
      else if (behavior.supportWeight >= 0.8) {
        const offsetZ = baseZ >= carrierZ ? style.supportRadius : -style.supportRadius;
        const offsetX = (role === 'anchor' ? -7 : 8) * dir;
        targetX = carrierX + offsetX;
        targetZ = carrierZ + offsetZ;
      }
      // DFライン：間延び防止のため適度に押し上げ
      else {
        const maxPushX = 6 * dir;
        targetX = dir === 1 ? Math.min(targetX, maxPushX) : Math.max(targetX, maxPushX);
        targetZ = baseZ * 0.9;
      }

      return {
        x: Math.max(-49, Math.min(49, targetX)),
        z: Math.max(-31, Math.min(31, targetZ))
      };
    }

    // 2. 守備時（非保持中）
    const defBaseX = (style.defenseLineX + level.lineOffsetX) * dir;
    const shiftX = (ballX * 0.38) * behavior.defendDepth;
    const targetX = (baseX * 0.55 + defBaseX * 0.45) + shiftX;
    const targetZ = baseZ * style.compactnessZ + ballZ * 0.28;

    return {
      x: Math.max(-49, Math.min(49, targetX)),
      z: Math.max(-31, Math.min(31, targetZ))
    };
  }
};
