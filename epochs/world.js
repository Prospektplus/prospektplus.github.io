export const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function world(n,river){
 const tiles=[],objects=[]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const d=Math.abs(x-n/2-Math.round(2*Math.sin(y*.23)))
 const water=river?d<=1&&y%16>3:Math.hypot(x-n/2,y-n/2)<n*.14
 tiles.push(water?1:Math.random()<.033&&x>12&&x<n-12?2:0)
 }
 return {n,tiles,objects,time:0,id:0}
}
export const naval=k=>['Fischerboot','Fregatte','U-Boot'].includes(k)
export function nav(s,sea=false){
 const {n,tiles,objects}=s
 const index=p=>Math.round(p.y)*n+Math.round(p.x)
 const blocked=new Set(objects.filter(o=>!o.mobile&&o.k!=='Fisch').map(index))
 const free=p=>p.x>=0&&p.x<n&&p.y>=0&&p.y<n&&tiles[index(p)]===(sea?1:0)&&!blocked.has(index(p))
 const cache=new Map()
 function next(a,b,range=0){
 const k=index(b)+'/'+range
 if(!cache.has(k)){
 const cost=new Int16Array(n*n).fill(-1),q=[]
 for(let y=Math.max(0,Math.floor(b.y-range));y<=Math.min(n-1,b.y+range);y++)
 for(let x=Math.max(0,Math.floor(b.x-range));x<=Math.min(n-1,b.x+range);x++)
 if(free({x,y})&&dist({x,y},b)<=range+.001){cost[y*n+x]=0;q.push(y*n+x)}
 for(let j=0;j<q.length;j++){
 const i=q[j]
 for(const h of [i-1,i+1,i-n,i+n])if(cost[h]===-1&&Math.abs(i%n-h%n)<=1&&tiles[h]===(sea?1:0)&&!blocked.has(h)){
 cost[h]=cost[i]+1;q.push(h)
 }}
 if(cache.size>100)cache.clear()
 cache.set(k,cost)
 }
 const c=cache.get(k),i=index(a)
 if(c[i]<0)return null
 if(!c[i])return {x:i%n,y:Math.floor(i/n)}
 const h=[i-1,i+1,i-n,i+n].find(h=>c[h]===c[i]-1&&Math.abs(i%n-h%n)<=1)
 return {x:h%n,y:Math.floor(h/n)}
 }
 return {n,free,next,cache,water:sea?null:nav(s,true)}
}
