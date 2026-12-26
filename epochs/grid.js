// Rebuilt once per step. A cell is larger than the maximum one-step movement.
export function grid(objects){
 const buckets=new Map(),cell=8
 for(const o of objects)if(o.p>=0){
 const key=Math.floor(o.y/cell)*256+Math.floor(o.x/cell)
 let list=buckets.get(key)
 if(!list){list=[];buckets.set(key,list)}
 list.push(o)
 }
 return (a,r,valid)=>{
 let best,limit=r*r
 for(let y=Math.floor((a.y-r-.6)/cell);y<=Math.floor((a.y+r+.6)/cell);y++)
 for(let x=Math.floor((a.x-r-.6)/cell);x<=Math.floor((a.x+r+.6)/cell);x++){
 const list=buckets.get(y*256+x)
 if(!list)continue
 for(const b of list){
 if(b.p===a.p)continue
 const d=(a.x-b.x)**2+(a.y-b.y)**2
 if(d<=limit&&valid(b)){best=b;limit=d}
 }}
 return best
 }
}

// Preserve narrow passages. Only push into walkable terrain on the same layer.
export function separate(list,path,layer){
 const bins=new Map()
 for(const o of list){
 if(!o.mobile||o.hp<=0)continue
 const mode=layer(o),key=Math.floor(o.x)*16+Math.floor(o.y)*4096+mode
 const surface=mode===1?path.water:path
 const push=(u,dx,dy)=>{
 const x=u.x+dx,y=u.y+dy
 if(x<0||y<0||x>path.n-1||y>path.n-1)return
 if(mode===2||surface.free({x:Math.round(x),y:Math.round(y)})){u.x=x;u.y=y}
 }
 for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
 const bin=bins.get(key+x*16+y*4096)
 if(!bin)continue
 for(const u of bin){
 let dx=o.x-u.x,dy=o.y-u.y
 if(dx*dx+dy*dy>=.16)continue
 if(!dx&&!dy){dx=Math.sin(o.id)*.01;dy=Math.cos(o.id)*.01}
 const d=Math.hypot(dx,dy),k=Math.min(.07,(.4-d)/2)/d
 push(o,dx*k,dy*k);push(u,-dx*k,-dy*k)
 }}
 if(!bins.has(key))bins.set(key,[])
 bins.get(key).push(o)
 }
}
