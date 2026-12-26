import {dist} from './world.js'
export const units={
 Speer:[95,[45,20,0,0,10],11,2.4,14,10,1.35,2,'Reiter'],
 Bogen:[52,[30,40,0,10],13,2.35,10,13,5,0,'Speer'],
 Reiter:[130,[75,0,0,25,15],18,3.8,16,9,1.4,1,'Bogen'],
 Turm:[430,[0,80,105],22,0,16,13,6,3,'Bogen']
}
export const hostile=(s,a,b)=>a.p>=0&&b.p>=0&&a.p!==b.p&&(s.cfg.ffa||!a.p||!b.p)
export function fight(s,o,path,byId,walk,near){
 const stats=units[o.k]
 if(!stats)return false
 const a=o.q[0],explicit=byId.get(a?.id)
 if(a&&!a.id&&!a.attack&&!a.patrol)return false
 const range=stats[6]
 let t=explicit
 if(!t||!hostile(s,o,t)){
 t=near(s.objects,o,b=>hostile(s,o,b)&&b.hp>0&&dist(o,b)<=(o.hold||!o.mobile?range:Math.max(range,4.5)))
 }
 if(!t)return false
 if(dist(o,t)>range){
 if(o.mobile&&!o.hold)walk(path,o,{x:Math.round(t.x),y:Math.round(t.y)},range)
 }else if(o.cd<=s.time){
 const damage=(stats[4]+(s.players[o.p].Schmiede?4:0))*(t.k===stats[8]?2:1)
 t.hp=Math.max(0,t.hp-Math.max(1,damage-(units[t.k]?.[7]||0)))
 o.cd=s.time+stats[5]
 if(!t.hp){s.players[o.p].kills++;s.players[t.p].lost++;if(a?.id===t.id)o.q.shift()}
 }
 return true
}
