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
let h=fresh(),initial=h.read(),initialCash=initial.states[0].treasury;
assert(!h.el('#app').innerHTML.includes('Hauptnavigation'));
assert(h.el('#app').innerHTML.includes('Tutorial überspringen'));
click(h,'speed:10');h.run('frame(100000)');assert.equal(h.run('world.month'),0);assert.equal(h.run('world.speed'),0);
click(h,'tutorial-next');assert.equal(h.read().tutorial.step,1);click(h,'policy:taxLow');assert(h.el('#dialog').innerHTML.includes('Tutorial überspringen'));h.el('#policy-range').value='8';h.run("forecast('taxLow',8)");click(h,'close-dialog');assert.equal(h.read().states[0].policies.taxLow,initial.states[0].policies.taxLow);
click(h,'policy:taxLow');h.el('#policy-range').value='8';click(h,'policy-save:taxLow');assert.equal(h.read().states[0].policies.taxLow,8);
click(h,'tutorial-next');assert.equal(h.read().tutorial.step,2);click(h,'build:solar');click(h,'close-dialog');assert.equal(h.read().states[0].treasury,initialCash);
click(h,'tutorial-next');assert.equal(h.read().tutorial.step,3);click(h,'trade:grain');h.el('#trade-buy').value='70';h.el('#trade-sell').value='200';click(h,'trade-save:grain');assert.equal(h.read().states[0].orders.grain.buy,70);
const restored=harness(h.read());click(restored,'resume');assert.equal(restored.run('world.tutorial.step'),3);assert(restored.el('#main').innerHTML.includes('Lass die Wirtschaft arbeiten'));
click(restored,'tutorial-next');click(restored,'tutorial-month');assert.equal(restored.read().month,1);assert.equal(restored.read().tutorial.result.month,1);assert(restored.el('#main').innerHTML.includes('Ein Monat abgeschlossen'));click(restored,'tutorial-month');assert.equal(restored.read().month,1);
click(restored,'tutorial-back');click(restored,'tutorial-next');assert(restored.el('#main').innerHTML.includes('Ein Monat abgeschlossen'));
click(restored,'tutorial-next');click(restored,'tutorial-next');assert.equal(restored.read().tutorial.status,'done');assert(restored.el('#main').innerHTML.includes('Dein Staat'));assert.equal(restored.read().speed,0);
const done=restored.read();click(restored,'settings');assert(restored.el('#dialog').innerHTML.includes('Tutorial wiederholen'));click(restored,'tutorial-start');assert.equal(restored.read().month,done.month);assert.equal(restored.read().states[0].treasury,done.states[0].treasury);assert.equal(restored.read().tutorial.step,0);click(restored,'tutorial-skip');assert.equal(restored.read().tutorial.status,'skipped');
for(let step=0;step<6;step++){
 const a=fresh();for(let i=0;i<step;i++)click(a,'tutorial-next');
 const before=a.read();
 if(step===1)click(a,'policy:taxLow');if(step===2)click(a,'build:solar');if(step===3)click(a,'trade:grain');
 click(a,'tutorial-skip');assert.equal(a.read().tutorial.status,'skipped');assert.equal(a.read().month,before.month);assert.equal(a.read().states[0].treasury,before.states[0].treasury);assert(a.el('#main').innerHTML.includes('Dein Staat'));assert(a.el('#app').innerHTML.includes('Hauptnavigation'));assert(!a.el('#dialog').open);
 const resumed=harness(a.read());click(resumed,'resume');assert(!resumed.run('tutorialActive()'));
}
const legacy=N.createWorld({seed:42});N.tick(legacy);const old=harness(legacy);click(old,'resume');assert(old.run('tutorialActive()'));assert.equal(old.run('world.month'),1);assert.equal(old.run('world.states[0].treasury'),legacy.states[0].treasury);click(old,'tutorial-skip');assert.equal(old.read().month,1);
console.log('PASS: tutorial start, all six steps, skip at each step and from real dialogs, optional policy/build/trade, explicit one-month advancement, persisted progress, completion, restart and existing-save migration.');
