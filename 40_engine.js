/* ================= محرك اللعبة ================= */
let UID = 0;
const uid = ()=> "u"+(++UID);
const rnd = n=> Math.floor(Math.random()*n);
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; }

const H = { /* hooks يملأها الـUI */
  render(){}, log(){}, hint(){}, floatLP(){}, sfx(){},
  askChoice: async()=>null, askTarget: async()=>null,
  sleep: ms=> new Promise(r=>setTimeout(r,ms)),
};

const START_LP = 8000;
const GS = { st:null, mode:"ai", diff:"normal", busy:false, paused:false, speed:1 };

/* ---------- المراحل ---------- */
const PHASES = ["draw","standby","main1","battle","main2","end"];
const PHASE_AR = { draw:"السحب", standby:"الاستعداد", main1:"الرئيسية ١", battle:"القتال", main2:"الرئيسية ٢", end:"النهاية" };
const PHASE_ABBR = { draw:"DP", standby:"SP", main1:"M1", battle:"BP", main2:"M2", end:"EP" };
function isMainPhase(){ const p = GS.st && GS.st.phase; return p==="main1" || p==="main2"; }
function phaseGuard(pl){
  if(pl && pl.isAI) return true;
  if(isMainPhase()) return true;
  H.hint("هذا الفعل مسموح في المرحلة الرئيسية فقط."); return false;
}

function mkPlayer(name, deckList, isAI){
  const deck = shuffle(deckList.map(id=>{
    const c = ALL[id]; return Object.assign({}, c, {uid:uid()});
  }));
  return { name, isAI, lp:START_LP, deck, hand:[], gy:[],
    monsters:[null,null,null,null,null], spells:[null,null,null,null,null], field:null,
    normalUsed:false, deckOut:false };
}

function newState(deckA, deckB, mode, diff){
  GS.mode = mode; GS.diff = diff||"normal";
  const st = { turn:1, active:0, phase:"main", over:false, winner:null,
    players:[ mkPlayer("يوجي", deckA, false), mkPlayer("كايبا", deckB, mode!=="2p") ],
    log:[], firstDrawDone:false, swords:null };
  GS.st = st;
  st.players.forEach(p=>{ for(let i=0;i<5;i++) p.hand.push(p.deck.shift()); });
  return st;
}

const P = i => GS.st.players[i];
const ME = ()=> GS.st.players[GS.st.active];
const FOE = ()=> GS.st.players[1-GS.st.active];
const st = ()=> GS.st;

/* ---------- قيم الوحوش ---------- */
function equipBonus(pl, m){
  let a=0,d=0;
  pl.spells.forEach(s=>{
    if(s && !s.faceDown && s.equipTarget===m.card.uid){
      if(s.card.eff==="equipAtk") a+=s.card.val;
      if(s.card.eff==="equipDef") d+=s.card.val;
      if(s.card.eff==="equipAD"){ a+=s.card.val; d+=s.card.val; }
    }
  });
  return {a,d};
}
function atkOf(pl, m){
  if(!m) return 0;
  let v = m.card.atk + (m.atkBoost||0) + (m.tempAtk||0) + equipBonus(pl,m).a;
  if(pl.field && pl.field.card.eff==="fieldAtk" && !pl.field.faceDown) v += pl.field.card.val;
  return Math.max(0,v);
}
function defOf(pl, m){
  if(!m) return 0;
  let v = m.card.def + (m.defBoost||0) + (m.tempDef||0) + equipBonus(pl,m).d;
  return Math.max(0,v);
}
function monsterCount(pl){ return pl.monsters.filter(Boolean).length; }
function freeZone(pl){ return pl.monsters.findIndex(z=>!z); }
function freeSpell(pl){ return pl.spells.findIndex(z=>!z); }
function hasFieldSpell(pl){ return !!(pl.field && pl.field.card.eff==="fieldAtk"); }

/* ---------- سجل ---------- */
function log(msg, cls){
  GS.st.log.push({msg,cls});
  if(GS.st.log.length>40) GS.st.log.shift();
  H.log(msg, cls);
}

/* ---------- بدء الدور ---------- */
async function beginTurn(){
  const s = st();
  await phaseTo("draw");
  const pl = ME();
  H.announce && H.announce(`دور ${pl.name}`, "turn");
  if(s.turn===1 && H.cutin) setTimeout(()=>H.cutin("start"), 1750);
  pl.normalUsed = false;
  pl.monsters.forEach(m=>{ if(m){ m.attacked=false; m.changed=false; } });
  H.render(); H.hint(`دور ${pl.name} — مرحلة السحب`);
  log(`── دور ${s.turn}: ${pl.name} ──`, "hl");
  await H.sleep(260);

  // مرحلة السحب: اللاعب الأول لا يسحب في دوره الأول
  const isFirstTurn = (s.turn===1);
  if(!isFirstTurn){
    await drawCard(pl, 1);
    if(s.over) return;
  } else {
    log("الدور الأول: لا سحب.", null);
  }
  // مرحلة الاستعداد
  await phaseTo("standby");
  H.announce && H.announce("مرحلة الاستعداد");
  H.render();
  log("مرحلة الاستعداد.", null);
  await H.sleep(pl.isAI? 220 : 320);
  if(s.over) return;

  await phaseTo("main1");
  H.announce && H.announce("المرحلة الرئيسية ١");
  H.render();
  if(pl.isAI) aiTurn(); else H.hint("المرحلة الرئيسية ١: استدعِ، فعّل، أو انتقل للقتال.");
}

async function drawCard(pl, n){
  for(let i=0;i<n;i++){
    if(pl.deck.length===0){ await endGame(1-st().active, "نفدت مجموعة الخصم"); return; }
    const c = pl.deck.shift();
    pl.hand.unshift(c);   /* v46: الكارت المسحوب بيتضاف على اليمين (أول اليد في RTL) */
    log(`${pl.name} سحب: ${c.n}`, null);
    H.sfx("draw");
  }
  H.render();
}

/* ---------- الاستدعاء ---------- */
function canNormalSummon(pl){ return !pl.normalUsed && freeZone(pl)>=0; }
/* v40: ينفع يستدعي الوحش ده؟ التضحية بتفضّي مكان، فالميدان الكامل مش مانع */
function canPlaceMonster(pl, card){
  if(!card || card.type!=="monster" || pl.normalUsed) return false;
  const need = tributesNeeded(card.lvl);
  if(need > 0) return monsterCount(pl) >= need;
  return freeZone(pl) >= 0;
}

function tributeCandidates(pl){
  return pl.monsters.map((m,i)=>({m,i})).filter(x=>x.m);
}

async function summonMonster(pl, handIdx, zoneIdx, tributes){
  const s = st();
  const card = pl.hand[handIdx];
  if(!card || card.type!=="monster") return false;
  if(!phaseGuard(pl)) return false;
  const need = tributesNeeded(card.lvl);
  if(pl.normalUsed) { H.hint("استخدمت استدعاءك الطبيعي هذا الدور."); return false; }
  if(need>0){
    if(!tributes || tributes.length<need){ H.hint(`هذا الوحش مستوى ${card.lvl} ويحتاج ${need} تضحية.`); return false; }
    for(const ti of tributes){
      const m = pl.monsters[ti];
      if(!m) return false;
      await sendToGY(pl, ti, m.card, "تضحية");
    }
  }
  pl.hand.splice(handIdx,1);
  pl.monsters[zoneIdx] = { card, pos:"atk", faceDown:false, attacked:false, changed:false,
    summonedTurn:s.turn, atkBoost:0, defBoost:0, tempAtk:0, tempDef:0 };
  pl.normalUsed = true;
  log(`${pl.name} استدعى ${card.n}${need?` (${need} تضحية)`:""}`, "hl");
  H.sfx("summon");
  H.showPlay && H.showPlay(card, "استدعاء", false, pl);
  H.render();
  await afterSummon(pl, zoneIdx);
  return true;
}

async function setMonster(pl, handIdx, zoneIdx, tributes){
  const card = pl.hand[handIdx];
  if(!card || card.type!=="monster") return false;
  if(!phaseGuard(pl)) return false;
  const need = tributesNeeded(card.lvl);
  if(pl.normalUsed) { H.hint("استخدمت استدعاءك الطبيعي هذا الدور."); return false; }
  if(need>0){
    if(!tributes || tributes.length<need){ H.hint(`هذا الوحش مستوى ${card.lvl} ويحتاج ${need} تضحية.`); return false; }
    for(const ti of tributes){
      const m = pl.monsters[ti];
      if(!m) return false;
      await sendToGY(pl, ti, m.card, "تضحية");
    }
  }
  pl.hand.splice(handIdx,1);
  pl.monsters[zoneIdx] = { card, pos:"def", faceDown:true, attacked:false, changed:true,
    summonedTurn:st().turn, atkBoost:0, defBoost:0, tempAtk:0, tempDef:0 };
  pl.normalUsed = true;
  log(`${pl.name} وضع وحشاً في وضع الدفاع مقلوباً${need?` (${need} تضحية)`:""}`, "hl");
  H.sfx("set");
  H.showPlay && H.showPlay(card, "وضع دفاع مقلوب", true, pl);
  H.render();
  return true;
}

async function afterSummon(pl, zi){
  const s = st();
  const foe = s.players[1-s.players.indexOf(pl)];
  const m = pl.monsters[zi];
  if(m && atkOf(pl,m)>=2000){
    const r = await trapWindow(s.players.indexOf(foe), "oppSummon", {pl, zi, atk:atkOf(pl,m)});
    if(r.destroyed){ /* already handled */ }
  }
}

/* ---------- الإرسال للمقبرة ---------- */
async function sendToGY(pl, zi, card, reason){
  const s = st();
  const mz = pl.monsters[zi];
  // الوحش المسيطَر عليه يرجع لصاحبه الأصلي حتى في المقبرة
  const ownerPl = (mz && mz.ctrlFrom!==undefined && mz.ctrlFrom!==null && s.players[mz.ctrlFrom]) ? s.players[mz.ctrlFrom] : pl;
  // امسح التجهيزات المرتبطة
  pl.spells.forEach((sp,si)=>{
    if(sp && sp.equipTarget===card.uid){ pl.gy.push(sp.card); pl.spells[si]=null; }
  });
  pl.monsters[zi] = null;
  ownerPl.gy.push(card);
  log(`${card.n} ← مقبرة ${ownerPl.name} (${reason})`, "bad");
  H.render();
}

/* إرجاع الوحوش المسيطَر عليها لملعب أصحابها في نهاية الدور */
function returnControlled(){
  const s = st();
  s.players.forEach(pl=>{
    pl.monsters.forEach((m,zi)=>{
      if(!m || m.ctrlFrom===undefined || m.ctrlFrom===null) return;
      const owner = s.players[m.ctrlFrom];
      pl.monsters[zi] = null;
      delete m.ctrlFrom; delete m.ctrlUntilTurn;
      if(!owner) return;
      const fz = freeZone(owner);
      if(fz>=0){
        owner.monsters[fz] = m;
        log(`${m.card.n} رجع لملعب ${owner.name}`, null);
      } else {
        owner.gy.push(m.card);
        log(`${m.card.n} ← مقبرة ${owner.name} (لا مساحة للإرجاع)`, "bad");
      }
    });
  });
}

/* ---------- التعاليم ---------- */
function canActivateFromHand(pl, card){
  if(card.type==="monster") return false;
  if(card.type==="trap") return false; // توضع مقلوبة أولاً
  if(card.type==="spell"){
    if(card.eff==="fieldAtk") return true;
    if(card.eff==="equipAtk"||card.eff==="equipDef") return pl.monsters.some(Boolean);
    if(card.eff==="equipAD") return pl.monsters.some(m=>m && !m.faceDown && m.card.fam===card.fam);
    if(card.eff==="burn") return true;
    if(card.eff==="fissure"){
      const foe = st().players[1-st().players.indexOf(pl)];
      return foe.monsters.some(m=>m && !m.faceDown);
    }
    if(card.eff==="destroyLow") return anyFaceUpMonster(1600);
    if(card.eff==="destroyDef") return anyDefMonster();
    if(card.eff==="revive") return pl.gy.some(c=>c.type==="monster");
    if(card.eff==="pump") return pl.monsters.some(Boolean);
    if(card.eff==="tributeDestroy") return pl.monsters.some(Boolean) && (P(0).spells.some(Boolean)||P(1).spells.some(Boolean));
    if(card.eff==="fusion") return pl.monsters.filter(Boolean).length>=2 && freeZone(pl)>=0;
    if(card.eff==="darkMagicAttack") return hasDarkMagician(pl) && (P(0).spells.some(Boolean)||P(1).spells.some(Boolean)||!!P(0).field||!!P(1).field);
    if(card.eff==="thousandKnives") return hasDarkMagician(pl) && st().players[1-st().players.indexOf(pl)].monsters.some(m=>m && !m.faceDown);
    if(card.eff==="enemyController") return st().players[1-st().players.indexOf(pl)].monsters.some(m=>m && !m.faceDown);
    if(card.eff==="changeOfHeart"){
      const foe = st().players[1-st().players.indexOf(pl)];
      return freeZone(pl)>=0 && foe.monsters.some(m=>m && !m.faceDown);
    }
    if(card.eff==="gracefulCharity") return true;
    return true;
  }
  return false;
}
function anyFaceUpMonster(maxAtk){
  return st().players.some((pl,pi)=> pl.monsters.some((m,zi)=> m && !m.faceDown && atkOf(pl,m)<=maxAtk));
}
function anyDefMonster(){
  return st().players.some((pl,pi)=> pl.monsters.some(m=> m && (m.faceDown || m.pos==="def")));
}

async function activateSpell(pl, handIdx, zoneIdx){
  const s = st();
  const card = pl.hand[handIdx];
  if(!card || card.type!=="spell") return false;
  if(!phaseGuard(pl)) return false;

  // فرصة فخ "صرخة التحذير" عند تعليم عادي
  if(card.sub==="عادية"){
    const foeIdx = s.players.indexOf(pl)===0?1:0;
    const r = await trapWindow(foeIdx, "oppSpell", {card});
    if(r.negated){
      pl.hand.splice(handIdx,1); pl.gy.push(card);
      log(`تعليم ${card.n} أُلغي بفخ.`, "bad");
      H.render(); return true;
    }
  }

  pl.hand.splice(handIdx,1);
  log(`${pl.name} فعّل تعليم: ${card.n}`, "hl");
  H.sfx("spell");
  H.showPlay && H.showPlay(card, "تعليم", false, pl);
  await H.fxActivate(card, "تعليم");

  if(card.eff==="fieldAtk"){
    if(pl.field){ pl.gy.push(pl.field.card); log(`تعاليم الميدان القديمة ← المقبرة`, null); }
    pl.field = { card, faceDown:false };
    H.render(); return true;
  }
  if(card.eff==="equipAtk"||card.eff==="equipDef"||card.eff==="equipAD"){
    const t = await pickMonster(pl, "اختر وحشاً لتجهيزه", {own:true, faceUp:true, fam:card.fam});
    if(t===null || t===undefined){ pl.hand.unshift(card); return false; }
    const zi = freeSpell(pl);
    if(zi<0){ pl.hand.unshift(card); H.hint("لا توجد مساحة تعاليم/فخاخ."); return false; }
    pl.spells[zi] = { card, faceDown:false, setTurn:s.turn, equipTarget:pl.monsters[t].card.uid };
    H.render(); return true;
  }

  // تعاليم عادية → المقبرة بعد الحل
  pl.gy.push(card);
  await resolveSpell(card, pl);
  H.render();
  return true;
}

async function resolveSpell(card, pl){
  const s = st();
  if(H.fxResolve) await H.fxResolve(card, pl);
  switch(card.eff){
    case "draw": await drawCard(pl, card.val); break;
    case "heal": pl.lp += card.val; log(`${pl.name} استعاد ${card.val} نقطة حياة`, null); H.floatLP(pl, "+"+card.val, "#54c48b"); break;
    case "drawHeal": await drawCard(pl,1); pl.lp += 400; H.floatLP(pl,"+400","#54c48b"); break;
    case "destroyLow": {
      const t = await pickAnyFaceUp(card.val, "اختر وحشاً مكشوفاً لتدميره");
      if(t) await destroyMonster(t.pl, t.zi, "تعليم");
      break;
    }
    case "destroyDef": {
      const t = await pickAnyDef("اختر وحشاً في وضع الدفاع لتدميره");
      if(t) await destroyMonster(t.pl, t.zi, "تعليم");
      break;
    }
    case "burn": {
      const foe = s.players[1-s.players.indexOf(pl)];
      foe.lp = Math.max(0, foe.lp - card.val);
      log(`${foe.name} فقد ${card.val} نقطة حياة (${card.n})`, "bad");
      H.floatLP(foe, "-"+card.val, "#e0574f");
      H.render();
      await H.sleep(160);
      if(foe.lp<=0) await endGame(s.players.indexOf(foe)===0?1:0, "نفاد نقاط الحياة");
      break;
    }
    case "fissure": {
      const foe = s.players[1-s.players.indexOf(pl)];
      let best = null;
      foe.monsters.forEach((m,zi)=>{
        if(!m || m.faceDown) return;
        if(!best || atkOf(foe,m) < atkOf(foe,best.m)) best = {m, zi};
      });
      if(best) await destroyMonster(foe, best.zi, "شقّ الأرض");
      else H.hint("لا يوجد وحش مكشوف عند الخصم.");
      break;
    }
    case "pump": {
      const t = await pickMonster(pl, "اختر وحشك الذي سيقوى", {own:true, faceUp:true});
      if(t!==null && t!==undefined){ pl.monsters[t].tempAtk += card.val; log(`${pl.monsters[t].card.n} +${card.val} هجوم`, null); }
      break;
    }
    case "revive": {
      const cands = pl.gy.map((c,i)=>({c,i})).filter(x=>x.c.type==="monster");
      const zi = freeZone(pl);
      if(!cands.length || zi<0){ H.hint("لا يوجد وحش في المقبرة أو لا توجد مساحة."); break; }
      const sorted = cands.slice().sort((a,b)=>b.c.atk-a.c.atk);
      const pick = await chooseFor(pl, "إحياء الأثر", "اختر وحشاً من مقبرتك",
        sorted.map(x=>({label:x.c.n, sub:`${x.c.atk}/${x.c.def} · مستوى ${x.c.lvl}`, value:x.i})), 0);
      if(pick===null) break;
      const c = cands.find(x=>x.i===pick); if(!c) break;
      pl.gy.splice(c.i,1);
      pl.monsters[zi] = { card:c.c, pos:"def", faceDown:false, attacked:true, changed:true, summonedTurn:s.turn, atkBoost:0,defBoost:0,tempAtk:0,tempDef:0 };
      log(`${pl.name} أحيى ${c.c.n} في وضع الدفاع`, "hl");
      break;
    }
    case "wipe": {
      for(let pi=0;pi<2;pi++){
        const p = s.players[pi];
        for(let zi=0;zi<5;zi++){ if(p.monsters[zi]) await destroyMonster(p, zi, "عاصفة الفناء"); }
      }
      break;
    }
    case "tributeDestroy": {
      const t = await pickMonster(pl, "اختر وحشاً لتضحي به", {own:true});
      if(t===null||t===undefined) break;
      const m = pl.monsters[t];
      await sendToGY(pl, t, m.card, "تضحية");
      const foe = s.players[1-s.players.indexOf(pl)];
      const opts = [];
      foe.spells.forEach((sp,si)=>{ if(sp) opts.push({label:`${sp.card.n} (تعليم/فخ)`, value:{side:"s",i:si}}); });
      if(foe.field) opts.push({label:`${foe.field.card.n} (ميدان)`, value:{side:"f",i:0}});
      if(!opts.length){ H.hint("لا توجد كروت عند الخصم لتدميرها."); break; }
      const pick = await chooseFor(pl, "تعويذة التضحية", "اختر كارت الخصم الذي ستدمّره", opts, 0);
      if(pick===null) break;
      if(pick.side==="s"){ const sp = foe.spells[pick.i]; foe.gy.push(sp.card); foe.spells[pick.i]=null; log(`دُمّر ${sp.card.n}`, "bad"); }
      else { foe.gy.push(foe.field.card); foe.field=null; log(`دُمّر تعاليم الميدان`, "bad"); }
      break;
    }
    case "swords": {
      s.swords = { by: s.players.indexOf(pl), untilTurn: s.turn+5 };
      log(`${pl.name} فعّل سيوف النور: الخصم لا يهجم لثلاثة أدوار.`, "hl");
      break;
    }
    case "fusion": {
      const own = pl.monsters.map((m,i)=>({m,i})).filter(x=>x.m && !x.m.faceDown);
      const zi = freeZone(pl);
      if(own.length<2 || zi<0){ H.hint("الدمج يحتاج وحشين على ملعبك ومساحة فارغة."); break; }
      const a = await pickMonster(pl, "اختر أول وحش للدمج", {own:true, faceUp:true});
      if(a===null||a===undefined) break;
      const rest = own.filter(x=>x.i!==a);
      const b = await chooseFor(pl, "البوليمرة", "اختر الوحش الثاني",
        rest.map(x=>({label:x.m.card.n, sub:`${atkOf(pl,x.m)}/${defOf(pl,x.m)}`, value:x.i})), 0);
      if(b===null) break;
      const c1 = pl.monsters[a].card, c2 = pl.monsters[b].card;
      await sendToGY(pl, a, c1, "دمج");
      await sendToGY(pl, b, c2, "دمج");
      const fusCard = ALL["m30"];
      if(!fusCard){ log("الدمج غير متاح في المجموعة الحالية.", "bad"); break; }
      const fus = Object.assign({}, fusCard, {uid:uid()});
      const fz = freeZone(pl);
      if(fz<0){ log("لا مساحة لوحش الدمج.", "bad"); break; }
      pl.monsters[fz] = { card:fus, pos:"atk", faceDown:false, attacked:true, changed:true, summonedTurn:s.turn,
        atkBoost:0, defBoost:0, tempAtk:0, tempDef:0 };
      log(`${pl.name} دمج ${c1.n} و${c2.n} ← ${fus.n}`, "hl");
      H.showPlay && H.showPlay(fus, "دمج", false, pl);
      break;
    }
    case "darkMagicAttack": {
      const foe2 = s.players[1-s.players.indexOf(pl)];
      let n = 0;
      foe2.spells.forEach((z,i)=>{ if(z){ foe2.gy.push(z.card); foe2.spells[i]=null; n++; } });
      if(foe2.field){ foe2.gy.push(foe2.field.card); foe2.field=null; n++; }
      log(`هجوم السحر الأسود: دُمّر ${n} كارت عند ${foe2.name}`, "bad");
      break;
    }
    case "thousandKnives": {
      const foe3 = s.players[1-s.players.indexOf(pl)];
      let best = -1, bestAtk = -1;
      foe3.monsters.forEach((m,i)=>{ if(m && !m.faceDown && atkOf(foe3,m)>bestAtk){ bestAtk = atkOf(foe3,m); best = i; } });
      if(best<0){ H.hint("لا يوجد وحش مكشوف عند الخصم."); break; }
      await destroyMonster(foe3, best, "ألف سكين");
      break;
    }
    case "enemyController": {
      const foe4 = s.players[1-s.players.indexOf(pl)];
      const cands = foe4.monsters.map((m,i)=>({m,i})).filter(x=>x.m && !x.m.faceDown);
      if(!cands.length){ H.hint("لا يوجد وحش مكشوف عند الخصم."); break; }
      const pick = await chooseFor(pl, "متحكم العدو", "اختر وحش الخصم الذي سيُحوَّل للدفاع",
        cands.map(x=>({label:x.m.card.n, sub:`${atkOf(foe4,x.m)}/${defOf(foe4,x.m)}`, value:x.i})), 0);
      if(pick===null) break;
      const m = foe4.monsters[pick];
      if(m){ m.pos = "def"; log(`${m.card.n} ← وضع الدفاع`, null); }
      break;
    }
    case "changeOfHeart": {
      const foe5 = s.players[1-s.players.indexOf(pl)];
      const myZone = freeZone(pl);
      const cands5 = foe5.monsters.map((m,i)=>({m,i})).filter(x=>x.m && !x.m.faceDown)
        .sort((a,b)=>atkOf(foe5,b.m)-atkOf(foe5,a.m));
      if(!cands5.length){ H.hint("لا يوجد وحش مكشوف عند الخصم."); break; }
      if(myZone<0){ H.hint("لا توجد مساحة فاضية عندك للسيطرة."); break; }
      const pick5 = await chooseFor(pl, "تغيير القلب", "اختر وحش الخصم الذي ستسيطر عليه",
        cands5.map(x=>({label:x.m.card.n, sub:`${atkOf(foe5,x.m)}/${defOf(foe5,x.m)}`, value:x.i})), 0);
      if(pick5===null) break;
      const m5 = foe5.monsters[pick5];
      if(!m5) break;
      foe5.monsters[pick5] = null;
      m5.ctrlFrom = s.players.indexOf(foe5);
      m5.ctrlUntilTurn = s.turn;
      pl.monsters[myZone] = m5;
      log(`${pl.name} سيطر على ${m5.card.n} حتى نهاية الدور`, "hl");
      H.sfx("summon");
      break;
    }
    case "gracefulCharity": {
      await drawCard(pl, card.val||3);
      let need = 2;
      while(need>0 && pl.hand.length>0){
        if(pl.isAI){
          let worst = 0, sc = 1e9;
          pl.hand.forEach((c,i)=>{ const v = aiCardValue(c); if(v<sc){ sc=v; worst=i; } });
          const c = pl.hand.splice(worst,1)[0]; pl.gy.push(c);
          log(`${pl.name} تخلص من ${c.n} (الصدقة الجميلة)`, null);
        } else {
          const v = await H.askChoice("الصدقة الجميلة", `تخلص من ${need} كروت من يدك`,
            pl.hand.map((c,i)=>({label:c.n, sub:`${c.type==="monster"?`${c.atk}/${c.def}`:c.sub}`, value:i})));
          const idx = (v===null||v===undefined) ? 0 : v;
          const c = pl.hand.splice(idx,1)[0];
          if(c){ pl.gy.push(c); log(`تخلصت من ${c.n} (الصدقة الجميلة)`, null); }
        }
        need--; H.render();
      }
      break;
    }
  }
}

async function setSpellTrap(pl, handIdx, zoneIdx){
  const card = pl.hand[handIdx];
  if(!card || card.type==="monster") return false;
  if(!phaseGuard(pl)) return false;
  if(zoneIdx<0){ H.hint("لا توجد مساحة تعاليم/فخاخ."); return false; }
  pl.hand.splice(handIdx,1);
  pl.spells[zoneIdx] = { card, faceDown:true, setTurn:st().turn, equipTarget:null };
  log(`${pl.name} وضع كارتاً مقلوباً`, null);
  H.sfx("set");
  H.showPlay && H.showPlay(card, "وضع مقلوب", true, pl);
  H.render();
  return true;
}

/* تفعيل فخ/تعليم موضوع */
async function activateSet(pl, si){
  const s = st();
  const z = pl.spells[si];
  if(!z) return false;
  if(z.faceDown && z.card.type==="trap" && z.setTurn>=s.turn){
    H.hint("الفخ الموضوع هذا الدور لا يُفعّل قبل الدور القادم."); return false;
  }
  z.faceDown = false;
  log(`${pl.name} فعّل ${z.card.type==="trap"?"فخاً":"تعليماً"}: ${z.card.n}`, "hl");
  H.sfx("trap");
  H.showPlay && H.showPlay(z.card, z.card.type==="trap"?"فخ":"تعليم", false, pl);
  await H.fxActivate(z.card, z.card.type==="trap"?"فخ":"تعليم");
  if(z.card.type==="trap"){
    const card = z.card;
    pl.spells[si]=null; pl.gy.push(card);
    await resolveTrapEffect(card, pl, {});
    H.render();
  } else {
    // تعاليم موضوعة مقلوبة (نادرة) → تُحل كتعليم عادي
    const card = z.card;
    pl.spells[si]=null; pl.gy.push(card);
    await resolveSpell(card, pl);
  }
  return true;
}

/* ---------- تغيير الوضع ---------- */
function canChangePos(pl, zi){
  if(!pl.isAI && !isMainPhase()) return false;   // تغيير الوضع في المرحلة الرئيسية بس
  const m = pl.monsters[zi];
  if(!m || m.faceDown) return false;             // المقلوب ما بيتقلبش
  if(m.changed) return false;                    // مرة واحدة في الدور
  if(m.attacked) return false;                   // اللي ضرب ما بيتنقلش بعدها
  return true;                                   // المستدعى هذا الدور ينفع (v41)
}
async function changePos(pl, zi){
  const m = pl.monsters[zi];
  if(!canChangePos(pl, zi)) return false;
  m.pos = m.pos==="atk" ? "def" : "atk";
  m.changed = true;
  log(`${m.card.n} ← وضع ${m.pos==="atk"?"الهجوم":"الدفاع"}`, null);
  H.render();
  return true;
}

/* ---------- المعركة ---------- */
function canAttack(pl, zi){
  const s = st();
  if(!pl.isAI && s.phase!=="battle") return false;
  const m = pl.monsters[zi];
  if(!m || m.faceDown || m.pos!=="atk" || m.attacked || m.bound) return false;
  const myIdx = s.players.indexOf(pl);
  if(s.swords && s.swords.by!==myIdx && s.turn<=s.swords.untilTurn) return false;
  return true;
}
function swordsActiveFor(pl){
  const s = st();
  const myIdx = s.players.indexOf(pl);
  return !!(s.swords && s.swords.by!==myIdx && s.turn<=s.swords.untilTurn);
}
function hasDarkMagician(pl){
  return pl.monsters.some(m=>m && !m.faceDown && m.card.id==="m01");
}
function canAttackAny(pl){ return pl.monsters.some((m,zi)=>canAttack(pl,zi)); }

async function declareAttack(ai, ti){
  const s = st();
  const atkPl = ME(), defPl = FOE();
  const m = atkPl.monsters[ai];
  if(!canAttack(atkPl, ai)) return false;
  m.attacked = true;
  const target = (ti!==null && ti!==undefined) ? defPl.monsters[ti] : null;
  H.sfx("attack");
  H.render();
  if(H.fxAttack) await H.fxAttack(s.active, ai, ti);
  await H.sleep(120);

  // فخ عند إعلان الهجوم
  const r = await trapWindow(1-s.active, "attack", {attackerPl:atkPl, attackerZi:ai});
  if(r.negated){ log("الهجوم أُلغي بفخ.", null); H.render(); return true; }
  if(r.destroyed || !atkPl.monsters[ai]){ log("المهاجم دُمّر قبل وصول الضربة.", "bad"); H.render(); return true; }

  // إعادة التحقق من الهدف
  const t2 = (ti!==null && ti!==undefined) ? defPl.monsters[ti] : null;
  if(ti!==null && ti!==undefined && !t2){ log("الهدف اختفى، الهجوم ضاع.", null); H.render(); return true; }

  if(!t2){
    // هجوم مباشر
    if(monsterCount(defPl)>0){ log("لا يمكن الهجوم مباشرة وهناك وحوش.", null); return true; }
    const dir = await trapWindow(1-s.active, "directAttack", {});
    if(dir.negated){ log("الهجوم المباشر أُلغي.", null); return true; }
    const a = atkOf(atkPl, m);
    log(`${m.card.n} يهاجم مباشرة! ${a} ضرر`, "hl");
    await dealDamage(defPl, a, "هجوم مباشر");
    return true;
  }

  // كشف وحش الدفاع المقلوب
  if(t2.faceDown){ t2.faceDown = false; log(`انكشف ${t2.card.n} في وضع الدفاع`, null); H.sfx("flip"); H.render(); await H.sleep(220); }

  const a = atkOf(atkPl, m);
  if(t2.pos==="atk"){
    const d = atkOf(defPl, t2);
    log(`${m.card.n} (${a}) × ${t2.card.n} (${d})`, null);
    if(a>d){ await destroyMonster(defPl, ti, "قتال"); await dealDamage(defPl, a-d, "قتال"); }
    else if(d>a){ await destroyMonster(atkPl, ai, "قتال"); await dealDamage(atkPl, d-a, "قتال"); }
    else { log("تعادل: الوحشان يُدَمَّران", null); await destroyMonster(defPl,ti,"تعادل"); await destroyMonster(atkPl,ai,"تعادل"); }
  } else {
    const d = defOf(defPl, t2);
    log(`${m.card.n} (${a}) × دفاع ${t2.card.n} (${d})`, null);
    if(a>d){ await destroyMonster(defPl, ti, "قتال"); log("دُمّر وحش الدفاع بلا ضرر (لا اختراق)", null); }
    else if(d>a){ await dealDamage(atkPl, d-a, "ارتداد"); }
    else { log("تعادل: لا شيء يحدث", null); }
  }
  H.render();
  return true;
}

async function dealDamage(pl, amount, reason){
  if(amount<=0) return;
  // فخ تقليل الضرر
  const foeIdx = st().players.indexOf(pl)===0?1:0;
  const r = await trapWindow(foeIdx, "damage", {amount});
  if(r.negated){ log(`الضرر أُلغي بفخ.`, null); H.render(); return; }
  const wasAbove = pl.lp > 2000;
  pl.lp = Math.max(0, pl.lp - amount);
  log(`${pl.name} فقد ${amount} نقطة حياة (${reason})`, "bad");
  H.floatLP(pl, "-"+amount, "#e0574f");
  H.render();
  await H.sleep(160);
  if(!pl.isAI && H.cutin){
    if(wasAbove && pl.lp<=2000 && pl.lp>0)H.cutin("low2000");
    else if(amount>=1000)H.cutin("hit1000");
  }
  if(pl.lp<=0) await endGame(st().players.indexOf(pl)===0?1:0, "نفاد نقاط الحياة");
}

async function destroyMonster(pl, zi, reason){
  const m = pl.monsters[zi];
  if(!m) return;
  const s = st();
  const ownerIdx = s.players.indexOf(pl);
  H.sfx("destroy");
  await sendToGY(pl, zi, m.card, reason||"تدمير");
  // فخ "نداء الفجر"
  const r = await trapWindow(ownerIdx, "ownDestroyed", {});
}

/* ---------- نافذة الفخاخ ---------- */
function trapUsable(z, trigger, ctx){
  if(z && z.card && z.card.eff==="destroySummoned" && trigger==="oppSummon" && ctx && ctx.atk!==undefined
     && ctx.atk < (z.card.val||0)) return false;
  if(!z || !z.faceDown || z.card.type!=="trap") return false;
  if(z.card.trg!==trigger) return false;
  if(z.setTurn>=st().turn) return false;
  if(trigger==="oppSummon" && ctx.atk<2000) return false;
  if(trigger==="attack" && !ctx.attackerZi && ctx.attackerZi!==0) return false;
  if(trigger==="directAttack" && monsterCount(P(1-st().active))>0) return false;
  if(trigger==="oppSpell" && ctx.card.sub!=="عادية") return false;
  return true;
}

async function trapWindow(defIdx, trigger, ctx){
  const s = st();
  const pl = s.players[defIdx];
  let out = {negated:false, destroyed:false};
  for(let guard=0; guard<4; guard++){
    const cands = [];
    pl.spells.forEach((z,si)=>{ if(trapUsable(z, trigger, ctx)) cands.push({z, si}); });
    if(!cands.length) return out;

    let pick = null;
    if(pl.isAI){
      pick = aiPickTrap(cands, trigger, ctx, pl);
    } else {
      const choices = cands.map(c=>({label:c.z.card.n, sub:c.z.card.desc, value:c.si}));
      choices.push({label:"لا، شكراً", sub:"اترك الفرصة", value:-1});
      const v = await H.askChoice("فرصة فخ", "يمكنك تفعيل فخ الآن", choices);
      pick = (v===null||v===-1) ? null : cands.find(c=>c.si===v);
    }
    if(!pick) return out;

    const z = pick.z;
    const card = z.card;
    pl.spells[pick.si]=null; pl.gy.push(card);
    log(`${pl.name} فعّل فخاً: ${card.n}`, "hl");
    H.sfx("trap");
    H.showPlay && H.showPlay(card, "فخ", false, pl);
    await H.fxActivate(card, "فخ");
    H.render();
    await H.sleep(220);
    const res = await resolveTrapEffect(card, pl, ctx);
    if(res && res.negate) out.negated = true;
    if(res && res.destroyed) out.destroyed = true;
    if(out.negated) return out;
  }
  return out;
}

async function resolveTrapEffect(card, pl, ctx){
  if(H.fxResolve) await H.fxResolve(card, pl);
  const s = st();
  const foe = s.players[1-s.players.indexOf(pl)];
  switch(card.eff){
    case "negateDestroy": {
      if(ctx.attackerPl && ctx.attackerZi!==undefined){
        await destroyMonster(ctx.attackerPl, ctx.attackerZi, "فخ الحفر");
        return {negate:true, destroyed:true};
      }
      return {negate:true};
    }
    case "negateAttack": return {negate:true};
    case "negateDamage": return {negate:true};
    case "negateSpell": return {negate:true};
    case "destroySummoned": {
      if(ctx.pl && ctx.zi!==undefined && (ctx.atk===undefined || ctx.atk>=(card.val||0))){
        await destroyMonster(ctx.pl, ctx.zi, "حفرة الفخ"); return {destroyed:true};
      }
      return {};
    }
    case "mirrorForce": {
      const att = ctx.attackerPl || foe;
      att.monsters.forEach((m,i)=>{ if(m && m.pos==="atk" && !m.faceDown) m._mf = true; });
      for(let i=0;i<5;i++){ if(att.monsters[i] && att.monsters[i]._mf) await destroyMonster(att, i, "قوة المرآة"); }
      return {negate:true};
    }
    case "crushVirus": {
      const att2 = ctx.attackerPl || foe;
      for(let i=0;i<5;i++){
        const m = att2.monsters[i];
        if(m && !m.faceDown && atkOf(att2,m)>=1500) await destroyMonster(att2, i, "فيروس سحق الكروت");
      }
      return {};
    }
    case "bind": {
      if(ctx.attackerPl && ctx.attackerZi!==undefined){
        const m = ctx.attackerPl.monsters[ctx.attackerZi];
        if(m){ m.bound = true; log(`${m.card.n} مقيّد: لا يهاجم بعدها.`, "bad"); H.render(); }
      }
      return {negate:true};
    }
    case "weakenAttacker": {
      if(ctx.attackerPl && ctx.attackerZi!==undefined){
        const m = ctx.attackerPl.monsters[ctx.attackerZi];
        if(m){ m.tempAtk -= card.val; log(`${m.card.n} يفقد ${card.val} هجوم`, null); H.render(); }
      }
      return {};
    }
    case "weakenAll": {
      foe.monsters.forEach(m=>{ if(m && m.pos==="atk") m.tempAtk -= card.val; });
      log(`كل وحوش ${foe.name} في وضع الهجوم تفقد ${card.val}`, null);
      H.render();
      return {};
    }
    case "summonLow": {
      const zi = freeZone(pl);
      if(zi<0) return {};
      const idx = pl.deck.findIndex(c=>c.type==="monster" && c.atk<=card.val);
      if(idx<0) return {};
      const c = pl.deck.splice(idx,1)[0];
      pl.monsters[zi] = { card:c, pos:"def", faceDown:false, attacked:true, changed:true, summonedTurn:s.turn, atkBoost:0,defBoost:0,tempAtk:0,tempDef:0 };
      log(`${pl.name} استدعى ${c.n} من المجموعة في وضع الدفاع`, "hl");
      H.render();
      return {};
    }
  }
  return {};
}

/* ---------- اختيارات ---------- */
async function chooseFor(pl, title, text, choices, aiIdx){
  if(!choices || !choices.length) return null;
  if(pl.isAI){
    const i = Math.max(0, Math.min(aiIdx||0, choices.length-1));
    return choices[i].value;
  }
  return await H.askChoice(title, text, choices);
}
async function pickMonster(pl, msg, opt){
  const s = st();
  const cands = [];
  pl.monsters.forEach((m,zi)=>{
    if(!m) return;
    if(opt.faceUp && m.faceDown) return;
    if(opt.fam && m.card.fam!==opt.fam) return;
    cands.push({pl, zi, plIdx:s.players.indexOf(pl)});
  });
  if(!cands.length) return null;
  if(pl.isAI) return aiPickOwnTarget(cands, opt);
  if(cands.length===1) return cands[0].zi;
  const v = await H.askTarget(msg, cands.map(c=>({plIdx:c.plIdx, zi:c.zi, label:`${c.pl.monsters[c.zi].card.n}`})));
  if(!v) return null;
  const c = cands.find(x=>x.plIdx===v.plIdx && x.zi===v.zi);
  return c ? c.zi : null;
}

async function pickAnyFaceUp(maxAtk, msg){
  const s = st();
  const cands = [];
  s.players.forEach((pl,pi)=> pl.monsters.forEach((m,zi)=>{
    if(m && !m.faceDown && atkOf(pl,m)<=maxAtk) cands.push({plIdx:pi, zi, pl, m});
  }));
  if(!cands.length) return null;
  const me = ME();
  if(me.isAI){
    const pick = aiPickEnemyTarget(cands, me);
    return pick ? {pl:cands.find(c=>c.plIdx===pick.plIdx&&c.zi===pick.zi).pl, zi:pick.zi} : null;
  }
  const v = await H.askTarget(msg, cands.map(c=>({plIdx:c.plIdx, zi:c.zi, label:c.m.card.n})));
  if(v===null) return null;
  const c = cands.find(x=>x.plIdx===v.plIdx&&x.zi===v.zi);
  return c? {pl:c.pl, zi:c.zi} : null;
}

async function pickAnyDef(msg){
  const s = st();
  const cands = [];
  s.players.forEach((pl,pi)=> pl.monsters.forEach((m,zi)=>{
    if(m && (m.faceDown || m.pos==="def")) cands.push({plIdx:pi, zi, pl, m});
  }));
  if(!cands.length) return null;
  const me = ME();
  if(me.isAI){
    const pick = aiPickEnemyTarget(cands, me);
    if(!pick) return null;
    const c = cands.find(x=>x.plIdx===pick.plIdx&&x.zi===pick.zi);
    return c? {pl:c.pl, zi:c.zi} : null;
  }
  const v = await H.askTarget(msg, cands.map(c=>({plIdx:c.plIdx, zi:c.zi, label:c.m.card.n})));
  if(v===null) return null;
  const c = cands.find(x=>x.plIdx===v.plIdx&&x.zi===v.zi);
  return c? {pl:c.pl, zi:c.zi} : null;
}

/* ---------- نهاية الدور ---------- */
async function endPhaseDiscard(){
  const pl = ME();
  while(pl.hand.length>6){
    if(pl.isAI){
      let worst = 0, score = 1e9;
      pl.hand.forEach((c,i)=>{ const v = aiCardValue(c); if(v<score){score=v;worst=i;} });
      const c = pl.hand.splice(worst,1)[0]; pl.gy.push(c);
      log(`${pl.name} تخلص من ${c.n} (حد اليد)`, null);
    } else {
      const v = await H.askChoice("حد اليد", `يدك ${pl.hand.length} كروت، يجب التخلص من ${pl.hand.length-6}`,
        pl.hand.map((c,i)=>({label:c.n, sub:`${c.type==="monster"?`${c.atk}/${c.def}`:c.sub}`, value:i})));
      if(v===null) break;
      const c = pl.hand.splice(v,1)[0]; pl.gy.push(c);
    }
    H.render();
  }
}


/* ---------- v53: انتقال المرحلة — ثانية كاملة بأنيميشن ---------- */
async function phaseTo(p){
  const s = st();
  while(s.phtrans){ await H.sleep(40); }          /* لو فيه انتقال شغال، استنى ما يخلص */
  s.phtrans = 1;
  try{
    H.render();
    await H.sleep(500);   /* v54: نصف ثانية */
    s.phase = p;
    const nm = (typeof PHASE_AR==="object" && PHASE_AR[p]) || p;
    H.phaseAnim && H.phaseAnim(nm);   /* v56: اللافتة بتتغيّر مع المرحلة في نفس اللحظة */
  } finally {
    s.phtrans = 0;
  }
  H.render();
}
function canAdvancePhase(){
  const s = st();
  if(s.over) return false;
  if(s.phtrans) return false;   /* v53: مفيش كليك مرحلة تاني خلال الانتقال */
  return s.phase==="main1" || s.phase==="battle" || s.phase==="main2";
}
async function nextPhase(){
  const s = st();
  if(s.over) return;
  if(s.phase==="main1"){
    await phaseTo("battle");
    H.announce && H.announce("مرحلة القتال");
    log("← مرحلة القتال.", null);
    H.hint("مرحلة القتال: اسحب وحشاً نحو وحش الخصم للهجوم.");
    H.render(); H.sfx("set"); return;
  }
  if(s.phase==="battle"){
    await phaseTo("main2");
    H.announce && H.announce("المرحلة الرئيسية ٢");
    log("← المرحلة الرئيسية ٢.", null);
    H.hint("المرحلة الرئيسية ٢: يمكنك الاستدعاء أو التفعيل ثم إنهاء الدور.");
    H.render(); H.sfx("set"); return;
  }
  if(s.phase==="main2"){ await endTurn(); return; }
}

async function endTurn(){
  const s = st();
  if(s.over) return;
  await phaseTo("end");
  H.announce && H.announce("مرحلة النهاية");
  H.render();
  log("مرحلة النهاية.", null);
  await H.sleep(220);
  await endPhaseDiscard();
  returnControlled();
  // نظّف التأثيرات المؤقتة
  s.players.forEach(pl=> pl.monsters.forEach(m=>{ if(m){ m.tempAtk=0; m.tempDef=0; } }));
  s.active = 1-s.active;
  s.turn++;
  H.render();
  await H.sleep(220);
  await beginTurn();
}

async function endGame(winnerIdx, reason){
  const s = st();
  if(s.over) return;
  s.over = true; s.winner = winnerIdx;
  log(`انتهت المباراة: ${s.players[winnerIdx].name} فاز (${reason})`, "hl");
  H.render();
  await H.sleep(400);
  if(H.cutin) H.cutin(winnerIdx===0 ? "win" : "lose");
  H.onGameOver && H.onGameOver(winnerIdx, reason);
}
