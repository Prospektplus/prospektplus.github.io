import {grid,separate} from './grid.js'
import {advances,names,eligible,isAir,unlocks} from './eras.js'
import {world,dist,nav,naval} from './world.js'
export const res=['Nahrung','Holz','Stein','Gold','Eisen']
import {fight,units} from './combat.js'
export const rules={...units,
 Hafen:[380,[0,110,45],16],Fischerboot:[60,[0,65],10,2.6],
 Werkzeuge:[0,[0,70,0,45],18],Schmiede:[0,[0,0,0,60,60],20],...advances,
 Mauer:[500,[0,0,35],4],Werkstatt:[410,[0,120,60,0,50],18],Akademie:[320,[0,100,70,50],17],Flugplatz:[420,[0,130,80,0,90],25],
 Mauerwerk:[0,[0,0,110,40],18],Ernte:[0,[90,60,0,30],15],Optik:[0,[0,0,0,100,40],22],Sanitäter:[50,[55,0,0,40],14,2.7],
 Monument:[800,[300,300,250,250,100],50],Zentrum:[700,[0,240,150],35],Haus:[180,[0,55],7],Lager:[230,[0,75],9],Kaserne:[380,[0,125,35],15],Feld:[150,[0,45],6],
 Arbeiter:[45,[45],9,2.4]
}
export function start(cfg){
 const s=world(cfg.n,cfg.river)
 s.cfg=cfg;s.players=[]
 for(let p=0;p<=cfg.bots;p++){
 const x=p%2?s.n-8:7,y=p===1||p===2?s.n-8:7
 s.players.push({x,y,bonus:p?p%3:cfg.bonus??0,history:[],destroyed:0,fallen:0,stock:[220,300,120,80,80].map(a=>a*cfg.rich),made:0,lost:0,kills:0,built:0,gain:[0,0,0,0,0],age:cfg.age||0,Werkzeuge:!!cfg.age})
 add(s,p,'Zentrum',x,y)
 for(let i=-2;i<=2;i++)add(s,p,'Arbeiter',x+i,y+2)
 for(let i=0;i<5;i++)for(let j=0;j<(i===1?6:2);j++){
 const a=[[-4,-2],[3,-4],[4,2],[-3,4],[-5,1]][i]
 resource(s,i,x+a[0]+(i===1?-j:j),y+a[1])
 }}
 for(let i=0;i<s.n*s.n*.05;i++){
 const x=Math.floor(Math.random()*s.n),y=Math.floor(Math.random()*s.n)
 if(!s.tiles[y*s.n+x]&&!s.players.some(p=>dist(p,{x,y})<8)&&!s.objects.some(o=>o.x===x&&o.y===y))resource(s,Math.random()<.66?1:Math.floor(Math.random()*5),x,y)
 }
 for(let y=1;y<s.n-1;y++)for(let x=1;x<s.n-1;x++){
 if(s.tiles[y*s.n+x]===1&&(x+3*y)%7===0){
 s.objects.push({id:++s.id,p:-1,k:'Fisch',r:0,x,y,amount:900,color:0x96edff})
 }}
 for(const o of s.objects)if(o.p<0&&o.k==='Nahrung'&&s.players.every(f=>dist(f,o)>8)){
 o.k='Wild';o.amount=380
 }
 return s
}
function resource(s,i,x,y){
 s.objects.push({id:++s.id,p:-1,k:res[i],x,y,r:i,amount:i===1?220:650,color:[0xd65036,0x195332,0xc0c1ba,0xffcb38,0x655b61][i]})
}
export function add(s,p,k,x,y){
 const [, , ,speed]=rules[k],f=s.players[p]
 const hp=Math.round(rules[k][0]*(speed?1:1+(f.age>=4?.25:0)+(f.Mauerwerk?.25:0)))
 const o={id:++s.id,p,k,x,y,mobile:!!speed,hp,max:hp,q:[],load:0,cd:0}
 if(k==='Feld'){o.amount=f.Ernte?890:520;o.r=0}
 s.objects.push(o);return o
}
export function pop(s,p){
 let used=0,limit=0
 for(const o of s.objects)if(o.p===p){
 used+=o.mobile?1:o.q.filter(a=>rules[a.k]?.[3]).length
 if(!o.build)limit+=o.k==='Haus'?8:o.k==='Zentrum'?12:o.k==='Lager'&&s.players[p].age>=2?4:0
 }
 return [used,Math.min(limit,s.cfg.cap)]
}
export function near(list,a,fn){
 let best,d=Infinity
 for(const b of list)if(fn(b)&&dist(a,b)<d){best=b;d=dist(a,b)}
 return best
}
export function pay(s,p,k){
 const cost=rules[k][1],stock=s.players[p].stock
 if(cost.some((v,i)=>stock[i]<v))return false
 cost.forEach((v,i)=>stock[i]-=v);return true
}
export function order(s,b,k){
 const f=s.players[b.p]
 if(!rules[k][0]&&(f[k]||b.q.some(a=>a.k===k)))return false
 if(k==='U-Boot'&&f.age<9)return false
 if(!eligible(k,f,s,b.p))return false
 if(k==='Schmiede'&&!f.age)return false
 if(b.build||b.q.length>=6)return false
 const [used,max]=pop(s,b.p)
 if(rules[k][3]&&used>=max||!pay(s,b.p,k))return false
 b.q.push({k,left:rules[k][2]*(rules[k][3]&&f.age>=7?.8:!rules[k][0]&&f.age>=12?.65:1)});return true
}
export function build(s,path,workers,k,t){
 if(k==='Hafen'&&![[1,0],[0,1],[-1,0],[0,-1]].some(([x,y])=>path.water.free({x:t.x+x,y:t.y+y})))return
 if(workers.length&&unlocks[k]>s.players[workers[0].p].age)return
 if(k==="Monument"&&!s.cfg.wonder||!workers.length||!path.free(t)||s.objects.some(o=>dist(o,t)<.75)||!path.next(workers[0],t,1.1)||!pay(s,workers[0].p,k))return
 const b=add(s,workers[0].p,k,t.x,t.y);b.build=rules[k][2];b.hp=1
 for(const o of workers)o.q=[{id:b.id}]
 return b
}
export function walk(path,o,t,r){
 if(dist(o,t)<=r+(r?.01:.23)){o.step=null;return true}
 const air=isAir(o.k)
 const b=air?t:o.step??path.next(o,t,r)
 if(!b||!air&&!path.free(b)){o.step=null;o.q.shift();return false}
 const d=dist(o,b),v=rules[o.k][3]*.1*(o.k==='Arbeiter'&&o.age>=11?1.35:1)
 if(d<=v){o.x=b.x;o.y=b.y;o.step=null}
 else{o.x+=(b.x-o.x)*v/d;o.y+=(b.y-o.y)*v/d;o.step=b}
 return false
}
export function tick(s,path){
 s.time++
 const list=s.objects,byId=new Map(list.map(o=>[o.id,o]))
 const closest=grid(list)
 let dirty=false
 for(const o of list){
 if(o.p>=0)o.age=s.players[o.p].age
 if(o.p<0||o.build||o.hp<=0)continue
 const f=s.players[o.p],a=o.q[0]
 const route=naval(o.k)?path.water:path
 if(fight(s,o,route,byId,walk,closest))continue
 if(!o.mobile){
 if(a&&(a.left-=.1)<=0){
 if(!rules[a.k][0]){
 f[a.k]=true
 if(names.includes(a.k))f.age=names.indexOf(a.k)
 if(a.k==='Mauerwerk'||names.indexOf(a.k)===4){
 for(const b of list)if(b.p===o.p&&!b.mobile){
 const extra=Math.round(rules[b.k][0]*.25);b.hp+=extra;b.max+=extra
 }}
 o.q.shift();continue
 }
 const points=[[1,0],[0,1],[-1,0],[0,-1]].map(([x,y])=>({x:x+o.x,y:y+o.y})).filter(naval(a.k)?path.water.free:path.free)
 const t=points.find(p=>!list.some(u=>u.mobile&&dist(u,p)<.65))||points[0]
 if(!t)continue
 const u=add(s,o.p,a.k,t.x,t.y);f.made++;o.q.shift()
 if(o.rally)u.q.push({...o.rally})
 }
 continue
 }
 if(o.k==='Sanitäter'&&!a&&s.time%10===0){
 const friend=near(list,o,b=>b.p===o.p&&b!==o&&b.mobile&&b.hp>0&&b.hp<b.max&&dist(b,o)<=4)
 if(friend)friend.hp=Math.min(friend.max,friend.hp+9)
 }
 if(!a)continue
 const t=byId.get(a.id)
 if(!a.id){if(walk(route,o,a,0)){if(a.patrol){const back=a.patrol;a.patrol={x:a.x,y:a.y};Object.assign(a,back)}else o.q.shift()};continue}
 if(o.load&&(o.load>=((f.Werkzeuge?15:10)+(f.bonus===1?4:0)+(f.age>=3?5:0))||!t||o.kind!==t.r||!t.amount)){
 const depot=near(list,o,b=>b.p===o.p&&!b.build&&(o.k==='Fischerboot'?b.k==='Hafen':['Zentrum','Lager'].includes(b.k)))
 if(depot&&walk(route,o,depot,1.1)){f.stock[o.kind]+=o.load;f.gain[o.kind]+=o.load;o.load=0}
 continue
 }
 if(!t){o.q.shift();continue}
 if(!['Arbeiter','Fischerboot'].includes(o.k)){o.q.shift();continue}
 if((o.k==='Fischerboot')!==(t.k==='Fisch')){o.q.shift();continue}
 if(!walk(route,o,t,1.1))continue
 if(t.k==='Wild'&&!t.hunted){
 t.hunted=true
 t.amount-=Math.min(5,t.amount-1)
 o.cd=s.time+25
 }
 if(o.cd>s.time)continue
 if(t.build){
 const work=.1*(f.bonus===0?1.25:1)*(f.age>=5?1.2:1)
 t.build=Math.max(0,t.build-work);t.hp=Math.min(t.max,t.hp+t.max*work/rules[t.k][2])
 if(!t.build){f.built++;if(t.k!=='Feld')o.q.shift()}
 }else if(t.amount>0){
 if(s.time%(f.age>=8?3:f.Werkzeuge?4:5)===0){o.load++;o.kind=t.r;t.amount--;if(!t.amount)dirty=true}
 }else if(!t.mobile&&t.hp<t.max&&f.stock[1]>=1){
 if(s.time%5===0){f.stock[1]--;t.hp=Math.min(t.max,t.hp+(f.age>=10?20:10))}
 }else o.q.shift()
 }
 if(s.time%2===0)separate(list,path,u=>isAir(u.k)?2:naval(u.k)?1:0)
 if(s.time%600===0)for(const [p,f] of s.players.entries()){
 const troops=list.filter(o=>o.p===p&&o.mobile&&o.k!=='Arbeiter').length
 f.history.push([s.time/600,f.gain.reduce((a,b)=>a+b,0),troops,f.age])
 }
 s.objects=list.filter(o=>o.amount!==0&&o.hp!==0)
 return dirty||list.length!==s.objects.length?nav(s):path
}
