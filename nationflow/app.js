/* NationFlow presentation / controller. All game mutations delegate to engine.js. */
'use strict';
const N=NF,$=s=>document.querySelector(s),root=$('#app'),dialog=$('#dialog'),KEY='prospektplus:nationflow:v1',DAY_MS=1250;
const fmt=(v,d=0)=>Number(v||0).toLocaleString('de-DE',{maximumFractionDigits:d}),gold=v=>fmt(v)+' G',compact=v=>Math.abs(v)>=1e9?fmt(v/1e9,1)+' Mrd. G':Math.abs(v)>=1e6?fmt(v/1e6,2)+' Mio. G':Math.abs(v)>=10000?fmt(v/1e3,1)+' Tsd. G':gold(v),pct=v=>fmt(v,1)+' %',signed=v=>(v>0?'+':'')+compact(v),cl=N.clamp;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',government:'M3 10h18L12 3zM4 21h16M6 12v6m6-6v6m6-6v6',wallet:'M3 6h16a2 2 0 0 1 2 2v12H3a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h14M21 11h-7a2 2 0 0 0 0 5h7m-6-2h.01',globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20z',map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17',people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm7 0a4 4 0 0 1 0 8',heart:'M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.5a5.5 5.5 0 0 0 0-7.8z',brief:'M3 7h18v13H3zM8 7V4h8v3M3 12c6 4 12 4 18 0m-9 0v3',trend:'M3 19V5m0 14h18M6 15l4-5 4 3 6-7m-4 0h4v4',bolt:'M13 2 4 14h7l-1 8 10-13h-7z',droplet:'M12 2C8 8 4 12 4 16a8 8 0 0 0 16 0c0-4-4-8-8-14z',wheat:'M12 22V2m0 6C7 8 4 5 5 2c4 0 7 3 7 6zm0 5c5 0 8-3 7-6-4 0-7 3-7 6zm0 5c-5 0-8-3-7-6 4 0 7 3 7 6',factory:'M3 21V10l6 4V8l6 5V3h5l1 18zM7 17v1m5-1v1m5-1v1',building:'M3 21V9h8v12M11 21V3h10v18M1 21h22M6 12h2m-2 4h2m6-9h3m-3 4h3m-3 4h3',education:'M2 9l10-6 10 6-10 6zM6 12v5c3 3 9 3 12 0v-5m4-3v7',health:'M8 3h8v5h5v8h-5v5H8v-5H3V8h5z',shield:'M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6zM8 12l3 3 5-6',leaf:'M20 3C8 3 3 9 4 16c7 5 16 1 16-13zM4 21 15 10',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM9 2h6l.6 3 2 .9 2.6-1.3 3 5.2-2.2 2.1v2.2l2.2 2.1-3 5.2-2.6-1.3-2 .9-.6 3H9l-.6-3-2-.9-2.6 1.3-3-5.2L3 14.1v-2.2L.8 9.8l3-5.2 2.6 1.3 2-.9z',close:'M6 6l12 12M18 6 6 18',back:'m15 5-7 7 7 7',bell:'M18 8a6 6 0 1 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10M10 22h4',check:'m5 12 4 4L19 6',alert:'M12 3 2 21h20zM12 9v5m0 3h.01',ship:'M3 14 12 10l9 4-2 6H5zM7 12V5h10v7m-5-7V2M2 22c3-2 5 2 8 0s5 2 8 0 4 0 4 0',clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4v6l4 2',bank:'M2 9l10-6 10 6zM3 21h18M6 12v6m6-6v6m6-6v6',plus:'M12 5v14M5 12h14',minus:'M5 12h14',info:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 9v6m0-10h.01',box:'M3 6l9-4 9 4v12l-9 4-9-4zM3 6l9 4 9-4m-9 4v12',sun:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',wind:'M2 8h13a3 3 0 1 0-3-3M2 12h19a2 2 0 1 1-2 2M2 16h11a3 3 0 1 1-3 3',target:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',flag:'M5 22V3h13l-2 5 2 5H5'};
function ic(name){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(paths[name]||paths.info)+'"/></svg>'}
const navs=[['home','Übersicht','home'],['government','Regierung','government'],['finance','Finanzen','wallet'],['foreign','Ausland','globe'],['map','Karte','map']];
const simpleNavs=[['home','Übersicht','home'],['government','Regierung','government'],['finance','Finanzen','wallet'],['foreign','Welt','globe']];
const simpleMode=()=>world?.viewMode!=='detail';
const minist=[
 ['economy','Wirtschaft','trend','#1979c7','Unternehmen und Arbeit'],
 ['farm','Landwirtschaft','wheat','#8d782a','Nahrung und Rohstoffe'],
 ['energy','Energie','bolt','#bd7c19','Stromversorgung'],
 ['infra','Infrastruktur','building','#61799e','Wasser, Wohnraum und Verkehr'],
 ['education','Bildung','education','#7964b3','Schulen und Forschung'],
 ['health','Gesundheit','health','#cc5869','Medizinische Versorgung'],
 ['social','Soziales','people','#995ab0','Renten und Unterstützung'],
 ['interior','Inneres','shield','#416eaf','Sicherheit und Ordnung'],
 ['environment','Umwelt','leaf','#388569','Klima und Entsorgung'],
 ['projects','Bauprojekte','clock','#607e8a','Aufträge und Anlagen']
];
const siteNames={land:'Baufläche',farm:'Ackerland',coast:'Küste',river:'Fluss',forest:'Wald',rock:'Gebirge',industry:'Gewerbefläche'};
let world=null,loadError='',saveError='',screen='start',tab='home',sub='',foreignMode='states',mapId=0,mapZoom=1,financeMode='budget',step=0,progress=0,last=performance.now(),modalOpen=false,toastTimer,renderPending=false,pressing=false;
let flagEditorOpen=false,dialogRevision=0,strategyTimer=null,strategyCache=null,budgetDraft=null;
let config={name:'',capital:'',flag:N.safeFlag(N.DEFAULT_FLAG),island:'plains',difficulty:'normal'};
try{const raw=localStorage.getItem(KEY);if(raw){const w=JSON.parse(raw);if(N.validate(w)){world=w;world.speed=0}else loadError='Der gespeicherte Spielstand ist nicht kompatibel.'}}catch(e){loadError='Lokaler Spielstand konnte nicht gelesen werden.'}
const S=()=>world.states[0],D=()=>N.derive(world,S());
function save(){if(!world)return;try{localStorage.setItem(KEY,JSON.stringify(world));saveError=''}catch(e){saveError='Spielstand konnte nicht gespeichert werden. Prüfe den lokalen Speicher.'}}
function notify(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),3700)}
function act(action,label,cls='button secondary',extra=''){return '<button type="button" class="'+cls+'" data-action="'+action+'" '+extra+'>'+label+'</button>'}
function header(title,desc='',right=''){return '<div class="page-head"><div class="grow"><h1>'+title+'</h1>'+(desc?'<p>'+desc+'</p>':'')+'</div>'+right+'</div>'}
function section(title,right=''){return '<div class="section-head"><h2>'+title+'</h2>'+right+'</div>'}
function iconbox(name,tone=''){return '<span class="section-icon" '+(tone?'style="--tone:'+tone+';--tone-bg:'+tone+'25"':'')+'>'+ic(name)+'</span>'}
function metric(label,value,detail='',icon='',tone=''){return '<div class="card tight metric-card">'+(icon?'<div class="mini-icon" '+(tone?'style="color:'+tone+'"':'')+'>'+ic(icon)+'</div>':'')+'<div><div class="metric-label">'+label+'</div><div class="metric">'+value+'</div>'+(detail?'<div class="small" style="margin-top:5px">'+detail+'</div>':'')+'</div></div>'}
function bar(n,reverse=false){let v=cl(n,0,100),c=reverse?(n>90?'negative':n>75?'warning':''):(n<65?'negative':n<90?'warning':'');return '<div class="bar"><span class="'+c+'" style="width:'+v+'%"></span></div>'}
function row(name,detail,value,icon='',tone=''){return '<div class="row">'+(icon?iconbox(icon,tone):'')+'<div class="grow"><h3>'+name+'</h3>'+(detail?'<div class="small">'+detail+'</div>':'')+'</div><div class="end mono">'+value+'</div></div>'}
function linkrow(action,name,detail,value,icon,tone){return '<button class="clickrow" data-action="'+action+'">'+(icon?iconbox(icon,tone):'')+'<div class="grow"><h3>'+name+'</h3>'+(detail?'<div class="small">'+detail+'</div>':'')+'</div>'+(value?'<div class="end mono">'+value+'</div>':'')+'<span class="chev">›</span></button>'}
function labelStatus(value){return '<span class="badge '+(value>=.99?'good':value>=.8?'warn':'bad')+'">'+pct(Math.min(100,value*100))+'</span>'}
function flagSvg(f){f=N.safeFlag(f);let a=f.colors;let pattern=f.pattern==='vertical'?a.map((c,i)=>'<rect x="'+(i*100)+'" width="100" height="180" fill="'+c+'"/>').join(''):f.pattern==='diagonal'?'<rect width="300" height="180" fill="'+a[0]+'"/><path d="M0 180L300 0V180Z" fill="'+a[2]+'"/><path d="M-25 180L300 -15L325 0L0 195Z" fill="'+a[1]+'"/>':f.pattern==='two'?'<rect width="300" height="90" fill="'+a[0]+'"/><rect y="90" width="300" height="90" fill="'+a[1]+'"/>':a.map((c,i)=>'<rect y="'+i*60+'" width="300" height="60" fill="'+c+'"/>').join('');
 const c=f.symbolColor;const symbols={star:'<path d="M150 50 161 78 191 80 168 99 175 128 150 111 125 128 132 99 109 80 139 78Z"/>',sun:'<circle cx="150" cy="90" r="20"/>'+Array.from({length:12},(_,i)=>'<path d="M150 58V48" stroke="'+c+'" stroke-width="5" stroke-linecap="round" transform="rotate('+i*30+' 150 90)"/>').join(''),mountain:'<path d="M103 115 142 58 160 85 173 68 199 115Z"/>',circle:'<circle cx="150" cy="90" r="30"/>',wave:[75,90,105].map(y=>'<path d="M110 '+y+'Q130 '+(y-15)+' 150 '+y+'T190 '+y+'" fill="none" stroke="'+c+'" stroke-width="6" stroke-linecap="round"/>').join(''),leaf:'<path d="M122 114Q105 64 180 56Q185 122 122 114ZM119 123L164 77" stroke="'+c+'" stroke-width="4"/>'};
 return '<svg viewBox="0 0 300 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+pattern+'<g fill="'+c+'">'+(symbols[f.symbol]||'')+'</g></svg>'}
function flag(s){return '<span class="flag">'+flagSvg(s.flag)+'</span>'}
function chart(history,key,hero=false){const list=history.slice(-24).map(x=>Number(x[key]||0));if(list.length<2)list.unshift(list[0]||0);const max=Math.max(...list),min=Math.min(...list),rng=Math.max(1,max-min),points=list.map((v,i)=>[i/(list.length-1)*300,66-(v-min)/rng*53]);let path=points.map((p,i)=>(i?'L':'M')+p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' ');const c=hero?'#b3eddf':'var(--blue)';return '<svg class="'+(hero?'hero-chart':'chart')+'" viewBox="0 0 300 75" preserveAspectRatio="none" aria-label="Verlauf der letzten '+history.length+' Monate" role="img"><path d="'+path+' L300 75 H0Z" fill="'+(hero?'#a1edd61c':'var(--bluebg)')+'"/><path d="'+path+'" stroke="'+c+'" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>'}
function monthName(m=world?.month||0){return new Intl.DateTimeFormat('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(2027+Math.floor(m/12),m%12,1)))}
function gameDate(m=world?.month||0,day=world?.day||0){return 'Tag '+(day+1)+' · '+monthName(m)}
function remainingDays(p){const days=Math.ceil(p.left*N.DAYS-1e-6);return days+' Tage'}
function navMarkup(cls){return '<nav class="'+cls+'" aria-label="Hauptnavigation">'+(simpleMode()?simpleNavs:navs).map(([id,n,i])=>act('tab:'+id,ic(i)+'<span>'+n+'</span>','nav-item'+(tab===id?' active':''),'aria-current="'+(tab===id?'page':'false')+'"')).join('')+'</nav>'}
/* A guided, zero-pressure onboarding. It uses the real policy, project and trade
   dialogs, but only advances simulation when the player explicitly requests it. */
const TUTORIAL_STEPS=3;
function tutorialActive(){return world?.tutorial?.status==='active'}
function prepareTutorial(restart=false){
 if(!world)return;
 N.enableAdaptive(world);
 if(!world.viewMode)setMode('simple');else world.autoProcurement=simpleMode();
 if(restart||!world.tutorial||!['active','done','skipped'].includes(world.tutorial.status)){
   world.tutorial={status:'active',step:0,result:null,version:3};
 }
 if(tutorialActive()){
   if(world.tutorial.version!==3)world.tutorial={status:'active',step:0,result:null,version:3};
   world.tutorial.step=cl(Math.trunc(Number(world.tutorial.step)||0),0,TUTORIAL_STEPS-1);
   world.speed=0;
 }
}
function tutorialLeave(status){
 if(!tutorialActive())return;
 closeDialog();
 world.tutorial.status=status;world.firstChoice=false;
 world.speed=1;progress=0;last=performance.now();
 tab='home';sub='';financeMode='budget';foreignMode='states';
 save();shell();window.scrollTo(0,0);
 notify(status==='done'?'Dein Staat läuft. Mit Pause kannst du jederzeit die Zeit anhalten.':'Tutorial übersprungen. Du kannst es im Spielmenü jederzeit erneut starten.');
}
function tutorialSnapshot(){const s=S(),d=D();return {cash:s.treasury,pop:s.pop,wellbeing:s.wellbeing,power:d.power,food:d.food,balance:s.balance};}
function tutorialDay(){
 if(!tutorialActive()||world.tutorial.step!==2||world.tutorial.result)return;
 const before=tutorialSnapshot();N.advanceDay(world);world.tutorial.result={before,after:tutorialSnapshot(),month:world.month,day:world.day};
 progress=0;world.speed=0;save();renderMain();notify('Ein Spieltag ist vergangen.');
}
function tutorialView(){
 const s=S(),t=world.tutorial,k=t.step;
 let title,body,icon,next='Weiter';
 if(k===0){
   title='Willkommen in '+esc(s.name)+'.';icon='government';next='Weiter';
   body='<div class="tutorial-map"><canvas id="tutorial-map" aria-hidden="true"></canvas><div class="tutorial-map-caption">'+flag(s)+'<h3>'+esc(s.name)+'</h3></div></div><div class="card tutorial-card"><h2>Du regierst. Dein Land entwickelt sich.</h2><p>Unternehmen bauen sich selbst auf, die Bevölkerung wächst und der Handel läuft automatisch. Du entscheidest über Steuern und verteilst den Staatshaushalt. Deine Verwaltung baut automatisch aus.</p></div>';
 }else if(k===1){
   title='Worauf kommt es an?';icon='heart';
   body='<div class="card tutorial-card">'+row('Geld','Dein Staat muss seine Ausgaben bezahlen.',compact(s.treasury),'wallet')+row('Zufriedenheit','Zufriedene Menschen bleiben und ziehen zu.',pct(s.wellbeing),'heart')+row('Versorgung','Wenn etwas fehlt, bekommst du einen Hinweis.','','bolt')+'</div><div class="notice">Du brauchst keine Rohstoffe oder einzelnen Gebäude anzuklicken. Du verteilst dein freies Geld auf die Bereiche; deine Verwaltung kümmert sich um den Ausbau.</div>';
 }else{
   title='Dein Staat lebt.';icon='clock';next='Regierung übernehmen';
   body=t.result?'<div class="card tutorial-card"><h2>'+gameDate(t.result.month,t.result.day)+'</h2>'+row('Staatsvermögen','',compact(t.result.after.cash),'wallet')+row('Einwohner','',fmt(t.result.after.pop),'people')+'</div>':'<div class="card tutorial-card"><p>Die Zeit läuft während des Spiels automatisch. Jeder Tag verändert die Wirtschaft. Du kannst jederzeit pausieren; außerhalb des Spiels vergeht keine Zeit.</p>'+act('tutorial-day','Einen Spieltag ansehen','button full')+'</div>';
 }
 return '<div class="tutorial-wrap"><div class="tutorial-progress-row"><span class="small">Schritt '+(k+1)+' von '+TUTORIAL_STEPS+'</span></div><div class="tutorial-track" role="progressbar" aria-label="Tutorialfortschritt" aria-valuenow="'+(k+1)+'" aria-valuemin="1" aria-valuemax="'+TUTORIAL_STEPS+'">'+Array.from({length:TUTORIAL_STEPS},(_,i)=>'<i class="'+(i<=k?'active':'')+'"></i>').join('')+'</div><div class="tutorial-heading">'+iconbox(icon)+'<h1>'+title+'</h1></div><div class="tutorial-content">'+body+'</div><div class="tutorial-footer">'+(k>0?act('tutorial-back','Zurück','button tertiary'):'')+act('tutorial-next',next,'button')+'</div></div>';
}
function shell(){
 const s=S(),speed=world.speed,t= tutorialActive();
 const right=t?act('tutorial-skip','Tutorial überspringen','text-btn tutorial-skip'):act('notifications',ic('bell'),'icon-btn','aria-label="Meldungen"')+act('settings',ic('settings'),'icon-btn','aria-label="Spielmenü"');
 const time=t?'':'<div class="timebar live-time"><div class="date"><strong id="date-label">'+gameDate()+'</strong><small id="save-label">'+(saveError?'Nicht gespeichert':speed?'Zeit läuft':'Pausiert')+'</small></div><div class="speed live-speed" aria-label="Spielgeschwindigkeit">'+[0,1,3,8].map(v=>act('speed:'+v,v===0?'Pause':v+'×',v===speed?'active':'','aria-label="'+(v===0?'Pause':v===1?'Normale Geschwindigkeit':v+'-fache Geschwindigkeit')+'" aria-pressed="'+(v===speed)+'"')).join('')+'</div></div><div class="progressline"><i id="month-progress" style="width:'+((world.day||0)+progress)/N.DAYS*100+'%"></i></div>';

 root.innerHTML='<div class="shell'+(t?' tutorial-shell':'')+'"><header class="statusbar"><div class="brand">'+flag(s)+'<span class="ellipsis">'+esc(s.name)+'</span></div><div class="status-right">'+right+'</div></header>'+time+'<div class="layout">'+(t?'':navMarkup('sidebar'))+'<main class="main'+(t?' tutorial-main':'')+'" id="main"></main></div>'+(t?'':navMarkup('nav'))+'</div>';
 renderMain();
}
function renderMain(){
 if(screen!=='game')return;const main=$('#main');if(!main)return;
 let html='';if(tutorialActive())html=tutorialView();else if(simpleMode())html=tab==='home'?simpleOverview():tab==='government'?simpleGovernmentPage():tab==='finance'?simpleFinances():tab==='foreign'?simpleWorld():tab==='map'?simpleMap():simpleOverview();else if(tab==='home')html=overview();else if(tab==='government')html=sub?ministry(sub):government();else if(tab==='finance')html=finances();else if(tab==='foreign')html=foreign();else if(tab==='map')html=mapPage();
 main.innerHTML=html;drawMaps();if(saveError)main.insertAdjacentHTML('beforeend','<div class="toast-persist">'+esc(saveError)+'</div>');
}
function setMode(mode){N.enableAdaptive(world);world.viewMode=mode;world.autoProcurement=mode==='simple';world.speed=0;progress=0;tab='home';sub='';financeMode='budget';foreignMode='states';}
function update(full=false){if(world?.states[0].budget)N.reconcileBudget(S());save();if(screen==='game'){if(full){shell()}else renderMain();}}
function go(id,detail=''){tab=id;sub=detail;renderMain();window.scrollTo(0,0);document.querySelectorAll('.nav-item').forEach(b=>{b.classList.toggle('active',b.dataset.action==='tab:'+id);b.setAttribute('aria-current',b.dataset.action==='tab:'+id?'page':'false')});}
/* Streamlined government: a small number of actionable choices, same economy. */
const simpleGroups=[
 {id:'power',name:'Energie',icon:'bolt',desc:'Strom für deine Insel',items:['solar','wind','hydro','gas']},
 {id:'living',name:'Infrastruktur',icon:'building',desc:'Wasser, Wohnraum und Verkehr',items:['water','housing','sewage','road','port','digital','recycle']},
 {id:'people',name:'Gesellschaft',icon:'heart',desc:'Schulen, Gesundheit und Sicherheit',items:['school','clinic','police','park','research','university']},
 {id:'work',name:'Wirtschaft',icon:'factory',desc:'Nahrung, Baustoffe und Arbeit',items:['firm:consumer']}
];
const simpleBenefits={solar:'Mehr Strom aus Sonne',wind:'Mehr Strom aus Wind',hydro:'Mehr Strom aus Wasserkraft',gas:'Viel Strom, höhere Betriebskosten',water:'Mehr sauberes Trinkwasser',housing:'Mehr Platz zum Wohnen',sewage:'Bessere Abwasserentsorgung',road:'Mehr Verkehrskapazität',port:'Mehr Warenhandel',digital:'Schnelleres Internet',recycle:'Bessere Müllentsorgung',school:'Mehr Schulplätze',clinic:'Mehr medizinische Versorgung',hospital:'Viel medizinische Versorgung',police:'Mehr Sicherheit',park:'Mehr Grünflächen und Erholung',research:'Technischen Fortschritt fördern',university:'Mehr Fachkräfte und Bildung'};
function simpleProjectName(p){return p.kind==='firm'?N.G[p.good].plant:p.name}
function simpleBenefit(p){return simpleBenefits[p.id]||(p.kind==='firm'?'Produziert '+N.G[p.good].name+' und schafft Arbeitsplätze':p.label)}
function simpleCost(p){return N.constructionQuote(S(),p).total;}
function simpleProjectError(p){const s=S();if(s.crisis)return 'Im Moment gilt ein Baustopp.';if(!N.available(s,p.site))return 'Kein geeigneter Standort mehr frei.';if(s.treasury<simpleCost(p))return 'Nicht genug Geld.';return '';}
function simpleStatus(s,d){
 const states=[];
 if(s.budget.amounts&&N.ledger(s).left < -1)states.push(["Budget überzogen","Prüfe die monatliche Verteilung.","wallet"]);
 if(s.crisis)states.push(['Staatsbankrott','Neue Bauprojekte sind vorübergehend gesperrt.','wallet']);
 else if(s.balance<0)states.push(['Haushalt im Minus','Ausgaben übersteigen aktuell die Einnahmen.','wallet']);
 else if(s.treasury<500000)states.push(['Geringe Rücklagen','Die Staatskasse verfügt über wenig Spielraum.','wallet']);
 const checks=[['Nahrung',d.food,'wheat'],['Strom',d.services.power,'bolt'],['Trinkwasser',d.services.water,'droplet'],['Wohnraum',d.services.housing,'home'],['Gesundheit',d.services.health,'health'],['Bildung',d.services.education,'education'],['Verkehr',d.services.road,'map'],['Entsorgung',d.services.waste,'leaf'],['Sicherheit',d.services.security,'shield'],['Abwasser',d.services.sewage,'droplet'],['Internet',d.services.digital,'globe']];
 for(const [name,value,ico] of checks)if(value<.95)states.push([name+' knapp',pct(value*100)+' des Bedarfs gedeckt.',ico]);
 if(d.unemployment>9)states.push(['Arbeitslosigkeit',pct(d.unemployment)+' der Erwerbspersonen suchen Arbeit.','brief']);
 if(s.wellbeing<65)states.push(['Unzufriedenheit',pct(s.wellbeing)+' Zufriedenheit in der Bevölkerung.','heart']);
 return '<div class="card tight simple-status"><div class="summary-row"><h2>Lage des Landes</h2><span class="badge '+(states.length?'warn':'good')+'">'+(states.length?states.length+' Hinweise':'Stabil')+'</span></div>'+(states.length?states.map(([n,desc,ico])=>n==='Arbeitslosigkeit'?linkrow('employment',n,desc,'',ico,'#bd7c19'):row(n,desc,'',ico,'#bd7c19')).join(''):'<p class="simple-note">Keine akuten Engpässe. Du bestimmst, wie sich dein Land weiterentwickelt.</p>')+'</div>';
}
function insightMetric(key,label,value,detail,icon,tone=''){
 return '<button class="card tight metric-card employment-metric insight-metric" data-action="insight:'+key+'" aria-label="'+label+' '+value+' – Details und Tipps ansehen"><div class="insight-icon-row"><div class="mini-icon '+tone+'">'+ic(icon)+'</div><span class="insight-chevron" aria-hidden="true">›</span></div><div><div class="metric-label">'+label+'</div><div class="metric '+tone+'">'+value+'</div><div class="small" style="margin-top:5px">'+detail+'</div></div></button>';
}
const insightMeta={
 population:{title:'Einwohner',icon:'people',value:s=>fmt(s.pop),description:'Geburten, Sterbefälle und Zuwanderung bestimmen, wie viele Menschen in deinem Land leben.'},
 happiness:{title:'Zufriedenheit',icon:'heart',value:s=>pct(s.wellbeing),description:'Versorgung, Kaufkraft, Arbeitsplätze und öffentliche Leistungen beeinflussen, wie zufrieden die Menschen sind.'},
 employment:{title:'Arbeitsmarkt',icon:'brief',value:(s,d)=>pct(d.unemployment),description:'Private Unternehmen schaffen selbstständig Arbeitsplätze, sofern Nachfrage, Kapital und Infrastruktur ausreichen.'},
 climate:{title:'Wirtschaftsklima',icon:'trend',value:(s,d)=>fmt(d.businessClimate,0)+' / 100',description:'Steuern, Stromkosten, Förderung, Kaufkraft und Infrastruktur bestimmen die Attraktivität des Wirtschaftsstandorts.'}
};
const serviceLabels={power:'Strom',water:'Wasser',housing:'Wohnraum',health:'Gesundheit',education:'Bildung',security:'Sicherheit',park:'Erholung',road:'Verkehr',digital:'Internet'};
function insightConditions(key,s,d){
 const out=[],limits={population:['housing','power','water','health'],happiness:['housing','power','water','health','security','education'],employment:['power','road','digital','water'],climate:['power','road','digital']};
 if(key==='climate'&&d.businessClimate>=99.95)out.push('100 von 100 Punkten – dein Standort hat den Höchstwert erreicht.');
 if(key==='employment'){
  if(d.unemployment<=4)out.push('Die Arbeitslosigkeit ist niedrig. Ein kleiner Teil der Bevölkerung wechselt immer wieder den Arbeitsplatz.');
  if(d.businessClimate<50)out.push('Das Wirtschaftsklima bremst private Investitionen.');
  const plan=N.laborPlan(world,s,d);
  if(plan.liquidity<Math.max(100000,s.pop*20))out.push('Unternehmen haben zu wenig Kapital für neue Arbeitsplätze.');
  if(plan.serviceSpace<150)out.push('Gewerbeflächen und Erweiterungsmöglichkeiten sind knapp.');
 }
 if(key==='happiness'&&s.wellbeing>=95)out.push('Deine Bevölkerung ist bereits sehr zufrieden.');
 if(key==='population'&&d.unemployment>9)out.push('Hohe Arbeitslosigkeit bremst die Zuwanderung.');
 if(key==='happiness'&&d.food<.95)out.push('Die Nahrungsversorgung ist nicht vollständig gedeckt.');
 for(const k of limits[key]||[])if(d.services[k]<.98)out.push(serviceLabels[k]+' deckt nur '+pct(d.services[k]*100)+' des aktuellen Bedarfs.');
 if(s.crisis)out.push('Der Staat befindet sich in der Haushaltssanierung.');
 return out;
}
function insightValue(key,snap){
 if(key==='population')return fmt(snap.pop);
 if(key==='happiness')return pct(snap.happy);
 if(key==='employment')return pct(snap.unemployment);
 return fmt(snap.climate,1)+' / 100';
}
function insightGain(key,r){
 if(key==='population')return '+'+fmt(r.pop)+' Einwohner';
 if(key==='happiness')return '+'+fmt(r.happy,1)+' Prozentpunkte Zufriedenheit';
 if(key==='employment')return fmt(-r.unemployment,1)+' Prozentpunkte weniger Arbeitslosigkeit · '+(r.employment>0?'+':'')+fmt(r.employment)+' Beschäftigte';
 return '+'+fmt(r.climate,1)+' Punkte Wirtschaftsklima';
}
function adviceTitle(a){
 if(a.type==='build')return N.projectDef(a.id).name+' bauen';
 if(a.type==='budget')return N.BUDGET_AREAS.find(x=>x.id===a.area).name+' auf '+a.value+' % erhöhen';
 const current=N.strategyValue(S(),a.key),meta=strategyMeta[a.key];
 return meta.name+' '+(a.value<current?'senken':'erhöhen')+' ('+current+' → '+a.value+' %)';
}
function adviceAction(a){return a.type==='budget'?'budget-edit:'+a.area+':'+a.value:a.type==='build'?'simple-build:'+a.id:'strategy-tip:'+a.key+':'+a.value;}
function adviceCard(key,item,safeguard=false){
 const a=item.action,r=item.result,period=a.days===60?'2 Monaten':fmt(a.days/N.DAYS,1)+' Monaten';
 const title=adviceTitle(a),effect=safeguard?serviceLabels[a.kind]+': '+pct(Math.min(1.2,r.base.services[a.kind])*100)+' → '+pct(Math.min(1.2,r.changed.services[a.kind])*100)+' Bedarfsdeckung':insightGain(key,r);
 const compare=safeguard?'Nach '+period+' · ohne → mit Ausbau':insightValue(key,r.base)+' → '+insightValue(key,r.changed)+' nach '+period;
 const money=(a.type==='build'?'Investition bis '+compact(N.constructionQuote(S(),N.projectDef(a.id)).total)+' · ':'')+'Haushalt / Monat '+signed(r.money);
 const caution=r.changed.money<0?' · Haushalt voraussichtlich im Minus':'';
 return '<button class="advice-option" data-action="'+adviceAction(a)+'"><div class="grow"><h3>'+esc(title)+'</h3><div class="advice-effect">'+esc(effect)+'</div><div class="small">'+esc(compare)+'</div><div class="small '+(r.changed.money<0?'warning':'')+'">'+esc(money+caution)+'</div></div><span class="chev">›</span></button>';
}
function insightDialog(key){
 const meta=insightMeta[key];if(!meta)return;
 const s=S(),d=D(),conditions=insightConditions(key,s,d);
 const value=meta.value(s,d);
 let stats='';
 if(key==='population')stats=row('Entwicklung am letzten Tag','',((s.stats.popChange||0)>0?'+':'')+fmt(s.stats.popChange||0),'trend')+row('Wohnraum','Bedarfsdeckung',pct(d.services.housing*100),'home')+row('Erwerbstätige','',fmt(d.employed),'brief');
 if(key==='happiness')stats=row('Nahrungsversorgung','',pct(d.food*100),'wheat')+row('Kaufkraft','Index (100 = Ausgangsniveau)',fmt(d.purchasingPower*100,0),'wallet')+row('Zufriedenheitsziel','Unter den aktuellen Bedingungen',pct(d.satisfaction),'target');
 if(key==='employment')stats=row('Beschäftigt','Privatwirtschaft und Staat',fmt(d.employed),'people')+row('Arbeitssuchend','von '+fmt(d.workforce)+' Erwerbspersonen',fmt(d.unemployed),'brief')+row('Private Arbeitsplätze','Kapazität der Betriebe',fmt(d.privateJobs),'factory');
 if(key==='climate')stats=row('Unternehmenssteuer','',pct(s.policies.corp),'wallet')+row('Strompreis','100 % = Ausgangsniveau',pct(s.policies.energyPrice),'bolt')+row('Wirtschaftsförderung','',pct(s.policies.subsidy),'trend');
 openDialog(meta.title,'<div class="hero simple-hero employment-hero"><div class="metric-label">'+(key==='employment'?'Arbeitslosigkeit':meta.title)+'</div><div class="metric xl">'+value+'</div><small>'+meta.description+'</small></div><div class="card tight">'+stats+'</div>'+(conditions.length?'<div class="notice">'+conditions.map(esc).join(' ')+'</div>':'')+'<div id="insight-advice" aria-live="polite"><h3>Passende Maßnahmen</h3><p class="small">Deine aktuelle Wirtschaft wird geprüft …</p></div>');
 const token=dialogRevision,source=world;
 setTimeout(()=>{
  if(!dialog.open||token!==dialogRevision||source!==world)return;
  let advice;try{advice=N.evaluateAdvice(world,key)}catch(err){console.error(err);$('#insight-advice').innerHTML='<p class="notice warning">Die Prognose konnte nicht berechnet werden. Es wurde nichts im Spielstand verändert.</p>';return;}
  const base=advice.baseline.end,forecast='<div class="advice-baseline"><span class="small">In 2 Monaten ohne neue Entscheidung</span><strong>'+insightValue(key,base)+'</strong></div>';
  const safe=advice.capacity.length?'<h3>Versorgung absichern</h3>'+advice.capacity.map(item=>adviceCard(key,item,true)).join(''):'';
  const empty=key==='climate'&&d.businessClimate>=99.95?'Der Höchstwert ist bereits erreicht. Zusätzliche Vergünstigungen sind aktuell möglicherweise unnötig.':key==='employment'&&d.unemployment<=4?'Der Arbeitsmarkt ist nahe an der Vollbeschäftigung. Eine weitere Vergünstigung würde aktuell kaum zusätzliche Beschäftigung bewirken.':'Keine der geprüften Einzelmaßnahmen verbessert diese Kennzahl aktuell ausreichend, ohne den Haushalt zu gefährden.';
  $('#insight-advice').innerHTML=forecast+'<h3>Passende Maßnahmen</h3>'+(advice.verified.length?advice.verified.map(item=>adviceCard(key,item)).join(''):'<p class="notice">'+empty+'</p>')+safe+'<p class="small advice-note">Berechnet aus deinem Spielstand gegenüber unveränderter Politik. Antippen öffnet die konkrete Entscheidung; es wird nichts automatisch geändert. Prognosen gelten nur bei ansonsten unverändertem Spielverlauf.</p>';
 },20);
}
function employmentDialog(){insightDialog('employment')}
function programEffect(s,k){
 const l=s.budget.levels?.[k]||0;
 return {energy:'Strombedarf −'+pct(20*l),infra:'Zuzug +'+fmt(.9*l,2)+' Prozentpunkte/Monat',society:'Zufriedenheitsziel +'+fmt(9*l,1)+' Pkt.',economy:'Produktivität +'+pct(12*l)}[k];
}
function tenderCard(full=false){
 if(!N.tender)return '';
 const t=N.tender(world),buyer=world.states[t.buyer],area=N.BUDGET_AREAS.find(a=>a.id===t.key),c=world.contract;
 const rank=t.ranks.findIndex(r=>r.id===0),lead=t.ranks[0],me=t.ranks[rank];
 const title={energy:'Energietechnik',infra:'Logistik',society:'Medizin',economy:'Digitalwirtschaft'}[t.key];
 const criteria={energy:'Stromversorgung und günstiger Strom',infra:'Verkehr und Wohnraum',society:'Qualifikation und Zufriedenheit',economy:'Internet und niedrige Unternehmenssteuer'}[t.key];
 const status=rank<0?(S().crisis?'Haushaltskrise':'Handel gesperrt'):rank===0?'Du führst':('Platz '+(rank+1)+' · '+fmt(lead.score-me.score,1)+' Pkt. hinter '+esc(world.states[lead.id].name));
 return '<div class="card tight"><div class="metric-label">'+esc(buyer.name)+' · Vergabe in '+t.days+' '+(t.days===1?'Tag':'Tagen')+'</div><h2>'+title+' · '+t.jobs+' Stellen</h2><p class="small">'+status+'</p>'+
 (c?'<p class="small">Laufender Auftrag von '+esc(world.states[c.buyer].name)+' · '+c.jobs+' Stellen '+(c.host===0?'bei dir':'in '+esc(world.states[c.host].name))+'</p>':'')+
 (full?'<p class="small">Der Sieger erhält die Stellen für drei Monate. Es zählen '+criteria+', das Wirtschaftsklima und die laufende Förderung im Bereich '+area.name+'. Ein Abkommen mit '+esc(buyer.name)+' bringt 12 Punkte.</p>'+
 linkrow('simple-country:'+buyer.id,esc(buyer.name),me?.pact?'Abkommen aktiv':'Handelsbeziehung prüfen','','globe')+
 t.ranks.map((r,i)=>row((i+1)+'. '+(r.id===0?'Dein Land':esc(world.states[r.id].name)),r.pact?'inkl. 12 Vertragspunkten':'',fmt(r.score,1)+' Pkt.')).join('')+
 act('budget-edit:'+t.key,area.name+' anpassen','button secondary full'):
 linkrow('tab:foreign','Chancen prüfen','Schwerpunkt '+area.name,'','globe'))+'</div>';
}
const courses=[
 ['Mehr Arbeitsplätze','Betriebe und Handel fördern',[10,15,10,40]],
 ['Besser leben','Gesundheit und Bildung stärken',[10,15,40,10]],
 ['Platz für Familien','Wohnraum und Versorgung ausbauen',[15,40,10,10]]
];
function startIsland(options){
 world=N.createWorld(options);
 setMode('simple');
 world.tutorial={status:'skipped'};
 world.firstChoice=true;
 screen='game';mapId=0;save();shell();window.scrollTo(0,0);
}
function chooseCourse(){budgetDialog();}
function snapshot(){
 const s=S();
 return [s.pop,s.wellbeing,D().unemployment,s.treasury,N.debt(s)];
}
function milestones(){
 const s=S();
 return [
  ['Wachsende Hauptstadt',s.pop,10500,' Einwohner'],
  ['Hohe Lebensqualität',s.wellbeing,80,' % Zufriedenheit'],
  ['Handelsnetz',Object.values(s.relations).filter(r=>r.agreement).length,3,' Abkommen'],
  ['Internationaler Erfolg',Number(world.contract?.host===0),1,' Auftrag gewonnen']
 ];
}
function recordGoals(){
 world.achievements??={};
 milestones().forEach(([name,v,target],i)=>{
  if(v>=target&&world.achievements[i]==null)world.achievements[i]=gameDate();
 });
}
function goals(){
 const list=milestones(),count=Object.keys(world.achievements||{}).length;
 return section('Deine Erfolge',act('goals',count+' / 4 · Alle ansehen','text-btn'))+
 '<div class="card tight">'+(count===4?'Alle vier Ziele erreicht!':list.map(([name,v,target,unit],i)=>world.achievements?.[i]?null:linkrow(['insight:population','insight:happiness','tab:foreign','tab:foreign'][i],name,fmt(Math.floor(v))+' / '+fmt(target)+unit,'','trend')).filter(Boolean)[0])+'</div>';
}
function playWeek(){
 const before=snapshot(),s=S(),previous=world.contract,earned={...world.achievements};
 world.speed=0;progress=0;
 for(let i=0;i<7;i++){N.advanceDay(world);recordGoals()}
 const after=snapshot();
 save();shell();window.scrollTo(0,0);
 openDialog('Deine Woche in Zahlen','<p class="small">'+gameDate()+' · Veränderung in 7 Tagen</p>'+
 milestones().map(([name],i)=>world.achievements[i]&&!earned[i]?'<p class="positive">✓ Ziel erreicht · '+name+'</p>':'').join('')+
 (world.contract&&world.contract!==previous?'<p>'+esc(world.states[world.contract.host].name)+' gewinnt den Auftrag über '+world.contract.jobs+' Stellen.</p>':'')+
 ['Einwohner','Zufriedenheit','Arbeitslosigkeit','Staatskasse','Schulden'].map((name,i)=>{
 const v=after[i],points=i===1||i===2,diff=Number((v-before[i]).toFixed(points?2:0));
 const good=i===2||i===4?diff<0:diff>0;
 return row(name,points?fmt(v,2)+' %':i?gold(v):fmt(v),'<span class="'+(!diff?'':good?'positive':'negative')+'">'+(diff>0?'+':'')+fmt(diff,2)+(points?' Pkt.':i?' G':'')+'</span>');
 }).join('')+'<p class="small">Auch Handel und Zuzug beeinflussen die Werte. Programme wirken über mehrere Monate.</p>'+act('close-dialog','Weiter planen','button full'));
}
function nextMove(s,d){
 const t=N.tender(world),gap=N.operatingCash(s);
 const pending=N.adaptiveRecommendations(world).projects.find(q=>q.approval&&!q.reason);
 if(pending&&!world.firstChoice)return ['Investition prüfen',N.projectDef(pending.id).name+' · '+compact(pending.cost)+' einmalig.','adaptive-project:'+pending.id,'Maßnahme prüfen'];
 if(s.crisis)return ['Zahlungsfähigkeit sichern','Prüfe deine Kredite und die verfügbare Staatskasse.','tab:finance','Finanzen prüfen'];
 if(gap< -1)return ['Laufender Haushalt im Minus',gold(-gap)+' fehlen pro Monat. Neue automatische Investitionen sind eingeschränkt.','tab:finance','Finanzen prüfen'];
 if(world.firstChoice)return ['Wofür gibst du Geld aus?','Die Zeit steht. Wähle einen Schwerpunkt für deine ersten 10.000 Einwohner. Die Verwaltung setzt deinen Plan um.','choose-course','Ersten Haushalt festlegen'];
 const need=[['Strom',d.services.power,'energy'],['Wasser',d.services.water,'infra'],['Wohnraum',d.services.housing,'infra'],['Bildung',d.services.education,'society'],['Gesundheit',d.services.health,'society']].sort((a,b)=>a[1]-b[1])[0];
 if(need[1]<.99)return [need[0]+' ist knapp',pct(need[1]*100)+' des Bedarfs gedeckt. Prüfe den Ausbau unter '+N.BUDGET_AREAS.find(a=>a.id===need[2]).name+'.','budget-edit:'+need[2],'Förderung prüfen'];
 if(d.food<.99)return ['Nahrung ist knapp','Prüfe Handelspartner für deine Versorgung.','tab:foreign','Handel ansehen'];
 if(d.unemployment>8)return ['Arbeitslosigkeit senken',fmt(d.unemployed)+' Menschen suchen Arbeit. Vergleiche die Maßnahmen.','employment','Jobtipps öffnen'];
 if(s.wellbeing<65)return ['Zufriedenheit verbessern','Prüfe, wie sich höhere Sozialleistungen auswirken.','strategy:social','Folgen vergleichen'];
 if(world.course!=null&&world.month===0&&world.day<7)return [courses[world.course][0],'Dein Haushalt gilt. Spiele eine Woche und sieh dir danach die Veränderungen an.','government:budget','Plan ansehen'];
 const rank=t.ranks.findIndex(r=>r.id===0);
 return ['Hol dir '+t.jobs+' Stellen',esc(world.states[t.buyer].name)+' vergibt den Auftrag in '+t.days+(t.days===1?' Tag':' Tagen')+'. '+(rank<0?'Prüfe deine Handelsbeziehungen.':'Du liegst auf Platz '+(rank+1)+'. Ein Abkommen bringt 12 Punkte.'),'tab:foreign','Chancen prüfen'];
}
function guideCard(s,d){
 const [title,desc,action,label]=nextMove(s,d);
 const first=world.firstChoice||world.course!=null&&world.month===0&&world.day<7;
 return '<section class="card nf-focus"><div class="metric-label">'+(world.firstChoice?'1 · Dein erster Haushalt':first?'2 · Die erste Woche':'Nächster Schritt')+'</div><h2>'+title+'</h2><p>'+desc+'</p>'+
 (world.firstChoice?'':act('week','7 Tage spielen & Bilanz sehen',first?'button full':'button secondary full'))+
 act(action,label,'button full'+(world.firstChoice||!first?'':' secondary'))+'</section>';
}
const focusStyle=document.createElement('style');
focusStyle.textContent='.nf-focus{display:grid;gap:10px;border:1px solid var(--blue);background:linear-gradient(135deg,var(--bluebg),var(--panel))}.nf-focus h2,.nf-focus p,.nf-focus .button{margin:0}.nf-focus p{font-size:15px;line-height:1.42}.nf-focus .metric-label{color:var(--blue)}.nf-focus .button{min-height:44px}.nf-focus+.simple-hero{padding:16px}.nf-focus+.simple-hero .metric{font-size:26px}';
focusStyle.textContent+='.nf-stage-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin:9px 0;touch-action:pan-y}.nf-stage-grid.nf-presets{grid-template-columns:repeat(3,minmax(0,1fr))}.nf-stage{border:1px solid var(--line, #8884);background:var(--panel2);color:var(--text);border-radius:10px;padding:8px 2px;min-height:44px;font:inherit;font-size:clamp(10px,2.7vw,13px);font-weight:600;touch-action:pan-y;cursor:pointer;overflow-wrap:anywhere}.nf-stage small{display:block;font-size:10px;opacity:.8;margin-top:3px}.nf-stage.active{background:var(--blue);color:white;border-color:var(--blue)}.nf-budget-sector{margin:10px 0}.nf-budget-sector h3{margin:0}.nf-budget-sector p{margin:0}.nf-stage:focus-visible{outline:2px solid var(--blue);outline-offset:2px}.nf-stage.full{width:100%}';
document.head.append(focusStyle);

function simpleOverview(){
 const s=S(),d=D(),daily=s.lastDayFinance;
 return '<div class="simple-overview">'+guideCard(s,d)+'<div class="hero simple-hero"><div class="metric-label">Staatskasse</div><div class="metric xl">'+compact(s.treasury)+'</div><div class="'+(s.balance>=0?'positive':'negative')+' mono">'+signed(N.operatingCash(s))+' / Monat laufende Bilanz'+(!daily?' · Prognose':' · Hochrechnung')+'</div>'+(daily?'<div class="daily-cash"><span>Letzter Tag</span><strong>'+signed(daily.balance)+'</strong></div>':'')+'</div><div class="grid">'+insightMetric('population','Einwohner',fmt(s.pop),s.stats.popChange?((s.stats.popChange>0?'+':'')+fmt(s.stats.popChange)+' am letzten Tag'):'Menschen in deinem Land','people')+insightMetric('happiness','Zufriedenheit',pct(s.wellbeing),s.wellbeing>=80?'Sehr zufrieden':s.wellbeing>=65?'Zufrieden':'Unzufrieden','heart')+insightMetric('employment','Arbeitslosigkeit',pct(d.unemployment),fmt(d.unemployed)+' suchen Arbeit','brief',d.unemployment>=15?'negative':d.unemployment>=8?'warning':'positive')+insightMetric('climate','Wirtschaftsklima',fmt(d.businessClimate,0)+' / 100',d.businessClimate>=70?'Attraktiver Standort':d.businessClimate>=40?'Solider Standort':'Schwacher Standort','trend')+'</div><div class="card tight budget-home">'+linkrow('government:budget','Haushaltsplanung','Nach geschützter Liquidität',compact(room(s)),'wallet')+'</div>'+goals()+simpleStatus(s,d)+'<div class="card tight simple-status"><h2>Versorgung</h2>'+[['Nahrung',d.food,'wheat'],['Strom',d.services.power,'bolt'],['Wasser',d.services.water,'droplet'],['Wohnraum',d.services.housing,'home'],['Gesundheit',d.services.health,'health'],['Bildung',d.services.education,'education']].map(([n,v,i])=>row(n,'',v>=.99?'<span class="badge good">Gut</span>':v>=.8?'<span class="badge warn">Knapp</span>':'<span class="badge bad">Mangel</span>',i)).join('')+'</div>'+(s.projects.length?section('Bauprojekte',act('government:budget','Alle Projekte','text-btn'))+projectQueue(s,true):'')+'</div>';
}
const strategyPolicies=[
 ['corp','Unternehmenssteuer','Gewinne und Investitionen','factory'],
 ['social','Sozialleistungen','Renten, Familien und Arbeitslose','heart'],
 ['education','Bildungsbudget','Qualifikation und langfristiger Wohlstand','education'],
 ['energyPrice','Strompreis','Wettbewerbsfähigkeit und Einnahmen','bolt'],
 ['subsidy','Wirtschaftsförderung','Unternehmensinvestitionen','trend']
];
function strategyValue(s,k){return N.strategyValue(s,k)}
function strategyLabel(k,v){return fmt(v)+' %'}
function budgetSwitch(policy=false){return '<div class="seg live-gov-switch">'+act('government:budget','Haushalt',policy?'':'active')+act('government:policy','Politik',policy?'active':'')+'</div>'}
function simpleGovernmentPage(){
 const s=S();
 if(sub!=='policy'){
  try{return simpleBuildPage()}catch(error){
   console.error(error);
   return header('Regierung','Haushalt')+budgetSwitch()+'<div class="card"><p>Einige Haushaltsdetails konnten nicht geladen werden.</p>'+act('budget-edit','Budget verteilen','button full')+'</div>';
  }
 }
 return header('Regierung','Deine politischen Entscheidungen.')+budgetSwitch(true)+((world.lastDecision&&world.lastDecision.key!=='income'&&world.lastDecision.key!=='tariff')?recentDecision():'')+section('Politik')+'<div class="list simple-build-list">'+strategyPolicies.map(([k,n,desc,ico])=>linkrow('strategy:'+k,n,desc,strategyLabel(k,strategyValue(s,k)),ico)).join('')+'</div><p class="simple-note">Jede Entscheidung verändert die laufende Simulation. Bevor du sie übernimmst, siehst du eine Prognose ihrer Folgen.</p>';
}
// An already installed PWA may still serve the preceding simulation script.
const moneyExact=x=>fmt(Math.round(x))+' G';
function room(s){return Math.max(0,s.treasury-N.budgetFloor(s))}
const stageNames={0:'Stopp',75:'Sparen',100:'Bedarf',125:'Fördern',150:'Maximal'};
const stageDetails={0:'Kein neuer Ausbau',75:'Sparsam ausbauen',100:'Bedarf decken',125:'Vorausschauend ausbauen',150:'Wachstum beschleunigen'};
const adaptiveAreas=()=>N.BUDGET_AREAS.slice(0,4);
const strategyClass=(active)=>'nf-stage'+(active?' active':'');
let budgetOptions={surplusMode:'cash',pauseImportant:false};
function adaptiveSummary(s,plan){
 const f=s.lastFinance,net=plan.surplus;
 return '<div class="metric-label">Staatskasse</div><div class="metric xl">'+compact(s.treasury)+'</div>'+
 row('Für Investitionen frei','Nach geschützter Liquidität',compact(plan.available),'wallet')+
 row('Laufende Einnahmen','Monatliche Hochrechnung',signed(f.income-(f.rows.find(r=>r.name==='Anlagezinsen')?.value||0)))+
 row('Laufende Ausgaben','Inkl. Kreditraten',signed(-f.expense))+
 '<div class="budget-free '+(net<0?'negative':'positive')+'"><span>Laufende Monatsbilanz</span><strong>'+signed(net)+'</strong></div>'+row('Nach möglichen Programmen','Ohne einmalige Bauaufträge',signed(net-plan.fundablePrograms));
}
function projectLine(q){
 const p=N.projectDef(q.id),label=q.reason?q.reason:q.runningRisk&&q.approval?'Folgekosten prüfen':q.approval?'Deine Genehmigung nötig':'Verwaltung beauftragt automatisch';
 return linkrow('adaptive-project:'+q.id,p.name,(q.urgent?'Dringend · ':'')+label,compact(q.cost),'building',q.urgent?'#bd7c19':'');
}
function adaptiveReport(){
 const s=S(),a=s.budget.adaptive,m=a.report,y=a.yearReport;
 const lines=m=>(Number.isFinite(m.openingCash)?row('Staatskasse','Beginn → Ende',compact(m.openingCash)+' → '+compact(m.closingCash))+row('Veränderung','Inklusive sonstiger Buchungen',signed(m.closingCash-m.openingCash)):'')+row('Einnahmen','Laufend',compact(m.income))+row('Ausgaben','Laufend',compact(m.expense))+row('Programme','Tatsächlich bezahlt',compact(m.programs))+row('Bauaufträge','Maximalpreis bei Beauftragung',compact(m.builds))+row('Rücklagen / Sondertilgung','Tatsächlich überwiesen',compact(m.saved+m.repaid));
 openDialog('Haushaltsberichte',(m?'<div class="card tight"><h3>'+monthName(m.period)+' · '+m.days+' Tage</h3>'+lines(m)+'</div>':'<div class="notice">Der erste Monatsbericht erscheint nach dem nächsten Monatswechsel.</div>')+(y?'<div class="card tight"><h3>Spieljahr '+y.year+' · '+y.months+' erfasste Monate</h3>'+lines(y)+'</div>':''));
}
function simpleBuildPage(){
 const s=S(),b=s.budget,a=b.adaptive,plan=N.adaptiveRecommendations(world),m=a.monthly;
 return header('Regierung','Bedarfsgerechte Entwicklung')+(simpleMode()?budgetSwitch():'')+
 '<div class="card budget-hero">'+adaptiveSummary(s,plan)+act('budget-edit','Haushaltsstrategie einstellen','button full')+'</div>'+
 section('Deine Prioritäten')+'<div class="list budget-areas">'+plan.items.map(item=>{
  const area=adaptiveAreas().find(x=>x.id===item.key),q=plan.projects.find(x=>x.area===item.key);
  return linkrow('budget-edit:'+item.key,area.name,(q?(q.urgent?'Dringend: ':'Ausbau: ')+N.projectDef(q.id).name: item.stage===0?'Ausbau gestoppt':'Kein zusätzlicher Baubedarf')+' · '+stageDetails[item.stage],stageNames[item.stage],area.icon,area.color);
 }).join('')+'</div>'+
 section('Investitionsbedarf')+(plan.projects.length?'<div class="list">'+plan.projects.map(projectLine).join('')+'</div>':'<div class="card tight">Aktuell kein weiterer Bau erforderlich. Laufende Programme werden bei ausreichenden Mitteln fortgeführt.</div>')+
 section('Laufende Projekte',s.projects.length?'<span class="badge">'+s.projects.length+'</span>':'')+projectQueue(s,false,true)+
 '<div class="card tight">'+row('Programme','Im angezeigten Abrechnungszeitraum',compact(m?.programs||0),'wallet')+row('Bauaufträge','Maximalpreis bei Beauftragung',compact(m?.builds||0),'building')+row('Rücklagen / Sondertilgung','Aus eigenen Überschüssen',compact((m?.saved||0)+(m?.repaid||0)),'bank')+act('adaptive-report','Monats- und Jahresberichte','button secondary full')+'</div>';
}
function adaptiveProjectDialog(id){
 const s=S(),q=N.adaptiveRecommendations(world).projects.find(x=>x.id===id);if(!q)return notify('Dieser Ausbau ist nicht mehr notwendig.');
 const p=N.projectDef(id),capacity=p.kind==='power'?fmt(p.capacity)+' MW':p.kind==='port'?fmt(p.capacity)+' t/Monat':fmt(p.capacity)+' Kapazität';
 openDialog(p.name,'<div class="card simple-dialog-price"><div class="metric-label">Maximalpreis · einmalig</div><div class="metric xl">'+compact(q.cost)+'</div></div>'+
 row('Bauzeit','Bei ausreichendem Material',p.months*N.DAYS+' Tage','clock')+row('Zusätzliche Leistung','',capacity,'plus')+row('Arbeitsplätze','',fmt(p.jobs),'people')+row('Laufende Kosten','Nach Fertigstellung',compact(q.running)+'/Monat','wallet')+
 row('Staatskasse vorher','',compact(s.treasury))+row('Staatskasse nachher','Bei Beauftragung',compact(s.treasury-q.cost))+
 (q.runningRisk?'<div class="notice warning">Die zusätzlichen laufenden Kosten könnten den monatlichen Überschuss übersteigen. Die Verwaltung beauftragt das Projekt nur mit deiner Zustimmung.</div>':'')+(q.reason?'<div class="notice warning">'+esc(q.reason)+' – aktuell nicht finanzierbar.</div>':'<p class="small">Die Kosten werden direkt aus der Staatskasse bezahlt. Kein neuer Kredit und kein Ansparkonto.</p>')+
 act('adaptive-build:'+id,'Investition genehmigen','button full',q.reason?'disabled':'')+act('close-dialog','Vorerst zurückstellen','button tertiary full'));
}
function budgetDialog(area=''){
 const a=S().budget.adaptive;budgetDraft={...a.stages};budgetOptions={surplusMode:a.surplusMode,pauseImportant:a.pauseImportant};
 openDialog('Haushaltsstrategie','<p class="small">Wähle die Ausbauintensität. Die Verwaltung berechnet den Bedarf täglich und bezahlt nur finanzierbare Maßnahmen. Kein Geld wird separat angespart.</p>'+
 '<div id="adaptive-budget-content"></div><div id="budget-forecast"></div>'+
 act('budget-preview','Entwicklung prüfen · 6 Monate','button secondary full')+act('budget-save','Strategie übernehmen','button full'));
 refreshBudgetDraft();
}
function refreshBudgetDraft(){
 const s=S(),plan=N.adaptiveRecommendations(world,budgetDraft);
 const preset=[75,100,125].find(v=>Object.values(budgetDraft).every(x=>x===v));
 $('#adaptive-budget-content').innerHTML='<div class="card tight">'+row('Staatskasse','Investitionen frei: '+compact(plan.available),compact(s.treasury),'wallet')+row('Laufende Monatsbilanz','Vor neuen Programmen und Bauten',signed(plan.surplus))+row('Entwicklungsbedarf','Richtwert, kein fester Abzug',compact(plan.estimate))+row('Laufende Programme','Aktuell aus Überschüssen finanzierbar',compact(plan.fundablePrograms)+'/Mo.')+
 (plan.estimate>Math.max(0,plan.surplus)?'<p class="small warning">Der Richtwert liegt über dem laufenden Überschuss. Die Verwaltung priorisiert und verwendet nur verfügbares Geld; kein automatischer Kredit.</p>':'')+'</div>'+
 '<div class="nf-stage-grid nf-presets">'+[[75,'Sparen'],[100,'Ausgewogen'],[125,'Wachstum']].map(([v,n])=>act('budget-preset:'+v,n,strategyClass(preset===v),'aria-pressed="'+(preset===v)+'"')).join('')+'</div>'+
 plan.items.map(item=>{const area=adaptiveAreas().find(x=>x.id===item.key),q=plan.projects.find(x=>x.area===item.key);return '<div class="card tight nf-budget-sector"><div class="summary-row"><h3>'+area.name+'</h3><strong>'+compact(item.estimate)+'/Mo.</strong></div><div class="small">Bedarf bei 100 %: '+compact(item.need)+'/Mo. · Richtwert</div>'+
 '<div class="nf-stage-grid">'+N.FUNDING_STAGES.map(v=>act('budget-stage:'+item.key+':'+v,stageNames[v]+'<small>'+v+' %</small>',strategyClass(item.stage===v),'aria-pressed="'+(item.stage===v)+'"')).join('')+'</div>'+
 '<p class="small">'+stageDetails[item.stage]+(q?' · '+N.projectDef(q.id).name+' · '+compact(q.cost)+' einmalig':' · kein zusätzlicher Baubedarf')+'</p></div>'}).join('')+
 '<div class="card tight"><h3>Übriger Überschuss</h3><div class="nf-stage-grid nf-presets">'+[['cash','Staatskasse'],['save','Rücklagen'],['repay','Tilgung']].map(([v,n])=>act('budget-surplus:'+v,n,strategyClass(budgetOptions.surplusMode===v),'aria-pressed="'+(budgetOptions.surplusMode===v)+'"')).join('')+'</div><p class="small">Optional 25 % des verbleibenden Tagesüberschusses automatisch zurücklegen oder zusätzlich tilgen. Rest bleibt in der Staatskasse.</p>'+
 act('budget-pause',budgetOptions.pauseImportant?'✓ Bei Großprojekten pausieren':'Bei Großprojekten pausieren',strategyClass(budgetOptions.pauseImportant)+' full','aria-pressed="'+budgetOptions.pauseImportant+'"')+'</div>';
 $('#budget-forecast').innerHTML='';clearTimeout(strategyTimer);
}
function budgetPreview(){

 const plan={...budgetDraft},token=dialogRevision;
 $('#budget-forecast').innerHTML='<p class="small">Die Verwaltung simuliert die nächsten 180 Spieltage …</p>';
 clearTimeout(strategyTimer);strategyTimer=setTimeout(()=>{
  if(!dialog.open||token!==dialogRevision)return;
  const r=N.projectAdaptive(world,plan,budgetOptions.surplusMode,180),x=r.base,y=r.changed;
    const labels={power:'Strom',water:'Wasser',housing:'Wohnraum',road:'Verkehr',education:'Bildung',health:'Gesundheit',digital:'Internet',sewage:'Abwasser',security:'Sicherheit',waste:'Entsorgung',park:'Erholung'};
  const changes=Object.keys(labels).map(k=>({k,d:y.services[k]-x.services[k]})).filter(x=>Math.abs(x.d)>=.015).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d)).slice(0,3);
  $('#budget-forecast').innerHTML='<div class="notice"><strong>Prognose in 6 Spielmonaten</strong><p class="small">Unverändert → neuer Budgetplan</p>'+
   row('Einwohner',fmt(x.pop)+' → '+fmt(y.pop),fmt(y.pop-x.pop))+
   row('Zufriedenheit',pct(x.happy)+' → '+pct(y.happy),fmt(y.happy-x.happy,1)+' Pkt.')+
   row('Wirtschaftsleistung',compact(x.gdp)+' → '+compact(y.gdp),signed(y.gdp-x.gdp))+
   row('Strombedarf',fmt(x.need,1)+' → '+fmt(y.need,1),fmt(y.need-x.need,1)+' MW')+
   row('Stellen aus Aufträgen',fmt(x.contract)+' → '+fmt(y.contract),fmt(y.contract-x.contract))+
   row('Bau und Programme',compact(x.invested)+' → '+compact(y.invested),signed(y.invested-x.invested))+
   row('Bankrücklagen',compact(x.savings)+' → '+compact(y.savings),signed(y.savings-x.savings))+
   row('Kreditschulden',compact(x.debt)+' → '+compact(y.debt),signed(y.debt-x.debt))+
   row('Arbeitslosigkeit',pct(x.unemployment)+' → '+pct(y.unemployment),fmt(y.unemployment-x.unemployment,1)+' Pkt.')+
   changes.map(({k,d})=>row(labels[k],pct(x.services[k]*100)+' → '+pct(y.services[k]*100),fmt(d*100,1)+' Pkt.')).join('')+
   '<p class="small">Prognose aus deinem tatsächlichen Spielstand, kein garantiertes Ergebnis.</p></div>';
 },30);
}
function simpleBuildDialog(id){
 const p=N.projectDef(id);if(!p)return;if(simpleMode()){budgetDialog(N.budgetAreaFor(p.kind));return;}const s=S(),err=simpleProjectError(p),quote=N.constructionQuote(s,p),cost=quote.total,cap=p.kind==='power'?fmt(p.capacity)+' MW':p.kind==='firm'?fmt(p.capacity)+' t/Monat':p.kind==='research'?'Forschungsleistung':p.kind==='port'?fmt(p.capacity)+' t/Monat':fmt(p.capacity)+' zusätzliche Kapazität';
 openDialog(esc(simpleProjectName(p)),'<p class="help-text">'+simpleBenefit(p)+'</p><div class="card simple-dialog-price"><div class="metric-label">Maximaler Gesamtpreis</div><div class="metric xl">'+compact(cost)+'</div><small>Inklusive benötigter Baumaterialien. Nicht benötigtes Materialbudget erhältst du automatisch zurück.</small></div>'+row('Bauzeit','Bei ausreichendem Material',(p.months*N.DAYS)+' Tage','clock')+row('Zusätzliche Leistung','',cap,'plus')+row('Arbeitsplätze','',fmt(p.jobs),'people')+row('Betrieb pro Monat','',compact(p.upkeep+p.jobs*1450),'wallet')+(err?'<div class="notice warning">'+err+'</div>':quote.budget>0?'<div class="notice">Baumaterial wird während der Bauzeit automatisch eingekauft. Bei Lieferengpässen kann sich die Fertigstellung verzögern.</div>':'')+act('build-confirm:'+id,'Bau beauftragen','button full',err?'disabled':''));
}
function applySimpleTax(s,v){return N.setStrategy(s,'income',v)}
const strategyMeta={
 income:{name:'Einkommensteuer',desc:'Niedrige Steuern lassen Menschen mehr Geld zum Leben. Hohe Steuern stärken die Staatskasse, können aber Zuwanderung und Kaufkraft bremsen.',min:0,max:50,step:1},
 corp:{name:'Unternehmenssteuer',desc:'Eine niedrige Gewinnsteuer erleichtert private Investitionen. Hohe Steuern bringen kurzfristig mehr Einnahmen.',min:0,max:40,step:1},
 social:{name:'Sozialleistungen',desc:'Die Höhe der Renten, Familienleistungen und Arbeitslosenunterstützung bestimmt Kaufkraft, soziale Sicherheit und Staatsausgaben.',min:0,max:200,step:25},
 education:{name:'Bildungsbudget',desc:'Mehr Geld für Bildung verbessert die Nutzung der Schulen und den Bildungsstand. Gut ausgebildete Menschen erhöhen die Produktivität langfristig.',min:60,max:150,step:10},
 energyPrice:{name:'Strompreis',desc:'Günstiger Strom entlastet Haushalte und Unternehmen. Ein höherer Tarif bringt dem Staat mehr Geld.',min:60,max:140,step:10},
 subsidy:{name:'Wirtschaftsförderung',desc:'Der Staat finanziert Investitionen privater Unternehmen. Das verbessert ihre Wachstumschancen, kostet aber laufend Geld.',min:0,max:10,step:1},
 tariff:{name:'Importzoll',desc:'Nur private Importe aus Staaten ohne Freihandelsabkommen werden verzollt. Ohne solche Einfuhren hat der Satz kaum Auswirkungen.',min:0,max:25,step:1}
};
function applyStrategy(s,k,v){return N.setStrategy(s,k,v)}
function strategyPreview(k,v){
 const source=world,day=world.month*N.DAYS+(world.day||0);
 if(!strategyCache||strategyCache.source!==source||strategyCache.day!==day||strategyCache.key!==k){
  strategyCache={source,day,key:k,baseline:N.projectForecast(world),results:new Map()};
 }
 if(strategyCache.results.has(v))return strategyCache.results.get(v);
 const current=N.strategyValue(S(),k),base=strategyCache.baseline;
 const changed=v===current?base:N.projectForecast(world,{type:'policy',key:k,value:v});
 const r=N.compareForecast(base,changed);strategyCache.results.set(v,r);return r;
}
function deltaText(n,d=1,unit=''){const rounded=Number(n.toFixed(d));return (rounded>0?'+':'')+fmt(rounded,d)+unit}
function coloredDelta(n,text,invert=false){return '<strong class="'+(Math.abs(n)<.00001?'muted':(invert?-n:n)>0?'positive':'negative')+'">'+text+'</strong>'}
function policyComparisonRow(label,base,changed,delta,icon,invert=false){
 const integer=label==='Beschäftigte'||label==='Private Arbeitsplätze',n=Number(delta.toFixed(integer?0:1));
 return row(label,base+' → '+changed,coloredDelta(n,deltaText(n,integer?0:1,integer?'':' Pkt.'),invert),icon);
}
function strategyDialog(k,suggested){
 const m=strategyMeta[k];if(!m)return;
 const s=S(),current=N.strategyValue(s,k),value=Number.isFinite(suggested)?cl(suggested,m.min,m.max):current,range=k==='income'?'simple-tax-range':'strategy-range',valueId=k==='income'?'simple-tax-value':'strategy-value',previewId=k==='income'?'simple-tax-preview':'strategy-preview';
 openDialog(m.name,'<p class="help-text">'+m.desc+'</p><div class="card simple-dialog-price"><div class="summary-row"><div class="metric-label">Neuer Wert</div><span class="small">Aktuell '+strategyLabel(k,current)+'</span></div><div class="metric xl" id="'+valueId+'">'+strategyLabel(k,value)+'</div><select class="control" id="'+range+'" aria-label="'+m.name+'">'+[...new Set([...Array.from({length:Math.floor((m.max-m.min)/m.step)+1},(_,i)=>m.min+i*m.step),current,value])].sort((a,b)=>a-b).map(v=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+strategyLabel(k,v)+'</option>').join('')+'</select></div><div id="'+previewId+'" aria-live="polite"></div>'+act(k==='income'?'simple-tax-save':'strategy-save:'+k,'Entscheidung übernehmen','button full'));
 const token=dialogRevision;
 const show=()=>{
  if(!dialog.open||token!==dialogRevision)return;
  const v=+$('#'+range).value;$('#'+valueId).textContent=strategyLabel(k,v);
  const r=strategyPreview(k,v),a=r.base,b=r.changed,unchanged=v===current;
  const focus=['corp','energyPrice','subsidy'].includes(k);
  let indicator=k==='education'?policyComparisonRow('Bildungsstand',fmt(a.education,1),fmt(b.education,1),r.education,'education'):k==='social'||k==='income'?policyComparisonRow('Zufriedenheit',pct(a.happy),pct(b.happy),r.happy,'heart'):k==='tariff'?policyComparisonRow('Kaufkraft',fmt(a.power*100,1),fmt(b.power*100,1),r.power,'people'):policyComparisonRow('Wirtschaftsklima',fmt(a.climate,1),fmt(b.climate,1),r.climate,'trend');
  let explanation='';
  if(unchanged)explanation='<div class="notice">Der aktuelle Wert ist ausgewählt. Wähle einen anderen Wert, um die Folgen zu sehen.</div>';
  else if(Math.abs(r.employment)<1&&Math.abs(r.unemployment)<.1){
   if(b.unemployment<=4)explanation='<div class="notice">Kaum zusätzliche Beschäftigung: Der Arbeitsmarkt liegt bereits nahe an der Vollbeschäftigung.</div>';
   else if(b.services.power<.9||b.services.road<.8||b.services.digital<.8)explanation='<div class="notice warning">Infrastrukturengpässe begrenzen die Wirkung auf den Arbeitsmarkt.</div>';
   else explanation='<div class="notice">Unter den aktuellen Bedingungen entstehen durch diese Änderung innerhalb von zwei Monaten kaum zusätzliche Arbeitsplätze.</div>';
  }
  $('#'+previewId).innerHTML='<div class="strategy-preview-card"><h3>Prognose in 2 Spielmonaten</h3><p class="small">'+(unchanged?'Ohne Änderung der Politik.':'Ohne Änderung → mit deiner Entscheidung')+'</p>'+
   row('Staatshaushalt',unchanged?'Monatliche Hochrechnung':compact(a.money)+' → '+compact(b.money),unchanged?compact(b.money):coloredDelta(r.money,signed(r.money)),'wallet')+
   (unchanged?row('Beschäftigte','Öffentlich und privat',fmt(b.employment),'brief')+row('Arbeitslosenquote','',pct(b.unemployment),'people')+(focus?row('Private Arbeitsplätze','Kapazität der Betriebe',fmt(b.privateJobs),'factory'):'')+
   row(focus?'Wirtschaftsklima':k==='education'?'Bildungsstand':k==='tariff'?'Kaufkraft':'Zufriedenheit','',focus?fmt(b.climate,1)+' / 100':k==='education'?fmt(b.education,1):k==='tariff'?fmt(b.power*100,1):pct(b.happy),focus?'trend':'heart'):
   policyComparisonRow('Beschäftigte',fmt(a.employment),fmt(b.employment),r.employment,'brief')+
   policyComparisonRow('Arbeitslosenquote',pct(a.unemployment),pct(b.unemployment),r.unemployment,'people',true)+
   (focus?policyComparisonRow('Private Arbeitsplätze',fmt(a.privateJobs),fmt(b.privateJobs),r.jobs,'factory'):'')+indicator)+explanation+
   '<p class="small">Berechnet mit deiner tatsächlichen Wirtschaft. Andere Entscheidungen und unerwartete Entwicklungen können das Ergebnis verändern.</p></div>';
 };
 $('#'+range).value=String(cl(value,m.min,m.max));
 $('#'+range).oninput=()=>{const v=+$('#'+range).value;$('#'+valueId).textContent=strategyLabel(k,v);$('#'+previewId).innerHTML='<p class="small preview-loading">Prognose wird berechnet …</p>';clearTimeout(strategyTimer);strategyTimer=setTimeout(show,140)};
 show();
}
function simpleTaxDialog(){strategyDialog('income')}
function recentDecision(){
 const r=world.lastDecision;
 if(!r||(world.month*N.DAYS+(world.day||0))-r.when>7)return '';
 const jobs=Number.isFinite(r.employment)?metricInner('Beschäftigte (Prognose)',deltaText(r.employment,0)):'';
 return '<div class="card decision-result"><div class="small">Letzte Entscheidung · '+esc(r.name)+'</div><h3>'+esc(r.value)+'</h3><div class="grid">'+metricInner('Haushalt / Monat',signed(r.money))+(jobs||metricInner('Wirtschaftsklima',deltaText(r.climate||0,1,' Pkt.')))+'</div><p class="small">Prognose gegenüber unverändert nach zwei Spielmonaten.</p></div>';
}
function commitStrategy(k,v){
 const s=S(),r=strategyPreview(k,v);applyStrategy(s,k,v);
 world.lastDecision={name:strategyMeta[k].name,value:strategyLabel(k,v),money:r.money,climate:r.climate,happy:r.happy,power:r.power,learning:r.learning,employment:r.employment,unemployment:r.unemployment,jobs:r.jobs,when:world.month*N.DAYS+(world.day||0),key:k};
 closeDialog();update();notify('Entscheidung übernommen. '+(Math.abs(r.employment)>=1?'Prognose: '+deltaText(r.employment,0)+' Beschäftigte nach 2 Monaten.':'Die neue Politik wirkt ab dem nächsten Spieltag.'));
}
function simpleFinances(){
 const s=S(),f=s.lastFinance,debt=N.debt(s),plan=N.adaptiveRecommendations(world);
 return header('Finanzen','Staatskasse und laufender Haushalt')+'<div class="card budget-hero">'+adaptiveSummary(s,plan)+act('budget-edit','Haushaltsstrategie einstellen','button full')+'</div>'+
 '<div class="card tight">'+row('Entwicklungsbedarf','Richtwert, kein fester Monatsabzug',compact(plan.estimate),'trend')+row('Programme','Diesen Abrechnungszeitraum',compact(s.budget.adaptive.monthly?.programs||0),'wallet')+row('Bauaufträge','Einmalige Maximalpreise',compact(s.budget.adaptive.monthly?.builds||0),'building')+act('adaptive-report','Haushaltsberichte','button secondary full')+'</div>'+
 (world.lastDecision?.key==='income'?recentDecision():'')+section('Steuern')+'<div class="list">'+linkrow('simple-tax','Einkommensteuer','Satz für mittlere Einkommen',s.policies.taxMid+' %','wallet')+'</div>'+section('Bank')+
 '<div class="card tight">'+row('Kreditschulden','Laufende Kredite',compact(debt),'bank')+row('Rücklagen','Verfügbares Bankguthaben',compact(s.deposit),'wallet')+act('simple-loan','Kredit aufnehmen','button secondary full',N.creditLimit(world,s)<10000?'disabled':'')+act('deposit','Geld zurücklegen','button tertiary full')+(debt?act('repay','Zusätzlich tilgen','button tertiary full'):'')+(s.deposit?act('withdraw','Rücklagen abheben','button tertiary full'):'')+'</div>';
}
function simpleLoanDialog(){
 const s=S(),max=N.creditLimit(world,s),amounts=[250000,500000,1000000,2000000,5000000].filter(v=>v<=max);
 if(!amounts.length&&max>=10000)amounts.push(max);
 if(!amounts.length)return notify('Kein Kreditrahmen verfügbar.');
 openDialog('Kredit aufnehmen','<p class="help-text">Der Kredit erhöht deine Staatskasse. Die Raten belasten dein Monatsbudget. Die vereinbarte Rate wird automatisch bezahlt. Bei ausreichendem Überschuss kannst du zusätzlich tilgen.</p><div class="field"><label for="simple-loan-amount">Wie viel benötigst du?</label><select id="simple-loan-amount">'+amounts.map(v=>'<option value="'+v+'">'+compact(v)+'</option>').join('')+'</select></div><div id="simple-loan-preview"></div>'+act('simple-loan-confirm','Kredit aufnehmen','button full'));
 const preview=()=>{const a=+$('#simple-loan-amount').value,rate=N.loanRate(world,s);$('#simple-loan-preview').innerHTML=row('Erste Monatsrate','Zinsen und Tilgung',compact(a/24+a*rate/12),'wallet')+row('Zinssatz pro Jahr','',pct(rate*100),'bank');};$('#simple-loan-amount').onchange=preview;$('#simple-loan-amount').value=String(amounts[0]);preview();
}
const goodsNames=ids=>ids.map(id=>N.G[id]?.name).filter(Boolean).join(', ');
const flowGoods=f=>goodsNames(Object.entries(f.goods).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([id])=>id));
const tradeValue=t=>t.imports.value+t.exports.value;
function partnerLine(o){
 const s=S(),r=s.relations[o.id],t=N.tradeBetween(world,0,o.id),old=N.tradeBetween(world,0,o.id,true),p=N.foreignProfile(world,o);
 const status=r.embargo||o.relations[0].embargo?'Handel gesperrt':r.agreement?'Handelspartner':r.offer?'Abkommen angeboten':'';
 const main='Schwerpunkt: '+goodsNames(p.focus);
 const volume=tradeValue(t),last=tradeValue(old);
 return '<button class="clickrow country-row" data-action="simple-country:'+o.id+'">'+flag(o)+'<div class="grow"><h3>'+esc(o.name)+'</h3><div class="small">'+main+'</div>'+(status?'<span class="country-status '+(r.offer||r.agreement?'positive':'')+'">'+status+'</span>':'')+'</div><div class="country-volume"><strong>'+compact(volume||last)+'</strong><span class="small">'+(volume?'diesen Monat':last?'letzter Monat':'kein Handel')+'</span></div><span class="chev">›</span></button>';
}
function simpleWorld(){
 const s=S(),countries=world.states.slice(1),offers=countries.filter(o=>s.relations[o.id].offer),partners=countries.filter(o=>s.relations[o.id].agreement);
 const sorted=[...countries].sort((a,b)=>Number(!!s.relations[b.id].offer)-Number(!!s.relations[a.id].offer)||Number(!!s.relations[b.id].agreement)-Number(!!s.relations[a.id].agreement)||a.id-b.id);
 const portLimit=N.cap(s,'port'),traffic=countries.reduce((n,o)=>{const t=N.tradeBetween(world,0,o.id);return n+t.imports.qty+t.exports.qty},0),days=world.day||N.DAYS;
 const portFull=traffic>0&&traffic/(Math.max(1,portLimit)*days/N.DAYS)>.85;
 return header('Welt & Handel','Acht unabhängige Staaten. Du entscheidest, mit wem du enger zusammenarbeitest.')+tenderCard(true)+
 '<div class="card simple-advice"><div class="row">'+iconbox('globe','#21815d')+'<div class="grow"><h2>Automatischer Handel</h2><div class="small">'+partners.length+' aktive '+(partners.length===1?'Partnerschaft':'Partnerschaften')+'</div></div></div><div class="grid">'+metricInner('Exporte',compact(s.tradeTotals.exports))+metricInner('Importe',compact(s.tradeTotals.imports))+'</div>'+row('Handelsbilanz','Laufender Spielmonat','<strong class="'+(s.tradeTotals.exports>=s.tradeTotals.imports?'positive':'negative')+'">'+signed(s.tradeTotals.exports-s.tradeTotals.imports)+'</strong>')+
 (portFull?'<div class="notice">Dein Hafen ist stark ausgelastet. Mehr Kapazität ermöglicht zusätzliche Lieferungen, wenn Waren verfügbar sind.'+act('budget-edit:economy','Wirtschaftsbudget prüfen','button secondary full')+'</div>':'')+'</div>'+
 (offers.length?'<div class="card world-offers"><div class="row">'+iconbox('ship','#21815d')+'<div class="grow"><h3>'+offers.length+' '+(offers.length===1?'Handelsangebot':'Handelsangebote')+'</h3><div class="small">'+offers.map(o=>esc(o.name)).join(', ')+' möchte'+(offers.length===1?'':'n')+' enger mit dir handeln.</div></div></div></div>':'')+
 section('Andere Staaten',act('world-compare','Vergleichen','text-btn'))+'<div class="list">'+sorted.map(partnerLine).join('')+'</div><p class="small world-footnote">Die Länder entwickeln sich eigenständig. Lieferungen und Verkäufe erfolgen automatisch.'+(world.bilateralIncomplete?' Länderumsätze werden seit diesem Update erfasst.':'')+'</p>'+act('country-map:0','Meine Insel ansehen','button secondary full','style="margin-top:8px"');
}
function comparisonDialog(){
 const s=S(),list=[...world.states].sort((a,b)=>b.stats.gdp/b.pop-a.stats.gdp/a.pop);
 openDialog('Länder im Vergleich','<p class="help-text">Wirtschaftsleistung pro Einwohner und Monat – kein Spielziel, sondern eine Momentaufnahme.</p><div class="world-compare-list">'+list.map(o=>'<div class="row '+(o.id===0?'compare-own':'')+'">'+flag(o)+'<div class="grow"><h3>'+esc(o.name)+(o.id===0?' · Du':'')+'</h3><div class="small">'+pct(o.stats.unemployment)+' arbeitslos · '+pct(o.wellbeing)+' zufrieden</div></div><strong class="mono">'+gold(o.stats.gdp/Math.max(1,o.pop))+'</strong></div>').join('')+'</div>');
}
function simpleCountry(id){
 const o=world.states[id],s=S();if(!o||id===0)return;
 const r=s.relations[id],blocked=r.embargo||o.relations[0].embargo,p=N.foreignProfile(world,o),t=N.tradeBetween(world,0,id),old=N.tradeBetween(world,0,id,true);
 const previous=!tradeValue(t)&&tradeValue(old)>0,f=previous?old:t;
 const active=world.states.filter(x=>x.id!==id&&x.id!==0&&o.relations[x.id].agreement).map(x=>esc(x.name));
 openDialog(esc(o.name),
 '<div class="row">'+flag(o)+'<div class="grow"><h3>'+esc(o.capital)+'</h3><div class="small">'+fmt(o.pop)+' Einwohner · '+N.island(o).name+'</div></div></div>'+
 '<div class="country-focus"><strong>Wirtschaftsschwerpunkt</strong><p>'+goodsNames(p.focus)+'</p>'+(p.exports.length?'<div class="small">Wichtigste Exporte aktuell: '+goodsNames(p.exports)+'</div>':p.strengths.length?'<div class="small">Aktuelle Produktionsüberschüsse: '+goodsNames(p.strengths)+'</div>':'')+'</div>'+
 '<h3>Handel mit deinem Land</h3><p class="small">'+(previous?'Letzter abgeschlossener Spielmonat':'Laufender Spielmonat')+'</p>'+
 '<div class="grid country-trade">'+metricInner('Du kaufst',compact(f.imports.value))+metricInner('Du verkaufst',compact(f.exports.value))+'</div>'+
 (tradeValue(f)?'<p class="small">'+(f.imports.value?'Einkauf: '+flowGoods(f.imports)+'. ':'')+(f.exports.value?'Verkauf: '+flowGoods(f.exports)+'.':'')+'</p>':'<p class="small">Noch keine erfassten Lieferungen zwischen euch.</p>')+
 (f.imports.construction>0?'<p class="small positive">Davon '+compact(f.imports.construction)+' direkt für deine Bauprojekte.</p>':'')+
 '<h3>Handelsbeziehung</h3><div class="notice">'+(blocked?'Der Handel zwischen euch ist gesperrt.':r.agreement?'Aktives Abkommen: Ihr bevorzugt euch gegenseitig bei Lieferungen und handelt zollfrei.':r.offer?esc(o.name)+' bietet dir ein Abkommen an. Bei knappen Waren werdet ihr gegenseitig bevorzugt beliefert, sofern Waren und Hafenleistung verfügbar sind.':'Ein Handelsabkommen gibt euch gegenseitigen Vorrang bei verfügbaren Waren und spart Importzölle. Der gewöhnliche Handel läuft auch ohne Abkommen.')+'</div>'+
 (!blocked?act('partnership:'+id,r.agreement?'Abkommen beenden prüfen':r.offer?'Angebot prüfen':'Handelsabkommen prüfen','button full'):'')+
 (r.offer&&!blocked?act('diplomacy:'+id+':decline','Vorerst ablehnen','button tertiary full'):'')+
 (r.embargo?act('diplomacy:'+id+':embargo','Handel wieder erlauben','button secondary full'):(!simpleMode()&&!blocked?act('diplomacy:'+id+':embargo','Embargo verhängen','button tertiary full'):''))+
 '<p class="small">Weitere Abkommen: '+(active.length?active.join(', '):'keine')+'</p>'+
 '<div class="grid country-trade">'+metricInner('Zufriedenheit',pct(o.wellbeing))+metricInner('Arbeitslosigkeit',pct(o.stats.unemployment))+'</div>'+
 '<p class="small">Dein Land: '+pct(s.wellbeing)+' zufrieden · '+pct(s.stats.unemployment)+' arbeitslos.</p>'+
 (!simpleMode()?'<div class="grid country-trade">'+metricInner('Staatsvermögen',compact(o.treasury))+metricInner('BIP/Monat',compact(o.stats.gdp))+'</div>':'')+
 act('country-map:'+id,'Insel ansehen','button tertiary full'));
}
function partnershipDialog(id){
 const o=world.states[id],r=S().relations[id];if(!o||!r)return;
 const revision=dialogRevision+1;
 openDialog(r.agreement?'Abkommen beenden?':'Abkommen mit '+esc(o.name),
 '<p class="help-text">'+(r.agreement?'Die gegenseitige Bevorzugung entfällt. Gewöhnlicher Handel bleibt möglich.':'Ihr erhaltet gegenseitig bevorzugten Zugang zu vorhandenen Waren – auch zu Baumaterial. Der Handel bleibt automatisch und zollfrei.')+'</p><div id="partner-forecast" class="notice" role="status">Berechne die Auswirkungen auf 30 Spieltage …</div>'+act('diplomacy:'+id+':agreement',r.agreement?'Abkommen beenden':'Abkommen schließen','button full')+act('simple-country:'+id,'Zurück','button tertiary full'));
 strategyTimer=setTimeout(()=>{
  if(dialogRevision!==revision||!modalOpen)return;
  const result=N.projectPartnership(world,id),target=$('#partner-forecast');if(!result||!target)return;
  const {base,changed}=result,delta=k=>changed[k]-base[k],change=k=>Math.abs(delta(k))<.5?'0 G':signed(delta(k));
  target.innerHTML='<strong>Prognose · 30 Spieltage</strong><p class="small">Gegenüber unverändertem Spielverlauf</p>'+
   row('Handel mit '+esc(o.name),'Käufe und Verkäufe zusammen',change('partner'))+
   row('Deine gesamten Importe','Von allen Staaten',change('imports'))+row('Deine gesamten Exporte','An alle Staaten',change('exports'))+
   row('Staatsvermögen','Am Ende der 30 Tage',change('cash'))+
   '<p class="small">'+(Math.abs(delta('partner'))<1&&Math.abs(delta('imports'))<1&&Math.abs(delta('exports'))<1?'Aktuell ist kein zusätzlicher Handel zu erwarten. ':'')+'Eine Simulation, keine garantierte Entwicklung.</p>';
 },30);
}
function simpleMap(){
 const s=world.states[mapId]||S();return act('tab:foreign','‹ Handel','back')+header(esc(s.name),esc(s.capital)+' · '+fmt(s.pop)+' Einwohner')+'<div class="map-card"><canvas id="island-map" aria-label="Inselkarte"></canvas><div class="map-caption"><div><h3>'+esc(s.capital)+'</h3><small>Schematische Karte</small></div></div></div>';
}

function alertList(d,s){const a=[];if(s.crisis)a.push(['finance','Haushaltssanierung','Bauprojekte sind vorübergehend gesperrt.','alert','negative']);
 else if(s.balance<0)a.push(['finance','Haushaltsdefizit','Monatliches Minus: '+compact(-s.balance),'wallet','negative']);
 if(s.treasury<Math.max(500000,-s.balance*2))a.push(['finance','Rücklagen werden knapp','Das Staatsvermögen ist gering.','bank','warning']);
 if(d.energyNeed/d.power>.85)a.push(['government:energy','Energieversorgung',pct(d.energyNeed/Math.max(1,d.power)*100)+' Auslastung.','bolt','warning']);
 const checks=[['infra','Trinkwasser','water','droplet'],['infra','Wohnraum','housing','home'],['infra','Abwasser','sewage','droplet'],['infra','Verkehr','road','map'],['education','Bildung','education','education'],['health','Gesundheit','health','health'],['interior','Sicherheit','security','shield'],['environment','Entsorgung','waste','leaf']];
 checks.forEach(([target,n,k,i])=>{if(d.services[k]<.98)a.push(['government:'+target,n+' knapp','Versorgung '+pct(d.services[k]*100)+' · Bedarf steigt',i,d.services[k]<.7?'negative':'warning'])});
 if(d.food<.94)a.push(['government:farm','Lebensmittel fehlen','Versorgungsgrad '+pct(d.food*100)+'.','wheat','warning']);
 if(d.unemployment>9)a.push(['government:economy','Arbeitslosigkeit',pct(d.unemployment)+' der Erwerbspersonen suchen Arbeit.','brief','warning']);
 return a;
}
function overview(){
 const s=S(),d=D(),alerts=alertList(d,s);
 return header('Dein Staat',esc(s.capital)+' · '+monthName())+'<div class="dashboard-grid"><div><div class="hero"><div class="metric-label">Staatsvermögen</div><div class="metric xl">'+compact(s.treasury)+'</div><div class="'+(s.balance>=0?'positive':'negative')+' mono" style="font-size:14px;font-weight:650">'+signed(s.balance)+' / Monat'+(world.month===0?' · Prognose':'')+'</div>'+chart(s.history,'cash',true)+'<div class="row"><small>'+ (world.month?'Monat '+world.month:'Regierungsantritt')+'</small><div class="grow"></div>'+act('tab:finance','Finanzen ›','button small','style="background:#ffffff24"')+'</div></div><div class="grid" style="margin-top:12px">'+metric('Bevölkerung',fmt(s.pop),'<span class="'+((s.stats.popChange||0)>=0?'positive':'negative')+'">'+(s.stats.popChange>0?'+':'')+fmt(s.stats.popChange||0)+' am letzten Tag</span>','people','#277fcc')+metric('Zufriedenheit',pct(s.wellbeing),s.wellbeing>=80?'Sehr zufrieden':s.wellbeing>=65?'Stabil':'Unzufrieden','heart','#c65372')+metric('Arbeitslosigkeit',pct(d.unemployment),fmt(d.unemployed)+' ohne Arbeit','brief','#7768bc')+metric('Wirtschaft (BIP)',compact(s.stats.gdp),'<span class="'+(s.stats.growth>=0?'positive':'negative')+'">'+pct(s.stats.growth)+' seit Monatsbeginn</span>','trend','#22815d')+'</div></div><div>'+section('Versorgung')+'<div class="card tight">'+[['Nahrung',d.food,'farm'],['Energie',Math.min(1,d.power/Math.max(1,d.energyNeed)),'energy'],['Trinkwasser',d.services.water,'infra'],['Wohnraum',d.services.housing,'infra'],['Gesundheit',d.services.health,'health']].map(([n,v,k])=>'<button class="clickrow" data-action="government:'+k+'"><div class="grow"><div class="summary-row"><h3>'+n+'</h3>'+labelStatus(v)+'</div>'+bar(v*100)+'</div><span class="chev">›</span></button>').join('')+'</div>'+section('Handlungsbedarf',alerts.length?'<span class="badge warn">'+alerts.length+'</span>':'')+'<div class="list">'+(alerts.length?alerts.slice(0,6).map(([id,n,desc,ico,c])=>linkrow(id.includes(':')?id:'tab:'+id,n,desc,'',ico,c==='negative'?'#c4464c':'#bd7c19')).join(''):'<div class="row"><span class="mini-icon" style="color:var(--green)">'+ic('check')+'</span><div class="grow"><h3>Keine akuten Engpässe</h3><div class="small">Deine Versorgung ist stabil.</div></div></div>')+'</div></div></div>'+section('Aktuelle Bauprojekte',act('government:projects','Alle Projekte','text-btn'))+projectQueue(s,true)+section('Meldungen',act('notifications','Alle anzeigen','text-btn'))+'<div class="list">'+(s.events.length?s.events.slice(0,3).map(e=>row(esc(e.message),gameDate(e.month,e.day||0),'',e.type==='good'?'check':e.type==='warn'?'alert':'info')).join(''):'<div class="empty">Du hast die Regierung übernommen. Berichte erscheinen im laufenden Spiel.</div>')+'</div>';
}
function government(){const d=D(),s=S();let vals={economy:pct(d.unemployment)+' arbeitslos',farm:pct(d.food*100)+' versorgt',energy:fmt(d.power-d.energyNeed,1)+' MW Reserve',infra:fmt(Math.min(100,d.services.housing*100))+' % Wohnraum',education:pct(s.education)+' Qualifikation',health:fmt(d.life,1)+' Jahre',social:pct(d.poverty*100)+' Armutsquote',interior:fmt(d.crime,1)+' Sicherheitsbelastung',environment:pct(s.environment)+' Umweltqualität',projects:s.projects.length+' in Arbeit'};return header('Regierung','Wähle einen Bereich, um Maßnahmen zu beschließen.')+'<div class="grid minister-grid">'+minist.map(([id,n,ico,tone,desc])=>'<button class="card tight minister" data-action="government:'+id+'">'+iconbox(ico,tone)+'<div><h3>'+n+'</h3><p>'+vals[id]+'</p></div></button>').join('')+'</div>'+section('Bevölkerung')+population(s,d)}
function population(s,d){return '<div class="card"><div class="grid">'+metricInner('Einwohner',fmt(s.pop))+metricInner('Erwerbspersonen',fmt(d.workforce))+metricInner('Kinder',fmt(d.children))+metricInner('Rentner',fmt(d.pensioners))+'</div><div style="height:16px"></div><h3>Einkommensstruktur</h3><div style="display:flex;gap:3px;height:12px;border-radius:20px;overflow:hidden;margin:12px 0">'+[['low','#88b8dc'],['mid','#4b7fbc'],['high','#7964b3']].map(([k,c])=>'<span style="width:'+d.classes[k]*100+'%;background:'+c+'"></span>').join('')+'</div>'+[['Niedrige Einkommen','low'],['Mittlere Einkommen','mid'],['Hohe Einkommen','high']].map(([n,k])=>row(n,'Ø '+gold(d.wages[k])+' / Erwerbstätigem',pct(d.classes[k]*100))).join('')+'</div>'}
function metricInner(label,value){return '<div><div class="metric-label">'+label+'</div><div class="metric sm">'+value+'</div></div>'}
function policyList(keys){const s=S();return '<div class="list">'+keys.map(k=>{const p=N.POLICIES[k];return linkrow('policy:'+k,esc(p.name),esc(p.desc),'<strong>'+fmt(s.policies[k])+p.unit+'</strong>','','')}).join('')+'</div>'}
function supplyRow(name,v,detail=''){return '<div class="row"><div class="grow"><h3>'+name+'</h3><div class="small">'+detail+'</div>'+bar(Math.min(100,v*100))+'</div>'+labelStatus(v)+'</div>'}
function projectsList(sectionId){let ps=N.PROJECTS.filter(p=>p.section===sectionId);if(sectionId==='farm'||sectionId==='economy')ps=ps.concat(N.GOODS.filter(g=>sectionId==='farm'?g.site!=='industry':g.site==='industry').map(g=>N.projectDef('firm:'+g.id)));return '<div class="stack project-grid">'+ps.map(projectCard).join('')+'</div>'}
function projectCard(p){const s=S(),count=p.kind==='firm'?s.publicFirms[p.good]:(s.buildings[p.id]||0),available=N.available(s,p.site),pending=s.projects.filter(x=>x.id===p.id).length;let capLabel=p.kind==='power'?fmt(p.capacity)+' MW':p.kind==='firm'?fmt(p.capacity)+' t/Mo.':p.kind==='port'?fmt(p.capacity)+' t/Mo.':fmt(p.capacity)+' Kap.';
 return '<div class="card tight project"><div class="row">'+iconbox(p.kind==='power'?'bolt':p.kind==='firm'?'factory':p.kind==='health'?'health':p.kind==='education'?'education':p.kind==='water'?'droplet':'building')+'<div class="grow"><h3>'+esc(p.name)+'</h3><div class="small">'+count+' in Betrieb'+(pending?' · '+pending+' im Bau':'')+'</div></div></div><div class="project-meta"><div>Investition<strong>'+compact(p.cost)+'</strong></div><div>Kapazität<strong>'+capLabel+'</strong></div><div>Bauzeit<strong>'+p.months+' Mon.</strong></div></div><div class="small">'+siteNames[p.site]+' · '+available+' Standorte frei · '+p.jobs+' Arbeitsplätze</div><div class="project-actions">'+act('build:'+p.id,'Beauftragen','button secondary small',(s.treasury<p.cost||s.crisis||!available)?'disabled':'')+(count?act('retire:'+p.id,'Anlagen','text-btn'):'')+'</div></div>'}
function projectQueue(s,mini=false,readOnly=false){if(!s.projects.length)return '<div class="card empty">Keine laufenden Bauprojekte.</div>';return '<div class="list">'+s.projects.slice(0,mini?3:Infinity).map((p,i)=>{const d=N.projectDef(p.id);return '<div class="row"><div class="grow"><h3>'+esc(d.name)+'</h3><div class="small">Noch '+(N.projectNeedsMaterial(p)?'mind. ':'')+remainingDays(p)+'</div>'+(N.projectNeedsMaterial(p)?'<div class="small '+(!N.projectCanAdvance(p)?'warning':'')+'">'+(!N.projectCanAdvance(p)?'Wartet auf Material':'Material wird beschafft')+'</div>':'')+bar(100*(1-p.left/p.total))+'</div>'+(mini||readOnly?'':act('cancel:'+i,'Abbrechen','text-btn'))+'</div>'}).join('')+'</div>'}
function ministry(id){const s=S(),d=D(),m=minist.find(x=>x[0]===id);if(!m)return government();let html=act('government:','‹ Regierung','back')+header(m[1],m[4]);let b='';
 if(id==='energy'){const use=d.energyNeed/Math.max(1,d.power);b='<div class="card"><div class="grid">'+metricInner('Verfügbare Leistung',fmt(d.power,1)+' MW')+metricInner('Aktueller Bedarf',fmt(d.energyNeed,1)+' MW')+'</div><div style="margin-top:16px"><div class="summary-row"><h3>Auslastung</h3><strong class="'+(use>.9?'warning':'positive')+'">'+pct(use*100)+'</strong></div>'+bar(use*100,true)+'<p class="small" style="margin-top:9px">Wind und Sonne schwanken. Strommangel senkt die Produktionsleistung. Kraftwerke brauchen geeignete Standorte.</p></div></div>'+section('Strompolitik')+policyList(['energyPrice'])+section('Kraftwerke')+projectsList(id)}
 else if(id==='economy'){b='<div class="grid">'+metric('BIP pro Monat',compact(s.stats.gdp),pct(s.stats.growth)+' Veränderung','trend')+metric('Privatbetriebe',fmt(Object.values(s.firms).reduce((a,b)=>a+b,0)+s.serviceFirms),'Arbeitsplätze '+fmt(d.privateJobs),'factory')+metric('Arbeitslosigkeit',pct(d.unemployment),fmt(d.unemployed)+' Personen','brief')+metric('Preisniveau',pct(d.costOfLiving*100),'100 % = Ausgangsniveau','wallet')+'</div>'+section('Wirtschaftspolitik')+policyList(['corp','wage','subsidy'])+section('Staatliche Industrie')+projectsList(id)+section('Wirtschaftsverlauf')+'<div class="card"><div class="metric-label">Bruttoinlandsprodukt monatlich</div><div class="metric">'+compact(s.stats.gdp)+'</div>'+chart(s.history,'gdp')+'</div>'}
 else if(id==='farm'){b='<div class="card"><div class="metric-label">Nahrungsversorgung</div><div class="metric">'+pct(d.food*100)+'</div>'+bar(d.food*100)+'<p class="small" style="margin-top:9px">Die Betriebe produzieren automatisch. Fisch nur an der Küste, Holz im Wald, Stein im Gebirge und Landwirtschaft auf Ackerland.</p></div>'+section('Warenwirtschaft',act('tab:foreign:trade','Welthandel','text-btn'))+goodsTable(s,d)+section('Agrarpolitik')+policyList(['farmAid'])+section('Staatliche Produktion')+projectsList(id)}
 else if(id==='infra'){b='<div class="card">'+supplyRow('Wohnraum',d.services.housing,fmt(s.housingBase+N.cap(s,'housing'))+' Plätze')+supplyRow('Trinkwasser',d.services.water,fmt(N.cap(s,'water'))+' Einwohner Kapazität')+supplyRow('Abwasser',d.services.sewage,fmt(N.cap(s,'sewage'))+' Einwohner Kapazität')+supplyRow('Verkehr',d.services.road,fmt(N.cap(s,'road'))+' Einwohner Kapazität')+supplyRow('Digitalisierung',d.services.digital,fmt(N.cap(s,'digital'))+' Einwohner Kapazität')+row('Hafen','Monatliche Handelskapazität',fmt(N.cap(s,'port'))+' t','ship')+'</div>'+section('Bauprojekte')+projectsList(id)}
 else if(id==='education'){b='<div class="grid">'+metric('Bildungsstand',pct(s.education),'Qualifikation der Bevölkerung','education')+metric('Forschung',fmt(s.research,1)+' / 100','Technologiestufe '+s.technology,'target')+'</div><div class="card" style="margin-top:12px">'+supplyRow('Bildungsversorgung',d.services.education,'Kapazität und Finanzierung')+'</div>'+section('Bildungspolitik')+policyList(['education'])+section('Einrichtungen')+projectsList(id)}
 else if(id==='health'){b='<div class="grid">'+metric('Lebenserwartung',fmt(d.life,1)+' J.','Langfristige Gesundheit','heart')+metric('Versorgung',pct(Math.min(1,d.services.health)*100),'Medizinische Kapazität','health')+'</div>'+section('Gesundheitspolitik')+policyList(['health'])+section('Einrichtungen')+projectsList(id)}
 else if(id==='social'){b='<div class="grid">'+metric('Armutsquote',pct(d.poverty*100),'Einkommen und Lebenshaltung','people')+metric('Rentner',fmt(d.pensioners),'Renteneintritt '+s.policies.retirement,'heart')+'</div>'+section('Sozialpolitik')+policyList(['benefits','pension','family','retirement'])+section('Gesellschaft')+population(s,d)}
 else if(id==='interior'){b='<div class="grid">'+metric('Sicherheitsbelastung',fmt(d.crime,1),'Niedrig ist besser','shield')+metric('Versorgung',pct(Math.min(1,d.services.security)*100),'Sicherheitskapazität','government')+'</div>'+section('Sicherheitsfinanzierung')+policyList(['security'])+section('Einrichtungen')+projectsList(id)}
 else if(id==='environment'){b='<div class="grid">'+metric('Umweltqualität',pct(s.environment),'Langfristige Entwicklung','leaf')+metric('Emissionsbelastung',fmt(d.pollution,1),'Spielindex · niedriger ist besser','factory')+'</div><div class="card" style="margin-top:12px">'+supplyRow('Abfallwirtschaft',d.services.waste,'Recycling und Entsorgung')+supplyRow('Grünflächen',d.services.park,'Naherholung')+'</div>'+section('Umweltpolitik')+policyList(['environment'])+section('Einrichtungen')+projectsList(id)}
 else if(id==='projects'){b=section('Laufende Aufträge')+projectQueue(s)+section('Anlagen in Betrieb')+'<div class="list">'+N.PROJECTS.filter(p=>s.buildings[p.id]).map(p=>linkrow('retire:'+p.id,esc(p.name),siteNames[p.site],fmt(s.buildings[p.id])+' ×','building')).join('')+N.GOODS.filter(g=>s.publicFirms[g.id]).map(g=>linkrow('retire:firm:'+g.id,'Staatsbetrieb · '+g.name,'Produktion',fmt(s.publicFirms[g.id])+' ×','factory')).join('')+'</div>'}
 return html+b;
}
function goodsTable(s,d){return '<div class="card tight"><div class="tablewrap"><table><thead><tr><th>Ware</th><th>Produktion</th><th>Bedarf</th><th>Bilanz</th></tr></thead><tbody>'+N.GOODS.map(g=>{const net=d.production[g.id]-d.demand[g.id];return '<tr><td>'+g.icon+' '+g.name+'</td><td>'+fmt(d.production[g.id],1)+'</td><td>'+fmt(d.demand[g.id],1)+'</td><td class="'+(net>=0?'positive':'negative')+'">'+(net>=0?'+':'')+fmt(net,1)+'</td></tr>'}).join('')+'</tbody></table></div><p class="small" style="margin-top:9px">Tonnen pro Spielmonat · aktuell erwartete Produktion und Nachfrage, vor Handel.</p></div>'}
function finances(){const s=S(),debt=N.debt(s),f=s.lastFinance;let b=header('Finanzen','Haushalt, Steuern und internationale Bank.');b+='<div class="seg">'+[['budget','Haushalt'],['tax','Steuern'],['bank','Bank']].map(([k,n])=>act('finmode:'+k,n,financeMode===k?'active':'')).join('')+'</div><div style="height:14px"></div>';
 if(financeMode==='budget'){b+=act('budget-edit','Haushaltsstrategie einstellen','button full')+'<div style="height:12px"></div><div class="hero"><div class="metric-label">Verfügbares Staatsvermögen</div><div class="metric xl">'+compact(s.treasury)+'</div><div class="'+(s.balance>=0?'positive':'negative')+'">'+signed(s.balance)+' / Monat'+(world.month===0?' · Prognose':'')+'</div>'+chart(s.history,'cash',true)+'</div>'+(s.crisis?'<div class="notice negative" style="margin-top:12px">Staatsbankrott: Ausgaben werden reduziert. Der Staat bleibt spielbar; bei Überschuss und Rücklagen endet das Notprogramm.</div>':'')+'<div class="grid" style="margin-top:12px">'+metric('Einnahmen',compact(f.income),'Monatliche Hochrechnung','trend')+metric('Ausgaben',compact(f.expense),'Monatliche Hochrechnung','wallet')+metric('Staatsschulden',compact(debt),'Offene Kredite','bank')+metric('Rückstände',compact(s.arrears),s.arrears?'Offene Zahlungen':'Keine offenen Zahlungen','clock')+'</div>'+section('Haushaltsrechnung')+'<div class="card tight">'+f.rows.map(r=>'<div class="row budget-row"><div class="grow">'+esc(r.name)+'</div><div class="end mono '+(r.value>=0?'positive':'negative')+'">'+signed(r.value)+'</div></div>').join('')+'<div class="row"><strong class="grow">Monatliche Bilanz</strong><strong class="'+(f.balance>=0?'positive':'negative')+'">'+signed(f.balance)+'</strong></div></div><div class="small" style="margin-top:9px">Bauinvestitionen, Kreditaufnahmen und Umbuchungen sind einmalige Kontobewegungen, nicht laufender Haushalt.</div>'}
 else if(financeMode==='tax')b+='<div class="notice">Steuern wirken auf Einnahmen, Kaufkraft, Zufriedenheit und Unternehmensgründungen. Jede Änderung zeigt eine simulierte Monatsprognose.</div>'+section('Einkommensteuer')+policyList(['taxLow','taxMid','taxHigh'])+section('Unternehmen und Konsum')+policyList(['corp','vat','tariff']);
 else {b+='<div class="card"><div class="metric-label">Verfügbarer Kreditrahmen</div><div class="metric xl">'+compact(N.creditLimit(world,s))+'</div><div class="small">Aktueller Jahreszins: '+pct(N.loanRate(world,s)*100)+'</div><div class="finance-links" style="margin-top:16px">'+act('loan','Kredit aufnehmen','button',N.creditLimit(world,s)<10000?'disabled':'')+act('repay','Tilgen','button secondary',debt<1||s.treasury<1?'disabled':'')+'</div></div>'+section('Offene Kredite')+'<div class="card tight">'+(s.loans.length?s.loans.map(l=>row(compact(l.principal),pct(l.rate*100)+' jährlich · ca. '+Math.ceil(l.principal/Math.max(1,l.installment))+' Monate',compact(l.installment)+' / Mo.','bank')).join(''):'<div class="empty">Keine laufenden Kredite.</div>')+'</div>'+section('Rücklagen')+'<div class="card"><div class="metric-label">Bankguthaben · 2,5 % p. a.</div><div class="metric">'+compact(s.deposit)+'</div><div class="finance-links" style="margin-top:14px">'+act('deposit','Geld anlegen','button secondary',s.treasury<1?'disabled':'')+act('withdraw','Abheben','button tertiary',s.deposit<1?'disabled':'')+'</div></div><div class="notice" style="margin-top:12px">Die unabhängige Bank steht allen Staaten offen. Bei anhaltender Zahlungsunfähigkeit werden Schulden umgeschuldet und neue Staatsprojekte vorübergehend blockiert.</div>'}
 return b}
function foreign(){const s=S();let b=header('Ausland','Neun Staaten. Eine gemeinsame Wirtschaft.')+'<div class="seg">'+[['states','Staaten'],['trade','Welthandel']].map(([k,n])=>act('foreignmode:'+k,n,foreignMode===k?'active':'')).join('')+'</div><div style="height:14px"></div>';
 if(foreignMode==='states'){b+='<div class="card"><div class="metric-label">Internationale Gemeinschaft</div><div class="metric">'+fmt(world.states.reduce((a,x)=>a+x.pop,0))+'</div><div class="small">Einwohner in 9 unabhängigen Staaten</div></div>'+section('Inselstaaten')+'<div class="list">'+world.states.map(x=>'<button class="clickrow" data-action="'+(x.id?'country:'+x.id:'tab:map')+'">'+flag(x)+'<div class="grow"><h3>'+esc(x.name)+(x.id===0?' <span class="badge">Du</span>':'')+'</h3><div class="small">'+fmt(x.pop)+' Einwohner · '+compact(x.stats.gdp)+' BIP/Monat</div></div><span class="chev">›</span></button>').join('')+'</div>'+section('Handelspolitik')+policyList(['tariff'])}
 else {b+='<div class="grid">'+metric('Exporte',compact(s.tradeTotals.exports),(world.day===0&&world.month>0?'Letzter Monat':'Dieser Monat'),'ship')+metric('Importe',compact(s.tradeTotals.imports),(world.day===0&&world.month>0?'Letzter Monat':'Dieser Monat'),'box')+'</div><div class="notice" style="margin-top:12px">Unternehmen handeln selbstständig. Die folgenden Aufträge betreffen nur staatliche Reserven und wirken direkt auf den Staatshaushalt. Es gibt keinen Warentausch.</div>'+section('Handelskontor')+'<div class="trade-list">'+N.GOODS.map(g=>{const o=s.orders[g.id],p=world.prices[g.id];return '<button class="trade-card" data-action="trade:'+g.id+'"><span class="goods-icon">'+g.icon+'</span><div class="grow"><h3>'+g.name+'</h3><div class="small">'+fmt(s.reserve[g.id],1)+' t Staatsreserve · '+(o.buy?'Kauf ab < '+o.buy+' t':'kein Einkauf')+(o.sell?' · Verkauf > '+o.sell+' t':'')+'</div></div><div class="end"><strong class="mono">'+gold(p)+'</strong><div class="small">je t</div></div><span class="chev">›</span></button>'}).join('')+'</div>'+section('Handelsabschlüsse dieses Monats')+'<div class="card tight">'+(world.tradeLog.filter(t=>t.from===0||t.to===0).length?world.tradeLog.filter(t=>t.from===0||t.to===0).slice(0,8).map(t=>row(N.G[t.good].name+' · '+fmt(t.qty,1)+' t',(t.to===0?'Import aus '+world.states[t.from].name:'Export nach '+world.states[t.to].name)+(t.public?' · staatlich beteiligt':''),'<span class="'+(t.to===0?'negative':'positive')+'">'+(t.to===0?'−':'+')+compact(t.value)+'</span>','ship')).join(''):'<div class="empty">Noch keine internationalen Abschlüsse mit deinem Land.</div>')+'</div>'}
 return b}
function mapPage(){const s=world.states[mapId]||S();return header('Karte','Automatisch wachsende Inselstaaten.')+'<div class="card tight" style="margin-bottom:12px"><div class="row">'+flag(s)+'<div class="grow"><h3>'+esc(s.name)+'</h3><div class="small">'+esc(N.island(s).name)+' · '+fmt(s.pop)+' Einwohner</div></div><select class="control" id="map-country" style="width:auto;max-width:45%;font-size:13px" aria-label="Inselstaat">'+world.states.map(x=>'<option value="'+x.id+'" '+(x.id===mapId?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></div></div><div class="map-card"><canvas id="island-map" aria-label="Schematische geografische Karte von '+esc(s.name)+'"></canvas><div class="map-caption"><div><h3>'+esc(s.capital)+'</h3><div class="small">Schematische Inselkarte</div></div><div style="display:flex;gap:6px">'+act('zoom:-1',ic('minus'),'icon-btn','aria-label="Verkleinern"')+act('zoom:1',ic('plus'),'icon-btn','aria-label="Vergrößern"')+'</div></div></div><div class="map-legend"><span><i class="dot" style="--dot:#527a62"></i>Wald</span><span><i class="dot" style="--dot:#c9b979"></i>Acker</span><span><i class="dot" style="--dot:#9a9c92"></i>Gebirge</span><span><i class="dot" style="--dot:#7b94a7"></i>Gewerbe</span></div>'+section('Flächen & Standorte')+'<div class="card tight">'+Object.entries(N.island(s).sites).map(([k,n])=>{const free=N.available(s,k);return '<div class="row"><div class="grow"><h3>'+siteNames[k]+'</h3><div class="small">'+fmt(n-free)+' von '+fmt(n)+' genutzt</div>'+bar((n-free)/n*100,true)+'</div><strong>'+fmt(free)+' frei</strong></div>'}).join('')+'</div>'+section('Staatsanlagen')+'<div class="list">'+N.PROJECTS.filter(p=>s.buildings[p.id]).map(p=>row(esc(p.name),siteNames[p.site],fmt(s.buildings[p.id])+' ×','building')).join('')+'</div>'}
function drawMaps(){if(screen==='game'&&tutorialActive()){const c=$('#tutorial-map');if(c)NFMap.draw(c,S(),{mini:true,zoom:1.04})}else if(screen==='game'&&tab==='map'){const c=$('#island-map');if(c)NFMap.draw(c,world.states[mapId],{zoom:mapZoom})}else if(screen==='start'){const c=$('#welcome-map');if(c)NFMap.draw(c,{island:'coastal',pop:21000,capital:'Aurelia'},{mini:true})}else if(screen==='setup'){document.querySelectorAll('canvas[data-terrain]').forEach(c=>NFMap.draw(c,{island:c.dataset.terrain,pop:10000},{mini:true}));}}
function renderStart(){screen='start';root.innerHTML='<main class="onboarding"><div class="onboarding-header"><div class="wordmark"><span class="logo">'+ic('government')+'</span> NationFlow</div><a class="text-btn" href="../index.html">ProspektPlus ↗</a></div><div class="onboard-art"><canvas id="welcome-map" aria-hidden="true"></canvas></div><div><h1>Dein Land.<br>Deine Entscheidungen.</h1><p class="intro" style="margin-top:13px">Wähle, wofür dein Land Geld ausgibt. Spiele eine Woche und sieh, wie es deinen Einwohnern geht.</p></div>'+(world?'<div class="card"><div class="row">'+flag(S())+'<div class="grow"><h3>'+esc(S().name)+'</h3><div class="small">'+monthName()+' · '+fmt(S().pop)+' Einwohner</div></div></div>'+act('resume',world.tutorial?.status==='active'?'Tutorial fortsetzen':'Regierung fortsetzen','button full')+(!tutorialActive()?act('tutorial-start','Tutorial '+(world.tutorial?'wiederholen':'starten'),'text-btn tutorial-restart'):'')+'</div>':'')+(world?'':act('quick','Sofort spielen · Aurelia','button full'))+act(world?'new-confirm':'new',world?'Neuen Staat gründen':'Eigenen Staat gestalten','button secondary full')+(loadError?'<p class="form-error">'+esc(loadError)+'</p>':'')+'<p class="small" style="text-align:center">Lokal gespeichert · Ohne Konto · Ohne Werbung</p></main>';drawMaps()}
function palette(selected,action){return '<div class="palette">'+N.PALETTE.map(c=>'<button class="color-choice '+(selected===c?'active':'')+'" style="background:'+c+';color:'+(c==='#ffffff'||c==='#f0d26c'?'#18263e':'#fff')+'" data-action="'+action+':'+c+'" aria-label="Farbe '+c+'" aria-pressed="'+(selected===c)+'">'+(selected===c?'✓':'')+'</button>').join('')+'</div>'}
function renderSetup(){screen='setup';const f=config.flag;let body='';
 if(step===0){body='<div><h1>Gründe deinen Staat.</h1><p class="intro" style="margin-top:10px">Gib deinem Inselstaat eine Identität.</p></div><div class="card"><div class="field"><label for="state-name">Name des Landes</label><input id="state-name" autocomplete="off" maxlength="30" placeholder="z. B. Aurelia" value="'+esc(config.name)+'"></div><div class="field"><label for="capital-name">Hauptstadt</label><input id="capital-name" autocomplete="off" maxlength="30" placeholder="z. B. Port Nova" value="'+esc(config.capital)+'"></div><div class="form-error" id="setup-error"></div></div><h2>Nationalflagge</h2><div class="card"><div class="flag-preview" id="flag-preview">'+flagSvg(f)+'</div><details id="flag-editor" '+(flagEditorOpen?'open':'')+'><summary>Flagge individuell gestalten</summary><label class="small">Grundmuster</label><div class="seg" style="margin-top:8px">'+[['horizontal','Quer'],['vertical','Längs'],['diagonal','Diagonal'],['two','Zweiteilig']].map(([k,n])=>act('flag-layout:'+k,n,f.pattern===k?'active':'')).join('')+'</div>'+f.colors.slice(0,f.pattern==='two'?2:3).map((c,i)=>'<div style="margin-top:15px"><span class="small">Farbe '+(i+1)+'</span>'+palette(c,'flag-color:'+i)+'</div>').join('')+'<div style="margin-top:16px"><span class="small">Symbol</span><div class="symbol-grid">'+[['none','—','Keines'],['star','★','Stern'],['sun','☀','Sonne'],['mountain','▲','Gebirge'],['circle','●','Kreis'],['wave','≈','Wellen'],['leaf','❧','Blatt']].map(([k,i,n])=>act('flag-symbol:'+k,'<strong>'+i+'</strong>'+n,'symbol'+(f.symbol===k?' active':''))).join('')+'</div></div>'+(f.symbol==='none'?'':'<div style="margin-top:15px"><span class="small">Symbolfarbe</span>'+palette(f.symbolColor,'flag-symbolcolor')+'</div>')+'<p class="small">Nur neutrale, freigegebene Gestaltungselemente. Eigene Bildinhalte und Schriftzüge sind nicht möglich.</p></details></div>'}
 else if(step===1){body='<div><h1>Deine Insel.</h1><p class="intro" style="margin-top:10px">Jede Insel hat alle Ressourcen – die Geografie bestimmt die Vorteile.</p></div>'+N.ISLANDS.map(i=>'<button class="choice '+(config.island===i.id?'active':'')+'" data-action="island:'+i.id+'"><span class="mini-map"><canvas data-terrain="'+i.id+'" aria-hidden="true"></canvas></span><div class="grow"><h3>'+i.name+'</h3><div class="small">'+i.desc+'</div></div><span class="check">'+(config.island===i.id?'✓':'')+'</span></button>').join('')}
 else{body='<div><h1>Deine Herausforderung.</h1><p class="intro" style="margin-top:10px">Wähle die wirtschaftlichen Startbedingungen.</p></div>'+Object.entries(N.DIFFICULTY).map(([k,d])=>'<button class="choice '+(config.difficulty===k?'active':'')+'" data-action="difficulty:'+k+'"><div class="grow"><h3>'+d.name+'</h3><div class="small">'+compact(d.cash)+' Startvermögen · '+(k==='easy'?'günstigere Kredite':k==='hard'?'strengere Kredite, höhere Preisschwankungen':'ausgewogene Marktbedingungen')+'</div></div><span class="check">'+(config.difficulty===k?'✓':'')+'</span></button>').join('')+'<div class="card"><div class="row">'+flag({flag:f})+'<div class="grow"><h3>'+esc(config.name)+'</h3><div class="small">'+esc(config.capital)+'</div></div></div>'+row('Bevölkerung','',fmt(10000))+row('Staatsvermögen','',compact(N.DIFFICULTY[config.difficulty].cash))+row('Internationales Umfeld','','8 weitere Inselstaaten')+'</div><p class="small">Du beginnst mit einer funktionierenden Hauptstadt, Betrieben, Hafen, Grundversorgung und öffentlichen Einrichtungen. Es gibt keine Siegbedingung.</p>'}
 root.innerHTML='<main class="onboarding" style="justify-content:flex-start"><div class="onboarding-header"><div class="wordmark"><span class="logo">'+ic('government')+'</span> NationFlow</div>'+act('setup-cancel','Abbrechen','text-btn')+'</div><div class="stepbar">'+[0,1,2].map(i=>'<i class="'+(i<=step?'active':'')+'"></i>').join('')+'</div>'+body+'<div class="onboard-actions">'+(step>0?act('setup-back','Zurück','button tertiary'):'')+act('setup-next',step===2?'Staat gründen':'Weiter','button')+'</div></main>';drawMaps()}
function openDialog(title,body){clearTimeout(strategyTimer);dialogRevision++;strategyCache=null;if(dialog.open)dialog.close();dialog.innerHTML='<div class="dialog-body"><div class="dialog-top"><h2 id="dialog-title">'+title+'</h2>'+act('close-dialog',ic('close'),'icon-btn','aria-label="Schließen"')+'</div>'+(tutorialActive()?'<div class="tutorial-dialog-note"><small>Tutorial · Änderungen sind freiwillig</small>'+act('tutorial-skip','Tutorial überspringen','text-btn tutorial-skip')+'</div>':'')+body+'</div>';dialog.showModal();modalOpen=true;const label=$('#save-label');if(label)label.textContent='Entscheidung · pausiert'}
function closeDialog(){clearTimeout(strategyTimer);dialogRevision++;strategyCache=null;if(dialog.open)dialog.close();modalOpen=false;last=performance.now();const label=$('#save-label');if(label&&world)label.textContent=world.speed?'Zeit läuft':'Pausiert'}
dialog.addEventListener('close',()=>{if(!dialog.open){modalOpen=false;last=performance.now();const label=$('#save-label');if(label&&world)label.textContent=world.speed?'Zeit läuft':'Pausiert'}});dialog.addEventListener('cancel',()=>{modalOpen=false;last=performance.now()});dialog.addEventListener('click',e=>{if(e.target===dialog)closeDialog()});
function policyDialog(k){const s=S(),p=N.POLICIES[k];if(!p)return;const value=s.policies[k];openDialog(esc(p.name),'<p class="help-text">'+esc(p.desc)+'</p><div class="card" style="box-shadow:none;background:var(--panel2)"><div class="metric-label">Neuer Wert</div><div class="metric xl" id="policy-value">'+fmt(value)+p.unit+'</div><input id="policy-range" type="range" min="'+p.min+'" max="'+p.max+'" step="'+p.step+'" value="'+value+'" aria-label="'+esc(p.name)+'"><div class="summary-row small"><span>'+p.min+p.unit+'</span><span>Aktuell '+value+p.unit+'</span><span>'+p.max+p.unit+'</span></div></div><div id="policy-preview"></div><p class="small">Prognose für den nächsten Monat bei sonst unveränderten Entscheidungen; keine Garantie für den weiteren Verlauf.</p>'+act('policy-save:'+k,'Änderung übernehmen','button full'));const slider=$('#policy-range');slider.oninput=()=>forecast(k,+slider.value);forecast(k,value)}
function forecast(k,value){const p=N.POLICIES[k],a=JSON.parse(JSON.stringify(world)),b=JSON.parse(JSON.stringify(world));N.setPolicy(b.states[0],k,value);N.tick(a);N.tick(b);const s=a.states[0],t=b.states[0];$('#policy-value').textContent=fmt(value)+p.unit;const diff=[['Haushaltsbilanz',t.balance-s.balance,'g'],['Zufriedenheit',t.wellbeing-s.wellbeing,'p'],['Arbeitslosigkeit',t.stats.unemployment-s.stats.unemployment,'p'],['Armutsquote',(t.stats.poverty-s.stats.poverty)*100,'p'],['Umweltqualität',t.environment-s.environment,'p'],['Bildungsstand',t.education-s.education,'p'],['Stromverbrauch / Bedarf',t.stats.energyNeed-s.stats.energyNeed,'m'],['Warenproduktion',Object.values(t.stats.production).reduce((a,b)=>a+b,0)-Object.values(s.stats.production).reduce((a,b)=>a+b,0),'t']];$('#policy-preview').innerHTML='<h3>Prognose · Veränderung gegenüber unverändert</h3><div>'+diff.filter((r,i)=>i===0||i===1||Math.abs(r[1])>.015).slice(0,6).map(([n,v,u])=>row(n,'','<strong class="'+(v>0?(n==='Arbeitslosigkeit'||n==='Armutsquote'?'negative':'positive'):v<0?(n==='Arbeitslosigkeit'||n==='Armutsquote'?'positive':'negative'):'muted')+'">'+(u==='g'?signed(v):(v>0?'+':'')+fmt(v,u==='p'?2:1)+(u==='p'?' Pkt.':u==='m'?' MW':' t'))+'</strong>')).join('')+'</div>'}
function buildDialog(id){const s=S(),p=N.projectDef(id);if(!p)return;const q=N.constructionQuote(s,p),err=simpleProjectError(p);
 openDialog(esc(p.name),'<div class="card" style="box-shadow:none;background:var(--panel2)"><div class="metric-label">Maximaler Gesamtpreis</div><div class="metric xl">'+compact(q.total)+'</div><div class="small">Inklusive Materialbudget; nicht benötigtes Gold wird zurückgezahlt.</div></div>'+row('Bauzeit','Bei ausreichendem Material',(p.months*N.DAYS)+' Tage','clock')+row('Standort',N.available(s,p.site)+' verfügbar',siteNames[p.site],'map')+row('Baustoffbedarf','Automatische Beschaffung',q.required.wood+' t Holz / '+q.required.stone+' t Stein','box')+row('Laufender Betrieb','Personal und Anlagen',compact(p.upkeep+p.jobs*1450)+'/Mo.','wallet')+row('Zusätzliche Stellen','Automatisch besetzt',fmt(p.jobs),'people')+(err?'<div class="notice warning">'+err+'</div>':'<p class="small">Materialengpässe können die Fertigstellung verzögern.</p>')+act('build-confirm:'+id,'Projekt genehmigen','button full',err?'disabled':''))}
function loanDialog(){const s=S(),max=N.creditLimit(world,s);openDialog('Kredit aufnehmen','<div class="card" style="background:var(--panel2);box-shadow:none"><div class="metric-label">Verfügbarer Rahmen</div><div class="metric">'+compact(max)+'</div></div><div class="field"><label for="loan-amount">Kreditbetrag (G)</label><input id="loan-amount" type="number" min="10000" max="'+max+'" step="10000" value="'+Math.min(max,500000)+'" inputmode="numeric"></div><div class="field"><label for="loan-term">Laufzeit</label><select id="loan-term"><option value="12">12 Monate</option><option value="24" selected>24 Monate</option><option value="60">60 Monate</option></select></div><div id="loan-preview"></div>'+act('loan-confirm','Kredit aufnehmen','button full'));const render=()=>{let a=Number($('#loan-amount').value),term=Number($('#loan-term').value),rate=N.loanRate(world,s);$('#loan-preview').innerHTML=row('Jahreszins','Fest für diesen Kredit',pct(rate*100))+row('Erste Monatsrate','Tilgung und Anfangszins',compact(a/term+a*rate/12))+row('Geschätzte Gesamtzinsen','Sinken bei laufender Tilgung',compact(a*rate/12*(term+1)/2))};$('#loan-amount').oninput=render;$('#loan-term').onchange=render;render()}
function moneyDialog(kind){const s=S(),max=kind==='repay'?Math.min(N.debt(s),s.treasury):kind==='deposit'?s.treasury:s.deposit;openDialog(kind==='repay'?'Kredit tilgen':kind==='deposit'?'Geld anlegen':'Geld abheben','<div class="metric-label">Verfügbar: '+gold(max)+'</div><div class="field"><label for="money-amount">Betrag (G)</label><input id="money-amount" type="number" min="1" max="'+Math.floor(max)+'" value="'+Math.floor(Math.min(max,250000))+'" inputmode="numeric"></div>'+act('money-confirm:'+kind,'Bestätigen','button full'))}
function tradeDialog(k){const s=S(),g=N.G[k],o=s.orders[k];if(!g)return;const m=world.market[k]||{};openDialog(g.icon+' '+g.name,'<div class="grid">'+metricInner('Staatsreserve',fmt(s.reserve[k],1)+' t')+metricInner('Marktpreis',gold(world.prices[k])+'/t')+metricInner('Privater Bestand',fmt(s.stock[k],1)+' t')+metricInner('Bedarf je Monat',fmt(D().demand[k],1)+' t')+'</div><div class="notice">Aufträge werden täglich am Weltmarkt abgeglichen. Der Einkauf benötigt Geld und einen Anbieter. Der Verkauf erfolgt nur bei Nachfrage. Staatsreserven werden bei privatem Warenmangel auch im Inland veräußert.</div><div class="inline-fields"><div class="field"><label for="trade-buy">Kauf unter (t)</label><input id="trade-buy" type="number" min="0" max="1000000" value="'+o.buy+'" inputmode="numeric"></div><div class="field"><label for="trade-sell">Verkauf über (t)</label><input id="trade-sell" type="number" min="0" max="1000000" value="'+o.sell+'" inputmode="numeric"></div></div><p class="small">0 deaktiviert die jeweilige Handelsregel. Kaufgrenze muss unter Verkaufsgrenze liegen.</p>'+row(world.day===0&&world.month>0?'Weltmarkt im letzten Monat':'Weltmarkt in diesem Monat','Gehandelte Menge',fmt(m.volume||0,1)+' t')+act('trade-save:'+k,'Handelsauftrag sichern','button full'))}
function countryDialog(id){simpleCountry(id)}
function settings(){const s=S();openDialog('Spielmenü','<div class="row">'+flag(s)+'<div class="grow"><h3>'+esc(s.name)+'</h3><small>'+monthName()+' · '+(saveError?'Speicherproblem':'Lokal gespeichert')+'</small></div></div><div class="notice">Dein Spiel wird automatisch gespeichert. Außerhalb des Spiels, bei geöffneten Entscheidungsfenstern und während einer Pause steht die Zeit still.</div>'+act('mode:'+(simpleMode()?'detail':'simple'),simpleMode()?'Detailansicht (optional)':'Einfache Ansicht öffnen','button tertiary full')+act('tutorial-start','Tutorial wiederholen','button secondary full')+act('home-screen','Zum Startbildschirm','button tertiary full')+'<a class="button tertiary full" href="../index.html">Zurück zu ProspektPlus</a>'+act('new-confirm','Neues Spiel starten','button danger full'))}
function confirm(title,desc,action,label){openDialog(title,'<p class="help-text">'+desc+'</p><div class="dialog-actions">'+act('close-dialog','Abbrechen','button tertiary')+act(action,label,'button')+'</div>')}
function handleAction(a){const [op,...arr]=a.split(':'),k=arr.join(':');const s=world?.states[0];switch(op){
 case 'quick':if(!world)startIsland({});break;
 case 'choose-course':chooseCourse();break;
 case 'custom-plan':budgetDialog();break;
 case 'course':budgetDialog();break;
 case 'goals':openDialog('Deine Erfolge',milestones().map(([name,v,target,unit],i)=>row(name,world.achievements?.[i]||fmt(Math.floor(v))+' / '+fmt(target)+unit,world.achievements?.[i]?'✓':'','trend')).join('')+'<p class="small">Erreichte Ziele bleiben erhalten. Du kannst danach frei weiterspielen.</p>');break;
 case 'week':playWeek();break;
 case 'tutorial-start':if(world){closeDialog();setMode('simple');prepareTutorial(true);screen='game';tab='home';sub='';save();shell();window.scrollTo(0,0)}break;
 case 'tutorial-skip':tutorialLeave('skipped');break;
 case 'tutorial-next':if(tutorialActive()){if(world.tutorial.step>=TUTORIAL_STEPS-1)tutorialLeave('done');else{world.tutorial.step++;save();renderMain();window.scrollTo(0,0)}}break;
 case 'tutorial-back':if(tutorialActive()){world.tutorial.step=Math.max(0,world.tutorial.step-1);save();renderMain();window.scrollTo(0,0)}break;
 case 'tutorial-day':tutorialDay();break;
 case 'new':flagEditorOpen=false;config={name:'',capital:'',flag:N.safeFlag(N.DEFAULT_FLAG),island:'plains',difficulty:'normal'};step=0;renderSetup();window.scrollTo(0,0);break;
 case 'new-confirm':confirm('Neuen Staat gründen?','Der bisherige Spielstand bleibt bis zur endgültigen Staatsgründung erhalten. Danach wird er durch das neue Spiel ersetzt.','new-start','Weiter');break;
 case 'new-start':closeDialog();if(world){world.speed=0;save()}handleAction('new');break;
 case 'setup-cancel':renderStart();break;
 case 'setup-back':step=Math.max(0,step-1);renderSetup();window.scrollTo(0,0);break;
 case 'setup-next':if(step===0){if(!N.validName(config.name)||!N.validName(config.capital)||!N.flagAllowed(config.flag)){const el=$('#setup-error');if(el)el.textContent='Bitte zulässige Namen (2–30 Buchstaben) und Flagge wählen.';notify('Bitte prüfe Namen und Flagge.');return}if(['Nordland','Westhaven','Solaria','Montara','Valoria','Oceania','Verdania','Eastport'].some(n=>n.toLowerCase()===config.name.trim().toLowerCase())){$('#setup-error').textContent='Dieser Name ist bereits vergeben.';return}step++;renderSetup();window.scrollTo(0,0)}else if(step===1){step++;renderSetup();window.scrollTo(0,0)}else{try{startIsland(config)}catch(e){notify(e.message)}}break;
 case 'flag-layout':flagEditorOpen=true;config.flag.pattern=k;renderSetup();break;
 case 'flag-color':flagEditorOpen=true;config.flag.colors[+arr[0]]=arr[1];renderSetup();break;
 case 'flag-symbol':flagEditorOpen=true;config.flag.symbol=k;renderSetup();break;
 case 'flag-symbolcolor':flagEditorOpen=true;config.flag.symbolColor=k;renderSetup();break;
 case 'island':config.island=k;renderSetup();break;
 case 'difficulty':config.difficulty=k;renderSetup();break;
 case 'resume':{const migrated=N.enableAdaptive(world);screen='game';prepareTutorial();world.speed=0;progress=0;last=performance.now();tab=migrated&&!tutorialActive()&&simpleMode()?'government':'home';sub=tab==='government'?'budget':'';save();shell();window.scrollTo(0,0);if(migrated&&!tutorialActive())notify('Neu: Deine Haushaltsstrategie wurde auf Bedarf umgestellt. Die Zeit ist pausiert.');break;}
 case 'tab':if(arr[1]==='trade')foreignMode='trade';go(arr[0]);break;
 case 'government':go('government',k);break;
 case 'budget-edit':budgetDialog(arr[0]||'',arr.length>1?+arr[1]:null);break;
 case 'budget-preview':budgetPreview();break;
 case 'budget-stage':if(N.FUNDING_STAGES.includes(+arr[1])&&adaptiveAreas().some(x=>x.id===arr[0])){budgetDraft[arr[0]]=+arr[1];refreshBudgetDraft()}break;
 case 'budget-preset':if(N.FUNDING_STAGES.includes(+k)){for(const area of adaptiveAreas())budgetDraft[area.id]=+k;refreshBudgetDraft()}break;
 case 'budget-surplus':if(['cash','save','repay'].includes(k)){budgetOptions.surplusMode=k;refreshBudgetDraft()}break;
 case 'budget-pause':budgetOptions.pauseImportant=!budgetOptions.pauseImportant;refreshBudgetDraft();break;
 case 'budget-save':if(N.setAdaptive(world,budgetDraft,budgetOptions.surplusMode,budgetOptions.pauseImportant)){const first=world.firstChoice;world.firstChoice=false;delete world.course;closeDialog();if(first&&simpleMode()){go('home');update(true);break}if(simpleMode())go('government','budget');update();notify('Strategie übernommen. Die Verwaltung passt die Ausgaben automatisch an.')}break;
 case 'adaptive-project':adaptiveProjectDialog(k);break;
 case 'adaptive-build':{const err=N.adaptiveBuild(world,k,true);if(err)notify(err);else{closeDialog();update();notify('Bauauftrag erteilt.')}}break;
 case 'adaptive-report':adaptiveReport();break;
 case 'mode':{const running=world.speed;closeDialog();setMode(k==='detail'?'detail':'simple');world.speed=running;last=performance.now();update(true);window.scrollTo(0,0);notify(simpleMode()?'Einfache Ansicht · Warenhandel automatisch.':'Detailansicht · staatliche Handelsaufträge manuell.');break;}
 
 case 'employment':employmentDialog();break;
 case 'insight':insightDialog(k);break;
 case 'strategy-tip':if(strategyMeta[arr[0]])strategyDialog(arr[0],+arr[1]);break;
 case 'employment-energy':budgetDialog('energy');break;
 case 'simple-tax':simpleTaxDialog();break;
 case 'simple-tax-save':commitStrategy('income',+$('#simple-tax-range').value);break;
 case 'strategy':strategyDialog(k);break;
 case 'strategy-save':if(strategyMeta[k])commitStrategy(k,+$('#strategy-range').value);break;
 case 'simple-build':simpleBuildDialog(k);break;
 case 'simple-country':simpleCountry(+k);break;
 case 'world-compare':comparisonDialog();break;
 case 'partnership':partnershipDialog(+k);break;
 case 'simple-loan':simpleLoanDialog();break;
 case 'simple-loan-confirm':{const amount=+$('#simple-loan-amount').value,e=N.borrow(world,s,amount,24);if(e)notify(e);else{closeDialog();update();notify('Kredit ausgezahlt.')}break;}
 case 'speed':if(tutorialActive())break;if(world.firstChoice&&+k){world.firstChoice=false;notify('Zeit läuft mit der aktuellen Haushaltsstrategie.');renderMain()}world.speed=[0,1,3,8].includes(Number(k))?Number(k):1;last=performance.now();save();document.querySelectorAll('.speed button').forEach(b=>{const active=b.dataset.action===a;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)});$('#save-label').textContent=world.speed?'Zeit läuft':'Pausiert';break;
 case 'finmode':financeMode=k;renderMain();break;
 case 'foreignmode':foreignMode=k;renderMain();break;
 case 'settings':settings();break;
 case 'close-dialog':closeDialog();break;
 case 'notifications':openDialog('Meldungen','<div>'+ (s.events.length?s.events.map(e=>row(esc(e.message),gameDate(e.month,e.day||0),'',e.type==='warn'?'alert':e.type==='good'?'check':'info')).join(''):'<div class="empty">Keine neuen Meldungen.</div>')+'</div>');break;
 case 'policy':policyDialog(k);break;
 case 'policy-save':if(N.setPolicy(s,k,+$('#policy-range').value)){closeDialog();update();notify('Entscheidung übernommen. Wirkt ab dem nächsten Spieltag.')}break;
 case 'build':buildDialog(k);break;
 case 'build-confirm':{if(simpleMode()){const p=N.projectDef(k);if(p)budgetDialog(N.budgetAreaFor(p.kind));break;}const err=N.build(world,s,k);if(err)notify(err);else{closeDialog();update();notify('Bauprojekt genehmigt.')}}break;
 case 'cancel':confirm('Bauprojekt abbrechen?','Du erhältst 60 % der noch nicht verbauten Projektkosten sowie ungenutztes Materialbudget zurück.','cancel-confirm:'+k,'Projekt abbrechen');break;
 case 'cancel-confirm':if(N.cancelProject(s,+k)){closeDialog();update();notify('Projekt abgebrochen.')}break;
 case 'retire':{const p=N.projectDef(k);if(!p)return;openDialog(esc(p.name),row('Anzahl in Betrieb','',fmt(p.kind==='firm'?s.publicFirms[p.good]:s.buildings[p.id]))+row('Veräußerungserlös','17 % der Baukosten',compact(p.cost*.17))+ '<div class="notice warning">Der Verkauf einer Anlage verringert Kapazität und Arbeitsplätze sofort. Standort wird frei.</div>'+act('retire-confirm:'+k,'Eine Anlage veräußern','button danger full'))}break;
 case 'retire-confirm':{const err=N.retire(world,s,k);if(err)notify(err);else{closeDialog();update();notify('Anlage veräußert.')}}break;
 case 'loan':loanDialog();break;
 case 'loan-confirm':{let e=N.borrow(world,s,+$('#loan-amount').value,+$('#loan-term').value);if(e)notify(e);else{closeDialog();update();notify('Kredit ausgezahlt.')}}break;
 case 'repay':case 'deposit':case 'withdraw':moneyDialog(op);break;
 case 'money-confirm':{const v=+$('#money-amount').value;if(!(v>0)){notify('Bitte einen positiven Betrag eingeben.');return}let e=k==='repay'?N.repay(s,v):N.deposit(s,k==='withdraw'?-v:v);if(e)notify(e);else{closeDialog();update();notify('Buchung abgeschlossen.')}}break;
 case 'trade':tradeDialog(k);break;
 case 'trade-save':{const b=Math.round(+$('#trade-buy').value),v=Math.round(+$('#trade-sell').value);if(!Number.isFinite(b)||!Number.isFinite(v)||b<0||v<0||b>1000000||v>1000000||(v>0&&b>=v)){notify('Ungültige Grenzwerte. Kauf muss unter Verkauf liegen.');return}s.orders[k]={buy:Math.round(b),sell:Math.round(v)};closeDialog();update();notify('Handelsauftrag gespeichert.')}break;
 case 'country':countryDialog(+k);break;
 case 'diplomacy':{let err=N.agreement(world,s,+arr[0],arr[1]);if(err)notify(err);else{closeDialog();update();notify(arr[1]==='decline'?'Angebot abgelehnt.':'Handelsbeziehung aktualisiert.');simpleCountry(+arr[0]);}}break;
 case 'country-map':mapId=+k;mapZoom=1;closeDialog();go('map');break;
 case 'zoom':mapZoom=cl(mapZoom+Number(k)*.15,.75,1.6);drawMaps();break;
 case 'save-now':save();notify(saveError||'Spielstand gespeichert.');break;
 case 'home-screen':world.speed=0;save();closeDialog();renderStart();window.scrollTo(0,0);break;
 }}
root.addEventListener('pointerdown',()=>{pressing=true});window.addEventListener('pointerup',()=>{pressing=false;if(renderPending){renderPending=false;setTimeout(()=>{if(!modalOpen&&!pressing&&screen==='game')renderMain()},50)}});window.addEventListener('pointercancel',()=>{pressing=false;renderPending=false});
root.addEventListener('input',e=>{if(e.target.id==='state-name')config.name=e.target.value;if(e.target.id==='capital-name')config.capital=e.target.value});
let budgetTouch=null,budgetSwipe=false;
document.addEventListener('pointerdown',e=>{if(e.target.closest?.('.nf-stage')){budgetTouch={x:e.clientX,y:e.clientY};budgetSwipe=false;}else{budgetTouch=null;budgetSwipe=false;}});
document.addEventListener('pointermove',e=>{if(budgetTouch&&Math.hypot(e.clientX-budgetTouch.x,e.clientY-budgetTouch.y)>9)budgetSwipe=true;});
document.addEventListener('pointercancel',()=>{if(budgetTouch)budgetSwipe=true;});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b||b.disabled)return;if(b.classList.contains('nf-stage')&&budgetSwipe&&e.detail!==0){budgetTouch=null;budgetSwipe=false;e.preventDefault();return;}budgetTouch=null;e.preventDefault();try{handleAction(b.dataset.action)}catch(err){console.error(err);notify('Diese Aktion konnte nicht abgeschlossen werden.')}});
root.addEventListener('change',e=>{if(e.target.id==='map-country'){mapId=+e.target.value;mapZoom=1;renderMain()}});
window.addEventListener('resize',()=>{clearTimeout(window.nfResize);window.nfResize=setTimeout(drawMaps,100)});
window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden){pressing=false;renderPending=false;save()}});
function frame(now){
 const delta=Math.max(0,Math.min(250,now-last));last=now;
 if(world&&screen==='game'&&!tutorialActive()&&!modalOpen&&!document.hidden&&world.speed>0){
   progress+=delta*world.speed/DAY_MS;let changed=false;
   while(progress>=1-1e-9){progress=Math.max(0,progress-1);N.advanceDay(world);recordGoals();changed=true;const a=S().budget.adaptive;if(a?.pauseImportant){const q=N.adaptiveRecommendations(world).projects.find(q=>q.approval&&!q.reason);if(!q)delete a.lastPaused;else if(a.lastPaused!==q.id){a.lastPaused=q.id;world.speed=0;progress=0;shell();notify('Großprojekt zur Genehmigung: '+N.projectDef(q.id).name);break;}}}
   if(changed){save();const date=$('#date-label');if(date)date.textContent=gameDate();if(!pressing)renderMain();else renderPending=true;}
   const p=$('#month-progress');if(p)p.style.width=Math.min(100,((world.day||0)+progress)/N.DAYS*100)+'%';
 }
 requestAnimationFrame(frame);
}

renderStart();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('../sw.js',{updateViaCache:'none'}).catch(()=>{});

