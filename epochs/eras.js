// Each advance unlocks a specialist and changes one shared capability.
export const eras=[
 ['Siedlerzeit','Späher','Erkunde mit einem schnellen Späher.'],
 ['Metallzeit','Schildwache','Schmiede und schwere Verteidiger'],
 ['Stadtstaaten','Schleuderer','Lager tragen vier weitere Personen.'],
 ['Bundeszeit','Streitwagen','Höhere Traglast'],
 ['Burgenzeit','Rammbock','Verstärkte Gebäude'],
 ['Gildenzeit','Armbrust','Schnellerer Bau'],
 ['Pulverzeit','Musketier','Türme feuern weiter.'],
 ['Manufakturen','Feldkanone','Schnellere Ausbildung'],
 ['Dampfzeit','Pionier','Mechanisierter Abbau'],
 ['Motorzeit','Panzerwagen','Größere Sichtweite'],
 ['Radarzeit','Flak','Günstigere Reparatur je Lebenspunkt'],
 ['Strahlzeit','Helikopter','Schnellere Arbeiter'],
 ['Netzzeit','Drohne','Schnellere Forschung'],
 ['Fusionszeit','Impulsjäger','Zusätzlicher Rüstungsschutz']
]
export const names=eras.map(e=>e[0])
export const specialists=eras.map(e=>e[1])
export const advances=Object.fromEntries(names.slice(1).map((name,i)=>[name,[0,[220+i*12,100+i*8,80+i*4,100+i*6,80+i*6],35+i*2]]))
export const bonus=['Handwerk','Logistik','Grenzwacht']
export const bonuses=['25 % schneller bauen','Vier zusätzliche Tragplätze','Türme feuern 20 % schneller']
export const unlocks={Werkstatt:4,Akademie:2,Flugplatz:11,Mauer:1}
export function school(k){
 const i=specialists.indexOf(k)
 if(i>=11)return 'Flugplatz'
 if([4,7,9,10].includes(i))return 'Werkstatt'
 return 'Kaserne'
}
export function roster(f,b){
 const known=specialists.filter((k,i)=>i<=f.age&&school(k)===b.k)
 if(b.k==='Hafen')return f.age>=9?['Fischerboot','Fregatte','U-Boot']:['Fischerboot','Fregatte']
 if(b.k==='Kaserne')known.unshift('Speer','Bogen','Reiter')
 if(b.k==='Akademie')return ['Mauerwerk','Ernte','Optik','Sanitäter'].filter(k=>!f[k])
 return known
}
export const isAir=k=>['Helikopter','Drohne','Impulsjäger'].includes(k)
export const siege=k=>['Rammbock','Feldkanone','Pionier'].includes(k)
export function eligible(k,f,s,p){
 const i=names.indexOf(k)
 if(i>0)return i===f.age+1&&i<=s.cfg.maxAge&&f.Werkzeuge&&s.objects.some(o=>o.p===p&&o.k==='Kaserne'&&!o.build)
 return specialists.indexOf(k)<=f.age
}
