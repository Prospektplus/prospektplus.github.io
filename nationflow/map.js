/* Original cartographic island rendering; visual locations mirror geographic site classes. */
(function(root){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors={land:'#92ad83',farm:'#c9b979',forest:'#527a62',rock:'#9a9c92',coast:'#b4ced0',river:'#6bacc6',industry:'#7b94a7',city:'#d9e3eb'};
function random(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function draw(canvas,state,opt={}){
 const width=canvas.clientWidth||320,height=canvas.clientHeight||260,ratio=Math.min(2,window.devicePixelRatio||1);canvas.width=width*ratio;canvas.height=height*ratio;const ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);
 const rnd=random(856+(state?.id||0)*231+(state?.island==='mountains'?120:state?.island==='coastal'?13:0));const terrain=state?.island||'plains',mini=opt.mini,zoom=opt.zoom||1;
 const sea=ctx.createLinearGradient(0,0,width,height);sea.addColorStop(0,'#1b587a');sea.addColorStop(1,'#70b5bf');ctx.fillStyle=sea;ctx.fillRect(0,0,width,height);
 const cx=width/2,cy=height/2,rx=Math.min(width*.43,height*.56)*zoom,ry=Math.min(height*.40,width*.41)*zoom;
 const pts=[];for(let i=0;i<96;i++){const a=i/96*2*Math.PI;const f=1+.09*Math.sin(a*3+1)+.07*Math.cos(a*5-.8)+(terrain==='coastal'?.075:.03)*Math.sin(a*9);pts.push([cx+Math.cos(a)*rx*f,cy+Math.sin(a)*ry*f])}
 function path(){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
 for(let i=3;i>0;i--){path();ctx.lineWidth=(i*8+5)*zoom;ctx.strokeStyle='rgba(194,229,226,'+(.055+i*.025)+')';ctx.stroke()}
 path();ctx.fillStyle='#d5cfaa';ctx.fill();ctx.lineWidth=7*zoom;ctx.strokeStyle='#c9d6b7';ctx.stroke();ctx.save();path();ctx.clip();
 const grass=ctx.createLinearGradient(cx-rx,cy-ry,cx+rx,cy+ry);grass.addColorStop(0,'#668b75');grass.addColorStop(.55,'#97b18b');grass.addColorStop(1,'#b4c39b');ctx.fillStyle=grass;ctx.fillRect(cx-rx-15,cy-ry-15,rx*2+30,ry*2+30);
 const at=(x,y)=>[cx+x*rx,cy+y*ry];
 function oval(x,y,rxn,ryn,fill){const [a,b]=at(x,y);ctx.beginPath();ctx.ellipse(a,b,rx*rxn,ry*ryn,-.3,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
 oval(-.42,-.34,.49,.5,'#75957b');oval(.40,.23,.55,.45,'#a7b78c');oval(.28,-.43,.42,.49,'#92a494');
 // relief, mountain range
 const peaks=terrain==='mountains'?17:10;
 for(let i=0;i<peaks;i++){const x=.18+rnd()*.55,y=-.58+rnd()*.46,[a,b]=at(x,y),sz=(.06+rnd()*.13)*rx*(terrain==='mountains'?1.25:1);
 ctx.fillStyle='#798a80';ctx.beginPath();ctx.moveTo(a-sz,b+sz*.6);ctx.lineTo(a,b-sz);ctx.lineTo(a+sz,b+sz*.65);ctx.fill();ctx.fillStyle='#adb0a1';ctx.beginPath();ctx.moveTo(a,b-sz);ctx.lineTo(a+sz,b+sz*.65);ctx.lineTo(a,b+sz*.23);ctx.fill();ctx.fillStyle='#e2e4d7';ctx.beginPath();ctx.moveTo(a-sz*.25,b-sz*.58);ctx.lineTo(a,b-sz);ctx.lineTo(a+sz*.27,b-sz*.55);ctx.lineTo(a+sz*.04,b-sz*.65);ctx.fill();}
 // forest canopy
 for(let i=0;i<185;i++){const x=-.76+rnd()*.62,y=-.66+rnd()*.74;if((x+.48)**2/.14+(y+.28)**2/.21>1.3)continue;const [a,b]=at(x,y),r=(1.6+rnd()*2.2)*zoom;ctx.fillStyle=['#486e5c','#5b8465','#759876'][Math.floor(rnd()*3)];ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2);ctx.fill()}
 // fields with organic patchwork
 for(let i=0;i<18;i++){const x=.15+(i%5)*.135,y=.04+Math.floor(i/5)*.155,[a,b]=at(x,y);const fw=rx*.115,fh=ry*.13;ctx.fillStyle=['#c5bf81','#d9c991','#b4c293','#9aa66d'][i%4];ctx.fillRect(a,b,fw,fh);ctx.strokeStyle='#8c9b7355';ctx.lineWidth=.6;for(let k=1;k<5;k++){ctx.beginPath();ctx.moveTo(a,b+fh*k/5);ctx.lineTo(a+fw,b+fh*k/5);ctx.stroke()}}
 // winding river and roads
 const [x0,y0]=at(.28,-.52),[x1,y1]=at(-.08,-.15),[x2,y2]=at(.02,.17),[x3,y3]=at(-.14,.91);ctx.beginPath();ctx.moveTo(x0,y0);ctx.bezierCurveTo(x1,y1,x2,y2,x3,y3);ctx.lineWidth=Math.max(2,rx*.035);ctx.strokeStyle='#c2d4c3';ctx.stroke();ctx.lineWidth=Math.max(1.5,rx*.022);ctx.strokeStyle='#6fa7bd';ctx.stroke();
 const road=(a,b,c)=>{const [x,y]=at(...a),[u,v]=at(...b),[j,k]=at(...c);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(j,k);ctx.strokeStyle='#cfc8a8';ctx.lineWidth=3.1*zoom;ctx.stroke();ctx.lineWidth=1.1*zoom;ctx.strokeStyle='#8b9784';ctx.stroke()};
 road([-.61,.43],[-.26,.19],[.77,.45]);road([-.28,.2],[-.35,-.3],[.13,-.45]);road([-.61,.43],[-.35,.67],[-.15,.84]);
 // city buildings density changes visibly with population and prosperity
 const pop=state?.pop||10000,wealth=state?.stats?.classes?.high||.18,n=Math.min(132,Math.round(24+pop/450));
 for(let i=0;i<n;i++){const x=-.59+(i%11)*.043,y=.12+Math.floor(i/11)*.053,[a,b]=at(x,y);const bw=Math.max(2.2,rx*.022),bh=bw*(.8+rnd()*.6+(wealth>.2&&i%7===0?1:0));ctx.fillStyle='#65798366';ctx.fillRect(a+1.5,b+1.5,bw,bh);ctx.fillStyle=i%5===0?'#d9b8a1':i%4===0?'#f0e2c7':'#cedbe0';ctx.fillRect(a,b,bw,bh);ctx.fillStyle=i%4===0?'#a56d62':'#6d8794';ctx.fillRect(a,b,bw,Math.max(1,bh*.25));}
 // industrial estate
 const industries=state?.firms?Object.values(state.firms).reduce((a,b)=>a+b,0):25;
 for(let i=0;i<Math.min(18,Math.round(industries/4));i++){const [x,y]=at(.41+(i%4)*.08,.46+Math.floor(i/4)*.048);ctx.fillStyle='#798e97';ctx.fillRect(x,y,rx*.06,ry*.035);ctx.fillStyle='#cbd3cf';ctx.fillRect(x,y,rx*.06,ry*.012)}
 // Visible energy and infrastructure installations.
 const b=state?.buildings||{wind:1,gas:1,solar:1,water:1};
 for(let i=0;i<Math.min(7,b.wind||0);i++){const [x,y]=at(-.77+i*.13,-.04);ctx.strokeStyle='#e3eef1';ctx.lineWidth=1.5*zoom;ctx.beginPath();ctx.moveTo(x,y+7*zoom);ctx.lineTo(x,y-8*zoom);ctx.stroke();for(let j=0;j<3;j++){const a=j*Math.PI*2/3-.5;ctx.beginPath();ctx.moveTo(x,y-8*zoom);ctx.lineTo(x+Math.cos(a)*7*zoom,y-8*zoom+Math.sin(a)*7*zoom);ctx.stroke()}}
 for(let i=0;i<Math.min(6,b.solar||0);i++){const [x,y]=at(.13+(i%3)*.10,.66-Math.floor(i/3)*.08);ctx.fillStyle='#426c8d';ctx.fillRect(x,y,rx*.08,ry*.045);ctx.strokeStyle='#abc8d5';ctx.lineWidth=.6;ctx.strokeRect(x,y,rx*.08,ry*.045)}
 for(let i=0;i<Math.min(5,(b.gas||0)+(b.coal||0)+(b.nuclear||0)+(b.biomass||0));i++){const [x,y]=at(.58-(i%3)*.1,.64+Math.floor(i/3)*.07);ctx.fillStyle='#6b8494';ctx.fillRect(x,y,rx*.078,ry*.055);ctx.fillStyle='#a5b9c0';ctx.fillRect(x+rx*.04,y-ry*.09,rx*.018,ry*.12)}
 if(b.hydro){const [x,y]=at(.02,.2);ctx.strokeStyle='#b8c5c6';ctx.lineWidth=4*zoom;ctx.beginPath();ctx.moveTo(x-9*zoom,y+2*zoom);ctx.lineTo(x+9*zoom,y-2*zoom);ctx.stroke()}
 ctx.restore();
 // harbour and boats outside coast, no manual units
 const [hx,hy]=at(-.54,.70);ctx.strokeStyle='#879eaa';ctx.lineWidth=4*zoom;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx-8*zoom,hy+14*zoom);ctx.lineTo(hx+22*zoom,hy+20*zoom);ctx.stroke();
 for(let i=0;i<2+Math.min(4,Math.floor((state?.buildings?.port||1)/2));i++){let [x,y]=at(-.76+i*.24,.89+(i%2)*.08);ctx.fillStyle='#ecf3f4';ctx.beginPath();ctx.ellipse(x,y,6*zoom,2.4*zoom,-.4,0,Math.PI*2);ctx.fill()}
 if(mini)return;
 // Labels are clickable in the page using map legend, rendered with measured contrast.
 function label(x,y,name,color){const [a,b]=at(x,y);ctx.font='600 '+Math.max(9,Math.min(12,width/36))+'px system-ui';const tw=ctx.measureText(name).width;ctx.fillStyle='#183d4ddc';ctx.beginPath();ctx.roundRect(a-tw/2-9,b-11,tw+18,22,6);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.arc(a-tw/2-3,b,2.5,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,a+3,b)}
 label(-.35,.36,state?.capital||'Hauptstadt','#e4edf2');label(-.5,-.35,'Wälder','#97c69a');label(.43,-.46,'Gebirge','#d8d7ce');label(.49,.12,'Ackerland','#f0d483');label(-.62,.76,'Hafen','#9cd8f0');label(.52,.57,'Gewerbe','#b7c8e3');
 // neat north marker
 ctx.fillStyle='#e0f0f3';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('N',width-18,16);ctx.beginPath();ctx.moveTo(width-18,21);ctx.lineTo(width-23,34);ctx.lineTo(width-18,30);ctx.lineTo(width-13,34);ctx.closePath();ctx.fill();
}
root.NFMap={draw,colors};
})(window);
