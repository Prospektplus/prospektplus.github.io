import {world,nav,dist} from './world.js'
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
function hit(p){
 return s.objects.filter(o=>visible(o)&&Math.abs(o.x-p.x)<.54&&p.y<=o.y+.5&&p.y>=o.y-(o.mobile?.94:1.45)).sort((a,b)=>b.y-a.y)[0]
}
function visible(o){return !s.light||s.light[Math.round(o.y)*s.n+Math.round(o.x)]===1}
scene.oncontextmenu=e=>e.preventDefault()
scene.onmousedown=e=>{
 if(e.button===2){command(point(e),e.shiftKey);return}
 if(e.button===0)drag={x:e.clientX,y:e.clientY}
}
window.onmousemove=e=>{
 edge=e.target===scene&&!drag?{x:e.clientX<8?-1:e.clientX>innerWidth-9?1:0,y:e.clientY<8?-1:e.clientY>innerHeight-9?1:0}:{}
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
 draw(s,cam,selected,colors,quality)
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
const buildings=['Haus','Kaserne','Feld','Lager','Turm','Monument']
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
 if(!o.mobile){if(['Zentrum','Kaserne'].includes(o.k)&&path.free(t)){o.rally=t;say('Sammelpunkt gesetzt')}continue}
 const i=squad.indexOf(o)
 let a={x:t.x+i%width-Math.floor(width/2),y:t.y+Math.floor(i/width)}
 if(!path.free(a))a={...t}
 if(target&&!action&&target.id!==o.id&&((target.p>0&&o.k!=='Arbeiter')||(o.k==='Arbeiter'&&target.p<=0&&!target.mobile)))a={id:target.id}
 else if(!path.free(a)){say('Ziel blockiert');continue}
 if(action==='Angriff')a.attack=true
 if(action==='Patrouille')a.patrol=at(o)
 o.hold=false
 if(!append){o.q=[];o.step=null}
 o.q.push(a)
 }
}
function shortcut(k){
 if(k==='escape'){if(!mode)selected=[];mode=''}
 if(k===' ')paused=!paused
 if(k==='h')focus(s.players[0])
 if(k==='a'&&own().some(o=>o.mobile))mode='Angriff'
 if(k==='p'&&own().some(o=>o.mobile))mode='Patrouille'
 if(k==='s')for(const o of own())if(o.mobile){o.q=[];o.hold=true}
 if(k==='b'&&own().some(o=>o.k==='Arbeiter'))mode='Kaserne'
 if(k==='v'&&own()[0]?.k==='Zentrum')train(own()[0],'Arbeiter')
}
function train(o,k){if(!order(s,o,k))say('Kosten, Voraussetzungen oder Bevölkerungslimit prüfen')}
const price=k=>rules[k][1].map((v,i)=>v?v+' '+res[i]:'').filter(Boolean).join(' · ')
const age=f=>f.age?'Metallzeit':'Siedlerzeit'
function hud(){
 const f=s.players[0],list=own(),o=list[0]||s.objects.find(u=>selected.includes(u.id)&&visible(u))
 $('stock').textContent=res.map((r,i)=>r+' '+f.stock[i]).join('   ·   ')+'   |   Volk '+pop(s,0).join('/')+'   |   '+age(f)+(localStorage.epochsFPS==='Ja'?'   ·   '+fps+' FPS':'')
 $('pause').textContent=paused?'Weiter':'Pause'
 $('speed').textContent=s.cfg.speed+'×'
 $('info').textContent=mode?mode+' · Ziel wählen (Esc)':!o?'Einheit oder Gebäude wählen':(list.length>1?list.length+' ausgewählt · ':'')+o.k+(o.p<0?' · '+o.amount:' · '+Math.ceil(o.hp)+'/'+o.max+' LP'+(o.build?' · Bau '+Math.ceil(o.build)+' s':o.mobile?' · '+(o.load?o.load+' '+res[o.kind]:o.hold?'Hält Position':o.q.length+' Befehle'):o.q.map(a=>' · '+a.k+' '+Math.ceil(a.left)+' s').join('')))
 const monument=s.objects.filter(b=>b.deadline).sort((a,b)=>a.deadline-b.deadline)[0]
 if(monument)$('stock').textContent+=' · Monument P'+(monument.p+1)+' · '+Math.ceil((monument.deadline-s.time)/10)+' s'
 const key=[selected.join(','),o?.id,!!o?.build,f.age,f.Werkzeuge,f.Schmiede,line].join('/')
 if(key===lastText)return
 lastText=key
 const menu=$('orders');menu.replaceChildren()
 if(!o||o.p||o.build)return
 const action=(name,fn)=>btn(menu,name,fn)
 if(o.mobile){
 if(list.some(u=>u.k==='Arbeiter'))for(const k of buildings.filter(k=>k!=="Monument"||s.cfg.wonder))action(k,()=>mode=k).title=price(k)
 if(list.some(u=>u.mobile&&u.k!=='Arbeiter')){
 action('Angriff [A]',()=>mode='Angriff');action('Patrouille [P]',()=>mode='Patrouille')
 }
 action('Halten [S]',()=>shortcut('s'));action(line?'Linie':'Block',()=>line=!line)
 }else{
 const options=o.k==='Zentrum'?['Arbeiter',!f.Werkzeuge&&'Werkzeuge',!f.age&&s.cfg.maxAge&&'Metallzeit',f.age&&!f.Schmiede&&'Schmiede']:o.k==='Kaserne'?['Speer','Bogen','Reiter']:[]
 for(const k of options.filter(Boolean))action(k,()=>train(o,k)).title=price(k)+' · '+rules[k][2]+' s'
 }
}
function dialog(html,buttons){
 keys.clear();edge={};panel.innerHTML=html
 for(const [label,fn] of Object.entries(buttons))btn(panel,label,fn)
 panel.scrollTop=0;if(!panel.open)panel.showModal()
}
panel.oncancel=e=>{e.preventDefault();if(active)panel.close();else home()}
function home(){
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
 const levels=['Leicht','Normal','Schwer','Experte'],ages=['Siedlerzeit','Metallzeit']
 dialog('<h2>Freies Gefecht</h2>'+select('bots','Computergegner',[1,2,3])+select('level','Schwierigkeit',levels,'Normal')+select('ffa','Parteien',['Alle gegen dich','Jeder gegen jeden'])+select('n','Kartenbreite',[48,64,80])+select('river','Gelände',['Flussfurten','Bergsee'])+select('first','Start',ages)+select('last','Ende',ages,ages[1])+select('cap','Bevölkerung',[40,60,90],60)+select('rich','Startvorräte',[1,2,3])+select('pace','Tempo',[.5,1,1.5,2],1)+select('color','Farbe',['Blau','Violett','Türkis'])+select('victory','Sieg',['Zentren zerstören','Zentren oder Monument']),{'Gefecht starten':()=>{
 const cfg={bots:+val('bots'),level:levels.indexOf(val('level')),ffa:$('ffa').selectedIndex,n:+val('n'),river:!$('river').selectedIndex,age:$('first').selectedIndex,maxAge:$('last').selectedIndex,cap:+val('cap'),rich:+val('rich'),speed:+val('pace'),color:[0x318cff,0xae4ae8,0x14bcb5][$('color').selectedIndex],wonder:$('victory').selectedIndex}
 if(cfg.age>cfg.maxAge)cfg.maxAge=cfg.age
 begin(start(cfg),{x:7,y:8,z:49},{})
 },Zurück:home})
 $('first').onchange=()=>{if($('first').selectedIndex)$('last').selectedIndex=1}
 $('last').onchange=()=>{if(!$('last').selectedIndex)$('first').selectedIndex=0}
}
function help(){
 dialog('<h2>Dein erstes Gefecht</h2><p>Ziehe einen Rahmen um die fünf Arbeiter. Rechtsklick auf rote Beeren, Bäume oder Erz startet den Abbau. Verteile die Arbeit und errichte eine Kaserne. Häuser schaffen Platz für acht Personen. Ein Lager verkürzt Wege.</p><p>Speer schlägt Reiter, Reiter schlägt Bogen, Bogen schlägt Speer. Zerstöre die gegnerischen Zentren und schütze dein eigenes. Im Monumentmodus gewinnt auch, wer ein fertiges Monument 120 Sekunden hält. Die anderen Siedlungen liegen in den Ecken.</p><p>Im Zentrum erhöhen Werkzeuge Traglast und Sammeltempo. Kaserne und Werkzeuge ermöglichen die Metallzeit. Die Schmiede erhöht den Schaden um vier.</p><p>Shift erweitert Auswahl oder Befehle. Strg + Ziffer speichert Gruppen. Tab findet freie Arbeiter. H zentriert die Kamera. B baut eine Kaserne, V bildet im Zentrum Arbeiter aus. Leertaste pausiert. Preise siehst du beim Überfahren der Knöpfe.</p>',{Zurück:()=>active?panel.close():home()})
}
function save(slot){
 try{localStorage.setItem('epochs1'+slot,JSON.stringify({s,cam,groups}));say('Lokal gespeichert')}
 catch{say('Speichern fehlgeschlagen')}
}
function loadMenu(){
 const buttons={}
 for(const slot of ['Manuell','Automatisch'])if(localStorage.getItem('epochs1'+slot))buttons[slot]=()=>{
 const data=JSON.parse(localStorage.getItem('epochs1'+slot));begin(data.s,data.cam,data.groups)
 }
 dialog('<h2>Spiel laden</h2>'+(Object.keys(buttons).length?'':'Noch kein lokaler Spielstand vorhanden.'),{...buttons,Zurück:home})
}
function stats(result){
 dialog('<h2>'+result+' · '+Math.floor(s.time/600)+' min '+Math.floor(s.time/10%60)+' s</h2>'+s.players.map((f,i)=>'<p><b>'+(i?'Computer '+i:'Du')+' · '+age(f)+'</b><br>'+f.made+' ausgebildet · '+f.built+' gebaut · '+f.kills+' besiegt · '+f.lost+' verloren<br>'+res.map((r,j)=>r+' '+f.gain[j]).join(' · ')+'</p>').join(''),active?{Weiter:()=>panel.close()}:{Hauptmenü:home})
}
function begin(state,camera,control){
 acc=0;s=state;cam=camera;groups=control;path=nav(s);selected=[];active=true;paused=false;mode='';lastText=''
 colors[0]=s.cfg.color;colors[3]=0x81d243
 panel.close();fog();hud();say('Arbeiter markieren und mit Rechtsklick Rohstoffe zuweisen')
}
function fog(){
 const n=s.n
 s.light=s.light?.map(v=>v>=.4?.4:.09)||Array(n*n).fill(.09)
 for(const o of s.objects)if(!o.p){
 const {x,y}=at(o)
 for(let j=Math.max(0,y-7);j<=Math.min(n-1,y+7);j++)
 for(let i=Math.max(0,x-7);i<=Math.min(n-1,x+7);i++)if((i-x)**2+(j-y)**2<=49)s.light[j*n+i]=1
 }
}
$('bar').innerHTML='<span id="stock"></span><nav></nav>'
const navBar=$('bar').lastChild
btn(navBar,'Pause',()=>paused=!paused).id='pause'
btn(navBar,'Tempo',()=>s.cfg.speed=s.cfg.speed===2 ? .5:s.cfg.speed+.5).id='speed'
btn(navBar,'Vollbild',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
btn(navBar,'Menü',()=>dialog('<h2>Gefecht</h2>',{Fortsetzen:()=>panel.close(),Speichern:()=>{save('Manuell');panel.close()},Statistik:()=>stats('Zwischenstand'),Einstellungen:settings,Spielanleitung:help,'Speichern und beenden':()=>{save('Automatisch');home()}}))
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
 if(s.time%600===0)save('Automatisch')
 const result=outcome(s)
 if(result){active=false;stats(result)}
 }
 hud();paint(dt)
 }
 requestAnimationFrame(loop)
}
home();requestAnimationFrame(loop)
