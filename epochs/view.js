import {naval} from './world.js'
import {isAir,siege,specialists} from './eras.js'
export function renderer(canvas){
 const g=canvas.getContext('webgl2',{alpha:false})
 let loc,verts
 const ctx=g?null:canvas.getContext('2d')
 if(g){
 const program=g.createProgram()
 function shader(type,src){
 const sh=g.createShader(type);g.shaderSource(sh,'#version 300 es\n'+src);g.compileShader(sh)
 if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh))
 g.attachShader(program,sh)
 }
 shader(g.VERTEX_SHADER,`layout(location=0) in vec4 vertex;
 layout(location=1) in vec3 pos;
 layout(location=2) in vec3 size;
 layout(location=3) in vec3 color;
 uniform vec4 cam;
 out vec3 tint;
 void main(){
 vec3 p=pos+vertex.xyz*size;
 p.xy-=cam.xy;
 gl_Position=vec4(p.x*cam.z,(-p.y*.72+p.z*.694)*cam.w,-(p.y+p.z)*.006,1.);
 tint=color*vertex.w;
 }`)
 shader(g.FRAGMENT_SHADER,'precision highp float; in vec3 tint;out vec4 frag;void main(){frag=vec4(tint,1.);}')
 g.linkProgram(program);g.useProgram(program);g.enable(g.DEPTH_TEST)
 verts=[]
 for(const [a,b,c,d,l] of [[4,5,7,6,1],[2,3,7,6,.68],[1,3,7,5,.8],[0,2,6,4,.9],[0,1,5,4,.78]])
 for(const i of [a,b,c,a,c,d])verts.push((i&1)-.5,((i>>1)&1)-.5,i>>2,l)
 const buf=()=>g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 buf();g.bufferData(g.ARRAY_BUFFER,new Float32Array(verts),g.STATIC_DRAW)
 g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0)
 buf()
 for(let i=1;i<=3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,12*(i-1));g.vertexAttribDivisor(i,1)}
 loc=g.getUniformLocation(program,'cam')
 }
 const data=new Float32Array(900000)
 let j
 function box(x,y,z,w,d,h,c,v=1){
 data[j++]=x;data[j++]=y;data[j++]=z;data[j++]=w;data[j++]=d;data[j++]=h
 data[j++]=(c>>16)*v/255;data[j++]=(c>>8&255)*v/255;data[j++]=(c&255)*v/255
 }
 return (s,cam,selected,colors,quality,ghost)=>{
 const W=innerWidth,H=innerHeight,r=quality
 if(canvas.width!==Math.round(W*r)||canvas.height!==Math.round(H*r)){canvas.width=Math.round(W*r);canvas.height=Math.round(H*r)}
 if(g){g.viewport(0,0,canvas.width,canvas.height);g.clearColor(.04,.09,.11,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
 g.uniform4f(loc,cam.x,cam.y,2*cam.z/W,2*cam.z/H)}
 j=0
 const {n}=s
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 if(Math.abs(x-cam.x)>W/2/cam.z+2||Math.abs(y-cam.y)>H/1.44/cam.z+4)continue
 const i=y*n+x,t=s.tiles[i],light=s.light?.[i]??1
 box(x,y,-.4,1.005,1.005,t===1?.32:.4,t===1?0x388da4:0x86a75b,light*(.95+.045*Math.sin(x*77+y*19)+.05*Math.cos(y*.6+x*.3)))
 if(t===2)for(let k=0;k<4;k++)box(x,y,k*.4,1-k*.19,1-k*.19,.45,k===3?0xe4e4cd:0x878679,light)
 }
 for(const o of s.objects){
 const {x,y,k,p}=o,L=s.light?.[Math.round(y)*n+Math.round(x)]??1
 if(Math.abs(x-cam.x)>W/2/cam.z+2||Math.abs(y-cam.y)>H/1.44/cam.z+4)continue
 if(L<.2||L<1&&p>=0)continue
 let c=colors[p],z=.023
 const age=o.age||0
 const stone=age>=11?0x9bb4bd:age>=8?0xb5aba2:age>=4?0xccb59b:0xf2dab0
 const trim=age>=11?0x69fcf2:age>=7?0xf9bd54:0x493121
 if(selected.includes(o.id)&&o.rally)box(o.rally.x,o.rally.y,.1,.18,.18,.7,0xffdd59)
 if(selected.includes(o.id))box(x,y,.012,.86,.86,.035,0xffed91)
 else box(x+.07,y+.08,.008,.6,.48,.015,0x405636,L)
 const part=(w,h,color,d=w)=>{box(x,y,z,w,d,h,color,L);z+=h}
 if(k==='Holz'){
 part(.16,.39,0x694930)
 const h=(o.id%7)*.021
 for(let i=0;i<5;i++)part(.92-i*.175,.18+h,0x124938+i*0x0b1006+(o.id%4)*0x040900)
 }
 else if(k==='Fisch'){
 for(let a=-1;a<=1;a++)box(x+a*.24,y+a*.13,.02,.22,.11,.08,0xaefbff,L)
 }
 else if(k==='Wild'){part(.24,.25,0x603e27);part(.65,.23,0x9e6233,.32);box(x+.28,y,.37,.19,.26,.38,0xce905a,L)}
 else if(p<0){part(.7,.3,o.color);part(.46,.22,o.color)}
 else if(o.mobile){
 const moving=o.step?Math.sin(s.time*.95+o.id)*.06:0
 const metal=age>=9?0x506273:0x343b42
 if(naval(k)){
 part(.52,.17,k==='U-Boot'?0x394550:0x614133,.94);part(.45,.095,c,.77)
 if(k==='Fischerboot'){part(.07,.53,0x543d2e);box(x+.14,y,.45,.27,.055,.34,0xffefcb)}
 else{part(.25,.2,metal);if(k==='Fregatte')box(x,y+.22,z,.09,.63,.1,metal)}
 }else if(isAir(k)){
 z=1.6
 part(.28,.2,c,.89);part(.2,.15,0x95defe)
 box(x,y,z,.99,.22,.07,metal)
 if(k==='Helikopter')box(x,y,z+.08,1.3,.06,.04,0xf1efd9)
 if(k==='Drohne')for(const i of [-1,1])box(x+i*.43,y,z,.21,.44,.09,c)
 }else if(['Feldkanone','Panzerwagen','Flak','Rammbock','Streitwagen'].includes(k)){
 for(const i of [-1,1])box(x+i*.26,y,.035,.16,.71,.22,0x272d31)
 part(.46,.22,metal,.65);part(.55,.21,c,.54)
 if(k==='Rammbock')part(.28,.22,0x965c2e,1.1)
 else if(k==='Streitwagen')part(.32,.43,0xf4cb86)
 else{part(.32,.16,metal);box(x,y+.27,z-.1,.1,k==='Feldkanone'?1.1:.7,.12,metal)}
 if(k==='Flak')box(x,y,z,.11,.15,.54,0xb6b8bf)
 }else{
 if(k==='Reiter'||k==='Späher'){part(.3,.35,0x6a3e25,.71);box(x,y+.28,z,.22,.28,.36,0x885733)}
 for(const i of [-1,1])box(x+i*.09,y+i*moving,z,.12,.17,.22,0x393336)
 z+=.2;part(.34,.34,c,.22);part(.22,.2,0xfbbf8b)
 part(.26,.09,k==='Arbeiter'?0xeac364:metal)
 if(k==='Arbeiter')box(x,y-.15,.27,.25,.14,.27,o.load?0xe5ae48:0x785339)
 else if(k==='Sanitäter'){box(x,y+.13,.39,.27,.03,.075,0xffffff);box(x,y+.13,.39,.075,.03,.25,0xffffff)}
 else if(k==='Schildwache')box(x,y+.16,.13,.47,.12,.54,0xccb689)
 else if(k==='Bogen'||k==='Armbrust')box(x+.19,y,.48,.12,.47,.14,0xc58b45)
 else box(x+.23,y,.22,.07,.07,k==='Speer'?1.1:.55,k==='Speer'?0xfdf6d9:0x343432)
 if(specialists.includes(k))box(x,y,z,.16,.15,.09,trim)
 }
 if(o.flash>s.time&&o.aim){
 for(let a=1;a<6;a++)box(x+(o.aim.x-x)*a/6,y+(o.aim.y-y)*a/6,.56,.09,.08,.08,0xffd865)
 }
 }else{
 part(.97,.2,0x625448)
 if(!o.build){
 if(k==='Feld'){for(let a=-2;a<=2;a++)box(x+a*.18,y,.2,.13,.92,.16,0xeabf50);continue}
 if(k==='Monument'){part(.72,.32,0xc0ad8e);part(.4,1.8,0xffd362);part(.62,.27,c);continue}
 if(k==='Lager'){part(.9,.48,0x90663a);part(.96,.11,c);continue}
 if(k==='Hafen'){part(.94,.15,0x80552f);part(.65,.38,c);part(.08,.75,0x533822);box(x+.21,y,z,.51,.08,.08,0xf5c360);continue}
 if(k==='Mauer'){part(.98,.85,0x929397);part(.99,.1,c);continue}
 if(k==='Flugplatz'){part(.98,.07,0x525b65);part(.73,.04,c,.12);part(.12,.04,c,.82);continue}
 part(.83,k==='Turm'?1.35:.54,stone)
 if(k==='Zentrum'||k==='Akademie')for(let a=0;a<Math.floor(age/3);a++){part(.81,.17,stone);part(.84,.055,trim)}
 if(k==='Werkstatt'){box(x+.29,y-.14,.6,.21,.21,1.12,0x755548);box(x-.22,y-.14,.6,.2,.2,.97,0x75392e)}
 if(k==='Akademie')box(x,y,z+.37,.38,.38,.38,0xedc465)
 for(const i of [-1,1])box(x+.28*i,y+.423,.42,.13,.04,.18,age>8?0x66e8ef:0x665342)
 box(x,y+.425,.2,.24,.05,.43,0x50342b)
 for(let a=0;a<(age>=8?1:age>=4?2:4);a++)part(1-a*.22,.12,c)
 if(age>=7)part(.85,.08,trim)
 if(age>=11)part(.69,.16,0x243f51)
 if(k==='Zentrum'||k==='Turm'){part(.05,.55,0x493121);box(x+.18,y,z-.19,.38,.07,.21,c)}
 if(k==='Kaserne')box(x-.36,y,z-.45,.2,.2,.64,0x504342)
 }}
 if(o.hp<o.max||selected.includes(o.id)){box(x,y,z+.13,.8,.05,.07,0x482328);box(x,y+.02,z+.14,.8*o.hp/o.max,.06,.08,0x65ef90)}
 }
 if(ghost)box(ghost.x,ghost.y,.04,.96,.96,.12,ghost.ok?0x75ee97:0xd85442)
 if(!g){
 ctx.setTransform(r,0,0,r,0,0)
 ctx.fillStyle='#0a171c';ctx.fillRect(0,0,W,H)
 const z=cam.z
 const order=[]
 for(let i=0;i<j;i+=9)order.push(i)
 const depth=i=>data[i+2]<0?-1000:data[i+1]+data[i+2]*.95
 order.sort((a,b)=>depth(a)-depth(b))
 for(const i of order){
 const x=W/2+(data[i]-cam.x-data[i+3]/2)*z
 const y=H/2+((data[i+1]-cam.y-data[i+4]/2)*.72-(data[i+2]+data[i+5])*.694)*z
 const w=data[i+3]*z,h=data[i+4]*z*.72
 if(x>W||x+w<0||y>H||y+h+z*2<0)continue
 const color=v=>'rgb('+[6,7,8].map(k=>Math.round(data[i+k]*v)).join(',')+')'
 ctx.fillStyle=color(255);ctx.fillRect(x,y,w+.6,h+.6)
 if(data[i+2]>=0){ctx.fillStyle=color(170);ctx.fillRect(x,y+h,w,z*data[i+5]*.694)}
 }
 return
 }
 g.bufferData(g.ARRAY_BUFFER,data.subarray(0,j),g.DYNAMIC_DRAW)
 g.drawArraysInstanced(g.TRIANGLES,0,verts.length/4,j/9)
 }
}
