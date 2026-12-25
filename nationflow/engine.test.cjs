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
