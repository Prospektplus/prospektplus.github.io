import {isAir,siege} from './eras.js'
import {dist} from './world.js'
export const units={
 Fregatte:[175,[0,115,0,45,20],20,3.3,21,14,5.5,4,'Fischerboot'],
 'U-Boot':[125,[0,0,0,100,110],24,3.8,28,16,4.2,3,'Fregatte'],
 Späher:[48,[35,10],8,4.7,6,9,1.3,0,'Arbeiter'],
 Schildwache:[160,[65,0,0,0,40],18,1.9,14,12,1.35,6,'Speer'],
 Schleuderer:[60,[45,35,20],12,2.5,17,14,4.8,1,'Schildwache'],
 Streitwagen:[115,[65,60,0,30],18,4,19,10,2,2,'Schleuderer'],
 Rammbock:[210,[0,100,0,0,60],22,1.4,28,21,1.45,7,'Mauer'],
 Armbrust:[65,[45,35,0,35],16,2.3,23,17,5.7,1,'Streitwagen'],
 Musketier:[80,[45,0,0,25,30],15,2.3,28,19,5.4,2,'Reiter'],
 Feldkanone:[115,[0,70,0,60,80],25,1.5,36,26,7.3,2,'Turm'],
 Pionier:[95,[60,0,0,30,30],16,2.7,19,12,1.4,3,'Feldkanone'],
 Panzerwagen:[200,[0,0,0,90,120],29,3.2,32,15,4,6,'Musketier'],
 Flak:[115,[0,30,0,45,75],19,2.1,18,10,6.8,2,'Drohne'],
 Helikopter:[110,[0,0,0,110,110],24,4.6,23,11,4.2,2,'Panzerwagen'],
 Drohne:[56,[0,0,0,45,65],14,5.5,15,9,4,1,'Feldkanone'],
 Impulsjäger:[115,[0,0,0,120,105],24,5.1,24,10,5,3,'Helikopter'],
 Speer:[95,[45,20,0,0,10],11,2.4,14,10,1.35,2,'Reiter'],
 Bogen:[52,[30,40,0,10],13,2.35,10,13,5,0,'Speer'],
 Reiter:[130,[75,0,0,25,15],18,3.8,16,9,1.4,1,'Bogen'],
 Turm:[430,[0,80,105],22,0,16,13,6,3,'Bogen']
}
export const hostile=(s,a,b)=>a.p>=0&&b.p>=0&&a.p!==b.p&&(s.cfg.ffa||!a.p||!b.p)
export function fight(s,o,path,byId,walk,closest){
 const stats=units[o.k]
 if(!stats)return false
 const a=o.q[0],explicit=byId.get(a?.id)
 if(a&&!a.id&&!a.attack&&!a.patrol)return false
 const f=s.players[o.p],range=stats[6]+(o.k==='Turm'&&f.age>=6?1:0)
 const valid=b=>(o.k!=='U-Boot'||['Hafen','Fregatte','U-Boot','Fischerboot'].includes(b.k))&&hostile(s,o,b)&&b.hp>0&&(!isAir(b.k)||range>=4)
 let t=explicit
 if(!t||!valid(t)){
 t=closest(o,o.hold||!o.mobile?range:Math.max(range,o.aggressive?7:4.5),valid)
 }
 if(!t)return false
 if(dist(o,t)>range){
 if(o.mobile&&!o.hold)walk(path,o,{x:Math.round(t.x),y:Math.round(t.y)},range)
 }else if(o.cd<=s.time){
 const factor=siege(o.k)&&!t.mobile?3:o.k==='Flak'&&isAir(t.k)?3:t.k===stats[8]?2:1
 const damage=(stats[4]+(f.Schmiede?4:0))*factor
 o.flash=s.time+3;o.aim={x:t.x,y:t.y}
 t.hp=Math.max(0,t.hp-Math.max(1,damage-(units[t.k]?.[7]||0)-(s.players[t.p].age===13?2:0)))
 o.cd=s.time+Math.round(stats[5]*(o.k==='Turm'&&f.bonus===2?.8:1))
 if(!t.hp){if(t.mobile){f.kills++;s.players[t.p].lost++}else{f.destroyed++;s.players[t.p].fallen++}if(a?.id===t.id)o.q.shift()}
 }
 return true
}
