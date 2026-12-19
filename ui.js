// ---------- Graft UI. Engine (engine.js) and artwork (art.js) are inlined above this at build time. ----------
const GOALS={fat:['Lose fat','Lean down while keeping muscle'],recomp:['Tone up','Lose a little fat and add muscle at the same time'],muscle:['Build muscle','Add size with more training volume'],strength:['Get stronger','Heavier lifts, longer rests'],fit:['General fitness','Move well, feel good, stay consistent']};
const TIPS={
 fat:['Protein at every meal keeps you full on fewer calories.','Weigh yourself on 3 mornings a week and watch the average, not single days.','Drink water before you decide you are hungry.','Keep the foods you overeat out of the house, not out of your life.','A 10-minute walk after meals adds up faster than you think.'],
 recomp:['Hit your protein every day. It is what lets you lose fat and keep muscle at the same time.','Judge progress by your scan and your lifts, not the bathroom scale.','Eat most of your carbs around training.','Sleep 7 to 9 hours. Recomposition stalls on short sleep.','Small, steady changes beat big swings.'],
 muscle:['You grow from food and sleep. Hit your calories even on rest days.','Spread protein over 3 to 4 meals.','If the scale has not moved in 2 weeks, add 150 kcal a day.','Eat carbs in the meal before training for better sessions.','Aim for 7 to 9 hours of sleep.'],
 strength:['Eat a carb-rich meal 2 to 3 hours before heavy sessions.','Do not train heavy on a big deficit.','Salt and water matter on hot training days.','Protein target first, then fill the rest with foods you like.','Sleep is your cheapest recovery tool.'],
 fit:['Build each plate around a protein and a vegetable.','Eat mostly foods with one ingredient.','Plan tomorrow\'s lunch tonight.','Keep fruit where you can see it.','Consistency beats perfect days.']};

// ---------- State ----------
const KEY='graft.v2';
const blankDraft=()=>({step:0,goal:null,sex:null,age:'',height:'',weight:'',level:null,days:3,mins:45,style:'hiit',program:null,equip:[],avoid:[],diet:'any',focus:'balanced',scan:null,demoPrev:null});
const fresh=()=>({v:2,profile:null,draft:blankDraft(),plan:null,next:0,logs:[],weights:[],food:{},active:null,summary:null,chat:[],scans:[],scanDraft:null});
let S=(()=>{try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&r.v===2)return Object.assign(fresh(),r);}catch(e){}
  try{const o=JSON.parse(localStorage.getItem('graft.v1'));if(o&&o.v===1&&o.profile){const s=Object.assign(fresh(),o,{v:2,scans:[]});s.profile=Object.assign({style:'classic'},o.profile);s.plan=buildPlan(s.profile);s.active=null;return s;}}catch(e){}
  return fresh();})();
let saveOK=true;
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));saveOK=true;}catch(e){saveOK=false;}}
const $=id=>document.getElementById(id);
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const nice=(d,o)=>new Date(d+'T12:00').toLocaleDateString('en-ZA',o||{day:'numeric',month:'short'});
const fmt=n=>Math.round(n).toLocaleString('en-GB');
const r1=v=>Math.round(v*10)/10;
const sgn=v=>(v>0?'+':'')+v;
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const scansSorted=()=>S.scans.slice().sort((a,b)=>a.date.localeCompare(b.date));
const lastScan=()=>{const s=scansSorted();return s[s.length-1]||null;};
const prevScan=()=>{const s=scansSorted();return s.length>1?s[s.length-2]:null;};
function curWeight(){const pts=S.weights.map(w=>[w.date,w.kg]).concat(S.scans.map(s=>[s.date,s.weight]));if(!pts.length)return S.profile.weight;pts.sort((a,b)=>a[0].localeCompare(b[0]));return pts[pts.length-1][1];}
const P=()=>Object.assign({},S.profile,{scan:lastScan(),weight:curWeight()});
const T=()=>targets(P(),curWeight());
const AN=()=>lastScan()?analyseScan(lastScan(),S.profile):null;
const weeksSince=d=>Math.floor((Date.now()-new Date(d+'T12:00'))/6048e5);
let ui={tab:(h=>['today','plan','body','food','progress'].includes(h)?h:'today')(location.hash.slice(1)),editing:false,foodDay:(new Date().getDay()+6)%7,swap:null,pick:[],arm:null,
  photoTag:'Front',coachBusy:false,coachErr:'',bodyView:'scan',mapSide:'front',open:{},sheet:null,coachMore:false};
let restEnd=0,restTimer=null,photos=[],photoNote='',sample=null,aiReady=false,aiImages=false;

// AI (the coach and the scan reader) lights up only where the page can ask Claude. Everything else works without it.
if(window.claude&&window.claude.use){Promise.resolve(window.claude.use('sample')).then(s=>{sample=s||null;if(!s)return;aiReady=true;
  Promise.resolve(s.limits?s.limits():null).then(l=>{aiImages=!!(l&&l.images);if(ui.sheet)renderSheet();}).catch(()=>{});if(ui.sheet)renderSheet();}).catch(()=>{});}

// ---------- Small pieces ----------
const ICON={
 today:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',plan:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 body:'<circle cx="12" cy="4.5" r="2.5"/><path d="M5 9h14M12 9v6M12 15l-3 6M12 15l3 6"/>',food:'<path d="M6 3v7a3 3 0 0 0 6 0V3M9 3v18M18 3c-2 2-3 5-3 8h3v10"/>',
 progress:'<path d="M3 20h18M5 16l5-6 4 3 5-8"/>',coach:'<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8.5l.9 1.8 1.8.9-1.8.9-.9 1.8-.9-1.8-1.8-.9 1.8-.9z"/>',
 spark:'<path d="M12 3l1.8 4.6L18 9.5l-4.2 1.9L12 16l-1.8-4.6L6 9.5l4.2-1.9z"/>',play:'<path d="M7 4l13 8-13 8z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>'};
const ico=(k,c)=>`<svg class="ico ${c||''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
function thumb(id,cls){const x=EXM[id];
  if(POSE_OF[id])return `<button type="button" class="thumb dark ${cls||''}" data-a="demo" data-v="${id}" aria-label="How to do ${esc(x.n)}">${figHTML(id,null,true)}</button>`;
  return `<button type="button" class="thumb dark ${cls||''}" data-a="demo" data-v="${id}" aria-label="How to do ${esc(x.n)}">How</button>`;}
function presc(it){const x=EXM[it.id];
  if(x.unit==='min')return `${it.lo}–${it.hi} min`;
  if(it.timed)return `${it.sets} × ${it.lo} s on, ${it.rest} s off`;
  const u=x.unit==='s'?' s':'';const side=x.uni&&x.unit!=='s'?' each side':'';
  return `${it.sets} ${it.block==='A'?'rounds':'sets'} × ${it.lo===it.hi?it.lo:it.lo+'–'+it.hi}${u}${side}`;}
function primary(id){const mm=SLOT_MUSCLES[EXM[id].s]||{};let b=null;for(const m in mm)if(!b||mm[m]>mm[b])b=m;return b;}
const recColour=v=>v>=90?'var(--good)':v>=60?'var(--blue2)':'var(--pink)';
const KIND={hiit:'HIIT',strength:'Strength',easy:'Easy'};
const styleName=q=>q.program&&PROGRAMS[q.program]?PROGRAMS[q.program].name:STYLES[q.style][0];
const btype=(d,it)=>(d.blocks.find(b=>b.id===it.block)||{}).type;
const FOCUS_NAME={balanced:'Balanced',legs:'Legs and glutes',upper:'Upper body',core:'Core'};
const GOAL_FOR={fat:'To lose fat',recomp:'To tone up',muscle:'To build muscle',strength:'To get stronger',fit:'For general fitness'};
const chip=(a,v,label,on,dis)=>`<button type="button" class="chip" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}" ${dis?'disabled':''}>${label}</button>`;
const opt=(a,v,t,sub,on,extra,dis)=>`<button type="button" class="opt" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}" ${dis?'disabled':''}><b>${t}${extra||''}</b><span>${sub}</span></button>`;
function armed(key){if(ui.arm===key){ui.arm=null;return true;}ui.arm=key;return false;}
let toastT;function toast(m){const el=$('toast');el.textContent=m;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,2600);}
function bar(pct,c){return `<div class="bar"><i style="width:${Math.max(0,Math.min(100,pct))}%${c?';background:'+c:''}"></i></div>`;}

// ---------- Render ----------
const TABS=['today','plan','body','food','progress'];
function go(t){ui.tab=t;ui.swap=null;try{if(location.hash.slice(1)!==t)location.hash=t;}catch(e){}}
function render(){
  const on=!!S.profile&&!ui.editing;
  $('nav').hidden=!on;$('coachBtn').hidden=!on;document.body.classList.toggle('onb',!on);
  document.querySelectorAll('#nav a').forEach(a=>{if(a.dataset.t===ui.tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  let v;
  if(!on) v=onboarding();
  else if(S.active&&ui.tab==='today') v=session();
  else v=(S.active?`<div class="card live"><div class="row between"><span><b>Workout in progress</b><br><span class="small muted">${esc(S.active.day.name)}</span></span><button class="btn" data-a="go" data-v="today">Back to workout</button></div></div>`:'')+{today:todayView,plan:planView,body:bodyView,food:foodView,progress:progressView}[ui.tab]();
  $('app').innerHTML=header(on)+v+(saveOK?'':'<p class="small warnTxt">This browser is not saving data. Your entries will be lost when you close the page.</p>');
  mountFigs($('app'));
  if(on&&ui.tab==='progress')drawPhotos();
}
function header(on){const sc=lastScan();
  return `<header class="top"><span class="brand">GR<i>A</i>FT</span><span class="row">${on&&sc?`<button class="pill" data-a="go" data-v="body">${ico('body')}<span class="lbl"> Scan</span> ${nice(sc.date)}</button>`:''}${on&&!S.active?'<button class="link" data-a="edit">My details</button>':''}<claude-share></claude-share></span></header>`;}

// ---------- Onboarding ----------
const STEPS=7;
function draftAnalysis(){const d=S.draft;return d.scan?analyseScan(d.scan,{sex:d.sex||d.scan.sex,height:+d.height||d.scan.height}):null;}
function onboarding(){
  const d=S.draft,a=draftAnalysis(),sc=ui.editing?lastScan():d.scan;
  const body=[
   ()=>`<div class="hero">${bodySVG('back',m=>['quads','hams','glutes','calves'].includes(m)?'#2F7BFF':['lats','traps','lowback','delts'].includes(m)?'#1d4fb8':'#69A6FF','Body outline')}<div class="scanline"></div></div>
     <h1>Start with your InBody scan</h1><p class="muted">Graft reads your muscle, your fat and how they are spread across your body, then builds your training, reps and food around it.</p>
     ${sc?scanMini(sc,ui.editing?AN():a,ui.editing?'':'<button class="link" data-a="scanStart" data-v="draft">Change</button>'):''}
     ${ui.editing?`<button class="btn quiet wide" data-a="scanStart" data-v="body">Add a newer scan</button>`:sc?'':`<div class="stack">
       <button class="btn wide" data-a="scanStart" data-v="draft">${ico('spark')} Add my scan</button>
       <button class="btn ghost wide" data-a="demoScan">Try it with a demo scan</button></div>
       <p class="small muted">No scan yet? You can continue and add it later from the Body tab. Until then Graft estimates from your height, weight and age.</p>`}`,
   ()=>`<h1>What are you training for?</h1><p class="muted">${a?'Your scan suggests one. You can still choose.':'Your whole plan is built around this.'}</p>
     ${Object.keys(GOALS).map(k=>{const blocked=goalBlocked(a,k);const rec=a&&a.recommendedGoal===k;
       const sub=blocked?`Not available. Your scan shows ${a.metrics.pbf}% body fat, below the healthy range.`:a&&a.override[k]?`${GOALS[k][1]}. With your scan, Graft plans this as ${GOALS[a.override[k]][0].toLowerCase()}.`:GOALS[k][1];
       return opt('set:goal',k,GOALS[k][0],sub,d.goal===k,rec?' <em class="tag">Your scan</em>':'',blocked);}).join('')}`,
   ()=>`<h1>About you</h1><p class="muted">${d.scan?'Filled in from your scan. Check they are right.':'Used to work out your calories and starting volume.'}</p>
     <div class="chips">${chip('set:sex','male','Male',d.sex==='male')}${chip('set:sex','female','Female',d.sex==='female')}</div>
     <div class="row"><label class="f" for="f-age">Age<input id="f-age" data-f="age" inputmode="numeric" type="text" autocomplete="off" min="13" max="90" value="${esc(d.age)}"></label>
     <label class="f" for="f-height">Height (cm)<input id="f-height" data-f="height" inputmode="numeric" type="text" autocomplete="off" min="120" max="230" value="${esc(d.height)}"></label>
     <label class="f" for="f-weight">Weight (kg)<input id="f-weight" data-f="weight" inputmode="decimal" type="text" autocomplete="off" min="35" max="250" step="0.1" value="${esc(d.weight)}"></label></div>`,
   ()=>`<h1>How experienced are you?</h1>${opt('set:level','new','New to training','Under 6 months, or coming back after a long break',d.level==='new')}${opt('set:level','some','Some experience','Training regularly for 6 months to 2 years',d.level==='some')}${opt('set:level','exp','Experienced','Over 2 years of consistent training',d.level==='exp')}`,
   ()=>{const pr=d.program&&PROGRAMS[d.program];return `<h1>Your week</h1><p><b>How do you like to train?</b></p><p class="small muted">Built for you from your scan</p>
     ${Object.keys(STYLES).map(k=>opt('style',k,STYLES[k][0],STYLES[k][1],!d.program&&d.style===k,k==='hiit'?' <em class="tag">Graft style</em>':'')).join('')}
     <p class="small muted">Or follow a set programme</p>
     ${Object.keys(PROGRAMS).map(k=>opt('style','p:'+k,PROGRAMS[k].name,PROGRAMS[k].sub,d.program===k,' <em class="tag">Programme</em>')).join('')}
     ${pr?`<p><b>Training days a week</b></p><div class="chips">${chip('setn:days',5,'5 gym days',d.days!==6)}${chip('setn:days',6,'5 + Saturday cardio',d.days===6)}</div>
     <p class="small muted">Each gym session takes about an hour. The programme runs as written. Your scan still sets your calories and protein.</p>`
     :`<p><b>Training days a week</b></p><div class="chips">${[2,3,4,5,6].map(n=>chip('setn:days',n,n,d.days===n)).join('')}</div>
     <p><b>Time per session</b></p><div class="chips">${[30,45,60].map(n=>chip('setn:mins',n,n+' min',d.mins===n)).join('')}</div>
     <p><b>Extra focus</b></p><div class="chips">${[['balanced',d.scan?'From my scan':'Balanced'],['upper','Upper body'],['legs','Legs and glutes'],['core','Core']].map(x=>chip('set:focus',x[0],x[1],d.focus===x[0])).join('')}</div>
     ${d.style!=='classic'&&a&&a.hiitCap<3?`<p class="small note">Your scan caps HIIT at ${a.hiitCap} session${a.hiitCap>1?'s':''} a week. Your other days become ${a.type==='underfat'||a.type==='lean'||a.type==='undermuscled'||a.type==='hidden'?'strength':'easy cardio'} days.</p>`:''}`}`;},
   ()=>`<h1>What can you train with?</h1><p class="muted">Every exercise is chosen from what you have. Leave it empty for bodyweight only.</p>
     <div class="row"><button type="button" class="btn quiet" data-a="preset" data-v="gym">Full gym</button><button type="button" class="btn quiet" data-a="preset" data-v="home">Home dumbbells</button><button type="button" class="btn quiet" data-a="preset" data-v="none">No equipment</button></div>
     <div class="chips">${Object.keys(EQUIP).map(k=>chip('tog:equip',k,EQUIP[k],d.equip.includes(k))).join('')}</div>`,
   ()=>`<h1>Last details</h1><p><b>Anything to go easy on?</b></p><div class="chips">${[['knee','Knees'],['back','Lower back'],['shoulder','Shoulders']].map(x=>chip('tog:avoid',x[0],x[1],d.avoid.includes(x[0]))).join('')}</div>
     <p><b>How do you eat?</b></p><div class="chips">${[['any','Everything'],['veg','Vegetarian'],['vegan','Vegan']].map(x=>chip('set:diet',x[0],x[1],d.diet===x[0])).join('')}</div>
     <p class="small muted">Graft gives general fitness guidance, not medical advice. If you have a health condition, an injury or are pregnant, check with a doctor before you start.</p>`
  ][d.step]();
  return `<div class="bar thin" aria-label="Step ${d.step+1} of ${STEPS}"><i style="width:${(d.step+1)/STEPS*100}%"></i></div>
   <p class="small muted">Step ${d.step+1} of ${STEPS}</p><div class="stack">${body}</div>
   <div class="row foot">${d.step>0?'<button type="button" class="btn ghost" data-a="back">Back</button>':ui.editing?'<button type="button" class="btn ghost" data-a="cancelEdit">Cancel</button>':''}
   <button type="button" class="btn grow" id="nextBtn" data-a="next" ${stepOK()?'':'disabled'}>${d.step===STEPS-1?'Build my plan':d.step===0&&!d.scan&&!ui.editing?'Continue without a scan':'Continue'}</button></div>`;
}
// Fat-loss goals are refused outright when the scan shows body fat at or below the healthy floor; other goals are re-planned.
const goalBlocked=(a,k)=>!!(a&&a.override[k]&&(a.type==='underfat'||a.type==='lean')&&(k==='fat'||k==='recomp'));
function stepOK(){const d=S.draft,a=draftAnalysis();const goalOK=!!d.goal&&!goalBlocked(a,d.goal);
  return [true,goalOK,!!d.sex&&d.age>=13&&d.age<=90&&d.height>=120&&d.height<=230&&d.weight>=35&&d.weight<=250,!!d.level,true,true,true][d.step];}
function scanMini(sc,a,act){return `<div class="card glow"><div class="row between"><span class="small muted">InBody scan · ${nice(sc.date,{day:'numeric',month:'short',year:'numeric'})}${sc.demo?' · demo':''}</span>${act||''}</div>
  <h3>${esc(a.label)}</h3><div class="tiles three"><div class="tile"><small>Muscle</small><span class="num">${sc.smm}<i>kg</i></span></div><div class="tile"><small>Body fat</small><span class="num">${a.metrics.pbf}<i>%</i></span></div><div class="tile"><small>Weight</small><span class="num">${sc.weight}<i>kg</i></span></div></div></div>`;}

// ---------- Today ----------
function coachLine(day,rec){
  const r=readiness(day,rec),w=dayMuscles(day),hit=Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,3);
  const fresh=hit.filter(m=>rec[m]>=90).map(m=>MUSCLES[m].toLowerCase()),tired=hit.filter(m=>rec[m]<60).map(m=>MUSCLES[m].toLowerCase());
  if(!S.logs.length)return {r,text:`${day.name} is ready. Start whenever you are.`};
  if(r>=85)return {r,text:`${day.name} is ready.${fresh.length?' Fresh '+fresh.join(', ')+'.':''}`};
  if(r>=60)return {r,text:`${day.name} is ready. Go a little lighter on ${tired.join(', ')||'the first round'}.`};
  return {r,text:`Your ${tired.join(', ')||'muscles'} ${tired.length===1?'is':'are'} still recovering.`,low:true};
}
function bestDay(rec){let best=0,bs=-1;S.plan.days.forEach((d,i)=>{const s=readiness(d,rec);if(s>bs){bs=s;best=i;}});return [best,bs];}
function reasons(){
  const p=P(),q=resolve(p),a=AN(),t=T(),pl=S.plan,out=[];
  const n={hiit:0,strength:0,easy:0};pl.days.forEach(d=>n[d.kind]++);
  const parts=[['hiit','HIIT'],['strength','strength'],['easy','zone 2']].filter(([k])=>n[k]).map(([k,l])=>`${n[k]} ${l} day${n[k]>1?'s':''}`);
  if(q.program){const pr=PROGRAMS[q.program],sw=pl.days.flatMap(d=>d.items.filter(i=>i.swappedFrom).map(i=>EXM[i.swappedFrom].n+' → '+EXM[i.id].n));
    out.push(`${esc(pr.name)}: ${n.strength} gym days${n.easy?' and an optional easy cardio day':''} a week, run as written.`);
    if(sw.length)out.push(`Swapped for your kit or joints: ${sw.map(esc).join(', ')}.`);}
  else out.push(`${STYLES[q.style][0]}: ${parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0]} a week.`);
  if(a){out.push(q.program?`Your scan reads as <b>${esc(a.label.toLowerCase())}</b>. The sessions stay as written; the scan sets your calories and protein.`:`Your scan reads as <b>${esc(a.label.toLowerCase())}</b>, so HIIT is capped at ${a.hiitCap} session${a.hiitCap>1?'s':''} a week.`);
    if(q.goalWas)out.push(`You picked ${GOALS[q.goalWas][0].toLowerCase()}. With ${a.metrics.pbf}% body fat Graft plans ${GOALS[q.goal][0].toLowerCase()} instead.`);
    if(!q.program&&a.focus&&S.profile.focus==='balanced')out.push(`Extra ${a.focus==='legs'?'lower-body':'upper-body'} move in every session, because your scan shows that area lagging.`);
    if(!q.program&&a.lowImpact)out.push('Jumping moves are swapped for low-impact versions.');
    out.push(`Calories start from your measured BMR of ${fmt(t.bmr)} kcal, not a formula.`);
    if(t.nudge)out.push(`${t.nudge>0?'Plus':'Minus'} ${Math.abs(t.nudge)} kcal a day from comparing your last two scans.`);}
  else out.push('No scan yet. Calories are estimated from height, weight and age. Add a scan for a plan built on your actual body.');
  if(pl.days.some(d=>d.kind==='hiit')){const d=hiitDose(q);out.push(`Circuits: ${d.lo}–${d.hi} reps, ${d.trans} s between moves. Intervals: ${d.iv[0]} s on, ${d.iv[1]} s off.`);}
  return out;
}
function todayView(){
  const p=P(),pl=S.plan,di=S.next%pl.days.length,day=pl.days[di],t=T(),rec=recovery(S.logs,Date.now()),cl=coachLine(day,rec),[bi,bs]=bestDay(rec),ft=foodTotals(),sc=lastScan(),a=AN();
  const mins={hiit:{30:30,45:45,60:60},strength:{30:30,45:45,60:60},easy:{30:30,45:45,60:50}}[day.kind][p.mins];
  const sum=S.summary?`<div class="card"><div class="row between"><span class="tag good">Session saved</span><button class="link small" data-a="dismiss">Dismiss</button></div><h3>${esc(S.summary.name)}</h3><p>${S.summary.sets} sets in ${S.summary.mins} min${S.summary.hiit?', '+S.summary.hiit+' min of intervals':''}${S.summary.vol?', '+fmt(S.summary.vol)+' kg lifted':''}.</p>${S.summary.prs.length?'<p><b>New bests:</b> '+S.summary.prs.map(esc).join(', ')+'</p>':''}
   <p class="small muted">How did that feel? Graft uses this to set your next weights.</p><div class="chips">${[['easy','Easy'],['right','Just right'],['hard','Too hard']].map(([k,l])=>chip('feel',k,l,S.summary.feel===k)).join('')}</div></div>`:'';
  const swapTip=cl.low&&bi!==di?`<button class="btn quiet sm" data-a="makeNext" data-v="${bi}">Do ${esc(pl.days[bi].name)} instead (${bs}% ready)</button>`:'';
  const items=day.items.map(it=>{const x=EXM[it.id],m=primary(it.id),v=rec[m];
    return `<div class="exrow">${thumb(it.id)}<div class="grow"><b>${esc(x.n)}</b><span class="small muted">${presc(it)}</span></div><span class="mchip" style="--c:${recColour(v)}"><small>${MUSCLES[m]}</small>${v}%</span></div>`;}).join('');
  const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const wd=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const week=wd.map((n,i)=>{const dt=new Date(mon);dt.setDate(mon.getDate()+i);const k=ymd(dt),done=S.logs.some(l=>l.date===k),pi=pl.weekdays.indexOf(n),kind=pi>=0?pl.days[pi].kind:'';
    return `<div class="wd${k===today()?' on':''}${done?' done':''}"><small>${n[0]}</small><b>${dt.getDate()}</b><i class="dot ${kind}"></i></div>`;}).join('');
  const wk=weekCount();
  return `${sum}
  <button class="coach${ui.coachMore?' open':''}" data-a="coachMore" aria-expanded="${ui.coachMore}"><span class="cl">${ico('spark')} Coach</span><span class="ct">${esc(cl.text)}</span><svg class="ico chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
  ${ui.coachMore?`<div class="card why"><ul class="plain">${reasons().map(r=>'<li>'+r+'</li>').join('')}</ul>${a?'':'<button class="btn quiet sm" data-a="scanStart" data-v="body">Add my InBody scan</button>'}</div>`:''}
  <section class="card glow next"><div class="row between"><span class="small muted">Your next workout · day ${di+1} of ${pl.days.length}</span><span class="tag ${day.kind}">${KIND[day.kind]}</span></div>
   <h2>${esc(day.name)}</h2><p class="small muted">About ${mins} min · ${day.items.length} moves · ${cl.r}% ready</p>
   ${swapTip}<div class="exlist">${items}</div>
   <button class="btn wide big" data-a="start">${ico('today')} Start</button></section>
  <section class="card"><div class="row between"><h3>This week</h3><span class="num sm">${wk}<i> / ${weekTarget()}</i></span></div><div class="week">${week}</div>
   ${(()=>{const st=streak();return st?`<p class="small muted"><b class="goodTxt">${st} week${st>1?'s':''} in a row</b> on target. Rest days never break a streak.</p>`:wk?`<p class="small muted">${Math.max(0,weekTarget()-wk)?Math.max(0,weekTarget()-wk)+' more this week to start a streak.':'Target hit. That is a streak started.'}</p>`:'';})()}</section>
  ${installCard()}
  <section class="card"><div class="row between"><h3>Food today</h3><button class="link" data-a="go" data-v="food">Open meals</button></div>
   <div class="row between"><span>Calories</span><b>${fmt(ft.k)} / ${fmt(t.kcal)} kcal</b></div>${bar(ft.k/t.kcal*100)}
   <div class="row between"><span>Protein</span><b>${ft.p} / ${t.protein} g</b></div>${bar(ft.p/t.protein*100,'var(--cyan)')}</section>
  ${sc?`<section class="card"><div class="row between"><h3>Your scan</h3><button class="link" data-a="go" data-v="body">Open</button></div><p><b>${esc(a.label)}</b></p>
   <p class="small muted">${weeksSince(sc.date)>=RESCAN_WEEKS?'<b class="warnTxt">Rescan due now.</b> Same time of day as last time, before eating or training.':`Rescan in ${RESCAN_WEEKS-weeksSince(sc.date)} week${RESCAN_WEEKS-weeksSince(sc.date)===1?'':'s'}. Same time of day as last time, before eating or training.`}</p></section>`
  :`<section class="card glow"><h3>Add your InBody scan</h3><p class="small muted">Your plan is running on estimates. A scan tells Graft how much muscle and fat you carry and where, and every number in the app updates from it.</p><button class="btn" data-a="scanStart" data-v="body">Add my scan</button></section>`}
  <section class="card"><h3>Tip</h3><p>${TIPS[t.goal][new Date().getDate()%5]}</p></section>`;
}
function weekTarget(){return S.plan?S.plan.days.filter(d=>!d.optional).length:S.profile.days;}
// Weeks in a row on target. Rest days never break it; only a week under target does. This week counts once it is met.
function streak(){const tg=weekTarget(),n0=new Date(),mon=new Date(n0.getFullYear(),n0.getMonth(),n0.getDate()-((n0.getDay()+6)%7));
  const cnt=k=>{const a=new Date(mon);a.setDate(mon.getDate()-7*k);const z=new Date(a);z.setDate(a.getDate()+7);return S.logs.filter(l=>{const d=new Date(l.date+'T12:00');return d>=a&&d<z;}).length;};
  let n=0;for(let k=1;k<104&&cnt(k)>=tg;k++)n++;return n+(cnt(0)>=tg?1:0);}
function weekCount(){const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()-((n.getDay()+6)%7));return S.logs.filter(l=>new Date(l.date+'T12:00')>=m).length;}
function foodTotals(){const f=S.food[today()]||{ticks:{},extra:[]},plan=mealDay(S.profile,T(),(new Date().getDay()+6)%7);let k=0,p=0;plan.forEach((m,i)=>{if(f.ticks[i]){k+=m[1].m.k;p+=m[1].m.p;}});f.extra.forEach(x=>{k+=x.k;p+=x.p;});return {k,p};}

// ---------- Plan ----------
function planView(){
  const p=P(),q=resolve(p),pl=S.plan,nx=S.next%pl.days.length;
  return `<h1>Your week</h1>
  <div class="card prog"><div class="row between nowrap"><div class="grow"><span class="small muted">Your programme</span><h3>${esc(styleName(q))}</h3></div><button class="btn sm" data-a="progOpen">Change</button></div>
   <div class="chips static"><span class="chip">${pl.days.filter(d=>!d.optional).length} days${pl.days.some(d=>d.optional)?' + 1 optional':''}</span>${q.program?'':`<span class="chip">${p.mins} min</span>`}<span class="chip">${GOALS[q.goal][0]}${q.goalWas?' (set by scan)':''}</span>${q.program?'':`<span class="chip">${FOCUS_NAME[q.focus]}</span>`}</div></div>
  <button class="btn quiet sm" data-a="lib">Exercise library: all ${EX.length} moves by muscle</button>
  <div class="card why"><h3>Why this plan</h3><ul class="plain">${reasons().map(r=>'<li>'+r+'</li>').join('')}</ul></div>
  ${pl.days.map((d,di)=>{const open=ui.open[di]!=null?ui.open[di]:di===nx;
    return `<section class="card day ${d.kind}"><button class="dayhead" data-a="toggleDay" data-v="${di}" aria-expanded="${open}"><span class="wdn">${pl.weekdays[di]}</span><span class="grow"><b>${esc(d.name)}</b><span class="small muted">${d.focus?esc(d.focus):[...new Set(d.items.map(it=>SLOT_LABEL[EXM[it.id].s]))].slice(0,5).join(' · ')}</span></span>${di===nx?'<span class="tag">Up next</span>':`<span class="tag ${d.kind}">${d.optional?'Optional':KIND[d.kind]}</span>`}</button>
     ${open?d.blocks.map(b=>{const its=d.items.map((it,i)=>[it,i]).filter(([it])=>it.block===b.id);if(!its.length)return '';
       return `<div class="block"><div class="bhead"><b>${esc(b.label)}</b>${b.note?`<span class="small muted">${esc(b.note)}</span>`:''}</div>
       ${its.map(([it,i])=>{const x=EXM[it.id],sw=ui.swap===di+':'+i;return `<div class="exrow wide">${thumb(it.id)}<div class="grow"><b>${esc(x.n)}</b><span class="small muted">${presc(it)}${btype(d,it)==='sets'&&x.unit!=='min'?' · rest '+it.rest+' s':''}</span>${it.swappedFrom?`<span class="small swapnote">In place of ${esc(EXM[it.swappedFrom].n)}</span>`:''}
         ${sw?'':`<span class="row"><button class="link small" data-a="demo" data-v="${it.id}">How to do it</button>${x.unit==='min'?'':`<button class="link small" data-a="swap" data-v="${di}:${i}">Swap</button>`}</span>`}</div></div>
         ${sw?`<div class="chips swapper">${swapOptions(d,i,P()).map(o=>chip('swapTo',di+':'+i+':'+o.id,esc(o.n),o.id===it.id)).join('')}<button class="link small" data-a="swap" data-v="">Done</button></div>`:''}`;}).join('')}</div>`;}).join('')+(di!==nx?`<button class="btn quiet sm" data-a="makeNext" data-v="${di}">Make this my next workout</button>`:''):''}</section>`;}).join('')}`;
}

// ---------- Body: scan and recovery ----------
function bodyView(){
  return `<h1>Body</h1><div class="seg" role="tablist">${[['scan','InBody scan'],['recovery','Recovery']].map(([k,l])=>`<button role="tab" aria-selected="${ui.bodyView===k}" data-a="bodyView" data-v="${k}">${l}</button>`).join('')}</div>
  ${ui.bodyView==='scan'?scanView():recoveryView()}`;
}
const segCol=v=>v==null?'#22324f':v<90?'#FFB547':v>110?'#53D8FF':'#2F7BFF';
function segFigure(sc){
  const g=sc.seg||{},kg=sc.segKg||{},has=sc.seg&&Object.values(sc.seg).some(v=>v!=null);
  const grp={biceps:'arm',triceps:'arm',forearms:'arm',quads:'leg',hams:'leg',calves:'leg',glutes:'leg'};
  const fill=(m,side)=>{const k=grp[m]?(side+(grp[m]==='arm'?'a':'l')):'tr';return segCol(has?g[k]:null);};
  const lab=(k,n)=>`<div class="seglab"><small>${n}</small><b>${g[k]!=null?g[k]+'%':'–'}</b><span>${[kg[k]!=null?kg[k]+' kg':'',g[k]!=null?(g[k]<90?'under':g[k]>110?'over':'normal'):''].filter(Boolean).join(' · ')}</span></div>`;
  return `<div class="segfig"><div class="segcol">${lab('la','Left arm')}${lab('ll','Left leg')}</div>${bodySVG('back',fill,'Segmental lean, seen from behind')}<div class="segcol r">${lab('ra','Right arm')}${lab('rl','Right leg')}</div></div>
   <div class="row center">${lab('tr','Trunk')}</div>
   ${has?'<p class="small muted center">Lean mass in each part as a % of the ideal for your body. Seen from behind, as on the sheet. Over 110% is more muscle than average.</p>':'<p class="small muted center">Add the segmental lean % figures from the sheet to see where your muscle sits.</p>'}`;
}
function scanView(){
  const sc=lastScan();
  if(!sc)return `<div class="card glow"><div class="hero sm">${bodySVG('back',()=> '#1d3a7a','Body outline')}<div class="scanline"></div></div><h2>No scan yet</h2>
    <p class="muted">Do an InBody scan at your gym or biokineticist, then add it here. Graft builds your calories, protein, HIIT days, reps and focus from it.</p>
    <button class="btn wide" data-a="scanStart" data-v="body">${ico('spark')} Add my scan</button><button class="btn ghost wide" data-a="demoScan">Try a demo scan</button></div>`;
  const a=AN(),m=a.metrics,t=T(),q=resolve(P()),pv=prevScan(),cmp=pv?compareScans(pv,sc,q.goal):null,all=scansSorted(),due=weeksSince(sc.date)>=RESCAN_WEEKS;
  const tone={good:'✓',warn:'!',flag:'!',info:'i'};
  const tiles=[['Weight',sc.weight,'kg',''],['Muscle (SMM)',sc.smm,'kg',m.smmPct+'% of standard'],['Body fat',m.pbf,'%',`healthy ${m.pbfRange[0]}–${m.pbfRange[1]}%`],['Fat mass',r1(m.bfm),'kg',''],
    ['Visceral fat',sc.vfl,'','under 10 is healthy'],['BMR',m.bmr,'kcal','burned at rest'],['InBody score',sc.score,'/100',''],['Waist-hip',sc.whr,'','']].filter(x=>x[1]!=null);
  return `<div class="card glow"><div class="row between"><span class="small muted">InBody · ${nice(sc.date,{day:'numeric',month:'long',year:'numeric'})}${sc.demo?' · demo scan':''}</span><span class="tag ${due?'warn':''}">${due?'Rescan due':'Rescan in '+(RESCAN_WEEKS-weeksSince(sc.date))+' wk'}</span></div>
    <h2>${esc(a.label)}</h2><p>${esc(a.summary)}</p></div>
  <div class="tiles">${tiles.map(([l,v,u,s])=>`<div class="tile"><small>${l}</small><span class="num">${v}<i>${u}</i></span>${s?`<em>${s}</em>`:''}</div>`).join('')}</div>
  <section class="card"><h3>Where your muscle is</h3>${segFigure(sc)}</section>
  <section class="card"><h3>What your scan means</h3>${a.findings.length?a.findings.map(f=>`<div class="find ${f.tone}"><i>${tone[f.tone]}</i><div><b>${esc(f.title)}</b><p class="small muted">${esc(f.text)}</p></div></div>`).join(''):'<p class="small muted">Nothing stands out. Everything is in the healthy range.</p>'}</section>
  <section class="card"><h3>What Graft did with it</h3><div class="tiles three"><div class="tile"><small>Calories</small><span class="num">${fmt(t.kcal)}</span><em>${t.kcal>t.tdee+20?'above':t.kcal<t.tdee-20?'below':'at'} maintenance (${fmt(t.tdee)})</em></div><div class="tile"><small>Protein</small><span class="num">${t.protein}<i>g</i></span><em>from ${r1(m.ffm)} kg lean mass</em></div><div class="tile"><small>HIIT days</small><span class="num">${S.plan.days.filter(d=>d.kind==='hiit').length}</span><em>cap ${a.hiitCap} a week</em></div></div>
   <ul class="plain small">${reasons().slice(1).map(r=>'<li>'+r+'</li>').join('')}</ul></section>
  ${cmp?`<section class="card"><div class="row between"><h3>Since ${nice(pv.date)}</h3><span class="tag ${cmp.nudge>0?'warn':cmp.nudge<0?'':'good'}">${esc(cmp.verdict)}</span></div>
   <div class="tiles three"><div class="tile"><small>Weight</small><span class="num">${sgn(cmp.dW)}<i>kg</i></span></div><div class="tile"><small>Muscle</small><span class="num ${cmp.dSMM<0?'bad':'good'}">${sgn(cmp.dSMM)}<i>kg</i></span></div><div class="tile"><small>Fat</small><span class="num ${cmp.dBFM>0?'bad':'good'}">${sgn(cmp.dBFM)}<i>kg</i></span></div></div>
   <p class="small muted">${cmp.weeks} weeks, ${sgn(cmp.rate)}% of body weight a week.</p>${cmp.items.map(i=>`<div class="find ${i.tone}"><i>${tone[i.tone]}</i><p class="small">${esc(i.text)}</p></div>`).join('')}</section>`:''}
  ${all.length>1?`<section class="card"><h3>History</h3>${[['weight','Weight','kg'],['smm','Muscle','kg'],['pbf','Body fat','%']].map(([k,l,u])=>`<div class="hist"><div class="row between"><small>${l}</small><b>${all[all.length-1][k]} ${u}</b></div>${lineChart(all.map(s=>({d:s.date,y:s[k]})),l)}</div>`).join('')}</section>`:''}
  <section class="card"><div class="row between"><h3>All scans</h3><button class="btn sm" data-a="scanStart" data-v="body">Add scan</button></div>
   ${all.slice().reverse().map(s=>`<div class="row between line"><span><b>${nice(s.date,{day:'numeric',month:'short',year:'numeric'})}</b>${s.demo?' <span class="small muted">demo</span>':''}<br><span class="small muted">${s.weight} kg · muscle ${s.smm} kg · fat ${s.pbf}%</span></span><button class="link small" data-a="delScan" data-v="${s.id}">${ui.arm==='scan'+s.id?'Tap again to delete':'Delete'}</button></div>`).join('')}
   <p class="small muted">Rescan every ${RESCAN_WEEKS} weeks, at the same time of day, before eating or training, on the same model of machine.</p></section>`;
}
function recoveryView(){
  const rec=recovery(S.logs,Date.now()),[bi,bs]=bestDay(rec),ms=Object.keys(MUSCLES).sort((a,b)=>rec[a]-rec[b]);
  const fill=m=>mix('#FF3D9A','#2A66D9',rec[m]/100);
  return `<div class="card"><div class="row between"><h3>Muscle recovery</h3><div class="seg mini">${[['front','Front'],['back','Back']].map(([k,l])=>`<button aria-selected="${ui.mapSide===k}" data-a="mapSide" data-v="${k}">${l}</button>`).join('')}</div></div>
   <div class="map">${bodySVG(ui.mapSide,fill,'Muscle recovery map')}<div class="legend"><span>Tired</span><i></i><span>Fresh</span></div></div>
   <p class="small muted">Worked out from your logged sessions. Big muscles take about 3 days to recover fully, small ones about 2.</p></div>
  <section class="card"><div class="row between"><h3>Freshest session now</h3><span class="tag good">${bs}% ready</span></div><p><b>${esc(S.plan.days[bi].name)}</b></p>
   ${bi!==S.next%S.plan.days.length?`<button class="btn quiet sm" data-a="makeNext" data-v="${bi}">Make it my next workout</button>`:'<p class="small muted">That is already your next workout.</p>'}</section>
  <section class="card"><h3>By muscle</h3>${ms.map(m=>`<div class="recrow"><span>${MUSCLES[m]}</span>${bar(rec[m],recColour(rec[m]))}<b>${rec[m]}%</b></div>`).join('')}</section>`;
}
function lineChart(pts,label){
  if(pts.length<2)return '';const W=320,H=90,L=6,R=6,ys=pts.map(p=>+p.y),mn=Math.min(...ys),mx=Math.max(...ys),span=(mx-mn)||1;
  const t0=new Date(pts[0].d).getTime(),t1=new Date(pts[pts.length-1].d).getTime()||t0+1;
  const X=d=>L+(new Date(d).getTime()-t0)/((t1-t0)||1)*(W-L-R),Y=v=>12+(mx-v)/span*(H-34);
  const path=pts.map(p=>X(p.d).toFixed(1)+','+Y(p.y).toFixed(1)).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} from ${pts[0].y} to ${pts[pts.length-1].y}"><polyline points="${path}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>
   ${pts.map(p=>`<circle cx="${X(p.d).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3.5" fill="var(--bg)" stroke="var(--blue2)" stroke-width="2"/><text x="${X(p.d).toFixed(1)}" y="${(Y(p.y)-8).toFixed(1)}" text-anchor="middle">${p.y}</text>`).join('')}
   <text x="${L}" y="${H-4}">${nice(pts[0].d)}</text><text x="${W-R}" y="${H-4}" text-anchor="end">${nice(pts[pts.length-1].d)}</text></svg>`;
}

// ---------- Scan import ----------
const DEMO_SCANS=()=>{const d2=new Date();d2.setDate(d2.getDate()-10);const d1=new Date(d2);d1.setDate(d1.getDate()-63);
  const base={sex:'male',age:34,height:178,demo:true};
  return [Object.assign({},base,{date:ymd(d1),weight:88.9,smm:35.4,bfm:24.6,pbf:27.7,vfl:11,whr:0.95,score:66,seg:{la:101,ra:104,tr:99,ll:93,rl:95}}),
   Object.assign({},base,{date:ymd(d2),weight:86.4,smm:36.1,bfm:21.6,pbf:25.0,vfl:9,whr:0.93,score:71,seg:{la:104,ra:108,tr:101,ll:96,rl:98},segKg:{la:4.1,ra:4.3,tr:29.8,ll:10.2,rl:10.4}})].map(normalizeScan).map((s,i)=>Object.assign(s,{demo:true,id:'demo'+i}));};
const SEG_GROUPS=[['seg','Segmental lean, % column'],['segKg','Segmental lean, kg'],['segFat','Segmental fat, % column'],['segFatKg','Segmental fat, kg']];
function scanSheet(){
  const f=S.scanDraft||{},st=ui.sheet,val=k=>{const [g,s]=k.split('.');const v=s?(f[g]||{})[s]:f[g];return v==null?'':esc(v);};
  const inp=(k,l,u,mode)=>`<label class="f" for="sf-${k.replace('.','-')}">${l}${u?` <span class="muted">${u}</span>`:''}<input id="sf-${k.replace('.','-')}"${fc(k)} data-sf="${k}" type="${mode==='date'?'date':'text'}" ${mode==='date'?'':'inputmode="decimal" autocomplete="off"'} value="${val(k)}"></label>`;
  const core=['weight','smm','bfm','pbf'],more=SCAN_FIELDS.filter(x=>!core.includes(x.k));
  const viaClaude=aiReady&&aiImages,filled=st.filled||[],fc=k=>filled.includes(k.split('.')[0])?' class="filled"':'';
  return `<div role="dialog" aria-modal="true" aria-label="Add an InBody scan"><div class="row between nowrap"><h2 class="grow">Add an InBody scan</h2><button class="link" data-a="closeSheet">Close</button></div>
   <div class="card glow"><b>${ico('spark')} Read it from a photo</b>
     <p class="small muted">${viaClaude?'Claude reads the numbers from a photo or PDF of your sheet.':'Your phone reads the numbers itself. The photo never leaves your phone. The first time, it downloads the reader (about 7 MB).'} Then check every number below before you save.</p>
     <div class="row nowrap"><label class="btn grow" for="scanCam">Take a photo</label><label class="btn quiet grow" for="scanFile">Photo or PDF</label></div>
     <input id="scanCam" type="file" accept="image/*" capture="environment" class="vh"><input id="scanFile" type="file" accept="image/*,application/pdf" class="vh">
     <p class="small muted">Best: the PDF your gym sent. For a photo, lay the sheet flat in good light, fill the screen with it and keep it straight.</p>
     ${st.reading?`<p class="small"><span class="spin"></span> <span id="readProg">${esc(st.reading)}</span></p>`:''}${st.readErr?`<p class="small warnTxt">${esc(st.readErr)}</p>`:''}${st.readOK?`<p class="small goodTxt">${esc(st.readOK)}</p>`:''}</div>
   <p class="small muted">${viaClaude?'Or type':'Or type'} the numbers from your sheet. The first four are enough to build your plan. The rest make it sharper.</p>
   <div class="grid2">${inp('date','Scan date','', 'date')}${inp('weight','Weight','kg')}${inp('smm','Skeletal muscle mass','kg')}${inp('pbf','Percent body fat','%')}${inp('bfm','Body fat mass','kg')}${inp('vfl','Visceral fat level','')}</div>
   <div class="chips">${chip('sfSex','male','Male',(f.sex||S.draft.sex||(S.profile&&S.profile.sex))==='male')}${chip('sfSex','female','Female',(f.sex||S.draft.sex||(S.profile&&S.profile.sex))==='female')}</div>
   <div class="grid2">${inp('age','Age','')}${inp('height','Height','cm')}</div>
   <details data-more="1" ${st.open1?'open':''}><summary>More from the sheet</summary><div class="grid2">${more.filter(x=>x.k!=='vfl').map(x=>inp(x.k,x.l,x.u)).join('')}</div></details>
   <details data-more="2" ${st.open2?'open':''}><summary>Segmental analysis</summary><p class="small muted">On the sheet, the column labelled Left is your left side.</p>
    ${SEG_GROUPS.map(([g,l])=>`<p class="small"><b>${l}</b></p><div class="grid5">${SEGS.map(([k,n])=>inp(g+'.'+k,n.replace('Left','L').replace('Right','R'),'')).join('')}</div>`).join('')}</details>
   ${st.errors&&st.errors.length?`<div class="find flag"><i>!</i><ul class="plain small">${st.errors.map(e=>'<li>'+esc(e)+'</li>').join('')}</ul></div>`:''}
   ${st.warnings&&st.warnings.length?`<div class="find warn"><i>!</i><ul class="plain small">${st.warnings.map(e=>'<li>'+esc(e)+'</li>').join('')}</ul></div>`:''}
   <button class="btn wide" data-a="saveScan">${st.warnings&&st.warnings.length?'Save anyway':'Save scan'}</button></div>`;
}
function rawFromDraft(){const f=S.scanDraft||{},o={};for(const k in f){if(f[k]&&typeof f[k]==='object')o[k]=Object.assign({},f[k]);else o[k]=f[k];}
  o.sex=o.sex||S.draft.sex||(S.profile&&S.profile.sex)||null;o.age=o.age||S.draft.age||(S.profile&&S.profile.age);o.height=o.height||S.draft.height||(S.profile&&S.profile.height);return o;}
function openScanSheet(target){S.scanDraft=S.scanDraft||{date:today()};ui.sheet={kind:'scan',target};renderSheet();}
async function shrinkToBlob(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,2000/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?res(b):rej(new Error('blob')),'image/jpeg',.9);};img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'));};img.src=u;});}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('script'));document.head.appendChild(s);});}
async function pdfToBlob(file){
  await loadPdfJs();
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise,page=await doc.getPage(1),vp=page.getViewport({scale:2.2});
  const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  await page.render({canvasContext:g,viewport:vp}).promise;return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('blob')),'image/jpeg',.9));
}
const READ_PROMPT=`You are reading the result sheet of an InBody body composition scan (any model: 120, 230, 270, 570, 770, 970). Return ONLY a JSON object with these keys, numbers without units, and null for anything not printed on the sheet:
{"date":"YYYY-MM-DD","sex":"male"|"female"|null,"age":n,"height":cm,"weight":kg,"tbw":litres,"protein":kg,"minerals":kg,"bfm":kg,"smm":kg,"ffm":kg,"bmi":n,"pbf":percent,"whr":n,"vfl":n,"bmr":kcal,"score":n,"targetWeight":kg,"fatControl":kg,"muscleControl":kg,
"seg":{"la":n,"ra":n,"tr":n,"ll":n,"rl":n},"segKg":{"la":n,"ra":n,"tr":n,"ll":n,"rl":n},"segFat":{"la":n,"ra":n,"tr":n,"ll":n,"rl":n},"segFatKg":{"la":n,"ra":n,"tr":n,"ll":n,"rl":n}}
Rules: use today's measurement, never the history chart. Dates printed as DD.MM.YYYY are day first. bfm is Body Fat Mass, smm is Skeletal Muscle Mass (SMM), ffm is Fat Free Mass, pbf is Percent Body Fat (PBF), vfl is Visceral Fat Level, bmr is Basal Metabolic Rate. seg holds the percentage figures in Segmental Lean Analysis and segKg the kg figures; segFat and segFatKg the same for Segmental Fat Analysis. la/ra = left/right arm, tr = trunk, ll/rl = left/right leg. The column labelled Left is the left side. Fat and muscle control are positive when the sheet says to gain (+) and negative when it says to lose (-). Read numbers exactly as printed; a comma is a decimal point.`;
const isPDF=file=>/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name);
async function readScanFile(file){
  const st=ui.sheet;if(!st||st.kind!=='scan')return;st.reading='Preparing the file…';st.readErr='';st.readOK='';st.filled=[];renderSheet();
  let r=null,how=isPDF(file)?'PDF':'photo';
  if(aiReady&&aiImages){
    try{const blob=isPDF(file)?await pdfToBlob(file):await shrinkToBlob(file);
      setReading('Claude is reading your scan. This takes 10 to 30 seconds…');
      r=await sample.json(READ_PROMPT,{images:[blob],modelTier:'default'});if(!r||typeof r!=='object')r=null;}
    catch(e){r=null;}}
  if(!r){try{r=await readOnPhone(file);}catch(e){r=null;}}
  if(ui.sheet!==st)return;
  st.reading='';
  const got=r?fillScanDraft(r):[];
  if(!got.length)st.readErr=`No numbers could be read from that ${how}. Try a sharper, straight-on photo in good light, or type the numbers in below.`;
  else{const miss=[['weight','weight'],['smm','skeletal muscle mass'],['pbf','body fat']].filter(([k])=>!(got.includes(k)||(k==='pbf'&&got.includes('bfm')))).map(x=>x[1]);
    st.filled=got;st.open1=st.open2=true;
    st.readOK=`Read ${got.length} numbers from your ${how}. They are outlined in blue: check each one against your sheet before you save.`+(miss.length?` Could not read your ${miss.join(' or ')}, so type ${miss.length>1?'them':'it'} in.`:'');save();}
  renderSheet();
}
function setReading(t){const st=ui.sheet;if(!st)return;st.reading=t;const el=$('readProg');if(el)el.textContent=t;else renderSheet();}
function fillScanDraft(r){const f=S.scanDraft=S.scanDraft||{},got=[];
  ['date','sex','age','height'].concat(SCAN_FIELDS.map(x=>x.k)).forEach(k=>{const v=r[k];if(v==null||v==='')return;if(k==='date'&&!/^\d{4}-\d\d-\d\d$/.test(v))return;if(k==='sex'&&v!=='male'&&v!=='female')return;f[k]=k==='date'||k==='sex'?v:String(v).replace(',','.');got.push(k);});
  SEG_GROUPS.forEach(([g])=>{if(r[g]&&typeof r[g]==='object'){f[g]=f[g]||{};let any=false;SEGS.forEach(([k])=>{if(r[g][k]!=null){f[g][k]=String(r[g][k]).replace(',','.');any=true;}});if(any)got.push(g);}});
  return got;}
// ---- On the phone: the text inside a PDF, or text recognition (Tesseract, open source) on a photo ----
const OCR='https://cdn.jsdelivr.net/npm/';let ocrW=null;
async function ocrWorker(){if(ocrW)return ocrW;
  if(!window.Tesseract)await loadScript(OCR+'tesseract.js@5.1.1/dist/tesseract.min.js');
  ocrW=await Tesseract.createWorker('eng',1,{workerPath:OCR+'tesseract.js@5.1.1/dist/worker.min.js',corePath:OCR+'tesseract.js-core@5.1.1',langPath:OCR+'@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
    logger:m=>{if(m.status==='recognizing text')setReading(`Reading the numbers… ${Math.round((m.progress||0)*100)}%`);else if(/load|initial/i.test(m.status||''))setReading('Getting the reader ready. The first time takes a little longer…');}});
  return ocrW;}
function toCanvas(src,w,h){const k=2600/Math.max(w,h),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);
  const d=g.getImageData(0,0,c.width,c.height),px=d.data;for(let i=0;i<px.length;i+=4){const y=.299*px[i]+.587*px[i+1]+.114*px[i+2];px[i]=px[i+1]=px[i+2]=y;}g.putImageData(d,0,0);return c;}
function imageCanvas(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const c=toCanvas(img,img.naturalWidth,img.naturalHeight);URL.revokeObjectURL(u);res(c);};img.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'));};img.src=u;});}
async function loadPdfJs(){if(!window.pdfjsLib){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js');}}
async function pdfPage(file){await loadPdfJs();const doc=await pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;return doc.getPage(1);}
async function pdfLines(page){const tc=await page.getTextContent(),it=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],y:i.transform[5],h:Math.abs(i.transform[3])||8})).sort((a,b)=>b.y-a.y||a.x-b.x),rows=[];
  it.forEach(i=>{const r=rows.find(r=>Math.abs(r.y-i.y)<=Math.max(2,i.h*.45));r?r.a.push(i):rows.push({y:i.y,a:[i]});});
  return rows.sort((a,b)=>b.y-a.y).map(r=>r.a.sort((p,q)=>p.x-q.x).map(i=>i.s).join(' ')).join('\n');}
async function readOnPhone(file){
  if(isPDF(file)){setReading('Opening the PDF…');const page=await pdfPage(file),text=await pdfLines(page),r=parseInBodyText(text);
    if(Object.keys(r).length>=4)return r;
    setReading('This PDF is a picture, so the phone is reading it…');const vp=page.getViewport({scale:2.2}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
    await page.render({canvasContext:g,viewport:vp}).promise;const w=await ocrWorker();return parseInBodyText((await w.recognize(toCanvas(c,c.width,c.height))).data.text);}
  setReading('Preparing the photo…');const c=await imageCanvas(file),w=await ocrWorker();setReading('Reading the numbers…');
  return parseInBodyText((await w.recognize(c)).data.text);}
function applyNewScan(sc){
  const before={t:T(),hiit:S.plan.days.filter(d=>d.kind==='hiit').length,goal:resolve(P()).goal,focus:resolve(P()).focus},prev=lastScan();
  S.scans=S.scans.filter(s=>!s.demo);
  S.scans.push(sc);let cmp=null;
  const latest=lastScan()===sc&&prev&&!prev.demo&&prev.date<sc.date;
  if(latest){cmp=compareScans(prev,sc,resolve(P()).goal);S.profile.kcalNudge=Math.max(-400,Math.min(400,(S.profile.kcalNudge||0)+cmp.nudge));}
  else if(prev&&prev.demo)S.profile.kcalNudge=0;
  if(sc.sex)S.profile.sex=sc.sex;if(sc.height)S.profile.height=sc.height;if(sc.age)S.profile.age=sc.age;
  S.plan=buildPlan(P());S.next%=S.plan.days.length;
  const after={t:T(),hiit:S.plan.days.filter(d=>d.kind==='hiit').length,goal:resolve(P()).goal,focus:resolve(P()).focus};
  if(lastScan()!==sc){ui.sheet=null;toast(`Scan from ${nice(sc.date)} added to your history. Your plan still follows your newest scan.`);return;}
  ui.sheet={kind:'update',before,after,cmp,a:analyseScan(sc,S.profile),date:sc.date};
}
function updateSheet(){const st=ui.sheet,b=st.before,a=st.after,an=st.a,ch=(l,x,y,u)=>`<div class="row between line"><span>${l}</span><b>${x===y?esc(y)+(u||''):`<s class="muted">${esc(x)}${u||''}</s> → ${esc(y)}${u||''}`}</b></div>`;
  return `<div role="dialog" aria-modal="true" aria-label="Plan updated"><div class="row between nowrap"><h2 class="grow">Plan updated</h2><button class="link" data-a="closeSheet">Close</button></div>
   <div class="card glow"><span class="small muted">From your scan on ${nice(st.date,{day:'numeric',month:'long'})}</span><h3>${esc(an.label)}</h3><p class="small">${esc(an.summary)}</p></div>
   ${st.cmp?`<div class="card"><b>${esc(st.cmp.verdict)}</b>${st.cmp.items.map(i=>`<p class="small">${esc(i.text)}</p>`).join('')}</div>`:''}
   <div class="card">${ch('Calories',fmt(b.t.kcal),fmt(a.t.kcal),' kcal')}${ch('Protein',b.t.protein,a.t.protein,' g')}${ch('HIIT days a week',b.hiit,a.hiit)}${ch('Goal',GOALS[b.goal][0],GOALS[a.goal][0])}${ch('Focus',FOCUS_NAME[b.focus],FOCUS_NAME[a.focus])}</div>
   <button class="btn wide" data-a="closeSheet" data-v="plan">See my plan</button></div>`;}

// ---------- Food ----------
function foodView(){
  const p=S.profile,t=T(),d=ui.foodDay,plan=mealDay(p,t,d),isToday=d===(new Date().getDay()+6)%7,f=S.food[today()]||{ticks:{},extra:[]};
  const tot=plan.reduce((a,m)=>({k:a.k+m[1].m.k,p:a.p+m[1].m.p}),{k:0,p:0});
  const ing=i=>Object.keys(i).map(k=>{const F=FOOD[k];return i[k]+' g '+F[0]+(F[5]?' (about '+Math.max(1,Math.round(i[k]/F[5]))+' '+F[6]+(Math.round(i[k]/F[5])>1?'s':'')+')':'');}).join(', ');
  return `<h1>Food</h1>
  <div class="tiles four"><div class="tile hi"><small>Calories</small><span class="num">${fmt(t.kcal)}</span></div><div class="tile"><small>Protein</small><span class="num">${t.protein}<i>g</i></span></div><div class="tile"><small>Carbs</small><span class="num">${t.carbs}<i>g</i></span></div><div class="tile"><small>Fat</small><span class="num">${t.fat}<i>g</i></span></div></div>
  <p class="small muted">${t.bmrFrom==='scan'?`Built from your scan: you burn ${fmt(t.bmr)} kcal at rest and about ${fmt(t.tdee)} a day with training.`:`Estimated: about ${fmt(t.tdee)} kcal a day with training. Add a scan for a measured number.`}
   ${t.kcal>t.tdee+20?' You eat above maintenance to build.':t.kcal<t.tdee-20?' You eat below maintenance to lose fat, never faster than 1% of body weight a week.':' You eat at maintenance.'}${t.nudge?` Adjusted ${sgn(t.nudge)} kcal from your last two scans.`:''} Aim for about ${t.water} litres of water.${p.age<18?' Under 18, so Graft keeps you at maintenance.':''}</p>
  <div class="chips">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((n,i)=>chip('foodDay',i,n,i===d)).join('')}</div>
  <button class="btn quiet sm" data-a="shop">${ico('check')} Shopping list for the week</button>
  <div class="card"><div class="row between"><h3>Meal plan${isToday?' · today':''}</h3><span class="small muted">${fmt(tot.k)} kcal · ${tot.p} g protein</span></div>
   ${plan.map((m,i)=>`<div class="meal"><div class="row between nowrap"><div class="grow"><span class="tag">${m[0]}</span><p><b>${m[1].n}</b></p></div>${isToday?`<button type="button" class="tick" data-a="ate" data-v="${i}" aria-pressed="${!!f.ticks[i]}" aria-label="Mark ${m[0]} eaten">${ico('check')}</button>`:''}</div>
    <p class="small muted">${ing(m[1].i)}</p><p class="small">${m[1].m.k} kcal · P ${m[1].m.p} g · C ${m[1].m.c} g · F ${m[1].m.f} g</p></div>`).join('')}</div>
  <div class="card"><h3>Ate something else today?</h3>
   ${f.extra.map((x,i)=>`<div class="row between line"><span class="grow">${esc(x.n)}</span><span class="small muted">${x.k} kcal · ${x.p} g</span><button class="link small" data-a="delExtra" data-v="${i}">Remove</button></div>`).join('')}
   <div class="row"><label class="f" for="x-name" style="flex:2">What<input id="x-name" maxlength="40" placeholder="Boerewors roll"></label><label class="f" for="x-kcal">kcal<input id="x-kcal" type="text" autocomplete="off" inputmode="numeric" min="0"></label><label class="f" for="x-pro">Protein g<input id="x-pro" type="text" autocomplete="off" inputmode="numeric" min="0"></label></div>
   <button class="btn quiet" data-a="addExtra">Add to today</button></div>
  <div class="card"><h3>Tips for your goal</h3><ul class="plain">${TIPS[t.goal].map(x=>'<li>'+x+'</li>').join('')}</ul></div>`;
}

// ---------- Progress ----------
function bests(){const b={};S.logs.forEach(l=>l.ex.forEach(e=>e.sets.forEach(s=>{if(s.w){const v=e1rm(s.w,s.r);if(!b[e.id]||v>b[e.id].v)b[e.id]={v,w:s.w,r:s.r};}})));return b;}
function progressView(){
  const pts=S.weights.map(w=>({d:w.date,y:w.kg})).concat(S.scans.map(s=>({d:s.date,y:s.weight}))).sort((a,b)=>a.d.localeCompare(b.d));
  const b=bests(),start=pts.length?pts[0].y:S.profile.weight,cur=curWeight(),diff=r1(cur-start);
  const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const wks=[5,4,3,2,1,0].map(i=>{const a=new Date(mon);a.setDate(mon.getDate()-7*i);const z=new Date(a);z.setDate(a.getDate()+7);return {l:a.getDate()+'/'+(a.getMonth()+1),n:S.logs.filter(l=>{const d=new Date(l.date+'T12:00');return d>=a&&d<z;}).length};});
  return `<h1>Progress</h1>
  <div class="tiles three"><div class="tile"><small>Workouts</small><span class="num">${S.logs.length}</span></div><div class="tile"><small>This week</small><span class="num">${weekCount()}<i>/ ${weekTarget()}</i></span></div><div class="tile"><small>Weight change</small><span class="num">${sgn(diff)}<i>kg</i></span></div></div>
  <div class="card"><h3>Sessions per week</h3><div class="bars">${wks.map(w=>`<div><span>${w.n}</span><i class="${w.n>=weekTarget()?'goal':''}" style="height:${Math.max(4,Math.min(1,w.n/Math.max(weekTarget(),1))*70)}px"></i><small>${w.l}</small></div>`).join('')}</div></div>
  <div class="card"><h3>Body weight</h3>${pts.length>1?lineChart(pts,'Body weight'):'<p class="small muted">Log your weight twice and your trend shows here.</p>'}
   <div class="row"><label class="f" for="w-kg">Today (kg)<input id="w-kg" type="text" autocomplete="off" inputmode="decimal" step="0.1" min="35" max="250" placeholder="${cur}"></label><button class="btn" data-a="addWeight" style="align-self:flex-end">Log weight</button></div>
   ${S.weights.slice(-4).reverse().map(x=>`<div class="row between small line"><span>${nice(x.date)}</span><b>${x.kg} kg</b></div>`).join('')}</div>
  <div class="card"><h3>Progress photos</h3><p class="small muted">Photos stay on this device only. Same spot, same light, same time of day works best. Tap two photos to compare.</p>
   <div class="chips">${['Front','Side','Back'].map(x=>chip('photoTag',x,x,ui.photoTag===x)).join('')}</div>
   <label class="btn quiet" for="photoIn">Add ${ui.photoTag.toLowerCase()} photo</label><input id="photoIn" type="file" accept="image/*" class="vh">
   <p class="small muted" id="photoNote">${esc(photoNote)}</p><div id="compare"></div><div class="photos" id="photos"></div></div>
  <div class="card"><h3>Personal bests</h3>${Object.keys(b).length?Object.keys(b).sort((x,y)=>b[y].v-b[x].v).slice(0,8).map(id=>`<div class="row between line"><span class="grow">${EXM[id]?esc(EXM[id].n):esc(id)}</span><b>${b[id].w} kg × ${b[id].r}</b></div>`).join(''):'<p class="small muted">Your best weighted sets appear here after your first workout.</p>'}</div>
  <div class="card"><h3>Workout history</h3>${S.logs.length?S.logs.slice(-10).reverse().map(l=>`<div class="row between line"><span class="grow"><b>${esc(l.name)}</b><br><span class="small muted">${nice(l.date)} · ${l.mins} min</span></span><span class="small muted">${l.ex.reduce((n,e)=>n+e.sets.length,0)} sets</span></div>`).join(''):'<p class="small muted">No workouts yet. Your first one is waiting on the Today tab.</p>'}</div>
  <div class="card"><h3>Back up your data</h3><p class="small muted">Everything is saved on this device only, with no account. ${TOP?'Save a backup file now and then and keep it somewhere safe, like your email or cloud drive.':'Copy a backup now and then and keep it in a note or an email to yourself.'} Photos are not included.</p>
   ${TOP?'<div class="row"><button class="btn quiet sm" data-a="saveFile">Save backup file</button><label class="btn ghost sm" for="restoreFile">Open backup file</label><input id="restoreFile" type="file" accept=".json,application/json" class="vh"></div>':''}
   <div class="row"><button class="btn quiet sm" data-a="copyBackup">Copy backup</button><button class="btn ghost sm" data-a="showRestore">Restore from text</button></div>
   ${ui.restore?'<textarea id="restoreText" rows="4" placeholder="Paste backup text here"></textarea><button class="btn sm" data-a="restore">Restore</button>':''}</div>
  <button class="link" data-a="reset">${ui.arm==='reset'?'Tap again to delete all my data on this device':'Reset everything'}</button>`;
}

// ---------- Workout ----------
function lastFor(id){for(let i=S.logs.length-1;i>=0;i--){const e=S.logs[i].ex.find(x=>x.id===id&&!x.timed);if(e&&e.sets.length)return {sets:e.sets,feel:S.logs[i].feel};}return null;}
function lastSets(id){const l=lastFor(id);return l?l.sets:null;}
function suggest(it){
  const x=EXM[it.id];
  if(it.timed)return {w:'',r:it.lo,note:`Work hard for the full ${it.lo} seconds, then rest ${it.rest}. Keep your form.`};
  if(x.unit==='min')return {w:'',r:it.lo,note:'Conversational pace. You should be able to talk in full sentences.'};
  const lf=lastFor(it.id),last=lf&&lf.sets;
  if(!last)return {w:'',r:'',note:x.unit==='s'?'Hold good form for the whole time.':x.bw?'Stop 2 reps before your form breaks.':'Pick a weight that leaves 2 reps in the tank.'};
  const w=last[0].w||0,top=last.length>=it.sets&&last.every(s=>s.r>=it.hi),lastTxt='Last time: '+last.map(s=>(s.w?s.w+' kg × ':'')+s.r).join(', ')+'. ';
  const inc=(x.s==='squat'||x.s==='hinge')?5:2.5;
  if(lf.feel==='hard')return {w:w||'',r:it.lo,note:lastTxt+'That session felt too hard, so keep the same weight and own every rep.'};
  if(lf.feel==='easy'&&w&&!top)return {w:w+inc,r:it.lo,note:lastTxt+'That session felt easy, so go up '+inc+' kg.'};
  if(top&&w){return {w:w+inc,r:it.lo,note:lastTxt+'You hit every set, so go up '+inc+' kg.'};}
  if(top)return {w:'',r:it.hi,note:lastTxt+(x.unit==='s'?'Add 5 to 10 seconds.':'Slow the lowering to 3 seconds, or swap to a harder version.')};
  return {w:w||'',r:Math.min(it.hi,Math.max(...last.map(s=>s.r))+1),note:lastTxt+'Same load, aim for one more rep.'};
}
function nextUp(){const a=S.active,day=a.day;const blk=day.blocks.find(b=>day.items.some((it,i)=>it.block===b.id&&a.ex[i].sets.some(s=>!s.done)));if(!blk)return null;
  const its=day.items.map((it,i)=>i).filter(i=>day.items[i].block===blk.id);
  if(blk.type==='circuit'){const R=Math.max(...its.map(i=>a.ex[i].sets.length));for(let r=0;r<R;r++)for(const i of its)if(a.ex[i].sets[r]&&!a.ex[i].sets[r].done)return {ei:i,si:r};}
  for(const i of its){const si=a.ex[i].sets.findIndex(s=>!s.done);if(si>=0)return {ei:i,si};}return null;}
function session(){
  const a=S.active,day=a.day,done=a.ex.reduce((n,e)=>n+e.sets.filter(s=>s.done).length,0),all=a.ex.reduce((n,e)=>n+e.sets.length,0),nu=nextUp(),mins=Math.max(1,Math.round((Date.now()-a.start)/60000));
  return `<div class="row between"><div><span class="small muted">${mins} min in · ${done} of ${all} sets</span><h2>${esc(day.name)}</h2></div><button class="link" data-a="cancelSession">${ui.arm==='cancel'?'Tap again to discard':'Discard'}</button></div>
  ${bar(done/all*100)}
  ${day.blocks.map(b=>{const its=day.items.map((it,i)=>[it,i]).filter(([it])=>it.block===b.id);if(!its.length)return '';
    const timed=b.type==='interval'||b.type==='tabata',bd=its.every(([,i])=>a.ex[i].sets.every(s=>s.done));
    if(timed)return `<section class="card block ${bd?'bdone':'glow'}"><div class="bhead"><b>${esc(b.label)}</b><span class="small muted">${esc(b.note)}</span></div>
      ${its.map(([it,i])=>{const x=EXM[it.id],e=a.ex[i];return `<div class="exrow">${thumb(it.id)}<div class="grow"><b>${esc(x.n)}</b><span class="small muted">${it.lo} s on · ${it.rest} s off</span></div><span class="rounds">${e.sets.map((s,si)=>`<button class="dotbtn" data-a="tickRound" data-v="${i}:${si}" aria-pressed="${s.done}" aria-label="Round ${si+1} of ${esc(x.n)} done">${si+1}</button>`).join('')}</span></div>`;}).join('')}
      <button class="btn wide" data-a="intervals" data-v="${b.id}">${ico('play')} ${bd?'Run again':'Start intervals'}</button></section>`;
    return `<section class="block"><div class="bhead"><b>${esc(b.label)}</b>${b.note?`<span class="small muted">${esc(b.note)}</span>`:''}</div>
     ${its.map(([it,i])=>{const x=EXM[it.id],e=a.ex[i],isNext=nu&&nu.ei===i,steady=x.unit==='min';
      return `<div class="card ex ${isNext?'glow':''}"><div class="row nowrap">${thumb(it.id,'lg')}<div class="grow"><h3>${esc(x.n)}</h3><span class="tag">${presc(it)}</span> <button class="link small" data-a="demo" data-v="${it.id}">How to do it</button></div></div>
       <p class="small muted">${esc(x.cue)}</p><p class="small"><b>${esc(e.note)}</b></p>
       <div class="setrow head"><span></span><span>${steady?'':x.bw?'+ kg':'kg'}</span><span>${steady?'minutes':x.unit==='s'?'seconds':'reps'}</span><span></span></div>
       ${e.sets.map((s,si)=>`<div class="setrow${s.done?' done':''}${isNext&&nu.si===si?' now':''}"><span>${b.type==='circuit'?'R':''}${si+1}</span>${steady?'<span></span>':`<input aria-label="${esc(x.n)} set ${si+1} weight in kg" data-s="${i}:${si}:w" type="text" autocomplete="off" inputmode="decimal" step="0.5" min="0" value="${esc(s.w)}">`}<input aria-label="${esc(x.n)} set ${si+1} ${steady?'minutes':x.unit==='s'?'seconds':'reps'}" data-s="${i}:${si}:r" type="text" autocomplete="off" inputmode="numeric" min="0" value="${esc(s.r)}" placeholder="${it.lo}${it.hi!==it.lo?'–'+it.hi:''}"><button type="button" class="tick" data-a="tick" data-v="${i}:${si}" aria-pressed="${!!s.done}" aria-label="Mark set ${si+1} done">${ico('check')}</button></div>`).join('')}</div>`;}).join('')}</section>`;}).join('')}
  <button class="btn wide big" data-a="finish" ${done?'':'disabled'}>Finish workout</button>`;
}
function startRest(sec,label){restEnd=Date.now()+sec*1000;$('rest').hidden=false;$('restL').textContent=label||'Rest';clearInterval(restTimer);
  const tk=()=>{const left=Math.max(0,Math.round((restEnd-Date.now())/1000));$('restT').textContent=Math.floor(left/60)+':'+pad(left%60);if(left<=0){stopRest();beep(990,.18);try{navigator.vibrate&&navigator.vibrate(200);}catch(e){}}};tk();restTimer=setInterval(tk,250);}
function stopRest(){clearInterval(restTimer);$('rest').hidden=true;}

// ---------- Interval player ----------
let actx=null,PL=null,plTimer=null,wake=null;
function beep(f,d){try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;o.frequency.value=f||880;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.35,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+(d||.12));o.start(t);o.stop(t+(d||.12)+.02);}catch(e){}}
function buildSeq(bid){const day=S.active.day,b=day.blocks.find(x=>x.id===bid),its=day.items.map((it,i)=>i).filter(i=>day.items[i].block===bid),seq=[{ph:'ready',dur:5,ei:its[0]}];
  for(let r=0;r<b.rounds;r++)its.forEach((ei,k)=>{seq.push({ph:'work',dur:b.work,ei,r});const lastR=k===its.length-1,end=lastR&&r===b.rounds-1;if(!end)seq.push({ph:'rest',dur:lastR&&b.restRound?b.restRound:b.rest,ei:lastR?its[0]:its[k+1],r,between:lastR&&!!b.restRound});});
  return {b,seq};}
function speak(t){if(S.voice===false||!('speechSynthesis' in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.05;speechSynthesis.speak(u);}catch(e){}}
const plName=st=>EXM[S.active.day.items[st.ei].id].n;
function playerOpen(bid){const {b,seq}=buildSeq(bid);PL={bid,b,seq,i:0,end:Date.now()+seq[0].dur*1000,paused:0,last:-1};beep(660,.08);speak('Get ready. First up, '+plName(seq[0])+'.');
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(w=>wake=w).catch(()=>{});}catch(e){}
  $('player').hidden=false;drawPlayer(true);clearInterval(plTimer);plTimer=setInterval(()=>drawPlayer(false),200);}
function playerStep(){const st=PL.seq[PL.i];if(st.ph==='work'){const e=S.active.ex[st.ei].sets[st.r];if(e){e.done=true;e.r=PL.b.work;save();}}
  PL.i++;if(PL.i>=PL.seq.length){playerClose(true);return;}PL.end=Date.now()+PL.seq[PL.i].dur*1000;PL.last=-1;beep(PL.seq[PL.i].ph==='work'?1040:520,.25);
  {const n=PL.seq[PL.i];speak(n.ph==='work'?'Go. '+plName(n)+'.':(n.between?'Rest between rounds. Next, ':'Rest. Next, ')+plName(n)+'.');}try{navigator.vibrate&&navigator.vibrate(PL.seq[PL.i].ph==='work'?[120,60,120]:150);}catch(e){}drawPlayer(true);}
function playerClose(done){clearInterval(plTimer);$('player').hidden=true;try{wake&&wake.release();}catch(e){}wake=null;const b=PL&&PL.b;PL=null;if(done){beep(1200,.4);toast((b?b.label:'Block')+' done. Nice work.');}render();}
function drawPlayer(full){if(!PL)return;const st=PL.seq[PL.i],left=PL.paused?PL.paused:Math.max(0,PL.end-Date.now()),s=Math.ceil(left/1000);
  if(!PL.paused&&left<=0){playerStep();return;}
  if(!PL.paused&&s<=3&&s!==PL.last&&s>0){beep(st.ph==='work'?880:740,.08);}
  if(!PL.paused&&st.ph==='work'&&st.dur>=20&&s===Math.ceil(st.dur/2)&&s!==PL.last&&PL.half!==PL.i){PL.half=PL.i;speak('Halfway.');}PL.last=s;
  const x=EXM[S.active.day.items[st.ei].id],pct=1-left/(st.dur*1000),C=2*Math.PI*88;
  if(full){const nxt=PL.seq.slice(PL.i+1).find(q=>q.ph==='work'),works=PL.seq.filter(q=>q.ph==='work').length,doneW=PL.seq.slice(0,PL.i).filter(q=>q.ph==='work').length;
    $('player').innerHTML=`<div class="pl ${st.ph}"><div class="row between"><span class="small">${esc(PL.b.label)} · round ${(st.r||0)+1} of ${PL.b.rounds}</span><button class="link" data-a="plEnd">End</button></div>
     <div class="plph">${st.ph==='work'?'Work':st.ph==='ready'?'Get ready':st.between?'Rest between rounds':'Rest'}</div>
     <div class="ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="rbg"/><circle id="plArc" cx="100" cy="100" r="88" class="rfg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C*pct).toFixed(1)}" transform="rotate(-90 100 100)"/></svg><b id="plT">${s}</b></div>
     <div class="plmove"><div class="plfig">${POSE_OF[x.id]?figHTML(x.id,null,true):''}</div><div><small>${st.ph==='work'?'Now':'Up next'}</small><h2>${esc(x.n)}</h2><p class="small">${esc(x.cue)}</p></div></div>
     ${nxt&&st.ph==='work'?`<p class="small muted">Then: ${esc(EXM[S.active.day.items[nxt.ei].id].n)}</p>`:''}
     <div class="bar thin"><i style="width:${doneW/works*100}%"></i></div>
     <div class="row center"><button class="btn ghost" data-a="plPause">${PL.paused?'Resume':'Pause'}</button><button class="btn quiet" data-a="plSkip">Skip</button></div>
     ${'speechSynthesis' in window?`<button class="link small center" data-a="plVoice">${S.voice===false?'Voice cues off. Turn on':'Voice cues on. Turn off'}</button>`:''}</div>`;
    mountFigs($('player'));}
  else{const t=$('plT'),arc=$('plArc');if(t)t.textContent=s;if(arc)arc.setAttribute('stroke-dashoffset',(C*pct).toFixed(1));}
}

// ---------- Coach ----------
function quickQA(){
  const p=P(),t=T(),q=resolve(p),a=AN(),pl=S.plan,it=pl.days[0].items[0],nH=pl.days.filter(d=>d.kind==='hiit').length;
  const list=[];
  if(a)list.push(['What does my scan mean?',`${a.label}. ${a.summary} ${a.findings.filter(f=>f.tone!=='good').map(f=>f.title+': '+f.text).join(' ')}`.trim()]);
  list.push(['Why these calories?',`${t.bmrFrom==='scan'?'Your scan measured your resting burn at':'Your resting burn is estimated at'} ${fmt(t.bmr)} kcal. Training ${p.days} days a week takes you to about ${fmt(t.tdee)} kcal a day. ${GOAL_FOR[q.goal]}, Graft sets ${fmt(t.kcal)} kcal${t.kcal>t.tdee+20?', a small surplus':t.kcal<t.tdee-20?', a deficit no faster than 1% of body weight a week':', maintenance'}${t.nudge?`, including ${sgn(t.nudge)} kcal from your last two scans`:''}. Protein is ${t.protein} g${t.bmrFrom==='scan'?', worked out from your lean mass rather than total weight':''}.`]);
  list.push(['How does a HIIT session work?',nH?'Each HIIT day has three parts. First a strength circuit: one set of each move back to back with a short break between moves, then a longer rest, repeated for the rounds shown. Then metabolic intervals: press Start intervals and Graft times every work and rest period with beeps, so you only have to move. Last, a short core finisher in the same timed style. Warm up for 5 minutes first.':'Your plan has no HIIT days right now, either because you chose classic sets or because your scan says to build first. Change your style under My details.']);
  list.push(['Is my plan right for my goal?',`It is built for ${GOALS[q.goal][0].toLowerCase()}: ${p.days} sessions a week of about ${p.mins} minutes${nH?`, ${nH} of them HIIT`:''}, with the first move at ${it.sets} × ${it.lo}${it.hi!==it.lo?' to '+it.hi:''}. Every exercise comes from the equipment you chose. Give it ${RESCAN_WEEKS} weeks, then rescan and Graft adjusts it from the result.`]);
  list.push(['When do I add weight?','When you reach the top of the rep range on every set of an exercise. Add 2.5 kg for upper body lifts and 5 kg for squats and deadlifts. For bodyweight moves, slow the lowering to 3 seconds or swap to a harder version. In timed intervals, aim for more reps in the same time. Graft checks your last session and tells you at the start of each exercise.']);
  list.push(['I am sore. Should I train?','Stiff, tender muscles a day or two after training are normal and usually ease once you warm up. Check the Recovery map on the Body tab: if the muscles today\'s session hits are under 60%, Graft offers a fresher session instead. Sharp pain, joint pain, or pain that gets worse as you move is different: stop that exercise and see a doctor or physio.']);
  list.push(['When should I rescan?',`Every ${RESCAN_WEEKS} weeks. Scan at the same time of day as last time, before eating or training, after the bathroom, on the same model of machine. Differences in water from a big meal or a hard session can move the numbers by more than a month of real change.`]);
  list.push(['My weight is not changing',q.goal==='fat'?`Check the average of 3 morning weigh-ins a week for 2 weeks first. If it still has not moved, eat 100 to 150 kcal less a day, but never below ${fmt(t.floor)} kcal, or add a 20-minute walk each day. Your next scan will show whether you are losing fat while gaining muscle, which the scale cannot.`:q.goal==='muscle'?'Check the average of 3 morning weigh-ins a week for 2 weeks first. If it still has not moved, add 150 kcal a day, mostly from carbs, and make sure your lifts are still going up.':'For your goal the scale matters less than your scan and your training. Watch your muscle and fat on the next scan, and whether your weights and reps are improving.']);
  return list;
}
function coachPrompt(){
  const p=P(),t=T(),q=resolve(p),a=AN(),sc=lastScan();
  return `You are the coach inside Graft, a fitness app built around InBody scans and HIIT-style full-body training. Be practical, specific and brief: under 150 words unless asked for more, plain text with no markdown. Use metric units. Do not diagnose or treat medical problems; for pain, injury, pregnancy, eating concerns or health conditions tell the user to see a doctor, dietitian or physio. Never recommend eating below ${t.floor} kcal a day or losing more than 1% of body weight a week. Never suggest a calorie deficit when the scan shows body fat below the healthy range.
User: ${p.sex}, ${p.age} years, ${p.height} cm, ${curWeight()} kg. Goal chosen: ${GOALS[p.goal][0]}; planned as: ${GOALS[q.goal][0]}. Experience: ${p.level}. Trains ${p.days} days a week, ${p.mins} min, style ${styleName(q)}. Equipment: ${p.equip.map(k=>EQUIP[k]).join(', ')||'none (bodyweight)'}. Goes easy on: ${p.avoid.join(', ')||'nothing'}. Diet: ${p.diet}.
${sc?`Latest InBody scan ${sc.date}: weight ${sc.weight} kg, skeletal muscle ${sc.smm} kg (${a.metrics.smmPct}% of standard), body fat ${a.metrics.pbf}% (${r1(a.metrics.bfm)} kg; healthy ${a.metrics.pbfRange.join('-')}%), visceral fat ${sc.vfl??'n/a'}, BMR ${a.metrics.bmr} kcal${sc.seg?`, segmental lean % L arm ${sc.seg.la} R arm ${sc.seg.ra} trunk ${sc.seg.tr} L leg ${sc.seg.ll} R leg ${sc.seg.rl}`:''}. Graft's reading: ${a.label}. ${a.summary}`:'No InBody scan yet.'}
Daily targets: ${t.kcal} kcal, ${t.protein} g protein, ${t.carbs} g carbs, ${t.fat} g fat.
Plan: ${S.plan.days.map(d=>d.name+' ('+d.items.map(i=>EXM[i.id].n+' '+presc(i)).join('; ')+')').join(' | ')}
Workouts logged: ${S.logs.length}. Recent: ${S.logs.slice(-3).map(l=>l.date+' '+l.name).join(', ')||'none yet'}.`;
}
async function ask(q){
  q=(q||'').trim();if(!q||ui.coachBusy||!sample)return;ui.coachErr='';
  S.chat.push({role:'user',content:q});S.chat=S.chat.slice(-20);ui.coachBusy=true;save();renderSheet();
  const msgs=S.chat.map(m=>({role:m.role,content:m.content}));if(msgs[0].role!=='user')msgs.shift();msgs[0]={role:'user',content:coachPrompt()+'\n\nQuestion: '+msgs[0].content};
  try{const r=await sample(msgs,{cache:false,onText:({text})=>{const el=$('streaming');if(el)el.textContent=text;}});S.chat.push({role:'assistant',content:r.text});}
  catch(e){S.chat.pop();if(e&&e.code==='not_granted'){aiReady=false;}else ui.coachErr=e&&e.code==='rate_limited'?'The coach is busy. Wait a minute and ask again.':'The coach could not answer. Check your connection and ask again.';}
  ui.coachBusy=false;save();renderSheet();
}
function coachSheet(){
  return `<div role="dialog" aria-modal="true" aria-label="Coach"><div class="row between nowrap"><h2 class="grow">${ico('spark')} Coach</h2><button class="link" data-a="closeSheet">Close</button></div>
  <p class="small muted">Answers use your scan, plan and targets. Treat them as guidance and see a doctor or physio for pain or health problems.</p>
  <div class="chat">${S.chat.map(m=>`<div class="msg ${m.role==='user'?'me':'ai'}">${esc(m.content)}</div>`).join('')}${ui.coachBusy?'<div class="msg ai" id="streaming">Thinking…</div>':''}</div>
  ${ui.coachErr?`<p class="small warnTxt">${esc(ui.coachErr)}</p>`:''}
  <p class="small"><b>Quick answers</b></p><div class="chips">${quickQA().map((q,i)=>`<button type="button" class="chip" data-a="quick" data-v="${i}">${q[0]}</button>`).join('')}</div>
  ${aiReady?`<div class="row nowrap" id="chatEnd"><label class="f grow" for="q"><span class="small muted">Your question</span><textarea id="q" rows="2" maxlength="600"></textarea></label><button class="btn" data-a="send" style="align-self:flex-end" ${ui.coachBusy?'disabled':''}>Send</button></div>`:'<p class="small muted">Typed questions need the AI coach, which is not available in this view. The quick answers above use your own scan, plan and targets.</p>'}
  ${S.chat.length?'<button class="link small" data-a="clearChat">Clear conversation</button>':''}</div>`;
}

// ---------- Sheets ----------
// Steps: Lean & Strong's own cues where the move is in that programme, Graft's how-to for the rest.
function stepsOf(id){return CUES[id]?CUES[id].c:(typeof HOWTO!=='undefined'&&HOWTO[id])||[];}
function muscleChips(id){const mm=relMuscles(musclesOf(id)),ks=Object.keys(mm).filter(m=>mm[m]>=.4&&MUSCLES[m]).sort((a,b)=>mm[b]-mm[a]);
  return ks.length?`<div class="chips static mus">${ks.map(m=>`<span class="chip ${mm[m]>=.75?'hot':'cool'}">${MUSCLES[m]}</span>`).join('')}</div>`:'';}
function demoSheet(id){const x=EXM[id],steps=stepsOf(id),knee=CUES[id]&&CUES[id].k,joint=x.avoid&&x.avoid.length;
  return `<div role="dialog" aria-modal="true" aria-label="${esc(x.n)}"><div class="row between nowrap"><h2 class="grow">${esc(x.n)}</h2><button type="button" class="link" data-a="closeSheet" id="sheetClose">Close</button></div>
   ${POSE_OF[id]?`<div class="demo fig">${figHTML(id)}<span class="demolegend"><i class="hot"></i>Main muscles <i class="cool"></i>Helping</span></div>`:''}
   ${muscleChips(id)}
   <p><b>${esc(x.cue)}</b></p>
   ${steps.length?`<ol class="steps">${steps.map(t=>'<li>'+esc(t)+'</li>').join('')}</ol>`:''}
   ${knee?`<p class="small note"><b>Knees:</b> ${esc(knee)}</p>`:''}
   ${joint?`<p class="small muted">Go easy if your ${x.avoid.map(a=>({knee:'knees',back:'lower back',shoulder:'shoulders'})[a]).join(' or ')} complain.</p>`:''}
   <button type="button" class="btn wide" data-a="closeSheet">Got it</button></div>`;}
function renderSheet(){
  const el=$('sheet'),st=ui.sheet;
  if(!st){el.hidden=true;el.textContent='';return;}
  const scroll=el.firstElementChild?el.firstElementChild.scrollTop:0;
  el.innerHTML=st.kind==='demo'?demoSheet(st.id):st.kind==='scan'?scanSheet():st.kind==='update'?updateSheet():st.kind==='program'?programSheet():st.kind==='shop'?shopSheet():st.kind==='lib'?libSheet():coachSheet();
  el.hidden=false;if(el.firstElementChild)el.firstElementChild.scrollTop=scroll;mountFigs(el);
  if(st.kind==='coach'){const c=el.querySelector('.chat');if(c&&S.chat.length)c.lastElementChild&&c.lastElementChild.scrollIntoView({block:'end'});}
}

// ---------- Photos (kept in this browser only) ----------
let idb=null;
function openDB(){return new Promise(res=>{try{const r=indexedDB.open('graft-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);}catch(e){res(null);}});}
async function loadPhotos(){idb=await openDB();if(!idb){photoNote='This browser cannot store photos, so they will only last until you close the page.';return;}
  await new Promise(res=>{try{const q=idb.transaction('photos').objectStore('photos').getAll();q.onsuccess=()=>{photos=q.result||[];res();};q.onerror=()=>res();}catch(e){res();}});
  photos.sort((a,b)=>a.id-b.id);if(S.profile&&ui.tab==='progress'&&!ui.editing)drawPhotos();}
function shrink(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const k=Math.min(1,1080/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?res(b):rej(),'image/jpeg',.82);};img.onerror=()=>{URL.revokeObjectURL(u);rej();};img.src=u;});}
async function addPhoto(file){
  try{const blob=await shrink(file),rec={id:Date.now(),date:today(),tag:ui.photoTag,blob};photos.push(rec);
    if(idb)await new Promise(res=>{const tx=idb.transaction('photos','readwrite');tx.objectStore('photos').put(rec);tx.oncomplete=res;tx.onerror=()=>{photoNote='That photo could not be saved. Your device storage may be full.';res();};});
  }catch(e){photoNote='That file could not be read as a photo. Try a JPEG or PNG.';}
  render();}
const urls=new Map();const urlOf=p=>{if(!urls.has(p.id))urls.set(p.id,URL.createObjectURL(p.blob));return urls.get(p.id);};
function drawPhotos(){
  const g=$('photos'),c=$('compare');if(!g)return;g.textContent='';c.textContent='';
  photos.slice().reverse().forEach(p=>{const b=document.createElement('button');b.type='button';b.dataset.a='pick';b.dataset.v=p.id;b.setAttribute('aria-pressed',ui.pick.includes(p.id));
    const im=document.createElement('img');im.src=urlOf(p);im.alt=p.tag+' photo from '+nice(p.date);const em=document.createElement('em');em.textContent=nice(p.date)+' · '+p.tag;b.append(im,em);g.append(b);});
  const sel=ui.pick.map(id=>photos.find(p=>p.id===id)).filter(Boolean).sort((a,b)=>a.id-b.id);
  if(sel.length===2){const d=document.createElement('div');d.className='compare';sel.forEach(p=>{const f=document.createElement('figure'),im=document.createElement('img'),cap=document.createElement('figcaption');im.src=urlOf(p);im.alt=p.tag+' photo from '+nice(p.date);cap.className='small muted';cap.textContent=nice(p.date)+' · '+p.tag;f.append(im,cap);d.append(f);});c.append(d);}
  if(sel.length===1){const b=document.createElement('button');b.className='link small';b.dataset.a='delPhoto';b.dataset.v=sel[0].id;b.textContent='Delete selected photo';c.append(b);}
}

function programSheet(){const st=ui.sheet,busy=!!S.active,pick=(v,t,sub,on,tag)=>opt('progPick',v,t,sub,on,tag?` <em class="tag">${tag}</em>`:'');
  return `<div role="dialog" aria-modal="true" aria-label="Change programme"><div class="row between nowrap"><h2 class="grow">Change programme</h2><button class="link" data-a="closeSheet">Close</button></div>
   <p class="small muted">Your workouts, scans, food and photos all stay. Only the plan changes, and you can switch back any time.</p>
   <p class="small muted">Built for you from your scan</p>
   ${Object.keys(STYLES).map(k=>pick(k,STYLES[k][0],STYLES[k][1],!st.program&&st.style===k,k==='hiit'?'Graft style':'')).join('')}
   <p class="small muted">Set programmes</p>
   ${Object.keys(PROGRAMS).map(k=>pick('p:'+k,PROGRAMS[k].name,PROGRAMS[k].sub,st.program===k,'Programme')).join('')}
   <p><b>Days a week</b></p><div class="chips">${st.program?chip('progDays',5,'5 gym days',st.days!==6)+chip('progDays',6,'5 + Saturday cardio',st.days===6):[2,3,4,5,6].map(n=>chip('progDays',n,n,st.days===n)).join('')}</div>
   ${st.program?'':`<p><b>Time per session</b></p><div class="chips">${[30,45,60].map(n=>chip('progMins',n,n+' min',st.mins===n)).join('')}</div>`}
   ${busy?'<p class="small note">Finish or discard the workout in progress first.</p>':''}
   <button class="btn wide" data-a="progApply" ${busy?'disabled':''}>Use this plan</button></div>`;}

function shopSheet(){const p=S.profile,t=T(),tot={};
  for(let d=0;d<7;d++)mealDay(p,t,d).forEach(m=>{for(const k in m[1].i)tot[k]=(tot[k]||0)+m[1].i[k];});
  const amt=(k,g)=>{const F=FOOD[k];const r=g>=1000?(Math.round(g/100)/10)+' kg':Math.round(g/10)*10+' g';return F[5]?`${r} (about ${Math.max(1,Math.round(g/F[5]))} ${F[6]}${Math.round(g/F[5])>1?'s':''})`:r;};
  const rows=Object.keys(tot).sort((a,b)=>FOOD[a][0].localeCompare(FOOD[b][0]));ui.shopText='Graft shopping list\n'+rows.map(k=>'- '+FOOD[k][0]+': '+amt(k,tot[k])).join('\n');
  return `<div role="dialog" aria-modal="true" aria-label="Shopping list"><div class="row between nowrap"><h2 class="grow">Shopping list</h2><button class="link" data-a="closeSheet">Close</button></div>
   <p class="small muted">Everything in your 7-day meal plan at ${fmt(t.kcal)} kcal a day. Amounts are what you eat, so anything marked cooked is its cooked weight.</p>
   <div class="card">${rows.map(k=>`<div class="row between line"><span>${esc(FOOD[k][0][0].toUpperCase()+FOOD[k][0].slice(1))}</span><b>${amt(k,tot[k])}</b></div>`).join('')}</div>
   <button class="btn wide" data-a="copyShop">Copy list</button></div>`;}
function libSheet(){const st=ui.sheet,eq=S.profile.equip,MS=['chest','delts','triceps','biceps','lats','traps','abs','obliques','lowback','glutes','quads','hams','calves'];
  const list=EX.filter(x=>(!st.mine||hasEquip(x,eq))&&(st.m==='all'||(relMuscles(musclesOf(x.id))[st.m]||0)>=.75)).sort((a,b)=>a.n.localeCompare(b.n));
  return `<div role="dialog" aria-modal="true" aria-label="Exercise library"><div class="row between nowrap"><h2 class="grow">Exercise library</h2><button class="link" data-a="closeSheet">Close</button></div>
   <p class="small muted">Pick a muscle to see the moves that work it. Pink on a figure is the main muscle.</p>
   <div class="chips">${chip('libM','all','All',st.m==='all')}${MS.map(m=>chip('libM',m,MUSCLES[m],st.m===m)).join('')}</div>
   <div class="chips">${chip('libMine','1','Only kit I have',st.mine)}</div>
   <p class="small muted">${list.length} exercise${list.length===1?'':'s'}</p>
   ${list.map(x=>`<div class="exrow wide">${thumb(x.id)}<button type="button" class="grow libname" data-a="demo" data-v="${x.id}"><b>${esc(x.n)}</b><span class="small muted">${esc(SLOT_LABEL[x.s]||'')}${x.e.length?' · '+x.e.flat().map(k=>EQUIP[k]).filter(Boolean).join(', '):' · No equipment'}</span></button></div>`).join('')}</div>`;}
const TOP=(()=>{try{return window.top===window.self;}catch(e){return false;}})();
let installEvt=null;
const standalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}catch(e){return false;}};
const iOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installCard(){if(!TOP||standalone()||S.installNo||S.installDone)return '';
  if(installEvt)return `<section class="card"><h3>Put Graft on your home screen</h3><p class="small muted">It opens like an app, works offline in the gym, and keeps your data safer.</p><div class="row"><button class="btn sm" data-a="install">Install</button><button class="btn ghost sm" data-a="installNo">Not now</button></div></section>`;
  if(iOS)return `<section class="card"><h3>Put Graft on your home screen</h3><p class="small muted">In Safari, tap the Share button, then <b>Add to Home Screen</b>. It opens like an app and works offline in the gym.</p><p class="small muted">An iPhone keeps the home-screen app's data apart from Safari's. Before you switch, tap <b>Save backup file</b> on the Progress tab here, then open that file in the new app.</p><button class="btn ghost sm" data-a="installNo">Got it</button></section>`;
  return '';}
function restoreFrom(txt){try{const L=JSON.parse(txt);if(!L||L.v!==2||!L.profile)throw 0;S=Object.assign(fresh(),L);ui.restore=false;save();render();toast('Backup restored.');}catch(e){toast('That is not a Graft backup. Use the whole file or text.');}}

// ---------- Actions ----------
const A={
  set(k,v){S.draft[k]=v;},setn(k,v){S.draft[k]=+v;},
  style(_,v){const d=S.draft;if(v.startsWith('p:')){d.program=v.slice(2);d.days=Math.min(6,Math.max(5,d.days));d.mins=60;}else{d.style=v;d.program=null;}},
  progOpen(){const p=S.profile;ui.sheet={kind:'program',style:p.style||'hiit',program:p.program||null,days:p.days,mins:p.mins};renderSheet();return 'norender';},
  progPick(_,v){const st=ui.sheet;if(v.startsWith('p:')){st.program=v.slice(2);st.days=Math.min(6,Math.max(5,st.days));st.mins=60;}else{st.style=v;st.program=null;}renderSheet();return 'norender';},
  progDays(_,v){ui.sheet.days=+v;renderSheet();return 'norender';},
  progMins(_,v){ui.sheet.mins=+v;renderSheet();return 'norender';},
  progApply(){const st=ui.sheet;if(S.active)return 'norender';Object.assign(S.profile,{style:st.style,program:st.program,days:st.days,mins:st.mins});
    S.plan=buildPlan(P());S.next=0;ui.open={};ui.swap=null;ui.sheet=null;renderSheet();toast(`Plan changed to ${styleName(resolve(P()))}. Your history is kept.`);go('plan');window.scrollTo(0,0);},
  tog(k,v){const a=S.draft[k],i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);},
  preset(_,v){S.draft.equip={gym:Object.keys(EQUIP),home:['db','bench','band'],none:[]}[v];},
  back(){S.draft.step--;window.scrollTo(0,0);},cancelEdit(){ui.editing=false;},
  next(){if(!stepOK())return;const d=S.draft;if(d.step<STEPS-1){d.step++;window.scrollTo(0,0);return;}
    const p={goal:d.goal,sex:d.sex,age:+d.age,height:+d.height,weight:+d.weight,level:d.level,days:d.days,mins:d.program?60:d.mins,style:d.style,program:d.program||null,equip:d.equip.slice(),avoid:d.avoid.slice(),diet:d.diet,focus:d.focus,kcalNudge:S.profile?S.profile.kcalNudge||0:0};
    if(!ui.editing&&d.scan){S.scans=[];if(d.demoPrev)S.scans.push(d.demoPrev);S.scans.push(Object.assign({id:d.scan.id||uid()},d.scan));p.kcalNudge=d.demoPrev?compareScans(d.demoPrev,d.scan,resolve(Object.assign({},p,{scan:d.scan})).goal).nudge:0;}
    if(S.profile&&S.weights.length&&p.weight!==curWeight())S.weights.push({date:today(),kg:p.weight});
    const added=ui.editing&&d.scan&&!d.scan.demo?Object.assign({id:d.scan.id||uid()},d.scan):null;
    S.profile=p;S.plan=buildPlan(P());S.next=0;if(!S.active||!ui.editing)S.active=null;ui.editing=false;S.draft.scan=null;S.draft.demoPrev=null;go('today');window.scrollTo(0,0);
    if(added){applyNewScan(added);renderSheet();}
    try{if(TOP&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});}catch(e){}},
  edit(){S.draft=Object.assign(blankDraft(),S.profile,{weight:curWeight(),step:0,scan:null});ui.editing=true;window.scrollTo(0,0);},
  scanStart(_,v){openScanSheet(v);return 'norender';},
  demoScan(){const [d1,d2]=DEMO_SCANS();
    if(!S.profile){Object.assign(S.draft,{scan:d2,demoPrev:d1,sex:'male',age:34,height:178,weight:86.4});return;}
    S.scans=S.scans.filter(s=>!s.demo);if(S.scans.length){toast('You already have a real scan, so the demo was not added.');return;}
    S.scans.push(d1,d2);S.profile.kcalNudge=compareScans(d1,d2,resolve(P()).goal).nudge;S.plan=buildPlan(P());S.next%=S.plan.days.length;toast('Demo scans added. Replace them with your own any time.');},
  sfSex(_,v){S.scanDraft=S.scanDraft||{};S.scanDraft.sex=v;renderSheet();return 'norender';},
  saveScan(){const st=ui.sheet,sc=normalizeScan(rawFromDraft()),ck=checkScan(sc);
    st.errors=ck.errors;const warnKey=ck.warnings.join('|');
    if(ck.errors.length){st.warnings=ck.warnings;renderSheet();$('sheet').firstElementChild.scrollTop=1e5;return 'norender';}
    if(ck.warnings.length&&st.warnSeen!==warnKey){st.warnings=ck.warnings;st.warnSeen=warnKey;renderSheet();$('sheet').firstElementChild.scrollTop=1e5;return 'norender';}
    sc.id=uid();S.scanDraft=null;
    if(st.target==='draft'||!S.profile){const d=S.draft;d.scan=sc;d.demoPrev=null;if(sc.sex)d.sex=sc.sex;if(sc.age)d.age=sc.age;if(sc.height)d.height=sc.height;d.weight=sc.weight;ui.sheet=null;renderSheet();return;}
    applyNewScan(sc);renderSheet();},
  delScan(_,v){if(!armed('scan'+v))return;S.scans=S.scans.filter(s=>s.id!==v);if(!S.scans.length)S.profile.kcalNudge=0;S.plan=buildPlan(P());S.next%=S.plan.days.length;toast('Scan deleted. Plan rebuilt from what is left.');},
  bodyView(_,v){ui.bodyView=v;},mapSide(_,v){ui.mapSide=v;},
  coachMore(){ui.coachMore=!ui.coachMore;},
  toggleDay(_,v){const nx=S.next%S.plan.days.length,cur=ui.open[v]!=null?ui.open[v]:+v===nx;ui.open[v]=!cur;},
  makeNext(_,v){S.next=+v;ui.open={};toast(S.plan.days[+v].name+' is up next.');},
  start(){const di=S.next%S.plan.days.length,day=JSON.parse(JSON.stringify(S.plan.days[di]));S.summary=null;
    S.active={di,day,start:Date.now(),ex:day.items.map(it=>{const sg=suggest(it);return {id:it.id,block:it.block,timed:!!it.timed,note:sg.note,sets:Array.from({length:it.sets},()=>({w:sg.w,r:sg.r,done:false}))};})};window.scrollTo(0,0);},
  tick(_,v){const [ei,si]=v.split(':').map(Number),a=S.active,it=a.day.items[ei],s=a.ex[ei].sets[si];
    if(!s.done&&!(+s.r>0))s.r=it.lo;s.done=!s.done;
    if(s.done){const n=a.ex[ei].sets[si+1];if(n&&n.w===''&&s.w!=='')n.w=s.w;if(n&&n.r==='')n.r=s.r;
      const b=a.day.blocks.find(x=>x.id===it.block);let rest=it.rest,label='Rest';
      if(b&&b.type==='circuit'){const its=a.day.items.map((x,i)=>i).filter(i=>a.day.items[i].block===b.id),k=its.indexOf(ei);if(k===its.length-1){rest=b.restRound;label='Rest, then round '+(si+2);}else{label='Next: '+EXM[a.day.items[its[k+1]].id].n;}}
      if(rest>0&&!(b&&b.type==='circuit'&&si===it.sets-1&&its_last(a,b,ei)))startRest(rest,label);}},
  tickRound(_,v){const [ei,si]=v.split(':').map(Number),s=S.active.ex[ei].sets[si];s.done=!s.done;if(s.done&&!(+s.r>0))s.r=S.active.day.items[ei].lo;},
  intervals(_,v){playerOpen(v);return 'norender';},
  plPause(){if(!PL)return 'norender';if(PL.paused){PL.end=Date.now()+PL.paused;PL.paused=0;}else PL.paused=Math.max(1,PL.end-Date.now());drawPlayer(true);return 'norender';},
  plSkip(){if(PL)playerStep();return 'norender';},
  plEnd(){playerClose(false);return 'norender';},
  skipRest(){stopRest();return 'norender';},
  cancelSession(){if(!armed('cancel'))return;S.active=null;stopRest();},
  finish(){const a=S.active,day=a.day,before=bests();
    const ex=a.ex.map(e=>({id:e.id,timed:e.timed||EXM[e.id].unit==='s'||EXM[e.id].unit==='min',sets:e.sets.filter(s=>s.done).map(s=>({w:+s.w||0,r:+s.r||0}))})).filter(e=>e.sets.length);
    if(!ex.length)return;
    const log={date:today(),ts:Date.now(),name:day.name,kind:day.kind,mins:Math.max(1,Math.round((Date.now()-a.start)/60000)),ex};S.logs.push(log);
    const prs=[];ex.forEach(e=>{const best=Math.max(...e.sets.map(s=>s.w?e1rm(s.w,s.r):0));if(best>0&&before[e.id]&&best>before[e.id].v+0.01)prs.push(EXM[e.id].n);});
    const hiit=Math.round(a.ex.filter(e=>e.timed).reduce((n,e)=>n+e.sets.filter(s=>s.done).reduce((m,s)=>m+(+s.r||0),0),0)/60);
    S.summary={name:day.name,mins:log.mins,sets:ex.reduce((n,e)=>n+e.sets.length,0),vol:Math.round(ex.reduce((n,e)=>n+e.sets.reduce((m,s)=>m+s.w*s.r,0),0)),prs,hiit};
    S.active=null;S.next=(a.di+1)%S.plan.days.length;stopRest();go('today');window.scrollTo(0,0);},
  dismiss(){S.summary=null;},
  feel(_,v){if(!S.summary)return;S.summary.feel=v;const l=S.logs[S.logs.length-1];if(l)l.feel=v;
    toast(v==='hard'?'Noted. Next time Graft keeps your weights where they are.':v==='easy'?'Noted. Next time Graft moves your weights up.':'Noted. Keep it there.');},
  plVoice(){S.voice=S.voice===false;save();if(S.voice!==false)speak('Voice cues on.');else{try{speechSynthesis.cancel();}catch(e){}}drawPlayer(true);return 'norender';},
  shop(){ui.sheet={kind:'shop'};renderSheet();return 'norender';},
  copyShop(){const t=ui.shopText||'';const ok=()=>toast('List copied.');try{navigator.clipboard.writeText(t).then(ok,()=>toast('Copy did not work here. Select the list and copy it.'));}catch(e){toast('Copy did not work here. Select the list and copy it.');}return 'norender';},
  lib(){ui.sheet={kind:'lib',m:'all',mine:true};renderSheet();return 'norender';},
  libM(_,v){ui.sheet.m=v;renderSheet();return 'norender';},
  libMine(){ui.sheet.mine=!ui.sheet.mine;renderSheet();return 'norender';},
  install(){if(installEvt){installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;render();});}return 'norender';},
  installNo(){S.installNo=true;},
  saveFile(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(Object.assign({},S,{chat:[]}))],{type:'application/json'}));
    a.download='graft-backup-'+today()+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);toast('Backup file saved to your downloads.');return 'norender';},
  swap(_,v){ui.swap=v||null;},
  swapTo(_,v){const [di,i,id]=v.split(':');const it=S.plan.days[di].items[i];Object.assign(it,{id},prescribeFor(it,EXM[id],P()));delete it.swappedFrom;ui.swap=null;},
  foodDay(_,v){ui.foodDay=+v;},
  ate(_,v){const f=S.food[today()]||(S.food[today()]={ticks:{},extra:[]});f.ticks[v]=!f.ticks[v];},
  addExtra(){const n=$('x-name').value.trim(),k=num($('x-kcal').value)||0,p=num($('x-pro').value)||0;if(!n||!(k>0)){$(!n?'x-name':'x-kcal').focus();return 'norender';}
    const f=S.food[today()]||(S.food[today()]={ticks:{},extra:[]});f.extra.push({n,k:Math.round(k),p:Math.round(p)});},
  delExtra(_,v){S.food[today()].extra.splice(+v,1);},
  addWeight(){const kg=Math.round((num($('w-kg').value)||0)*10)/10;if(!(kg>=35&&kg<=250)){$('w-kg').focus();return 'norender';}
    const l=S.weights[S.weights.length-1];if(l&&l.date===today())l.kg=kg;else S.weights.push({date:today(),kg});},
  photoTag(_,v){ui.photoTag=v;},
  pick(_,v){const id=+v,i=ui.pick.indexOf(id);if(i>=0)ui.pick.splice(i,1);else{ui.pick.push(id);if(ui.pick.length>2)ui.pick.shift();}drawPhotos();return 'norender';},
  delPhoto(_,v){const id=+v;photos=photos.filter(p=>p.id!==id);ui.pick=[];if(idb)try{idb.transaction('photos','readwrite').objectStore('photos').delete(id);}catch(e){}drawPhotos();return 'norender';},
  copyBackup(){const txt=JSON.stringify(Object.assign({},S,{chat:[]}));const done=()=>toast('Backup copied. Paste it into a note or an email to yourself.');
    try{navigator.clipboard.writeText(txt).then(done,()=>toast('Could not copy. Your browser blocked it.'));}catch(e){toast('Could not copy. Your browser blocked it.');}return 'norender';},
  showRestore(){ui.restore=!ui.restore;},
  restore(){restoreFrom($('restoreText').value);return 'norender';},
  reset(){if(!armed('reset'))return;try{localStorage.removeItem(KEY);}catch(e){}if(idb)try{idb.transaction('photos','readwrite').objectStore('photos').clear();}catch(e){}photos=[];S=fresh();},
  coach(){ui.sheet={kind:'coach'};renderSheet();return 'norender';},
  send(){const q=$('q').value;ask(q);return 'norender';},
  clearChat(){S.chat=[];renderSheet();return 'norender';},
  quick(_,v){const q=quickQA()[+v];S.chat.push({role:'user',content:q[0]},{role:'assistant',content:q[1]});S.chat=S.chat.slice(-20);save();renderSheet();return 'norender';},
  go(_,v){go(v);window.scrollTo(0,0);},
  demo(_,v){ui.sheet={kind:'demo',id:v,from:ui.sheet&&ui.sheet.kind==='lib'?ui.sheet:null};renderSheet();return 'norender';},
  closeSheet(_,v){if(ui.sheet&&ui.sheet.kind==='demo'&&ui.sheet.from){ui.sheet=ui.sheet.from;renderSheet();return 'norender';}const was=ui.sheet&&ui.sheet.kind;ui.sheet=null;renderSheet();if(v==='plan'){go('plan');window.scrollTo(0,0);}else if(was==='update'||was==='scan'){}else return 'norender';}
};
function its_last(a,b,ei){const its=a.day.items.map((x,i)=>i).filter(i=>a.day.items[i].block===b.id);return its[its.length-1]===ei;}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;
  const [name,key]=b.dataset.a.split(':');if(!A[name])return;e.preventDefault();keepAll();
  if(!['reset','cancelSession','delScan'].includes(name))ui.arm=null;
  const r=A[name](key,b.dataset.v);save();if(r!=='norender')render();
});
// Typed numbers: South African keyboards and InBody sheets use a decimal comma, so 45,9 is stored as 45.9.
const fieldVal=el=>el.inputMode==='decimal'||el.inputMode==='numeric'?el.value.replace(/\s/g,'').replace(/,/g,'.'):el.value;
function keepField(el){if(!el||!el.dataset)return false;const v=fieldVal(el);
  if(el.dataset.f){S.draft[el.dataset.f]=v;return true;}
  if(el.dataset.s&&S.active){const [ei,si,k]=el.dataset.s.split(':');const st=S.active.ex[ei]&&S.active.ex[ei].sets[si];if(st)st[k]=v;return true;}
  if(el.dataset.sf){S.scanDraft=S.scanDraft||{};const [g,s]=el.dataset.sf.split('.');if(s){S.scanDraft[g]=S.scanDraft[g]||{};S.scanDraft[g][s]=v;}else S.scanDraft[g]=v;return true;}
  return false;}
// Before any button acts, copy every box on screen into state, so nothing typed can be lost by a redraw.
const keepAll=()=>document.querySelectorAll('input[data-f],input[data-s],input[data-sf]').forEach(keepField);
document.addEventListener('input',e=>{const el=e.target;if(keepField(el)){save();if(el.dataset.f){const n=$('nextBtn');if(n)n.disabled=!stepOK();}}});
// Open/closed state of the 'More from the sheet' panels survives redraws
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.more&&ui.sheet)ui.sheet['open'+d.dataset.more]=d.open;},true);
document.addEventListener('change',e=>{if(e.target.id==='photoIn'&&e.target.files[0]){photoNote='';addPhoto(e.target.files[0]);}
  if((e.target.id==='scanFile'||e.target.id==='scanCam')&&e.target.files[0]){const f=e.target.files[0];e.target.value='';readScanFile(f);}
  if(e.target.id==='restoreFile'&&e.target.files[0])e.target.files[0].text().then(restoreFrom);});
// Standalone site only (not inside claude.ai): install as an app, work offline, ask the browser to keep the data.
if(TOP&&/^https?:$/.test(location.protocol)){
  [['manifest','manifest.webmanifest'],['apple-touch-icon','icons/apple-touch-icon.png']].forEach(([r,h])=>{const l=document.createElement('link');l.rel=r;l.href=h;document.head.appendChild(l);});
  if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(S.profile&&ui.tab==='today'&&!S.active)render();});
  addEventListener('appinstalled',()=>{installEvt=null;S.installDone=true;save();});
}
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h)&&h!==ui.tab){ui.tab=h;ui.swap=null;render();window.scrollTo(0,0);}});
$('nav').addEventListener('click',e=>{const a=e.target.closest('a[data-t]');if(!a)return;e.preventDefault();go(a.dataset.t);render();window.scrollTo(0,0);});
document.addEventListener('error',e=>{const i=e.target;if(!i||i.tagName!=='IMG')return;const t=i.closest('.thumb'),d=i.closest('.demo'),f=i.closest('.plfig');if(t)t.textContent='How';else if(f)f.textContent='';else if(d){const n=document.createElement('p');n.className='small muted';n.textContent='The demo pictures could not load. Follow the steps below.';d.replaceWith(n);}},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&ui.sheet&&ui.sheet.kind!=='update'){ui.sheet=null;renderSheet();}});
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet'){ui.sheet=null;renderSheet();}});
$('coachBtn').addEventListener('click',()=>{ui.sheet={kind:'coach'};renderSheet();});
$('rest').addEventListener('click',e=>{if(e.target.closest('[data-a="skipRest"]'))stopRest();});
if(S.active&&!S.active.day)S.active=null;
render();loadPhotos();
