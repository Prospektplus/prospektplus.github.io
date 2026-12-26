import {names,roster} from './eras.js'
import {build,near,order,pop} from './sim.js'
import {dist,nav} from './world.js'
import {hostile} from './combat.js'
export function think(s,path){
 if(s.time%[45,30,20,12][s.cfg.level])return path
 for(let p=1;p<s.players.length;p++){
 const f=s.players[p],all=s.objects.filter(o=>o.p===p),base=all.find(o=>o.k==='Zentrum')
 if(!base)continue
 const workers=all.filter(o=>o.k==='Arbeiter'),army=all.filter(o=>o.mobile&&o.k!=='Arbeiter')
 const structures=new Set(all.filter(o=>!o.build).map(o=>o.k))
 const [used,max]=pop(s,p),b=all.find(o=>o.k==='Kaserne')
 const seen=s.objects.filter(o=>hostile(s,base,o)&&all.some(u=>dist(u,o)<8))
 const threat=near(seen,base,o=>dist(o,base)<10)
 if(!base.q.length&&workers.length<[8,11,14,16][s.cfg.level]+(p===2?3:0))order(s,base,'Arbeiter')
 if(!base.q.length&&workers.length>=8){
 if(!f.Werkzeuge)order(s,base,'Werkzeuge')
 else if(f.age<s.cfg.maxAge&&(!f.age||f.Schmiede))order(s,base,names[f.age+1])
 else order(s,base,'Schmiede')
 }
 const project=all.find(o=>o.build)
 if(!project&&workers.length){
 const kind=!b?'Kaserne':used>=max-2&&max<s.cfg.cap?'Haus':!all.some(o=>o.k==='Turm')&&army.length>=p?'Turm':s.cfg.wonder&&army.length>=5&&!all.some(o=>o.k==='Monument')?'Monument':
 f.age>=4&&!structures.has('Werkstatt')?'Werkstatt':f.age>=11&&!structures.has('Flugplatz')?'Flugplatz':
 f.age>=2&&!structures.has('Akademie')?'Akademie':null
 if(kind){
 for(const [dx,dy] of [[2,0],[0,-2],[-2,0],[3,1],[0,3],[-3,0],[1,-3],[3,3],[-3,3],[2,4],[-1,-3],[-4,3],[2,-3],[-1,4],[3,-2],[4,-1],[1,4],[2,-4]]){
 if(build(s,path,[workers[0]],kind,{x:f.x+dx,y:f.y+dy})){path=nav(s);break}
 }}
 }else if(project&&workers.length&&!workers.some(o=>o.q[0]?.id===project.id))workers[0].q=[{id:project.id}]
 for(const shop of all)if(!shop.build&&!shop.q.length){
 if(shop.k==='Akademie'){
 for(const k of ['Ernte','Optik','Mauerwerk'])if(!f[k]&&order(s,shop,k))break
 }else if(['Werkstatt','Flugplatz'].includes(shop.k)){
 const options=roster(f,shop)
 const next=seen.some(o=>['Helikopter','Drohne','Impulsjäger'].includes(o.k))&&options.includes('Flak')?'Flak':options[f.made%options.length]
 if(next)order(s,shop,next)
 }}
 const demand=[0,1,0,1,4,3,0,2,1,0,4,3,0,1,0,2]
 workers.forEach((w,i)=>{
 if(w.q.length)return
 const r=demand[i%demand.length]
 const spot=near(s.objects,w,o=>o.k!=='Fisch'&&o.r===r&&o.amount&&!o.build&&(o.p<0||o.p===p)&&dist(w,o)<12)
 if(spot){
 const depot=near(all,spot,d=>['Zentrum','Lager'].includes(d.k))
 if(!project&&depot&&dist(spot,depot)>8&&f.stock[1]>=130&&!s.objects.some(o=>o.p===p&&o.build)){
 for(const [x,y] of [[2,0],[0,2],[-2,0],[0,-2]]){
 const camp=build(s,path,[w],'Lager',{x:spot.x+x,y:spot.y+y})
 if(camp){path=nav(s);w.q.push({id:spot.id});return}
 }}
 w.q=[{id:spot.id}]
 }
 else if(r!==0){
 const frontier=near(s.objects,w,o=>o.p<0&&o.k!=='Fisch'&&o.r===r&&all.some(a=>dist(a,o)<8))
 if(frontier){w.q=[{id:frontier.id}];return}
 const fallback=near(s.objects,w,o=>o.p<0&&o.k!=='Fisch'&&o.amount&&dist(w,o)<12)
 if(fallback)w.q=[{id:fallback.id}]
 }
 else if(r===0&&f.stock[1]>=45){
 for(let dx=-4;dx<=4;dx++)if(build(s,path,[w],'Feld',{x:f.x+dx,y:f.y-1})){path=nav(s);break}
 }
 })
 if(b&&!b.q.length){
 const counter={Speer:'Bogen',Bogen:'Reiter',Reiter:'Speer'}[threat?.k]
 const extra=roster(f,b).at(-1)
 const choice=f.age&&f.made%4===0&&extra||s.cfg.level>=2&&counter||['Speer','Bogen','Reiter'][(f.made+p)%3]
 if(!order(s,b,choice))order(s,b,'Speer')
 }
 const target=near(s.players,base,g=>g!==f&&(!s.players.indexOf(g)||s.cfg.ffa)&&s.objects.some(o=>o.k==='Zentrum'&&o.p===s.players.indexOf(g)))
 for(const u of army){
 if(threat&&dist(u,base)<16){u.q=[{id:threat.id}];continue}
 if(u.q.length||!target||s.cfg.level===0&&s.time<1800)continue
 const weak=near(seen,u,o=>o.hp<100||o.k==='Zentrum')
 if(weak)u.q=[{id:weak.id}]
 else if(army.length>=[4,8,6][p-1]||used>=s.cfg.cap||u===army[0]){
 const goal=[[0,1],[1,0],[0,-1],[-1,0],[2,1],[-2,-1]].map(([dx,dy])=>({x:target.x+dx,y:target.y+dy})).find(path.free)
 if(goal)u.q=[{...goal,attack:true}]
 }
 }
 }
 return path
}
