/* Tutorial/controller regression test in a minimal DOM harness. No dependencies. */
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const N=require('./engine.js'),source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8'),key='prospektplus:nationflow:v1';
function harness(saved){
 const nodes=new Map(),timers=new Map(),events={};let nextTimer=0;const storage=saved?{[key]:JSON.stringify(saved)}:{};
 function el(id){if(nodes.has(id))return nodes.get(id);const e={id,innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},insertAdjacentHTML(){},open:false,close(){this.open=false},showModal(){this.open=true}};nodes.set(id,e);return e}
 const document={createElement:tag=>el(tag),head:{append(){}},hidden:false,querySelector:el,querySelectorAll:()=>[],addEventListener(type,fn){(events[type]??=[]).push(fn)}};
 const context={NF:N,NFMap:{draw(){}},document,window:{addEventListener(){},scrollTo(){}},navigator:{},location:{protocol:'http:'},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(fn,delay){const id=++nextTimer;if(delay<1000)timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)},console};
 vm.createContext(context);vm.runInContext(source,context);return {emit:(type,event)=>{for(const fn of events[type]||[])fn(event)},run:x=>vm.runInContext(x,context),el,read:()=>JSON.parse(storage[key]),flush:()=>{const pending=[...timers.values()];timers.clear();for(const f of pending)f();}};
}
function click(h,action){h.run('handleAction('+JSON.stringify(action)+')')}
function fresh(){
 const h=harness();h.run("handleAction('new');config.name='Testland';config.capital='Testhafen';handleAction('setup-next');handleAction('setup-next');handleAction('setup-next')");
 assert.equal(h.read().tutorial.status,'skipped');assert.equal(h.read().firstChoice,true);assert.equal(h.read().speed,0);click(h,'tutorial-start');
 assert.equal(h.read().tutorial.status,'active');assert.equal(h.read().tutorial.step,0);assert(h.el('#main').innerHTML.includes('Willkommen in Testland'));return h;
}
let h=fresh(),initial=h.read();
assert.equal(initial.viewMode,'simple');assert.equal(initial.autoProcurement,true);
assert(!h.el('#app').innerHTML.includes('Hauptnavigation'));
assert(h.el('#app').innerHTML.includes('Tutorial überspringen'));
click(h,'speed:8');h.run('frame(100000)');assert.equal(h.run('world.day'),0);assert.equal(h.run('world.speed'),0);
click(h,'tutorial-next');assert.equal(h.read().tutorial.step,1);assert(h.el('#main').innerHTML.includes('keine Rohstoffe'));
const restored=harness(h.read());click(restored,'resume');assert.equal(restored.run('world.tutorial.step'),1);
click(restored,'tutorial-next');click(restored,'tutorial-day');assert.equal(restored.read().day,1);click(restored,'tutorial-day');assert.equal(restored.read().day,1);
click(restored,'tutorial-next');assert.equal(restored.read().tutorial.status,'done');assert(restored.el('#main').innerHTML.includes('Staatskasse'));assert.equal(restored.read().speed,1);
assert(!restored.el('#app').innerHTML.includes('Nächster Monat'));assert(restored.el('#app').innerHTML.includes('Normale Geschwindigkeit'));
assert(!restored.el('#main').innerHTML.includes('Empfehlung'));
const done=restored.read();click(restored,'settings');assert(restored.el('#dialog').innerHTML.includes('Tutorial wiederholen'));click(restored,'tutorial-start');assert.equal(restored.read().day,done.day);assert.equal(restored.read().states[0].treasury,done.states[0].treasury);click(restored,'tutorial-skip');
for(let step=0;step<3;step++){
 const a=fresh();for(let i=0;i<step;i++)click(a,'tutorial-next');const before=a.read();
 click(a,'tutorial-skip');assert.equal(a.read().tutorial.status,'skipped');assert.equal(a.read().day,before.day);assert.equal(a.read().states[0].treasury,before.states[0].treasury);
 const resumed=harness(a.read());click(resumed,'resume');assert(!resumed.run('tutorialActive()'));
}
const legacy=N.createWorld({seed:42});N.tick(legacy);delete legacy.day;legacy.tutorial={status:'active',step:4,result:null};const old=harness(legacy);click(old,'resume');assert(old.run('tutorialActive()'));assert.equal(old.run('world.tutorial.step'),0);assert.equal(old.run('world.month'),1);assert.equal(old.run('world.states[0].treasury'),legacy.states[0].treasury);click(old,'tutorial-skip');
assert.equal(old.read().viewMode,'simple');assert.equal(old.read().autoProcurement,true);assert.equal(old.read().speed,1);
const timeOf=h=>h.run('world.month*NF.DAYS+(world.day||0)');
const frames=(h,count=5)=>h.run('for(let i=0;i<'+count+';i++)frame(last+250)');
const date0=timeOf(old),cash0=old.read().states[0].treasury;frames(old);assert.equal(timeOf(old),date0+1);assert.notEqual(old.read().states[0].treasury,cash0);
click(old,'speed:0');const paused=timeOf(old);frames(old,15);assert.equal(timeOf(old),paused);
click(old,'speed:1');old.run('document.hidden=true');frames(old,20);assert.equal(timeOf(old),paused);old.run('document.hidden=false');frames(old);assert.equal(timeOf(old),paused+1);
click(old,'speed:3');const threeStart=timeOf(old);frames(old);assert.equal(timeOf(old),threeStart+3);
click(old,'speed:8');const speedStart=timeOf(old);frames(old);assert.equal(timeOf(old),speedStart+8);click(old,'speed:0');
click(old,'tab:home');assert(old.el('#main').innerHTML.includes('Arbeitslosigkeit'));click(old,'employment');assert(old.el('#dialog').innerHTML.includes('Arbeitsmarkt'));old.flush();assert(old.el('#insight-advice').innerHTML.includes('Passende Maßnahmen'));click(old,'strategy:corp');assert(old.el('#strategy-preview').innerHTML.includes('Private Arbeitsplätze'));assert(old.el('#strategy-preview').innerHTML.includes('Arbeitslosenquote'));assert(old.el('#strategy-preview').innerHTML.includes('2 Spielmonaten'));click(old,'close-dialog');
click(old,'tab:government');assert(old.el('#main').innerHTML.includes('Haushaltsstrategie einstellen'));click(old,'government:policy');assert(old.el('#main').innerHTML.includes('Unternehmenssteuer'));assert(old.el('#main').innerHTML.includes('Sozialleistungen'));
const before=old.read().states[0].policies.corp;click(old,'strategy:corp');assert(old.el('#strategy-preview').innerHTML.includes('Wirtschaftsklima'));click(old,'speed:1');let dialogDay=timeOf(old);frames(old,15);assert.equal(timeOf(old),dialogDay);old.el('#strategy-range').value=String(before-5);click(old,'strategy-save:corp');assert.equal(old.read().states[0].policies.corp,before-5);assert(old.read().lastDecision.climate>0);assert(old.el('#main').innerHTML.includes('Letzte Entscheidung'));click(old,'speed:0');
click(old,'strategy:social');old.el('#strategy-range').value='150';click(old,'strategy-save:social');assert(old.read().states[0].policies.pension>250);
click(old,'government:budget');assert(old.el('#main').innerHTML.includes('Infrastruktur'));assert(!old.el('#main').innerHTML.includes('simple-build:'));
const previousBudget=JSON.stringify(old.read().states[0].budget.adaptive.stages),pre=old.read().states[0].treasury;
click(old,'budget-edit:energy');
const infra=old.run('budgetDraft.infra');
// Simulate dragging across a funding button, then a genuine tap.
const stageButton={dataset:{action:'budget-stage:energy:150'},classList:{contains:x=>x==='nf-stage'}};
const pointer=(x,y)=>({target:{closest:()=>stageButton},clientX:x,clientY:y,detail:1,preventDefault(){}});
old.emit('pointerdown',pointer(10,10));old.emit('pointermove',pointer(10,80));old.emit('click',pointer(10,80));
assert.equal(old.run('budgetDraft.energy'),100);
old.emit('pointerdown',pointer(10,10));old.emit('click',pointer(10,10));
assert.equal(old.run('budgetDraft.energy'),150);
assert.equal(old.run('budgetDraft.infra'),infra);
assert(old.el('#adaptive-budget-content').innerHTML.includes('Bedarf bei 100 %'));
assert(!old.el('#adaptive-budget-content').innerHTML.includes('type="range"'));
assert.equal(JSON.stringify(old.read().states[0].budget.adaptive.stages),previousBudget);
click(old,'budget-preview');old.flush();assert(old.el('#budget-forecast').innerHTML.includes('Prognose in 6 Spielmonaten'));
click(old,'budget-save');assert.equal(old.read().states[0].budget.adaptive.stages.energy,150);assert.equal(old.read().states[0].treasury,pre);
click(old,'tab:finance');assert(old.el('#main').innerHTML.includes('Einkommensteuer'));assert(!old.el('#main').innerHTML.includes('Mehrwertsteuer'));
const oldTax=old.read().states[0].policies;click(old,'simple-tax');old.el('#simple-tax-range').value=String(oldTax.taxMid+3);click(old,'simple-tax-save');for(const k of ['taxLow','taxMid','taxHigh'])assert.equal(old.read().states[0].policies[k],oldTax[k]+3);
click(old,'tab:foreign');assert(old.el('#main').innerHTML.includes('Automatischer Handel'));assert(!old.el('#main').innerHTML.includes('Handelskontor'));assert(!old.el('#main').innerHTML.includes('Importzoll'));assert(old.el('#main').innerHTML.includes('Handelsbilanz'));
click(old,'mode:detail');assert.equal(old.read().autoProcurement,false);click(old,'tab:foreign');click(old,'foreignmode:trade');assert(old.el('#main').innerHTML.includes('Handelskontor'));click(old,'mode:simple');assert.equal(old.read().autoProcurement,true);
const resumed=harness(old.read());frames(resumed,20);assert.equal(timeOf(resumed),timeOf(old),'no time on start screen');click(resumed,'resume');assert.equal(resumed.read().viewMode,'simple');assert.equal(timeOf(resumed),timeOf(old),'no offline progress on resume');
console.log('PASS: tutorial, live daily clock, pause, multiple speeds, hidden and modal pause, no offline progress, policy preview and implementation, construction, automation, save migration.');
// Automatic infrastructure orders can start from an empty warehouse, with
// real material procurement rather than a manual build button.
{
 const w=N.createWorld({seed:71});w.viewMode='simple';w.autoProcurement=true;w.tutorial={status:'done'};
 const s=w.states[0];s.stock.wood=s.stock.stone=s.reserve.wood=s.reserve.stone=0;s.buildings.water=0;
 const h=harness(w);click(h,'resume');assert.equal(h.read().speed,0);assert(h.el('#main').innerHTML.includes('Haushaltsstrategie einstellen'));
 click(h,'budget-edit:infra');
 for(const k of ['energy','society','economy'])click(h,'budget-stage:'+k+':0');
 click(h,'budget-stage:infra:150');click(h,'budget-save');
 assert.equal(h.read().states[0].budget.adaptive.stages.infra,150);
 click(h,'speed:1');frames(h,155);click(h,'speed:0');
 assert(h.read().states[0].projects.some(p=>p.id==='water'&&p.budgetArea==='infra'));
 click(h,'government:budget');assert(h.el('#main').innerHTML.includes('Wasserwerk'));
 assert(!h.el('#main').innerHTML.includes('build-confirm:'));
 click(h,'mode:detail');click(h,'mode:simple');assert(h.read().states[0].projects.some(p=>p.id==='water'));
 console.log('PASS: automatic construction with empty material stocks, paused budget migration, and existing save.');
}

// All four cards open distinct, calculated advice; the recommended action
// preselects the exact tested slider value but does not apply it on its own.
{
 const w=N.createWorld({seed:77});w.viewMode='simple';w.autoProcurement=true;w.tutorial={status:'done'};
 const h=harness(w);click(h,'resume');click(h,'speed:0');click(h,'tab:home');
 for(const [key,title] of [['population','Einwohner'],['happiness','Zufriedenheit'],['employment','Arbeitsmarkt'],['climate','Wirtschaftsklima']]){
  assert(h.el('#main').innerHTML.includes('data-action="insight:'+key+'"'));
  const original=JSON.stringify(h.read());click(h,'insight:'+key);h.flush();
  assert(h.el('#dialog').innerHTML.includes(title));assert(h.el('#insight-advice').innerHTML.includes('In 2 Monaten ohne neue Entscheidung'));
  assert(h.el('#insight-advice').innerHTML.includes('Passende Maßnahmen'));assert.equal(JSON.stringify(h.read()),original);
  click(h,'close-dialog');
 }
 click(h,'insight:employment');h.flush();
 const match=h.el('#insight-advice').innerHTML.match(/data-action="strategy-tip:([^:"]+):(\d+)"/);
 assert(match,'a verified employment suggestion should be actionable');
 const before=h.read().states[0].policies[match[1]];click(h,'strategy-tip:'+match[1]+':'+match[2]);
 assert.equal(h.el('#strategy-range').value,match[2]);assert.equal(h.read().states[0].policies[match[1]],before);
 assert(h.el('#strategy-preview').innerHTML.includes('Ohne Änderung → mit deiner Entscheidung'));assert(h.el('#strategy-preview').innerHTML.includes('Beschäftigte'));assert(h.el('#strategy-preview').innerHTML.includes('Arbeitslosenquote'));
 h.el('#strategy-range').value=String(before);h.run("$('#strategy-range').oninput()");h.flush();assert(h.el('#strategy-preview').innerHTML.includes('aktuelle Wert ist ausgewählt'));
 click(h,'close-dialog');click(h,'tab:foreign');assert(h.el('#main').innerHTML.includes('Handelsbilanz'));assert(!h.el('#main').innerHTML.includes('strategy:tariff'));
 console.log('PASS: four calculated insight cards, exact preselected action without automatic decision, live comparison, simplified trade.');
}

// Partners open real country data, a non-mutating proposal projection and
// an actionable contract. Existing saves preserve their treaties.
{
 const w=N.createWorld({seed:82});w.viewMode='simple';w.autoProcurement=true;w.tutorial={status:'done'};
 N.tick(w);w.states[0].relations[4].offer=true;
 const h=harness(w);click(h,'resume');click(h,'speed:0');click(h,'tab:foreign');
 assert(h.el('#main').innerHTML.includes('Welt & Handel'));
 assert(h.el('#main').innerHTML.includes('Abkommen angeboten'));
 click(h,'world-compare');assert(h.el('#dialog').innerHTML.includes('Wirtschaftsleistung pro Einwohner'));
 click(h,'close-dialog');click(h,'simple-country:4');
 assert(h.el('#dialog').innerHTML.includes('Du kaufst'));assert(h.el('#dialog').innerHTML.includes('Baumaterial')||h.el('#dialog').innerHTML.includes('Handelsbeziehung'));
 assert(h.el('#dialog').innerHTML.includes('Holz, Stein'));
 const original=JSON.stringify(h.read());click(h,'partnership:4');h.flush();
 assert(h.el('#partner-forecast').innerHTML.includes('Prognose · 30 Spieltage'));
 assert.equal(JSON.stringify(h.read()),original);
 click(h,'diplomacy:4:agreement');assert(h.read().states[4].relations[0].agreement);
 assert(h.el('#dialog').innerHTML.includes('Aktives Abkommen'));
 const saved=harness(h.read());click(saved,'resume');assert(saved.read().states[0].relations[4].agreement);
 click(saved,'tab:foreign');click(saved,'simple-country:4');click(saved,'partnership:4');saved.flush();
 click(saved,'diplomacy:4:agreement');assert(!saved.read().states[4].relations[0].agreement);
 console.log('PASS: country dashboard, comparison, offer, verified projection, bilateral agreement and save persistence.');
}
{
 const w=N.createWorld({seed:71});N.enableBudget(w);
 const s=w.states[0],b=s.budget;
 b.funds.energy=200000;b.funds.infra=300000;
 assert(N.setBudget(w,N.budgetEdit(b.plan,'energy',10)));
 assert.equal(b.idle,100000);assert.equal(b.funds.infra,300000);
 assert(!N.setBudget(w,{...b.plan,energy:21}));
 const saved=JSON.parse(JSON.stringify(w));
 assert(!N.enableBudget(saved));const next=saved.states[0].budget;
 assert.equal(N.budgetRemaining(next.plan),10);
 N.advanceDay(saved);const idle=next.idle;
 assert(idle>=100000);
 const plan=N.budgetEdit(next.plan,'infra',95);
 assert.equal(plan.infra,40);
 const funds=next.funds.infra;
 assert(N.setBudget(saved,plan));assert.equal(next.idle,0);
 assert.equal(next.funds.infra,funds+idle);
 console.log('PASS: idle funds persist and can only be allocated once.');
}
{
 const w=N.createWorld({seed:25});N.enableBudget(w);w.viewMode='simple';w.tutorial={status:'done'};N.tick(w);
 const h=harness(w);click(h,'resume');
 click(h,'tab:government');assert(h.el('#main').innerHTML.includes('Investitionsbedarf'));
 click(h,'budget-edit');click(h,'budget-preset:75');click(h,'budget-stage:energy:125');
 click(h,'budget-surplus:save');click(h,'budget-pause');click(h,'budget-save');
 assert.equal(h.read().states[0].budget.adaptive.stages.energy,125);
 assert.equal(h.read().states[0].budget.adaptive.stages.infra,75);
 assert.equal(h.read().states[0].budget.adaptive.surplusMode,'save');
 assert.equal(h.read().states[0].budget.adaptive.pauseImportant,true);
 console.log('PASS: independent funding stages, presets, savings and optional pause.');

}
{
 const w=N.createWorld({seed:25});N.enableBudget(w);
 const s=w.states[0],p=N.monthlyPlan(s);
 p.infra+=500000;
 const cash=s.treasury;
 assert(N.setMonthly(w,p));assert.equal(N.debt(s),0);assert.equal(cash,s.treasury);
 const preview=N.projectBudget(w,p,30,true);
 assert.equal(N.debt(s),0);
 N.tick(w);assert.equal(N.debt(s),preview.changed.debt);
 assert(N.debt(s)>400000&&s.budget.flow.drawn>N.debt(s));
 assert.equal(s.loans.length,1);assert(s.loans[0].rate>0);
 const oldDebt=N.debt(s),zero=Object.fromEntries(Object.keys(p).map(k=>[k,0]));
 N.setMonthly(w,zero);N.tick(w);
 assert.equal(s.budget.flow.drawn,0);assert(N.debt(s)<oldDebt);
 assert.deepEqual(N.monthlyPlan(s),zero);assert(N.ledger(s).left>0);
 const copy=JSON.parse(JSON.stringify(w)),a=copy.states[0];
 N.setMonthly(copy,{...zero,infra:999999999});
 N.advanceDay(copy);
 assert(a.budget.shortfall>0);assert(N.creditLimit(copy,a)<=1);
 assert(a.treasury>=0);assert(N.validate(copy));
 console.log('PASS: confirmed monthly amounts, true shortfall, forecast, repayment and credit ceiling.');
}

