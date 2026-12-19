/* 롤체 행동추천기 — 순수 JS, 빌드 없음 */
(() => {
  "use strict";
  const D = window.TFT_DATA;
  const META = window.TFT_META;

  // ---------- 규칙 상수 — 세트 18 (패치 18.7) ----------
  // 레벨별 다음 레벨까지 필요 XP. 18.2에서 7→8이 60→56으로 감소(8→9, 9→10은 68 유지)
  const XP_TO_NEXT = [0, 2, 2, 6, 10, 20, 36, 56, 68, 68, 0, 0]; // index = 현재 레벨
  const ODDS = { // 레벨별 1~5코스트 등장 확률(%), 11레벨은 증강 전용
    1: [100, 0, 0, 0, 0], 2: [100, 0, 0, 0, 0], 3: [75, 25, 0, 0, 0], 4: [55, 30, 15, 0, 0],
    5: [45, 33, 20, 2, 0], 6: [30, 40, 25, 5, 0], 7: [16, 30, 43, 10, 1], 8: [15, 20, 32, 30, 3],
    9: [10, 17, 25, 33, 15], 10: [5, 10, 20, 40, 25], 11: [1, 2, 12, 50, 35],
  };
  const POOL = [0, 30, 25, 18, 10, 9]; // 코스트별 챔피언 1종당 기물 수 (종류 수 14/13/14/14/10)
  const COST_W = [0, 1, 1.25, 1.55, 1.9, 2.3];
  const STAR_W = [0, 1, 1.8, 3];
  const STAR_COPIES = [0, 1, 3, 9];
  const STYLE_LABEL = { fast9: "9레벨 운영", fast8: "8레벨 운영", reroll: "리롤" };

  // ---------- 인덱스 ----------
  const champs = D.champions.filter((c) => !c.hidden);
  const C = Object.fromEntries(D.champions.map((c) => [c.id, c]));
  const I = Object.fromEntries(D.items.map((i) => [i.id, i]));
  const COMP = Object.fromEntries(D.components.map((c) => [c.id, c]));
  const T = Object.fromEntries(D.traits.map((t) => [t.name, t]));
  const distinctPerCost = [0, 1, 2, 3, 4, 5].map((k) => champs.filter((c) => c.cost === k).length);
  const img = (p) => (p ? D.iconBase + p : "");
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);

  // ---------- 상태 ----------
  const fresh = () => ({
    stage: 2, round: 1, level: 3, xp: 0, gold: 10, hp: 100, streak: 0,
    board: [], bench: [], comps: {}, pin: "", target: "board", cost: 0, q: "",
    roll: { unit: "", have: 0, others: 0, gold: 30 },
  });
  let S = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem("tftHelper.v1") || "null");
    if (saved && typeof saved === "object") S = Object.assign(fresh(), saved);
  } catch (_) { /* 저장소 사용 불가 — 기본값 */ }
  const save = () => { try { localStorage.setItem("tftHelper.v1", JSON.stringify(S)); } catch (_) {} };

  // ---------- 계산 도우미 ----------
  const stageVal = () => S.stage + S.round / 10;
  const owned = () => [...S.board, ...S.bench];
  function copiesOf(id) { return owned().filter((u) => u.id === id).reduce((n, u) => n + STAR_COPIES[u.star], 0); }
  function bestStar(id) { return owned().filter((u) => u.id === id).reduce((m, u) => Math.max(m, u.star), 0); }
  function goldToLevel(target) {
    let xpNeed = 0;
    for (let l = S.level; l < target && l < 10; l++) xpNeed += XP_TO_NEXT[l] - (l === S.level ? S.xp : 0);
    return Math.max(0, Math.ceil(xpNeed / 4) * 4);
  }
  const interest = (g) => Math.min(5, Math.floor(g / 10));
  const streakGold = (s) => { const a = Math.abs(s); return a >= 5 ? 3 : a === 4 ? 2 : a >= 2 ? 1 : 0; };
  const maxShopCost = (lvl) => { const o = ODDS[lvl] || ODDS[10]; let m = 1; o.forEach((p, i) => { if (p > 0) m = i + 1; }); return m; };

  function activeTraits() {
    const seen = new Set(); const cnt = {};
    for (const u of S.board) {
      if (seen.has(u.id)) continue; seen.add(u.id);
      for (const t of C[u.id]?.traits || []) cnt[t] = (cnt[t] || 0) + 1;
    }
    return Object.entries(cnt).map(([name, n]) => {
      const tr = T[name]; const bps = tr?.breakpoints?.length ? tr.breakpoints : [1];
      const reached = bps.filter((b) => n >= b).length; const next = bps.find((b) => b > n);
      return { name, n, tr, bps, reached, next };
    }).sort((a, b) => (b.reached > 0) - (a.reached > 0) || b.reached - a.reached || b.n - a.n);
  }

  // ---------- 아이템 플래너 ----------
  function planItems(comp, comps) {
    const wanted = [];
    comp.carries.forEach((c, ci) => c.items.forEach((it, ii) => {
      if (I[it]) wanted.push({ unit: c.unit, role: c.role, item: it, w: (comp.carries.length - ci) * 10 + (3 - ii) });
    }));
    let best = { w: -1, pick: [] };
    const left = { ...comps };
    (function dfs(i, w, pick) {
      if (w > best.w) best = { w, pick: [...pick] };
      if (i >= wanted.length) return;
      const [a, b] = I[wanted[i].item].from;
      const ok = a === b ? (left[a] || 0) >= 2 : (left[a] || 0) >= 1 && (left[b] || 0) >= 1;
      if (ok) {
        left[a]--; left[b]--; pick.push(i);
        dfs(i + 1, w + wanted[i].w, pick);
        pick.pop(); left[a]++; left[b]++;
      }
      dfs(i + 1, w, pick);
    })(0, 0, []);
    const chosen = new Set(best.pick);
    const rest = { ...comps };
    for (const i of chosen) for (const p of I[wanted[i].item].from) rest[p]--;
    return { wanted, chosen, rest };
  }
  function itemFit(comp, comps) {
    const have = Object.entries(comps).filter(([, n]) => n > 0);
    if (!have.length) return 0;
    const need = {};
    comp.carries.slice(0, 2).forEach((c) => c.items.forEach((it) => (I[it]?.from || []).forEach((p) => (need[p] = (need[p] || 0) + 1))));
    let hit = 0, tot = 0;
    for (const [p, n] of have) { tot += n; hit += Math.min(n, need[p] || 0); }
    return tot ? hit / tot : 0;
  }

  // ---------- 덱 점수 ----------
  const TIER_W = { S: 1, A: 0.75, B: 0.5, C: 0.25 };
  function scoreComps() {
    const anyUnits = owned().length > 0;
    return META.comps.map((comp) => {
      let got = 0, max = 0;
      for (const id of comp.core) { const w = COST_W[C[id]?.cost || 1]; max += w; const st = bestStar(id); if (st) got += w * STAR_W[st] / 1.8; }
      for (const id of comp.flex) { const w = COST_W[C[id]?.cost || 1] * 0.5; const st = bestStar(id); if (st) got += w * STAR_W[st] / 1.8; }
      const match = max ? Math.min(1, got / max) : 0;
      const fit = itemFit(comp, S.comps);
      const score = anyUnits ? match * 0.72 + fit * 0.16 + TIER_W[comp.tier] * 0.12 : TIER_W[comp.tier] * 0.7 + fit * 0.3 + (5 - comp.avg) * 0.01;
      return { comp, match, fit, score };
    }).sort((a, b) => b.score - a.score);
  }
  function targetComp(scored) {
    if (S.pin) { const p = scored.find((s) => s.comp.id === S.pin); if (p) return p; }
    return scored[0];
  }

  // ---------- 행동 추천 엔진 ----------
  function levelTarget(comp, coreDone) {
    const sv = stageVal();
    let plan;
    if (comp.style === "reroll" && !coreDone) {
      const R = comp.rerollLevel || 6;
      plan = [[2.1, 4], [2.5, 5]];
      if (R === 5) plan.push([2.5, 5]);
      if (R === 6) plan.push([3.1, 6]);
      if (R >= 7) plan.push([3.2, 6], [3.5, 7]);
    } else if (comp.style === "reroll") {
      plan = [[2.1, 4], [2.5, 5], [3.2, 6], [3.5, 7], [4.2, 8], [5.2, 9]];
    } else if (comp.style === "fast8") {
      plan = [[2.1, 4], [2.5, 5], [3.2, 6], [4.1, 7], [4.2, 8], [5.5, 9]];
    } else {
      plan = [[2.1, 4], [2.5, 5], [3.2, 6], [4.1, 7], [4.2, 8], [5.1, 9]];
    }
    let t = S.level;
    for (const [s, l] of plan) if (sv >= s) t = Math.max(t, l);
    return Math.min(10, t);
  }

  function recommend(target) {
    const comp = target.comp;
    const sv = stageVal(); const G = S.gold, H = S.hp, L = S.level;
    const list = []; let main;
    const push = (cls, html) => list.push({ cls, html });

    const rerollTargets = comp.style === "reroll"
      ? (comp.carries.map((c) => c.unit).filter((id) => (C[id]?.cost || 9) <= 3).slice(0, 2).concat(
          comp.core.filter((id) => (C[id]?.cost || 9) <= 3)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 2))
      : [];
    const coreDone = rerollTargets.length > 0 && rerollTargets.every((id) => bestStar(id) >= 3);
    const T = levelTarget(comp, coreDone);
    const lvlCost = goldToLevel(T);
    const dire = H <= 25 || (H <= 40 && sv >= 4.5);
    const danger = H <= 50 && sv >= 4;
    const R = comp.rerollLevel || 6;

    if (S.stage === 1) {
      main = { cls: "save", title: "구매 & 저축", why: "1스테이지는 아무 유닛이나 사서 2성 만들기, 골드는 최대한 아끼세요. 크립에서 나온 부품을 확인해 덱 방향을 정합니다." };
    } else if (dire) {
      main = { cls: "roll", title: "올인 리롤", why: `체력 ${H} — 지금은 이자보다 생존이 먼저입니다. 보드 강화를 위해 골드를 거의 다 써도 됩니다.` };
      if (L < T && G >= lvlCost + 20) push("hi", `먼저 <b>${T}레벨</b>(${lvlCost}골드)로 올린 뒤 남은 골드로 리롤`);
    } else if (comp.style === "reroll" && !coreDone && L >= R) {
      if (G > 50) main = { cls: "roll", title: "슬로우 롤", why: `<b>${R}레벨</b> 리롤 구간. 50골드를 넘는 <b>${G - 50}골드</b>만 리롤하고 50은 유지하세요.` };
      else if (danger) main = { cls: "roll", title: "롤다운", why: `체력이 낮아 이자보다 3성 완성이 급합니다. 20골드 정도까지 리롤하세요.` };
      else main = { cls: "save", title: "50골드 모으기", why: `리롤 덱은 50골드(이자 5)를 유지하면서 초과분만 리롤합니다. 지금 ${G}골드.` };
    } else if (L < T) {
      if (G >= lvlCost) {
        main = { cls: "level", title: `${T}레벨 업`, why: `지금이 표준 레벨 타이밍입니다(${STYLE_LABEL[comp.style]}). XP ${lvlCost / 4}번 = <b>${lvlCost}골드</b>.` };
        const after = G - lvlCost;
        if ((comp.style === "fast8" && sv >= 4.2 && T >= 8) || (comp.style === "fast9" && sv >= 4.2 && T === 8) || danger)
          push("hi", `레벨업 후 <b>롤다운</b>: ${comp.style === "fast9" && !danger ? "30골드" : "10~20골드"}까지 리롤해서 보드 완성 (남는 골드 ${after})`);
      } else {
        main = { cls: "save", title: "골드 모으기", why: `${T}레벨까지 <b>${lvlCost - G}골드</b> 부족. 이번 라운드는 아끼고 다음 라운드에 올리세요.` };
      }
    } else {
      const rolldown = (comp.style !== "reroll" || coreDone) && ((sv >= 4.2 && sv < 4.5 && L >= 8) || (sv >= 5.1 && L >= 9));
      if (rolldown && G > 10) {
        const keep = comp.style === "fast9" && L === 8 ? 30 : 10;
        main = G > keep ? { cls: "roll", title: "롤다운", why: `${L}레벨 핵심 타이밍. <b>${keep}골드</b>까지 리롤해서 ${comp.style === "fast9" && L === 8 ? "4코스트 2성으로 보드 안정화" : "핵심 유닛 2성 확보"}.` }
                        : { cls: "save", title: "골드 모으기", why: `롤다운할 골드가 부족합니다. 이자를 쌓으세요.` };
      } else if (danger && G > 20) {
        main = { cls: "roll", title: "리롤로 보강", why: `체력 ${H}. 20골드까지 리롤해서 연패를 끊으세요.` };
      } else if (G > 50) {
        const canXp = L < 10 && (comp.style !== "reroll" || coreDone);
        main = canXp ? { cls: "level", title: "XP 구매", why: `50골드 초과분(<b>${G - 50}</b>)으로 경험치를 사서 다음 레벨을 앞당기세요.` }
                     : { cls: "roll", title: "초과분 리롤", why: `50골드 초과분(<b>${G - 50}</b>)만 리롤하세요.` };
      } else {
        main = { cls: "save", title: "골드 모으기", why: `다음 레벨 타이밍까지 이자를 쌓습니다. 현재 이자 <b>+${interest(G)}</b>.` };
      }
    }

    // 이자 경계
    if (G < 50 && G % 10 >= 7 && main.cls !== "roll") push("ok", `${10 - (G % 10)}골드만 더 모으면 이자 +1 (${Math.floor(G / 10) * 10 + 10}골드)`);
    if (main.cls === "roll" && G >= 12 && !dire) {
      const stop = Math.min(50, Math.floor((G - 2) / 10) * 10);
      push("", `리롤할 때 <b>${stop}골드</b>에서 멈추면 이자 ${interest(stop)} 유지`);
    }
    // 연승/연패
    if (Math.abs(S.streak) >= 3 && S.stage >= 2) {
      push("ok", S.streak > 0
        ? `${S.streak}연승 중 (+${streakGold(S.streak)}골드/라운드) — 보드 전력을 유지해 연승을 이어가세요.`
        : `${-S.streak}연패 중 (+${streakGold(S.streak)}골드/라운드) — 체력 ${H}${H >= 50 ? "이면 굳이 끊지 말고 골드 보너스 챙기기" : ", 체력이 낮아 이제 끊는 게 좋습니다"}.`);
    }
    // 보드 인구
    const empty = L - S.board.length;
    if (empty > 0 && S.stage >= 1) push("warn", `보드 빈자리 <b>${empty}칸</b> — ${S.bench.length ? "대기석 유닛을 올리거나 " : ""}아무 유닛이라도 채우세요.`);
    if (empty < 0) push("warn", `보드가 레벨보다 ${-empty}명 많아요. 입력을 확인하세요.`);
    if (S.bench.length >= 9) push("warn", "대기석이 가득 찼어요 — 판매할 유닛을 정리하세요.");

    // 2성/3성 직전
    const ids = [...new Set(owned().map((u) => u.id))];
    const pairs = [];
    for (const id of ids) {
      const n = copiesOf(id);
      if (n < 9 && (n % 3 === 2 || n === 7 || n === 8)) pairs.push(`${C[id].name}${n >= 3 ? "(3성까지 " + (9 - n) + "장)" : "(2성까지 1장)"}`);
    }
    if (pairs.length) push("hi", `곧 합성: ${pairs.join(", ")} — 상점에 보이면 우선 구매`);

    // 덱 필요 유닛
    const shopMax = maxShopCost(L);
    const need = comp.core.filter((id) => !bestStar(id) && (C[id]?.cost || 9) <= shopMax).sort((a, b) => C[a].cost - C[b].cost);
    if (need.length && S.stage >= 2) push("", `상점에서 찾을 유닛: ${need.slice(0, 6).map((id) => `<b class="cost-${C[id].cost}">${esc(C[id].name)}</b>`).join(", ")}`);
    if (comp.style === "reroll" && !coreDone) {
      const goal = rerollTargets.map((id) => `${C[id]?.name}(${copiesOf(id)}/9장)`).join(", ");
      push("hi", `리롤 목표 3성: ${goal}`);
    }

    // 판매 후보
    const inComp = new Set([...comp.core, ...comp.flex]);
    const sell = S.bench.filter((u) => !inComp.has(u.id) && copiesOf(u.id) % 3 !== 2 && u.star === 1);
    if (sell.length && sv >= 3) push("", `판매 후보(덱에 없음): ${[...new Set(sell.map((u) => C[u.id].name))].join(", ")}`);

    // 라운드 이벤트
    if ([2.1, 3.2, 4.2].includes(+sv.toFixed(1))) push("hi", `<b>증강 선택 라운드</b> — ${comp.name}이면 ${comp.style === "reroll" ? "전투/특성 증강" : "경제·레벨 증강"}이 잘 맞아요.`);
    if (S.round === 4 && S.stage >= 2) {
      const first = comp.carries[0]; const it = I[first.items[0]];
      push("hi", `<b>회전초밥</b> — ${C[first.unit]?.name}용 <b>${it?.from.map((p) => COMP[p]?.name).join(" / ")}</b> 부품을 노리세요.`);
    }
    if (S.round === 7 && S.stage >= 2) push("", "크립 라운드 — 전리품(부품/골드) 확보. 보드가 약하면 1명 더 올려두기.");

    return { main, list, T, lvlCost, coreDone };
  }

  // ---------- 리롤 시뮬레이션 ----------
  function simulate(id, have, others, gold, level, sims = 5000) {
    const c = C[id]; if (!c) return null;
    const p = (ODDS[level] || ODDS[10])[c.cost - 1] / 100;
    const poolTotal = POOL[c.cost] * distinctPerCost[c.cost];
    const copies0 = Math.max(0, POOL[c.cost] - have - others);
    let any = 0, two = 0, three = 0, sumHits = 0;
    for (let s = 0; s < sims; s++) {
      let g = gold, hits = 0, left = copies0, pool = poolTotal - have - others;
      while (g >= 2 && have + hits < 9) {
        g -= 2;
        for (let k = 0; k < 5; k++) {
          if (Math.random() < p && pool > 0 && Math.random() < left / pool) {
            if (g >= c.cost && have + hits < 9) { hits++; g -= c.cost; left--; pool--; }
          }
        }
      }
      sumHits += hits; if (hits > 0) any++;
      if (have + hits >= 3) two++; if (have + hits >= 9) three++;
    }
    return { p, any: any / sims, two: two / sims, three: three / sims, exp: sumHits / sims, copies0 };
  }

  // ---------- 렌더 ----------
  function renderInputs() {
    $("#in-stage").value = S.stage; $("#in-round").value = S.round; $("#in-level").value = S.level;
    $("#in-xp").value = S.xp; $("#in-gold").value = S.gold; $("#in-hp").value = S.hp; $("#in-streak").value = String(S.streak);
    document.querySelectorAll("#add-target button").forEach((b) => b.classList.toggle("on", b.dataset.target === S.target));
    document.querySelectorAll("#cost-filter button").forEach((b) => b.classList.toggle("on", +b.dataset.cost === S.cost));
    $("#search").value = S.q;
    $("#roll-have").value = S.roll.have; $("#roll-others").value = S.roll.others; $("#roll-gold").value = S.roll.gold;
  }

  function chipHTML(u, idx, zone) {
    const c = C[u.id]; if (!c) return "";
    return `<span class="chip cost-${c.cost}" title="${esc(c.traits.join(" · "))}">
      <img src="${img(c.icon)}" alt="" loading="lazy">
      <span class="nm" data-act="star" data-zone="${zone}" data-i="${idx}">${esc(c.name)}<span class="stars">${"★".repeat(u.star)}</span></span>
      <button class="x" data-act="move" data-zone="${zone}" data-i="${idx}" title="${zone === "board" ? "대기석으로" : "보드로"}">⇄</button>
      <button class="x" data-act="del" data-zone="${zone}" data-i="${idx}" title="판매">×</button></span>`;
  }
  function renderUnits() {
    $("#board").innerHTML = S.board.map((u, i) => chipHTML(u, i, "board")).join("") || `<span class="empty">위 목록에서 챔피언을 클릭해 추가</span>`;
    $("#bench").innerHTML = S.bench.map((u, i) => chipHTML(u, i, "bench")).join("") || `<span class="empty">비어 있음</span>`;
    $("#board-count").textContent = `${S.board.length} / ${S.level}`;
    $("#bench-count").textContent = `${S.bench.length} / 9`;
  }
  function renderPicker() {
    const q = S.q.trim();
    const list = champs.filter((c) => (!S.cost || c.cost === S.cost) && (!q || c.name.includes(q) || c.traits.some((t) => t.includes(q))))
      .sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name, "ko"));
    $("#picker").innerHTML = list.map((c) => {
      const n = copiesOf(c.id);
      return `<button class="pick c${c.cost}" data-id="${c.id}" title="${esc(c.name)} (${c.cost}코스트)\n${esc(c.traits.join(" · "))}\n${esc(c.ability)}">
        <img src="${img(c.icon)}" alt="" loading="lazy"><span class="lbl">${esc(c.name)}</span>${n ? `<span class="own">${n}</span>` : ""}</button>`;
    }).join("");
  }
  function renderComponents() {
    $("#components").innerHTML = D.components.map((c) => {
      const n = S.comps[c.id] || 0;
      return `<button class="comp-btn ${n ? "has" : ""}" data-id="${c.id}" title="${esc(c.name)}">
        <img src="${img(c.icon)}" alt=""><span class="n">${esc(c.name)}</span>${n ? `<span class="cnt">${n}</span>` : ""}</button>`;
    }).join("");
  }
  function itemChip(id, cls = "", extra = "") {
    const it = I[id]; if (!it) return "";
    return `<span class="item ${cls}" title="${esc(it.desc)}"><img src="${img(it.icon)}" alt="">${esc(it.name)}${extra}</span>`;
  }

  function renderOutputs() {
    const scored = scoreComps();
    const target = targetComp(scored);
    const rec = recommend(target);

    // 행동
    $("#action-main").innerHTML = `<span class="badge ${rec.main.cls}">${rec.main.title}</span><div class="why">${rec.main.why}</div>`;
    $("#action-list").innerHTML = rec.list.map((x) => `<li class="${x.cls}">${x.html}</li>`).join("");
    const income = S.stage >= 2 ? 5 + interest(S.gold) + streakGold(S.streak) : 0;
    $("#econ").innerHTML = `
      <div><b>+${interest(S.gold)}</b><span>이자</span></div>
      <div><b>~${S.gold + income}</b><span>다음 라운드 골드(패배 시)</span></div>
      <div><b>${rec.T}</b><span>권장 레벨 (${STYLE_LABEL[target.comp.style]})</span></div>
      <div><b>${S.level >= 10 ? "MAX" : `${S.xp}/${XP_TO_NEXT[S.level]}`}</b><span>경험치</span></div>`;

    // 덱
    const sel = $("#comp-pin");
    if (sel.options.length <= 1) META.comps.forEach((c) => sel.add(new Option(`[${c.tier}] ${c.name}`, c.id)));
    sel.value = S.pin;
    const show = S.pin ? [target, ...scored.filter((s) => s !== target)].slice(0, 4) : scored.slice(0, 4);
    $("#comp-list").innerHTML = show.map((s, i) => {
      const c = s.comp;
      const unit = (id, flex) => { const ch = C[id]; if (!ch) return ""; const st = bestStar(id);
        return `<span class="unit c${ch.cost} ${st ? "got" : ""} ${flex ? "flex" : ""}" title="${esc(ch.name)} ${flex ? "(선택)" : ""}"><img src="${img(ch.icon)}" alt="" loading="lazy">${st ? `<span class="s">${"★".repeat(st)}</span>` : ""}</span>`; };
      return `<div class="comp ${s === target ? "best" : ""}">
        <div class="comp-head"><span class="tier ${c.tier}">${c.tier}</span><span class="comp-name">${esc(c.name)}</span>
          <span class="tag">${STYLE_LABEL[c.style]}${c.style === "reroll" ? " " + c.rerollLevel + "레벨" : ""}</span>
          <span class="comp-stat">평균 ${c.avg}등 · 순방 ${c.top4}%</span>
          <span class="match">${s === target ? "▶ 목표 · " : ""}일치 ${Math.round(s.match * 100)}%</span></div>
        <div class="bar"><i style="width:${Math.round(s.match * 100)}%"></i></div>
        <div class="units">${c.core.map((id) => unit(id, false)).join("")}${c.flex.map((id) => unit(id, true)).join("")}</div>
        <div class="comp-tip">${esc(c.tip)}${c.detail ? "" : " <span class='tag'>핵심 유닛만 확인된 덱</span>"}</div></div>`;
    }).join("");

    // 아이템
    renderItems(target.comp);

    // 시너지
    const tr = activeTraits();
    $("#traits").innerHTML = tr.length ? tr.map((t) => `<div class="trait ${t.reached ? "on" : "off"}" title="${esc(t.tr?.desc || "")}">
        ${t.tr?.icon ? `<img src="${img(t.tr.icon)}" alt="">` : ""}<span class="cnt">${t.n}</span><span>${esc(t.name)}</span>
        <span class="bp">${t.bps.map((b) => (t.n >= b ? `<b>${b}</b>` : b)).join(" › ")}${t.next ? ` · ${t.next - t.n}명 더` : ""}</span></div>`).join("")
      : `<div class="empty">보드에 유닛을 추가하면 시너지가 보여요.</div>`;

    renderRoll(target.comp);
  }

  function renderItems(comp) {
    const total = Object.values(S.comps).reduce((a, b) => a + b, 0);
    const plan = planItems(comp, S.comps);
    let html = "";
    if (!total) html += `<div class="empty">보유 부품을 입력하면 지금 만들 아이템을 골라드려요. 아래는 <b>${esc(comp.name)}</b>의 목표 아이템입니다.</div>`;
    if (plan.chosen.size) {
      html += `<div class="build-now"><b>지금 조합:</b> ${[...plan.chosen].map((i) => {
        const w = plan.wanted[i]; return itemChip(w.item, "ready", ` <small>→ ${esc(C[w.unit]?.name)}</small>`); }).join(" ")}</div>`;
    }
    const byUnit = {};
    plan.wanted.forEach((w, i) => (byUnit[w.unit] = byUnit[w.unit] || { role: w.role, list: [] }).list.push({ ...w, i }));
    for (const [u, v] of Object.entries(byUnit)) {
      html += `<div class="item-row"><span class="who">${esc(C[u]?.name)} <br><small>${esc(v.role)}</small></span>${v.list.map((w) => {
        if (plan.chosen.has(w.i)) return itemChip(w.item, "ready", " ✓");
        const missing = I[w.item].from.filter((p, k, arr) => (plan.rest[p] || 0) < arr.filter((x) => x === p).length);
        const partial = missing.length < 2;
        return itemChip(w.item, partial ? "part" : "none", ` <small>${missing.length ? "필요: " + [...new Set(missing)].map((p) => COMP[p]?.name).join("+") : ""}</small>`);
      }).join("")}</div>`;
    }
    // 남은 부품
    const restList = Object.entries(plan.rest).filter(([, n]) => n > 0);
    if (restList.length) {
      html += `<div class="sub">남은 부품: ${restList.map(([p, n]) => `${COMP[p]?.name}×${n}`).join(", ")} — 보관하거나 아래 대안으로 사용</div>`;
      const alts = D.items.filter((it) => {
        const [a, b] = it.from; return a === b ? (plan.rest[a] || 0) >= 2 : (plan.rest[a] || 0) >= 1 && (plan.rest[b] || 0) >= 1;
      }).sort((x, y) => (x.kind === "normal" ? 0 : 1) - (y.kind === "normal" ? 0 : 1));
      if (alts.length) html += `<div>${alts.slice(0, 10).map((it) => itemChip(it.id)).join(" ")}</div>`;
    }
    $("#items-out").innerHTML = html;
  }

  function renderRoll(comp) {
    const sel = $("#roll-unit");
    if (!sel.options.length) {
      [1, 2, 3, 4, 5].forEach((k) => {
        const g = document.createElement("optgroup"); g.label = `${k}코스트`;
        champs.filter((c) => c.cost === k).sort((a, b) => a.name.localeCompare(b.name, "ko")).forEach((c) => g.appendChild(new Option(c.name, c.id)));
        sel.appendChild(g);
      });
    }
    if (!S.roll.unit || !C[S.roll.unit]) {
      S.roll.unit = (comp.carries.find((c) => C[c.unit]) || {}).unit || champs[0].id;
      S.roll.have = copiesOf(S.roll.unit); $("#roll-have").value = S.roll.have;
    }
    sel.value = S.roll.unit;
    const r = simulate(S.roll.unit, +S.roll.have || 0, +S.roll.others || 0, +S.roll.gold || 0, S.level);
    if (!r) { $("#roll-out").innerHTML = ""; return; }
    const pct = (x) => `${Math.round(x * 100)}%`;
    const c = C[S.roll.unit];
    $("#roll-out").innerHTML = `
      <div><b>${pct(r.any)}</b><span>1장 이상</span></div>
      <div><b>${pct(r.two)}</b><span>2성 완성(3장)</span></div>
      <div><b>${pct(r.three)}</b><span>3성 완성(9장)</span></div>
      <div class="full">${S.level}레벨 ${c.cost}코스트 등장률 ${Math.round(r.p * 100)}% · 남은 기물 ${r.copies0}/${POOL[c.cost]}장 · 평균 ${r.exp.toFixed(1)}장 구매 예상
      ${r.p === 0 ? "<br><b style='color:var(--bad)'>이 레벨에서는 이 코스트가 상점에 안 나와요. 레벨을 올리세요.</b>" : ""}</div>`;
  }

  function renderAll() { renderInputs(); renderUnits(); renderPicker(); renderComponents(); renderOutputs(); save(); }
  function refresh() { renderUnits(); renderPicker(); renderComponents(); renderOutputs(); save(); }

  // ---------- 이벤트 ----------
  const num = (el, lo, hi) => Math.max(lo, Math.min(hi, parseInt(el.value, 10) || 0));
  const bind = (sel, key, lo, hi) => $(sel).addEventListener("input", (e) => { S[key] = num(e.target, lo, hi); if (key === "level") S.xp = Math.min(S.xp, XP_TO_NEXT[S.level] || 0); refresh(); });
  bind("#in-stage", "stage", 1, 7); bind("#in-round", "round", 1, 7); bind("#in-level", "level", 1, 11);
  bind("#in-xp", "xp", 0, 99); bind("#in-gold", "gold", 0, 300); bind("#in-hp", "hp", 1, 100);
  $("#in-streak").addEventListener("change", (e) => { S.streak = +e.target.value; refresh(); });

  function addXP(n) {
    S.xp += n;
    while (S.level < 10 && S.xp >= XP_TO_NEXT[S.level]) { S.xp -= XP_TO_NEXT[S.level]; S.level++; }
    if (S.level >= 10) S.xp = 0;
  }
  document.querySelectorAll(".quick [data-gold]").forEach((b) => b.addEventListener("click", () => {
    const d = +b.dataset.gold; if (S.gold + d < 0) return;
    S.gold += d; if (d === -4) addXP(4); renderAll();
  }));
  $("#btn-next-round").addEventListener("click", () => {
    if (S.stage >= 2 || S.round >= 2) S.gold += 5 * (S.stage >= 2 ? 1 : 0) + interest(S.gold) + streakGold(S.streak);
    if (!(S.stage === 1 && S.round === 1)) addXP(2);
    S.round++;
    if ((S.stage === 1 && S.round > 4) || S.round > 7) { S.stage = Math.min(7, S.stage + 1); S.round = 1; }
    renderAll();
  });
  $("#btn-reset").addEventListener("click", () => { if (confirm("새 게임을 시작할까요? 입력한 내용이 초기화됩니다.")) { S = fresh(); renderAll(); } });

  $("#add-target").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.target = b.dataset.target; renderInputs(); save(); });
  $("#cost-filter").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.cost = +b.dataset.cost; renderInputs(); renderPicker(); save(); });
  $("#search").addEventListener("input", (e) => { S.q = e.target.value; renderPicker(); save(); });
  $("#picker").addEventListener("click", (e) => {
    const b = e.target.closest(".pick"); if (!b) return;
    const zone = S.target === "bench" || S.board.length >= Math.max(S.level, 1) ? "bench" : "board";
    if (zone === "bench" && S.bench.length >= 9) return;
    S[zone].push({ id: b.dataset.id, star: 1 });
    // 같은 1성 3장이면 자동 합성
    for (const star of [1, 2]) {
      const all = [...S.board.map((u, i) => ({ u, z: "board", i })), ...S.bench.map((u, i) => ({ u, z: "bench", i }))]
        .filter((x) => x.u.id === b.dataset.id && x.u.star === star);
      if (all.length >= 3) {
        const keep = all.find((x) => x.z === "board") || all[0];
        const drop = all.filter((x) => x !== keep).slice(0, 2);
        keep.u.star = star + 1;
        for (const z of ["board", "bench"]) S[z] = S[z].filter((u) => !drop.some((d) => d.u === u));
      }
    }
    refresh();
  });
  document.querySelector(".input-col").addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]"); if (!t) return;
    const z = t.dataset.zone, i = +t.dataset.i, u = S[z][i]; if (!u) return;
    if (t.dataset.act === "star") u.star = u.star % 3 + 1;
    if (t.dataset.act === "del") S[z].splice(i, 1);
    if (t.dataset.act === "move") { const o = z === "board" ? "bench" : "board"; if (o === "bench" && S.bench.length >= 9) return; S[z].splice(i, 1); S[o].push(u); }
    refresh();
  });
  $("#components").addEventListener("click", (e) => { const b = e.target.closest(".comp-btn"); if (!b) return; S.comps[b.dataset.id] = Math.min(20, (S.comps[b.dataset.id] || 0) + 1); refresh(); });
  $("#components").addEventListener("contextmenu", (e) => { const b = e.target.closest(".comp-btn"); if (!b) return; e.preventDefault(); S.comps[b.dataset.id] = Math.max(0, (S.comps[b.dataset.id] || 0) - 1); refresh(); });
  $("#comp-pin").addEventListener("change", (e) => { S.pin = e.target.value; S.roll.unit = ""; refresh(); });
  $("#roll-unit").addEventListener("change", (e) => { S.roll.unit = e.target.value; S.roll.have = copiesOf(S.roll.unit); renderInputs(); renderOutputs(); save(); });
  ["have", "others", "gold"].forEach((k) => $(`#roll-${k}`).addEventListener("input", (e) => { S.roll[k] = num(e.target, 0, 300); renderOutputs(); save(); }));

  // ---------- 오버레이 모드 (게임 위 작은 창) ----------
  if (/[?&]overlay\b/.test(location.search) || window.webkit?.messageHandlers?.overlay) {
    document.body.classList.add("overlay");
  }
  document.querySelectorAll("[data-fold]").forEach((h) => {
    const card = h.closest(".card"); const key = "fold." + h.dataset.fold;
    try { if (localStorage.getItem(key) === "1") card.classList.add("folded"); } catch (_) {}
    h.addEventListener("click", (e) => {
      if (!document.body.classList.contains("overlay") || e.target.closest("select,button,input")) return;
      card.classList.toggle("folded");
      try { localStorage.setItem(key, card.classList.contains("folded") ? "1" : "0"); } catch (_) {}
    });
  });

  // ---------- 시작 ----------
  $("#meta-line").textContent = `세트 ${D.set} · 패치 ${META.patch} · 클라이언트 ${D.clientVersion} 데이터`;
  $("#meta-src").textContent = META.source;
  renderAll();

  // 테스트용 노출
  window.__tft = { S: () => S, recommend: () => recommend(targetComp(scoreComps())), scoreComps, simulate, planItems };
})();
