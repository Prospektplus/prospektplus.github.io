import {eras,names,bonus,bonuses,roster,unlocks,school,isAir} from './eras.js'
import {world,nav,dist,naval} from './world.js'
import {renderer} from './view.js'
const $=id=>document.getElementById(id),scene=$('scene'),map=$('map'),ctx=map.getContext('2d'),panel=$('panel')
const draw=initGraphics(),keys=new Set()
let s=world(48,true),cam={x:10,y:12,z:50},selected=[],groups={},drag,edge={},mode='',quality=1,colors=[0x318cff,0xe94c39,0xd78c20,0x964bd4],path=nav(s)
const point=e=>({x:cam.x+(e.clientX-innerWidth/2)/cam.z,y:cam.y+(e.clientY-innerHeight/2)/(.72*cam.z)})
const at=o=>({x:Math.round(o.x),y:Math.round(o.y)})
const own=()=>s.objects.filter(o=>o.p===0&&selected.includes(o.id))
const focus=p=>{cam.x=Math.max(0,Math.min(s.n-1,p.x));cam.y=Math.max(0,Math.min(s.n-1,p.y))}
function initGraphics(){
 try{return renderer(scene)}catch(err){document.body.textContent='Epochs benötigt WebGL 2. Bitte Hardwarebeschleunigung im Browser prüfen. '+err.message;throw err}
}
let pointer
function hit(p){
 return s.objects.filter(o=>visible(o)&&Math.abs(o.x-p.x)<.54&&p.y<=o.y+.5&&p.y>=o.y-(isAir(o.k)?2.4:o.mobile?1.25:1.8)).sort((a,b)=>b.y-a.y)[0]
}
function visible(o){return !s.light||s.light[Math.round(o.y)*s.n+Math.round(o.x)]===1}
scene.oncontextmenu=e=>e.preventDefault()
scene.onmousedown=e=>{
 if(e.button===2&&mode){mode='';return}
 if(e.button===2){command(point(e),e.shiftKey);return}
 if(e.button===0)drag={x:e.clientX,y:e.clientY}
}
window.onmousemove=e=>{
 pointer=e.target===scene?point(e):null
 edge=e.target===scene&&!drag?{x:e.clientX<8?-1:e.clientX>innerWidth-9?1:0,y:e.clientY<8?-1:e.clientY>innerHeight-9?1:0}:{}
 if(pointer&&!panel.open){
 const hovered=hit(pointer)
 scene.style.cursor=mode?'crosshair':hovered?.p>0?'crosshair':hovered?'pointer':'default'
 }
 if(!drag)return
 const f=$('frame');f.hidden=false
 Object.assign(f.style,{left:Math.min(drag.x,e.clientX)+'px',top:Math.min(drag.y,e.clientY)+'px',width:Math.abs(drag.x-e.clientX)+'px',height:Math.abs(drag.y-e.clientY)+'px'})
}
window.onmouseup=e=>{
 if(!drag)return
 const a=point({clientX:drag.x,clientY:drag.y}),b=point(e)
 drag=null;$('frame').hidden=true
 if(mode){command(b,e.shiftKey);return}
 let list=dist(a,b)<.16?[hit(b)].filter(Boolean):s.objects.filter(o=>o.mobile&&o.p===0&&(o.x-a.x)*(o.x-b.x)<=0&&(o.y-.35-a.y)*(o.y-.35-b.y)<=0)
 if(!e.shiftKey)selected=[]
 selected=[...new Set([...selected,...list.map(o=>o.id)])]
}
scene.ondblclick=e=>{
 const a=hit(point(e))
 if(a?.p===0)selected=s.objects.filter(o=>o.k===a.k&&!o.p&&Math.abs(o.x-cam.x)*cam.z<innerWidth/2&&Math.abs(o.y-cam.y)*cam.z*.72<innerHeight/2).map(o=>o.id)
}
scene.onwheel=e=>cam.z=Math.max(16,Math.min(96,cam.z*Math.exp(-e.deltaY*.001)))
map.onmousedown=map.onmousemove=e=>{if(e.buttons===1)focus({x:e.offsetX*s.n/map.clientWidth,y:e.offsetY*s.n/map.clientHeight})}
window.onkeydown=e=>{
 if(panel.open)return
 const k=e.key.toLowerCase()
 if(/^\d$/.test(k)){e.preventDefault();if(e.ctrlKey)groups[k]=selected.slice();else selected=groups[k]||[]}
 else if(k==='tab'){e.preventDefault();const o=s.objects.find(o=>!o.p&&o.k==='Arbeiter'&&!o.q?.length);if(o){focus(o);selected=[o.id]}}
 else if(!e.repeat)shortcut(k)
 keys.add(k)
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
window.onblur=()=>{keys.clear();edge={};drag=null;$('frame').hidden=true}
let lastMap=-Infinity
function paint(dt){
 if(!panel.open&&!drag){
 const speed=dt*480/cam.z
 focus({x:cam.x+speed*((edge.x||0)+keys.has('arrowright')-keys.has('arrowleft')),y:cam.y+speed*((edge.y||0)+keys.has('arrowdown')-keys.has('arrowup'))})
 }
 const ghost=pointer&&buildings.includes(mode)?at(pointer):null
 if(ghost)ghost.ok=path.free(ghost)&&visible(ghost)&&!s.objects.some(o=>dist(o,ghost)<.75)&&(mode!=='Hafen'||[[1,0],[0,1],[-1,0],[0,-1]].some(([x,y])=>path.water.free({x:ghost.x+x,y:ghost.y+y})))
 draw(s,cam,selected,colors,quality,ghost)
 if(performance.now()-lastMap<100&&active)return
 lastMap=performance.now()
 const r=192/s.n
 for(let i=0;i<s.tiles.length;i++){
 ctx.fillStyle=['#657d45','#367e92','#aaa99b'][s.tiles[i]]
 ctx.globalAlpha=1;ctx.fillRect(i%s.n*r,Math.floor(i/s.n)*r,r+.4,r+.4)
 ctx.globalAlpha=1-(s.light?.[i]??1);ctx.fillStyle='#061320';ctx.fillRect(i%s.n*r,Math.floor(i/s.n)*r,r+.4,r+.4)
 }
 ctx.globalAlpha=1
 for(const o of s.objects)if(visible(o)){ctx.fillStyle='#'+(colors[o.p]??o.color??0x194425).toString(16).padStart(6,'0');ctx.fillRect(o.x*r,o.y*r,r,r)}
 ctx.strokeStyle='white';const w=innerWidth*r/cam.z,h=innerHeight*r/cam.z/.72;ctx.strokeRect(cam.x*r-w/2,cam.y*r-h/2,w,h)
}
import {start,rules,res,tick,pop,build,order} from './sim.js'
import {outcome} from './outcome.js'
import {think} from './ai.js'
const buildings=[...Object.keys(unlocks),'Hafen','Haus','Kaserne','Feld','Lager','Turm','Monument']
let paused=false,line=false,active=false,fps=0,lastText='',timer
const btn=(parent,name,fn)=>{
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>{b.blur();fn()};parent.append(b);return b
}
function say(t){clearTimeout(timer);$('note').textContent=t;timer=setTimeout(()=>$('note').textContent='',3200)}
function command(p,append){
 const t=at(p),target=hit(p),units=own(),action=mode
 mode=''
 if(buildings.includes(action)){
 if(path.free(t)&&visible(t)&&build(s,path,units.filter(o=>o.k==='Arbeiter'),action,t)){path=nav(s);say('Bau begonnen')}
 else say('Freien, sichtbaren Bauplatz und Vorräte prüfen')
 return
 }
 const squad=units.filter(o=>o.mobile),width=line?squad.length:Math.ceil(Math.sqrt(squad.length))
 for(const o of units){
 if(o.k==='Hafen'&&path.water.free(t)){o.rally=t;say('Sammelpunkt im Wasser gesetzt');continue}
 if(!o.mobile){if(['Zentrum','Kaserne','Akademie','Flugplatz','Werkstatt'].includes(o.k)&&path.free(t)){o.rally=t;say('Sammelpunkt gesetzt')}continue}
 const i=squad.indexOf(o)
 let a={x:t.x+i%width-Math.floor(width/2),y:t.y+Math.floor(i/width)}
 const traversable=isAir(o.k)?b=>b.x>=0&&b.y>=0&&b.x<s.n&&b.y<s.n:naval(o.k)?path.water.free:path.free
 if(!traversable(a))a={...t}
 if(o.k==='Fischerboot'&&target?.k==='Fisch')a={id:target.id}
 else if(target&&!action&&target.id!==o.id&&target.k!=='Fisch'&&((target.p>0&&rules[o.k][4])||(o.k==='Arbeiter'&&target.p<=0&&!target.mobile)))a={id:target.id}
 else if(!traversable(a)){say('Ziel blockiert');continue}
 if(action==='Angriff')a.attack=true
 if(action==='Patrouille')a.patrol=at(o)
 o.hold=false
 if(a.id&&target&&isAir(target.k)&&(rules[o.k][6]||0)<4){say('Luftziele brauchen Fernkampf');continue}
 if(!append){o.q=[];o.step=null}
 o.q.push(a)
 }
}
function shortcut(k){
 if(k==='escape'){if(!mode)selected=[];mode=''}
 if(k===' ')paused=!paused
 if(k==='t')tree()
 if(k==='h')focus(s.players[0])
 if(k==='a'&&own().some(o=>o.mobile))mode='Angriff'
 if(k==='p'&&own().some(o=>o.mobile))mode='Patrouille'
 if(k==='s')for(const o of own())if(o.mobile){o.q=[];o.hold=true}
 if(k==='b'&&own().some(o=>o.k==='Arbeiter'))mode='Kaserne'
 if(k==='v'&&own()[0]?.k==='Zentrum')train(own()[0],'Arbeiter')
}
function train(o,k){if(!order(s,o,k))say((names.includes(k)?'Werkzeuge und Kaserne nötig · ':'')+price(k)+' · Limit prüfen')}
const price=k=>rules[k][1].map((v,i)=>v?v+' '+res[i]:'').filter(Boolean).join(' · ')
const age=f=>names[f.age]
function hud(){
 const f=s.players[0],list=own(),o=list[0]||s.objects.find(u=>selected.includes(u.id)&&visible(u))
 $('stock').textContent=res.map((r,i)=>r+' '+f.stock[i]).join('   ·   ')+'   |   Volk '+pop(s,0).join('/')+'   |   '+age(f)+' · '+Math.floor(s.time/600)+':'+String(Math.floor(s.time/10)%60).padStart(2,'0')+(localStorage.epochsFPS==='Ja'?'   ·   '+fps+' FPS':'')
 $('pause').textContent=paused?'Weiter':'Pause'
 $('speed').textContent=s.cfg.speed+'×'
 $('info').textContent=mode?mode+' · Ziel wählen (Esc)':!o?'Einheit oder Gebäude wählen':(list.length>1?list.length+' ausgewählt · ':'')+o.k+(o.p<0?' · '+o.amount:' · '+Math.ceil(o.hp)+'/'+o.max+' LP'+(o.build?' · Bau '+Math.ceil(o.build)+' s':o.mobile?' · '+(o.load?o.load+' '+res[o.kind]:o.hold?'Hält Position':o.q.length+' Befehle'):o.q.map(a=>' · '+a.k+' '+Math.ceil(a.left)+' s').join('')))
 if(o&&o.p===0&&o.mobile&&rules[o.k][4])$('info').textContent+=' · Angriff '+rules[o.k][4]+' · Reichweite '+rules[o.k][6]
 const monument=s.objects.filter(b=>b.deadline).sort((a,b)=>a.deadline-b.deadline)[0]
 if(monument)$('stock').textContent+=' · Monument P'+(monument.p+1)+' · '+Math.ceil((monument.deadline-s.time)/10)+' s'
 const key=[selected.join(','),o?.id,!!o?.build,f.age,f.Werkzeuge,f.Schmiede,f.Mauerwerk,f.Optik,f.Ernte,list[0]?.aggressive,line].join('/')
 if(key===lastText)return
 lastText=key
 const menu=$('orders');menu.replaceChildren()
 if(!o||o.p||o.build)return
 const action=(name,fn)=>btn(menu,name,fn)
 if(o.mobile){
 if(list.some(u=>u.k==='Arbeiter'))for(const k of buildings.filter(k=>(k!=="Monument"||s.cfg.wonder)&&!(unlocks[k]>f.age)))action(k,()=>mode=k).title=price(k)+' · '+rules[k][2]+' s'
 if(list.some(u=>u.mobile&&rules[u.k][4])){
 action(o.aggressive?'Aggressiv':'Defensiv',()=>{const v=!o.aggressive;for(const u of list){u.aggressive=v;u.hold=false}})
 action('Angriff [A]',()=>mode='Angriff');action('Patrouille [P]',()=>mode='Patrouille')
 }
 action('Halten [S]',()=>shortcut('s'));action(line?'Linie':'Block',()=>line=!line)
 }else{
 const options=o.k==='Zentrum'?['Arbeiter',!f.Werkzeuge&&'Werkzeuge',f.age<s.cfg.maxAge&&names[f.age+1],f.age&&!f.Schmiede&&'Schmiede']:roster(f,o)
 for(const k of options.filter(Boolean))action(k,()=>train(o,k)).title=price(k)+' · '+rules[k][2]+' s · '+({Mauerwerk:'25 % mehr Gebäude-LP',Ernte:'370 Nahrung mehr je neuem Feld',Optik:'Sicht +2',Sanitäter:'Heilt in Ruhe Verbündete im Umkreis',Werkzeuge:'Schneller sammeln und mehr tragen',Schmiede:'Schaden +4'}[k]|| (rules[k][4]?'Schaden '+rules[k][4]+' · Reichweite '+rules[k][6]:''))
 }
}
function dialog(html,buttons){
 keys.clear();edge={};panel.innerHTML=html
 for(const [label,fn] of Object.entries(buttons))btn(panel,label,fn)
 panel.scrollTop=0;if(!panel.open)panel.showModal()
}
panel.oncancel=e=>{e.preventDefault();if(active)panel.close();else home()}
function home(){
 $('bar').hidden=true;document.querySelector('footer').hidden=true; $('note').textContent=''
 active=false;selected=[];s=start({n:48,bots:1,rich:1,river:true});cam={x:7,y:8,z:49};paint(0)
 dialog('<h1>EPOCHS</h1><h3>Rise of Civilizations</h3>',{'Neues Spiel':setup,'Spiel laden':loadMenu,Einstellungen:settings,Spielanleitung:help,'Zurück zu ProspektPlus':()=>location.assign('../')})
}
function select(id,label,opts,value){
 return '<label>'+label+'<select id="'+id+'">'+opts.map(x=>'<option '+(x==value?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
}
const val=id=>$(id).value
function settings(){
 dialog('<h2>Einstellungen</h2>'+select('quality','Renderauflösung',['100%','75%','50%'],quality*100+'%')+select('fps','FPS anzeigen',['Nein','Ja'],localStorage.epochsFPS),{Übernehmen:()=>{
 quality=parseInt(val('quality'))/100;localStorage.epochsQuality=quality;localStorage.epochsFPS=val('fps');active?panel.close():home()
 }})
}
function setup(){
 const levels=['Leicht','Normal','Schwer','Experte'],ages=names
 dialog('<h2>Freies Gefecht</h2>'+select('bots','Computergegner',[1,2,3])+select('level','Schwierigkeit',levels,'Normal')+select('ffa','Parteien',['Alle gegen dich','Jeder gegen jeden'])+select('n','Kartenbreite',[48,64,80])+select('river','Gelände',['Flussfurten','Bergsee'])+select('first','Start',ages)+select('last','Ende',ages,ages.at(-1))+select('cap','Bevölkerung',[40,60,90,125,250],60)+select('rich','Startvorräte',[1,2,3])+select('pace','Tempo',[.5,1,1.5,2],1)+select('color','Farbe',['Blau','Violett','Türkis'])+select('civ','Schwerpunkt',bonus)+select('victory','Sieg',['Zentren zerstören','Zentren oder Monument']),{'Gefecht starten':()=>{
 const cfg={bonus:$('civ').selectedIndex,bots:+val('bots'),level:levels.indexOf(val('level')),ffa:$('ffa').selectedIndex,n:+val('n'),river:!$('river').selectedIndex,age:$('first').selectedIndex,maxAge:$('last').selectedIndex,cap:+val('cap'),rich:+val('rich'),speed:+val('pace'),color:[0x318cff,0xae4ae8,0x14bcb5][$('color').selectedIndex],wonder:$('victory').selectedIndex}
 if(cfg.age>cfg.maxAge)cfg.maxAge=cfg.age
 begin(start(cfg),{x:7,y:8,z:49},{})
 },Zurück:home})
 $('first').onchange=()=>{if($('first').selectedIndex>$('last').selectedIndex)$('last').selectedIndex=$('first').selectedIndex}
 $('last').onchange=()=>{if($('first').selectedIndex>$('last').selectedIndex)$('first').selectedIndex=$('last').selectedIndex}
}
function help(){
 dialog('<h2>Dein erstes Gefecht</h2><p>Ziehe einen Rahmen um die fünf Arbeiter. Rechtsklick auf rote Beeren, Bäume oder Erz startet den Abbau. Verteile die Arbeit und errichte eine Kaserne. Häuser schaffen Platz für acht Personen. Ein Lager verkürzt Wege. Baue einen Hafen unmittelbar am Wasser. Wähle ein Fischerboot und klicke mit rechts auf einen Fischschwarm. Fregatten beschießen das Ufer. U-Boote greifen nur Schiffe und Häfen an.</p><p>Speer schlägt Reiter, Reiter schlägt Bogen, Bogen schlägt Speer. Zerstöre die gegnerischen Zentren und schütze dein eigenes. Im Monumentmodus gewinnt auch, wer ein fertiges Monument 120 Sekunden hält. Die anderen Siedlungen liegen in den Ecken.</p><p>Im Zentrum erhöhen Werkzeuge Traglast und Sammeltempo. Kaserne und Werkzeuge ermöglichen die Metallzeit. Die Schmiede erhöht den Schaden um vier.</p><p>Shift erweitert Auswahl oder Befehle. Strg + Ziffer speichert Gruppen. Tab findet freie Arbeiter. H zentriert die Kamera. T zeigt den Technologiebaum. B baut eine Kaserne, V bildet im Zentrum Arbeiter aus. Leertaste pausiert. Rechtsklick bricht die Bauplatzwahl ab. Rechtsklick mit ausgewählter Produktionsstätte setzt den Sammelpunkt. Preise siehst du beim Überfahren der Knöpfe.</p>',{Zurück:()=>active?panel.close():home()})
}
function save(slot){
 try{localStorage.setItem('epochs2'+slot,JSON.stringify({s,cam,groups}));say('Lokal gespeichert');return true}
 catch{say('Speichern fehlgeschlagen')}
}
function loadMenu(){
 const buttons={}
 for(const slot of ['Manuell','Automatisch'])if(localStorage.getItem('epochs2'+slot))buttons[slot]=()=>{
 try{const data=JSON.parse(localStorage.getItem('epochs2'+slot));if(!data.s?.players||!data.cam)throw Error();begin(data.s,data.cam,data.groups)}catch{dialog('<h2>Spielstand nicht lesbar</h2>',{Zurück:home})}
 }
 dialog('<h2>Spiel laden</h2>'+(Object.keys(buttons).length?'':'Noch kein lokaler Spielstand vorhanden.'),{...buttons,Zurück:home})
}
function diplomacy(){
 dialog('<h2>Parteien</h2><p>'+(s.cfg.ffa?'Jeder gegen jeden':'Die Computer bilden ein Bündnis')+'</p>'+s.players.map((f,i)=>'<p style="border-left:6px solid #'+colors[i].toString(16)+';padding-left:12px">'+(i?'Computer '+i+' · Feind':'Dein Reich')+' · '+bonus[f.bonus]+' · '+(s.objects.some(o=>o.p===i&&o.k==='Zentrum')?'aktiv':'ausgeschieden')+'</p>').join(''),{Weiter:()=>panel.close()})
}
function tree(){
 const f=s.players[0]
 dialog('<h2>Entwicklung</h2><p>'+bonus[f.bonus]+' · '+bonuses[f.bonus]+'</p><p>Werkzeuge und eine fertige Kaserne ermöglichen den Aufstieg im Zentrum. Jede Stufe setzt die vorige voraus.</p>'+eras.slice(0,s.cfg.maxAge+1).map(([name,u,hint],i)=>'<p><b>'+(i===f.age?'◆ ':i<f.age?'✓ ':'')+(i+1)+' · '+name+'</b><br>'+u+' · '+school(u)+'<br>'+hint+'<br><small>'+(i?price(name):'')+'</small></p>').join(''),{Weiter:()=>panel.close()})
}
function stats(result){
 dialog('<h2>'+result+' · '+Math.floor(s.time/600)+' min '+Math.floor(s.time/10%60)+' s</h2>'+s.players.map((f,i)=>'<p><b>'+(i?'Computer '+i:'Du')+' · '+age(f)+'</b><br>'+f.made+' ausgebildet · '+f.built+' gebaut · '+f.kills+' besiegt · '+f.lost+' verloren · '+f.destroyed+' Gebäude zerstört · '+f.fallen+' Gebäude verloren<br>'+res.map((r,j)=>r+' '+f.gain[j]).join(' · ')+'<details><summary>Verlauf je Minute</summary>'+f.history.map(([m,r,a,e])=>m+' min · '+r+' Rohstoffe · '+a+' Truppen · '+names[e]).join('<br>')+'</details></p>').join(''),active?{Weiter:()=>panel.close()}:{Hauptmenü:home})
}
function begin(state,camera,control){
 pointer=null
 lastMap=-Infinity
 $('bar').hidden=false;document.querySelector('footer').hidden=false
 acc=0;s=state;cam=camera;groups=control;path=nav(s);selected=[];active=true;paused=false;mode='';lastText=''
 colors[0]=s.cfg.color;colors[3]=0x81d243
 panel.close();fog();hud();say('Arbeiter markieren und mit Rechtsklick Rohstoffe zuweisen')
}
function fog(){
 const n=s.n
 s.light=s.light?.map(v=>v>=.4?.4:.09)||Array(n*n).fill(.09)
 for(const o of s.objects)if(!o.p){
 const {x,y}=at(o),R=7+(s.players[0].Optik?2:0)+(o.age>=9?1:0)+(o.k==='Späher'?3:0)
 for(let j=Math.max(0,y-R);j<=Math.min(n-1,y+R);j++)
 for(let i=Math.max(0,x-R);i<=Math.min(n-1,x+R);i++)if((i-x)**2+(j-y)**2<=R*R)s.light[j*n+i]=1
 }
}
$('bar').innerHTML='<span id="stock"></span><nav></nav>'
const navBar=$('bar').lastChild
btn(navBar,'Pause',()=>paused=!paused).id='pause'
btn(navBar,'Tempo',()=>s.cfg.speed=s.cfg.speed===2 ? .5:s.cfg.speed+.5).id='speed'
btn(navBar,'Forschung',tree)
btn(navBar,'Vollbild',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
btn(navBar,'Menü',()=>dialog('<h2>Gefecht</h2>',{Fortsetzen:()=>panel.close(),Speichern:()=>{save('Manuell');panel.close()},Statistik:()=>stats('Zwischenstand'),Diplomatie:diplomacy,Technologiebaum:tree,Einstellungen:settings,Spielanleitung:help,'Speichern und beenden':()=>{if(save('Automatisch'))home();else panel.close()}}))
quality=Number(localStorage.epochsQuality)||1
let then=performance.now(),acc=0,frames=0,stamp=then
function loop(now){
 const dt=Math.min(.25,(now-then)/1000);then=now
 if(now-stamp>=1000){fps=Math.round(frames*1000/(now-stamp));stamp=now;frames=0}
 frames++
 if(active&&!panel.open){
 if(!paused)acc+=dt*s.cfg.speed
 while(acc>=.1&&active){
 acc-=.1;path=tick(s,think(s,path))
 if(s.time%4===0)fog()
 if(s.time%100===0&&s.objects.some(o=>o.p>0&&o.mobile&&dist(o,s.players[0])<7))say('Gegner am Zentrum · H zentriert die Kamera')
 if(s.time%600===0)save('Automatisch')
 const result=outcome(s)
 if(result){active=false;stats(result)}
 }
 hud();paint(dt)
 }
 requestAnimationFrame(loop)
}
home();requestAnimationFrame(loop)
