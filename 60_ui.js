/* ================= الواجهة ================= */
const $ = s=>document.querySelector(s);
const $$ = s=>Array.from(document.querySelectorAll(s));
const el = (t,c,h)=>{ const d=document.createElement(t); if(c)d.className=c; if(h!==undefined)d.innerHTML=h; return d; };
const esc = s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));

const UI = { sel:null, targetReq:null, tribute:null, zoomCard:null, sound:true, handSetUid:null, dragActive:false };
/* v37: تخطيط المسرح (1280×720 متمركز) للديسكتوب وللموبايل بالعرض — البورتريه اتشال */
const STAGEQ = "(min-width:901px), (max-width:900px) and (orientation:landscape)";
/* v47: نوع الإدخال من الوسائط نفسها — جهاز من غير hover = شارة على الكارت، وفيه hover = لافتة على الماوس */
let TOUCH_MODE = !!(window.matchMedia && window.matchMedia("(hover:none)").matches);
/* v47: أول لمسة على جهاز فيه ماوس تحوّله تاتش مؤقتاً، وأول حركة ماوس ترجّعه */
document.addEventListener("pointerdown", e=>{ if(e.pointerType) setTouchMode(e.pointerType!=="mouse"); }, true);
document.addEventListener("pointermove", e=>{ if(e.pointerType==="mouse") setTouchMode(false); }, true);
function setTouchMode(v){
  if(TOUCH_MODE === v) return;
  TOUCH_MODE = v;
  if(GS.st) renderHand();
}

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
      cutin:  {f:300, f2:640, d:.26, g:.055, w:"triangle"},
    }[type] || {f:400,f2:400,d:.08,g:.03,w:"sine"};
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = cfg.w; o.frequency.setValueAtTime(cfg.f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(40,cfg.f2), t+cfg.d);
    g.gain.setValueAtTime(cfg.g, t);
    g.gain.exponentialRampToValueAtTime(.0001, t+cfg.d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+cfg.d+.02);
  }catch(e){}
}

/* ---------- الموسيقى (مولّدة بالكود — مفيش ملفات صوت) ---------- */
const MUS = { on:false, mood:"calm", step:0, next:0, timer:null, bus:null, notes:0, ducked:false };
function acCtx(){
  if(!AC) AC = new (window.AudioContext||window.webkitAudioContext)();
  if(AC.state==="suspended"){ try{ AC.resume(); }catch(e){} }
  return AC;
}
function musBus(){
  if(!MUS.bus){ const ac = acCtx(); MUS.bus = ac.createGain(); MUS.bus.gain.value = .5; MUS.bus.connect(ac.destination); }
  return MUS.bus;
}
function mtof(m){ return 440*Math.pow(2,(m-69)/12); }
function tone(freq, t, dur, vol, type, dest){
  const ac = AC; if(!ac) return;
  try{
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type||"sine"; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol), t+.025);
    g.gain.exponentialRampToValueAtTime(.0001, t+dur);
    o.connect(g); g.connect(dest || musBus());
    o.start(t); o.stop(t+dur+.06);
    MUS.notes++;
  }catch(e){}
}
const MUS_BARS = [45,41,48,43];          /* Am - F - C - G */
const MUS_ARP  = [0,7,12,7,3,10,15,10];
function musSchedule(){
  const ac = AC; if(!ac || !MUS.on) return;
  const spb = 60/(MUS.mood==="tense"?112:74);
  const eighth = spb/2;
  let guard = 0;
  while(MUS.next < ac.currentTime + .30 && guard++ < 64){
    const t = MUS.next;
    const s = MUS.step % 32, bar = Math.floor(s/8), beat = s%8;
    const root = MUS_BARS[bar];
    if(beat===0 || beat===4) tone(mtof(root-12), t, spb*1.15, .10, "triangle");
    const note = root + MUS_ARP[beat];
    tone(mtof(note), t, eighth*.92, MUS.mood==="tense"?.052:.038, "sine");
    if(MUS.mood==="tense" && beat%2===0) tone(mtof(note+1), t, eighth*.45, .016, "square");
    MUS.step++; MUS.next += eighth;
  }
}
function musStart(){
  if(!UI.sound) return;
  const ac = acCtx(); musBus();
  MUS.on = true; MUS.mood = "calm"; MUS.step = 0; MUS.next = ac.currentTime + .08;
  try{ MUS.bus.gain.setTargetAtTime(MUS.ducked?.13:.5, ac.currentTime, .05); }catch(e){}
  if(!MUS.timer) MUS.timer = setInterval(musSchedule, 90);
  musSchedule();
}
function musStop(){
  MUS.on = false;
  if(MUS.timer){ clearInterval(MUS.timer); MUS.timer = null; }
}
function musMood(m){ if(MUS.mood!==m){ MUS.mood = m; MUS.step = 0; if(AC) MUS.next = AC.currentTime + .05; } }
function musDuck(on){
  if(!MUS.bus || !AC) return;
  MUS.ducked = !!on;
  try{ MUS.bus.gain.setTargetAtTime(on?.13:.5, AC.currentTime, .08); }catch(e){}
}
function musSting(kind){
  const ac = acCtx();
  const t0 = ac.currentTime + .05;
  const seq = kind==="victory" ? [[57,0],[60,.12],[64,.24],[69,.36],[72,.5]]
                               : [[57,0],[53,.14],[50,.28],[45,.44]];
  seq.forEach(p=>{
    tone(mtof(p[0]), t0+p[1], .5, .11, "triangle", ac.destination);
    tone(mtof(p[0]-12), t0+p[1], .45, .05, "sine", ac.destination);
  });
}
function musReact(){
  const s = GS.st; if(!s || s.over || !MUS.on) return;
  const a = s.players[0].lp, b = s.players[1].lp;
  musMood((a<2000 || b<2000 || Math.abs(a-b)>=3000) ? "tense" : "calm");
}

/* ---------- الكارت ---------- */
/* v49: صور الكروت اللي المستخدم عملها بنفسه */
const FINE_POINTER = (typeof matchMedia==="function") ? matchMedia("(hover:hover) and (pointer:fine)").matches : false;
const ARTV2 = {v103:1, v102:1, m05:1, m01:1, v101:1};
function cardHTML(card, o){
  o = o||{};
  const down = o.faceDown;
  const cls = "card " + (card.type==="monster"?"mon":card.type) + (down?" down":"") + (ARTV2[card.id]?" artwin":"") + (o.extra||"");
  if(down) return `<div class="${cls}"><div class="back"></div></div>`;
  const a = o.atk!==undefined?o.atk:card.atk;
  const d = o.def!==undefined?o.def:card.def;
  const isMon = card.type==="monster";
  const lvl = isMon ? `<div class="lvl">${Array.from({length:Math.min(card.lvl,12)},()=>"<i></i>").join("")}</div>` : "";
  const typeLine = isMon
    ? `<div class="type">[${ATTR[card.attr]||""} / ${FAM_AR[card.fam]||card.fam||""}]</div>`
    : `<div class="type">[${esc(card.sub||"")}]</div>`;
  const stats = isMon
    ? `<div class="stats"><b class="a">${a}</b><b class="d">${d}</b></div>`
    : `<div class="stats"><b class="t">${esc(card.sub||"")}</b></div>`;
  const buff = (o.buff? `<div class="buff">${o.buff}</div>`:"");
  return `<div class="${cls}" data-cid="${card.id}">
    <img class="face" alt="" src="cards/${isMon?"m02":card.id}.png" onerror="if(this.dataset.f!=='1'){this.dataset.f='1';this.src='cards/m02.png'}">
    <div class="art"><img class="pic" alt="" src="cards/${card.id}${ARTV2[card.id]?"-v2":""}.png" onload="this.closest('.card').classList.add('hasimg')" onerror="if(!this.dataset.f){this.dataset.f=1;this.src='${card.id}.png';}else{this.remove();}"><div class="scrim"></div><div class="name"><span>${esc(card.n)}</span></div></div>
    ${lvl}${typeLine}${stats}${buff}</div>`;
}

/* الصور المحفوظة في الكاش بتتحمّل فوراً من غير حدث load → نتأكد إن كلاس الصورة الكاملة اتحط */

/* ===== v55: تركيب وش الكارت — ستايل داخلي بأهمية عالية، بيغلب أي قاعدة قديمة ===== */
function composeCards(root){
  const S=(el,o)=>{ if(!el) return; for(const k in o) el.style.setProperty(k,o[k],"important"); };
  (root||document).querySelectorAll(".card").forEach(c=>{
    S(c,{position:"relative",display:"block",overflow:"hidden","container-type":"size",border:"0",padding:"0","box-sizing":"border-box"});
    const q=(sel)=>c.querySelector(":scope>"+sel);
    S(q(".face"),{position:"absolute",left:"0",top:"0",width:"100%",height:"100%","object-fit":"fill","z-index":"0",display:"block"});
    const art=q(".art");
    S(art,{position:"absolute",left:"3.5%",top:"2%",width:"93.68%",height:"64.33%",right:"auto",bottom:"auto",
           overflow:"hidden","z-index":"1","min-height":"0"});
    if(art){
      S(art.querySelector(".pic"),{position:"absolute",left:"0",top:"0",width:"100%",height:"100%","object-fit":"cover","z-index":"1"});
      S(art.querySelector(".scrim"),{position:"absolute",left:"0",right:"0",bottom:"0",height:"42%","z-index":"2",
        background:"linear-gradient(to top,rgba(8,6,2,.8),rgba(8,6,2,0))","pointer-events":"none"});
      S(art.querySelector(".name"),{position:"absolute",left:"0",right:"0",bottom:"9%",top:"auto",display:"block",
        height:"auto","max-height":"none","min-height":"0",padding:"0 2%",margin:"0",background:"transparent",
        border:"0",color:"#FDF3D8","text-align":"center","font-weight":"700","line-height":"1.05",
        "font-size":"3.4cqh","text-shadow":"0 0 1px rgba(0,0,0,.92),0 1px 2px rgba(0,0,0,.92)","z-index":"3",
        overflow:"hidden"});
      const sp=art.querySelector(".name span");
      if(sp) S(sp,{display:"block",overflow:"hidden","text-overflow":"ellipsis","white-space":"nowrap"});
    }
    const lvl=q(".lvl");
    S(lvl,{position:"absolute",left:"0",right:"0",top:"63.4%",bottom:"auto",height:"9.7%","max-height":"none",
      "min-height":"0",display:"flex","flex-direction":"row","align-items":"center","justify-content":"center",
      gap:".35%",padding:"0",background:"linear-gradient(180deg,#a06c2f,#8a5a26)",border:"0","z-index":"2",overflow:"hidden"});
    if(lvl) lvl.querySelectorAll("i").forEach(i=>S(i,{width:"auto",height:"3.6cqh","aspect-ratio":"1/1",
      "border-radius":"50%",background:"radial-gradient(circle at 35% 30%,#ffd76a,#c8901a 65%,#6d4a05)",
      "box-shadow":"0 0 2px rgba(0,0,0,.55)","min-width":"0"}));
    S(q(".type"),{position:"absolute",left:"6.02%",right:"6.21%",top:"73.9%",bottom:"auto",height:"auto",
      "font-size":"2.2cqh",color:"#3a2a08","font-weight":"700","text-align":"center",background:"#F9F2B8",border:"0",padding:"0 2%",
      "z-index":"2",overflow:"hidden","white-space":"nowrap","text-overflow":"ellipsis"});
    const st=q(".stats");
    S(st,{position:"absolute",left:"0",right:"0",top:"82%",bottom:"auto",height:"10.2%",display:"block",
      background:"transparent",border:"0",padding:"0","z-index":"2",overflow:"visible"});
    if(st){
      S(st.querySelector("b.a"),{position:"absolute",left:"10.87%",top:"0",width:"35.05%",height:"100%",display:"flex",
        "align-items":"center","justify-content":"center","font-size":"2.15cqh","font-weight":"800",color:"#241705","letter-spacing":"0",background:"#F0E6A6","border-radius":"2px"});
      S(st.querySelector("b.d"),{position:"absolute",left:"54.47%",top:"0",width:"35.04%",height:"100%",display:"flex",
        "align-items":"center","justify-content":"center","font-size":"2.15cqh","font-weight":"800",color:"#241705","letter-spacing":"0",background:"#F0E6A6","border-radius":"2px"});
      S(st.querySelector("b.t"),{position:"absolute",left:"6%",right:"6%",top:"0",height:"100%",display:"flex",
        "align-items":"center","justify-content":"center","font-size":"2.15cqh","font-weight":"700",color:"#241705"});
    }
  });
}
function markImgs(root){
  composeCards(root);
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
    if(!canPlaceMonster(pl, card)) return out;
    const needD = tributesNeeded(card.lvl);
    pl.monsters.forEach((m,i)=>{ if(needD>0 || !m) out.push({side:"me", type:"mon", zi:i}); });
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
    UI.dragActive = true; calloutHide();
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
    UI.dragActive = false;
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
    if(ev && ev.button!==undefined && ev.button>0) return;
    clearTimeout(timer);
    if(dragging){ dragging=false; endDrag(ev); done=true; }
    else if(!done && interactive){ onHandClick(idx); done=true; }
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
  el.addEventListener("pointerdown", ev=>{
    if(ev.button!==undefined && ev.button>0) return;   // الزر الأيمن بيبدّل الفعل بس، مش بينفّذه
    onDown(ev);
    window.addEventListener("pointermove", onMove, {passive:false});
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  el.addEventListener("contextmenu", ev=>{
    ev.preventDefault(); ev.stopPropagation();
    if(done || !interactive) return;
    const card = pl.hand[idx];
    if(!card) return;
    UI.handSetUid = (UI.handSetUid===card.uid) ? null : card.uid;
    const t = handLabel(card, idx, pl);
    const lab = el.querySelector(".hlab");
    if(lab){ lab.textContent = t; lab.classList.toggle("set", t==="مقلوب"); }
    const co = document.getElementById("actCallout");
    if(co && co.classList.contains("on")) calloutSet(t);
    setHint(`الفعل: ${t} — اضغط الكارت لتنفيذه`);
    if(typeof setCardCursor === "function") setCardCursor(el, cardCursorState(el));
    if(typeof refreshCurTip === "function") refreshCurTip();
  });
  el.addEventListener("dblclick", ev=>{ ev.preventDefault(); if(interactive) showZoom(pl.hand[idx]); });
}

/* ---------- النقر على وحش: اختيار ثم نقر الهدف ---------- */
function wireMonsterSlot(slot, plIdx, zi){
  let timer=null, done=false;
  const side = plIdx===0 ? "me" : "opp";
  const onDown = ev=>{
    if(ev.button!==undefined && ev.button>0) return;
    done=false;
    clearTimeout(timer);
    timer = setTimeout(()=>{
      const m = GS.st && GS.st.players[plIdx].monsters[zi];
      if(m && (!m.faceDown || plIdx===GS.st.active)){
        done=true; UI.suppressClick=true;
        setTimeout(()=>{UI.suppressClick=false;},700);
        showZoom(m.card);
      }
    }, 430);
  };
  const onUp = ()=>{
    clearTimeout(timer);
    const wasDone = done;
    done=true;
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if(!wasDone) onSlotClick(side, "mon", zi);
  };
  slot.addEventListener("pointerdown", ev=>{
    onDown(ev);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  slot.addEventListener("contextmenu", ev=>{
    // على كارت: مفيش قائمة. على أرض فاضية: القائمة العادية بتاعة الملعب
    if(slot.querySelector(".card")){ ev.preventDefault(); ev.stopPropagation(); }
  });
}

/* ---------- أيقونة السيف ---------- */
function swordIcon(){
  const d = el("div","sword");
  d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'
    + '<path d="M20.6 3.4 9.1 14.9l-1.9-1.9L18.7 1.5z" fill="#e4ecf7" stroke="#93a7bf" stroke-width=".9" stroke-linejoin="round"/>'
    + '<path d="M6.1 13.2l4.7 4.7-1.5 1.5-4.7-4.7z" fill="#e9c887" stroke="#a9812f" stroke-width=".7" stroke-linejoin="round"/>'
    + '<path d="M5.2 19.1 2.4 21.9l-.8-.8 2.8-2.8z" fill="#c99f52" stroke="#8a6822" stroke-width=".7" stroke-linejoin="round"/>'
    + '<circle cx="4.4" cy="20.4" r="1.5" fill="#e9c887" stroke="#8a6822" stroke-width=".7"/>'
    + '</svg>';
  return d;
}

/* ---------- قائمة الزر الأيمن على أرض الملعب ---------- */
function closeFieldMenu(){
  const b = $("#fieldmenu");
  if(b) b.classList.remove("on");
}
async function endTurnFromMenu(){
  const s = GS.st; if(!s) return;
  const t0 = s.turn; let g = 0;
  try{ while(GS.st && GS.st.turn===t0 && canAdvancePhase() && g++<8) await nextPhase(); }
  catch(e){ showError(e); }
}
function openFieldMenu(x, y){
  const box = $("#fieldmenu");
  const s = GS.st;
  if(!box || !s || s.over) return;
  const mine = s.active===0 && !s.players[0].isAI;
  const lbl = s.phase==="main1" ? "تغيير المرحلة ← القتال"
            : s.phase==="battle" ? "تغيير المرحلة ← الرئيسية ٢"
            : s.phase==="main2" ? "إنهاء الدور"
            : "المرحلة التالية";
  const items = [
    {t:lbl, on:mine && canAdvancePhase(), f:()=>nextPhase().catch(showError)},
    {t:"إنهاء الدور", on:mine && canAdvancePhase(), f:()=>endTurnFromMenu()},
    {sep:true},
    {t:"مقبرتي", on:true, f:()=>showPile(0,"gy")},
    {t:"مقبرة الخصم", on:true, f:()=>showPile(1,"gy")},
    {t:"مجموعتي (العدد)", on:true, f:()=>showPile(0,"deck")},
    {sep:true},
    {t:"استسلام", on:mine && !s.over, f:async ()=>{
        if(await askConfirm("استسلام","تسليم المباراة للخصم؟")){
          try{ await endGame(1, "استسلام"); }catch(e){ showError(e); }
        }
      }}
  ];
  box.innerHTML = "";
  items.forEach(it=>{
    if(it.sep){ box.appendChild(el("div","sep")); return; }
    const b = el("button","", esc(it.t));
    if(!it.on) b.disabled = true;
    b.addEventListener("click", ()=>{ closeFieldMenu(); it.f(); });
    box.appendChild(b);
  });
  box.classList.add("on");
  const bw = box.offsetWidth || 168, bh = box.offsetHeight || 210;
  const lx = Math.max(6, Math.min(x, window.innerWidth - bw - 8));
  const ly = Math.max(6, Math.min(y, window.innerHeight - bh - 8));
  box.style.left = lx+"px"; box.style.top = ly+"px";
}

/* ---------- عرض المقبرة / المجموعة ---------- */
function showPile(plIdx, kind){
  const s = GS.st; if(!s) return;
  const pl = s.players[plIdx];
  const cards = kind==="gy" ? pl.gy.slice().reverse() : pl.deck.slice();
  const who = plIdx===0 ? "أنت" : "الخصم";
  const title = who + " · " + (kind==="gy" ? "المقبرة" : "المجموعة");
  const m = $("#modal");
  const sheet = m.querySelector(".sheet");
  if(!cards.length){
    sheet.innerHTML = `<h2>${esc(title)}</h2><p style="color:var(--dim)">فاضية.</p>
      <div class="row2"><button class="btn" id="pileclose">تمام</button></div>`;
  } else if(kind==="deck"){
    sheet.innerHTML = `<h2>${esc(title)}</h2><p style="color:var(--dim)">${cards.length} كارت (مقلوبة).</p>
      <div class="row2"><button class="btn" id="pileclose">تمام</button></div>`;
  } else {
    sheet.innerHTML = `<h2>${esc(title)}</h2>
      <div class="pilegrid">${cards.map(c=>`<div class="pcell2">${cardHTML(c,{})}</div>`).join("")}</div>
      <div class="row2"><button class="btn" id="pileclose">تمام</button></div>`;
  }
  const cl = sheet.querySelector("#pileclose");
  if(cl) cl.addEventListener("click", ()=>m.classList.remove("on"));
  sheet.querySelectorAll(".pcell2").forEach((cell,i)=>{
    cell.addEventListener("click", ()=>{ m.classList.remove("on"); showZoom(cards[i]); });
  });
  markImgs(sheet);
  m.classList.add("on");
}

/* ---------- مقاس الشاشة ---------- */
let FITKEY = "";
function fit(force){
  const arena = $(".arena");
  if(!arena) return;
  /* v39: المقاس بيتحسب مرة واحدة لكل (شاشة + عدد كروت اليد) — مش مع كل مرحلة */
  const stF = GS.st;
  const nF = (stF && stF.players && stF.players[0] && stF.players[0].hand.length) || 5;
  const keyF = window.innerWidth+"x"+window.innerHeight+"x"+nF+"x"+(window.matchMedia(STAGEQ).matches?"w":"n");
  if(!force && keyF === FITKEY) return;
  FITKEY = keyF;
  const bd = $(".board");
  const wideQ = window.matchMedia(STAGEQ).matches;
  const root = document.documentElement;
  if(wideQ){
    // v30: الديسكتوب كله محسوب من مرجع 1280×720 → الملعب 623×504 وخمس أعمدة بعرضه
    const k = Math.min(window.innerWidth/1280, window.innerHeight/720);
    const gap = Math.max(3, Math.round(3.2*k));
    root.style.setProperty("--gap", gap+"px");
    root.style.setProperty("--cw", Math.max(20,(615*k - 4*gap)/5)+"px");
    root.style.setProperty("--zh", Math.max(18,(472*k - 4*gap)/4)+"px");
    root.style.setProperty("--hcw", (140*k)+"px");
    root.style.setProperty("--hn", String((GS.st && GS.st.players && GS.st.players[0] && GS.st.players[0].hand.length) || 5));
    return;
  }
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
  const handW = (hz ? hz.clientWidth : W) - 8 - (wideQ ? 0 : 36);    // مساحة لدوران أطراف المروحة على الموبايل
  const nHand = (GS.st && GS.st.players && GS.st.players[0] && GS.st.players[0].hand.length) || 5;
  const need = 0.45 + 0.55*Math.max(1, nHand);                 // عرض المروحة بوحدات الكارت
  const hcw = wideQ ? Math.min(handW/need, window.innerWidth*0.093, 168) : Math.min(handW/need, 170);
  root.style.setProperty("--hcw", hcw+"px");
  const midH = 24;
  const wide = window.matchMedia(STAGEQ).matches;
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
      if(!m.faceDown && m.pos==="atk") slot.appendChild(swordIcon());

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
  document.querySelectorAll(`.slot[data-side="${side}"][data-type="fs"]`).forEach(fs=>{
    fs.className = "slot fs";
    fs.innerHTML = pl.field ? cardHTML(pl.field.card, {}) : '<span class="fsemblem"></span>';
  });
  // مجموعات
  document.querySelectorAll(`.pile[data-side="${side}"][data-pile="deck"]`).forEach(dk=>{
    dk.innerHTML = `مجموعة<span class="n">${pl.deck.length}</span>`;
  });
  document.querySelectorAll(`.pile[data-side="${side}"][data-pile="gy"]`).forEach(gy=>{
    gy.innerHTML = `مقبرة<span class="n">${pl.gy.length}</span>`; gy.classList.add("gy");
  });
  document.querySelectorAll(`.pile[data-side="${side}"][data-pile="extra"]`).forEach(ex=>{
    ex.innerHTML = `إضافي<span class="n">0</span>`; ex.classList.add("extra");
  });
  renderStrips(side, pl);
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
    /* v53: دورك أزرق ودور الخصم أحمر زي POC */
    const _act = (s.active===i && !s.over);
    hud.classList.toggle("turn-blue", _act && i===0);
    hud.classList.toggle("turn-red",  _act && i!==0);
    const _rail = hud.closest(".rail");
    if(_rail){ _rail.classList.toggle("turn-blue", _act && i===0); _rail.classList.toggle("turn-red", _act && i!==0); }
  });
  const ph = PHASE_AR[s.phase]||"";
  const tag = $(".phase-tag");
  if(tag) tag.textContent = `دور ${s.turn} · ${s.players[s.active].name}`;   /* v56: شال اسم المرحلة من على شريط الخلفية */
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
  /* v56: اتشال شريط المرحلة من على اللوحة — الخلفية نضيفة واللافتة والرِيل هما المؤشرين */
  const tb = $("#turnbadge");
  if(tb) tb.textContent = s.active===0 ? "دورك" : "دور الخصم";
}

/* توزيع اليد على شكل مروحة: دوران بسيط لكل كارت، الوسط أعلى من الطرفين، والحواف متراكبة */
// v37: يد الخصم صف مستقيم مفرود — مفيش دوران ولا تراكب (زي الـ POC)
function flatRow(zone, items){
  const n = items.length;
  const GAP = 3;
  items.forEach(c=>{
    c.style.width=""; c.style.height=""; c.style.marginInlineStart="0px";
    c.style.setProperty("--a","0deg"); c.style.setProperty("--y","0px");
  });
  let cw = items[0].offsetWidth || 80;
  const vw = window.innerWidth, vh = window.innerHeight;
  const wide = window.matchMedia(STAGEQ).matches;
  const k = wide ? Math.min(vw/1280, vh/720) : 0;
  const ox = wide ? (vw - k*1280)/2 : 0;
  const centerX = wide ? ox + k*838.5 : vw/2;      // نص الملعب على المسرح
  const budget = Math.max(120, 2*Math.min(centerX, vw-centerX) - 16);
  if(n*cw + (n-1)*GAP > budget){                   // ما يخرجش برة الشاشة
    cw = Math.max(16, (budget - (n-1)*GAP)/n);
    items.forEach(c=>{ c.style.width=cw.toFixed(1)+"px"; c.style.height=(cw*1.45).toFixed(1)+"px"; });
  }
  items.forEach((c,i)=>c.style.setProperty("--z", String(10+i)));
  zone.style.top = (-(cw*1.45*0.70)).toFixed(1) + "px";   // نفس إخفاء 70% فوق حرف الشاشة
}

function fanLayout(zone, items, dir){
  const n = items.length;
  if(!n) return;
  const top = dir === 1;                       // مروحة الخصم (فوق) — معكوسة
  if(top){ flatRow(zone, items); return; }
  const cw = items[0].offsetWidth || 80;
  const ch = items[0].offsetHeight || cw*1.45;
  const avail = Math.max(160, zone.clientWidth - 8 - (window.matchMedia(STAGEQ).matches ? 0 : 36));
  const wideScr = window.matchMedia(STAGEQ).matches;
  const A = Math.min(wideScr ? 14 : 10, 4 + n*1.0);           // أقصى زاوية دوران
  let step = cw * (window.matchMedia(STAGEQ).matches ? 0.99 : 0.80);   // ديسكتوب: كروت جنب بعض زي POC
  if(n > 1){
    const fit = (avail - cw) / (n - 1);
    if(fit < step) step = Math.max(cw*0.55, fit);
  }
  const overlap = Math.max(0, cw - step);
  const lift = Math.min(15, cw*0.17);                          // ارتفاع وسط المروحة
  const rtl = getComputedStyle(zone).direction === "rtl";
  items.forEach((c,i)=>{
    const t = n===1 ? 0 : 1 - (i/(n-1))*2;                     // 1 = أقصى اليمين
    const a = (rtl ? t : -t) * A;                              // دوران في اتجاه الترتيب
    const rad = Math.abs(a) * Math.PI/180;
    const corner = (cw/2) * Math.sin(rad);                     // نزول الركن السفلي بسبب الدوران
    const arc = (1 - t*t) * lift;                              // الوسط أعلى من الطرفين
    const y = top ? (corner*0.5 + arc*0.7) : -(corner + arc);
    c.style.setProperty("--a", a.toFixed(2)+"deg");
    c.style.setProperty("--y", y.toFixed(1)+"px");
    c.style.setProperty("--z", String(10+i));
    c.style.marginInlineStart = i ? (-overlap).toFixed(1)+"px" : "0px";
  });
  /* v56: صف مستقيم، والصف كله بيتظبط جوّه صندوق اللوحة (0..7 كروت) */
  items.forEach(c=>{ c.style.setProperty("--a","0deg"); c.style.setProperty("--y","0px"); });
  (function(){
    const host = document.querySelector("#duel .playfield");
    const bb = host ? host.getBoundingClientRect() : {bottom: innerHeight};
    zone.style.transform = "translateY(0px)";
    let maxB = 0;
    items.forEach(c=>{ const r=c.getBoundingClientRect(); if(r.bottom>maxB) maxB=r.bottom; });
    const over = Math.max(0, maxB - bb.bottom + 4);
    if(over > 0){
      const cs = getComputedStyle(zone);
      const curBottom = parseFloat(cs.bottom);
      if(!isNaN(curBottom)) zone.style.bottom = (curBottom + over).toFixed(1) + "px";
      else zone.style.transform = "translateY(" + (-over).toFixed(1) + "px)";
    }
  })();
  if(top){
    // مروحة الخصم: 70% من الكارت فوق حرف الشاشة، 30% بس بيبان
    const ys = items.map(c=>parseFloat(c.style.getPropertyValue("--y"))||0);
    const maxY = Math.max(...ys);
    zone.style.top = (-(ch*0.70) - maxY) + "px";
  }
}

function renderHand(){
  const s = GS.st;
  const owner = (GS.mode==="2p") ? s.active : 0;
  const pl = s.players[owner];
  const zone = $("#hand");
  if(!zone) return;
  /* v39: لو اليد ما اتغيرتش ما نعيدش بناءها — عشان الكروت ما تتحركش مع تغيير المرحلة */
  const actF = (owner===s.active && !s.over && !P(s.active).isAI) ? 1 : 0;
  const sigF = owner+"|"+actF+"|"+(UI.handSetUid||"")+"|"+(TOUCH_MODE?1:0)+"|"+
    pl.hand.map((c,i)=>((c&&(c.uid||c.id))||"?")+":"+handLabel(c,i,pl)).join(",");
  if(zone.dataset.sig === sigF) return;
  zone.dataset.sig = sigF;
  zone.classList.add("nofan");
  zone.innerHTML = "";
  if(!pl.hand.length){ zone.innerHTML = `<div class="handempty">لا كروت في اليد</div>`; zone.classList.remove("nofan"); return; }
  pl.hand.forEach((c,i)=>{
    const wrap = el("div","","");
    wrap.innerHTML = cardHTML(c,{});
    const card = wrap.firstElementChild;
    card.dataset.hand = i;
    if(owner===s.active && !s.over && !P(s.active).isAI) card.classList.add("act");
    if(TOUCH_MODE && !FINE_POINTER){   /* v51: على الماوس مفيش شارة على الكارت — اللافتة العائمة بس */
      const lb = handLabel(c, i, pl);
      if(lb){                                    /* v43: مفيش شارة فاضية */
        const lab = el("div","hlab", esc(lb));
        if(lb==="مقلوب") lab.classList.add("set");
        card.appendChild(lab);
      }
    }
    wireHandCard(card, i, pl, owner===s.active && !s.over && !P(s.active).isAI);
    zone.appendChild(card);
  });
  fanLayout(zone, [...zone.querySelectorAll(".card")]);
  if(UI.handN !== pl.hand.length){ UI.handN = pl.hand.length; fit(); fanLayout(zone, [...zone.querySelectorAll(".card")]); }
  requestAnimationFrame(()=>requestAnimationFrame(()=>zone.classList.remove("nofan")));
}

/* v53: أنيميشن انتقال المرحلة — شريط بيعدّي على الميدان لمدة ثانية */
H.phaseAnim = function(name){
  const host = document.querySelector(".playfield") || document.querySelector("#duel") || document.body;
  let band = document.getElementById("phband");
  if(!band){
    band = document.createElement("div"); band.id = "phband";
    band.appendChild(document.createElement("span"));
    host.appendChild(band);
  }
  const sp = band.firstElementChild;          /* v56: عنصر واحد بس — النص بيتغيّر في مكانه */
  sp.textContent = name || "";
  band.classList.remove("go");
  void band.offsetWidth;
  band.classList.add("go");
};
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
    fh.style.setProperty("--fhn", String(Math.max(1,n)));
    fh.innerHTML = new Array(n).fill("<i></i>").join("");
    fanLayout(fh, [...fh.querySelectorAll("i")], 1);
  }
  const dock = $("#miniDock");
  if(dock){
    const dc = UI.paneCard || (UI.lastPlayed && !UI.lastPlayedFaceDown ? UI.lastPlayed : null);
    if(dc && !GS.st.over){
      dock.classList.add("on");
      dock.innerHTML = `<div class="mini">${cardHTML(dc,{faceDown:!!UI.paneDown})}</div><div class="cap">تفاصيل</div>`;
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
    else if(UI.sel.kind==="mon"){ const m = pl.monsters[UI.sel.zi]; card = m ? m.card : null; }   /* v40: المقلوب بتاعك بيتعرض */
    else if(UI.sel.kind==="spl"){ const z = pl.spells[UI.sel.zi]; card = z ? z.card : null; }
  }
  if(card){ UI.paneCard = card; if(UI.sel) UI.paneDown = false; }
  const c = card || UI.paneCard;
  if(!c){
    cpv.innerHTML = "";
    cdesc.innerHTML = '<span style="color:var(--dim)">اضغط على أي كارت في يدك أو على الملعب لعرض تفاصيله هنا.</span>';
    return;
  }
  cpv.innerHTML = cardHTML(c,{faceDown:!!UI.paneDown});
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
    // v30: على الديسكتوب مفيش زر طاير — الدور بيتقدم من عمود المراحل نفسه
    if(canAdvancePhase() && !window.matchMedia(STAGEQ).matches){
      const lbl = s.phase==="main1" ? "إلى مرحلة القتال" : (s.phase==="battle" ? "إلى الرئيسية ٢" : "إنهاء الدور");
      add(lbl, ()=>{ nextPhase().catch(showError); }, "pri");
    }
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
    /* v57: مفيش أي نص مرحلة على شريط الخلفية — اللافتة والرِيل هما اللي بيقولوا المرحلة */
    setHint("");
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
  if(typeof refreshCurTip === "function") refreshCurTip();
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
function handLabel(card, i, pl){
  if(!card) return "";
  const flipped = !!(card.uid && UI.handSetUid === card.uid);
  /* v43: اللافتة بتظهر بس لو فيه فعل متاح فعلاً — غير كده مفيش أي حاجة */
  if(card.type==="monster"){
    if(!canPlaceMonster(pl, card)) return "";        // استدعيت/عيّنت خلاص → مفيش لافتة
    if(flipped) return "مقلوب";
    return tributesNeeded(card.lvl)>0 ? "تضحية" : "استدعاء";
  }
  if(card.type==="spell"){
    const canAct = canActivateFromHand(pl, card);
    const canSet = freeSpell(pl)>=0;
    if(!canAct && !canSet) return "";
    if(canAct) return flipped ? "مقلوب" : "تفعيل";
    return "مقلوب";
  }
  return freeSpell(pl)>=0 ? "مقلوب" : "";
}

/* هل الكارت ده فيه فعل متاح دلوقتي؟ (اللافتة بتظهر بس لو فيه فعل) */
function hasHandAction(card, pl){
  if(!card) return false;
  if(card.type==="monster") return canPlaceMonster(pl, card);
  if(card.type==="spell") return canActivateFromHand(pl, card) || freeSpell(pl)>=0;
  return freeSpell(pl)>=0;
}

/* ---------- لافتة الفعل اللي بتتبع الماوس ---------- */
function calloutEl(){
  let c = document.getElementById("actCallout");
  if(!c){ c = el("div","",""); c.id = "actCallout"; document.body.appendChild(c); }
  return c;
}
function calloutHide(){ const c = document.getElementById("actCallout"); if(c) c.classList.remove("on"); }
function calloutSet(txt){
  const c = calloutEl();
  if(c.textContent !== txt) c.textContent = txt;
  c.classList.toggle("set", txt==="مقلوب");
}
function calloutMove(cardEl, cx, cy){
  const c = calloutEl();
  const r = cardEl.getBoundingClientRect();
  const w = c.offsetWidth || 74, h = c.offsetHeight || 26;
  const gap = 12;
  let x = (cx > r.left + r.width/2) ? (r.right + gap) : (r.left - gap - w);
  x = Math.max(6, Math.min(window.innerWidth - w - 6, x));
  let y = cy - h/2;
  y = Math.max(6, Math.min(window.innerHeight - h - 6, y));
  c.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
  c.classList.add("on");
}

/* الضغط على كارت اليد ينفّذ الفعل المكتوب على اللافتة (استدعاء/تعيين) */
function onHandClick(i){
  const s = GS.st;
  if(!s || s.over || UI.targetReq) return;
  const owner = (GS.mode==="2p")? s.active : 0;
  const pl = s.players[owner];
  if(owner!==s.active || pl.isAI){ showZoom(pl.hand[i]); return; }
  const card = pl.hand[i];
  if(!card) return;
  const setMode = !!(card.uid && UI.handSetUid === card.uid);
  UI.sel = null;
  if(!isMainPhase()){ showZoom(card); render(); return; }
  if(card.type==="monster"){
    if(!canPlaceMonster(pl, card)){
      const need = tributesNeeded(card.lvl);
      if(pl.normalUsed) setHint("استخدمت استدعاءك الطبيعي هذا الدور — تعيّن أو تستنى الدور الجاي.");
      else setHint(`مستوى ${card.lvl}: محتاج ${need} تضحية عندك.`);
      render(); return;
    }
    beginSummon(i, setMode);
    return;
  }
  if(card.type==="spell" && !setMode && canActivateFromHand(pl, card)){ doActivate(i); return; }
  if(freeSpell(pl)<0){ setHint("لا توجد مساحة تعاليم/فخاخ."); render(); return; }
  doSet(i);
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
        /* v44/v45: في القتال — ضغطة واحدة بتحسم الهجوم لو الهدف واحد بس */
        if(s.phase==="battle" && canAttack(s.players[s.active], zi)){
          const foeP = s.players[1-s.active];
          const tz = foeP.monsters.map((m,i)=>m?i:-1).filter(i=>i>=0);
          if(tz.length===0){ UI.sel = null; doAttack(zi, null); return; }   // مباشر
          if(tz.length===1){ UI.sel = null; doAttack(zi, tz[0]); return; }  // وحش واحد → عليه
        }
        UI.sel = (UI.sel && UI.sel.kind==="mon" && UI.sel.zi===zi) ? null : {kind:"mon", zi};
        render(); return;
      }
    } else {
      // ناحية الخصم: نقر على وحش = هدف الهجوم، نقر على أرض فاضية = هجوم مباشر
      const m2 = s.players[plIdx].monsters[zi];
      if(UI.sel && UI.sel.kind==="mon" && s.phase==="battle"){
        const me = s.players[s.active].monsters[UI.sel.zi];
        if(me && canAttack(s.players[s.active], UI.sel.zi)){
          if(m2){ doAttack(UI.sel.zi, zi); return; }
          if(monsterCount(s.players[plIdx])===0){ doAttack(UI.sel.zi, null); return; }
          setHint("الخصم عنده وحوش — اضغط على الوحش اللي عايز تهاجمه.");
          return;
        }
      }
      if(!m2) return;
      if(!m2.faceDown){ UI.paneDown = false; showZoom(m2.card); return; }
      /* v40: مقلوب الخصم — الضهر بس، من غير اسم ولا صورة ولا أرقام */
      UI.paneCard = m2.card; UI.paneDown = true; UI.sel = null; render(); return;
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
      if(z && (!z.faceDown || plIdx===s.active)) showZoom(z.card);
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
  const pl = P(t.side!==undefined?t.side:0);
  // v40: المكان بيتحدد بعد ما التضحيات تسيب الملعب — فممكن يكون مكان واحدة منها
  let zi = pl.monsters.findIndex((m,i)=>!m && t.chosen.indexOf(i)<0);
  if(zi<0) zi = t.chosen[0];
  if(zi===undefined || zi<0){ setHint("لا توجد مساحة وحوش."); return; }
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
  setHint("اختر وحشاً ثم اضغط هجوم");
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
  if(z) z.querySelectorAll(".hlab").forEach(x=>x.remove());   /* v49: شارة الفعل مش في التكبير */
  z.querySelector(".big").innerHTML = cardHTML(card,{});
  composeCards(z);   /* v55: نفس وش الكارت بالظبط في التكبير */
  const t = card.type==="monster"
    ? `مستوى ${card.lvl} · ${ATTR[card.attr]||""} · هجوم (هـ) ${card.atk} · دفاع (د) ${card.def}${card.lvl>4?` · يحتاج ${tributesNeeded(card.lvl)} تضحية`:""}`
    : (card.type==="spell"? "تعليم" : "فخ");
  const enLine = (card.e || card.en) ? `<span style="color:var(--dim);font-size:11px">${esc(card.e || card.en)}</span><br><br>` : "";
  z.querySelector(".desc").innerHTML = `<b style="color:var(--gold)">${esc(card.n)}</b><br>` +
    enLine + `${esc(t)}<br><br>${esc(card.desc||"")}`;
  z.classList.add("on");
}

/* ---------- اللعب ---------- */

/* ---------- الحفظ: المجموعة والملكية والمباريات ---------- */
const STORE = {deck:"yugi_deck_v1", owned:"yugi_owned_v1", match:"yugi_match_v1"};
const DECK_MIN = 30, DECK_COPIES = 3, DECK_MAX = 60;   // الحد الأدنى نزل من 40 لـ30 عشان البول الجديد 40 كارت بس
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
  let grew = false;
  Object.keys(ALL).forEach(id=>{ if(typeof UI.owned[id]!=="number"){ UI.owned[id]=1; grew=true; } });
  if(grew) saveOwned();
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
  if(/^ال?مرحلة/.test(text)) return;   /* v56: مفيش نص مرحلة على شريط الخلفية */
  const b = annBox();
  b.textContent = text;
  b.style.color = (kind==="turn") ? "#c6ecff" : "#f9e8bd";
  b.style.opacity = "1";
  b.style.scale = "1";
  clearTimeout(UI.annTimer); clearTimeout(UI.annTimer2);
  UI.annTimer = setTimeout(()=>{ b.style.opacity = "0"; b.style.scale = ".98"; }, 950);
  UI.annTimer2 = setTimeout(()=>{ b.textContent = ""; }, 1400);
};
/* ---------- كت-إن المبارز: ينزلق، يثبت ~2 ثانية، ويخرج لوحده ---------- */
/* لحظات الكت-إن — اللوحة صورة بس، مفيش أي كلام من الشخصية */
const CUTIN_MOMENTS = { start:1, hit1000:1, low2000:1, win:1, lose:1 };
H.cutin = (moment)=>{
  const box = $("#duelist");
  if(!box || !moment || !CUTIN_MOMENTS[moment]) return;
  const s = GS.st;
  const turn = s ? s.turn : 0;
  if(UI.cutinTurn !== turn){ UI.cutinTurn = turn; UI.cutinSeen = {}; }
  if(UI.cutinSeen[moment]) return;          // مش مرتين لنفس اللحظة في نفس الدور
  if(UI.cutinBusy){ UI.cutinPending = {m:moment, turn:turn}; return; }  // يستنى اللي شغال يخلص
  UI.cutinSeen[moment] = true;
  box.classList.remove("on");
  void box.offsetWidth;
  box.classList.add("on");
  H.sfx && H.sfx("cutin");
  UI.cutinBusy = true;
  clearTimeout(UI.cutinT1); clearTimeout(UI.cutinT2);
  UI.cutinT1 = setTimeout(()=>box.classList.remove("on"), 2000);
  UI.cutinT2 = setTimeout(()=>{
    UI.cutinBusy = false;
    const p = UI.cutinPending; UI.cutinPending = null;
    if(p && GS.st && GS.st.turn === p.turn && (!GS.st.over || p.m==="win" || p.m==="lose")) H.cutin(p.m);
  }, 2500);
};

/* ---------- المجموعات (Sets) وبناء المجموعة ---------- */
const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
function arDate(iso){ if(!iso) return ""; const p=iso.split("-").map(Number); return `${p[2]} ${MONTHS_AR[p[1]-1]} ${p[0]}`; }
function deckQty(id){ return UI.deck.filter(x=>x===id).length; }
function deckTotal(){ return UI.deck.length; }
function setSetHint(t){ const h=$("#set-hint"); if(h) h.textContent=t; }

/* ---------- التنقل بين الشاشات ---------- */
const SCREENS = ["menu","tutorial","duelsetup","sets","collection","duel","result"];
function showScreen(id){
  SCREENS.forEach(s=>{ const n = document.getElementById(s); if(n) n.classList.toggle("on", s===id); });
  if(id!=="duel") musStop();
}
function goHome(){ showScreen("menu"); }
function openCollection(){
  UI.colView = UI.colView || UI.setView || "vol1";
  showScreen("collection");
  renderCollection();
}
/* ---------- v35: وصف الشاشات جوه صفحة المعلومات ---------- */
const TUT_SCREENS = [
  {t:"المعلومات", d:"كيف تلعب: الأدوار، التضحية، القتال، الفخاخ",
   ic:'<path d="M9.2 9.1a2.9 2.9 0 1 1 4.4 2.5c-.9.6-1.6 1.3-1.6 2.5"/><circle cx="12" cy="18.2" r="1.1"/>'},
  {t:"مبارزة", d:"مستوى الخصم، أو لاعبان على نفس الجهاز",
   ic:'<path d="M13 2.4 5.2 13.4h5.3L9.9 21.6 18 10.4h-5.3z"/>'},
  {t:"بناء ديك", d:"اختار كروتك من المجموعات وابنِ مجموعة المبارزة",
   ic:'<rect x="3" y="6.5" width="8.5" height="12.5" rx="1.6"/><rect x="12.5" y="3" width="8.5" height="12.5" rx="1.6"/>'},
  {t:"الكوليكشن", d:"كل الكروت اللي معاك، مقسّمة على المجموعات",
   ic:'<rect x="3" y="3" width="7.5" height="7.5" rx="1.4"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.4"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.4"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.4"/>'}
];
function buildTutorial(){
  const box = $("#tutorial-sheet"), src = $("#help .sheet");
  if(!box || !src || box.dataset.done) return;
  const clone = src.cloneNode(true);
  clone.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));
  clone.querySelectorAll(".row2").forEach(n=>n.remove());
  const nav = el("div","tutnav");
  nav.innerHTML = '<h3>شاشات اللعبة</h3>' + TUT_SCREENS.map(s=>
    '<div class="tutrow"><span class="tic"><svg viewBox="0 0 24 24">'+s.ic+'</svg></span>'+
    '<div class="ttxt"><div class="tt">'+s.t+'</div><div class="td">'+s.d+'</div></div></div>').join("");
  box.appendChild(nav);
  Array.from(clone.children).forEach(c=>box.appendChild(c));
  const row = el("div","row2");
  const b = el("button","btn","رجوع للقائمة"); b.dataset.home = "1";
  row.appendChild(b); box.appendChild(row);
  box.dataset.done = "1";
}
function initScreens(){
  buildTutorial();
  $$("#menu .entry").forEach(b=>{
    b.addEventListener("click", ()=>{
      beep("set");
      const go = b.dataset.go;
      if(go==="tutorial") showScreen("tutorial");
      else if(go==="duelsetup") showScreen("duelsetup");
      else if(go==="build") openSets(UI.setView || "vol1");
      else if(go==="collection") openCollection();
    });
  });
  document.addEventListener("click", e=>{
    const h = e.target && e.target.closest ? e.target.closest("[data-home]") : null;
    if(!h) return;
    e.preventDefault(); beep("set"); goHome();
  });
  const cs = $("#col-start");
  if(cs) cs.addEventListener("click", ()=>{ try{ startFromSets(); }catch(e){ showError(e); } });
}

function renderCollection(){
  const s = setById(UI.colView || "vol1");
  UI.colView = s.id;
  const cards = cardsOfSet(s.id);
  const own = cards.filter(c=>ownedOf(c.id)>0).length;
  $("#col-meta").textContent = `${own} من ${cards.length} كارت في ${s.n}` + (s.date ? ` · صدرت في ${arDate(s.date)}` : "");
  const tabs = $("#col-tabs"); tabs.innerHTML = "";
  SETS.forEach(st=>{
    const n = cardsOfSet(st.id).filter(c=>ownedOf(c.id)>0).length;
    const b = el("button","chip"+(st.id===s.id?" sel":""), `${esc(st.n)}<b>${n}</b>`);
    b.addEventListener("click", ()=>{ UI.colView = st.id; beep("set"); renderCollection(); });
    tabs.appendChild(b);
  });
  const pool = $("#col-pool"); pool.innerHTML = "";
  cards.forEach(c=>{
    const q = deckQty(c.id), n = ownedOf(c.id);
    const cell = el("div","pcell");
    cell.innerHTML = cardHTML(c,{});
    cell.appendChild(el("i","own", n ? String(n) : "0"));
    if(!n) cell.classList.add("noown");
    if(q){ cell.classList.add("indeck"); if(q>1) cell.appendChild(el("div","qty", String(q))); }
    cell.addEventListener("click", ()=>{ beep("set"); showZoom(c); });
    pool.appendChild(cell);
  });
  markImgs(pool);
  $("#col-count").textContent = deckTotal();
}

function openSets(setId){
  UI.setView = setId || UI.setView || "vol1";
  if(!UI.deck || !UI.deck.length){ UI.deck = cardsOfSet(UI.setView).map(c=>c.id); saveDeck(); }
  showScreen("sets");
  renderSets();
}

function renderSets(){
  renderBuild();
}

function renderBuild(){
  const lg = $("#list-grid"), dg = $("#deck-grid");
  if(!lg || !dg) return;
  const all = Object.values(ALL).sort((a,b)=>(a.ord||99)-(b.ord||99));
  lg.innerHTML = "";
  all.forEach(c=>{
    const cell = el("div","pcell");
    cell.innerHTML = cardHTML(c,{});
    cell.appendChild(el("i","own", String(ownedOf(c.id)||0)));
    if(deckQty(c.id)) cell.classList.add("indeck");
    if(!ownedOf(c.id)) cell.classList.add("noown");
    cell.addEventListener("click", ()=>{ UI.buildSel = c.id; addToDeck(c.id); renderBuildData(); });
    cell.addEventListener("mouseenter", ()=>{
      clearTimeout(UI.buildT);
      UI.buildT = setTimeout(()=>{ UI.buildHover = c.id; renderBuildData(); }, 1000);
    });
    cell.addEventListener("mouseleave", ()=>{
      clearTimeout(UI.buildT);
      if(UI.buildHover){ UI.buildHover = null; renderBuildData(); }
    });
    lg.appendChild(cell);
  });
  markImgs(lg);
  $("#list-count").textContent = String(all.length);

  const counts = {};
  UI.deck.forEach(id=>{ counts[id] = (counts[id]||0)+1; });
  dg.innerHTML = "";
  Object.keys(counts).sort((a,b)=>{
    const ca = ALL[a], cb = ALL[b];
    return (ca?(ca.ord||99):99) - (cb?(cb.ord||99):99);
  }).forEach(id=>{
    const c = ALL[id]; if(!c) return;
    const cell = el("div","pcell");
    cell.innerHTML = cardHTML(c,{});
    if(counts[id]>1) cell.appendChild(el("div","qty", String(counts[id])));
    cell.addEventListener("click", ()=>{ UI.buildSel = id; removeFromDeck(id); });
    dg.appendChild(cell);
  });
  markImgs(dg);
  $("#deck-count").textContent = String(deckTotal());
  updateDeckBar();
  renderBuildData();
}

function renderBuildData(){
  const box = $("#data-body");
  if(!box) return;
  const id = UI.buildHover || UI.buildSel;
  const c = id ? ALL[id] : null;
  if(!c){
    box.innerHTML = `<div class="bhint">اختار كارت من القائمة عشان تشوف بياناته، أو قف عليه ثانية.<br>الضغط على كارت في القائمة بيضيفه، والضغط على كارت في الديك بيشيله.</div>`;
    return;
  }
  const kind = c.type==="monster" ? "وحش" : (c.type==="spell" ? "تعليم" : "فخ");
  const rows = [];
  rows.push(`<div class="bname">${esc(c.n)}</div>`);
  rows.push(`<div class="brow"><span>النوع</span><b>${kind}${c.fam && FAM_AR[c.fam] ? " · "+FAM_AR[c.fam] : ""}</b></div>`);
  if(c.attr) rows.push(`<div class="brow"><span>الانتماء</span><b>${ATTR[c.attr]||c.attr}</b></div>`);
  if(c.lvl) rows.push(`<div class="brow"><span>المستوى</span><b>${c.lvl}</b></div>`);
  if(c.type==="monster") rows.push(`<div class="brow"><span>الهجوم / الدفاع</span><b>${c.atk||0} / ${c.def||0}</b></div>`);
  if(c.sub) rows.push(`<div class="brow"><span>التصنيف</span><b>${esc(c.sub)}</b></div>`);
  rows.push(`<div class="brow"><span>في الديك</span><b>${deckQty(c.id)} / ${ownedOf(c.id)||0}</b></div>`);
  rows.push(`<div class="bdesc">${esc(c.desc||"")}</div>`);
  box.innerHTML = `<div class="bcard">${cardHTML(c,{})}</div>` + rows.join("");
  markImgs(box);
}

function updateDeckBar(){
  const n = deckTotal();
  const sc = $("#set-count"); if(sc) sc.textContent = String(n);
  const dc = $("#deck-count"); if(dc) dc.textContent = String(n);
  const btn = $("#set-start");
  if(btn){
    btn.disabled = false;
    btn.textContent = "ابدأ المبارزة" + (n ? ` (${n})` : "");
  }
  setSetHint(n === 0
    ? "الديك فاضي — اضغط على أي كارت في القائمة عشان تضيفه (٣ نسخ كحد أقصى)."
    : (n < DECK_MIN
        ? `الديك فيه ${n} كارت (الحد الأدنى ${DECK_MIN}). تقدر تلعب بيه زي ما هو أو تكمّل لحد ${DECK_MIN}.`
        : "الديك محفوظ تلقائياً · كليك على كارت في القائمة يضيفه، وكليك على كارت في الديك بيشيله."));
}

function addToDeck(id){
  if(deckQty(id) >= DECK_COPIES){ setSetHint("٣ نسخ كحد أقصى من نفس الكارت."); beep("set"); return; }
  if(deckQty(id) >= ownedOf(id)){ setSetHint("مش عندك نسخة زيادة من الكارت ده — اكسب مبارزات تجيب نسخ."); beep("set"); renderBuildData(); return; }
  if(deckTotal() >= DECK_MAX){ setSetHint("٦٠ كارتاً هو الحد الأقصى للديك."); beep("set"); return; }
  UI.deck.push(id); saveDeck(); beep("set"); renderBuild();
}
function removeFromDeck(id){
  const i = UI.deck.lastIndexOf(id);
  if(i<0) return;
  UI.deck.splice(i,1); saveDeck(); beep("set"); renderBuild();
}
function startFromSets(){
  if(!UI.deck || !UI.deck.length){
    UI.deck = cardsOfSet(UI.setView).map(c=>c.id);
  }
  if(!UI.deck || !UI.deck.length){ setSetHint("مفيش كروت في المجموعة."); return; }
  saveDeck();
  UI.customDeck = UI.deck.slice();
  UI.deckId = "custom";
  startGame();
}
function initSetsMenu(){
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
  showScreen("duel");
  musStart();
  requestAnimationFrame(()=>{ fit(true); render(); setTimeout(()=>fit(true),120); });
  beginTurn();
}

H.render = ()=>{ if($("#duel").classList.contains("on")){ musReact(); render(); } };
H.log = ()=>renderLog();
H.hint = t=>setHint(t);
H.sfx = t=>beep(t);
H.music = { start:musStart, stop:musStop, mood:musMood, sting:musSting };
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
  musStop();
  musSting(winnerIdx===0 ? "victory" : "defeat");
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
  // تظهر شاشة النتيجة بعد ما لوحة الكت-إن تخلص
  const reveal = ()=>$("#result").classList.add("on");
  if(UI.cutinBusy) setTimeout(reveal, 2700); else reveal();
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
  $("#help-close").addEventListener("click", ()=>$("#help").classList.remove("on"));
  $("#duel-help").addEventListener("click", ()=>$("#help").classList.add("on"));
  $("#again").addEventListener("click", ()=>goHome());
  initScreens();
  $("#fs").addEventListener("click", toggleFS);
  const lb = $("#log-btn");
  if(lb) lb.addEventListener("click", ()=>$("#logpane").classList.toggle("on"));
  const ob = $("#onbtn");
  if(ob) ob.addEventListener("click", ()=>{
    const pn = $("#logpane");
    pn.classList.toggle("on");
    ob.classList.toggle("on", pn.classList.contains("on"));
  });
  const sndBtn = $("#snd");
  const sndLabel = ()=>{ if(sndBtn) sndBtn.textContent = "الصوت: " + (UI.sound ? "مفعّل 🔊" : "مكتوم 🔇"); };
  if(sndBtn){
    sndLabel();
    sndBtn.addEventListener("click", ()=>{
      UI.sound = !UI.sound; sndLabel();
      if(!UI.sound) musStop();
      else if($("#duel").classList.contains("on")) musStart();
    });
  }

  // زر واحد يفتح قائمة المباراة
  const dmb = $("#duel-menu"), dmenu = $("#dmenu");
  if(dmb && dmenu){
    dmb.addEventListener("click", ev=>{ ev.stopPropagation(); dmenu.classList.toggle("on"); });
    dmenu.addEventListener("click", ()=>{ setTimeout(()=>dmenu.classList.remove("on"), 0); });
    document.addEventListener("click", ev=>{ if(!dmenu.contains(ev.target) && ev.target!==dmb) dmenu.classList.remove("on"); });
  }

  // الزر الأيمن على أرض الملعب
  const arenaEl = $(".arena");
  if(arenaEl){
    arenaEl.addEventListener("contextmenu", ev=>{
      if(ev.target.closest(".card") || ev.target.closest(".actions")
         || ev.target.closest(".fmenu") || ev.target.closest(".duelist")) return;
      ev.preventDefault();
      openFieldMenu(ev.clientX, ev.clientY);
    });
  }
  document.addEventListener("click", ()=>closeFieldMenu());
  document.addEventListener("scroll", ()=>closeFieldMenu(), true);

  // الضغط على ناحية الخصم = هجوم مباشر (لما مفيش وحوش عنده)
  document.querySelectorAll('.hud[data-side="opp"]').forEach(h=>{
    h.addEventListener("click", ()=>{
      const s = GS.st;
      if(!s || s.over || s.phase!=="battle" || !UI.sel || UI.sel.kind!=="mon") return;
      if(monsterCount(s.players[1-s.active])!==0) return;
      const m = s.players[s.active].monsters[UI.sel.zi];
      if(m && canAttack(s.players[s.active], UI.sel.zi)) doAttack(UI.sel.zi, null);
    });
  });
  $("#zoom").addEventListener("pointerdown", ()=>$("#zoom").classList.remove("on"));
  $("#menu-btn").addEventListener("click", ()=>goHome());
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
    d.dataset.label = (label==="وحش"||label==="تعليم وفخ") ? "" : label;   /* v56: شال كلام الخلفية من الخانات */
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
  buildStrips();
}

/* v31: شرايط جانب الملعب — كل شريط بيخلط اللاعبين زي POC (تناظر 180° حوالين نص الملعب).
   شمال: مجموعة الخصم، مقبرة الخصم، ميدانك، الإضافي بتاعك.
   يمين: الإضافي بتاع الخصم، ميدان الخصم، مقبرتك، مجموعتك. */
function buildStrips(){
  const mkItem = (side, kind, label, cls)=>{
    const d = document.createElement("div");
    d.className = "sitem" + (cls ? " " + cls : "");
    d.dataset.side = side; d.dataset.pile = kind;
    d.innerHTML = '<div class="scard"></div><div class="slabel">' + label + '</div>';
    return d;
  };
  const mkFs = (side)=>{
    const d = document.createElement("div");
    d.className = "sitem sfs";
    d.dataset.side = side; d.dataset.type = "fs";
    d.innerHTML = '<div class="scard"></div><div class="slabel">ميدان</div>';
    d.addEventListener("click", ()=>{
      const pl = GS.st && GS.st.players[side==="me" ? 0 : 1];
      if(pl && pl.field) showZoom(pl.field.card);
    });
    return d;
  };
  const L = $("#stripl"), R = $("#stripr");
  if(L){
    L.innerHTML = "";
    L.appendChild(mkItem("opp","deck","مجموعة"));
    L.appendChild(mkItem("opp","gy","مقبرة","gy"));
    L.appendChild(mkFs("me"));
    L.appendChild(mkItem("me","extra","إضافي","extra"));
  }
  if(R){
    R.innerHTML = "";
    R.appendChild(mkItem("opp","extra","إضافي","extra"));
    R.appendChild(mkFs("opp"));
    R.appendChild(mkItem("me","gy","مقبرة","gy"));
    R.appendChild(mkItem("me","deck","مجموعة"));
  }
}

/* رسم الشرايط: المجموعة ضهر كارت مقلوب، المقبرة أول كارت وجهه لفوق، والميدان الفاضي شعار أخضر */
function renderStrips(side, pl){
  const fill = (kind, inner, label, n)=>{
    document.querySelectorAll(`.sitem[data-side="${side}"][data-pile="${kind}"]`).forEach(el=>{
      const sc = el.querySelector(".scard");
      if(sc){ sc.innerHTML = inner; sc.classList.toggle("empty", !inner); }
      const sl = el.querySelector(".slabel");
      if(sl) sl.innerHTML = label + " <b>" + n + "</b>";
    });
  };
  fill("deck", pl.deck.length ? '<div class="card down"><div class="back"></div></div>' : "", "مجموعة", pl.deck.length);
  const top = pl.gy.length ? pl.gy[pl.gy.length-1] : null;
  fill("gy", top ? cardHTML(top, {}) : "", "مقبرة", pl.gy.length);
  if(top){
    document.querySelectorAll(`.sitem[data-side="${side}"][data-pile="gy"] .scard`).forEach(markImgs);
  }
  fill("extra", "", "إضافي", 0);
  document.querySelectorAll(`.sitem.sfs[data-side="${side}"]`).forEach(el=>{
    const sc = el.querySelector(".scard");
    if(!sc) return;
    sc.innerHTML = pl.field ? cardHTML(pl.field.card, {}) : '<span class="fsemblem"></span>';
    sc.classList.toggle("empty", !pl.field);
    if(pl.field) markImgs(sc);
  });
}

function showError(e){
  console.error(e);
  setHint("حدث خطأ غير متوقع — اضغط ☰ ثم ابدأ من جديد");
}

/* ---------- لافتة الفعل بتتبع الماوس ---------- */
document.addEventListener("pointermove", ev=>{
  UI.ptr = {x:ev.clientX, y:ev.clientY};
  if(!TOUCH_MODE || UI.dragActive){ calloutHide(); return; }   /* v51: اللافتة القديمة للتاتش بس */
  const t = ev.target && ev.target.closest ? ev.target.closest("#hand .card") : null;
  if(!t || !t.classList.contains("act")){ calloutHide(); return; }
  const s = GS.st;
  if(!s || s.over || !isMainPhase() || UI.targetReq){ calloutHide(); return; }
  const owner = (GS.mode==="2p") ? s.active : 0;
  if(owner!==s.active){ calloutHide(); return; }
  const pl = s.players[owner];
  const card = pl.hand[+t.dataset.hand];
  if(!card || !hasHandAction(card, pl)){ calloutHide(); return; }
  calloutSet(handLabel(card, +t.dataset.hand, pl));
  calloutMove(t, ev.clientX, ev.clientY);
}, {passive:true});
document.addEventListener("pointerdown", ev=>{
  if(ev.pointerType) setTouchMode(ev.pointerType==="touch");
  if(ev.button===2) return;
  calloutHide();
}, true);
document.addEventListener("scroll", ()=>calloutHide(), true);
window.addEventListener("blur", ()=>calloutHide());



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

/* ================================================================================
   v37 — مؤشر السياق: المؤشر بيقول إيه اللي ينفع تعمله بالكارت اللي تحته
   أربع حالات: summon / special-summon / activate / set
   الأولوية: summon → special-summon → activate → set
   كلها من شروط المحرك نفسها، ولو مفيش فعل متاح بيرجع للمؤشر العادي.
   ================================================================================ */
const SP_SUMMON_EFF = { fusion:1, revive:1 };   // تعاليم بتعمل استدعاء خاص للوحش

function isSpecialSummonSpell(card){ return !!(card && card.eff && SP_SUMMON_EFF[card.eff]); }

/* استدعاء خاص لوحش في اليد — مربوط بدالة المحرك لو موجودت، وإلا بعلامة على الكارت */
function canSpecialSummon(pl, card){
  if(!card || card.type!=="monster") return false;
  if(typeof canSpecialSummonFromHand === "function") return !!canSpecialSummonFromHand(pl, card);
  return !!card.spSummon;
}

/* وحش مكشوف على الأرض وعنده تأثير ينفع يتفعّل دلوقتي */
function canActivateMonsterEffect(pl, zi){
  const m = pl.monsters[zi];
  if(!m || m.faceDown || !m.card) return false;
  const c = m.card;
  if(!c.eff) return false;                        // الوحوش العادية ملهاش تأثير
  if(typeof canUseMonsterEffect === "function") return !!canUseMonsterEffect(pl, c, zi);
  return true;
}

function cardCursorState(el){
  const s = GS.st;
  if(!s || s.over || GS.busy) return "";
  if(UI.tribute) return "";
  const pl = s.players[s.active];
  if(!pl || pl.isAI || !el) return "";

  /* v40: وانت بتختار هدف الهجوم — الوحش الصالح بيتكتب عليه «هجوم» */
  if(UI.targetReq){
    const sl = el.closest("#duel .slot");
    if(sl && sl.dataset.type==="mon"){
      const side = sl.dataset.side==="me" ? 0 : 1;
      const zi0 = +sl.dataset.zi;
      const ok = (UI.targetReq.cands||[]).some(c=>c.plIdx===side && c.zi===zi0);
      if(ok) return "attack";
    }
    return "";
  }

  const handEl = el.closest(".hand .card");
  if(handEl){
    const card = pl.hand[+handEl.dataset.hand];
    if(!card) return "";
    const setMode = !!(card.uid && UI.handSetUid === card.uid);
    const main = isMainPhase();
    if(card.type==="monster"){
      const canPlace = main && canPlaceMonster(pl, card);
      if(handEl.dataset.trib) delete handEl.dataset.trib;
      if(!setMode && canPlace && tributesNeeded(card.lvl)>0) handEl.dataset.trib = "1";
      if(!setMode && canPlace) return "summon";           // 1
      if(!setMode && main && canSpecialSummon(pl, card)) return "special-summon"; // 2
      if(canPlace) return "set";                          // 3 (التبديل بالزر الأيمن)
      return "";
    }
    if(card.type==="spell"){
      if(!setMode && main && canActivateFromHand(pl, card)){
        return isSpecialSummonSpell(card) ? "special-summon" : "activate";
      }
      if(main && freeSpell(pl) >= 0) return "set";
      return "";
    }
    if(card.type==="trap"){
      if(main && freeSpell(pl) >= 0) return "set";
      return "";
    }
    return "";
  }

  const slot = el.closest("#duel .slot");
  if(!slot) return "";
  const plIdx = slot.dataset.side === "me" ? 0 : 1;
  if(plIdx !== s.active) return "";
  const zi = +slot.dataset.zi;
  if(slot.dataset.type === "mon"){
    /* v40: هجوم — مباشر لو ملعب الخصم فاضي، وغير مباشر لو عنده وحوش */
    if(s.phase==="battle" && canAttack(pl, zi)){
      return monsterCount(s.players[1-s.active])===0 ? "direct-attack" : "attack";
    }
    /* v41: تغيير الوضع في المرحلة الرئيسية — دفاع / هجوم */
    if((s.phase==="main1"||s.phase==="main2") && canChangePos(pl, zi)){
      const mm = pl.monsters[zi];
      return (mm && mm.pos==="atk") ? "to-def" : "to-atk";
    }
    return canActivateMonsterEffect(pl, zi) ? "activate" : "";
  }
  if(slot.dataset.type === "spl"){
    const z = pl.spells[zi];
    if(!z || !z.faceDown || !z.card) return "";
    // نفس شرط المحرك في activateSet: الفخ الموضوع هذا الدور ما يتفعّلش
    if(z.card.type==="trap" && z.setTurn >= s.turn) return "";
    return "activate";
  }
  return "";
}

function setCardCursor(card, state){
  if(!card) return;
  if(state) card.dataset.cursor = state;
  else if(card.dataset.cursor) delete card.dataset.cursor;
}

/* ================================================================================
   v38 — callout جنب المؤشر: بيكتب اسم الفعل بنفس حالة المؤشر بالظبط
   استدعاء / استدعاء خاص / تفعيل / مقلوب — وبيختفي مع المؤشر العادي
   ================================================================================ */
const CUR_LABEL = {"summon":"استدعاء","special-summon":"استدعاء خاص","activate":"تفعيل","set":"مقلوب","attack":"هجوم","direct-attack":"هجوم مباشر","to-def":"دفاع","to-atk":"هجوم"};
let curTip=null, curTipTxt=null, curTipCur="", curTipBox={}, lastPX=0, lastPY=0;
/* تاتش خالص (مفيش ماوس) — مفيش callout أصلاً */
const CUR_TOUCH_ONLY = !!(window.matchMedia && window.matchMedia("(hover:none) and (pointer:coarse)").matches);

function curTipEl(){
  if(curTip && curTip.isConnected) return curTip;
  curTip = document.getElementById("curtip");
  if(!curTip){
    curTip = document.createElement("div");
    curTip.id = "curtip";
    curTip.appendChild(document.createElement("span"));
    document.body.appendChild(curTip);
  }
  curTipTxt = curTip.firstElementChild || curTip;
  return curTip;
}

function hideCurTip(){
  curTipCur = "";
  if(curTip) curTip.classList.remove("on");
}

function placeCurTip(x, y, state, avoid){
  if(TOUCH_MODE){ hideCurTip(); return; }   /* v47: على التاتش الشارة هي اللي بتظهر */

  let label = CUR_LABEL[state] || "";
  /* v40: استدعاء بالتضحية لافتته «تضحية» */
  if(state==="summon" && avoid && avoid.dataset && avoid.dataset.trib==="1") label = "تضحية";
  if(!label){ hideCurTip(); return; }
  const t = curTipEl();
  if(curTipCur !== label){
    curTipTxt.textContent = label;
    curTipCur = label;
    curTipBox[label] = [t.offsetWidth, t.offsetHeight];   // القياس مرة واحدة لكل كلمة
  }
  const b = curTipBox[label] || [0,0];
  const w = b[0] || 64, h = b[1] || 20;
  const VW = innerWidth, VH = innerHeight;
  // تحت وشمال رأس المؤشر
  let left = x - w - 12, top = y + 14;
  if(left < 6) left = x + 18;                     // مفيش مكان على الشمال
  if(top + h > VH - 6) top = y - h - 12;          // مفيش مكان تحت
  // ما يغطّيش الكارت اللي بيتأشر عليه
  if(avoid && avoid.getBoundingClientRect){
    const a = avoid.getBoundingClientRect();
    const hit = (l,tt)=> !(l >= a.right || l + w <= a.left || tt >= a.bottom || tt + h <= a.top);
    if(hit(left, top)){
      const tries = [
        [a.left - w - 10, top],                    // شمال الكارت
        [left, a.bottom + 8],                      // تحت الكارت
        [left, a.top - h - 8],                     // فوق الكارت
        [a.right + 10, top]                        // يمين الكارت
      ];
      for(const c of tries){
        if(c[0] >= 6 && c[1] >= 6 && c[0] + w <= VW - 6 && c[1] + h <= VH - 6 && !hit(c[0], c[1])){
          left = c[0]; top = c[1]; break;
        }
      }
    }
  }
  if(left + w > VW - 6) left = VW - w - 6;
  if(left < 6) left = 6;
  if(top < 6) top = 6;
  if(top + h > VH - 6) top = VH - h - 6;
  t.style.transform = "translate3d(" + Math.round(left) + "px," + Math.round(top) + "px,0)";
  if(!t.classList.contains("on")) t.classList.add("on");
}

/* لو الحالة اتغيرت من غير ما الماوس يتحرك (استدعاء، تفعيل، زر يمين) */
function refreshCurTip(){
  if(!curTip || !curTip.classList.contains("on")) return;
  const el = document.elementFromPoint(lastPX, lastPY);
  if(el) syncCursorAt(el, lastPX, lastPY);
}

function syncCursorAt(target, x, y){
  if(!GS.st || !target || !target.closest){ hideCurTip(); return ""; }
  let state = "", cardEl = null;
  const handCard = target.closest(".hand .card");
  if(handCard){ state = cardCursorState(handCard); setCardCursor(handCard, state); cardEl = handCard; }
  else{
    const slot = target.closest("#duel .slot");
    if(slot){
      const card = slot.querySelector(".card");
      if(card){ state = cardCursorState(slot); setCardCursor(card, state); cardEl = card; }
    }
  }
  if(typeof x === "number") placeCurTip(x, y, state, cardEl);
  return state;
}

["pointerover","pointermove"].forEach(ev=>
  document.addEventListener(ev, e=>{
    if(e.pointerType && e.pointerType !== "mouse"){ hideCurTip(); return; }
    lastPX = e.clientX; lastPY = e.clientY;
    syncCursorAt(e.target, e.clientX, e.clientY);
  }, true));

/* المؤشر خرج من النافذة أو من الصفحة */
document.addEventListener("mouseout", e=>{ if(!e.relatedTarget) hideCurTip(); }, true);
document.documentElement.addEventListener("mouseleave", hideCurTip);
window.addEventListener("blur", hideCurTip);
document.addEventListener("pointercancel", hideCurTip, true);

/* ================================================================================
   v47 — شريط «فيه نسخة جديدة» + سطر النسخة
   ================================================================================ */
const BUILD_VER = "v59";
window.__BUILD = BUILD_VER;
function showUpdateBar(){
  if(document.getElementById("updbar")) return;
  const b = document.createElement("div");
  b.id = "updbar";
  b.textContent = "فيه نسخة جديدة — اضغط للتحديث";
  b.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:100000;" +
    "background:linear-gradient(180deg,#2a2140,#150f24);border:1px solid rgba(227,189,114,.9);color:#f6dfae;" +
    "font:800 13px/1.2 inherit;padding:9px 16px;border-radius:11px;cursor:pointer;" +
    "box-shadow:0 10px 28px rgba(0,0,0,.6);pointer-events:auto";
  b.addEventListener("click", ()=>{ b.textContent = "بيتحدّث…"; location.reload(); });
  document.body.appendChild(b);
}
if("serviceWorker" in navigator){
  navigator.serviceWorker.addEventListener("controllerchange", showUpdateBar);
  /* v48: فحص تحديث في كل مرة التطبيق يرجع للمقدمة — من غير ما يمسح أي حاجة */
  const swCheck = ()=>{
    if(document.visibilityState!=="visible") return;
    navigator.serviceWorker.getRegistration().then(r=>{ if(r) r.update().catch(()=>{}); }).catch(()=>{});
  };
  document.addEventListener("visibilitychange", swCheck);
  window.addEventListener("load", ()=>setTimeout(swCheck, 1500));
}
