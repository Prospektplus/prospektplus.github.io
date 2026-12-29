const assert=require('node:assert/strict');
const N=require('./engine.js');
const fresh=()=>N.createWorld({name:'Testland',capital:'Testhafen',seed:25});
function invariant(w){
 assert(N.validate(w));for(const s of w.states){
 for(const k of ['treasury','privateCash','arrears','deposit','pop','wellbeing','environment','education'])assert(Number.isFinite(s[k])&&s[k]>=-0.001,k);
 assert(s.wellbeing<=100&&s.environment<=100);assert(s.stats.employed<=s.stats.workforce);
 for(const g of N.GOODS){assert(Number.isFinite(s.stock[g.id])&&s.stock[g.id]>=-0.001);assert(Number.isFinite(s.reserve[g.id])&&s.reserve[g.id]>=-0.001)}
 for(const l of s.loans)assert(l.principal>=0&&Number.isFinite(l.principal));
 for(const p of s.projects)assert(p.left>0&&p.left<=p.total);
 assert(Math.abs(s.lastFinance.rows.reduce((a,b)=>a+b.value,0)-s.balance)<.001);
 }
 for(const g of N.GOODS)assert(w.prices[g.id]>=g.price*.45-.001&&w.prices[g.id]<=g.price*2.7+.001);
 assert(Math.abs(w.states.reduce((a,s)=>a+s.tradeTotals.imports-s.tradeTotals.exports,0))<.01);
}
assert(N.validName("Neue Republik"));assert(!N.validName('Hitlerstaat'));assert(!N.validName('<script>'));assert(!N.validName('88'));assert(!N.flagAllowed({pattern:'horizontal',colors:['#18263e','#ffffff','#a93446'],symbol:'none'}));
let a1=fresh(),a2=fresh();for(let i=0;i<10;i++){N.tick(a1);N.tick(a2)}assert.deepEqual(a1,a2);
let w=fresh(),s=w.states[0];assert.equal(w.states.length,9);assert.equal(s.treasury,5000000);assert(w.states.every(x=>x.stats.gdp>0));assert(N.validate(JSON.parse(JSON.stringify(w))));
let gold=s.treasury,wood=s.reserve.wood,stone=s.reserve.stone;assert.equal(N.build(w,s,'hydro'),null);assert(s.reserve.wood<wood||s.stock.wood>0);assert(s.reserve.stone<stone||s.stock.stone>0);assert(s.treasury<gold);assert.equal(s.projects[0].site,'river');assert.equal(N.build(w,s,'firm:fish'),null);assert.equal(s.projects[1].site,'coast');
for(let i=0;i<8;i++){N.tick(w);invariant(w)}assert.equal(s.buildings.hydro,1);assert.equal(s.publicFirms.fish,1);assert(!s.projects.length);
gold=s.treasury;assert(!N.borrow(w,s,200000,12));assert.equal(N.debt(s),200000);assert.equal(s.treasury,gold+200000);N.tick(w);assert(N.debt(s)<200000);assert(!N.repay(s,10000));assert(!N.deposit(s,10000));const deposit=s.deposit;N.tick(w);assert(s.deposit>deposit);assert(!N.deposit(s,-1000));assert(s.deposit<deposit+1000);
let lo=fresh(),hi=fresh();for(const k of ['taxLow','taxMid','taxHigh']){N.setPolicy(lo.states[0],k,0);N.setPolicy(hi.states[0],k,35)}
N.tick(lo);N.tick(hi);assert(hi.states[0].lastFinance.rows[0].value>lo.states[0].lastFinance.rows[0].value);assert(lo.states[0].wellbeing>hi.states[0].wellbeing);
let x=fresh();const a=x.states[0],b=x.states[1];a.stock.grain=0;a.reserve.grain=0;a.firms.grain=0;a.orders.grain.buy=100;b.stock.grain=2000;b.reserve.grain=500;b.orders.grain.sell=10;N.tick(x);assert(x.market.grain.volume>0);assert(a.lastTrade.grain>0);assert(a.lastPublicTrade.grain>0);assert(x.tradeLog.some(t=>t.to===0&&t.good==='grain'));invariant(x);
let em=fresh();const ea=em.states[0],eb=em.states[1];ea.stock.grain=0;ea.firms.grain=0;ea.reserve.grain=0;ea.orders.grain.buy=100;eb.stock.grain=2000;N.agreement(em,ea,1,'embargo');N.tick(em);assert(!em.tradeLog.some(t=>t.from===1&&t.to===0));N.agreement(em,ea,1,'embargo');N.agreement(em,ea,1,'agreement');assert(eb.relations[0].agreement);
let crisis=fresh(),c=crisis.states[0];for(const k of ['taxLow','taxMid','taxHigh','corp','vat'])N.setPolicy(c,k,0);c.treasury=0;for(let i=0;i<4;i++){N.tick(crisis);invariant(crisis)}assert(c.crisis);assert(N.build(crisis,c,'solar'));for(const k of ['taxLow','taxMid','taxHigh','corp','vat'])N.setPolicy(c,k,30);N.setPolicy(c,'pension',0);N.setPolicy(c,'family',0);N.setPolicy(c,'benefits',0);for(let i=0;i<60;i++){N.tick(crisis);invariant(crisis);if(!c.crisis)break}assert(!c.crisis,'recoverable bankruptcy');
for(const difficulty of ['easy','normal','hard']){const long=N.createWorld({difficulty,seed:123});for(let i=0;i<240;i++){N.tick(long);invariant(long)}assert(long.states.slice(1).some(z=>Object.keys(z.buildings).length>14));assert(new Set(long.states.map(z=>z.pop)).size>3);console.log(difficulty+' · 240 months passed; AI populations '+long.states.slice(1).map(z=>z.pop).join(', '))}
console.log('PASS: setup, deterministic simulation, taxes, geography, construction, bank, trade, diplomacy, recoverable bankruptcy, save and 720 simulated world-months.');

// Streamlined mode: automatic state procurement really matches market supply.
{
 const w=N.createWorld({seed:7}),s=w.states[0];w.autoProcurement=true;
 s.reserve.wood=0;s.reserve.stone=0;s.stock.wood=0;s.stock.stone=0;
 for(const other of w.states.slice(1)){other.stock.wood=1000;other.stock.stone=1000;}
 const original=JSON.stringify(s.orders);
 N.tick(w);assert(s.lastPublicTrade.wood>0&&s.lastPublicTrade.stone>0);
 assert.equal(JSON.stringify(s.orders),original);
 assert.equal(N.build(w,s,'solar'),null);
 for(let i=0;i<120;i++){N.tick(w);assert(N.validate(w));}
 console.log('PASS: automatic construction material procurement via real trade, custom orders preserved, 120 additional months.');
}

// Live clock: one day is real simulation, not visual interpolation.
{
 const w=fresh(),s=w.states[0],other=w.states[1],before=s.treasury,foreignCash=other.treasury;
 w.autoProcurement=true;assert.equal(N.build(w,s,'solar'),null);
 const afterBuild=s.treasury;
 N.advanceDay(w);assert.equal(w.month,0);assert.equal(w.day,1);
 assert.notEqual(s.treasury,afterBuild);assert.notEqual(other.treasury,foreignCash);
 assert(s.projects[0].left<3&&s.projects[0].left>2);
 assert(s.lastDayFinance&&s.lastDayFinance.rows.length);
 for(let i=1;i<30;i++)N.advanceDay(w);
 assert.equal(w.month,1);assert.equal(w.day,0);assert.equal(s.projects[0].left,2);
 for(let i=0;i<60;i++)N.advanceDay(w);
 assert.equal(s.buildings.solar,1);assert(!s.projects.length);invariant(w);
 const x=fresh(),y=JSON.parse(JSON.stringify(x));N.tick(x);for(let i=0;i<30;i++)N.advanceDay(y);assert.deepEqual(x,y);
 console.log('PASS: daily cash, foreign activity, elapsed project days, exact month rollover, tick equivalence and valid save.');
}
// Same initial world, distinctly different plausible strategies.
{
 const make=pol=>{const w=N.createWorld({seed:42});w.autoProcurement=true;for(const [k,v] of Object.entries(pol))N.setPolicy(w.states[0],k,v);return w};
 const growth=make({taxLow:4,taxMid:9,taxHigh:15,corp:12}),fiscal=make({taxLow:24,taxMid:29,taxHigh:35,corp:32,energyPrice:130});
 const industry=make({corp:5,energyPrice:70,subsidy:5}),standard=make({}),social=make({benefits:600,pension:500,family:100}),education=make({education:150});
 const states=[growth,fiscal,industry,standard,social,education];
 const d=states.map(w=>N.derive(w,w.states[0]));
 assert(d[0].purchasingPower>d[1].purchasingPower);
 assert(d[2].businessClimate>d[1].businessClimate);
 assert(d[4].satisfaction>d[3].satisfaction);
 assert(d[5].learningRate>d[3].learningRate);
 for(let i=0;i<18;i++)for(const w of states)N.tick(w);
 for(const w of states)invariant(w);
 const [g,f,ind,base,soc,edu]=states.map(w=>w.states[0]);
 assert(f.treasury>g.treasury&&g.pop>f.pop&&g.wellbeing>f.wellbeing);
 assert(ind.stats.businessClimate>f.stats.businessClimate&&ind.stats.gdp>f.stats.gdp);
 assert(soc.wellbeing>base.wellbeing&&soc.treasury<base.treasury);
 assert(edu.education>base.education&&edu.treasury<base.treasury);
 console.log('18-month strategy comparison (cash, population, satisfaction, climate, education):');
 for(const [name,s] of [['low tax',g],['fiscal',f],['industry',ind],['standard',base],['social',soc],['education',edu]])console.log(name,Math.round(s.treasury),s.pop,s.wellbeing.toFixed(1),s.stats.businessClimate.toFixed(1),s.education.toFixed(1));
 console.log('PASS: meaningful fiscal, growth, welfare, industry and educational tradeoffs.');
}

// Existing nation with 30% unemployment: private hiring scales to its workforce.
// No instant correction, free jobs, or state-funded employment guarantee.
{
 const w=N.createWorld({seed:77}),s=w.states[0];
 w.autoProcurement=true;delete s.serviceExtraJobs; // represents older save format
 s.pop=14000;s.housingBase=18000;s.privateCash=8000000;s.treasury=8000000;
 Object.assign(s.buildings,{gas:2,wind:2,water:4,sewage:3,road:5,digital:2,clinic:5,school:3,recycle:3});
 for(const [k,v] of Object.entries({corp:8,energyPrice:70,subsidy:6}))N.setPolicy(s,k,v);
 // force a realistic backlog of jobs (exactly close to 30%, with good infrastructure)
 s.serviceFirms=16;
 let d=N.derive(w,s);const start=d.unemployment;
 assert(start>=25&&start<=38,'high unemployment scenario: '+start);
 const bad=JSON.parse(JSON.stringify(w));
 N.setPolicy(bad.states[0],'corp',40);N.setPolicy(bad.states[0],'energyPrice',140);N.setPolicy(bad.states[0],'subsidy',0);
 const impaired=JSON.parse(JSON.stringify(w));impaired.states[0].buildings.gas=0;impaired.states[0].buildings.wind=1;
 assert.equal(N.laborPlan(impaired,impaired.states[0]).monthlyCapacity,0);
 assert(N.laborPlan(w,s).monthlyCapacity>N.laborPlan(bad,bad.states[0]).monthlyCapacity);
 const initialJobs=d.privateJobs;
 for(let i=0;i<6;i++){N.tick(w);N.tick(bad);invariant(w);invariant(bad);}
 d=N.derive(w,s);const bd=N.derive(bad,bad.states[0]);
 assert(d.unemployment<10,'recovery under adequate conditions: '+d.unemployment);
 assert(d.privateJobs>initialJobs+500&&d.privateJobs>bd.privateJobs);
 assert(d.unemployment<bd.unemployment);
 assert(s.serviceExtraJobs>0&&s.serviceExtraJobs<=s.serviceFirms*450);
 assert(s.lastHiring&&Number.isFinite(s.lastHiring.change));assert(N.validate(JSON.parse(JSON.stringify(w))));
 console.log('PASS: 30%-range unemployment recovery, infrastructure limitations, larger private firms and policy-dependent jobs.',start.toFixed(1)+'% → '+d.unemployment.toFixed(1)+'% (weak policy: '+bd.unemployment.toFixed(1)+'%)');
}
// Sustained growth should not exhaust the single-company-per-month ceiling.
{
 const w=N.createWorld({seed:42});w.autoProcurement=true;const s=w.states[0];
 for(const [k,v] of Object.entries({corp:8,energyPrice:70,subsidy:6}))N.setPolicy(s,k,v);
 for(let i=0;i<120;i++){
  const d=N.derive(w,s);
  if(s.treasury>1e6&&i%2===0)for(const [k,id] of [['power','gas'],['water','water'],['housing','housing'],['road','road'],['sewage','sewage'],['digital','digital'],['health','clinic'],['education','school'],['waste','recycle']]){
   if(d.services[k]<1.05&&!s.projects.some(x=>N.projectDef(x.id).kind===k)){N.build(w,s,id);break;}
  }
  N.tick(w);invariant(w);
 }
 const d=N.derive(w,s);
 assert(s.pop>40000);assert(d.unemployment<12);assert(d.food>=.90);
 assert(Object.values(s.firms).reduce((a,b)=>a+b,0)>35,'commodity businesses also develop');
 console.log('PASS: 10-year growth with maintained infrastructure:',s.pop+' inhabitants, '+d.unemployment.toFixed(1)+'% unemployment, '+Math.round(d.food*100)+'% food supply.');
}

// A growing state can approve all financially affordable infrastructure at
// once, even with no stock. Deliveries are real, and projects cannot finish
// without the necessary quantities.
{
 const w=N.createWorld({seed:77});w.autoProcurement=true;const s=w.states[0];
 s.pop=35000;s.housingBase=40000;s.treasury=25000000;s.privateCash=25000000;
 Object.assign(s.buildings,{gas:3,wind:2,water:5,sewage:5,road:8,digital:4,clinic:8,school:7,recycle:5});
 for(const g of ['wood','stone']){s.stock[g]=s.reserve[g]=0;s.firms[g]=1;}
 for(const [k,v] of Object.entries({corp:8,energyPrice:70,subsidy:6}))N.setPolicy(s,k,v);
 const ids=['water','road','gas','clinic','school','housing','sewage','water'];
 const pre=JSON.stringify(s.orders),before=JSON.parse(JSON.stringify(s.buildings));
 let quoted=0;
 for(const id of ids){const quote=N.constructionQuote(s,N.projectDef(id));quoted+=quote.total;assert.equal(N.build(w,s,id),null);}
 assert.equal(s.projects.length,8);assert.equal(s.treasury,25000000-quoted);
 assert(N.pendingMaterial(s,'wood')>0&&N.pendingMaterial(s,'stone')>0);
 assert(s.projects.every(p=>!N.projectCanAdvance(p)));
 let materialImports=0,firstProgress=null,fullySupplied=null;
 for(let day=1;day<=180;day++){
  N.advanceDay(w);invariant(w);
  if(day===1)assert.equal(s.projects[0].left,s.projects[0].total);
  if(firstProgress===null&&s.projects[0]?.left<s.projects[0]?.total)firstProgress=day;
  if(fullySupplied===null&&N.pendingMaterial(s,'wood')+N.pendingMaterial(s,'stone')<1e-6)fullySupplied=day;
  if(day%30===0)materialImports+=s.lastPublicTrade.wood+s.lastPublicTrade.stone;
  for(const p of s.projects)assert(p.materialBudget>=0&&Number.isFinite(p.materialBudget));
 }
 assert(fullySupplied!==null&&fullySupplied<=30,'all construction materials supplied by day '+fullySupplied);
 assert(firstProgress!==null&&firstProgress<=10);
 assert(materialImports>0);assert(!s.projects.length);assert.equal(s.buildings.water,before.water+2);
 assert.equal(s.buildings.gas,before.gas+1);assert(s.firms.wood>1&&s.firms.stone>1);
 assert.equal(JSON.stringify(s.orders),pre);assert(s.stats.food>.9);
 console.log('PASS: 8 projects from empty warehouses; first construction progress on day '+firstProgress+', all materials on day '+fullySupplied+', all projects completed by day 180.');
}
// No goods and no port means no deliveries or fake construction progress.
// Cancellation returns the unused prepaid material budget; old projects
// continue without material being charged a second time.
{
 const w=fresh(),s=w.states[0];w.autoProcurement=true;s.buildings.port=0;
 for(const g of ['wood','stone']){s.stock[g]=s.reserve[g]=0;s.firms[g]=0;s.publicFirms[g]=0;}
 const quote=N.constructionQuote(s,N.P.solar),cash=s.treasury;
 assert.equal(N.build(w,s,'solar'),null);assert.equal(s.treasury,cash-quote.total);
 const cashAfter=s.treasury;assert(N.cancelProject(s,0));
 assert(Math.abs(s.treasury-(cashAfter+N.P.solar.cost*.6+quote.budget))<.001);
 assert.equal(N.build(w,s,'solar'),null);const p=s.projects[0];
 for(let i=0;i<3;i++){N.advanceDay(w);assert.equal(p.left,p.total);assert.equal(p.materials.wood,quote.required.wood);assert.equal(p.materials.stone,quote.required.stone);}
 assert(!N.projectCanAdvance(p));
 // A delivery from existing domestic reserves unlocks work and refunds cash.
 s.reserve.wood=quote.required.wood;s.reserve.stone=quote.required.stone;
 N.advanceDay(w);assert(!N.projectNeedsMaterial(p));assert.equal(p.materialBudget,0);
 N.advanceDay(w);assert(p.left<p.total);
 const restored=JSON.parse(JSON.stringify(w));assert(N.validate(restored));
 // In a previous version all materials were consumed when an order was made.
 delete restored.states[0].projects[0].materials;delete restored.states[0].projects[0].materialBudget;
 const oldLeft=restored.states[0].projects[0].left;N.advanceDay(restored);
 assert(restored.states[0].projects[0].left<oldLeft);invariant(restored);
 const poor=fresh();poor.states[0].treasury=N.constructionQuote(poor.states[0],N.P.solar).total-1;
 assert(N.build(poor,poor.states[0],'solar'));assert.equal(poor.states[0].projects.length,0);
 console.log('PASS: physical shortage stops progress, prepaid budget cancellation/refund, old project migration and funds limit.');
}

// Projections and specific advice must run the same actual economy, without
// touching the player's save. Verify both policy and construction advice.
{
 const w=fresh(),s=w.states[0];w.autoProcurement=true;
 s.pop=14000;s.housingBase=18000;s.privateCash=8000000;s.treasury=12000000;
 s.serviceFirms=16;Object.assign(s.buildings,{gas:2,wind:2,water:4,sewage:3,road:5,digital:2,clinic:5,school:3});
 N.setPolicy(s,'corp',30);N.setPolicy(s,'energyPrice',120);N.setPolicy(s,'subsidy',1);
 const original=JSON.stringify(w),a=N.projectForecast(w),same=N.projectForecast(w,{type:'policy',key:'corp',value:s.policies.corp});
 assert.deepEqual(a,same,'unchanged value has exactly the same projection');
 const change={type:'policy',key:'corp',value:20};
 const b=N.projectForecast(w,change),r=N.compareForecast(a,b);
 assert(r.employment>0&&r.unemployment<0&&r.climate>0);
 const actual=JSON.parse(original);N.setStrategy(actual.states[0],'corp',20);N.tick(actual);N.tick(actual);
 assert.equal(b.end.employment,actual.states[0].stats.employed);
 assert.equal(b.end.unemployment,actual.states[0].stats.unemployment);
 assert.equal(b.end.cash,actual.states[0].treasury);
 for(const key of ['population','happiness','employment','climate']){
  const advice=N.evaluateAdvice(w,key,a);
  for(const item of advice.verified){
   assert(N.adviceScore(w,key,item.result)>0);
   const paired=N.compareForecast(N.projectForecast(w,null,item.action.days),N.projectForecast(w,item.action,item.action.days));
   assert.deepEqual(item.result,paired);
  }
  assert(advice.verified.length>0,key+' should have a useful recommendation');
 }
 assert.equal(JSON.stringify(w),original,'forecasts must not mutate any state or RNG');
 const lowPower=JSON.parse(original),lp=lowPower.states[0];lp.buildings.gas=0;lp.buildings.wind=1;
 const solarAdvice=N.evaluateAdvice(lowPower,'employment');const buildOption=N.adviceCandidates(lowPower,'employment',solarAdvice.baseline).find(x=>x.type==='build'&&x.kind==='power');
 assert(buildOption);assert(N.projectForecast(lowPower,buildOption,buildOption.days).end.services.power>solarAdvice.baseline.end.services.power);
 // At maximum business climate, no false assertion that another tax cut
 // must raise it. Every displayed advice must have a real positive delta.
 const good=fresh();good.autoProcurement=true;const g=good.states[0];g.treasury=20000000;g.privateCash=10000000;
 Object.assign(g.buildings,{gas:5,wind:2,water:5,road:6,digital:4,clinic:6,school:5});
 for(const [k,v] of Object.entries({corp:0,energyPrice:60,subsidy:10}))N.setPolicy(g,k,v);
 assert.equal(N.derive(good,g).businessClimate,100);
 const saturated=N.evaluateAdvice(good,'climate');assert(!saturated.verified.some(x=>x.result.climate<.4));
 console.log('PASS: actual 60-day job and unemployment projections, verified advice, affordability, construction effects and no save mutation.');
}
// A tariff cannot change the cost of locally produced goods without taxable
// imported goods. Once real tariffable imports occur it changes both actual
// customs revenue and import-dependent consumer costs.
{
 const w=fresh(),s=w.states[0];s.buildings.port=0;
 const a=N.derive(w,s).costOfLiving;N.setPolicy(s,'tariff',25);
 assert.equal(N.derive(w,s).costOfLiving,a);for(let i=0;i<7;i++)N.advanceDay(w);
 assert.equal(s.tariffExposure,0);assert.equal(s.lastFinance.rows.find(r=>r.name==='Importzölle').value,0);
 const x=fresh(),p=x.states[0];p.buildings.port=4;p.firms.grain=0;p.stock.grain=0;p.reserve.grain=0;
 for(const other of x.states.slice(1))other.stock.grain=2000;
 N.setPolicy(p,'tariff',25);for(let i=0;i<7;i++)N.advanceDay(x);
 assert(p.tariffExposure>0,'actual taxable imports');assert(p.lastFinance.rows.find(r=>r.name==='Importzölle').value>0);
 const taxed=N.derive(x,p).costOfLiving;N.setPolicy(p,'tariff',0);assert(N.derive(x,p).costOfLiving<taxed);
 console.log('PASS: tariffs have no artificial effect without taxable imports; real exposure changes consumer costs and customs revenue.');
}

// Foreign countries are real trading partners: the pact changes allocation of
// an existing shipment, but cannot create goods, money or delivery capacity.
{
 const w=fresh();w.day=6;
 for(const s of w.states){
  s.buildings.port=s.id<=2?1:0;
  s.stock.grain=s.reserve.grain=s.firms.grain=0;
  s.orders.grain.buy=s.orders.grain.sell=0;
 }
 w.states[1].stock.grain=1000;
 const a=JSON.parse(JSON.stringify(w)),b=JSON.parse(JSON.stringify(w));
 N.agreement(b,b.states[0],1,'agreement');N.advanceDay(a);N.advanceDay(b);
 const before=N.tradeBetween(a,0,1),after=N.tradeBetween(b,0,1);
 assert.equal(before.imports.value,0);
 assert(after.imports.goods.grain>0);assert.equal(after.imports.tax,0);
 assert(N.tradeBetween(a,2,1).imports.tax>0);
 assert.equal(N.tradeBetween(b,2,1).imports.value,0);
 assert(after.imports.qty<=N.cap(b.states[1],'port')/N.DAYS+1e-8);
 assert.equal(N.tradeBetween(b,1,0).exports.value,after.imports.value);
 assert.equal(b.states[0].tradeTotals.imports,after.imports.value);
 for(const state of b.states){
  let imports=0,exports=0;
  for(const other of b.states.filter(x=>x.id!==state.id)){
   const t=N.tradeBetween(b,state.id,other.id);imports+=t.imports.value;exports+=t.exports.value;
   assert(Math.abs(Object.values(t.imports.goods).reduce((a,v)=>a+v,0)-t.imports.value)<1e-6);
  }
  assert(Math.abs(imports-state.tradeTotals.imports)<1e-6);
  assert(Math.abs(exports-state.tradeTotals.exports)<1e-6);
 }
 const original=JSON.stringify(w),projection=N.projectPartnership(w,1);
 assert(projection.changed.partner>projection.base.partner);
 assert.equal(projection.changed.tax,0);
 assert.equal(JSON.stringify(w),original);
 const actual=JSON.parse(original);N.agreement(actual,actual.states[0],1,'agreement');N.tick(actual);
 assert.equal(projection.changed.cash,actual.states[0].treasury);
 // Embargo remains binding even if a deal had been signed.
 N.agreement(b,b.states[0],1,'embargo');assert(!b.states[1].relations[0].agreement);
 const previous=N.tradeBetween(b,0,1).imports.value;
 N.advanceDay(b);assert.equal(N.tradeBetween(b,0,1).imports.value,previous);
 const old=JSON.parse(original);delete old.bilateral;delete old.previousBilateral;
 N.advanceDay(old);assert(old.bilateralIncomplete);assert(N.validate(old));
 console.log('PASS: scarce deliveries prioritized by bilateral pact, exact trade ledger and value/port constraints, customs, realistic 30-day projection and old saves.');
}
{
 const w=fresh();for(let i=0;i<12;i++)N.tick(w);
 assert(w.states.slice(1).some(s=>w.states.slice(1).some(o=>o.id!==s.id&&s.relations[o.id].agreement)));
 const offers=Object.entries(w.states[0].relations).filter(([id,r])=>r.offer);
 assert(offers.length>0,'foreign initiative');
 assert(!Object.values(w.states[0].relations).some(r=>r.agreement),'no automatic player treaty');
 const [id]=offers[0];N.agreement(w,w.states[0],+id,'decline');
 assert(!w.states[0].relations[id].offer);assert(w.states[0].relations[id].cooldown>w.month);
 const restored=JSON.parse(JSON.stringify(w));assert(N.validate(restored));
 N.agreement(restored,restored.states[0],+id,'agreement');assert(restored.states[+id].relations[0].agreement);
 N.agreement(restored,restored.states[0],+id,'agreement');assert(!restored.states[+id].relations[0].agreement);
 assert(N.foreignProfile(w,w.states[4]).focus.includes('stone'));
 // Last month survives the rollover (monthly totals are not the capped log).
 const book=JSON.stringify(w.bilateral);N.advanceDay(w);assert.equal(JSON.stringify(w.previousBilateral),book);
 console.log('PASS: AI-to-AI deals, genuine player offers, decline, mutual cancellation, specialties and monthly trade memory.');
}

// Government controls funding priorities, not construction clicks. Each plan
// allocates exactly 100%, routes unspent cash without creating new money,
// protects operating liquidity and uses genuine construction contracts.
{
 const seed=N.createWorld({seed:81});seed.autoProcurement=true;
 const s=seed.states[0];s.buildings.water=0;s.buildings.gas=0;s.buildings.wind=1;
 s.treasury=8000000;
 const before=JSON.stringify({cash:s.treasury,pop:s.pop,buildings:s.buildings,loans:s.loans});
 assert(N.enableBudget(seed));assert(!N.enableBudget(seed));
 assert.equal(JSON.stringify({cash:s.treasury,pop:s.pop,buildings:s.buildings,loans:s.loans}),before);
 assert(!N.setBudget(seed,{energy:100}));
 const plan=N.budgetRebalance(s.budget.plan,'infra',100);
 assert(N.budgetValid(plan));assert.equal(plan.infra,100);
 for(let i=0,p={...N.DEFAULT_BUDGET};i<100;i++){p=N.budgetRebalance(p,N.BUDGET_AREAS[i%6].id,i%101);assert(N.budgetValid(p));}
 const infra=JSON.parse(JSON.stringify(seed)),energy=JSON.parse(JSON.stringify(seed)),reserve=JSON.parse(JSON.stringify(seed));
 N.setBudget(infra,plan);N.setBudget(energy,N.budgetRebalance(s.budget.plan,'energy',100));N.setBudget(reserve,N.budgetRebalance(s.budget.plan,'reserve',100));
 for(const w of [infra,energy,reserve]){N.advanceDay(w);invariant(w);const p=w.states[0];assert(N.budgetFunds(p)<=Math.max(0,p.treasury-N.budgetFloor(p))+.001);}
 assert(infra.states[0].projects.some(p=>p.budgetArea==='infra'&&p.id==='water'));
 assert(energy.states[0].projects.some(p=>p.budgetArea==='energy'));
 assert.equal(reserve.states[0].projects.length,0);assert(reserve.states[0].deposit>1000000);
 assert.equal(infra.states[0].budget.total.energy,0);assert.equal(energy.states[0].budget.total.infra,0);
 for(let day=1;day<180;day++)for(const w of [infra,energy,reserve]){N.advanceDay(w);invariant(w);}
 assert(infra.states[0].stats.services.water>energy.states[0].stats.services.water);
 assert(energy.states[0].stats.services.power>infra.states[0].stats.services.power);
 const original=JSON.stringify(seed),f=N.projectBudget(seed,plan,30);
 assert.equal(JSON.stringify(seed),original);
 const actual=JSON.parse(original);N.setBudget(actual,plan);N.tick(actual);
 assert.equal(f.changed.cash,actual.states[0].treasury);
 assert.equal(f.changed.savings,actual.states[0].deposit);
 assert.equal(f.changed.debt,N.debt(actual.states[0]));
 assert(N.validate(JSON.parse(JSON.stringify(actual))));
 console.log('PASS: 100% allocations, actual sector contracts and service consequences, bank reserves, projections, old save and no phantom cash.');
}
{
 const a=N.createWorld({seed:91}),b=N.createWorld({seed:91});for(const w of [a,b]){N.enableBudget(w);w.autoProcurement=true;assert.equal(N.borrow(w,w.states[0],1000000,24),null);}
 N.setBudget(a,N.budgetRebalance(a.states[0].budget.plan,'repay',100));
 N.setBudget(b,N.budgetRebalance(b.states[0].budget.plan,'reserve',100));
 for(const w of [a,b])N.advanceDay(w);
 assert(N.debt(a.states[0])<N.debt(b.states[0]));assert(a.states[0].budget.total.repay>900000);
 assert(a.states[0].deposit>0,'unneeded repayment share becomes reserve');
 // In an emergency, existing savings fund existing obligations and nothing
 // is allocated again while the treasury is below its cash protection floor.
 const w=N.createWorld({seed:92}),s=w.states[0];N.enableBudget(w);s.treasury=0;s.deposit=1000000;
 for(const k of ['taxLow','taxMid','taxHigh','corp','vat'])N.setPolicy(s,k,0);
 N.advanceDay(w);assert(s.budget.released>0);assert(s.deposit<1000000);assert.equal(s.arrears,0);assert.equal(s.projects.length,0);
 console.log('PASS: additional debt repayment, debt-free fallback, emergency reserve liquidity and protection against new automatic contracts.');
}
{
 const w=N.createWorld({seed:25});w.autoProcurement=true;N.enableBudget(w);
 for(let i=0;i<120;i++){N.tick(w);invariant(w);const s=w.states[0];assert(N.budgetFunds(s)<=Math.max(0,s.treasury-N.budgetFloor(s))+.01);}
 const s=w.states[0];assert(s.pop>30000);assert(s.stats.unemployment<12);assert(s.stats.food>.9);assert(s.deposit>0);
 assert(N.BUDGET_AREAS.slice(0,4).every(a=>s.budget.total[a.id]>0));
 console.log('PASS: 10 years of autonomous player infrastructure without clicks; '+s.pop+' inhabitants, '+s.stats.unemployment.toFixed(1)+'% unemployment.');
}
{
 const seed=N.createWorld({seed:25,name:'Testland',capital:'Testhafen'});
 N.enableBudget(seed);seed.autoProcurement=true;
 for(let i=0;i<24;i++)N.tick(seed);
 seed.states[0].treasury=N.budgetFloor(seed.states[0])+18510000;
 const run=key=>{
  const w=JSON.parse(JSON.stringify(seed)),s=w.states[0];
  N.setBudget(w,N.budgetRebalance({energy:20,infra:20,society:20,economy:39,reserve:1,repay:0},key,60));
  for(let i=0;i<6;i++){
   N.tick(w);invariant(w);
   if(i%3===2)assert.equal(w.states.reduce((n,a)=>n+a.contractJobs,0),w.contract.jobs);
  }
  assert(N.budgetFunds(s)<10000000);
  return s;
 };
 const [e,i,h,b,r]=['energy','infra','society','economy','reserve'].map(run);
 assert(e.stats.energyNeed<r.stats.energyNeed*.9);
 assert(i.pop>r.pop+200);assert(h.education>r.education+1);
 assert(b.stats.gdp>r.stats.gdp*1.04);assert(r.deposit>b.deposit);
 assert(e.contractJobs>0&&!r.contractJobs);
 const buyer=N.tender(seed).buyer,rel=seed.states[0].relations[buyer];
 const score=()=>N.tender(seed).ranks.find(a=>!a.id).score;
 rel.agreement=false;const base=score();rel.agreement=true;
 assert(Math.abs(score()-base-12)<.001);
 rel.embargo=true;assert(!N.tender(seed).ranks.some(a=>!a.id));
 console.log('PASS: funded programs, idle surplus, rotating jobs, pact advantage and embargo.');
}


// Regression: fixed monthly plans cannot borrow for reserve deposits or
// discretionary repayment, and reduced earmarks release actual cash.
{
 const w=fresh(),s=w.states[0];
 N.enableBudget(w);
 const zero=Object.fromEntries(N.BUDGET_AREAS.map(a=>[a.id,0]));
 assert(N.setMonthly(w,{...zero,reserve:999999999,repay:999999999}));
 N.tick(w);
 assert.equal(N.debt(s),0);
 assert.equal(s.budget.flow.drawn,0);
 assert(s.budget.shortfall>0);
 assert(N.setMonthly(w,{...zero,infra:1000000}));
 s.budget.funds.infra=200000;
 const cash=s.treasury;
 assert(N.setMonthly(w,{...zero,infra:500000}));
 assert.equal(s.budget.funds.infra,100000);
 assert(N.setMonthly(w,zero));
 assert.equal(s.budget.funds.infra,0);
 assert.equal(s.treasury,cash);
 assert.equal(N.projectBudget(w,{...zero,infra:-1},30,true),null);
 // A huge investment allocation still draws an automatic investment loan.
 assert(N.setMonthly(w,{...zero,infra:999999999}));
 N.advanceDay(w);
 assert(s.budget.flow.drawn>0);
 assert(s.budget.shortfall>0);
 assert(N.creditLimit(w,s)<=1);
 invariant(w);
 console.log('PASS: fixed budget credit purpose, released earmarks, forecast validation and credit limits.');
}
{
 const w=fresh(),s=w.states[0];
 N.setOrder(s,'grain','buy',1000000);
 assert(s.orders.grain.buy<s.orders.grain.sell);
 assert(s.orders.grain.sell<=1000000);
 // At the last available plot, extra private housing must not use a
 // second plot, even if a large population urgently needs homes.
 s.pop=100000;s.housingBase=100800;s.privateCash=1e8;
 s.buildings.gas=25;s.buildings.digital=9;s.buildings.water=24;s.buildings.road=25;
 s.buildings.park+=N.available(s,'land')-1;
 assert.equal(N.available(s,'land'),1);
 w.day=29;const before=s.housingBase;
 N.advanceDay(w);
 assert(s.housingBase>before);
 assert(s.housingBase<=before+700);
 assert(N.usedSites(s,'land')<=N.island(s).sites.land);
 invariant(w);
 console.log('PASS: overlapping trade thresholds and finite housing plots.');
}

// Adaptive government: migration releases earmarks, without minting cash.
{
 const w=fresh(),s=w.states[0];N.enableBudget(w);
 assert.equal(N.build(w,s,'solar'),null);
 N.borrow(w,s,200000,24);N.deposit(s,100000);
 N.setMonthly(w,{energy:500000,infra:100000,society:0,economy:0,reserve:0,repay:0});
 s.budget.funds.energy=200000;
 const snapshot=JSON.stringify([s.treasury,s.deposit,s.loans,s.projects]);
 assert(N.enableAdaptive(w));assert(!N.enableAdaptive(w));
 assert.equal(JSON.stringify([s.treasury,s.deposit,s.loans,s.projects]),snapshot);
 assert.equal(N.budgetFunds(s),0);assert(!s.budget.amounts);
 assert.deepEqual(s.budget.adaptive.stages,{energy:100,infra:100,society:100,economy:100});
}
{
 const w=fresh(),s=w.states[0];N.enableAdaptive(w);w.autoProcurement=true;
 s.buildings.water=0;s.reserve.wood=s.reserve.stone=s.stock.wood=s.stock.stone=0;
 const stages={energy:0,infra:100,society:0,economy:0};
 assert(N.setAdaptive(w,stages));
 const q=N.adaptiveRecommendations(w);assert(q.projects[0].urgent);assert(q.items.find(x=>x.key==='infra').need>0);
 const old=s.treasury;N.advanceDay(w);
 assert(s.projects.some(p=>p.id==='water'&&p.budgetArea==='infra'));
 assert(s.treasury<old);assert.equal(N.budgetFunds(s),0);assert.equal(N.debt(s),0);
 const save=JSON.stringify(w);const p=N.projectAdaptive(w,{...stages,infra:150},'cash',30);assert(p.changed);assert.equal(JSON.stringify(w),save);
 N.setAdaptive(w,{energy:0,infra:0,society:0,economy:0});
 const count=s.projects.length;for(let i=0;i<15;i++)N.advanceDay(w);
 assert(s.projects.length<=count);assert.equal(N.debt(s),0);
 invariant(w);
 console.log('PASS: shared treasury, urgent construction without earmarks, funding stop, forecast isolation.');
}
{
 const w=fresh(),s=w.states[0];N.enableAdaptive(w);w.autoProcurement=true;
 s.treasury=0;N.setAdaptive(w,{energy:150,infra:150,society:150,economy:150},'save');
 N.advanceDay(w);assert.equal(N.debt(s),0);assert.equal(s.projects.length,0);assert.equal(s.deposit,0);
 assert(N.adaptiveRecommendations(w).projects.some(q=>q.reason));
}
for(const stage of [75,100,150]){
 const w=fresh(),s=w.states[0];N.enableAdaptive(w);w.autoProcurement=true;
 N.setAdaptive(w,{energy:stage,infra:stage,society:stage,economy:stage});
 for(let i=0;i<24;i++){N.tick(w);invariant(w);assert.equal(N.debt(s),0);assert.equal(N.budgetFunds(s),0);}
 assert(s.budget.adaptive.report.days===30);assert(s.budget.adaptive.yearReport.months===12);
 assert(s.pop>10000);assert(s.treasury>=0);
 console.log('PASS: adaptive stage '+stage+' · 2 years · no automatic debt.');
}
{
 const w=fresh(),s=w.states[0];N.enableAdaptive(w);
 for(const k of ['energy','infra','economy'])s.budget.adaptive.stages[k]=0;
 s.treasury=20000000;s.balance=0;
 const q=N.adaptiveRecommendations(w).projects.find(x=>x.approval&&!x.reason);
 assert(q);const old=s.treasury;
 assert(N.adaptiveBuild(w,q.id));assert.equal(s.treasury,old);
 assert.equal(N.adaptiveBuild(w,q.id,true),null);
 assert(s.treasury<old);assert.equal(N.debt(s),0);
 assert(s.budget.adaptive.monthly.builds>0);
 console.log('PASS: explicit approval for risky investments, immediate cash payment.');
}
