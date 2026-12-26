import assert from 'node:assert/strict'
import {start,build,order,tick,pop} from './sim.js'
import {nav} from './world.js'
const cfg={n:48,river:true,bots:1,cap:60,rich:1}
const s=start(cfg),[b,w]=s.objects
let path=nav(s)
function run(n){while(n--)path=tick(s,path)}
w.q=[{id:s.objects.find(o=>o.r===1).id}]
run(40);assert.equal(s.players[0].stock[1],300)
run(200);assert.ok(s.players[0].stock[1]>300)
assert.ok(build(s,path,[w],'Haus',{x:7,y:5}))
path=nav(s);run(200);assert.deepEqual(pop(s,0),[5,20])
assert.ok(order(s,b,'Arbeiter'));run(100);assert.equal(s.players[0].made,1)
console.log('Economy OK')
import {add} from './sim.js'
const spear=add(s,0,'Speer',9,11),horse=add(s,1,'Reiter',10,11)
run(65);assert.ok(spear.hp>0);assert.equal(horse.hp,0)
console.log('Combat OK')
import {think} from './ai.js'
const game=start({...cfg,bots:3,level:2})
let routes=nav(game)
for(let i=0;i<1300;i++)routes=tick(game,think(game,routes))
for(const f of game.players.slice(1)){
 console.log(f.made,f.built,f.gain)
 assert.ok(f.made>=4&&f.built>=1&&f.gain[0]>0)
}
const lab=start({...cfg,maxAge:1,rich:3})
let l=nav(lab)
const center=lab.objects[0]
assert.equal(order(lab,center,'Metallzeit'),false)
add(lab,0,'Kaserne',8,8)
assert.ok(order(lab,center,'Werkzeuge'))
for(let i=0;i<190;i++)l=tick(lab,l)
assert.ok(order(lab,center,'Metallzeit'))
for(let i=0;i<360;i++)l=tick(lab,l)
assert.equal(lab.players[0].age,1)
console.log('Research OK')
import {outcome} from './outcome.js'
const end=start({...cfg,wonder:true})
add(end,0,'Monument',4,4)
assert.equal(outcome(end),'')
end.time=1200
assert.equal(outcome(end),'Sieg')
end.objects.shift()
assert.equal(outcome(end),'Niederlage')
console.log('Victory OK')
const match=start({...cfg,level:1,maxAge:1})
let board=nav(match)
while(match.time<4500&&!outcome(match))board=tick(match,think(match,board))
assert.equal(outcome(match),'Niederlage')
console.log('AI conquest OK',match.time)
