// =========================================================
// ui/menu.js
// ホーム（3種BOXガチャ＋しあい/チーム/イベント）・ガチャ雷演出・div/イベント/フリー・チーム編成
// =========================================================

window.GameMenu = {
  root: null,
  onStartMatch: null,
  onReturnHome: null,
  selectedSwapIdx: null, // ポジションデュエット（スタメン入替用）
  teamView: 'starters',  // 'starters' | 'bench' | 'reserve'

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
      background: radial-gradient(circle at center, rgba(15, 23, 42, 0.80), rgba(2, 6, 23, 0.96));
      backdrop-filter: blur(6px);
      overflow-y: auto;
      padding: 12px;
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

  headerHtml(title, backBtn = false) {
    const coins = window.GameData.save.coins;
    const div = window.GameData.save.division;
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
        <div style="display:flex; align-items:center; gap:10px;">
          ${backBtn ? `<button id="nav-back-home" style="padding:6px 12px; border-radius:8px; border:1px solid #475569; background:#1e293b; color:#fff; font-weight:800; cursor:pointer;">← 戻る</button>` : ''}
          <span style="font-size:18px; font-weight:900; letter-spacing:0.06em; color:#38bdf8;">${title}</span>
        </div>
        <div style="display:flex; gap:8px; font-size:12px; font-weight:800;">
          <span style="background:rgba(30,41,59,0.9); border:1px solid #475569; padding:5px 10px; border-radius:999px;">DIV ${div}</span>
          <span style="background:rgba(202,138,4,0.22); border:1px solid #facc15; color:#fde047; padding:5px 10px; border-radius:999px;">🪙 ${coins}</span>
        </div>
      </div>
    `;
  },

  // 1. ホーム画面（上：ガチャ3種 / 下：しあい・チーム・イベント）
  renderHome() {
    const s = window.GameData.save;
    const freeReady = window.GameData.canFreeSingle();
    const freeText = window.GameData.freeSingleRemainText();

    this.root.innerHTML = `
      <div style="width:min(96vw, 760px); background:rgba(15,23,42,0.94); border:1px solid rgba(56,189,248,0.35); border-radius:18px; padding:18px 20px; box-shadow:0 24px 60px rgba(0,0,0,0.7);">
        ${this.headerHtml('CCK FOOTBALL', false)}

        <!-- 上段：ガチャ3種 -->
        <div style="border:1px solid rgba(148,163,184,0.3); border-radius:14px; padding:12px; margin-bottom:14px; background:rgba(2,6,23,0.45);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <span style="font-size:12px; font-weight:800; color:#cbd5e1;">GACHA BOX（20分無料単発: <span style="color:${freeReady ? '#4ade80' : '#facc15'};">${freeText}</span>）</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px;">
            ${this.gachaCardHtml('box250', 'BIGTIME & EPIC', `${s.box250.remaining}/250`, '1週間更新', s.box250.first10Discount ? '初回10連 500' : '10連 900', '#f59e0b')}
            ${this.gachaCardHtml('box150', 'EPIC BOX', `${s.box150.remaining}/150`, '5日更新', '10連 900', '#a855f7')}
            ${this.gachaCardHtml('box30', 'HIGHLIGHT', `${s.box30.remaining}/30`, '常設30BOX', '10連 900', '#0ea5e9')}
          </div>
        </div>

        <!-- 下段：しあい / チーム / イベント -->
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px;">
          <button id="home-btn-match" style="padding:20px 8px; border-radius:14px; border:none; background:linear-gradient(135deg,#2563eb,#0ea5e9); color:#fff; font-size:20px; font-weight:900; cursor:pointer; box-shadow:0 8px 20px rgba(14,165,233,0.35);">しあい</button>
          <button id="home-btn-team" style="padding:20px 8px; border-radius:14px; border:1px solid #38bdf8; background:rgba(30,41,59,0.95); color:#fff; font-size:20px; font-weight:900; cursor:pointer;">チーム</button>
          <button id="home-btn-event" style="padding:20px 8px; border-radius:14px; border:1px solid #facc15; background:rgba(113,63,18,0.45); color:#fde047; font-size:20px; font-weight:900; cursor:pointer;">イベント</button>
        </div>
      </div>
    `;

    ['box250', 'box150', 'box30'].forEach((id) => {
      document.getElementById(`open-${id}`).addEventListener('click', () => this.renderGachaDetail(id));
    });
    document.getElementById('home-btn-match').addEventListener('click', () => this.renderMatchSelect());
    document.getElementById('home-btn-team').addEventListener('click', () => {
      this.teamView = 'starters';
      this.selectedSwapIdx = null;
      this.renderTeam();
    });
    document.getElementById('home-btn-event').addEventListener('click', () => this.renderMatchSelect(true));
  },

  gachaCardHtml(id, title, remain, sub, price, color) {
    return `
      <div id="open-${id}" style="position:relative; border:2px solid ${color}; border-radius:12px; padding:18px 8px 12px; background:rgba(15,23,42,0.9); text-align:center; cursor:pointer;">
        <div style="position:absolute; top:6px; right:6px; font-size:10px; font-weight:900; background:rgba(0,0,0,0.65); padding:2px 6px; border-radius:6px; color:${color};">${remain}</div>
        <div style="font-size:15px; font-weight:900; color:#fff; margin-top:6px;">ガチャ</div>
        <div style="font-size:10px; font-weight:800; color:${color}; margin-top:2px;">${title}</div>
        <div style="font-size:9px; color:#94a3b8; margin-top:4px;">${sub}</div>
        <div style="font-size:10px; font-weight:800; color:#fde047; margin-top:6px;">${price}</div>
      </div>
    `;
  },

  // ガチャ詳細（無料単発・10連・雷演出）
  renderGachaDetail(boxType) {
    const s = window.GameData.save;
    const box = s[boxType];
    const freeReady = window.GameData.canFreeSingle();
    const cost10 = (boxType === 'box250' && box.first10Discount) ? 500 : 900;
    const label = boxType === 'box250' ? '250BOX (BIGTIME & EPIC)' : (boxType === 'box150' ? '150BOX (EPIC)' : '30BOX (HIGHLIGHT)');

    this.root.innerHTML = `
      <div style="width:min(96vw, 680px); background:rgba(15,23,42,0.96); border:1px solid #475569; border-radius:18px; padding:18px 20px;">
        ${this.headerHtml(label, true)}
        <div style="text-align:center; padding:16px; border-radius:12px; background:rgba(2,6,23,0.55); margin-bottom:14px;">
          <div style="font-size:28px; font-weight:900; color:#facc15;">残り ${box.remaining} 体</div>
          <div style="font-size:13px; color:#cbd5e1; margin-top:4px;">アタリ枠 残り <b style="color:#38bdf8;">${box.hitsRemaining}</b> 体</div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button id="pull-free" ${freeReady ? '' : 'disabled'} style="flex:1; min-width:120px; padding:13px; border-radius:10px; border:none; background:${freeReady ? '#22c55e' : '#334155'}; color:#fff; font-weight:900; cursor:${freeReady ? 'pointer' : 'not-allowed'};">
            ${freeReady ? '無料単発!' : `次回 ${window.GameData.freeSingleRemainText()}`}
          </button>
          <button id="pull-1" style="flex:1; min-width:120px; padding:13px; border-radius:10px; border:none; background:#0ea5e9; color:#fff; font-weight:900; cursor:pointer;">単発 (100)</button>
          <button id="pull-10" style="flex:1.4; min-width:150px; padding:13px; border-radius:10px; border:none; background:linear-gradient(90deg,#f59e0b,#ef4444); color:#fff; font-weight:900; cursor:pointer;">10連 (${cost10})</button>
        </div>
        <div id="gacha-result-area" style="margin-top:14px;"></div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());

    const doPull = (count, isFree) => {
      const res = window.GameData.pullGacha(boxType, count, isFree);
      if (res.error) { alert(res.error); return; }
      const hasHit = res.results.some(r => r.isHit);
      if (hasHit) {
        const fx = document.createElement('div');
        fx.className = 'lightning-fx';
        document.body.appendChild(fx);
        setTimeout(() => fx.remove(), 950);
      }
      this.renderGachaDetail(boxType);
      const area = document.getElementById('gacha-result-area');
      area.innerHTML = `
        <div style="font-size:13px; font-weight:900; color:${hasHit ? '#facc15' : '#cbd5e1'}; margin-bottom:8px;">
          ${hasHit ? '⚡⚡ 雷演出!! アタリ選手獲得!! ⚡⚡' : '獲得結果'}
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(120px, 1fr)); gap:8px;">
          ${res.results.map(r => `
            <div style="border:2px solid ${r.isHit ? '#facc15' : '#475569'}; background:${r.isHit ? 'rgba(113,63,18,0.45)' : 'rgba(30,41,59,0.9)'}; border-radius:10px; padding:8px; text-align:center;">
              <div style="font-size:9px; font-weight:900; color:${r.isHit ? '#fde047' : '#94a3b8'};">${r.player.rarity}</div>
              <div style="font-size:12px; font-weight:900; color:#fff; margin-top:2px;">${r.player.name}</div>
              <div style="font-size:10px; color:#38bdf8;">${r.player.role.toUpperCase()}</div>
            </div>
          `).join('')}
        </div>
      `;
    };

    document.getElementById('pull-free').addEventListener('click', () => { if (freeReady) doPull(1, true); });
    document.getElementById('pull-1').addEventListener('click', () => doPull(1, false));
    document.getElementById('pull-10').addEventListener('click', () => doPull(10, false));
  },

  // 2. しあい選択画面（div戦 / イベント戦 / フリー戦）
  renderMatchSelect(focusEvent = false) {
    const s = window.GameData.save;
    const cfg = window.MATCH_CONFIG || { homeFormation: '4-3-3', homeStyle: 'short_counter' };

    this.root.innerHTML = `
      <div style="width:min(96vw, 760px); background:rgba(15,23,42,0.95); border:1px solid #475569; border-radius:18px; padding:18px 20px;">
        ${this.headerHtml(focusEvent ? 'イベント戦' : 'しあい選択', true)}
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin-bottom:14px;">
          <div style="border:2px solid #38bdf8; border-radius:14px; padding:14px; background:rgba(30,41,59,0.85); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="font-size:18px; font-weight:900;">div戦</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:6px;">現在 <b>DIV ${s.division}</b><br>div1〜10まであるよ</div>
            </div>
            <button id="start-div" style="margin-top:12px; padding:10px; border:none; border-radius:8px; background:#0ea5e9; color:#fff; font-weight:900; cursor:pointer;">DIV挑戦</button>
          </div>

          <div style="border:2px solid #facc15; border-radius:14px; padding:14px; background:rgba(113,63,18,0.35); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="font-size:18px; font-weight:900; color:#fde047;">イベント戦</div>
              <div style="font-size:12px; color:#fef08a; margin-top:6px;">勝利で<b>コイン50</b>GET!<br>※コインは希少</div>
            </div>
            <button id="start-event" style="margin-top:12px; padding:10px; border:none; border-radius:8px; background:#f59e0b; color:#0f172a; font-weight:900; cursor:pointer;">イベント開始</button>
          </div>

          <div style="border:2px solid #94a3b8; border-radius:14px; padding:14px; background:rgba(30,41,59,0.85); display:flex; flex-direction:column; justify-content:space-between;">
            <div>
              <div style="font-size:18px; font-weight:900;">フリー戦</div>
              <div style="font-size:12px; color:#cbd5e1; margin-top:6px;">好きなルールで自由に試合できるよ</div>
              <select id="menu-formation" style="margin-top:8px; width:100%; background:#0f172a; color:#fff; border:1px solid #475569; border-radius:6px; padding:5px; font-weight:700;">
                <option value="4-3-3" ${cfg.homeFormation === '4-3-3' ? 'selected' : ''}>4-3-3</option>
                <option value="4-2-1-3" ${cfg.homeFormation === '4-2-1-3' ? 'selected' : ''}>4-2-1-3</option>
              </select>
            </div>
            <button id="start-free" style="margin-top:12px; padding:10px; border:none; border-radius:8px; background:#2563eb; color:#fff; font-weight:900; cursor:pointer;">KICK OFF</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());
    const launch = (mode) => {
      if (window.SoundFX) window.SoundFX.unlock();
      window.GameData.save.matchMode = mode;
      window.GameData.persist();
      if (window.MATCH_CONFIG) {
        window.MATCH_CONFIG.homeFormation = document.getElementById('menu-formation').value;
      }
      this.hide();
      this.onStartMatch();
    };
    document.getElementById('start-div').addEventListener('click', () => launch('div'));
    document.getElementById('start-event').addEventListener('click', () => launch('event'));
    document.getElementById('start-free').addEventListener('click', () => launch('free'));
  },

  // 3. チーム（スカッド）画面（左：ベンチ/ベンチ外、右：スタメン、下：十字矢印デュエット）
  renderTeam() {
    const s = window.GameData.save;
    const listIds = this.teamView === 'bench' ? s.bench : (this.teamView === 'reserve' ? window.GameData.getReserveIds() : s.starters);

    this.root.innerHTML = `
      <div style="width:min(96vw, 820px); background:rgba(15,23,42,0.96); border:1px solid #475569; border-radius:18px; padding:16px 18px;">
        ${this.headerHtml('チーム（スカッド編成）', true)}
        <div style="display:grid; grid-template-columns:150px 1fr; gap:12px; min-height:300px;">
          <!-- 左：ベンチ / ベンチ外 -->
          <div style="display:flex; flex-direction:column; gap:10px;">
            <button id="tab-bench" style="flex:1; border-radius:12px; border:2px solid ${this.teamView === 'bench' ? '#38bdf8' : '#475569'}; background:rgba(30,41,59,0.9); color:#fff; font-weight:900; padding:12px; cursor:pointer;">ベンチメンバー<br>(${s.bench.length})</button>
            <button id="tab-reserve" style="flex:1; border-radius:12px; border:2px solid ${this.teamView === 'reserve' ? '#38bdf8' : '#475569'}; background:rgba(30,41,59,0.9); color:#fff; font-weight:900; padding:12px; cursor:pointer;">ベンチ外<br>(${window.GameData.getReserveIds().length})</button>
          </div>

          <!-- 右：スターティングメンバー＆十字矢印 -->
          <div style="border:1px solid #475569; border-radius:14px; padding:12px; background:rgba(2,6,23,0.45); display:flex; flex-direction:column; justify-content:space-between;">
            <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(128px, 1fr)); gap:8px;">
              ${listIds.map((id, idx) => {
                const p = window.GameData.getPlayerById(id);
                const sel = this.selectedSwapIdx === idx && this.teamView === 'starters';
                return `
                  <div data-idx="${idx}" data-id="${id}" class="squad-card" style="border:2px solid ${sel ? '#facc15' : '#334155'}; border-radius:10px; padding:7px; background:rgba(30,41,59,0.9); cursor:pointer;">
                    <div style="display:flex; justify-content:space-between; font-size:9px; font-weight:900; color:#38bdf8;">
                      <span>${p.role.toUpperCase()}</span><span>${p.rarity}</span>
                    </div>
                    <div style="font-size:11px; font-weight:900; color:#fff; margin:2px 0;">${p.name}</div>
                    <div style="font-size:9px; color:#cbd5e1;">速${p.stats.speed} 蹴${p.stats.shoot} パ${p.stats.pass} 守${p.stats.defense} 体${p.stats.stamina}</div>
                  </div>
                `;
              }).join('')}
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:12px; padding-top:8px; border-top:1px solid #334155;">
              <button id="btn-pos-duet" style="width:50px; height:50px; border-radius:50%; border:2px solid #facc15; background:rgba(202,138,4,0.25); color:#fde047; font-size:20px; font-weight:900; cursor:pointer;" title="ポジションデュエット">✥</button>
              <div style="font-size:11px; color:#94a3b8;">${this.teamView === 'starters' ? '2人選ぶとポジション入替（十字ボタンで解除）' : '選手を選ぶとスタメン末尾と入替できます'}</div>
              <button id="tab-starters" style="padding:8px 12px; border-radius:8px; border:1px solid #38bdf8; background:#0f172a; color:#38bdf8; font-weight:800; cursor:pointer;">スタメン表示</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('nav-back-home').addEventListener('click', () => this.renderHome());
    document.getElementById('tab-bench').addEventListener('click', () => { this.teamView = 'bench'; this.renderTeam(); });
    document.getElementById('tab-reserve').addEventListener('click', () => { this.teamView = 'reserve'; this.renderTeam(); });
    document.getElementById('tab-starters').addEventListener('click', () => { this.teamView = 'starters'; this.selectedSwapIdx = null; this.renderTeam(); });
    document.getElementById('btn-pos-duet').addEventListener('click', () => { this.teamView = 'starters'; this.selectedSwapIdx = null; this.renderTeam(); });

    this.root.querySelectorAll('.squad-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = Number(card.dataset.idx);
        const id = card.dataset.id;
        if (this.teamView === 'starters') {
          if (this.selectedSwapIdx === null) {
            this.selectedSwapIdx = idx;
          } else {
            const tmp = s.starters[this.selectedSwapIdx];
            s.starters[this.selectedSwapIdx] = s.starters[idx];
            s.starters[idx] = tmp;
            this.selectedSwapIdx = null;
            window.GameData.persist();
          }
          this.renderTeam();
        } else {
          // ベンチ/ベンチ外 → スタメンの最後の枠と入れ替え
          const outId = s.starters[10];
          s.starters[10] = id;
          if (this.teamView === 'bench') {
            s.bench[idx] = outId;
          } else if (!s.bench.includes(outId)) {
            s.bench.push(outId);
          }
          this.teamView = 'starters';
          window.GameData.persist();
          this.renderTeam();
        }
      });
    });
  },

  showResult(scoreHome, scoreAway) {
    if (!this.root) return;
    const isWin = scoreHome > scoreAway;
    const isDraw = scoreHome === scoreAway;
    const title = isWin ? 'VICTORY!!' : (isDraw ? 'DRAW' : 'DEFEAT...');
    const color = isWin ? '#facc15' : (isDraw ? '#38bdf8' : '#f87171');

    // 報酬（コインは希少！イベント勝利で50、div昇格）
    let rewardText = '';
    const mode = window.GameData.save.matchMode || 'free';
    if (isWin && mode === 'event') {
      window.GameData.save.coins += 50;
      rewardText = '報酬: 🪙 +50 コイン!';
    } else if (isWin && mode === 'div' && window.GameData.save.division > 1) {
      window.GameData.save.division--;
      window.GameData.save.coins += 20;
      rewardText = `DIV ${window.GameData.save.division} 昇格! 🪙 +20`;
    }
    window.GameData.persist();

    this.root.innerHTML = `
      <div style="width:min(92vw, 440px); background:rgba(15,23,42,0.95); border:2px solid ${color}; border-radius:16px; padding:28px 24px; text-align:center;">
        <div style="font-size:12px; font-weight:800; letter-spacing:0.2em; color:#94a3b8;">FULL TIME</div>
        <h2 style="margin:8px 0 12px; font-size:38px; font-weight:900; color:${color};">${title}</h2>
        <div style="font-size:44px; font-weight:900; letter-spacing:0.12em; margin-bottom:10px;">${scoreHome} - ${scoreAway}</div>
        ${rewardText ? `<div style="font-size:14px; font-weight:900; color:#fde047; margin-bottom:16px;">${rewardText}</div>` : ''}
        <div style="display:flex; gap:10px;">
          <button id="res-rematch-btn" style="flex:1; padding:13px 0; border:none; border-radius:10px; background:linear-gradient(90deg,#2563eb,#0ea5e9); color:#fff; font-size:15px; font-weight:800; cursor:pointer;">もう1試合</button>
          <button id="res-home-btn" style="flex:1; padding:13px 0; border:1px solid #475569; border-radius:10px; background:rgba(30,41,59,0.9); color:#e2e8f0; font-size:15px; font-weight:800; cursor:pointer;">ホームへ</button>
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
