/* ================= بيانات الكروت: مبارزة يوجي ضد كايبا (قواعد الأنمي) ================= */
const ATTR = {dark:"ظلام", light:"نور", earth:"أرض", water:"ماء", fire:"نار", wind:"ريح"};
const FAM_EN = {spellcaster:"Spellcaster", dragon:"Dragon", fiend:"Fiend", warrior:"Warrior",
  beast:"Beast", rock:"Rock", fairy:"Fairy", aqua:"Aqua", machine:"Machine", plant:"Plant", avian:"Winged Beast",
  beastwarrior:"Beast-Warrior", dinosaur:"Dinosaur", insect:"Insect", thunder:"Thunder", zombie:"Zombie"};
const ATTR_EN = {dark:"DARK", light:"LIGHT", earth:"EARTH", water:"WATER", fire:"FIRE", wind:"WIND"};
const FAM_AR = {spellcaster:"ساحر", dragon:"تنين", fiend:"شيطان", warrior:"محارب", beast:"وحش",
  rock:"صخر", fairy:"جنّي", aqua:"مائي", machine:"آلة", plant:"نبات", avian:"طائر",
  beastwarrior:"محارب وحوش", dinosaur:"ديناصور", insect:"حشرة", thunder:"صاعق", zombie:"زومبي"};

/* ================= المجموعات (Sets) ================= */
const SETS = [
  {id:"base", n:"المجموعة الأساسية", en:"Base Game", date:null,
   desc:"كروت اللعبة الأصلية: ساحر الظلام والتنين الأبيض وما بُني عليها."},
  {id:"vol1", n:"Vol.1", en:"Vol.1", date:"1999-02-04",
   desc:"أول مجموعة في لعبة الورق الرسمية (OCG) — 40 كارتاً: 30 وحشاً عادياً و10 تعاليم وفخ."},
  {id:"vol2", n:"Vol.2", en:"Vol.2", date:"1999-03-27",
   desc:"ثاني مجموعة رسمية (OCG) — 40 كارتاً: 30 وحشاً و10 تعاليم. الدفعة الأولى: 20 كارتاً."}
];
function setById(id){ return SETS.find(s=>s.id===id) || SETS[0]; }
function cardsOfSet(id){ return Object.values(ALL).filter(c=>c.set===id).sort((a,b)=>(a.ord||99)-(b.ord||99)); }

/* الوحوش بقيم الأنمي: lvl مستوى، atk/def */
const MONSTERS = [
  /* ---- وحوش يوجي ---- */
  {id:"m01", n:"فارس الظلام", ar:"فارس الظلام", en:"Dark Magician", set:"vol1", ord:2, fam:"spellcaster", attr:"dark", lvl:7, atk:2500, def:2100,
   pal:["#1b1436","#8b5cf6","#d8c7ff"], desc:"فارس الظلام الأعظم. لا يوجد وحش في العالم يضاهيه سحراً."},
  {id:"m02", n:"عملاق القرنين", ar:"عملاق القرنين", fam:"fiend", attr:"dark", lvl:6, atk:2500, def:1200,
   pal:["#241026","#b14bd8","#f0c8ff"], desc:"شيطان الصاعقة. يستدعى بصوت واحد فقط، ومن يستدعيه لا يستدعيه مرتين."},
  {id:"m03", n:"السيّاف الحارس", ar:"السيّاف الحارس", fam:"warrior", attr:"earth", lvl:4, atk:1400, def:1200,
   pal:["#1c2a1a","#6fbf5a","#d8ffc4"], desc:"فارس من عصر آخر، سيفه لم يخن صاحبه يوماً."},
  {id:"m04", n:"كوريبوه", ar:"كوريبوه", fam:"fiend", attr:"dark", lvl:1, atk:300, def:200,
   pal:["#2a1c10","#c98a3a","#ffe1b0"], desc:"صغير وضعيف، لكنه يحمي صاحبه عندما لا يفعل أحد."},
  {id:"m05", n:"غايا، الفارس العنيف", ar:"غايا، الفارس العنيف", en:"Gaia The Fierce Knight", set:"vol1", ord:3, fam:"warrior", attr:"earth", lvl:7, atk:2300, def:2100,
   pal:["#2a1a24","#c85a8a","#ffd0e4"], desc:"فارس يركض أسرع من الريح، ورمحه لا يخطئ."},
  {id:"m06", n:"قوّة التنّين", ar:"قوّة التنّين", fam:"dragon", attr:"dark", lvl:5, atk:2000, def:1500,
   pal:["#1a1a2e","#6b4bff","#c0b0ff"], desc:"تنين ملعون، أنفاسه تترك أرضاً لا تنبت شيئاً."},
  {id:"m07", n:"الوحش الأخضر", ar:"الوحش الأخضر", fam:"fiend", attr:"dark", lvl:4, atk:1300, def:1400,
   pal:["#201a30","#7a6bd8","#d0c8ff"], desc:"شيطان صغير سريع، يعضّ قبل أن تراه."},
  {id:"m08", n:"الفتاة الغامضة", ar:"الفتاة الغامضة", fam:"fairy", attr:"light", lvl:4, atk:800, def:2000,
   pal:["#16202e","#8fd8ff","#e8f8ff"], desc:"جنّية هادئة، دفاعها أقوى من هجوم أي وحش قريب."},
  {id:"m09", n:"الجنديّ الحجريّ العملاق", ar:"الجنديّ الحجريّ العملاق", fam:"rock", attr:"earth", lvl:3, atk:1300, def:2000,
   pal:["#22242c","#a8a090","#e8e0d0"], desc:"صخرة تمشي. حين يقف مكانه لا يعبر منه شيء."},
  {id:"m10", n:"التنّين المجنّح حامي الحصن", ar:"التنّين المجنّح حامي الحصن", fam:"dragon", attr:"wind", lvl:4, atk:1400, def:1200,
   pal:["#1c2436","#5aa9e6","#d0ecff"], desc:"يحرس أعلى برج في القلعة، ولا ينزل إلا للقتال."},
  {id:"m11", n:"القندس المحارب", ar:"القندس المحارب", fam:"beast", attr:"earth", lvl:4, atk:1200, def:1500,
   pal:["#221c14","#a8874a","#f0dcb0"], desc:"محارب بسيط بدرع من الخشب، يقف في وجه ما هو أكبر منه."},
  {id:"m12", n:"فتاة الظلام العجيبة", ar:"فتاة الظلام العجيبة", fam:"spellcaster", attr:"dark", lvl:6, atk:2000, def:1700,
   pal:["#1e1636","#f08ad0","#ffe0f4"], desc:"تلميذة فارس الظلام. تزداد قوتها بكل ساحر في المقبرة."},
  {id:"m13", n:"غزال ملك الوحوش الأسطوريّة", ar:"غزال ملك الوحوش الأسطوريّة", fam:"beast", attr:"earth", lvl:4, atk:1500, def:1200,
   pal:["#241c12","#d8a24a","#ffe9bf"], desc:"ملك الوحوش الأسطورية، يظهر حين يحتاجه صاحبه."},
  {id:"m14", n:"برفومت", ar:"برفومت", fam:"fiend", attr:"dark", lvl:5, atk:1400, def:1800,
   pal:["#1c1c2c","#9b6bff","#ded0ff"], desc:"شيطان بقرون، يفتح الطريق لوحش أعظم."},

  /* ---- وحوش كايبا ---- */
  {id:"m15", n:"التنين الأبيض أزرق العينين", ar:"التنين الأبيض أزرق العينين", fam:"dragon", attr:"light", lvl:8, atk:3000, def:2500,
   pal:["#141c33","#eaf2ff","#7fb0ff"], desc:"أقوى تنين. هجومه 3000 لا يقف أمامه شيء تقريباً."},
  {id:"m16", n:"المغوار الشرس", ar:"المغوار الشرس", fam:"beast", attr:"dark", lvl:4, atk:1900, def:1200,
   pal:["#1e1a24","#c04b6b","#ffd0dc"], desc:"وحش كايبا المفضل في الاستدعاء الأول. 1900 هجوم بلا تضحية."},
  {id:"m17", n:"ثور المعركة", ar:"ثور المعركة", fam:"beast", attr:"earth", lvl:4, atk:1700, def:1000,
   pal:["#241c1a","#d06b4a","#ffd8c0"], desc:"ثور بفأس، يحطم أي وحش أقل منه قوة."},
  {id:"m18", n:"لاجين - مارد المصباح", ar:"لاجين - مارد المصباح", fam:"fiend", attr:"dark", lvl:4, atk:1800, def:1000,
   pal:["#181c2e","#4bd0c0","#d0fff8"], desc:"جني يخرج من مصباح، يطيع من يملك المصباح فقط."},
  {id:"m19", n:"القيصر الوقح", ar:"القيصر الوقح", fam:"beast", attr:"earth", lvl:5, atk:1800, def:1600,
   pal:["#201a26","#a05bd8","#e8d0ff"], desc:"وحش قيصر يهاجم بذراعين لا تخطئان."},
  {id:"m20", n:"فرس البحر كايزر", ar:"فرس البحر كايزر", fam:"aqua", attr:"light", lvl:4, atk:1700, def:1650,
   pal:["#122436","#5fd8e0","#d8fbff"], desc:"يُستخدم تضحية واحدة لاستدعاء تنين النور."},
  {id:"m21", n:"التنّين الرمّاح", ar:"التنّين الرمّاح", fam:"dragon", attr:"wind", lvl:4, atk:1900, def:0,
   pal:["#16202a","#6bd0ff","#e0f8ff"], desc:"يهجم بقوة 1900 لكن دفاعه صفر: لا يقف في وجه ضربة."},
  {id:"m22", n:"التنّين اللامع", ar:"التنّين اللامع", fam:"dragon", attr:"wind", lvl:4, atk:1900, def:1600,
   pal:["#141e2e","#8fd8ff","#eaf8ff"], desc:"تنين من الجواهر، لمعانه يفضح مكانه قبل هجومه."},
  {id:"m23", n:"ساڠي المهرّج الشرّير", ar:"ساڠي المهرّج الشرّير", fam:"spellcaster", attr:"dark", lvl:3, atk:600, def:1500,
   pal:["#1e1a2e","#a06bff","#e4d8ff"], desc:"مهرج البلاط المظلم، لا أحد يعرف من يضحك عليه."},
  {id:"m24", n:"التمساح التقنيّ الفضائيّ", ar:"التمساح التقنيّ الفضائيّ", fam:"machine", attr:"wind", lvl:5, atk:2500, def:1600,
   pal:["#1a2226","#7fd0b0","#d8fff0"], desc:"آلة على شكل تمساح، فكّها يقص الفولاذ."},

  /* ---- وحش الدمج ---- */
  {id:"m30", n:"كايميرا - الوحش الأسطوريّ الطائر", ar:"كايميرا - الوحش الأسطوريّ الطائر", fam:"beast", attr:"dark", lvl:6, atk:2100, def:1800,
   pal:["#241428","#d85ab0","#ffd0ee"], desc:"ثلاثة وحوش في واحد: غزال وبيرفوميت وجناح. لا يوجد في أي مجموعة."},
];

/* التعاليم */
const SPELLS = [
  {id:"s01", n:"وعاء الطمع", ar:"وعاء الطمع", sub:"عادية", eff:"draw", val:2,
   desc:"اسحب كارتين من مجموعتك."},
  {id:"s02", n:"ولاّدة الوحوش", ar:"ولاّدة الوحوش", sub:"عادية", eff:"revive",
   desc:"استدعِ وحشاً من مقبرتك في وضع الدفاع."},
  {id:"s03", n:"سيوف الضّوء الكاشف", ar:"سيوف الضّوء الكاشف", sub:"عادية", eff:"swords",
   desc:"خصمك لا يستطيع الهجوم لثلاثة أدوار."},
  {id:"s04", n:"الثقب الأسود", ar:"الثقب الأسود", en:"Dark Hole", set:"vol1", ord:36, sub:"عادية", eff:"wipe",
   desc:"دمّر كل الوحوش على الملعب، لك وخصمك."},
  {id:"s05", n:"الانصهار", ar:"الانصهار", sub:"عادية", eff:"fusion",
   desc:"دمج: ضحِّ بوحشين لك لاستدعاء كايميرا (2100/1800)."},
  {id:"s06", n:"هجوم فارس الظّلاّم", ar:"هجوم فارس الظّلاّم", sub:"عادية", eff:"darkMagicAttack",
   desc:"إذا كان ساحر الظلام على ملعبك: دمّر كل تعاليم وفخاخ الخصم."},
  {id:"s07", n:"الألف سكّين", ar:"الألف سكّين", sub:"عادية", eff:"thousandKnives",
   desc:"إذا كان ساحر الظلام على ملعبك: دمّر وحشاً واحداً عند الخصم."},
  {id:"s08", n:"المُتحكم بالخصم", ar:"المُتحكم بالخصم", sub:"سريعة", eff:"enemyController",
   desc:"حوّل وحش الخصم إلى وضع الدفاع."},
  {id:"s09", n:"تغيير القلب", ar:"تغيير القلب", sub:"عادية", eff:"changeOfHeart",
   desc:"خذ السيطرة على وحش واحد مكشوف عند خصمك حتى نهاية الدور."},
  {id:"s10", n:"ديان كيتو سيدة العلاج", ar:"ديان كيتو سيدة العلاج", sub:"عادية", eff:"heal", val:1000,
   desc:"استعد 1000 نقطة حياة."},
  {id:"s11", n:"الصدقة الجميلة", ar:"الصدقة الجميلة", sub:"عادية", eff:"gracefulCharity", val:3,
   desc:"اسحب 3 كروت، ثم تخلص من كارتين من يدك."},
];

/* الفخاخ */
const TRAPS = [
  {id:"t01", n:"الوجرة", ar:"الوجرة", en:"Trap Hole", set:"vol1", ord:40, trg:"oppSummon", eff:"destroySummoned", val:1000,
   desc:"عندما يستدعي الخصم وحشاً هجومه 1000 أو أكثر: دمّره."},
  {id:"t02", n:"المرآة العاكسة", ar:"المرآة العاكسة", trg:"attack", eff:"mirrorForce",
   desc:"عندما يهاجم الخصم: ألغِ الهجوم ودمّر كل وحوشه في وضع الهجوم."},
  {id:"t03", n:"إبطال الهجوم", ar:"إبطال الهجوم", trg:"attack", eff:"negateAttack",
   desc:"عندما يهاجم الخصم: ألغِ الهجوم."},
  {id:"t04", n:"الورقة الساحقة", ar:"الورقة الساحقة", trg:"attack", eff:"crushVirus",
   desc:"عندما يهاجم الخصم: دمّر كل وحوشه المكشوفة هجومها 1500 أو أكثر."},
  {id:"t05", n:"حلقة الرّبط الخارقة", ar:"حلقة الرّبط الخارقة", trg:"attack", eff:"bind",
   desc:"عندما يهاجم الخصم: ألغِ الهجوم، والوحش المهاجم لا يهاجم بعدها."},
];

/* المجموعتان */
const DECKS = [
  {id:"yugi", name:"مجموعة يوجي", desc:"ساحر الظلام والجمجمة المستدعاة: قوة وتضحيات.",
   list:["m01","m01","m02","m02","m03","m03","m10","m04","m04","m05","m06","m07","m14","m08","m08","m09","m09","m12","m13","m11",
         "s01","s07","s02","s03","s04","s05","s06","s09","s11",
         "t01","t02","t03"]},
  {id:"kaiba", name:"مجموعة كايبا", desc:"التنين الأبيض أزرق العيون: هجوم خام بلا رحمة.",
   list:["m15","m15","m15","m16","m16","m16","m17","m17","m24","m18","m18","m19","m19","m20","m20","m21","m21","m22","m22","m23",
         "s01","s01","s02","s04","s08","s10","s05",
         "t05","t04","t03"]},
];



/* ================= مجموعة Vol.1 (4 فبراير 1999 · 40 كارت) ================= */
const V1_MON = [
  {id:"v101", n:"العملاق ذو العين الواحدة", ar:"العملاق ذو العين الواحدة", en:"Hitotsu-Me Giant", set:"vol1", ord:1, fam:"beastwarrior", attr:"earth", lvl:4, atk:1200, def:1000,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"عملاق بعين واحدة وذراعين غليظتين، ضرباته لا تُحتمل."},
  {id:"v102", n:"مقبرة الماموث", ar:"مقبرة الماموث", en:"Mammoth Graveyard", set:"vol1", ord:4, fam:"dinosaur", attr:"earth", lvl:3, atk:1200, def:800,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"ماموث يحرس قبور قطيعه، لا يرحم سارقي القبور."},
  {id:"v103", n:"الناب الفضي", ar:"الناب الفضي", en:"Silver Fang", set:"vol1", ord:5, fam:"beast", attr:"earth", lvl:3, atk:1200, def:800,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"ذئب ثلجي جميل المنظر، لكنه شرس في القتال."},
  {id:"v104", n:"ستارة أهل الظلام", ar:"ستارة أهل الظلام", en:"Curtain of the Dark Ones", set:"vol1", ord:6, fam:"spellcaster", attr:"dark", lvl:2, atk:600, def:500,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"ستارة صنعها ساحر، يُقال إنها ترفع قوة الظلام."},
  {id:"v105", n:"توموزوروس", ar:"توموزوروس", en:"Tomozaurus", set:"vol1", ord:7, fam:"dinosaur", attr:"earth", lvl:2, atk:500, def:400,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"صغير لكنه شرس، يهاجم حتى أبناء جنسه."},
  {id:"v106", n:"الرمادي القاتم", ar:"الرمادي القاتم", en:"Dark Gray", set:"vol1", ord:8, fam:"beast", attr:"earth", lvl:3, atk:800, def:900,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"وحش رمادي بالكامل، قلّما رأته عين بشر."},
  {id:"v107", n:"نيموريكو", ar:"نيموريكو", en:"Nemuriko", set:"vol1", ord:9, fam:"spellcaster", attr:"dark", lvl:3, atk:800, def:700,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"كائن كالطفل يتحكم بشيطان النوم، يجرّ أعداءه إلى سبات أبدي."},
  {id:"v108", n:"يد الشيطان", ar:"يد الشيطان", en:"Fiend's Hand", set:"vol1", ord:10, fam:"zombie", attr:"dark", lvl:2, atk:600, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"أيادٍ تخرج من مستنقع الفوضى لتسحب الغافلين."},
  {id:"v109", n:"حاصد النار", ar:"حاصد النار", en:"Fire Reaper", set:"vol1", ord:11, fam:"zombie", attr:"dark", lvl:2, atk:700, def:500,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"حاصد بسهم ملتهب يحرق عدوه حتى يصير رماداً."},
  {id:"v110", n:"العشب الناري", ar:"العشب الناري", en:"Firegrass", set:"vol1", ord:12, fam:"plant", attr:"earth", lvl:2, atk:700, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"نبات ينفث النار، ينمو قرب البراكين."},
  {id:"v111", n:"إيرمور", ar:"إيرمور", en:"Eyearmor", set:"vol1", ord:13, fam:"warrior", attr:"earth", lvl:2, atk:600, def:500,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"محارب يتحول إلى مخلوقات مختلفة ليربك أعداءه."},
  {id:"v112", n:"لالا لي-أون", ar:"لالا لي-أون", en:"LaLa Li-oon", set:"vol1", ord:14, fam:"thunder", attr:"wind", lvl:2, atk:600, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"سحابة كهربائية، مطرها الحمضي يجعلها خطيرة جداً."},
  {id:"v113", n:"التنين الصغير", ar:"التنين الصغير", en:"Petit Dragon", set:"vol1", ord:15, fam:"dragon", attr:"wind", lvl:2, atk:600, def:700,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"تنين صغير الحجم، معروف بهجماته الشرسة."},
  {id:"v114", n:"قندس الشيطان", ar:"قندس الشيطان", en:"Archfiend Marmot of Nefariousness", set:"vol1", ord:16, fam:"beast", attr:"earth", lvl:2, atk:400, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"قندس جوي بقرن شيطاني وأجنحة، يهاجم برمي البلوط."},
  {id:"v115", n:"الملاك الصغير", ar:"الملاك الصغير", en:"Petit Angel", set:"vol1", ord:17, fam:"fairy", attr:"light", lvl:3, atk:600, def:900,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"جنّية صغيرة سريعة الحركة، يصعب إصابتها."},
  {id:"v116", n:"القاتل المجنّح", ar:"القاتل المجنّح", en:"Winged Cleaver", set:"vol1", ord:18, fam:"insect", attr:"earth", lvl:2, atk:700, def:700,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"قليلون يتحملون ذراعي هذا المخلوق الشبيهتين بالمنجل."},
  {id:"v117", n:"طفل الرعد", ar:"طفل الرعد", en:"Thunder Kid", set:"vol1", ord:19, fam:"thunder", attr:"wind", lvl:2, atk:700, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"يخزّن الكهرباء في جسده ويفرج عنها بقوة مدمّرة."},
  {id:"v118", n:"ميو-توكو", ar:"ميو-توكو", en:"Meotoko", set:"vol1", ord:20, fam:"beast", attr:"earth", lvl:2, atk:700, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"وحش بعين واحدة كبيرة يطلق شعاعاً كاوياً على خصمه."},
  {id:"v119", n:"ظلّ اللهب الأزرق", ar:"ظلّ اللهب الأزرق", en:"Kagemusha of the Blue Flame", set:"vol1", ord:21, fam:"warrior", attr:"earth", lvl:2, atk:800, def:400,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"بديل حاكم اللهب الأزرق، سيّاف بارع بسيف رفيع."},
  {id:"v120", n:"هيتودنشاك", ar:"هيتودنشاك", en:"Hitodenchak", set:"vol1", ord:22, fam:"aqua", attr:"water", lvl:2, atk:600, def:700,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"نجم بحر مسعور يبصق حامضاً يذيب كل شيء تقريباً."},
  {id:"v121", n:"ساعة الحياة", ar:"ساعة الحياة", en:"Hourglass of Life", set:"vol1", ord:23, fam:"fairy", attr:"light", lvl:2, atk:700, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"مخلوق يمنح القوة بدل أن يقصّر العمر."},
  {id:"v122", n:"هانيوا", ar:"هانيوا", en:"Haniwa", set:"vol1", ord:24, fam:"rock", attr:"earth", lvl:2, atk:500, def:500,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"تمثال من الطين يحرس مقبرة حاكم قديم."},
  {id:"v123", n:"الدراديك", ar:"الدراديك", en:"The Drdek", set:"vol1", ord:25, fam:"fiend", attr:"dark", lvl:3, atk:700, def:800,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"عين تسير على قدمين، مخالبها القاتلة لا تخطئ هدفها."},
  {id:"v124", n:"شمعة المصير", ar:"شمعة المصير", en:"Candle of Fate", set:"vol1", ord:26, fam:"fiend", attr:"dark", lvl:2, atk:600, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"يقرر مصير خصمه حين تنطفئ الشمعة على إصبعه."},
  {id:"v125", n:"مرآة الشيطان", ar:"مرآة الشيطان", en:"Archfiend Mirror", set:"vol1", ord:27, fam:"fiend", attr:"dark", lvl:2, atk:700, def:600,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"مرآة خبيثة تنوّم أعداءها وتُحوّل هجماتهم عن هدفها."},
  {id:"v126", n:"ملك البحر الغاضب", ar:"ملك البحر الغاضب", en:"The Furious Sea King", set:"vol1", ord:28, fam:"aqua", attr:"water", lvl:3, atk:800, def:700,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"ملك البحار السبعة، يستدعي أمواجاً عاتية تغرق العدو."},
  {id:"v127", n:"كاهن الأسرار", ar:"كاهن الأسرار", en:"Sectarian of Secrets", set:"vol1", ord:29, fam:"spellcaster", attr:"dark", lvl:2, atk:700, def:500,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"ساحر يعبد الظلام، تخدمه يد خفية تجرّ أعداءه إلى الفناء."},
  {id:"v128", n:"كوراما", ar:"كوراما", en:"Kurama", set:"vol1", ord:30, fam:"avian", attr:"wind", lvl:3, atk:800, def:800,
   pal:["#1a1726","#8f7bd0","#e0d8ff"], desc:"طائر شرس يهجم من السماء بذيل كالسوط."},
];
const V1_SPELL = [
  {id:"v129", n:"السيف الأسطوري", ar:"السيف الأسطوري", en:"Legendary Sword", set:"vol1", ord:31, sub:"تجهيز", eff:"equipAD", val:300, fam:"warrior",
   desc:"جهّز وحشاً من نوع المحارب فقط. يزيد هجومه ودفاعه 300."},
  {id:"v130", n:"أنياب الوحوش", ar:"أنياب الوحوش", en:"Beast Fangs", set:"vol1", ord:32, sub:"تجهيز", eff:"equipAD", val:300, fam:"beast",
   desc:"وحش من نوع الوحوش مجهّز بهذه البطاقة يزيد هجومه ودفاعه 300."},
  {id:"v131", n:"الكريستال البنفسجي", ar:"الكريستال البنفسجي", en:"Violet Crystal", set:"vol1", ord:33, sub:"تجهيز", eff:"equipAD", val:300, fam:"zombie",
   desc:"جهّز وحشاً من نوع الزومبي فقط. يزيد هجومه ودفاعه 300."},
  {id:"v132", n:"كتاب الفنون السرّية", ar:"كتاب الفنون السرّية", en:"Book of Secret Arts", set:"vol1", ord:34, sub:"تجهيز", eff:"equipAD", val:300, fam:"spellcaster",
   desc:"وحش من نوع الساحر مجهّز بهذه البطاقة يزيد هجومه ودفاعه 300."},
  {id:"v133", n:"قوة إله البحر", ar:"قوة إله البحر", en:"Power of Kaishin", set:"vol1", ord:35, sub:"تجهيز", eff:"equipAD", val:300, fam:"aqua",
   desc:"جهّز وحشاً من نوع المائي فقط. يزيد هجومه ودفاعه 300."},
  {id:"v134", n:"الدواء الأحمر", ar:"الدواء الأحمر", en:"Red Medicine", set:"vol1", ord:37, sub:"عادية", eff:"heal", val:500,
   desc:"استعد 500 نقطة حياة."},
  {id:"v135", n:"الشرر", ar:"الشرر", en:"Sparks", set:"vol1", ord:38, sub:"عادية", eff:"burn", val:200,
   desc:"ألحق 200 نقطة ضرر بنقاط حياة خصمك."},
  {id:"v136", n:"شقّ الأرض", ar:"شقّ الأرض", en:"Fissure", set:"vol1", ord:39, sub:"عادية", eff:"fissure", val:300,
   desc:"دمّر وحشاً مكشوفاً واحداً عند خصمك، وهو الأقل هجوماً."},
];
MONSTERS.push(...V1_MON); SPELLS.push(...V1_SPELL);

/* ================= مجموعة Vol.2 (27 مارس 1999) — الدفعة الأولى: 20 كارت ================= */
const V2_MON = [
  {id:"v201", n:"الجنّية المقدّسة", ar:"الجنّية المقدّسة", en:"Mystical Elf", set:"vol2", ord:1, fam:"spellcaster", attr:"light", lvl:4, atk:800, def:2000,
   pal:["#16202e","#8fd8ff","#e8f8ff"], desc:"جنّية من النور، دفاعها 2000 يخلّيها حصن في وش أي هجوم."},
  {id:"v202", n:"تيهون", ar:"تيهون", en:"Tyhone", set:"vol2", ord:2, fam:"avian", attr:"wind", lvl:4, atk:1200, def:1400,
   pal:["#1c2436","#5aa9e6","#d0ecff"], desc:"وحش مجنّح بينفث النار من بقه، بيحرس السما فوق القلعة."},
  {id:"v203", n:"لعنة التنّين", ar:"لعنة التنّين", en:"Curse of Dragon", set:"vol2", ord:3, fam:"dragon", attr:"dark", lvl:5, atk:2000, def:1500,
   pal:["#1b1436","#8b5cf6","#d8c7ff"], desc:"تنّين ملعون، بيظهر حيث تحترق القرى، ومبيسيبش أثر غير الرماد."},
  {id:"v204", n:"الرابتور المتوحّش", ar:"الرابتور المتوحّش", en:"Uraby", set:"vol2", ord:4, fam:"dinosaur", attr:"earth", lvl:4, atk:1500, def:800,
   pal:["#22242c","#a8a090","#e8e0d0"], desc:"ديناصور سريع، أسنانه بتحصد اللي أضعف منه في لحظة."},
  {id:"v205", n:"المسانِد في الظلال", ar:"المسانِد في الظلال", en:"Supporter in the Shadows", set:"vol2", ord:5, fam:"warrior", attr:"earth", lvl:3, atk:1000, def:1000,
   pal:["#1c2a1a","#6fbf5a","#d8ffc4"], desc:"محارب مبينش غير وقت الحاجة، بيضرب من ورا ويرجع للظل."},
  {id:"v206", n:"الزومبي الفضي أزرق العينين", ar:"الزومبي الفضي أزرق العينين", en:"Blue-Eyed Silver Zombie", set:"vol2", ord:6, fam:"zombie", attr:"dark", lvl:3, atk:900, def:700,
   pal:["#1a1a2e","#7fb0ff","#d8ecff"], desc:"زومبي بعينين زرقاوين، مبيكمّلش غير لما يتقطّع."},
  {id:"v207", n:"اللصّ الشبح الفاتن", ar:"اللصّ الشبح الفاتن", en:"The Bewitching Phantom Thief", set:"vol2", ord:7, fam:"spellcaster", attr:"dark", lvl:2, atk:700, def:700,
   pal:["#241026","#b14bd8","#f0c8ff"], desc:"لصّ بيسرق الأنفاس قبل الدهب، ومحدش شاف وشه."},
  {id:"v208", n:"لارفاس", ar:"لارفاس", en:"Larvas", set:"vol2", ord:8, fam:"beast", attr:"earth", lvl:3, atk:800, def:1000,
   pal:["#221c14","#a8874a","#f0dcb0"], desc:"وحش طيني صغير، جسمه بيبلع أي حاجة تلمسه."},
  {id:"v209", n:"الدرع الصلب", ar:"الدرع الصلب", en:"Hard Armor", set:"vol2", ord:9, fam:"warrior", attr:"earth", lvl:3, atk:300, def:1200,
   pal:["#22242c","#9aa0b0","#e8ecf4"], desc:"محارب بدرع من الحجر، هجومه ضعيف بس دفاعه مش بيتخرق."},
  {id:"v210", n:"آكل البشر", ar:"آكل البشر", en:"Man Eater", set:"vol2", ord:10, fam:"plant", attr:"earth", lvl:2, atk:800, def:600,
   pal:["#1c2a1a","#7fcf6a","#e0ffd0"], desc:"زهرة بتفتح فمها للعابرين، ومبتسيبش عضم."},
  {id:"v211", n:"روح القيثارة", ar:"روح القيثارة", en:"Spirit of the Harp", set:"vol2", ord:11, fam:"fairy", attr:"light", lvl:4, atk:800, def:2000,
   pal:["#16202e","#a8e4ff","#eefaff"], desc:"روح بتعزف على قيثارتها، ولحنها بيحمي اللي بيسمع."},
  {id:"v212", n:"تيرا، الشيطان المرعب", ar:"تيرا، الشيطان المرعب", en:"Terra the Terrible", set:"vol2", ord:12, fam:"fiend", attr:"dark", lvl:4, atk:1200, def:1300,
   pal:["#201a26","#a05bd8","#e8d0ff"], desc:"شيطان من طبقات الأرض السفلى، شايل نار في إيديه."},
  {id:"v213", n:"العنكبوت المفترس", ar:"العنكبوت المفترس", en:"Kumootoko", set:"vol2", ord:13, fam:"insect", attr:"earth", lvl:3, atk:700, def:1400,
   pal:["#1e1a24","#8f9f6a","#e8f0d0"], desc:"عنكبوت بحجم إنسان، بينسج شباكه حوالين فريسته."},
  {id:"v214", n:"الحورية الساحرة", ar:"الحورية الساحرة", en:"Enchanting Mermaid", set:"vol2", ord:14, fam:"aqua", attr:"water", lvl:3, atk:1200, def:900,
   pal:["#122436","#5fd8e0","#d8fbff"], desc:"حورية بتغنّي في الماية، واللي بيسمعها بينسى طريق الرجوع."},
  {id:"v215", n:"تنّين الدرع ذو العين الواحدة", ar:"تنّين الدرع ذو العين الواحدة", en:"One-Eyed Shield Dragon", set:"vol2", ord:15, fam:"dragon", attr:"wind", lvl:3, atk:700, def:1300,
   pal:["#1c2436","#7fb0ff","#dcecff"], desc:"تنّين بعين واحدة ودرع على ضهره، بيقف قدام الضربات من غير حركة."}
];
const V2_SPELL = [
  {id:"v216", n:"اللهيب الأخير", ar:"اللهيب الأخير", en:"Final Flame", set:"vol2", ord:16, sub:"عادية", eff:"burn", val:600,
   desc:"ألحق 600 نقطة ضرر بنقاط حياة خصمك."},
  {id:"v217", n:"دواء العفريت السرّي", ar:"دواء العفريت السرّي", en:"Goblin's Secret Remedy", set:"vol2", ord:17, sub:"عادية", eff:"heal", val:600,
   desc:"استعد 600 نقطة حياة."},
  {id:"v218", n:"الطاقة المظلمة", ar:"الطاقة المظلمة", en:"Dark Energy", set:"vol2", ord:18, sub:"تجهيز", eff:"equipAD", val:300, fam:"fiend",
   desc:"جهّز وحشاً من نوع الشيطان فقط. يزيد هجومه ودفاعه 300."},
  {id:"v219", n:"درع مدفع الليزر", ar:"درع مدفع الليزر", en:"Laser Cannon Armor", set:"vol2", ord:19, sub:"تجهيز", eff:"equipAD", val:300, fam:"insect",
   desc:"جهّز وحشاً من نوع الحشرة فقط. يزيد هجومه ودفاعه 300."},
  {id:"v220", n:"الجراثيم الشرّيرة", ar:"الجراثيم الشرّيرة", en:"Vile Germs", set:"vol2", ord:20, sub:"تجهيز", eff:"equipAD", val:300, fam:"plant",
   desc:"جهّز وحشاً من نوع النبات فقط. يزيد هجومه ودفاعه 300."}
];
MONSTERS.push(...V2_MON); SPELLS.push(...V2_SPELL);

const ALL = {};
MONSTERS.forEach(c=>{ALL[c.id]=Object.assign({type:"monster"},c)});
SPELLS.forEach(c=>{ALL[c.id]=Object.assign({type:"spell"},c)});
TRAPS.forEach(c=>{ALL[c.id]=Object.assign({type:"trap"},c)});
Object.values(ALL).forEach(c=>{ if(!c.set) c.set="base"; });
DECKS.push({id:"vol1", name:"مجموعة Vol.1", desc:"أول مجموعة رسمية (1999): 40 كارتاً كما نزلت.",
  list:cardsOfSet("vol1").map(c=>c.id)});

/* عدد التضحيات المطلوبة للمستوى (قواعد الأنمي) */
function tributesNeeded(lvl){ if(lvl<=4) return 0; if(lvl<=6) return 1; return 2; }
