export function renderer(canvas){
 const g=canvas.getContext('webgl2',{alpha:false})
 if(!g)throw Error('WebGL 2 erforderlich')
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
 const verts=[]
 for(const [a,b,c,d,l] of [[4,5,7,6,1],[2,3,7,6,.68],[1,3,7,5,.8],[0,2,6,4,.9],[0,1,5,4,.78]])
 for(const i of [a,b,c,a,c,d])verts.push((i&1)-.5,((i>>1)&1)-.5,i>>2,l)
 const buf=()=>g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 buf();g.bufferData(g.ARRAY_BUFFER,new Float32Array(verts),g.STATIC_DRAW)
 g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0)
 buf()
 for(let i=1;i<=3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,3,g.FLOAT,false,36,12*(i-1));g.vertexAttribDivisor(i,1)}
 const data=new Float32Array(900000),loc=g.getUniformLocation(program,'cam')
 let j
 function box(x,y,z,w,d,h,c,v=1){
 data[j++]=x;data[j++]=y;data[j++]=z;data[j++]=w;data[j++]=d;data[j++]=h
 data[j++]=(c>>16)*v/255;data[j++]=(c>>8&255)*v/255;data[j++]=(c&255)*v/255
 }
 return (s,cam,selected,colors,quality)=>{
 const W=innerWidth,H=innerHeight,r=quality
 if(canvas.width!==Math.round(W*r)||canvas.height!==Math.round(H*r)){canvas.width=Math.round(W*r);canvas.height=Math.round(H*r)}
 g.viewport(0,0,canvas.width,canvas.height);g.clearColor(.04,.09,.11,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
 g.uniform4f(loc,cam.x,cam.y,2*cam.z/W,2*cam.z/H)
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
 if(L<.2||L<1&&p>=0)continue
 let c=colors[p],z=0
 if(selected.includes(o.id))box(x,y,.012,.86,.86,.035,0xffed91)
 else box(x+.07,y+.08,.008,.6,.48,.015,0x405636,L)
 const part=(w,h,color,d=w)=>{box(x,y,z,w,d,h,color,L);z+=h}
 if(k==='Holz'){part(.16,.42,0x694930);for(let i=0;i<4;i++)part(.82-i*.18,.28,0x225d42+i*0x070b02)}
 else if(p<0){part(.7,.3,o.color);part(.46,.22,o.color)}
 else if(o.mobile){
 part(.27,.18,0x322c27);part(.38,.38,c,.28);part(.25,.24,k==='Arbeiter'?0xffce95:0x4b5161)
 if(k==='Reiter')box(x,y,.18,.72,.44,.29,0x854221)
 if(k==='Bogen')box(x+.19,y,.48,.12,.17,.24,0xb9651a)
 if(k!=='Arbeiter')box(x+.23,y,.22,.07,.07,k==='Speer'?1.1:.6,k==='Bogen'?0xffaa41:0xfdf6d9)
 }else{
 part(.97,.2,0x625448)
 if(!o.build){
 if(k==='Feld'){for(let a=-2;a<=2;a++)box(x+a*.18,y,.2,.13,.92,.16,0xeabf50);continue}
 if(k==='Monument'){part(.72,.32,0xc0ad8e);part(.4,1.8,0xffd362);part(.62,.27,c);continue}
 if(k==='Lager'){part(.9,.48,0x90663a);part(.96,.11,c);continue}
 part(.83,k==='Turm'?1.35:.54,0xf2dab0)
 box(x,y+.425,.2,.24,.05,.43,0x50342b)
 for(let a=0;a<(o.age?2:4);a++)part(1-a*.22,.12,c)
 if(k==='Zentrum'||k==='Turm'){part(.05,.55,0x493121);box(x+.18,y,z-.19,.38,.07,.21,c)}
 if(k==='Kaserne')box(x-.36,y,z-.45,.2,.2,.64,0x504342)
 }}
 if(o.hp<o.max||selected.includes(o.id)){box(x,y,z+.13,.8,.05,.07,0x482328);box(x,y+.02,z+.14,.8*o.hp/o.max,.06,.08,0x65ef90)}
 }
 g.bufferData(g.ARRAY_BUFFER,data.subarray(0,j),g.DYNAMIC_DRAW)
 g.drawArraysInstanced(g.TRIANGLES,0,verts.length/4,j/9)
 }
}
