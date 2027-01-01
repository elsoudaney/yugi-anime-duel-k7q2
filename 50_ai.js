/* ================= ذكاء الخصم ================= */
function aiPace(){ return Math.max(120, 520/ (GS.speed||1)); }

function aiCardValue(c){
  if(!c) return 0;
  if(c.type==="monster") return c.atk + c.def*0.45 + c.lvl*40;
  if(c.type==="spell") return 520 + (c.eff==="wipe"?300:0);
  return 480;
}

function aiPickOwnTarget(cands, opt){
  const s = st();
  if(opt && opt.faceUp){
    // أقوى وحش للتجهيز/التقوية
    let best=null, bv=-1;
    cands.forEach(c=>{ const v=atkOf(c.pl,c.pl.monsters[c.zi]); if(v>bv){bv=v;best=c;} });
    return best ? best.zi : null;
  }
  // أضعف وحش للتضحية
  let best=null, bv=1e9;
  cands.forEach(c=>{
    const m=c.pl.monsters[c.zi];
    const v=atkOf(c.pl,m)+defOf(c.pl,m)*0.4;
    if(v<bv){bv=v;best=c;}
  });
  return best ? best.zi : null;
}

function aiPickEnemyTarget(cands, me){
  const meIdx = st().players.indexOf(me);
  let best=null, bv=-1;
  cands.forEach(c=>{
    const enemy = c.plIdx!==meIdx;
    const m=c.pl.monsters[c.zi];
    let v = (m.faceDown? 900 : atkOf(c.pl,m)) + (enemy?600:0);
    if(m.faceDown) v = 800;
    if(v>bv){bv=v;best=c;}
  });
  return best ? {plIdx:best.plIdx, zi:best.zi} : null;
}

function aiPickTrap(cands, trigger, ctx, pl){
  const s = st();
  const diff = GS.diff;
  const best = cands.slice().sort((a,b)=>aiTrapScore(b,trigger,ctx)-aiTrapScore(a,trigger,ctx))[0];
  if(!best) return null;
  const score = aiTrapScore(best, trigger, ctx);
  if(diff==="easy") return Math.random()<0.45 ? best : null;
  if(score<=0) return null;
  return best;
}

function aiTrapScore(c, trigger, ctx){
  const card = c.z.card, s = st();
  const myIdx = s.players.findIndex(p=>!p.isAI);
  const me = s.players.find(p=>p.isAI);
  switch(card.eff){
    case "negateDestroy": {
      const m = ctx.attackerPl && ctx.attackerPl.monsters[ctx.attackerZi];
      return m ? 60 + atkOf(ctx.attackerPl,m)/40 : 40;
    }
    case "negateDamage": {
      const amt = ctx.amount||0;
      if(me && me.lp - amt <= 0) return 999;
      return amt>=800 ? 50 + amt/50 : -10;
    }
    case "destroySummoned": return 90;
    case "weakenAttacker": {
      const m = ctx.attackerPl && ctx.attackerPl.monsters[ctx.attackerZi];
      if(!m) return -10;
      return atkOf(ctx.attackerPl,m) >= card.val ? 35 : -20;
    }
    case "weakenAll": return 30;
    case "negateAttack": return ctx.directDamage ? 70 : 25;
    case "negateSpell": {
      const sp = ctx.card;
      if(!sp) return 0;
      if(sp.eff==="wipe") return 200;
      if(sp.eff==="destroyLow"||sp.eff==="destroyDef") return 120;
      if(sp.eff==="draw"||sp.eff==="drawHeal") return 60;
      if(sp.eff==="revive") return 40;
      return 20;
    }
    case "summonLow": return freeZone(me)>=0 ? 55 : -1;
  }
  return 10;
}

/* ---------- دور الذكاء الاصطناعي ---------- */
async function aiTurn(){
  const s = st();
  const me = ME();
  if(!me.isAI) return;
  GS.busy = true;
  try{
    await H.sleep(aiPace());
    s.phase = "main1"; H.render();
    await aiMainPhase(me);
    if(s.over) return;
    s.phase = "battle"; H.render();
    await H.sleep(aiPace());
    await aiBattlePhase(me);
    if(s.over) return;
    s.phase = "main2"; H.render();
    await H.sleep(aiPace());
    await endTurn();
  } finally { GS.busy = false; }
}

async function aiMainPhase(me){
  const s = st();
  const foe = s.players[1-s.players.indexOf(me)];
  const diff = GS.diff;

  /* 1) تعاليم من اليد */
  let guard = 0;
  while(guard++ < 6){
    if(s.over) return;
    let bestI = -1, bestScore = -1;
    me.hand.forEach((c,i)=>{
      if(c.type!=="spell") return;
      if(!canActivateFromHand(me,c)) return;
      const sc = aiSpellScore(c, me, foe);
      if(sc>bestScore){bestScore=sc;bestI=i;}
    });
    if(bestI<0 || bestScore<=0) break;
    if(diff==="easy" && Math.random()<0.35) break;
    const ok = await activateSpell(me, bestI, freeSpell(me));
    if(!ok) break;
    H.render();
    await H.sleep(aiPace());
  }

  /* 2) استدعاء/وضع وحش */
  if(!me.normalUsed && freeZone(me)>=0){
    const monsters = me.hand.map((c,i)=>({c,i})).filter(x=>x.c.type==="monster");
    if(monsters.length){
      const count = monsterCount(me);
      const scored = monsters.map(x=>{
        const need = tributesNeeded(x.c.lvl);
        const feasible = need<=count && (need===0 || count>=need);
        let cost = 0;
        if(need>0){
          const sorted = me.monsters.filter(Boolean).map(m=>({m, v:atkOf(me,m)+defOf(me,m)*0.4})).sort((a,b)=>a.v-b.v);
          for(let k=0;k<need;k++) cost += sorted[k] ? sorted[k].v : 0;
        }
        let score = x.c.atk + x.c.def*0.35 - cost*0.95;
        if(x.c.def > x.c.atk*1.25) score += 150; // وحش دفاعي جيد
        return {x, need, feasible, score};
      }).filter(o=>o.feasible).sort((a,b)=>b.score-a.score);

      const top = scored[0];
      if(top && (diff!=="easy" || Math.random()<0.7)){
        const c = top.x.c;
        const wantSet = c.def > c.atk*1.25 && c.atk < 1200;
        let tribs = [];
        if(top.need>0){
          const sorted = me.monsters.map((m,i)=>({i, v:m? atkOf(me,m)+defOf(me,m)*0.4 : 1e9})).filter(o=>me.monsters[o.i]).sort((a,b)=>a.v-b.v);
          tribs = sorted.slice(0,top.need).map(o=>o.i);
        }
        const zi = freeZone(me);
        const before = monsterCount(me);
        if(wantSet) await setMonster(me, top.x.i, zi, tribs);
        else await summonMonster(me, top.x.i, zi, tribs);
        H.render();
        await H.sleep(aiPace());
      }
    }
  }

  /* 3) وضع تعاليم/فخاخ مقلوبة */
  const setLimit = diff==="hard" ? 2 : 1;
  let setCount = 0;
  while(setCount<setLimit && freeSpell(me)>=0){
    const idx = me.hand.findIndex(c=>c.type==="trap" || (c.type==="spell" && (c.eff==="pump"||c.eff==="fieldAtk")));
    if(idx<0) break;
    if(diff==="easy" && Math.random()<0.5) break;
    await setSpellTrap(me, idx, freeSpell(me));
    setCount++;
    await H.sleep(aiPace());
  }

  /* 4) تغيير الأوضاع للدفاع إذا كانت القوة ضعيفة */
  if(diff!=="easy"){
    for(let zi=0;zi<5;zi++){
      const m = me.monsters[zi];
      if(!m || m.faceDown) continue;
      if(m.pos==="atk" && canChangePos(me,zi)){
        const myA = atkOf(me,m);
        const threat = foe.monsters.filter(Boolean).map(x=>atkOf(foe,x)).sort((a,b)=>b-a)[0]||0;
        if(myA < threat && m.card.def > myA){
          await changePos(me, zi);
          await H.sleep(aiPace()/2);
        }
      }
    }
  }
}

function aiSpellScore(c, me, foe){
  const myMon = me.monsters.filter(Boolean);
  const foeMon = foe.monsters.filter(Boolean);
  switch(c.eff){
    case "changeOfHeart": {
      const t = foeMon.filter(m=>!m.faceDown).sort((a,b)=>atkOf(foe,b)-atkOf(foe,a))[0];
      return (t && freeZone(me)>=0) ? 50 + Math.min(45, atkOf(foe,t)/60) : -5;
    }
    case "gracefulCharity": return me.hand.length<=3 ? 65 : 40;
    case "draw": return me.hand.length<=4 ? 70 : 45;
    case "drawHeal": return me.hand.length<=5 ? 50 : 25;
    case "heal": return me.lp<8000 ? 80 : 0;
    case "destroyLow": {
      const t = foeMon.filter(m=>!m.faceDown && atkOf(foe,m)<=c.val).sort((a,b)=>atkOf(foe,b)-atkOf(foe,a))[0];
      return t ? 60 + atkOf(foe,t)/50 : -5;
    }
    case "destroyDef": {
      const t = foeMon.filter(m=>m.faceDown||m.pos==="def")[0];
      return t ? 55 : -5;
    }
    case "pump": return myMon.length ? (foeMon.length? 40: 30) : -5;
    case "equipAtk": return myMon.length ? 42 : -5;
    case "equipAD": {
      const t = myMon.filter(m=>!m.faceDown && m.card.fam===c.fam)[0];
      return t ? 44 : -5;
    }
    case "burn": return 55;
    case "fissure": {
      const t = foeMon.filter(m=>!m.faceDown).sort((a,b)=>atkOf(foe,a)-atkOf(foe,b))[0];
      return t ? 62 : -5;
    }
    case "equipDef": return myMon.length && me.lp<12000 ? 30 : 10;
    case "fieldAtk": return hasFieldSpell(me) ? 0 : (myMon.length? 48: 20);
    case "wipe": {
      const mine = myMon.length, theirs = foeMon.length;
      return theirs>mine ? 75 : (theirs>=2 && mine===0 ? 60 : -10);
    }
    case "revive": {
      const dead = me.gy.filter(x=>x.type==="monster");
      return dead.length && freeZone(me)>=0 ? 65 : -5;
    }
    case "tributeDestroy": {
      return (myMon.length>=2 && (foe.spells.some(Boolean)||foe.field)) ? 40 : -10;
    }
  }
  return 0;
}

async function aiBattlePhase(me){
  const s = st();
  const foe = s.players[1-s.players.indexOf(me)];
  const diff = GS.diff;
  let guard = 0;
  while(guard++ < 6){
    if(s.over) return;
    const attackers = me.monsters.map((m,zi)=>({m,zi})).filter(o=>o.m && canAttack(me,o.zi));
    if(!attackers.length) return;
    // رتّب بالأقوى
    attackers.sort((a,b)=>atkOf(me,b.m)-atkOf(me,a.m));
    const A = attackers[0];
    const myA = atkOf(me, A.m);
    const foeMon = foe.monsters.map((m,zi)=>({m,zi})).filter(o=>o.m);

    if(!foeMon.length){
      if(diff==="easy" && Math.random()<0.25) return;
      await declareAttack(A.zi, null);
      await H.sleep(aiPace());
      continue;
    }
    // اختر هدفاً
    let target = null;
    const faceDown = foeMon.filter(o=>o.m.faceDown);
    const faceUp = foeMon.filter(o=>!o.m.faceDown);
    // الأضعف في الهجوم
    const beatable = faceUp.filter(o=>o.m.pos==="atk" && atkOf(foe,o.m) < myA)
                            .sort((a,b)=>atkOf(foe,b.m)-atkOf(foe,a.m));
    const beatableDef = faceUp.filter(o=>o.m.pos==="def" && defOf(foe,o.m) < myA)
                              .sort((a,b)=>defOf(foe,b.m)-defOf(foe,a.m));
    if(beatable.length) target = beatable[0];
    else if(faceDown.length) target = faceDown[0];
    else if(beatableDef.length && diff!=="easy") target = beatableDef[0];

    if(!target){
      // لا هدف آمن
      if(diff==="hard"){
        // هاجم لو الضرر المرتد أقل من 25% من نقاط حياتي
        const risky = faceUp.filter(o=>o.m.pos==="atk"||o.m.pos==="def");
        const cheapest = risky.sort((a,b)=>{
          const da = a.m.pos==="atk" ? atkOf(foe,a.m)-myA : defOf(foe,a.m)-myA;
          const db = b.m.pos==="atk" ? atkOf(foe,b.m)-myA : defOf(foe,b.m)-myA;
          return da-db;
        })[0];
        if(cheapest && me.lp > 2500 && Math.random()<0.5){ await declareAttack(A.zi, cheapest.zi); await H.sleep(aiPace()); continue; }
      }
      return;
    }
    await declareAttack(A.zi, target.zi);
    await H.sleep(aiPace());
  }
}
