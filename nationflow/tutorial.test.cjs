/* Tutorial/controller regression test in a minimal DOM harness. No dependencies. */
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const N=require('./engine.js'),source=fs.readFileSync(path.join(__dirname,'app.js'),'utf8'),key='prospektplus:nationflow:v1';
function harness(saved){
 const nodes=new Map(),storage=saved?{[key]:JSON.stringify(saved)}:{};
 function el(id){if(nodes.has(id))return nodes.get(id);const e={id,innerHTML:'',value:'',textContent:'',style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},insertAdjacentHTML(){},open:false,close(){this.open=false},showModal(){this.open=true}};nodes.set(id,e);return e}
 const document={hidden:false,querySelector:el,querySelectorAll:()=>[],addEventListener(){}};
 const context={NF:N,NFMap:{draw(){}},document,window:{addEventListener(){},scrollTo(){}},navigator:{},location:{protocol:'http:'},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},performance:{now:()=>0},requestAnimationFrame(){},setTimeout(){},clearTimeout(){},console};
 vm.createContext(context);vm.runInContext(source,context);return {run:x=>vm.runInContext(x,context),el,read:()=>JSON.parse(storage[key])};
}
function click(h,action){h.run('handleAction('+JSON.stringify(action)+')')}
function fresh(){
 const h=harness();h.run("handleAction('new');config.name='Testland';config.capital='Testhafen';handleAction('setup-next');handleAction('setup-next');handleAction('setup-next')");
 assert.equal(h.read().tutorial.status,'active');assert.equal(h.read().tutorial.step,0);assert(h.el('#main').innerHTML.includes('Willkommen in Testland'));return h;
}
let h=fresh(),initial=h.read();
assert.equal(initial.viewMode,'simple');assert.equal(initial.autoProcurement,true);
assert(!h.el('#app').innerHTML.includes('Hauptnavigation'));
assert(h.el('#app').innerHTML.includes('Tutorial überspringen'));
click(h,'speed:10');h.run('frame(100000)');assert.equal(h.run('world.month'),0);assert.equal(h.run('world.speed'),0);
click(h,'tutorial-next');assert.equal(h.read().tutorial.step,1);assert(h.el('#main').innerHTML.includes('keine Rohstoffe'));
const restored=harness(h.read());click(restored,'resume');assert.equal(restored.run('world.tutorial.step'),1);
click(restored,'tutorial-next');click(restored,'tutorial-month');assert.equal(restored.read().month,1);click(restored,'tutorial-month');assert.equal(restored.read().month,1);
click(restored,'tutorial-next');assert.equal(restored.read().tutorial.status,'done');assert(restored.el('#main').innerHTML.includes('Dein Staat'));assert.equal(restored.read().speed,0);
assert(restored.el('#app').innerHTML.includes('Nächster Monat'));
assert(!restored.el('#app').innerHTML.includes('10-fache Geschwindigkeit'));assert(!restored.el('#main').innerHTML.includes('Wirtschaft (BIP)'));
const done=restored.read();click(restored,'settings');assert(restored.el('#dialog').innerHTML.includes('Tutorial wiederholen'));click(restored,'tutorial-start');assert.equal(restored.read().month,done.month);assert.equal(restored.read().states[0].treasury,done.states[0].treasury);click(restored,'tutorial-skip');
for(let step=0;step<3;step++){
 const a=fresh();for(let i=0;i<step;i++)click(a,'tutorial-next');const before=a.read();
 click(a,'tutorial-skip');assert.equal(a.read().tutorial.status,'skipped');assert.equal(a.read().month,before.month);assert.equal(a.read().states[0].treasury,before.states[0].treasury);
 const resumed=harness(a.read());click(resumed,'resume');assert(!resumed.run('tutorialActive()'));
}
const legacy=N.createWorld({seed:42});N.tick(legacy);legacy.tutorial={status:'active',step:4,result:null};const old=harness(legacy);click(old,'resume');assert(old.run('tutorialActive()'));assert.equal(old.run('world.tutorial.step'),0);assert.equal(old.run('world.month'),1);assert.equal(old.run('world.states[0].treasury'),legacy.states[0].treasury);click(old,'tutorial-skip');
assert.equal(old.read().viewMode,'simple');assert.equal(old.read().autoProcurement,true);
click(old,'simple-month');assert.equal(old.read().month,2);assert.equal(old.read().speed,0);
click(old,'simple-play');assert.equal(old.read().speed,1);click(old,'simple-play');assert.equal(old.read().speed,0);
click(old,'tab:government');assert(old.el('#main').innerHTML.includes('Infrastruktur'));assert(!old.el('#main').innerHTML.includes('Ministerien'));
click(old,'government:power');assert(old.el('#main').innerHTML.includes('Solarpark'));
click(old,'simple-build:solar');assert(old.el('#dialog').innerHTML.includes('Inklusive benötigter Baumaterialien'));assert(!old.el('#dialog').innerHTML.includes('Baustoffbedarf'));
const pre=old.read().states[0].treasury;click(old,'build-confirm:solar');assert(old.read().states[0].projects.some(p=>p.id==='solar'));assert(old.read().states[0].treasury<pre);
click(old,'tab:finance');assert(old.el('#main').innerHTML.includes('Einkommensteuer'));assert(!old.el('#main').innerHTML.includes('Mehrwertsteuer'));
const oldTax=old.read().states[0].policies;click(old,'simple-tax');old.el('#simple-tax-range').value=String(oldTax.taxMid+3);click(old,'simple-tax-save');for(const k of ['taxLow','taxMid','taxHigh'])assert.equal(old.read().states[0].policies[k],oldTax[k]+3);
click(old,'tab:foreign');assert(old.el('#main').innerHTML.includes('Automatischer Handel'));assert(!old.el('#main').innerHTML.includes('Handelskontor'));
click(old,'mode:detail');assert.equal(old.read().autoProcurement,false);click(old,'tab:foreign');click(old,'foreignmode:trade');assert(old.el('#main').innerHTML.includes('Handelskontor'));click(old,'mode:simple');assert.equal(old.read().autoProcurement,true);
const resumed=harness(old.read());click(resumed,'resume');assert.equal(resumed.read().viewMode,'simple');assert.equal(resumed.read().month,old.read().month);
console.log('PASS: 3-step tutorial, skip, save migration, simple navigation, month controls, tax, construction, automatic trade, optional detailed mode and persisted save.');
