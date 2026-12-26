export function outcome(s){
 const alive=new Set(s.objects.filter(o=>o.k==='Zentrum').map(o=>o.p))
 if(!alive.has(0))return 'Niederlage'
 if(alive.size===1)return 'Sieg'
 for(const o of s.objects){
 if(o.p>=0&&!alive.has(o.p))o.hp=0
 if(o.k==='Monument'&&!o.build&&o.hp>0&&s.cfg.wonder){
 if(!o.deadline)o.deadline=s.time+1200
 if(o.deadline<=s.time)return o.p?'Niederlage':'Sieg'
 }}
 return ''
}
