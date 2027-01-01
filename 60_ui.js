/* ================= الواجهة ================= */
const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
const el = (t,c,h)=>{ const d=document.createElement(t); if(c)d.className=c; if(h!==undefined)d.innerHTML=h; return d; };
const esc = s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));

const UI = { sel:null, targetReq:null, tribute:null, zoomCard:null, sound:true };

/* ---------- الصوت ---------- */
let AC=null;
function beep(type){
  if(!UI.sound) return;
  try{
    AC = AC || new (window.AudioContext||window.webkitAudioContext)();
    const t = AC.currentTime;
    const cfg = {
      draw:   {f:520, f2:760, d:.10, g:.045, w:"triangle"},
      summon: {f:300, f2:620, d:.20, g:.06,  w:"sawtooth"},
      set:    {f:220, f2:180, d:.12, g:.045, w:"sine"},
      attack: {f:180, f2:90,  d:.16, g:.07,  w:"square"},
      destroy:{f:140, f2:60,  d:.28, g:.07,  w:"sawtooth"},
      spell:  {f:600, f2:980, d:.22, g:.05,  w:"sine"},
      trap:   {f:400, f2:140, d:.24, g:.06,  w:"triangle"},
      flip:   {f:700, f2:420, d:.12, g:.04,  w:"sine"},
    }[type] || {f:400,f2:400,d:.08,g:.03,w:"sine"};
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = cfg.w; o.frequency.setValueAtTime(cfg.f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40,cfg.f2), t+cfg.d);
    g.gain.setValueAtTime(cfg.g, t);
    g.gain.exponentialRampToValueAtTime(.0001, t+cfg.d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+cfg.d+.02);
  }catch(e){}
}

/* ---------- الكارت ---------- */
function cardHTML(card, o){
  o = o||{};
  const down = o.faceDown;
  const cls = "card " + (card.type==="monster"?"mon":card.type) + (down?" down":"") + (o.extra||"");
  if(down) return `<div class="${cls}"><div class="back"></div></div>`;
  const a = o.atk!==undefined?o.atk:card.atk;
  const d = o.def!==undefined?o.def:card.def;
  const isMon = card.type==="monster";
  const lvl = isMon ? `<div class="lvl">${Array.from({length:Math.min(card.lvl,12)},()=>"<i></i>").join("")}</div>` : "";
  const typeLine = isMon
    ? `<div class="type">[${ATTR[card.attr]||""} / ${FAM_AR[card.fam]||card.fam||""}]</div>`
    : `<div class="type">[${esc(card.sub||"")}]</div>`;
  const stats = isMon
    ? `<div class="stats"><span class="a">ATK/${a}</span><span class="d">DEF/${d}</span></div>`
    : `<div class="stats"><span>${esc(card.sub||"")}</span></div>`;
  const buff = (o.buff? `<div class="buff">${o.buff}</div>`:"");
  return `<div class="${cls}" data-cid="${card.id}">
    <div class="name">${esc(card.n)}</div>${lvl}
    <div class="art"><img class="pic" alt="" src="cards/${card.id}.png" onload="this.closest('.card').classList.add('hasimg')" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${card.id}.png';}else{this.remove();}"><span class="ph">${esc(card.n)}</span></div>
    ${typeLine}${stats}${buff}</div>`;
}

/* الصور المحفوظة في الكاش بتتحمّل فوراً من غير حدث load → نتأكد إن كلاس الصورة الكاملة اتحط */
function markImgs(root){
  (root||document).querySelectorAll(".card .pic").forEach(im=>{
    if(im.complete && im.naturalWidth>0) im.closest(".card").classList.add("hasimg");
  });
}

/* ---------- الضغط المطول يفتح التفاصيل ---------- */
function attachLongPress(el, getCard){
  let timer=null, fired=false;
  const start = ()=>{
    if(!getCard()) return;
    fired = false;
    clearTimeout(timer);
    timer = setTimeout(()=>{
      const c = getCard();
      if(!c) return;
      fired = true;
      UI.suppressClick = true;
      setTimeout(()=>{ UI.suppressClick = false; }, 700);
      showZoom(c);
    }, 430);
  };
  const cancel = ()=>{ clearTimeout(timer); };
  el.addEventListener("touchstart", start, {passive:true});
  el.addEventListener("touchend", cancel);
  el.addEventListener("touchmove", cancel);
  el.addEventListener("touchcancel", cancel);
  el.addEventListener("mousedown", e=>{ if(e.button===0) start(); });
  el.addEventListener("mouseup", cancel);
  el.addEventListener("mouseleave", cancel);
  el.addEventListener("contextmenu", e=>{ if(fired){ e.preventDefault(); fired=false; } });
}
document.addEventListener("click", e=>{
  if(UI.suppressClick){
    e.stopPropagation(); e.preventDefault();
    UI.suppressClick = false;
  }
}, true);
/* أي لمسة جديدة تلغي كتم الكليكة، عشان زرار التأكيد اللي بيظهر بعد السحب يشتغل من أول ضغطة */
document.addEventListener("pointerdown", ()=>{ UI.suppressClick = false; }, true);

/* ---------- سحب الكارت من اليد إلى الملعب ---------- */
function legalDropZones(card, pl){
  const out = [];
  if(card.type==="monster"){
    if(pl.normalUsed) return out;
    if(tributesNeeded(card.lvl) > monsterCount(pl)) return out;
    pl.monsters.forEach((m,i)=>{ if(!m) out.push({side:"me", type:"mon", zi:i}); });
  } else if(card.type==="trap"){
    pl.spells.forEach((z,i)=>{ if(!z) out.push({side:"me", type:"spl", zi:i}); });
  } else {
    if(card.eff==="fieldAtk") out.push({side:"me", type:"fs", zi:0});
    pl.spells.forEach((z,i)=>{ if(!z) out.push({side:"me", type:"spl", zi:i}); });
  }
  return out;
}

function slotEl(z){
  if(z.type==="fs") return document.querySelector('.slot[data-side="me"][data-type="fs"]');
  return document.querySelector('.slot[data-side="'+z.side+'"][data-type="'+z.type+'"][data-zi="'+z.zi+'"]');
}

function wireHandCard(el, idx, pl, interactive){
  let timer=null, sx=0, sy=0, dragging=false, ghost=null, zones=[], hovered=null, done=false;

  const clearHL = ()=>{ document.querySelectorAll(".slot.drop").forEach(x=>x.classList.remove("drop","hover")); };

  const startDrag = ()=>{
    const card = pl.hand[idx];
    if(!card) return;
    zones = legalDropZones(card, pl);
    if(!zones.length){ setHint("لا توجد خانة مناسبة لهذا الكارت الآن"); return; }
    ghost = el2("div","dragghost", cardHTML(card,{}));
    document.body.appendChild(ghost);
    ghost.style.width = getComputedStyle(el).width;
    ghost.style.height = getComputedStyle(el).height;
    zones.forEach(z=>{ const sl = slotEl(z); if(sl) sl.classList.add("drop"); });
    setHint("أفلت الكارت في خانة مضيئة");
    H.sfx && H.sfx("set");
  };
  const el2 = (t,c,h)=>{ const d=document.createElement(t); d.className=c; d.innerHTML=h; return d; };

  const moveGhost = ev=>{
    if(!ghost) return;
    ghost.style.left = ev.clientX+"px";
    ghost.style.top = ev.clientY+"px";
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    const slot = under && under.closest ? under.closest(".slot") : null;
    if(hovered && hovered!==slot) hovered.classList.remove("hover");
    hovered = slot && slot.classList.contains("drop") ? slot : null;
    if(hovered) hovered.classList.add("hover");
  };

  const endDrag = ev=>{
    const under = ev ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
    const slot = under && under.closest ? under.closest(".slot") : null;
    const legal = !!(slot && slot.classList.contains("drop"));
    if(ghost){ ghost.remove(); ghost=null; }
    clearHL();
    hovered = null;
    if(!legal){ setHint("أُلغيت — مافيش خانة صالحة"); return; }
    const side = slot.dataset.side, type = slot.dataset.type, zi = +slot.dataset.zi;
    const card = pl.hand[idx];
    if(!card) return;
    if(type==="mon"){
      const need = tributesNeeded(card.lvl);
      if(need>0){ beginSummon(idx, false); }
      else { finishSummon(idx, zi, [], false); }
    } else if(card.type==="trap"){
      setSpellTrap(pl, idx, zi).then(()=>{ UI.sel=null; render(); });
    } else {
      activateSpell(pl, idx, zi).then(()=>{ UI.sel=null; render(); });
    }
    UI.suppressClick = true;
    setTimeout(()=>{ UI.suppressClick=false; }, 700);
  };

  const onDown = ev=>{
    if(ev.button!==undefined && ev.button>0) return;
    sx = ev.clientX; sy = ev.clientY; done=false; dragging=false;
    clearTimeout(timer);
    timer = setTimeout(()=>{
      if(dragging) return;
      done = true;
      UI.suppressClick = true;
      setTimeout(()=>{ UI.suppressClick=false; }, 700);
      showZoom(pl.hand[idx]);
    }, 430);
  };
  const onMove = ev=>{
    if(done) return;
    if(!dragging){
      if(!interactive) return;
      if(Math.hypot(ev.clientX-sx, ev.clientY-sy) < 9) return;
      dragging = true;
      clearTimeout(timer);
      startDrag();
      if(!ghost){ dragging=false; return; }
    }
    if(ev.cancelable) ev.preventDefault();
    moveGhost(ev);
  };
  const onUp = ev=>{
    clearTimeout(timer);
    if(dragging){ dragging=false; endDrag(ev); done=true; }
    else if(!done && interactive){ onHandClick(idx); done=true; }
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
  el.addEventListener("pointerdown", ev=>{
    onDown(ev);
    window.addEventListener("pointermove", onMove, {passive:false});
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  el.addEventListener("contextmenu", ev=>{ if(done) ev.preventDefault(); });
}

/* ---------- سحب وحش للهجوم ---------- */
function wireMonsterSlot(slot, plIdx, zi){
  let timer=null, sx=0, sy=0, dragging=false, ghost=null, hovered=null, done=false;
  const side = plIdx===0 ? "me" : "opp";
  const foeSide = plIdx===0 ? "opp" : "me";

  const canAttackNow = ()=>{
    const s = GS.st;
    if(!s || s.over) return false;
    if(s.active!==plIdx) return false;
    if(s.players[plIdx].isAI) return false;
    if(s.phase!=="battle") return false;
    return canAttack(s.players[plIdx], zi);
  };
  const clearHL = ()=>{ document.querySelectorAll(".slot.dropatk").forEach(x=>x.classList.remove("dropatk","hover")); };

  const start = ()=>{
    const s = GS.st;
    const m = s.players[plIdx].monsters[zi];
    if(!m || m.faceDown) return;
    const foe = s.players[1-plIdx];
    const targets = foe.monsters.map((x,i)=>x?i:null).filter(x=>x!==null);
    ghost = document.createElement("div");
    ghost.className = "dragghost";
    ghost.innerHTML = cardHTML(m.card,{});
    document.body.appendChild(ghost);
    const r = slot.getBoundingClientRect();
    ghost.style.width = r.width+"px"; ghost.style.height = r.height+"px";
    if(targets.length){
      targets.forEach(t=>{
        const sl = document.querySelector('.slot[data-side="'+foeSide+'"][data-type="mon"][data-zi="'+t+'"]');
        if(sl) sl.classList.add("dropatk");
      });
    } else {
      const hud = document.querySelector('.hud[data-side="'+foeSide+'"]');
      if(hud) hud.classList.add("dropatk");
    }
    setHint(targets.length ? "أفلت على وحش الخصم لتهاجمه" : "أفلت في ناحية الخصم للهجوم المباشر");
    H.sfx && H.sfx("attack");
  };

  const move = ev=>{
    if(!ghost) return;
    ghost.style.left = ev.clientX+"px";
    ghost.style.top = ev.clientY+"px";
    const under = document.elementFromPoint(ev.clientX, ev.clientY);
    const sl = under && under.closest ? under.closest(".slot.dropatk, .hud.dropatk") : null;
    if(hovered && hovered!==sl) hovered.classList.remove("hover");
    hovered = sl || null;
    if(hovered) hovered.classList.add("hover");
  };

  const finish = ev=>{
    const under = ev ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
    const hit = under && under.closest ? under.closest(".slot.dropatk, .hud.dropatk") : null;
    if(ghost){ ghost.remove(); ghost=null; }
    clearHL();
    const hud = document.querySelector('.hud.dropatk'); if(hud) hud.classList.remove("dropatk");
    hovered = null;
    if(!hit){ setHint("أُلغي الهجوم"); return; }
    let target = null;
    if(hit.classList.contains("slot")) target = +hit.dataset.zi;
    UI.suppressClick = true;
    setTimeout(()=>{ UI.suppressClick=false; }, 700);
    doAttack(zi, target);
  };

  const onDown = ev=>{
    if(ev.button!==undefined && ev.button>0) return;
    sx=ev.clientX; sy=ev.clientY; done=false; dragging=false;
    clearTimeout(timer);
    timer = setTimeout(()=>{
      if(dragging) return;
      const m = GS.st && GS.st.players[plIdx].monsters[zi];
      if(m && !m.faceDown){ done=true; UI.suppressClick=true; setTimeout(()=>{UI.suppressClick=false;},700); showZoom(m.card); }
    }, 430);
  };
  const onMove = ev=>{
    if(done) return;
    if(!dragging){
      if(Math.hypot(ev.clientX-sx, ev.clientY-sy) < 10) return;
      if(!canAttackNow()) return;
      dragging = true;
      clearTimeout(timer);
      start();
      if(!ghost){ dragging=false; return; }
    }
    if(ev.cancelable) ev.preventDefault();
    move(ev);
  };
  const onUp = ev=>{
    clearTimeout(timer);
    if(dragging){ dragging=false; finish(ev); done=true; }
    else if(!done){ onSlotClick(side, "mon", zi); done=true; }
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
  slot.addEventListener("pointerdown", ev=>{
    onDown(ev);
    window.addEventListener("pointermove", onMove, {passive:false});
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  slot.addEventListener("contextmenu", ev=>{ if(done) ev.preventDefault(); });
}

/* ---------- مقاس الشاشة ---------- */
function fit(){
  const arena = $(".arena");
  if(!arena) return;
  const bd = $(".board");
  const wideQ = window.matchMedia("(min-width:901px)").matches;
  const root = document.documentElement;
  const acs = getComputedStyle(arena);
  const bcs = bd ? getComputedStyle(bd) : null;
  const padW = parseFloat(acs.paddingLeft)+parseFloat(acs.paddingRight) + (bcs?parseFloat(bcs.paddingLeft)+parseFloat(bcs.paddingRight):0);
  const padH = parseFloat(acs.paddingTop)+parseFloat(acs.paddingBottom) + (bcs?parseFloat(bcs.paddingTop)+parseFloat(bcs.paddingBottom):0);
  const bPadW = bcs?parseFloat(bcs.paddingLeft)+parseFloat(bcs.paddingRight):0;
  const bPadH = bcs?parseFloat(bcs.paddingTop)+parseFloat(bcs.paddingBottom):0;
  const capW = wideQ ? window.innerWidth*0.545 : 1e6;
  const capH = wideQ ? window.innerHeight*0.69 : 1e6;
  const W = Math.min(arena.clientWidth - padW - 6, capW - bPadW);
  const H = Math.min(arena.clientHeight - padH - 6, capH - bPadH);
  const gap = W<480 ? 4 : (W<760? 5 : 7);
  root.style.setProperty("--gap", gap+"px");
  const hz = $(".handzone");
  const handW = (hz ? hz.clientWidth : W) - 10;
  const hcw = wideQ ? Math.min(handW/4.35, window.innerWidth*0.070, 118) : Math.min(handW/4.35, 126);
  root.style.setProperty("--hcw", hcw+"px");
  const midH = 24;
  const wide = window.matchMedia("(min-width:901px)").matches;
  const cols = 7;
  const availW = W - gap*(cols-1);
  const availH = H - midH - gap*3;
  const rowH = availH/4;
  let cw = Math.min(availW/cols, wide?200:120);
  let zh = Math.min(rowH, cw*(wide?1.4:1.9));
  if(zh < cw*0.52){ cw = Math.min(cw, rowH/0.52); zh = rowH; }
  cw = Math.max(24, cw); zh = Math.max(18, zh);
  root.style.setProperty("--cw", cw+"px");
  root.style.setProperty("--zh", zh+"px");
}

/* ---------- رسم اللوحة ---------- */
function zoneObj(plIdx, type, zi){
  const pl = GS.st.players[plIdx];
  if(type==="mon") return pl.monsters[zi];
  if(type==="spl") return pl.spells[zi];
  return pl.field;
}

function renderSide(plIdx){
  const pl = GS.st.players[plIdx];
  const side = plIdx===0 ? "me" : "opp";
  // وحوش
  for(let zi=0;zi<5;zi++){
    const slot = document.querySelector(`.slot[data-side="${side}"][data-type="mon"][data-zi="${zi}"]`);
    if(!slot) continue;
    slot.className = "slot mon";
    const m = pl.monsters[zi];
    slot.innerHTML = "";
    if(m){
      const a = atkOf(pl,m), d = defOf(pl,m);
      let extra = m.pos==="def" ? " rot" : "";
      if(!m.faceDown){ extra += m.pos==="atk" ? " atk" : " def"; }
      let buff = "";
      const base = m.card;
      if(a!==base.atk || d!==base.def) buff = `+${a-base.atk}/${d-base.def}`;
      slot.innerHTML = cardHTML(m.card, {faceDown:m.faceDown, atk:a, def:d, extra, buff});

    }
    // تفاعل
    const isActiveOwner = plIdx===GS.st.active;
    const canClick = UI.targetReq ? UI.targetReq.cands.some(c=>c.plIdx===plIdx&&c.zi===zi) : false;
    if(canClick) slot.classList.add("valid");
    slot.dataset.act = (canClick || (isActiveOwner && !GS.st.over)) ? "1" : "0";
  }
  // تعاليم وفخاخ
  for(let zi=0;zi<5;zi++){
    const slot = document.querySelector(`.slot[data-side="${side}"][data-type="spl"][data-zi="${zi}"]`);
    if(!slot) continue;
    slot.className = "slot mon";
    const z = pl.spells[zi];
    slot.innerHTML = "";
    if(z){
      slot.innerHTML = cardHTML(z.card, {faceDown:z.faceDown});
      if(!z.faceDown && z.equipTarget) slot.firstElementChild.classList.add("def");
    }
    slot.dataset.act = (plIdx===GS.st.active && !GS.st.over) ? "1" : "0";
  }
  // ميدان
  const fs = document.querySelector(`.slot[data-side="${side}"][data-type="fs"]`);
  if(fs){
    fs.className = "slot fs";
    fs.innerHTML = pl.field ? cardHTML(pl.field.card, {}) : "";
  }
  // مجموعات
  const dk = document.querySelector(`.pile[data-side="${side}"][data-pile="deck"]`);
  if(dk) dk.innerHTML = `مجموعة<span class="n">${pl.deck.length}</span>`;
  const gy = document.querySelector(`.pile[data-side="${side}"][data-pile="gy"]`);
  if(gy){ gy.innerHTML = `مقبرة<span class="n">${pl.gy.length}</span>`; gy.classList.add("gy"); }
  const ex = document.querySelector(`.pile[data-side="${side}"][data-pile="extra"]`);
  if(ex){ ex.innerHTML = `إضافي<span class="n">0</span>`; ex.classList.add("extra"); }
}

function renderHUD(){
  const s = GS.st;
  [0,1].forEach(i=>{
    const pl = s.players[i];
    const side = i===0?"me":"opp";
    const hud = document.querySelector(`.hud[data-side="${side}"]`);
    if(!hud) return;
    const pct = Math.max(0, Math.min(100, pl.lp/START_LP*100));
    hud.querySelector(".lpnum").textContent = pl.lp.toLocaleString("en-US");
    const bar = hud.querySelector(".lpbar");
    bar.style.width = "";
    bar.querySelector("i").style.width = pct+"%";
    bar.classList.toggle("low", pl.lp<=2500);
    hud.querySelector(".hand-n").textContent = pl.hand.length;
    hud.querySelector(".deck-n").textContent = pl.deck.length;
    hud.querySelector(".gy-n").textContent = pl.gy.length;
    hud.classList.toggle("active-turn", s.active===i && !s.over);
  });
  const ph = PHASE_AR[s.phase]||"";
  const tag = $(".phase-tag");
  if(tag) tag.textContent = `دور ${s.turn} · ${s.players[s.active].name} · ${ph}`;
  const bn = $("#statusbanner");
  if(bn){
    const aiTurn = !s.over && !!s.players[s.active].isAI;
    bn.textContent = aiTurn ? "الخصم بيلعب..." : "";
    bn.classList.toggle("on", aiTurn);
  }
  const strip = $("#phases");
  if(strip){
    const cur = PHASES.indexOf(s.phase);
    strip.innerHTML = "";
    PHASES.forEach((k,i)=>{
      const d = el("span", "ph"+(i===cur?" on":"")+(i<cur?" past":""),
        `<b>${PHASE_ABBR[k]}</b><i>${PHASE_AR[k]}</i>`);
      d.title = PHASE_AR[k];
      if(i>cur && (s.phase==="main1"||s.phase==="battle"||s.phase==="main2") && !s.players[s.active].isAI){
        d.addEventListener("click", async ()=>{
          let guard = 0;
          while(GS.st && PHASES.indexOf(GS.st.phase) < i && guard++ < 4 && canAdvancePhase()) await nextPhase();
        });
      }
      strip.appendChild(d);
    });
  }
  const tb = $("#turnbadge");
  if(tb) tb.textContent = s.active===0 ? "دورك" : "دور الخصم";
}

function renderHand(){
  const s = GS.st;
  const owner = (GS.mode==="2p") ? s.active : 0;
  const pl = s.players[owner];
  const zone = $("#hand");
  if(!zone) return;
  zone.innerHTML = "";
  if(!pl.hand.length){ zone.innerHTML = `<div class="handempty">لا كروت في اليد</div>`; return; }
  pl.hand.forEach((c,i)=>{
    const wrap = el("div","","");
    wrap.innerHTML = cardHTML(c,{});
    const card = wrap.firstElementChild;
    card.dataset.hand = i;
    if(owner===s.active && !s.over && !P(s.active).isAI) card.classList.add("act");
    if(UI.sel && UI.sel.kind==="hand" && UI.sel.idx===i) card.classList.add("sel");
    wireHandCard(card, i, pl, owner===s.active && !s.over && !P(s.active).isAI);
    zone.appendChild(card);
  });
}

H.showPlay = (card, label, faceDown, pl)=>{
  UI.lastPlayed = card || null;
  UI.lastPlayedFaceDown = !!faceDown;
  if(card && !faceDown) UI.paneCard = card;
  const box = $("#playpop");
  if(box){
    box.innerHTML = `<div class="popcard">${cardHTML(card,{faceDown:!!faceDown})}</div><div class="poplabel">${esc(label||"")}</div>`;
    box.classList.add("on");
    clearTimeout(UI.popTimer);
    UI.popTimer = setTimeout(()=>box.classList.remove("on"), 560);
  }
  renderPanes();
};

function renderPanes(){
  const cpv = $("#cpv"), cdesc = $("#cdesc"), list = $("#loglist");
  if(list){
    list.innerHTML = GS.st.log.map(l=>`<div class="${l.cls||""}">${esc(l.msg)}</div>`).join("");
  }
  const fh = $("#foehand");
  if(fh){
    const n = GS.st.players[1-GS.st.active].hand.length;
    fh.innerHTML = new Array(n).fill("<i></i>").join("");
  }
  const dock = $("#miniDock");
  if(dock){
    const dc = UI.paneCard || (UI.lastPlayed && !UI.lastPlayedFaceDown ? UI.lastPlayed : null);
    if(dc && !GS.st.over){
      dock.classList.add("on");
      dock.innerHTML = `<div class="mini">${cardHTML(dc,{})}</div><div class="cap">تفاصيل</div>`;
      dock.onclick = ()=>showZoom(dc);
    } else {
      dock.classList.remove("on");
    }
  }
  if(!cpv) return;
  const s = GS.st;
  let card = null;
  if(UI.sel){
    const pl = s.players[s.active];
    if(UI.sel.kind==="hand") card = pl.hand[UI.sel.idx]||null;
    else if(UI.sel.kind==="mon"){ const m = pl.monsters[UI.sel.zi]; card = (m && !m.faceDown) ? m.card : null; }
    else if(UI.sel.kind==="spl"){ const z = pl.spells[UI.sel.zi]; card = (z && !z.faceDown) ? z.card : null; }
  }
  if(card) UI.paneCard = card;
  const c = card || UI.paneCard;
  if(!c){
    cpv.innerHTML = "";
    cdesc.innerHTML = '<span style="color:var(--dim)">اضغط على أي كارت في يدك أو على الملعب لعرض تفاصيله هنا.</span>';
    return;
  }
  cpv.innerHTML = cardHTML(c,{});
  const meta = c.type==="monster"
    ? `مستوى ${c.lvl} · ${ATTR[c.attr]||""} · هجوم (هـ) ${c.atk} · دفاع (د) ${c.def}` + (c.lvl>4?`<br><span style="color:var(--gold)">يحتاج ${tributesNeeded(c.lvl)} تضحية</span>`:"")
    : (c.type==="spell" ? `تعليم · ${c.sub||""}` : "فخ");
  cdesc.innerHTML = `<b>${esc(c.n)}</b><br><br>${meta}<br><br>${esc(c.desc||"")}`;
}

function renderLog(){
  const box = $("#lastlog");
  if(!box) return;
  const last = GS.st.log[GS.st.log.length-1];
  if(!last){ box.textContent=""; return; }
  box.className = "lastlog " + (last.cls||"");
  box.textContent = last.msg;
}

function renderActions(){
  const s = GS.st;
  const bar = $("#actions");
  if(!bar) return;
  bar.innerHTML = "";
  if(s.over) return;
  const active = s.active;
  const pl = s.players[active];
  const humanTurn = !pl.isAI;
  if(!humanTurn){ setHint("الخصم يلعب..."); return; }

  const add = (label, fn, cls)=>{
    const b = el("button","act-btn "+(cls||""),label);
    b.addEventListener("click", fn);
    bar.appendChild(b);
  };

  if(UI.targetReq){
    add("إلغاء", ()=>resolveTarget(null), "ghost");
    return;
  }

  if(UI.tribute){
    const t = UI.tribute;
    const b = el("button","act-btn pri", `تضحية (${t.chosen.length}/${t.need})`);
    b.disabled = t.chosen.length!==t.need;
    b.addEventListener("click", ()=>confirmTribute());
    bar.appendChild(b);
    add("إلغاء", ()=>{ UI.tribute=null; UI.sel=null; render(); });
    return;
  }

  const sel = UI.sel;
  if(sel){
    const x = el("button","act-btn ghost","✕");
    x.title = "إلغاء التحديد";
    x.addEventListener("click", ()=>{ UI.sel=null; render(); });
    bar.appendChild(x);
  }
  if(!sel){
    if(canAdvancePhase()){
      const lbl = s.phase==="main1" ? "إلى مرحلة القتال" : (s.phase==="battle" ? "إلى الرئيسية ٢" : "إنهاء الدور");
      add(lbl, ()=>{ nextPhase().catch(showError); }, "pri");
    }
    return;
  }

  if(sel.kind==="hand"){
    const card = pl.hand[sel.idx];
    if(!card){ UI.sel=null; render(); return; }
    if(!isMainPhase()){ add("تفاصيل", ()=>showZoom(card)); return; }
    if(card.type==="monster"){
      const need = tributesNeeded(card.lvl);
      const canSum = canNormalSummon(pl);
      const b1 = el("button","act-btn pri","استدعاء");
      b1.disabled = !canSum || need>monsterCount(pl);
      b1.addEventListener("click", ()=>beginSummon(sel.idx,false));
      bar.appendChild(b1);
      const b2 = el("button","act-btn","وضع دفاع مقلوب");
      b2.disabled = !canSum || need>monsterCount(pl);
      b2.addEventListener("click", ()=>beginSummon(sel.idx,true));
      bar.appendChild(b2);
      if(need>0){
        const note = el("span","hint", `مستوى ${card.lvl}: يحتاج ${need} تضحية`);
        bar.appendChild(note);
      }
    } else if(card.type==="spell"){
      const b = el("button","act-btn pri","تفعيل");
      b.disabled = !canActivateFromHand(pl,card);
      b.addEventListener("click", ()=>doActivate(sel.idx));
      bar.appendChild(b);
      if(card.eff==="fieldAtk"||card.eff==="pump"){
        const b3 = el("button","act-btn","وضع مقلوب");
        b3.disabled = freeSpell(pl)<0;
        b3.addEventListener("click", ()=>doSet(sel.idx));
        bar.appendChild(b3);
      } else {
        const b3 = el("button","act-btn","وضع مقلوب");
        b3.disabled = freeSpell(pl)<0;
        b3.addEventListener("click", ()=>doSet(sel.idx));
        bar.appendChild(b3);
      }
    } else {
      const b = el("button","act-btn pri","وضع مقلوب");
      b.disabled = freeSpell(pl)<0;
      b.addEventListener("click", ()=>doSet(sel.idx));
      bar.appendChild(b);
    }
    add("تفاصيل", ()=>showZoom(card));
    return;
  }

  if(sel.kind==="mon"){
    const m = pl.monsters[sel.zi];
    if(!m){ UI.sel=null; render(); return; }
    if(s.phase==="battle" && canAttack(pl, sel.zi)){
      const b = el("button","act-btn pri","هجوم");
      b.addEventListener("click", ()=>beginAttack(sel.zi));
      bar.appendChild(b);
      if(monsterCount(s.players[1-s.active])===0){
        const b2 = el("button","act-btn","هجوم مباشر");
        b2.addEventListener("click", ()=>doAttack(sel.zi, null));
        bar.appendChild(b2);
      }
    }
    if(canChangePos(pl, sel.zi)){
      add(m.pos==="atk"?"تحويل إلى دفاع":"تحويل إلى هجوم", ()=>doChangePos(sel.zi));
    }
    add("تفاصيل", ()=>showZoom(m.card));
    return;
  }

  if(sel.kind==="spl"){
    const z = pl.spells[sel.zi];
    if(!z){ UI.sel=null; render(); return; }
    if(z.faceDown && z.card.type==="trap" && z.setTurn<GS.st.turn){
      add("تفعيل الفخ", ()=>doActivateSet(sel.zi), "pri");
    } else if(z.faceDown && z.card.type==="spell"){
      add("تفعيل", ()=>doActivateSet(sel.zi), "pri");
    }
    add("تفاصيل", ()=>showZoom(z.card));
    return;
  }
}

function render(){
  if(!GS.st) return;
  const prevSnap = UI._snap || null;
  fit();
  renderSide(0); renderSide(1);
  renderHUD(); renderHand(); renderActions(); renderLog(); renderPanes();
  markImgs();
  // علامات الأهداف
  if(UI.targetReq){
    UI.targetReq.cands.forEach(c=>{
      const side = c.plIdx===0?"me":"opp";
      const slot = document.querySelector(`.slot[data-side="${side}"][data-type="mon"][data-zi="${c.zi}"]`);
      if(slot) slot.classList.add("valid");
    });
  }
  const sNow = GS.st;
  if(!UI.targetReq && !UI.tribute && !UI.sel && !sNow.over && !sNow.players[sNow.active].isAI){
    const hints = {
      draw:"مرحلة السحب…", standby:"مرحلة الاستعداد…",
      main1:"المرحلة الرئيسية ١: استدعِ أو فعّل أو اسحب وحشاً للقتال",
      battle:"مرحلة القتال: اسحب وحشك نحو وحش الخصم للهجوم",
      main2:"المرحلة الرئيسية ٢: استدعِ أو فعّل، ثم أنهِ الدور",
      end:"مرحلة النهاية…"};
    setHint(hints[sNow.phase]||"");
  }
  if(UI.tribute){
    const side = (UI.tribute.side||0)===0 ? "me" : "opp";
    UI.tribute.chosen.forEach(zi=>{
      const slot = document.querySelector(`.slot[data-side="${side}"][data-type="mon"][data-zi="${zi}"]`);
      if(slot){ slot.classList.add("valid"); const c=slot.firstElementChild; if(c) c.classList.add("sel"); }
    });
    const pl = P(UI.tribute.side||0);
    pl.monsters.forEach((m,zi)=>{
      if(m && !UI.tribute.chosen.includes(zi)){
        const slot = document.querySelector(`.slot[data-side="${side}"][data-type="mon"][data-zi="${zi}"]`);
        if(slot) slot.classList.add("valid");
      }
    });
  }
  applyFx(prevSnap);
  UI._snap = snapState();
}

/* ---------- حركات الكروت (FX) ---------- */
function snapState(){
  const map = {};
  if(!GS.st) return map;
  GS.st.players.forEach((pl,pi)=>{
    pl.monsters.forEach((m,zi)=>{ if(m) map[pi+"m"+zi] = !!m.faceDown; });
    pl.spells.forEach((z,si)=>{ if(z) map[pi+"s"+si] = !!z.faceDown; });
  });
  return map;
}
function applyFx(prev){
  if(!prev) return;
  const cur = snapState();
  Object.keys(cur).forEach(k=>{
    const side = k[0]==="0" ? "me" : "opp";
    const type = k[1]==="m" ? "mon" : "spl";
    const zi = k.slice(2);
    const slot = document.querySelector(`.slot[data-side="${side}"][data-type="${type}"][data-zi="${zi}"]`);
    const cardEl = slot && slot.querySelector(".card");
    if(!cardEl) return;
    const was = prev[k];
    const now = cur[k];
    if(was === undefined){
      cardEl.classList.add("fx-fly");
      cardEl.addEventListener("animationend", ()=>cardEl.classList.remove("fx-fly"), {once:true});
    } else if(was !== now){
      cardEl.classList.add("fx-flip");
      cardEl.addEventListener("animationend", ()=>cardEl.classList.remove("fx-flip"), {once:true});
    }
  });
}
H.fxActivate = async (card, label)=>{
  H.showPlay(card, label, false, ME());
  const box = $("#playpop");
  if(box){ box.classList.remove("activating"); void box.offsetWidth; box.classList.add("activating"); }
  clearTimeout(UI.popTimer);
  await H.sleep(700);
  if(box) box.classList.remove("activating");
  UI.popTimer = setTimeout(()=>{ if(box) box.classList.remove("on"); }, 260);
};
H.fxResolve = async (card, pl)=>{
  const host = $("#duel");
  if(!host) return;
  const ring = el("div","fx-ring");
  host.appendChild(ring);
  setTimeout(()=>ring.remove(), 420);
  await H.sleep(280);
};
H.fxAttack = async (plIdx, zi, targetZi)=>{
  const side = plIdx===0 ? "me" : "opp";
  const c = document.querySelector(`.slot[data-side="${side}"][data-type="mon"][data-zi="${zi}"] .card`);
  if(c){ c.classList.remove("fx-lunge"); void c.offsetWidth; c.classList.add("fx-lunge");
         setTimeout(()=>c.classList.remove("fx-lunge"), 500); }
  await H.sleep(300);
  if(targetZi!==null && targetZi!==undefined){
    const t = document.querySelector(`.slot[data-side="${plIdx===0?"opp":"me"}"][data-type="mon"][data-zi="${targetZi}"] .card`);
    if(t){ t.classList.add("fx-hit"); setTimeout(()=>t.classList.remove("fx-hit"), 480); }
  }
  await H.sleep(110);
};

function setHint(t){
  const h = $("#hint");
  if(h) h.textContent = t||"";
}

/* ---------- أفعال اللاعب ---------- */
function onHandClick(i){
  const s = GS.st;
  if(!s || s.over || UI.targetReq) return;
  const owner = (GS.mode==="2p")? s.active : 0;
  const pl = s.players[owner];
  if(owner!==s.active || pl.isAI) { showZoom(pl.hand[i]); return; }
  UI.sel = (UI.sel && UI.sel.kind==="hand" && UI.sel.idx===i) ? null : {kind:"hand", idx:i};
  render();
}

function onSlotClick(side, type, zi){
  const s = GS.st;
  if(!s || s.over) return;
  const plIdx = side==="me"?0:1;

  // وضع اختيار هدف
  if(UI.targetReq){
    const ok = UI.targetReq.cands.some(c=>c.plIdx===plIdx && c.zi===zi && type==="mon");
    if(ok) resolveTarget({plIdx, zi});
    return;
  }
  // وضع التضحيات
  if(UI.tribute){
    if(plIdx!==(UI.tribute.side||0) || type!=="mon") return;
    const pl = P(UI.tribute.side||0);
    if(!pl.monsters[zi]) return;
    const at = UI.tribute.chosen.indexOf(zi);
    if(at>=0) UI.tribute.chosen.splice(at,1);
    else if(UI.tribute.chosen.length<UI.tribute.need) UI.tribute.chosen.push(zi);
    render();
    return;
  }

  if(type==="mon"){
    if(plIdx===s.active){
      const m = s.players[plIdx].monsters[zi];
      if(m){
        UI.sel = (UI.sel && UI.sel.kind==="mon" && UI.sel.zi===zi) ? null : {kind:"mon", zi};
        render(); return;
      }
    } else {
      // هدف هجوم
      if(UI.sel && UI.sel.kind==="mon" && s.phase==="battle"){
        const m = s.players[s.active].monsters[UI.sel.zi];
        if(m && canAttack(s.players[s.active], UI.sel.zi)){
          doAttack(UI.sel.zi, zi);
          return;
        }
      }
      const m2 = s.players[plIdx].monsters[zi];
      if(m2 && !m2.faceDown) showZoom(m2.card);
      return;
    }
  } else if(type==="spl"){
    if(plIdx===s.active){
      const z = s.players[plIdx].spells[zi];
      if(z){
        UI.sel = (UI.sel && UI.sel.kind==="spl" && UI.sel.zi===zi) ? null : {kind:"spl", zi};
        render(); return;
      }
    } else {
      const z = s.players[plIdx].spells[zi];
      if(z && !z.faceDown) showZoom(z.card);
    }
  }
}

function beginSummon(handIdx, asSet){
  const s = GS.st;
  const pl = P(s.active);
  const card = pl.hand[handIdx];
  const need = tributesNeeded(card.lvl);
  if(need>0){
    UI.tribute = {handIdx, need, chosen:[], asSet, side:s.active};
    setHint(`اختر ${need} وحش/وحوش لتضحي بها، ثم اضغط "تضحية"`);
    render();
  } else {
    const zi = freeZone(pl);
    if(zi<0){ setHint("لا توجد مساحة وحوش."); return; }
    finishSummon(handIdx, zi, [], asSet);
  }
}

async function finishSummon(handIdx, zi, tribs, asSet){
  const s = GS.st;
  const pl = P(s.active);
  UI.sel = null; UI.tribute = null;
  GS.busy = true;
  try{
    if(asSet) await setMonster(pl, handIdx, zi, tribs);
    else await summonMonster(pl, handIdx, zi, tribs);
  } finally { GS.busy = false; }
  render();
}

function confirmTribute(){
  const t = UI.tribute;
  if(!t || t.chosen.length!==t.need) return;
  const zi = freeZone(P(t.side!==undefined?t.side:0));
  if(zi<0){ setHint("لا توجد مساحة وحوش."); return; }
  finishSummon(t.handIdx, zi, t.chosen, t.asSet);
}

async function doSet(handIdx){
  const s = GS.st;
  const pl = P(s.active);
  const zi = freeSpell(pl);
  if(zi<0){ setHint("لا توجد مساحة تعاليم/فخاخ."); return; }
  UI.sel=null;
  await setSpellTrap(pl, handIdx, zi);
  render();
}

async function doActivate(handIdx){
  const s = GS.st;
  const pl = P(s.active);
  UI.sel=null;
  GS.busy = true;
  try{ await activateSpell(pl, handIdx, freeSpell(pl)); }
  finally { GS.busy=false; }
  render();
}

async function doActivateSet(zi){
  const pl = P(GS.st.active);
  UI.sel=null;
  await activateSet(pl, zi);
  render();
}

async function doChangePos(zi){
  await changePos(P(GS.st.active), zi);
  UI.sel=null;
  render();
}

function beginAttack(zi){
  const s = GS.st;
  const foe = s.players[1-s.active];
  if(monsterCount(foe)===0){ doAttack(zi, null); return; }
  setHint("اختر وحش الخصم الذي ستهاجمه");
  UI.targetReq = {cands:[], resolve:null};
  UI.targetReq.cands = foe.monsters.map((m,i)=>m?{plIdx:1-s.active, zi:i}:null).filter(Boolean);
  UI.targetReq.resolve = (v)=>{
    UI.targetReq = null;
    if(v) doAttack(zi, v.zi);
    else { UI.sel={kind:"mon",zi}; setHint(""); }
    render();
  };
  render();
}

async function doAttack(zi, ti){
  const s = GS.st;
  UI.targetReq = null;
  const atkPl = s.players[s.active];
  const defPl = s.players[1-s.active];
  const m = atkPl.monsters[zi];
  if(!m) return;
  UI.sel = null;
  GS.busy = true;
  try{ await declareAttack(zi, ti); }
  finally { GS.busy = false; }
  render();
}

async function goBattle(){
  const s = GS.st;
  s.phase = "battle";
  setHint("مرحلة القتال: اختر وحشاً ثم اضغط هجوم");
  render();
}

/* ---------- الاختيارات ---------- */
function askChoice(title, text, choices){
  return new Promise(res=>{
    const m = $("#modal");
    const sheet = m.querySelector(".sheet");
    sheet.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text||"")}</p><div class="choices"></div>`;
    const box = sheet.querySelector(".choices");
    let done = false;
    const finish = v=>{ if(done) return; done=true; m.classList.remove("on"); res(v); };
    choices.forEach(c=>{
      const d = el("div","choice", `${esc(c.label)}${c.sub?`<small>${esc(c.sub)}</small>`:""}`);
      d.addEventListener("click", ()=>{ beep("set"); finish(c.value); });
      box.appendChild(d);
    });
    if(!choices.some(c=>c.value===null)){
      const b = el("button","btn ghost","إلغاء");
      b.style.marginTop = "10px";
      b.addEventListener("click", ()=>finish(null));
      sheet.appendChild(b);
    }
    m.classList.add("on");
  });
}

function askConfirm(title, text){
  return new Promise(res=>{
    const m = $("#modal");
    const sheet = m.querySelector(".sheet");
    sheet.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p>
      <div class="row2"><button class="btn" id="yes">تأكيد</button>
      <button class="btn ghost" id="no">إلغاء</button></div>`;
    const done = v=>{ m.classList.remove("on"); res(v); };
    sheet.querySelector("#yes").addEventListener("click", ()=>done(true));
    sheet.querySelector("#no").addEventListener("click", ()=>done(false));
    m.classList.add("on");
  });
}

function resolveTarget(v){
  const r = UI.targetReq;
  UI.targetReq = null;
  if(r && r.resolve) r.resolve(v);
  else render();
}

function askTarget(msg, cands){
  return new Promise(res=>{
    UI.targetReq = {cands, resolve:(v)=>{
      UI.targetReq = null;
      res(v ? (cands.find(c=>c.plIdx===v.plIdx&&c.zi===v.zi) || null) : null);
      render();
    }};
    setHint(msg);
    render();
  });
}

/* ---------- عرض الكارت ---------- */
function showZoom(card){
  if(!card) return;
  const z = $("#zoom");
  z.querySelector(".big").innerHTML = cardHTML(card,{});
  const t = card.type==="monster"
    ? `مستوى ${card.lvl} · ${ATTR[card.attr]||""} · هجوم (هـ) ${card.atk} · دفاع (د) ${card.def}${card.lvl>4?` · يحتاج ${tributesNeeded(card.lvl)} تضحية`:""}`
    : (card.type==="spell"? "تعليم" : "فخ");
  z.querySelector(".desc").innerHTML = `<b style="color:var(--gold)">${esc(card.n)}</b><br>
    <span style="color:var(--dim);font-size:11px">${esc(card.e)}</span><br><br>
    ${esc(t)}<br><br>${esc(card.desc||"")}`;
  z.classList.add("on");
}

/* ---------- اللعب ---------- */

/* ---------- الحفظ: المجموعة والملكية والمباريات ---------- */
const STORE = {deck:"yugi_deck_v1", owned:"yugi_owned_v1", match:"yugi_match_v1"};
const DECK_MIN = 40, DECK_COPIES = 3, DECK_MAX = 60;
function loadStore(){
  try{
    const d = JSON.parse(localStorage.getItem(STORE.deck) || "[]");
    if(Array.isArray(d)) UI.deck = d;
    UI.owned = JSON.parse(localStorage.getItem(STORE.owned) || "null");
    const m = JSON.parse(localStorage.getItem(STORE.match) || "null");
    if(m && typeof m==="object") UI.match = m;
  }catch(e){}
  if(!Array.isArray(UI.deck)) UI.deck = [];
  if(!UI.match) UI.match = {w:0,l:0};
  if(!UI.owned || typeof UI.owned!=="object" || !Object.keys(UI.owned).length){
    UI.owned = {};
    Object.keys(ALL).forEach(id=>UI.owned[id]=1);
    saveOwned();
  }
  Object.keys(ALL).forEach(id=>{ if(typeof UI.owned[id]!=="number") UI.owned[id]=0; });
  UI.deck = UI.deck.filter(id=>ALL[id]);
}
function saveDeck(){ try{ localStorage.setItem(STORE.deck, JSON.stringify(UI.deck)); }catch(e){} }
function saveOwned(){ try{ localStorage.setItem(STORE.owned, JSON.stringify(UI.owned)); }catch(e){} }
function saveMatch(){ try{ localStorage.setItem(STORE.match, JSON.stringify(UI.match)); }catch(e){} }
function ownedOf(id){ return (UI.owned && UI.owned[id]) || 0; }
function grantCard(id){
  if(!id || !ALL[id] || ownedOf(id)>=DECK_COPIES) return null;
  UI.owned[id] = ownedOf(id)+1; saveOwned(); return id;
}
function randomCardId(){
  const ids = Object.keys(ALL).filter(id=>ownedOf(id)<DECK_COPIES);
  return ids.length ? ids[Math.floor(Math.random()*ids.length)] : null;
}
function awardCards(n){
  const got = [];
  for(let k=0;k<n;k++){ const id = grantCard(randomCardId()); if(!id) break; got.push(id); }
  return got;
}

/* ---------- إعلانات المرحلة + المبارز ---------- */
function annBox(){
  let b = document.getElementById("annBox");
  if(b) return b;
  b = document.createElement("div");
  b.id = "annBox";
  b.style.cssText = "position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:9999;" +
    "font-family:inherit;font-weight:800;letter-spacing:1px;text-align:center;white-space:nowrap;" +
    "font-size:clamp(22px,3.6vw,46px);color:#f9e8bd;opacity:0;transition:opacity .22s ease,scale .22s ease;scale:.97;" +
    "text-shadow:0 2px 18px rgba(227,189,114,.85),0 0 46px rgba(0,0,0,.95)";
  document.body.appendChild(b);
  return b;
}
H.announce = (text, kind)=>{
  if(!text) return;
  const b = annBox();
  b.textContent = text;
  b.style.color = (kind==="turn") ? "#c6ecff" : "#f9e8bd";
  b.style.opacity = "1";
  b.style.scale = "1";
  clearTimeout(UI.annTimer); clearTimeout(UI.annTimer2);
  UI.annTimer = setTimeout(()=>{ b.style.opacity = "0"; b.style.scale = ".98"; }, 950);
  UI.annTimer2 = setTimeout(()=>{ b.textContent = ""; }, 1400);
};
H.duelist = (line)=>{
  const box = $("#duelist");
  if(!box || !line) return;
  const t = box.querySelector(".dtext");
  if(t) t.textContent = line;
  box.classList.remove("on");
  void box.offsetWidth;
  box.classList.add("on");
  clearTimeout(UI.duelTimer);
  UI.duelTimer = setTimeout(()=>box.classList.remove("on"), 3600);
};

/* ---------- المجموعات (Sets) وبناء المجموعة ---------- */
const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function arDate(iso){ if(!iso) return ""; const p=iso.split("-").map(Number); return `${p[2]} ${MONTHS_AR[p[1]-1]} ${p[0]}`; }
function deckQty(id){ return UI.deck.filter(x=>x===id).length; }
function deckTotal(){ return UI.deck.length; }
function setSetHint(t){ const h=$("#set-hint"); if(h) h.textContent=t; }

function openSets(setId){
  UI.setView = setId || UI.setView || "vol1";
  if(!UI.deck || !UI.deck.length){ UI.deck = cardsOfSet(UI.setView).map(c=>c.id); saveDeck(); }
  $("#menu").classList.remove("on");
  $("#duel").classList.remove("on");
  $("#result").classList.remove("on");
  $("#sets").classList.add("on");
  renderSets();
}

function renderSets(){
  const s = setById(UI.setView);
  const cards = cardsOfSet(s.id);
  $("#set-name").textContent = (s.en && s.en!==s.n) ? `${s.n} · ${s.en}` : s.n;
  $("#set-meta").textContent = `${cards.length} كارت` + (s.date ? ` · صدرت في ${arDate(s.date)}` : "") + ` · ${s.desc}`;
  const tabs = $("#set-tabs"); tabs.innerHTML = "";
  SETS.forEach(st=>{
    const b = el("button","chip"+(st.id===s.id?" sel":""), `${esc(st.n)}<b>${cardsOfSet(st.id).length}</b>`);
    b.addEventListener("click", ()=>{ UI.setView = st.id; beep("set"); renderSets(); });
    tabs.appendChild(b);
  });
  const pool = $("#set-pool"); pool.innerHTML = "";
  cards.forEach(c=>{
    const cell = el("div","pcell");
    cell.innerHTML = cardHTML(c,{});
    const q = deckQty(c.id);
    const own = ownedOf(c.id);
    if(q) cell.classList.add("indeck");
    if(q>1) cell.appendChild(el("div","qty", String(q)));
    cell.appendChild(el("i","own", own ? String(own) : "0"));
    if(!own) cell.classList.add("noown");
    cell.addEventListener("click", ()=>addToDeck(c.id));
    cell.addEventListener("dblclick", (e)=>{ e.preventDefault(); removeFromDeck(c.id); });
    cell.addEventListener("contextmenu", (e)=>{ e.preventDefault(); removeFromDeck(c.id); });
    pool.appendChild(cell);
  });
  markImgs(pool);
  updateDeckBar();
}

function updateDeckBar(){
  const n = deckTotal();
  $("#set-count").textContent = n;
  $("#set-start").disabled = n < DECK_MIN;
  setSetHint(n < DECK_MIN
    ? `المجموعة لازم ${DECK_MIN} كارت على الأقل — ناقصك ${DECK_MIN-n}. اضغط على أي كارت لإضافته (٣ نسخ كحد أقصى).`
    : "المجموعة محفوظة تلقائياً · اضغط على أي كارت لإضافة نسخة، ضغطة مزدوجة لإزالة نسخة.");
}

function addToDeck(id){
  if(deckQty(id) >= DECK_COPIES){ setSetHint("٣ نسخ كحد أقصى من نفس الكارت."); beep("set"); return; }
  if(deckQty(id) >= ownedOf(id)){ setSetHint("مش عندك نسخة زيادة من الكارت ده — اكسب مبارزات تجيب نسخ."); beep("set"); return; }
  if(deckTotal() >= DECK_MAX){ setSetHint("٦٠ كارتاً هو الحد الأقصى للمجموعة."); beep("set"); return; }
  UI.deck.push(id); saveDeck(); beep("set"); renderSets();
}
function removeFromDeck(id){
  const i = UI.deck.lastIndexOf(id);
  if(i<0) return;
  UI.deck.splice(i,1); saveDeck(); beep("set"); renderSets();
}
function startFromSets(){
  if(deckTotal() < DECK_MIN) return;
  saveDeck();
  UI.customDeck = UI.deck.slice();
  UI.deckId = "custom";
  startGame();
}
function initSetsMenu(){
  const box = $("#set-chips");
  if(!box) return;
  SETS.forEach(st=>{
    const b = el("button","chip", `${esc(st.n)}<b>${cardsOfSet(st.id).length}</b>`);
    b.addEventListener("click", ()=>openSets(st.id));
    box.appendChild(b);
  });
  $("#set-back").addEventListener("click", ()=>{ $("#sets").classList.remove("on"); $("#menu").classList.add("on"); });
  $("#set-start").addEventListener("click", ()=>{ try{ startFromSets(); }catch(e){ showError(e); } });
}

function startGame(){
  const deckId = UI.deckId || "yugi";
  const foeDeckId = (deckId==="kaiba") ? "yugi" : "kaiba";
  const preset = DECKS.find(d=>d.id===deckId);
  const deckA = (deckId==="custom" && UI.customDeck && UI.customDeck.length) ? UI.customDeck.slice()
              : (preset ? preset.list.slice() : DECKS[0].list.slice());
  const deckB = DECKS.find(d=>d.id===foeDeckId).list;
  GS.mode = UI.mode || "ai";
  GS.diff = UI.diff || "normal";
  GS.speed = 1;
  newState(deckA, deckB, GS.mode, GS.diff);
  UI.sel=null; UI.targetReq=null; UI.tribute=null;
  $("#menu").classList.remove("on");
  $("#result").classList.remove("on");
  $("#sets").classList.remove("on");
  $("#duel").classList.add("on");
  requestAnimationFrame(()=>{ fit(); render(); setTimeout(()=>fit(),120); });
  beginTurn();
}

H.render = ()=>{ if($("#duel").classList.contains("on")) render(); };
H.log = ()=>renderLog();
H.hint = t=>setHint(t);
H.sfx = t=>beep(t);
H.askChoice = askChoice;
H.askTarget = askTarget;
H.floatLP = (pl, txt, color)=>{
  const idx = GS.st.players.indexOf(pl);
  const side = idx===0?"me":"opp";
  const hud = document.querySelector(`.hud[data-side="${side}"] .lpnum`);
  if(!hud) return;
  const f = el("div","float", txt);
  f.style.color = color;
  const r = hud.getBoundingClientRect();
  const host = $("#duel");
  f.style.left = (r.left - host.getBoundingClientRect().left) + "px";
  f.style.top = (r.top - host.getBoundingClientRect().top) + "px";
  host.appendChild(f);
  setTimeout(()=>f.remove(), 1000);
};
H.onGameOver = (winnerIdx, reason)=>{
  const win = GS.st.players[winnerIdx];
  const me = GS.st.players[0];
  const title = (GS.mode==="2p") ? `${win.name} فاز!` : (winnerIdx===0 ? "فزت!" : "خسرت");
  const sheet = $("#result .sheet");
  sheet.querySelector(".big").textContent = title;
  sheet.querySelector(".why").textContent = reason;
  sheet.querySelector(".det").innerHTML =
    `<div class="kv"><span>الدور</span><b>${GS.st.turn}</b></div>
     <div class="kv"><span>نقاط حياتك</span><b>${me.lp}</b></div>
     <div class="kv"><span>نقاط حياة الخصم</span><b>${GS.st.players[1].lp}</b></div>`;
  const rw = $("#reward");
  if(rw){
    if(winnerIdx===0){
      UI.match.w = (UI.match.w||0) + 1;
      const got = awardCards(1);
      let matchWin = false;
      if(UI.match.w >= 2){ got.push(...awardCards(3)); UI.match = {w:0,l:0}; matchWin = true; }
      saveMatch();
      rw.innerHTML = got.length
        ? `كسبت ${got.length} كارت: <b>${got.map(id=>esc(ALL[id].n)).join(" · ")}</b>` + (matchWin ? " — كسبت المباراة!" : "")
        : "كل الكروت معاك ٣ نسخ بالفعل.";
    } else {
      UI.match.l = (UI.match.l||0) + 1;
      if(UI.match.l >= 2) UI.match = {w:0,l:0};
      saveMatch();
      rw.innerHTML = "مفيش كارت المرة دي — جرّب تاني.";
    }
  }
  $("#result").classList.add("on");
};

/* ---------- تشغيل الواجهة ---------- */
function initMenu(){
  loadStore();
  const deckBox = $("#deck-opts");
  DECKS.forEach((d,i)=>{
    const o = el("div","opt"+(i===0?" sel":""), `<div class="t">${d.name}</div><div class="d">${d.desc}</div>`);
    o.dataset.id = d.id;
    o.addEventListener("click", ()=>{
      UI.deckId = d.id;
      $$("#deck-opts .opt").forEach(x=>x.classList.remove("sel"));
      o.classList.add("sel");
      beep("set");
    });
    deckBox.appendChild(o);
  });
  if(UI.deck && UI.deck.length >= DECK_MIN){
    const o = el("div","opt", `<div class="t">مجموعتي المحفوظة</div><div class="d">${UI.deck.length} كارت — اللي بنيته بنفسك</div>`);
    o.dataset.id = "custom";
    o.addEventListener("click", ()=>{
      UI.deckId = "custom";
      $$("#deck-opts .opt").forEach(x=>x.classList.remove("sel"));
      o.classList.add("sel");
      beep("set");
    });
    deckBox.appendChild(o);
  }
  UI.deckId = DECKS[0].id;

  const modeBox = $("#mode-opts");
  [["ai","ضد الكمبيوتر","العب ضد خصم آلي بثلاث مستويات"],
   ["2p","لاعبان","دور بدور على نفس الجهاز"]].forEach(([id,t,d],i)=>{
    const o = el("div","opt"+(i===0?" sel":""), `<div class="t">${t}</div><div class="d">${d}</div>`);
    o.addEventListener("click", ()=>{
      UI.mode = id;
      $$("#mode-opts .opt").forEach(x=>x.classList.remove("sel"));
      o.classList.add("sel");
      $("#diff-wrap").style.display = id==="ai" ? "" : "none";
      beep("set");
    });
    modeBox.appendChild(o);
  });
  UI.mode = "ai";

  const diffBox = $("#diff-opts");
  [["easy","سهل","خصم يلعب ببطء وأخطاء"],
   ["normal","متوسط","خصم منطقي"],
   ["hard","صعب","خصم يستغل كل فرصة"]].forEach(([id,t,d],i)=>{
    const o = el("div","opt"+(i===1?" sel":""), `<div class="t">${t}</div><div class="d">${d}</div>`);
    o.addEventListener("click", ()=>{
      UI.diff = id;
      $$("#diff-opts .opt").forEach(x=>x.classList.remove("sel"));
      o.classList.add("sel");
      beep("set");
    });
    diffBox.appendChild(o);
  });
  UI.diff = "normal";
  initSetsMenu();

  $("#start").addEventListener("click", ()=>{ try{ startGame(); }catch(e){ showError(e); } });
  $("#help-btn").addEventListener("click", ()=>$("#help").classList.add("on"));
  $("#help-close").addEventListener("click", ()=>$("#help").classList.remove("on"));
  $("#duel-help").addEventListener("click", ()=>$("#help").classList.add("on"));
  $("#again").addEventListener("click", ()=>{
    $("#result").classList.remove("on");
    $("#duel").classList.remove("on");
    $("#menu").classList.add("on");
  });
  $("#fs").addEventListener("click", toggleFS);
  const lb = $("#log-btn");
  if(lb) lb.addEventListener("click", ()=>$("#logpane").classList.toggle("on"));
  const ob = $("#onbtn");
  if(ob) ob.addEventListener("click", ()=>{
    const pn = $("#logpane");
    pn.classList.toggle("on");
    ob.classList.toggle("on", pn.classList.contains("on"));
  });
  $("#snd").addEventListener("click", ()=>{
    UI.sound = !UI.sound;
    $("#snd").textContent = UI.sound ? "🔊" : "🔇";
  });
  $("#zoom").addEventListener("pointerdown", ()=>$("#zoom").classList.remove("on"));
  $("#menu-btn").addEventListener("click", ()=>{
    $("#duel").classList.remove("on");
    $("#menu").classList.add("on");
    $("#result").classList.remove("on");
  });
}

if("serviceWorker" in navigator && location.protocol.startsWith("http")){
  window.addEventListener("load", ()=>{ navigator.serviceWorker.register("./sw.js").catch(()=>{}); });
}

function toggleFS(){
  const d = document.documentElement;
  if(!document.fullscreenElement){
    (d.requestFullscreen||d.webkitRequestFullscreen||function(){}).call(d).catch(()=>{});
  } else {
    (document.exitFullscreen||document.webkitExitFullscreen||function(){}).call(document);
  }
}

function initBoard(){
  // كل خانة بحجم كارت واحد: ٧ أعمدة × صفّين لكل لاعب
  // الأعمدة ١..٥ = خمسة أعمدة الوحوش فوق أعمدة التعليم والفخ نفسها
  // العمود ٦ = المجموعة/المقبرة، العمود ٧ = الدمج/الميدان
  const mkSlot = (side, type, zi, col, row, cls, label)=>{
    const d = el("div", "slot " + cls);
    d.dataset.side = side; d.dataset.type = type; d.dataset.zi = zi;
    d.dataset.label = label;
    d.style.gridColumn = String(col); d.style.gridRow = String(row);
    return d;
  };
  const mkPile = (side, kind, col, row, label, cls)=>{
    const d = el("div", "pile" + (cls ? " " + cls : ""));
    d.dataset.side = side; d.dataset.pile = kind;
    d.style.gridColumn = String(col); d.style.gridRow = String(row);
    d.innerHTML = label + '<span class="n">0</span>';
    return d;
  };
  const build = (side, half)=>{
    const plIdx = side==="me" ? 0 : 1;
    const inner = side==="me" ? 1 : 2;   // الصف المواجه لخط المنتصف
    const outer = side==="me" ? 2 : 1;   // الصف البعيد
    for(let i=0;i<5;i++){
      const m = mkSlot(side, "mon", i, i+2, inner, "mon", "وحش");
      wireMonsterSlot(m, plIdx, i);
      half.appendChild(m);

      const sp = mkSlot(side, "spl", i, i+2, outer, "spl", "تعليم وفخ");
      sp.addEventListener("click", ()=>onSlotClick(side,"spl",i));
      attachLongPress(sp, ()=>{
        if(!GS.st) return null;
        const z = GS.st.players[plIdx].spells[i];
        if(!z) return null;
        if(z.faceDown) return plIdx===0 ? z.card : null;
        return z.card;
      });
      half.appendChild(sp);
    }
    // اليمين: المجموعة والمقبرة — اليسار: الميدان والدمج (متبادلان)
    half.appendChild(mkPile(side, "deck", 7, inner, "مجموعة"));
    half.appendChild(mkPile(side, "gy", 7, outer, "مقبرة", "gy"));
    half.appendChild(mkPile(side, "extra", 1, outer, "إضافي", "extra"));

    const f = mkSlot(side, "fs", 0, 1, inner, "fs", "ميدان");
    f.addEventListener("click", ()=>{
      const pl = GS.st.players[plIdx];
      if(pl.field) showZoom(pl.field.card);
    });
    half.appendChild(f);
  };
  build("opp", $(".half.opp"));
  build("me", $(".half.me"));
}

function showError(e){
  console.error(e);
  setHint("حدث خطأ غير متوقع — اضغط ☰ ثم ابدأ من جديد");
}

document.addEventListener("mouseover", (e)=>{
  const t = e.target && e.target.closest ? e.target.closest(".card[data-cid]") : null;
  if(!t || !GS.st) return;
  const card = ALL[t.dataset.cid];
  if(card && UI.paneCard !== card){ UI.paneCard = card; renderPanes(); }
});
document.addEventListener("DOMContentLoaded", ()=>{
  initMenu();
  initBoard();
  fit();
  window.addEventListener("resize", ()=>{ fit(); render(); });
  window.addEventListener("orientationchange", ()=>setTimeout(()=>{ fit(); render(); },250));
  document.addEventListener("fullscreenchange", ()=>setTimeout(()=>{ fit(); render(); },200));
  // منع تكبير الدبل تاتش
  let lastTap = 0;
  document.addEventListener("touchend", e=>{
    const now = Date.now();
    if(now-lastTap < 300 && e.target.closest(".card")) e.preventDefault();
    lastTap = now;
  }, {passive:false});
});
