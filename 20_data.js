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
  {id:"vol1", n:"Vol.1", en:"Vol.1", date:"1999-02-04",
   desc:"أول مجموعة في لعبة الورق الرسمية (OCG) — 40 كارتاً: 30 وحشاً عادياً و10 تعاليم وفخ."}
];
function setById(id){ return SETS.find(s=>s.id===id) || SETS[0]; }
function cardsOfSet(id){ return Object.values(ALL).filter(c=>c.set===id).sort((a,b)=>(a.ord||99)-(b.ord||99)); }

/* الوحوش بقيم الأنمي: lvl مستوى، atk/def */
const MONSTERS = [
  /* ---- وحوش يوجي ---- */
  {id:"m01", n:"فارس الظلام", ar:"فارس الظلام", en:"Dark Magician", set:"vol1", ord:2, fam:"spellcaster", attr:"dark", lvl:7, atk:2500, def:2100,
   pal:["#1b1436","#8b5cf6","#d8c7ff"], desc:"فارس الظلام الأعظم. لا يوجد وحش في العالم يضاهيه سحراً."},
  {id:"m05", n:"غايا، الفارس العنيف", ar:"غايا، الفارس العنيف", en:"Gaia The Fierce Knight", set:"vol1", ord:3, fam:"warrior", attr:"earth", lvl:7, atk:2300, def:2100,
   pal:["#2a1a24","#c85a8a","#ffd0e4"], desc:"فارس يركض أسرع من الريح، ورمحه لا يخطئ."},
  /* ---- وحوش كايبا ---- */
  /* ---- وحش الدمج ---- */
  ];

/* التعاليم */
const SPELLS = [
  {id:"s04", n:"الثقب الأسود", ar:"الثقب الأسود", en:"Dark Hole", set:"vol1", ord:36, sub:"عادية", eff:"wipe",
   desc:"دمّر كل الوحوش على الملعب، لك وخصمك."},
  ];

/* الفخاخ */
const TRAPS = [
  {id:"t01", n:"الوجرة", ar:"الوجرة", en:"Trap Hole", set:"vol1", ord:40, trg:"oppSummon", eff:"destroySummoned", val:1000,
   desc:"عندما يستدعي الخصم وحشاً هجومه 1000 أو أكثر: دمّره."},
  ];

/* المجموعتان */
const DECKS = [
  {id:"yugi", name:"مجموعة يوجي", desc:"ساحر الظلام وغايا: قوة وتضحيات.",
   list:["m01","m01","v103","v103","m05","v101","v102","v104","v105","v106","v107","v108","v109","v110","v111","v112","v113","v114","v115","v116",
         "v117","v118","v119","v120","v121","v122","v123","v124","v125","v126",
         "s04","s04","v129","v130","v131","v132","v133","v134","v135","v136","t01","t01"]},
  {id:"kaiba", name:"مجموعة كايبا", desc:"ضغط بالوحوش القوية والتجهيزات.",
   list:["m05","m05","v126","v126","v128","v128","v127","v127","v125","v124","v123","v122","v121","v120","v119","v118","v117","v116","v115","v114",
         "v113","v112","v111","v110","v101",
         "v129","v130","v131","v132","v133","v133","v134","v134","v135","v135","v136","v136","t01","t01","t01"]},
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
  ];
const V2_SPELL = [
  ];

const ALL = {};
MONSTERS.forEach(c=>{ALL[c.id]=Object.assign({type:"monster"},c)});
SPELLS.forEach(c=>{ALL[c.id]=Object.assign({type:"spell"},c)});
TRAPS.forEach(c=>{ALL[c.id]=Object.assign({type:"trap"},c)});
Object.values(ALL).forEach(c=>{ if(!c.set) c.set="base"; });
DECKS.push({id:"vol1", name:"مجموعة Vol.1", desc:"أول مجموعة رسمية (1999): 40 كارتاً كما نزلت.",
  list:cardsOfSet("vol1").map(c=>c.id)});

/* عدد التضحيات المطلوبة للمستوى (قواعد الأنمي) */
function tributesNeeded(lvl){ if(lvl<=4) return 0; if(lvl<=6) return 1; return 2; }
