import {start,add,tick} from './sim.js'
import {nav} from './world.js'
const count=Number(process.argv[2]||360)
const s=start({n:80,bots:3,rich:1,cap:count/4,river:true})
let path=nav(s)
for(let p=0;p<4;p++){
 const f=s.players[p]
 for(let i=0;i<count/4-5;i++){
 const u=add(s,p,['Speer','Bogen','Reiter'][i%3],f.x,f.y+1)
 u.q=[{x:40,y:33,attack:true}]
 }
}
const times=[]
for(let i=0;i<360;i++){
 const t=performance.now()
 path=tick(s,path)
 times.push(performance.now()-t)
}
times.sort((a,b)=>a-b)
console.log(count,"starting units",'360 ticks without renderer, UI, fog or AI. ms median / p95 / max',times[180],times[342],times[359])
