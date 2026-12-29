/* NationFlow: deterministic, daily, offline simulation. No external dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NF=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sum=a=>a.reduce((s,n)=>s+n,0),round=n=>Math.round(n), VERSION=1, DAYS=30, DT=1/DAYS;
const GOODS=[
 ['grain','Getreide','🌾',330,.018,72,48,'farm','Getreidebetriebe'],
 ['fish','Fisch','🐟',650,.008,42,38,'coast','Fischereibetriebe'],
 ['meat','Fleisch','🥩',1050,.009,36,55,'farm','Viehzucht'],
 ['veg','Gemüse','🥕',480,.013,62,45,'farm','Gemüsebetriebe'],
 ['fruit','Obst','🍎',560,.011,51,43,'farm','Obstplantagen'],
 ['wood','Holz','🪵',410,.004,62,42,'forest','Forstbetriebe'],
 ['stone','Stein','🪨',280,.006,95,42,'rock','Steinbrüche'],
 ['clothes','Kleidung','👕',2200,.003,29,100,'industry','Textilbetriebe'],
 ['consumer','Konsumgüter','📦',2600,.004,36,120,'industry','Konsumgüterindustrie'],
 ['luxury','Luxusgüter','💎',5200,.0007,16,85,'industry','Luxusgüterindustrie']
].map(([id,name,icon,price,need,output,jobs,site,plant])=>({id,name,icon,price,need,output,jobs,site,plant}));
const G=Object.fromEntries(GOODS.map(g=>[g.id,g]));
const MATERIALS=['wood','stone'],MAX_PRICE=2.7;
// cost, construction duration (months), capacity, upkeep, jobs, land category, capacity kind, image label
const PROJECTS=[
 ['solar','Solarpark','energy',320000,3,14,3500,12,'land','power','Sonne'],
 ['wind','Windpark','energy',490000,4,22,6500,18,'land','power','Wind'],
 ['hydro','Wasserkraftwerk','energy',1250000,8,55,12000,35,'river','power','Wasser'],
 ['gas','Gaskraftwerk','energy',950000,5,80,36000,55,'industry','power','Gas'],
 ['biomass','Biomassekraftwerk','energy',650000,5,32,17500,40,'industry','power','Biomasse'],
 ['coal','Kohlekraftwerk','energy',1600000,8,150,68000,80,'industry','power','Kohle'],
 ['nuclear','Kernkraftwerk','energy',8000000,18,450,125000,180,'coast','power','Kernenergie'],
 ['water','Wasserwerk','infra',330000,4,5500,8500,24,'river','water','Trinkwasser'],
 ['sewage','Kläranlage','infra',420000,4,7500,11000,24,'land','sewage','Abwasser'],
 ['housing','Wohnquartier','infra',480000,5,1200,3500,10,'land','housing','Wohnraum'],
 ['road','Straßen und ÖPNV','infra',350000,4,4500,10000,25,'land','road','Verkehr'],
 ['rail','Bahnverbindung','infra',950000,8,12000,22000,65,'land','road','Verkehr'],
 ['port','Hafenausbau','infra',600000,6,550,11000,42,'coast','port','Handel'],
 ['airport','Flughafen','infra',1800000,10,11000,36000,100,'land','airport','Tourismus'],
 ['digital','Glasfasernetz','infra',650000,5,13000,9000,25,'land','digital','Digitalisierung'],
 ['kita','Kindergarten','education',210000,3,1800,12000,35,'land','education','Bildung'],
 ['school','Schule','education',420000,4,3600,24000,65,'land','education','Bildung'],
 ['vocational','Berufsschule','education',540000,5,5000,30000,65,'land','education','Bildung'],
 ['university','Universität','education',1200000,8,10000,60000,150,'land','education','Bildung'],
 ['research','Forschungszentrum','education',850000,6,8000,42000,100,'land','research','Forschung'],
 ['clinic','Gesundheitszentrum','health',270000,3,3500,21000,45,'land','health','Gesundheit'],
 ['hospital','Krankenhaus','health',1250000,7,12500,72000,170,'land','health','Gesundheit'],
 ['police','Polizeiwache','interior',250000,3,5000,20000,45,'land','security','Sicherheit'],
 ['fire','Feuerwehr','interior',230000,3,5000,16000,35,'land','security','Sicherheit'],
 ['court','Gericht','interior',370000,4,8500,27000,45,'land','security','Justiz'],
 ['recycle','Recyclingzentrum','environment',310000,4,6000,13000,32,'industry','waste','Entsorgung'],
 ['park','Park und Grünflächen','environment',150000,2,3500,3500,8,'land','park','Erholung']
].map(([id,name,section,cost,months,capacity,upkeep,jobs,site,kind,label])=>({id,name,section,cost:Math.round(cost*1.65),months,capacity,upkeep:Math.round(upkeep*1.25),jobs,site,kind,label}));
const P=Object.fromEntries(PROJECTS.map(p=>[p.id,p]));
const ISLANDS=[
 {id:'plains',name:'Flachland',desc:'Viel Agrarfläche, guter Baugrund.',sites:{land:350,farm:210,coast:90,river:24,forest:110,rock:65,industry:160},bonus:{farm:1.13,coast:1,forest:1,rock:.95,industry:1}},
 {id:'mountains',name:'Gebirgsland',desc:'Mehr Flüsse, Wälder und Stein.',sites:{land:300,farm:145,coast:85,river:42,forest:180,rock:120,industry:150},bonus:{farm:.95,coast:1,forest:1.15,rock:1.18,industry:1}},
 {id:'coastal',name:'Küstenland',desc:'Lange Küste und ertragreiche Fischerei.',sites:{land:320,farm:175,coast:160,river:27,forest:120,rock:75,industry:160},bonus:{farm:1,coast:1.2,forest:1,rock:1,industry:1}}
];
const DIFFICULTY={easy:{name:'Entspannt',cash:8000000,credit:1.25,interest:.8,volatility:.6},normal:{name:'Ausgewogen',cash:5000000,credit:1,interest:1,volatility:1},hard:{name:'Anspruchsvoll',cash:3000000,credit:.74,interest:1.25,volatility:1.4}};
const AI_NAMES=['Nordland','Westhaven','Solaria','Montara','Valoria','Oceania','Verdania','Eastport'],AI_STYLE=['Industrie','Handel','Klima','Baustoffe','Finanzen','Küste','Landwirtschaft','Produktion'];
// Sector preferences steer real investment, not fixed production or bonus money.
const AI_SECTORS=[
 ['clothes','consumer'],['consumer','luxury'],['fruit','veg'],['wood','stone'],
 ['luxury','clothes'],['fish','meat'],['grain','veg','fruit'],['consumer','clothes']
];
const PALETTE=['#ffffff','#18263e','#244e91','#087ed0','#a93446','#e57a4c','#217a59','#83b889','#d5a945','#f0d26c','#815bb3','#737d89'];
const FLAG_PATTERNS=['horizontal','vertical','diagonal','two'],FLAG_SYMBOLS=['none','star','sun','mountain','circle','wave','leaf'];
const DEFAULT_FLAG={pattern:'horizontal',colors:['#244e91','#ffffff','#217a59'],symbol:'star',symbolColor:'#d5a945'};
const POLICIES={
 taxLow:{name:'Einkommensteuer · niedrig',min:0,max:40,step:1,unit:'%',initial:12,desc:'Kaufkraft niedriger Einkommen und öffentliche Einnahmen.'},
 taxMid:{name:'Einkommensteuer · mittel',min:0,max:50,step:1,unit:'%',initial:17,desc:'Kaufkraft der Mittelschicht und Staatseinnahmen.'},
 taxHigh:{name:'Einkommensteuer · hoch',min:0,max:60,step:1,unit:'%',initial:23,desc:'Staatseinnahmen und Attraktivität für gut Verdienende.'},
 corp:{name:'Unternehmenssteuer',min:0,max:40,step:1,unit:'%',initial:20,desc:'Gewinnsteuer; hohe Sätze bremsen private Investitionen.'},
 vat:{name:'Mehrwertsteuer',min:0,max:30,step:1,unit:'%',initial:10,desc:'Konsumsteuer; verteuert Waren für Haushalte.'},
 wage:{name:'Mindestlohn',min:750,max:1800,step:50,unit:' G',initial:950,desc:'Hebt niedrige Löhne, kann aber Arbeitsplätze verteuern.'},
 subsidy:{name:'Wirtschaftsförderung',min:0,max:10,step:1,unit:'%',initial:2,desc:'Fördert Investitionen, kostet einen Anteil der Wirtschaftsleistung.'},
 farmAid:{name:'Agrarförderung',min:0,max:20,step:2,unit:'%',initial:2,desc:'Steigert Ertrag und Agrarinvestitionen, belastet den Haushalt.'},
 benefits:{name:'Arbeitslosengeld',min:0,max:900,step:50,unit:' G',initial:300,desc:'Monatliche Unterstützung je arbeitsloser Person.'},
 pension:{name:'Rente',min:0,max:900,step:50,unit:' G',initial:250,desc:'Monatliche Zahlung je Rentner; verbessert Sicherheit im Alter.'},
 family:{name:'Familienleistung',min:0,max:300,step:25,unit:' G',initial:50,desc:'Monatliche Zahlung je Kind; steigert Kaufkraft und Familienattraktivität.'},
 retirement:{name:'Renteneintrittsalter',min:60,max:70,step:1,unit:' J.',initial:65,desc:'Bestimmt Erwerbsbevölkerung und Zahl der Rentenempfänger.'},
 education:{name:'Bildungsfinanzierung',min:60,max:150,step:10,unit:'%',initial:100,desc:'Verändert Ausgaben und Wirksamkeit vorhandener Einrichtungen.'},
 health:{name:'Gesundheitsfinanzierung',min:60,max:150,step:10,unit:'%',initial:100,desc:'Verändert Ausgaben und medizinische Leistungsfähigkeit.'},
 security:{name:'Sicherheitsbudget',min:60,max:150,step:10,unit:'%',initial:100,desc:'Beeinflusst öffentliche Sicherheit und Personalkosten.'},
 environment:{name:'Umweltstandard',min:0,max:100,step:10,unit:'%',initial:40,desc:'Weniger Emissionen, aber höhere private Betriebskosten.'},
 energyPrice:{name:'Stromtarif',min:60,max:140,step:10,unit:'%',initial:100,desc:'Höhere Tarife entlasten den Staat, belasten Wirtschaft und Haushalte.'},
 tariff:{name:'Importzoll',min:0,max:25,step:1,unit:'%',initial:3,desc:'Zoll auf private Einfuhren ohne Freihandelsabkommen. Einnahmen und Verbraucherpreise hängen von tatsächlichen Importen ab.'}
};
const blank=()=>Object.fromEntries(GOODS.map(g=>[g.id,0]));
const island=s=>ISLANDS.find(i=>i.id===s.island)||ISLANDS[0];
function validName(value){const s=String(value||'').trim();if(s.length<2||s.length>30||!/^\p{Script=Latin}[\p{Script=Latin}\p{M} .'-]*$/u.test(s))return false;
 const n=s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^a-z]/g,'');
 return !/(hitler|nazi|nationalsozial|reichsfuhrer|hakenkreuz|whitepower|whitesuprem|ku klux|kuklux|judenhass|rassenhass|heilhitler|holocaustleugn|kikes|nigger|judensau|gasjuden|neonazi|ssstaat|drittesreich|drittreich|bloodandhonou?r|aryan|arisch|terrorstaat|isisstaat)/i.test(n);
}
function safeFlag(flag){const f=flag||DEFAULT_FLAG,colors=Array.from({length:3},(_,i)=>PALETTE.includes(f.colors?.[i])?f.colors[i]:DEFAULT_FLAG.colors[i]);return {pattern:FLAG_PATTERNS.includes(f.pattern)?f.pattern:'horizontal',colors,symbol:FLAG_SYMBOLS.includes(f.symbol)?f.symbol:'none',symbolColor:PALETTE.includes(f.symbolColor)?f.symbolColor:'#ffffff'}}
function flagAllowed(f){f=safeFlag(f);const black='#18263e',white='#ffffff',red='#a93446';return !(f.pattern==='horizontal'&&f.colors[0]===black&&f.colors[1]===white&&f.colors[2]===red)&&!((f.pattern==='two'?f.colors.slice(0,2):f.colors).every(c=>c===red)&&f.symbol==='circle'&&f.symbolColor===white)}
function rand(w){w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0;return w.seed/4294967296}
function startingBuildings(){return {wind:1,gas:1,water:2,sewage:2,road:3,port:1,digital:1,kita:1,school:2,vocational:1,clinic:3,police:1,fire:1,court:1,recycle:2,park:2}}
function createState(id,name,capital,terrain,flag,difficulty,style=0){
 const pop=10000,priv=blank(),stock=blank(),reserve=blank(),firms=blank(),publicFirms=blank(),orders={};
 for(const g of GOODS){firms[g.id]=Math.max(1,Math.ceil(pop*g.need/g.output*(id===0?1:[.85,1.05,1.2][(style+GOODS.indexOf(g))%3])));stock[g.id]=pop*g.need*.7;reserve[g.id]=pop*g.need*(g.id==='wood'||g.id==='stone'?2.5:.35);orders[g.id]={buy:0,sell:Math.ceil(pop*g.need*1.5)}}
 const policies=Object.fromEntries(Object.entries(POLICIES).map(([k,p])=>[k,p.initial]));
 if(id){
  // Specialize some of the initial firms while keeping every good producible.
  for(const key of AI_SECTORS[style])firms[key]+=1;
  policies.corp=14+style%4*4;policies.taxMid=13+style%5*2;policies.environment=style===2?80:30+style%4*10;policies.farmAid=style===6?10:2;}
 return {id,name,capital,island:terrain,flag:safeFlag(flag),style,treasury:DIFFICULTY[difficulty].cash,privateCash:3200000,pop,education:50,technology:0,research:0,wellbeing:76,environment:78,housingBase:10800,serviceFirms:18,serviceExtraJobs:0,policies,buildings:startingBuildings(),firms,publicFirms,stock,reserve,orders,projects:[],loans:[],deposit:0,arrears:0,bankruptMonths:0,crisis:false,stats:null,history:[],events:[],relations:{},lastTrade:blank(),lastPublicTrade:blank(),tradeTotals:{imports:0,exports:0},lastFinance:{income:0,expense:0,balance:0,rows:[]},balance:0}
}
function createWorld(config={}){
 const name=String(config.name||'Aurelia').trim(),capital=String(config.capital||'Port Nova').trim();
 if(!validName(name)||!validName(capital))throw Error('Bitte verwende einen zulässigen Namen (2–30 Buchstaben).');
 if(AI_NAMES.some(n=>n.toLowerCase()===name.toLowerCase()))throw Error('Dieser Staatsname ist bereits vergeben.');
 const flag=safeFlag(config.flag);if(!flagAllowed(flag))throw Error('Diese Flaggenkombination ist nicht verfügbar.');
 const difficulty=DIFFICULTY[config.difficulty]?config.difficulty:'normal',terrain=ISLANDS.some(i=>i.id===config.island)?config.island:'plains';
 const w={version:VERSION,seed:(config.seed??Date.now())>>>0,month:0,day:0,difficulty,speed:1,states:[createState(0,name,capital,terrain,flag,difficulty)],prices:Object.fromEntries(GOODS.map(g=>[g.id,g.price])),market:{},diplo:{},tradeLog:[],bilateral:{},previousBilateral:{},bilateralMonth:0};
 AI_NAMES.forEach((n,i)=>w.states.push(createState(i+1,n,['Eisfjord','Marina','Solhaven','Steinau','Valon','Korall','Grünhafen','Ostmark'][i],ISLANDS[i%3].id,{pattern:i%2?'vertical':'horizontal',colors:[PALETTE[(i+1)%PALETTE.length],'#ffffff',PALETTE[(i+4)%PALETTE.length]],symbol:'circle',symbolColor:'#d5a945'},difficulty,i)));
 for(const s of w.states)for(const o of w.states)if(o.id!==s.id)s.relations[o.id]={agreement:false,embargo:false};
 for(const s of w.states){s.stats=derive(w,s);record(s,w); }
 const forecast=JSON.parse(JSON.stringify(w));tick(forecast);for(const s of w.states){const f=forecast.states[s.id];s.stats.gdp=f.stats.gdp;s.lastFinance=f.lastFinance;s.balance=f.balance;s.history[0].gdp=f.stats.gdp;s.history[0].balance=f.balance;}
 return w;
}
function event(s,w,message,type='info'){s.events.unshift({month:w.month,day:w.day||0,message,type});s.events=s.events.slice(0,30)}
function cap(s,kind){return sum(PROJECTS.filter(p=>p.kind===kind).map(p=>p.capacity*(s.buildings[p.id]||0)))}
function usedSites(s,site){return sum(PROJECTS.filter(p=>p.site===site).map(p=>(s.buildings[p.id]||0)))+sum(GOODS.filter(g=>g.site===site).map(g=>(s.firms[g.id]||0)+(s.publicFirms[g.id]||0)))+s.projects.filter(p=>p.site===site).length+(site==='land'?Math.ceil(s.housingBase/700):0)+(site==='industry'?s.serviceFirms:0)}
function available(s,site){return Math.max(0,island(s).sites[site]-usedSites(s,site))}
function demand(s,g){const wealth=s.stats?.classes?.high||.18;return s.pop*g.need*(g.id==='luxury'?.55+wealth*2:g.id==='consumer'?.85+wealth:1)}
// Existing companies can expand within their premises instead of consuming
// one new plot per 150 jobs. Old saves have no expansion yet.
function serviceJobs(s){return (s.contractJobs||0)+s.serviceFirms*150+clamp(Number(s.serviceExtraJobs)||0,0,s.serviceFirms*450)}
function privateJobs(s){return serviceJobs(s)+sum(GOODS.map(g=>s.firms[g.id]*g.jobs))}
function derive(w,s){
 const p=s.policies, pop=Math.max(100,s.pop), pensioners=round(pop*clamp(.17+(65-p.retirement)*.008,.11,.24)),children=round(pop*.19),workforce=round((pop-pensioners-children)*.79);
 const qual=s.education/100,high=clamp(.09+qual*.23,.08,.36),mid=clamp(.29+qual*.31,.3,.62),low=1-high-mid;
 const publicJobs=sum(PROJECTS.map(x=>(s.buildings[x.id]||0)*x.jobs))+sum(GOODS.map(g=>s.publicFirms[g.id]*g.jobs));
 const privateJobs=serviceJobs(s)+sum(GOODS.map(g=>s.firms[g.id]*g.jobs));
 const maxWageFactor=clamp(1-(p.wage-950)/2800,.68,1.12);
 const employed=Math.min(workforce,round(publicJobs+privateJobs*maxWageFactor)),employment=employed/Math.max(1,workforce),unemployed=workforce-employed,staff=clamp(workforce/(publicJobs+privateJobs*maxWageFactor||1),.2,1);
 const wages={low:Math.max(p.wage,950+qual*270),mid:1690+qual*550,high:3250+qual*1400};
 const wageBill=employed*(low*wages.low+mid*wages.mid+high*wages.high);
 const l=s.budget?.levels||emptyLevels;
 const energyNeed=(pop*.0037+privateJobs*.006+publicJobs*.003)*(1-.20*l.energy);
 const pollution=(s.buildings.coal||0)*7+(s.buildings.gas||0)*2+(s.buildings.biomass||0)*1.5+sum(GOODS.filter(g=>g.site==='industry').map(g=>(s.firms[g.id]+s.publicFirms[g.id])*.32));
 const renewable=(s.buildings.wind||0)*22+(s.buildings.solar||0)*14;
 const power=cap(s,'power')-renewable*(.13+.10*Math.sin((w.month+(w.day||0)/DAYS)*1.11+s.id))+Math.min(s.technology,10)*cap(s,'power')*.015;
 const ratio=(n,d)=>clamp(n/Math.max(1,d),0,1.2);
 const services={power:ratio(power,energyNeed),water:ratio(cap(s,'water'),pop),sewage:ratio(cap(s,'sewage'),pop),housing:ratio(s.housingBase+cap(s,'housing'),pop),road:ratio(cap(s,'road'),pop),education:ratio(cap(s,'education')*p.education/100,pop),health:ratio(cap(s,'health')*p.health/100,pop),security:ratio(cap(s,'security')*p.security/100,pop),waste:ratio(cap(s,'waste'),pop),park:ratio(cap(s,'park'),pop),digital:ratio(cap(s,'digital'),pop)};
 if(s.crisis)for(const k of ["education","health","security","road","waste"])services[k]*=.8;
 const efficiency=clamp((1+.12*l.economy)*staff*Math.min(1,services.power)*(.7+.3*Math.min(1,services.water))*(.75+.25*Math.min(1,services.road))*(.85+.15*Math.min(1,services.digital))*(.9+qual*.2)*(1+s.technology*.025)*(s.crisis?.8:1),.06,1.6);
 const demandMap=Object.fromEntries(GOODS.map(g=>[g.id,demand(s,g)]));
 const production=Object.fromEntries(GOODS.map(g=>[g.id,(s.firms[g.id]+s.publicFirms[g.id])*g.output*efficiency*(island(s).bonus[g.site]||1)*(g.site==='farm'?1+p.farmAid*.014:1)]));
 const food=s.stats?.food??.96,goods=s.stats?.goods??.95;
 const taxLoad=(low*p.taxLow+mid*p.taxMid+high*p.taxHigh),incomeNet=wageBill*(1-taxLoad/100)/Math.max(1,pop)+(p.benefits*unemployed+p.pension*pensioners+p.family*children)/pop;
 // Tariff costs depend on observed purchases from non-preferential foreign
 // suppliers, not an arbitrary surcharge on all domestically produced goods.
 const tariffExposure=clamp(Number(s.tariffExposure)||0,0,1);
 const inflation=sum(GOODS.map(g=>w.prices[g.id]/g.price))/GOODS.length*(1+p.vat/100+.70*tariffExposure*p.tariff/100);
 const costOfLiving=clamp(inflation*(.8+.2/Math.max(.4,services.housing))*(.78+.22*p.energyPrice/100),.6,3);
 // The player can influence real purchasing power and industry attractiveness
 // independently. Public services and the workforce limit the benefit.
 const socialSecurity=clamp((p.pension/250*.45+p.benefits/300*.30+p.family/50*.25),0,3);
 const purchasingPower=clamp((incomeNet/Math.max(.65,costOfLiving))/850,.35,1.8);
 const poverty=clamp(.42-incomeNet/(2300*costOfLiving)+(1-employment)*.40,0,.7);
 const learningRate=.75*l.society+.48*(Math.min(1.2,services.education)-.65)+.22*(p.education/100-1)+.04*Math.min(1,services.digital);
 const businessClimate=clamp(55+(20-p.corp)*1.65+(100-p.energyPrice)*.33+(p.subsidy-2)*2.5+(s.education-50)*.35+(Math.min(1,services.road)-1)*20+(Math.min(1,services.power)-1)*35+(Math.min(1,services.digital)-1)*15+(purchasingPower-1)*15-(s.crisis?30:0),0,100);
 const satisfaction=clamp(9*l.society+22+25*food+7*goods+12*Math.min(1,services.power)+7*Math.min(1,services.water)+7*Math.min(1,services.housing)+5*Math.min(1,services.health)+4*Math.min(1,services.security)+5*employment+3*Math.min(1,services.park)-taxLoad*.65-poverty*30-(costOfLiving-1)*14+(s.environment-70)*.13+(socialSecurity-1)*5+3*(Math.min(1,services.education)-.8),0,100);
 return {pop,workforce,employed,unemployed,unemployment:unemployed/Math.max(1,workforce)*100,pensioners,children,classes:{low,mid,high},wages,wageBill,publicJobs,privateJobs,staff,services,power,energyNeed,efficiency,production,demand:demandMap,food,goods,poverty,purchasingPower,businessClimate,socialSecurity,learningRate,qualification:s.education,satisfaction,costOfLiving,tariffExposure,pollution,gdp:s.stats?.gdp||0,growth:s.stats?.growth||0,life:s.stats?.life||78,crime:s.stats?.crime||2,trade:s.stats?.trade||0}
}
function laborPlan(w,s,d=derive(w,s)){
 const wageFactor=clamp(1-(s.policies.wage-950)/2800,.68,1.12);
 const readiness=clamp((d.businessClimate-25)/75,0,1);
 const infrastructure=clamp((d.services.power-.50)/.50,0,1)*(.60+.40*Math.min(1,d.services.road))*(.70+.30*Math.min(1,d.services.digital))*(.70+.30*Math.min(1,d.services.water));
 const target=d.workforce*(.925+.018*(s.budget?.levels?.economy||0)+.055*readiness);
 // A small natural unemployment buffer remains, even with good conditions.
 const gap=Math.max(0,(target-d.employed)/wageFactor);
 const liquidity=Math.max(0,s.privateCash-Math.max(100000,s.pop*25));
 const electricity=Math.max(0,(d.power/.88-d.energyNeed)/.006);
 const serviceDemand=Math.max(0,Math.floor(s.pop*clamp(.445+.06*(d.purchasingPower-1),.36,.50))-serviceJobs(s));
 const serviceSpace=available(s,'industry')*150+Math.max(0,s.serviceFirms*450-(Number(s.serviceExtraJobs)||0));
 const goodsSpace=sum(GOODS.map(g=>available(s,g.site)*g.jobs/GOODS.filter(x=>x.site===g.site).length));
 const room=Math.min(serviceDemand,serviceSpace)+goodsSpace;
 const monthlyCapacity=Math.floor(Math.max(0,Math.min(gap*(.18+.95*readiness)*infrastructure,d.workforce*.14*readiness*infrastructure,liquidity/1200,electricity,room)));
 return {monthlyCapacity,target:Math.round(target),gap:Math.ceil(gap),liquidity,electricity,serviceDemand,serviceSpace,infrastructure,readiness};
}
function goodsOpportunities(w,s,d){
 const p=s.policies;
 return GOODS.map(g=>{
   // Actual public orders form additional demand for material producers.
   // Household consumption is not increased artificially.
   const need=d.demand[g.id]+(MATERIALS.includes(g.id)?pendingMaterial(s,g.id)*1.5:0);
   const market=w.market[g.id];
   const external=s.id&&AI_SECTORS[s.style]?.includes(g.id)&&market
     ?clamp((market.wanted-market.offered)/Math.max(1,market.wanted)*.32,0,.32):0;
   return {g,score:external+(need-d.production[g.id])/Math.max(1,need)*1.15+clamp(.65-s.stock[g.id]/Math.max(1,need),-.25,.65)*.55+(w.prices[g.id]/g.price-1)*.5+(g.site==='farm'?p.farmAid*.012:0)};
 }).sort((a,b)=>b.score-a.score);
}
function investInJobs(w,s){
 const d=derive(w,s),plan=laborPlan(w,s,d),before=privateJobs(s);
 s.serviceExtraJobs=clamp(Number(s.serviceExtraJobs)||0,0,s.serviceFirms*450);
 let budget=Math.floor(plan.monthlyCapacity/6*(.90+rand(w)*.20));
 // Commodity investments depend on real demand, even in a healthy labour
 // market. When labour is scarce, expanded service firms can release jobs
 // to farms and industry rather than leave material shortages unresolved.
 let goodsBudget=Math.floor(Math.max(budget*.45,(65+d.workforce*.006)*plan.readiness*plan.infrastructure));
 let goodsBuilt=0;
 while(goodsBudget>0||goodsBuilt===0){
   const current=derive(w,s),fresh=laborPlan(w,s,current),ranked=goodsOpportunities(w,s,current);
   const transferable=Math.min(s.serviceExtraJobs,Math.ceil(serviceJobs(s)*.035));
   const possible=Math.min(budget+transferable,Math.max(0,fresh.electricity)+transferable);
   if(plan.readiness<.08||fresh.infrastructure<.20)break;
   const best=ranked.find(x=>x.score>.10&&available(s,x.g.site)>0&&x.g.jobs<=possible&&s.privateCash>=110000+Math.max(100000,s.pop*25)&&(x.g.jobs<=goodsBudget||(goodsBuilt===0&&x.score>.38)));
   if(!best)break;
   s.firms[best.g.id]++;s.privateCash-=110000;goodsBudget-=best.g.jobs;goodsBuilt++;
   const newJobs=Math.min(budget,best.g.jobs);
   budget-=newJobs;s.serviceExtraJobs-=best.g.jobs-newJobs;
 }
 const current=derive(w,s),updated=laborPlan(w,s,current);
 // Service businesses follow household demand, not only raw material prices.
 // Both new businesses and profitable existing firms are allowed to hire.
 let serviceBudget=Math.floor(Math.max(0,Math.min(budget,updated.serviceDemand,updated.serviceSpace,updated.electricity,updated.liquidity/1200)));
 let firmBudget=Math.floor(serviceBudget*.55/150);
 while(firmBudget>0&&serviceBudget>=150&&available(s,'industry')>0&&s.privateCash>=180000+Math.max(100000,s.pop*25)){
   s.serviceFirms++;s.privateCash-=180000;firmBudget--;serviceBudget-=150;
 }
 const extra=Math.floor(Math.max(0,Math.min(serviceBudget,s.serviceFirms*450-s.serviceExtraJobs,(s.privateCash-Math.max(100000,s.pop*25))/850)));
 if(extra>0){s.serviceExtraJobs+=extra;s.privateCash-=extra*850;serviceBudget-=extra;}
 while(serviceBudget>=150&&available(s,'industry')>0&&s.privateCash>=180000+Math.max(100000,s.pop*25)){
   s.serviceFirms++;s.privateCash-=180000;serviceBudget-=150;
 }
 s.lastHiring={change:privateJobs(s)-before,month:w.month,day:w.day||0};
}
function resizeWeakBusinesses(w,s,d){
 const climate=d.businessClimate/100;
 if(s.privateCash<100000||d.businessClimate<28||d.services.power<.65){
   const risk=clamp((.36-climate)*1.6+(s.privateCash<100000?.3:0)+(d.services.power<.65?.25:0),.02,.75);
   if(rand(w)<risk){
     const before=privateJobs(s);
     const overs=goodsOpportunities(w,s,d).reverse().find(x=>x.score<-.15&&s.firms[x.g.id]>1);
     if(overs)s.firms[overs.g.id]--;
     else if((s.serviceExtraJobs||0)>0)s.serviceExtraJobs=Math.max(0,s.serviceExtraJobs-Math.max(15,Math.round(serviceJobs(s)*.025)));
     else if(s.serviceFirms>4)s.serviceFirms--;
     s.serviceExtraJobs=clamp(Number(s.serviceExtraJobs)||0,0,s.serviceFirms*450);
     if(s.lastHiring&&s.lastHiring.month===w.month&&s.lastHiring.day===(w.day||0))s.lastHiring.change+=privateJobs(s)-before;
   }
 }
}
function creditLimit(w,s){const monthly=Math.max(0,s.lastFinance.income||s.stats.wageBill*.16);return Math.max(0,Math.floor(Math.min((monthly*8+s.pop*180)*DIFFICULTY[w.difficulty].credit,120000000)-debt(s)-s.arrears))}
function debt(s){return sum(s.loans.map(l=>l.principal))}
function loanRate(w,s){return clamp((.04+debt(s)/Math.max(1,s.stats.gdp*12||s.pop*1000)*.10+(s.crisis?.035:0))*DIFFICULTY[w.difficulty].interest,.025,.18)}
function borrow(w,s,amount,term=24){amount=Math.floor(Number(amount));term=Number(term);if(![12,24,60].includes(term)||!Number.isFinite(amount)||amount<10000||amount>creditLimit(w,s))return 'Kreditbetrag liegt außerhalb des verfügbaren Rahmens.';
 const rate=loanRate(w,s);s.loans.push({principal:amount,rate,months:term,installment:amount/term});s.treasury+=amount;event(s,w,'Bankkredit über '+round(amount).toLocaleString('de-DE')+' G ausgezahlt.');return null}
function repay(s,amount){amount=Math.floor(Number(amount));if(amount>s.treasury||amount>debt(s)+1)return 'Betrag nicht verfügbar.';amount=Math.min(amount,debt(s));if(!(amount>0))return 'Kein Betrag verfügbar.';s.treasury-=amount;for(const l of s.loans){const a=Math.min(l.principal,amount);l.principal-=a;amount-=a;if(amount<=0)break}s.loans=s.loans.filter(l=>l.principal>.01);return null}
function deposit(s,amount){amount=Math.floor(Number(amount));if(!Number.isFinite(amount)||!amount||amount>s.treasury||-amount>s.deposit)return 'Betrag nicht verfügbar.';s.treasury-=amount;s.deposit+=amount;return null}
function setPolicy(s,key,value){const p=POLICIES[key];value=Number(value);if(!p||!Number.isFinite(value))return false;s.policies[key]=clamp(Math.round(value/p.step)*p.step,p.min,p.max);return true}
function setOrder(s,g,key,value){if(!G[g]||!['buy','sell'].includes(key)||!Number.isFinite(Number(value)))return false;s.orders[g][key]=clamp(Math.round(Number(value)),0,1000000);if(s.orders[g].sell&&s.orders[g].buy>=s.orders[g].sell){if(key==='buy'){s.orders[g].buy=Math.min(s.orders[g].buy,999999);s.orders[g].sell=s.orders[g].buy+1;}else s.orders[g].buy=Math.max(0,s.orders[g].sell-1)}return true}
function projectDef(id){if(P[id])return P[id];if(id.startsWith('firm:')&&G[id.slice(5)]){const g=G[id.slice(5)];return {id,name:'Staatsbetrieb · '+g.name,section:g.site==='industry'?'economy':'farm',cost:230000+g.jobs*2600,months:3,capacity:g.output,upkeep:g.jobs*200,jobs:g.jobs,site:g.site,kind:'firm',good:g.id,label:g.name}}return null}
// Construction contracts are prepaid. The material budget covers the highest
// possible market price; actual unused gold is automatically returned.
// Old projects have no pending materials: they were already fully supplied.
function materialsFor(d){return {wood:Math.ceil(d.cost/40000),stone:Math.ceil(d.cost/26000)}}
function pendingMaterial(s,g){return sum(s.projects.map(p=>Math.max(0,p.materials?.[g]||0)))}
function constructionQuote(s,d){
 const required=materialsFor(d),missing=Object.fromEntries(MATERIALS.map(g=>[g,Math.max(0,required[g]-s.reserve[g])]));
 const budget=sum(MATERIALS.map(g=>missing[g]*G[g].price*MAX_PRICE));
 return {required,missing,budget,total:d.cost+budget};
}
function projectNeedsMaterial(p){return MATERIALS.some(g=>(p.materials?.[g]||0)>1e-6)}
function projectCanAdvance(p){
 if(!projectNeedsMaterial(p))return true;
 const required=materialsFor(projectDef(p.id)),next=Math.max(0,p.left-DT);
 return MATERIALS.every(g=>(p.materials[g]||0)<=required[g]*next/p.total+1e-6);
}
// Deliver to projects with the least material for the next ten workdays first,
// then fill remaining orders. Quantity and gold always come from real inventories.
function deliverMaterial(s,g,qty,price){
 const original=qty;
 for(const nearTerm of [true,false]){
  for(const p of s.projects){
   if(qty<=1e-8)break;if(!p.materials||p.materials[g]<=1e-8)continue;
   const required=materialsFor(projectDef(p.id))[g];
   const needed=nearTerm?Math.max(0,p.materials[g]-required*Math.max(0,p.left-10*DT)/p.total):p.materials[g];
   const affordable=price>0?(p.materialBudget||0)/price:Infinity;
   const n=Math.min(qty,needed,affordable);
   if(n<=0)continue;
   p.materials[g]=Math.max(0,p.materials[g]-n);p.materialBudget=Math.max(0,(p.materialBudget||0)-n*price);qty-=n;
   if(!projectNeedsMaterial(p)){s.treasury+=p.materialBudget;p.materialBudget=0;p.materials.wood=0;p.materials.stone=0;}
  }
 }
 return original-qty;
}
function procureLocal(w,s,need,c){
 for(const g of MATERIALS){
  const reserved=deliverMaterial(s,g,Math.min(s.reserve[g],pendingMaterial(s,g)),0);
  s.reserve[g]=Math.max(0,s.reserve[g]-reserved);
  // Buy excess inventory, or up to half of today's local output when
  // inventories are low. Household food and consumer goods are unaffected.
  const available=Math.max(0,s.stock[g]-need[g]*2*DT,c?Math.min(s.stock[g],c.production[g]*.5):0);
  const purchased=deliverMaterial(s,g,Math.min(available,pendingMaterial(s,g)),w.prices[g]);
  const value=purchased*w.prices[g];s.stock[g]=Math.max(0,s.stock[g]-purchased);s.privateCash+=value;
  if(c){c.privateIn+=value;c.sales+=value;}
 }
}
function build(w,s,id){const d=projectDef(id);if(!d)return 'Unbekanntes Projekt.';if(s.crisis)return 'Während der Haushaltssanierung sind neue Projekte gesperrt.';
 if(available(s,d.site)<1)return 'Keine geeignete Fläche verfügbar.';
 const quote=constructionQuote(s,d);if(s.treasury<quote.total)return 'Nicht genug Staatsvermögen.';
 s.treasury-=quote.total;
 for(const g of MATERIALS)s.reserve[g]=Math.max(0,s.reserve[g]-quote.required[g]);
 s.projects.push({id,site:d.site,left:d.months,total:d.months,cost:d.cost,materials:quote.missing,materialBudget:quote.budget});
 procureLocal(w,s,derive(w,s).demand);
 event(s,w,d.name+' in Auftrag gegeben.');return null
}
function cancelProject(s,index){const p=s.projects[index];if(!p)return false;
 s.treasury+=p.cost*(p.left/p.total)*.6+(p.materialBudget||0);
 if(p.materials){const required=materialsFor(projectDef(p.id));
  for(const g of MATERIALS)s.reserve[g]+=Math.max(0,required[g]*p.left/p.total-p.materials[g]);
 }
 s.projects.splice(index,1);return true
}
function retire(w,s,id){const d=projectDef(id);if(!d)return 'Unbekannte Anlage.';if(d.kind==='firm'){if(!s.publicFirms[d.good])return 'Kein Staatsbetrieb.';s.publicFirms[d.good]--;}else{if(!s.buildings[id])return 'Keine Anlage vorhanden.';s.buildings[id]--;}s.treasury+=d.cost*.17;event(s,w,d.name+' veräußert.');return null}
// Record every paid delivery, independently of the capped transaction log.
function flow(w,from,to,previous=false){
 return (previous?w.previousBilateral:w.bilateral)?.[from+':'+to]||{value:0,qty:0,construction:0,tax:0,goods:{}};
}
function bilateral(w,from,to,good,qty,value,construction,tax){
 const book=w.bilateral||(w.bilateral={}),key=from+':'+to;
 const f=book[key]||(book[key]={value:0,qty:0,construction:0,tax:0,goods:{}});
 f.value+=value;f.qty+=qty;f.construction+=construction?value:0;f.tax+=tax;
 f.goods[good]=(f.goods[good]||0)+value;
}
function tradeBetween(w,a,b,previous=false){
 return {imports:flow(w,b,a,previous),exports:flow(w,a,b,previous)};
}
function foreignProfile(w,s){
 const d=derive(w,s);
 const strengths=GOODS.map(g=>({id:g.id,ratio:d.production[g.id]/Math.max(1,d.demand[g.id])}))
   .sort((a,b)=>b.ratio-a.ratio);
 const sells={},buys={};
 for(const o of w.states)if(o.id!==s.id){
  for(const [id,v] of Object.entries(flow(w,s.id,o.id).goods))sells[id]=(sells[id]||0)+v;
  for(const [id,v] of Object.entries(flow(w,o.id,s.id).goods))buys[id]=(buys[id]||0)+v;
 }
 const top=map=>Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([id])=>id);
 return {focus:AI_SECTORS[s.style]||[],strengths:strengths.filter(x=>x.ratio>=1.05).slice(0,2).map(x=>x.id),exports:top(sells),imports:top(buys)};
}
// A pact is useful only when the economies have complementary supply and
// demand or they already trade. Exposure is valued at the actual world price.
function partnershipPotential(w,a,b){
 if(tradeBlocked(a,b))return 0;
 const da=derive(w,a),db=derive(w,b);
 let value=0;
 for(const g of GOODS){
  const supply=(s,d)=>Math.max(0,d.production[g.id]-d.demand[g.id]);
  const deficit=(s,d)=>Math.max(0,d.demand[g.id]-d.production[g.id])+(MATERIALS.includes(g.id)?pendingMaterial(s,g.id):0);
  value+=(Math.min(supply(a,da),deficit(b,db))+Math.min(supply(b,db),deficit(a,da)))*w.prices[g.id];
 }
 const current=tradeBetween(w,a.id,b.id),previous=tradeBetween(w,a.id,b.id,true);
 return value+Math.max(current.imports.value+current.exports.value,previous.imports.value+previous.exports.value);
}
function setPact(w,s,o,next){
 s.relations[o.id].agreement=next;o.relations[s.id].agreement=next;
 for(const [a,b] of [[s,o],[o,s]]){
  a.relations[b.id].offer=false;
  if(!next)a.relations[b.id].cooldown=w.month+3;
  event(a,w,(next?'Handelsabkommen mit ':'Handelsabkommen beendet: ')+b.name,next?'good':'info');
 }
}
function agreement(w,s,id,kind){
 const o=w.states.find(x=>x.id===id);if(!o||id===s.id)return 'Unbekannter Staat.';
 const r=s.relations[id],other=o.relations[s.id];
 if(kind==='embargo'){
  r.embargo=!r.embargo;
  if(r.embargo){if(r.agreement)setPact(w,s,o,false);r.offer=other.offer=false;}
  return null;
 }
 if(kind==='agreement'){
  if(tradeBlocked(s,o))return 'Handelsabkommen bei Embargo nicht möglich.';
  setPact(w,s,o,!r.agreement);return null;
 }
 if(kind==='decline'){r.offer=other.offer=false;r.cooldown=other.cooldown=w.month+3;return null;}
 return 'Unbekannte Maßnahme.';
}
// AI governments negotiate among themselves, and extend invitations to the
// player. Inviting the player does not change policy without their consent.
function aiDiplomacy(w){
 const player=w.states[0];
 for(const s of w.states.slice(1)){
  if(s.crisis)continue;
  const relations=s.relations,active=Object.values(relations).filter(r=>r.agreement).length;
  const eligible=o=>!relations[o.id].agreement&&!tradeBlocked(s,o)&&(relations[o.id].cooldown||0)<=w.month&&!o.crisis;
  // No flood of offers: up to one new initiative per country per quarter.
  if((w.month+s.id)%3!==0||active>=3)continue;
  const candidates=w.states.filter(o=>o.id!==s.id&&eligible(o)&&
   (o.id===0||Object.values(o.relations).filter(r=>r.agreement).length<3))
   .map(o=>({o,score:partnershipPotential(w,s,o)})).sort((a,b)=>b.score-a.score||a.o.id-b.o.id);
  const best=candidates[0];if(!best||best.score<Math.max(10000,s.pop*1.5))continue;
  if(best.o.id===0){
   if(!player.relations[s.id].offer){player.relations[s.id].offer=true;event(player,w,s.name+' bietet ein Handelsabkommen an.','good');}
  }else setPact(w,s,best.o,true);
 }
}
// Prospective pact effects use the same world engine and the same seed.
function projectPartnership(w,id,days=30){
 const other=w.states[id];if(!other||id===0||tradeBlocked(w.states[0],other))return null;
 function run(change){
  const copy=JSON.parse(JSON.stringify(w)),s=copy.states[0];
  if(change)agreement(copy,s,id,'agreement');
  const total={imports:0,exports:0,partner:0,tax:0,cash:0};
  for(let i=0;i<days;i++){
   const reset=(copy.day||0)===0,entry=tradeBetween(copy,0,id);
   const before=reset?{imports:0,exports:0,partner:0,tax:0}:{...s.tradeTotals,partner:entry.imports.value+entry.exports.value,tax:entry.imports.tax||0};
   advanceDay(copy);const after=tradeBetween(copy,0,id);
   total.imports+=s.tradeTotals.imports-before.imports;total.exports+=s.tradeTotals.exports-before.exports;
   total.partner+=after.imports.value+after.exports.value-before.partner;
   total.tax+=(after.imports.tax||0)-before.tax;
  }
  total.cash=s.treasury;return total;
 }
 return {days,base:run(false),changed:run(true)};
}
function record(s,w){s.history.push({month:w.month,cash:s.treasury,balance:s.balance,pop:s.pop,gdp:s.stats.gdp,happy:s.wellbeing,debt:debt(s),unemployment:s.stats.unemployment});if(s.history.length>120)s.history.shift()}
function financeRows(s){return s.lastFinance.rows||[]}
function finishProjects(w,s){for(const p of s.projects)if(projectCanAdvance(p))p.left=Math.max(0,Math.round((p.left-DT)*DAYS)/DAYS);for(const p of s.projects.filter(p=>p.left<=0)){const d=projectDef(p.id);if(d.kind==='firm')s.publicFirms[d.good]++;else s.buildings[p.id]=(s.buildings[p.id]||0)+1;event(s,w,d.name+' fertiggestellt.','good')}s.projects=s.projects.filter(p=>p.left>0)}
function tradeBlocked(a,b){return a.relations[b.id]?.embargo||b.relations[a.id]?.embargo}
// Automatic reserve management for the streamlined government. Private trade
// stays independent. Custom player orders remain stored for the detailed view.
function automaticOrder(s,g,need){
 const material=g.id==='wood'||g.id==='stone';
 const food=['grain','fish','meat','veg','fruit'].includes(g.id);
 const target=material?Math.ceil(Math.max(need*1.6,g.id==='wood'?40:65)):Math.ceil(need*.55);
 const affordable=!s.crisis&&s.treasury>Math.max(350000,-s.balance*2);
 return {buy:affordable&&(material||(food&&s.stock[g.id]<need))?target:0,sell:Math.ceil(Math.max(need*1.5,target*2))};
}
function market(w,ctx,newMonth){
 if(newMonth){w.previousBilateral=w.bilateral||{};w.bilateral={};w.bilateralIncomplete=false;w.bilateralMonth=w.month;w.market={};w.tradeLog=[];for(const s of w.states){s.lastTrade=blank();s.lastPublicTrade=blank();s.tradeTotals={imports:0,exports:0}}}
 // Separate construction shipments from ordinary trade so regular material
 // orders never jump ahead of food. Only a limited share of a real port's
 // capacity can be used, with alternating material priority each day.
 const urgent=ctx.some(c=>MATERIALS.some(g=>pendingMaterial(c.s,g)>1e-6));
 const constructionVolume={},constructionWanted={};
 const materialOrder=(w.month*DAYS+w.day)%2?MATERIALS:[...MATERIALS].reverse();
 const phases=[...(urgent?materialOrder.map(id=>({g:G[id],construction:true})):[]),...GOODS.map(g=>({g,construction:false}))];
 for(const {g,construction} of phases){
 const asks=[],bids=[],price=w.prices[g.id];
 for(const c of ctx){const s=c.s,need=c.need[g.id],o=(w.autoProcurement===true&&s.id===0)?automaticOrder(s,g,need):s.orders[g.id];
 const surplus=Math.max(0,s.stock[g.id]-need*(construction?.45:1.0)),short=Math.max(0,need*1.05-s.stock[g.id]);
 if(construction){
  const pending=pendingMaterial(s,g.id);
  if(pending>1e-6)bids.push({c,qty:pending,public:true});
 }else{
  if(short>0&&s.privateCash>price*short*.1)bids.push({c,qty:short,public:false});
  if(o.buy>0&&s.reserve[g.id]<o.buy&&!s.crisis)bids.push({c,qty:o.buy-s.reserve[g.id],public:true});
 }
 if(surplus>0)asks.push({c,qty:surplus,public:false});
 if(o.sell>0&&s.reserve[g.id]>o.sell)asks.push({c,qty:s.reserve[g.id]-o.sell,public:true});
 }
 const offered=sum(asks.map(x=>x.qty)),wanted=sum(bids.map(x=>x.qty));
 bids.sort((a,b)=>((a.c.s.id+w.month*DAYS+w.day)%9)-((b.c.s.id+w.month*DAYS+w.day)%9)||Number(a.public)-Number(b.public));
 let volume=0;
 // Preferred routes clear first, then all remaining bids compete normally.
 // Same stock, prices, cash and port limits apply in both rounds.
 for(const preferred of [true,false])for(const b of bids){
 const buyer=b.c.s;for(const a of asks){
 const seller=a.c.s,epsilon=construction?1e-6:.01;if(buyer.id===seller.id||Boolean(buyer.relations[seller.id]?.agreement)!==preferred||tradeBlocked(buyer,seller)||a.qty<epsilon||b.qty<epsilon)continue;
 const taxable=!b.public&&!buyer.relations[seller.id]?.agreement;
 const tax=taxable?buyer.policies.tariff/100:0;
 const unit=price*(1+tax),availableMoney=construction?sum(buyer.projects.map(p=>p.materialBudget||0)):b.public?(w.autoProcurement===true&&buyer.id===0&&buyer.budget?budgetFree(buyer):buyer.treasury):buyer.privateCash;
 let sold=Math.min(a.qty,b.qty,availableMoney/unit,a.c.port,b.c.port,construction?Math.min(a.c.constructionPort,b.c.constructionPort):Infinity);
 if(sold<epsilon)continue;
 if(construction){sold=deliverMaterial(buyer,g.id,sold,price);if(sold<=1e-8)continue;a.c.constructionPort-=sold;b.c.constructionPort-=sold;}
 const val=sold*price,tariff=val*tax;
 (a.public?seller.reserve:seller.stock)[g.id]-=sold;
 if(!construction){
  (b.public?buyer.reserve:buyer.stock)[g.id]+=sold;
  if(b.public){buyer.treasury-=val;b.c.tradeOut+=val;}else{buyer.privateCash-=val+tariff;b.c.privateOut+=val+tariff;b.c.tariffs+=tariff;if(taxable)b.c.taxableImports+=val;}
 }
 // Construction imports were prepaid as part of the project contract.
 if(a.public){seller.treasury+=val;a.c.tradeIn+=val;}else{seller.privateCash+=val;a.c.privateIn+=val;a.c.sales+=val;}
 buyer.lastTrade[g.id]+=sold;seller.lastTrade[g.id]-=sold;if(b.public)buyer.lastPublicTrade[g.id]+=sold;if(a.public)seller.lastPublicTrade[g.id]-=sold;
 buyer.tradeTotals.imports+=val;seller.tradeTotals.exports+=val;
 bilateral(w,seller.id,buyer.id,g.id,sold,val,construction,tariff);
 a.qty-=sold;b.qty-=sold;a.c.port-=sold;b.c.port-=sold;volume+=sold;
 if(w.tradeLog.length<180)w.tradeLog.push({good:g.id,from:seller.id,to:buyer.id,qty:sold,value:val,public:a.public||b.public,construction});
 }}
 if(construction){constructionVolume[g.id]=volume;constructionWanted[g.id]=wanted;continue;}
 const totalWanted=wanted+Math.max(0,(constructionWanted[g.id]||0)-(constructionVolume[g.id]||0));
 const pressure=(totalWanted-offered)/Math.max(1,totalWanted+offered),noise=(rand(w)-.5)*.045*Math.sqrt(DT)*DIFFICULTY[w.difficulty].volatility;
 w.prices[g.id]=clamp(price*(1+pressure*.11*DT+noise)+.06*DT*(g.price-price),g.price*.45,g.price*MAX_PRICE);
 w.market[g.id]={offered,wanted:totalWanted,volume:volume+(constructionVolume[g.id]||0)+(w.market[g.id]?.volume||0),price:w.prices[g.id]};
 }
}

// Government budget: cash earmarks, not newly created money. Only the player's
// simplified government opts in. Existing saves retain every asset and loan.
const BUDGET_AREAS=[
 {id:'energy',name:'Energie',icon:'bolt',desc:'Kraftwerke und bis zu 20 % weniger Strombedarf',color:'#c79032'},
 {id:'infra',name:'Infrastruktur',icon:'building',desc:'Versorgung, Wohnraum und mehr Zuzug',color:'#3978cf'},
 {id:'society',name:'Gesellschaft',icon:'heart',desc:'Bildung, Gesundheit und bis zu 9 Punkte mehr Zufriedenheit',color:'#8d69c5'},
 {id:'economy',name:'Wirtschaft & Handel',icon:'trend',desc:'Handel, mehr Jobs und bis zu 12 % höhere Produktivität',color:'#258b80'},
 {id:'reserve',name:'Rücklagen',icon:'wallet',desc:'Bankguthaben für finanzielle Engpässe',color:'#78869c'},
 {id:'repay',name:'Kredittilgung',icon:'bank',desc:'Zusätzliche Rückzahlung bestehender Kredite',color:'#c16d75'}
];
const DEFAULT_BUDGET={energy:20,infra:30,society:25,economy:15,reserve:5,repay:5};
const budgetKeys=BUDGET_AREAS.map(a=>a.id),investKeys=budgetKeys.slice(0,4);
const budgetZero=()=>Object.fromEntries(budgetKeys.map(k=>[k,0]));
function budgetValid(plan){return !!plan&&budgetKeys.every(k=>Number.isInteger(plan[k])&&plan[k]>=0&&plan[k]<=100)&&budgetRemaining(plan)>=0}
function budgetRemaining(plan){return 100-sum(budgetKeys.map(k=>plan[k]))}
function budgetEdit(plan,key,value){
 if(!budgetKeys.includes(key)||!budgetValid(plan)||!Number.isFinite(value))return {...plan};
 return {...plan,[key]:clamp(round(value),0,plan[key]+budgetRemaining(plan))};
}
function enableBudget(w){
 const s=w.states[0];if(s.budget&&budgetValid(s.budget.plan))return false;
 s.budget={plan:{...DEFAULT_BUDGET},funds:budgetZero(),spent:budgetZero(),total:budgetZero(),released:0,month:w.month};
 return true;
}
function budgetRebalance(plan,key,value){
 if(!budgetKeys.includes(key)||!budgetValid(plan)||!Number.isFinite(Number(value)))return {...plan};
 const v=clamp(round(Number(value)),0,100),left=100-v,others=budgetKeys.filter(k=>k!==key),old=100-plan[key];
 const weights=others.map(k=>old?plan[k]/old:1/others.length);
 const out={...plan,[key]:v},remainders=others.map((k,i)=>({k,raw:weights[i]*left}));
 for(const x of remainders)out[x.k]=Math.floor(x.raw);
 remainders.sort((a,b)=>(b.raw-Math.floor(b.raw))-(a.raw-Math.floor(a.raw)));
 let missed=100-sum(budgetKeys.map(k=>out[k]));for(let i=0;i<missed;i++)out[remainders[i%remainders.length].k]++;
 return out;
}
function setBudget(w,plan){
 if(!budgetValid(plan))return false;
 enableBudget(w);const b=w.states[0].budget;
 if(budgetKeys.every(k=>b.plan[k]===plan[k]))return true;
 // Release only the fraction explicitly cut, including previously idle cash.
 const keys=[...budgetKeys,'idle'];
 const before={...b.plan,idle:budgetRemaining(b.plan)},after={...plan,idle:budgetRemaining(plan)};
 const funds={...b.funds,idle:b.idle||0};
 let released=0,increase=0;
 for(const k of keys){
  if(before[k]>after[k]){
   const cut=funds[k]*(before[k]-after[k])/before[k];
   funds[k]-=cut;released+=cut;
  }else increase+=after[k]-before[k];
 }
 for(const k of keys)if(after[k]>before[k])funds[k]+=released*(after[k]-before[k])/increase;
 b.idle=funds.idle;
 for(const k of budgetKeys)b.funds[k]=funds[k];
 b.plan=Object.fromEntries(budgetKeys.map(k=>[k,plan[k]]));
 return true;
}
function budgetFloor(s){return Math.max(350000,(s.lastFinance?.expense||0)*.75,-Math.min(0,s.balance||0)*3)}
function budgetFunds(s){return (s.budget?.idle||0)+sum(budgetKeys.map(k=>Math.max(0,Number(s.budget?.funds?.[k])||0)))}
function reconcileBudget(s){
 if(!s.budget)return;
 const available=Math.max(0,s.treasury-budgetFloor(s)),total=budgetFunds(s);
 if(total>available&&total>0){
  s.budget.idle=(s.budget.idle||0)*available/total;
  for(const k of budgetKeys)s.budget.funds[k]*=available/total;
 }
}
function budgetFree(s){return Math.max(0,s.treasury-budgetFloor(s)-budgetFunds(s))}
function budgetMonthly(s){
 // Interest on bank deposits is not paid into the current account.
 const interest=s.lastFinance?.rows?.find(r=>r.name==='Anlagezinsen')?.value||0;
 return s.crisis||s.arrears>1?0:Math.max(0,s.balance-interest);
}
function budgetAreaFor(kind){return kind==='power'?'energy':['water','housing','sewage','road','waste'].includes(kind)?'infra':['education','health','security','park'].includes(kind)?'society':'economy'}
const BUDGET_SERVICES={
 energy:[['power',1.18,1.4,['solar','wind','hydro','gas','biomass']]],
 infra:[['water',1.13,1.25,['water']],['housing',1.08,1.1,['housing']],['sewage',1.07,1,['sewage']],['road',1.13,1.1,['road','rail']],['waste',1.05,.94,['recycle']]],
 society:[['education',1.10,1.12,['kita','school','vocational','university']],['health',1.09,1.2,['clinic','hospital']],['security',1.02,1,['police','fire','court']],['park',.95,.65,['park']]],
 economy:[['digital',1.16,1.15,['digital']],['port',1.18,1.15,['port']],['research',1,0.55,['research']]]
};
function budgetCapacity(s,kind,d,w){
 const queued=s.projects.filter(x=>projectDef(x.id)?.kind===kind);
 const anticipated=sum(queued.map(x=>projectDef(x.id).capacity));
 if(kind==='power')return {capacity:d.power+anticipated*.90,need:d.energyNeed*1.04};
 if(kind==='port'){
  // Port upgrades follow actual throughput, with a higher target only when
  // a meaningful part of current capacity is used.
  const day=w.day||DAYS;
  const volume=previous=>sum(w.states.filter(o=>o.id!==s.id).map(o=>flow(w,s.id,o.id,previous).qty+flow(w,o.id,s.id,previous).qty));
  const recent=day>=5?volume(false)*DAYS/day:volume(true);
  return {capacity:cap(s,'port')+anticipated,need:Math.max(recent,Math.min(cap(s,'port')||550,s.pop*.025))};
 }
 if(kind==='research')return {capacity:cap(s,'research')+anticipated,need:Math.max(1000,s.pop*.065)};
 const factor=['education','health','security'].includes(kind)?s.policies[kind]/100:1;
 return {capacity:(cap(s,kind)+anticipated+(kind==='housing'?s.housingBase:0))*factor,need:s.pop*1.025};
}
function budgetCandidates(w,s,area,d=derive(w,s),stage=100){
 const out=[];
 for(const [kind,target,weight,ids] of BUDGET_SERVICES[area]||[]){
  const q=budgetCapacity(s,kind,d,w),mult=stage===75?.88:stage===125?1.10:stage===150?1.20:1,gap=target*mult*q.need-q.capacity;
  if(stage===0)continue;
  // Do not build to chase tiny shortfalls; count work already commissioned.
  if(gap<=q.need*.025)continue;
  if(kind==='research'&&(d.services.power<.98||d.services.digital<.9||s.balance<30000))continue;
  if(kind==='port'&&q.capacity>=q.need*1.08&&cap(s,'port')>0)continue;
  const options=ids.map(id=>projectDef(id)).filter(p=>available(s,p.site)>0&&s.projects.filter(x=>x.id===p.id).length<Math.max(2,Math.ceil(s.pop/20000)));
  if(!options.length)continue;
  const rank=p=>{
   const effective=p.capacity*(kind==='power'&&['solar','wind'].includes(p.id)?.84:1);
   const usable=Math.min(effective,Math.max(gap,effective*.40));
   const expense=constructionQuote(s,p).total+(p.upkeep+p.jobs*1450)*12;
   return expense/Math.max(1,usable)*(1+p.months*.018);
  };
  options.sort((a,b)=>rank(a)-rank(b)||a.id.localeCompare(b.id));
  out.push({kind,id:options[0].id,options:options.map(p=>p.id),priority:gap/Math.max(1,q.need)*weight,coverage:q.capacity/Math.max(1,q.need)});
 }
 return out.sort((a,b)=>b.priority-a.priority);
}
function budgetPlanProjects(w,s){
 const b=s.budget;if(!b||s.crisis||s.arrears>1)return;
 const d=derive(w,s),limit=Math.min(24,Math.max(6,Math.ceil(s.pop/7000)+4));
 // A project is paid in full from its own category. No borrowing or funds
 // from another category happen without the player's decision.
 for(const area of investKeys){
  if(s.projects.length>=limit||!(b.amounts||b.plan)[area])continue;
  const ranked=budgetCandidates(w,s,area,d),candidate=ranked[0];if(!candidate)continue;
  const available=Math.min(b.funds[area],Math.max(0,s.treasury-budgetFloor(s)));
  // Prefer the efficient option; allow a smaller alternative if funds permit
  // and a severe shortage warrants action rather than waiting.
  const best=projectDef(candidate.id);
  let p=constructionQuote(s,best).total<=available?best:null;
  if(!p&&candidate.coverage<.90)p=candidate.options.map(projectDef).find(x=>constructionQuote(s,x).total<=available);
  if(!p)continue;
  const cost=constructionQuote(s,p).total;
  if(build(w,s,p.id)===null){
   b.funds[area]=Math.max(0,b.funds[area]-cost);b.spent[area]+=cost;b.total[area]+=cost;
   const project=s.projects[s.projects.length-1];project.budgetArea=area;
  }
 }
}
// Programs consume earmarked cash, never the operating floor. Capacity fades
// with a three-month time constant when funding stops.
const emptyLevels=budgetZero();
function programs(w,s){
 const b=s.budget,l=b.levels??=budgetZero();
 for(const k of investKeys){
  l[k]*=Math.exp(-1/90);
  if(!(b.amounts||b.plan)[k]||s.crisis||s.arrears>1||w.day%5!==0)continue;
  const need=budgetCandidates(w,s,k)[0];
  const protectedCash=need?Math.min(b.funds[k]*.8,constructionQuote(s,projectDef(need.id)).total):0;
  const scale=s.pop*40;
  // Retain a construction buffer. Bank idle excess once demand is met.
  if(!need){
   const excess=Math.floor(Math.max(0,b.funds[k]-Math.max(1500000,scale*2)));
   if(excess){b.funds[k]-=excess;b.funds.reserve+=excess;}
  }
  const spend=Math.floor(Math.min(b.funds[k]-protectedCash,scale/6*Math.min(1,b.amounts?b.amounts[k]/scale:b.plan[k]/60),(1-l[k])*scale*3,Math.max(0,s.treasury-budgetFloor(s))));
  if(spend<=0)continue;
  b.funds[k]-=spend;s.treasury-=spend;b.total[k]+=spend;b.spent[k]+=spend;
  l[k]+=spend/(scale*3);
 }
}
// A foreign private buyer selects a host every quarter. Temporary posts
// participate in normal staffing, electricity, wages and business taxation.
function tender(w){
 const q=Math.floor(w.month/3),buyer=w.states[1+q%8],key=investKeys[(q+3)%4];
 const jobs=clamp(round(buyer.pop*.012),80,800),days=90-w.month%3*30-(w.day||0);
 const ranks=w.states.filter(s=>s!==buyer&&!s.crisis&&!tradeBlocked(s,buyer)).map(s=>{
  const d=derive(w,s),v=d.services,p=s.policies;
  const fit={energy:Math.min(1,v.power)*30+(100-p.energyPrice)*.35,infra:15*(v.road+v.housing),society:s.education*.4+s.wellbeing*.12,economy:v.digital*20+(30-p.corp)*.65};
  const pact=!!s.relations[buyer.id].agreement;
  const focus=s.id===0?(s.budget?.levels?.[key]||0):
    .24+.20*Math.min(1,v.power,v.road,v.digital)+(investKeys[s.id%4]===key?.32:0);
  const score=round(10*(fit[key]+d.businessClimate*.32+(pact?12:0)+30*focus))/10;
  return {id:s.id,score,pact};
 }).sort((a,b)=>b.score-a.score||a.id-b.id);
 return {buyer:buyer.id,key,jobs,days,ranks};
}
function award(w){
 const t=tender(w),win=t.ranks[0];
 for(const s of w.states)s.contractJobs=0;
 w.contract=null;
 if(!win)return;
 const host=w.states[win.id];
 host.contractJobs=t.jobs;w.contract={host:host.id,buyer:t.buyer,jobs:t.jobs};
 event(w.states[0],w,w.states[t.buyer].name+' vergibt '+t.jobs+' Stellen für drei Monate an '+host.name+'.',host.id===0?'good':'info');
}
function monthlyPlan(s){
 const b=s.budget;
 return b.adaptive?budgetZero():b.amounts?{...b.amounts}:Object.fromEntries(budgetKeys.map(k=>[k,Math.floor(budgetMonthly(s)*b.plan[k]/100)]));
}
function ledger(s,plan=monthlyPlan(s)){
 const f=s.lastFinance,interest=f.rows.find(r=>r.name==='Anlagezinsen')?.value||0;
 const assigned=sum(budgetKeys.map(k=>plan[k]));
 return {income:f.income,expense:f.expense,interest,assigned,investment:sum(investKeys.map(k=>plan[k])),left:f.income-interest-f.expense-assigned};
}
function setMonthly(w,plan){
 if(!plan||!budgetKeys.every(k=>Number.isSafeInteger(plan[k])&&plan[k]>=0&&plan[k]<=999999999))return false;
 enableBudget(w);const s=w.states[0],b=s.budget;
 const old=monthlyPlan(s);
 // A reduced or abolished allocation must not leave cash locked in a
 // department that can no longer spend it. Keep already ordered projects.
 for(const k of budgetKeys){
  if(plan[k]===0)b.funds[k]=0;
  else if(old[k]>plan[k])b.funds[k]*=plan[k]/old[k];
 }
 b.amounts=Object.fromEntries(budgetKeys.map(k=>[k,plan[k]]));
 b.idle=0;
 b.shortfall=0;
 return true;
}
function fundMonthly(w,s){
 const b=s.budget,f=ledger(s),day=s.lastDayFinance;
 // Only actual cash income enters the treasury. Carry earlier surplus
 // through the month before drawing on the bank.
 const period=w.month-(w.day===0?1:0);
 if(!b.flow||w.day===1||(b.flow.period!==undefined&&b.flow.period!==period))b.flow={period,surplus:0,drawn:0};
 else b.flow.period=period;
 const flow=b.flow;
 const net=day.balance-(day.rows.find(r=>r.name==='Anlagezinsen')?.value||0);
 const target=f.assigned/DAYS;
 const investment=sum(investKeys.map(k=>b.amounts[k]))/DAYS;
 // Incoming operating surplus can finance all areas. Borrow only for the
 // investment part, never to deposit cash or refinance an extra repayment.
 const own=Math.max(0,net+flow.surplus);
 const ownPaid=Math.min(target,own,budgetFree(s));
 flow.surplus=Math.max(0,own-ownPaid);
 const ownInvestment=Math.min(investment,ownPaid);
 const draw=Math.min(creditLimit(w,s),Math.max(0,investment-ownInvestment));
 if(draw>.01){
  let loan=s.loans.find(l=>l.budgetPeriod===period);
  if(!loan){
   loan={budgetPeriod:period,principal:0,installment:0,rate:loanRate(w,s),months:60};
   s.loans.push(loan);
  }
  loan.principal+=draw;loan.installment+=draw/60;
  flow.drawn+=draw;s.treasury+=draw;
 }
 // Cash protection can limit even a funded plan. Report the actual
 // unpaid allocation, not solely the difference to the credit ceiling.
 const investPaid=Math.min(investment,ownInvestment+draw,budgetFree(s));
 if(investment>0)for(const k of investKeys)b.funds[k]+=investPaid*(b.amounts[k]/DAYS)/investment;
 const savingTarget=target-investment;
 const savingPaid=Math.min(savingTarget,Math.max(0,ownPaid-ownInvestment),budgetFree(s));
 if(savingTarget>0)for(const k of ['reserve','repay'])b.funds[k]+=savingPaid*(b.amounts[k]/DAYS)/savingTarget;
 b.shortfall=Math.max(0,target-investPaid-savingPaid);
 if(w.day===0){
  if(f.left>0&&f.left-b.lastRoom>=Math.max(50000,f.income*.025))event(s,w,'Mehr frei im Monat · '+round(f.left).toLocaleString('de-DE')+' G','good');
  b.lastRoom=f.left;
 }
}
// Shared treasury: stages describe desired service development, not cash pots.
const FUNDING_STAGES=[0,75,100,125,150];
const adaptiveDefaults=()=>Object.fromEntries(investKeys.map(k=>[k,100]));
function enableAdaptive(w){
 enableBudget(w);const b=w.states[0].budget;
 if(b.adaptive)return false;
 // Earmarks were always part of treasury. Clearing them releases funds without
 // increasing cash. Prepaid contracts, loans and bank reserves are untouched.
 b.adaptive={stages:adaptiveDefaults(),surplusMode:'cash',pauseImportant:false,report:null};
 b.funds=budgetZero();b.idle=0;delete b.amounts;delete b.flow;delete b.shortfall;
 b.spent??=budgetZero();b.total??=budgetZero();
 return true;
}
function setAdaptive(w,stages,surplusMode='cash',pauseImportant=false){
 if(!stages||!investKeys.every(k=>FUNDING_STAGES.includes(stages[k]))||!['cash','save','repay'].includes(surplusMode))return false;
 enableAdaptive(w);const a=w.states[0].budget.adaptive;
 a.stages=Object.fromEntries(investKeys.map(k=>[k,stages[k]]));a.surplusMode=surplusMode;a.pauseImportant=!!pauseImportant;
 return true;
}
function operatingCash(s){
 return s.balance-(s.lastFinance?.rows?.find(r=>r.name==='Anlagezinsen')?.value||0);
}
function adaptiveRecommendations(w,stages=w.states[0].budget?.adaptive?.stages||adaptiveDefaults()){
 const s=w.states[0],d=derive(w,s),scale=s.pop*24;
 const pendingOperating=sum(s.projects.map(x=>{const p=projectDef(x.id);return p?p.upkeep+p.jobs*1450:0}));
 const available=Math.max(0,s.treasury-budgetFloor(s)),surplus=operatingCash(s);
 const items=investKeys.map(key=>{
  const stage=stages[key],base=budgetCandidates(w,s,key,d,100),selected=budgetCandidates(w,s,key,d,stage);
  const monthly=(list,level)=>level===0?0:Math.round(scale*level/100+sum(list.map(c=>{const p=projectDef(c.id);return constructionQuote(s,p).total/Math.max(3,p.months)})));
  return {key,stage,need:monthly(base,100),estimate:monthly(selected,stage),program:Math.round(scale*stage/100),candidates:selected};
 });
 const projects=items.flatMap(item=>item.candidates.map(c=>{
  const p=projectDef(c.id),cost=constructionQuote(s,p).total,running=p.upkeep+p.jobs*1450;
  const essential=!['park','research'].includes(c.kind),urgent=essential&&c.coverage<.90,approval=cost>Math.max(1500000,Math.max(0,surplus)*1.5)||cost>1500000&&cost>available*.5;
  let reason='';
  if(s.crisis||s.arrears>1)reason='Haushaltssanierung';
  else if(cost>available)reason='Geschützte Staatskasse';
  const runningRisk=surplus-pendingOperating-running<0;
  // Urgent basic supply can be restored using existing liquid assets, even
  // if the shortage itself depresses current income. Keep an extra two
  // months of the expected deficit in cash, in addition to the general floor.
  const emergencyAffordable=urgent&&available>=cost+2*Math.max(0,pendingOperating+running-surplus);
  return {...c,area:item.key,cost,running,urgent,approval:approval||(runningRisk&&!emergencyAffordable),runningRisk,reason,score:c.priority*(essential?1:.35)+(urgent?2:0)};
 })).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const programs=sum(items.map(x=>x.program)),fundablePrograms=Math.min(programs,Math.max(0,surplus-pendingOperating));
 return {items,projects,available,surplus,estimate:sum(items.map(x=>x.estimate)),programs,fundablePrograms,pendingOperating};
}
function adaptiveMonth(a,period,cash){
 if(!a.monthly||a.monthly.period!==period)a.monthly={period,days:0,income:0,expense:0,programs:0,builds:0,saved:0,repaid:0,openingCash:cash,closingCash:cash};
 return a.monthly;
}
function adaptiveBuild(w,id,manual=false){
 const s=w.states[0],b=s.budget,a=b.adaptive;
 if(!a)return 'Haushaltsstrategie fehlt.';
 const q=adaptiveRecommendations(w).projects.find(x=>x.id===id);
 if(!q)return 'Der Ausbau wird aktuell nicht benötigt.';
 if(q.reason)return q.reason;
 if(q.approval&&!manual)return 'Genehmigung erforderlich.';
 const limit=Math.min(24,Math.max(6,Math.ceil(s.pop/7000)+4));
 if(s.projects.length>=limit)return 'Bauverwaltung ausgelastet.';
 const m=adaptiveMonth(a,manual?w.month:w.month-(w.day===0?1:0),s.treasury);
 const error=build(w,s,id);if(error)return error;
 s.projects.at(-1).budgetArea=q.area;b.spent[q.area]+=q.cost;b.total[q.area]+=q.cost;
 m.builds+=q.cost;m.closingCash=s.treasury;
 return null;
}
function adaptiveApply(w,s){
 const b=s.budget,a=b.adaptive,levels=b.levels??=budgetZero();
 const period=w.month-(w.day===0?1:0);
 const m=adaptiveMonth(a,period,s.treasury),day=s.lastDayFinance;
 m.days++;m.income+=day.income-(day.rows.find(r=>r.name==='Anlagezinsen')?.value||0);m.expense+=day.expense;
 for(const k of investKeys)levels[k]*=Math.exp(-1/90);
 if(!s.crisis&&s.arrears<=1){
  // Start the most pressing affordable project first, directly from treasury.
  // Never create a loan or accumulate department-specific cash.
  if(w.day%5===1){
   for(let i=0;i<2;i++){
    const list=adaptiveRecommendations(w).projects;
    const q=list.find(x=>!x.reason&&!x.approval&&(x.urgent||!list.some(y=>y.urgent)));
    if(!q||adaptiveBuild(w,q.id))break;
   }
  }
  const plan=adaptiveRecommendations(w);
  // Running development programmes have priority only after obligations and
  // needed construction. Share the actual daily surplus proportionately.
  const realNet=Math.max(0,day.balance-(day.rows.find(r=>r.name==='Anlagezinsen')?.value||0));
  const programmeDay=Math.min(realNet,Math.max(0,plan.surplus-plan.pendingOperating)/DAYS,budgetFree(s),plan.programs/DAYS);
  if(programmeDay>0&&plan.programs>0)for(const item of plan.items){
   const k=item.key,scale=s.pop*40,amount=Math.floor(Math.min(programmeDay*item.program/plan.programs,Math.max(0,(1-levels[k])*scale*3),budgetFree(s)));
   if(amount<=0)continue;
   s.treasury-=amount;levels[k]+=amount/(scale*3);b.spent[k]+=amount;b.total[k]+=amount;m.programs+=amount;
  }
  // Optional savings/repayment uses only the remaining day's own cash surplus.
  const extra=Math.floor(Math.min(Math.max(0,realNet-programmeDay)*.25,budgetFree(s)));
  if(extra>0&&a.surplusMode==='repay'&&debt(s)>=1){
   const amount=Math.min(extra,Math.floor(debt(s)));
   if(amount>0&&repay(s,amount)===null){b.spent.repay+=amount;b.total.repay+=amount;m.repaid+=amount;}
  }else if(extra>0&&a.surplusMode==='save'&&deposit(s,extra)===null){b.spent.reserve+=extra;b.total.reserve+=extra;m.saved+=extra;}
 }
 m.closingCash=s.treasury;
 if(w.day===0){
  a.report={...m};a.yearMonths??=[];a.yearMonths.push({...m});
  if(w.month%12===0){a.yearReport={year:w.month/12,months:a.yearMonths.length,openingCash:a.yearMonths[0].openingCash,closingCash:m.closingCash,...Object.fromEntries(['income','expense','programs','builds','saved','repaid'].map(k=>[k,sum(a.yearMonths.map(x=>x[k]))]))};a.yearMonths=[];}
  adaptiveMonth(a,w.month,s.treasury);
 }
}
function projectAdaptive(w,stages,surplusMode='cash',days=180){
 const run=change=>{
  const copy=JSON.parse(JSON.stringify(w));enableAdaptive(copy);
  if(change&&!setAdaptive(copy,stages,surplusMode))return null;
  const start=budgetSnapshot(copy);
  for(let i=0;i<days;i++)advanceDay(copy);
  const end=budgetSnapshot(copy);
  return {...end,invested:sum(investKeys.map(k=>(end.spent[k]||0)-(start.spent[k]||0)))};
 };
 const changed=run(true);return changed?{days,base:run(false),changed}:null;
}
function budgetApply(w,s){
 const b=s.budget;if(!b)return;
 if(b.adaptive){adaptiveApply(w,s);return;}
 reconcileBudget(s);
 programs(w,s);
 if(s.crisis||s.arrears>1)return;
 const free=budgetFree(s);
 if(b.amounts)fundMonthly(w,s);
 else if(free>0){
  b.idle=(b.idle||0)+free*budgetRemaining(b.plan)/100;
  for(const k of budgetKeys)b.funds[k]+=free*b.plan[k]/100;
 }
 // Extra amortization follows the mandatory daily repayment. If there are no
 // loans, the entire repayment share (or leftover) becomes a bank reserve.
 const amount=Math.floor(Math.min(b.funds.repay,debt(s),s.treasury));
 if(amount>0&&repay(s,amount)===null){b.funds.repay-=amount;b.spent.repay+=amount;b.total.repay+=amount;}
 if(debt(s)<1){b.funds.reserve+=b.funds.repay;b.funds.repay=0;}
 const savings=Math.floor(Math.min(b.funds.reserve,s.treasury));
 if(savings>0&&deposit(s,savings)===null){b.funds.reserve-=savings;b.spent.reserve+=savings;b.total.reserve+=savings;}
 if((w.day||0)%5===1||w.day===1)budgetPlanProjects(w,s);
 reconcileBudget(s);
}
function budgetEmergency(s,needed){
 if(!s.budget||s.treasury>=needed||s.deposit<=0)return;
 const use=Math.min(s.deposit,needed-s.treasury);
 s.deposit-=use;s.treasury+=use;s.budget.released+=use;
}
function budgetSnapshot(w){
 const s=w.states[0],b=s.budget;
 return {happy:s.wellbeing,gdp:s.stats.gdp,education:s.education,need:derive(w,s).energyNeed,contract:s.contractJobs||0,cash:s.treasury,savings:s.deposit,debt:debt(s),pop:s.pop,services:derive(w,s).services,unemployment:derive(w,s).unemployment,projects:s.projects.map(x=>x.id),spent:{...b?.total}};
}
function projectBudget(w,plan,days=180,fixed=false){
 if(fixed?(!plan||!budgetKeys.every(k=>Number.isSafeInteger(plan[k])&&plan[k]>=0&&plan[k]<=999999999)):!budgetValid(plan))return null;
 const run=change=>{
  const copy=JSON.parse(JSON.stringify(w));enableBudget(copy);
  if(change)(fixed?setMonthly:setBudget)(copy,plan);
  const start=budgetSnapshot(copy);
  for(let i=0;i<days;i++)advanceDay(copy);
  const end=budgetSnapshot(copy);
  return {...end,invested:sum(investKeys.map(k=>(end.spent[k]||0)-(start.spent[k]||0))),saved:(end.spent.reserve||0)-(start.spent.reserve||0),repaid:(end.spent.repay||0)-(start.spent.repay||0)};
 };
 return {days,base:run(false),changed:run(true)};
}
function ai(w,s){
 const d=derive(w,s),p=s.policies, q=s.projects;
 if(s.balance<0&&s.treasury<2200000){setPolicy(s,'taxMid',p.taxMid+1);setPolicy(s,'corp',p.corp+1);setPolicy(s,'subsidy',p.subsidy-1);if(s.treasury<900000){setPolicy(s,'pension',p.pension-50);setPolicy(s,'benefits',p.benefits-50)}}
 else if(s.wellbeing<67&&s.balance>0){setPolicy(s,'taxLow',p.taxLow-1);setPolicy(s,'family',p.family+25)}
 if(s.treasury<650000&&s.balance>-150000&&creditLimit(w,s)>800000&&!s.crisis)borrow(w,s,Math.min(800000,creditLimit(w,s)),24);
 if(s.treasury>2000000&&debt(s)>200000&&s.balance>0&&w.month%6===0)repay(s,Math.min(debt(s)*.2,s.treasury-1600000));
 for(const g of GOODS){const n=d.demand[g.id];s.orders[g.id]={buy:(d.production[g.id]<n*.75&&s.treasury>1000000)?round(n*.2):0,sell:round(n*.6)}}
 if(s.crisis||q.length>=3||w.month%2!==s.id%2)return;
 const candidates=[];
 const add=(id,score)=>{if(!q.some(x=>x.id===id))candidates.push([id,score]);};
 if(d.services.power<1.17)add(s.style===2?'wind':'gas',12*(1.22-d.services.power));
 const portTraffic=sum(w.states.filter(o=>o.id!==s.id).map(o=>flow(w,s.id,o.id).qty+flow(w,o.id,s.id).qty));
 if(portTraffic>cap(s,'port')*.78)add('port',s.style===1?6:3.5);
 if(d.services.water<1.15)add('water',12*(1.2-d.services.water));
 if(d.services.sewage<1.05)add('sewage',8*(1.15-d.services.sewage));
 if(d.services.housing<1.12)add('housing',11*(1.2-d.services.housing));
 if(d.services.road<1.15)add('road',7*(1.2-d.services.road));
 if(d.services.health<.95)add('clinic',6*(1.1-d.services.health));
 if(d.services.education<.95)add('school',6*(1.1-d.services.education));
 if(d.services.security<.85)add('police',4*(1.05-d.services.security));
 if(d.services.waste<.9)add('recycle',4*(1.1-d.services.waste));
 if(s.wellbeing>65&&w.month%12===0)add('research',1.8);
 if(s.style===6&&w.month%8===0)add('firm:grain',1.6);
 candidates.sort((a,b)=>b[1]-a[1]);for(const [id] of candidates){const project=projectDef(id);if(s.treasury>project.cost+Math.max(450000,-s.balance*2)&&build(w,s,id)===null)break}

}
function advanceDay(w){
 const player=w.states[0];if(player.budget?.adaptive)adaptiveMonth(player.budget.adaptive,w.month,player.treasury);
 const newMonth=(w.day||0)===0;
 w.day=(w.day||0)+1;const monthEnd=w.day===DAYS;
 if(monthEnd&&w.month%3===2&&w.states[0].budget)award(w);
 if(monthEnd){w.day=0;w.month++;}
 const cs=[];
 if(newMonth&&w.states[0].budget){const b=w.states[0].budget;b.spent=budgetZero();b.month=w.month;}
 if(!w.bilateral&&!newMonth){w.bilateral={};w.bilateralIncomplete=true;w.bilateralMonth=w.month;}
 if(newMonth)aiDiplomacy(w);
 for(const s of w.states){finishProjects(w,s);if(s.id&&newMonth)ai(w,s);const d=derive(w,s);s.stats=d;
 const c={s,d,need:d.demand,production:blank(),sales:0,privateIn:0,privateOut:0,tariffs:0,taxableImports:0,tradeIn:0,tradeOut:0,port:cap(s,'port')*DT,constructionPort:cap(s,'port')*DT*.45,govSales:0,consumed:blank(),privateProduction:0,publicProduction:0};
 for(const g of GOODS){const prod=d.production[g.id]*DT,share=s.publicFirms[g.id]/Math.max(1,s.publicFirms[g.id]+s.firms[g.id]);s.reserve[g.id]+=prod*share;s.stock[g.id]+=prod*(1-share);c.production[g.id]=prod;c.privateProduction+=prod*(1-share)*w.prices[g.id];c.publicProduction+=prod*share*w.prices[g.id]}
 procureLocal(w,s,c.need,c);cs.push(c)}
 market(w,cs,newMonth);
 for(const c of cs){
 const {s,d}=c,p=s.policies,oldPop=s.pop,oldGDP=s.history[s.history.length-1]?.gdp||s.stats.gdp;
 // Household purchases; stock and reserves remain separate. Government reserves sell locally when private stock is insufficient.
 let householdSales=0,foodFill=0,foodItems=0,goodsFill=0,goodsItems=0;
 for(const g of GOODS){
 let need=c.need[g.id]*DT;const affordability=clamp(d.purchasingPower*.95+.12,.50,1.0);
 if(['luxury','consumer','clothes'].includes(g.id))need*=affordability;
 const use=Math.min(s.stock[g.id],need);s.stock[g.id]-=use;const remaining=need-use,release=Math.min(s.reserve[g.id],remaining);s.reserve[g.id]-=release;
 c.consumed[g.id]=use+release;const revenue=use*w.prices[g.id],gov=release*w.prices[g.id];householdSales+=revenue+gov;c.sales+=revenue;c.govSales+=gov;s.privateCash+=revenue;s.treasury+=gov;
 const satisfaction=clamp((use+release)/Math.max(.001,c.need[g.id]*DT),0,1);
 if(['grain','fish','meat','veg','fruit'].includes(g.id)){foodFill+=satisfaction;foodItems++;}else if(['clothes','consumer','luxury'].includes(g.id)){goodsFill+=satisfaction;goodsItems++}
 // Finite storage, spoilage. Keep separate stock caps relative to population.
 const perish=['fish','meat','veg','fruit'].includes(g.id)?.045:.008;
 s.stock[g.id]=clamp(s.stock[g.id]*Math.pow(1-perish,DT),0,c.need[g.id]*8+250);
 s.reserve[g.id]=clamp(s.reserve[g.id]*Math.pow(1-perish*.35,DT),0,c.need[g.id]*12+500);
 }
 d.food=foodFill/foodItems;d.goods=goodsFill/goodsItems;
 // Seven-day smoothing of taxable import exposure, including purchases at
 // a zero tariff, so changing the rate reflects actual import dependence.
 s.tariffExposure=clamp((Number(s.tariffExposure)||0)*.82+.18*clamp(c.taxableImports/Math.max(1,householdSales),0,1),0,1);
 const privateEmp=Math.min(Math.max(0,d.employed-d.publicJobs),d.privateJobs*clamp(1-(p.wage-950)/2800,.68,1.12));
 const wagePer=d.wageBill/Math.max(1,d.employed),privateWages=privateEmp*wagePer*.73*DT; // game-scale business wage expenses, rest household income includes services/transfers
 const servicesTurnover=(Math.min(serviceJobs(s)/150*445000,s.pop*930)*d.efficiency*clamp(.63+d.purchasingPower*.36,.70,1.22)+cap(s,'airport')*12*d.services.road*(s.environment/100))*DT;
 s.privateCash+=servicesTurnover;
 const subsidy=(c.privateProduction+servicesTurnover*.20)*p.subsidy/100,agri=sum(GOODS.filter(g=>g.site==='farm').map(g=>c.production[g.id]*w.prices[g.id]))*p.farmAid/100;
 const operating=privateWages*.16+c.privateProduction*.12*(1+p.environment/130)+d.privateJobs*75*p.energyPrice/100*DT;
 const firmCost=privateWages+operating;
 const profit=Math.max(0,c.sales+servicesTurnover-firmCost-c.privateOut+subsidy+agri);
 const corpTax=Math.min(s.privateCash,profit*p.corp/100);
 s.privateCash=Math.max(0,s.privateCash-firmCost-corpTax+subsidy+agri);
 const incomeTax=d.employed*(d.classes.low*d.wages.low*p.taxLow+d.classes.mid*d.wages.mid*p.taxMid+d.classes.high*d.wages.high*p.taxHigh)/100*DT;
 const vat=(householdSales+servicesTurnover*.6)*p.vat/100;
 const energyRevenue=Math.min(d.power,d.energyNeed)*p.energyPrice/100*1900*DT;
 const interestIncome=s.deposit*.025/12*DT;s.deposit+=interestIncome;
 const upkeep=sum(PROJECTS.map(x=>{const level=x.section==='education'?p.education/100:x.section==='health'?p.health/100:x.section==='interior'?p.security/100:1;return (s.buildings[x.id]||0)*x.upkeep*level*(s.crisis?.7:1)}) )*DT;
 const govWages=d.publicJobs*1450*(s.crisis?.75:1)*DT;const publicCosts=sum(GOODS.map(g=>s.publicFirms[g.id]*g.jobs*200))*DT;
 const welfare=(d.unemployed*p.benefits+d.pensioners*p.pension+d.children*p.family)*(s.crisis?.65:1)*DT;
 let interest=sum(s.loans.map(l=>l.principal*l.rate/12*DT)),principal=sum(s.loans.map(l=>Math.min(l.principal,l.installment*DT)));
 const revenueRows=[['Einkommensteuer',incomeTax],['Unternehmenssteuer',corpTax],['Mehrwertsteuer',vat],['Importzölle',c.tariffs],['Stromtarife',energyRevenue],['Staatliche Warenverkäufe',c.govSales+c.tradeIn],['Anlagezinsen',interestIncome]];
 const expenseRows=[['Personal',govWages],['Öffentliche Einrichtungen',upkeep],['Sozialleistungen',welfare],['Wirtschaft & Landwirtschaft',subsidy+agri],['Staatsbetriebe',publicCosts],['Warenimporte',c.tradeOut],['Kreditzinsen',interest],['Tilgung',principal]];
 const income=sum(revenueRows.map(x=>x[1])),expense=sum(expenseRows.map(x=>x[1])),balance=income-expense;
 // Trading and reserve sales already settled. Bank savings interest remains in deposits.
 s.treasury+=income-c.govSales-c.tradeIn-interestIncome;
 const op=expense-c.tradeOut-interest-principal;budgetEmergency(s,op+interest+principal);const opPaid=Math.min(s.treasury,op);s.treasury-=opPaid;s.arrears+=op-opPaid;
 const interestPaid=Math.min(s.treasury,interest);s.treasury-=interestPaid;s.arrears+=interest-interestPaid;
 const principalPaid=Math.min(s.treasury,principal);s.treasury-=principalPaid;let remaining=principalPaid;
 for(const l of s.loans){const v=Math.min(l.principal,l.installment*DT,remaining);l.principal-=v;remaining-=v;l.months=Math.max(0,l.months-DT)}
 s.loans=s.loans.filter(l=>l.principal>.01);
 const arrearsPaid=Math.min(s.arrears,s.treasury*(1-Math.pow(.6,DT)));s.arrears-=arrearsPaid;s.treasury-=arrearsPaid;
 s.lastDayFinance={income,expense,balance,rows:[...revenueRows.map(x=>({name:x[0],value:x[1]})),...expenseRows.map(x=>({name:x[0],value:-x[1]}))]};
 s.financeDays=Array.isArray(s.financeDays)?s.financeDays:[];
 s.financeDays.push(s.lastDayFinance);if(s.financeDays.length>7)s.financeDays.shift();
 const factor=DAYS/s.financeDays.length, rows=s.lastDayFinance.rows.map((r,i)=>({name:r.name,value:sum(s.financeDays.map(f=>f.rows[i].value))*factor}));
 const runIncome=sum(rows.slice(0,revenueRows.length).map(r=>r.value)),runExpense=-sum(rows.slice(revenueRows.length).map(r=>r.value));
 s.balance=runIncome-runExpense;s.lastFinance={income:runIncome,expense:runExpense,balance:s.balance,rows};
 if(s.arrears>10000||principalPaid<principal*.99){s.bankruptMonths+=DT;if(s.bankruptMonths<=DT+.0001)event(s,w,'Zahlungen sind offen. Der Staat muss seinen Haushalt sanieren.','warn')}else s.bankruptMonths=Math.max(0,s.bankruptMonths-DT);
 if(s.bankruptMonths>=3-.0001&&!s.crisis){s.crisis=true;s.loans.forEach(l=>{l.installment=l.principal/60;l.months=60;l.rate=Math.max(l.rate,.08)});if(s.arrears>0)s.loans.push({principal:s.arrears,rate:.08,installment:s.arrears/60,months:60});s.arrears=0;event(s,w,'Staatsbankrott: Umschuldung, reduzierte Leistungen und Baustopp. Einnahmen bleiben verfügbar.','warn')}
 if(s.crisis&&s.arrears<10000&&balance>0&&s.treasury>300000){s.crisis=false;s.bankruptMonths=0;event(s,w,'Haushalt saniert. Neue Bauprojekte sind wieder möglich.','good')}
 // Public infrastructure, environment, human capital and private expansion influence future demand and productivity.
 s.environment=clamp(s.environment+(.8*(p.environment/100)-.035*d.pollution-.5*(1-Math.min(1,d.services.sewage))-.45*(1-Math.min(1,d.services.waste))+.12*Math.min(1,d.services.park))*DT,25,100);
 s.education=clamp(s.education+d.learningRate*DT,20,95);
 s.research+=(cap(s,'research')/Math.max(1000,s.pop)*2+s.education*.018)*DT;
 if(s.research>=100){s.technology++;s.research-=100;event(s,w,'Forschungsfortschritt: Produktions- und Energieeffizienz gestiegen.','good')}
 const satisfaction=derive(w,s).satisfaction;s.wellbeing=clamp(s.wellbeing*Math.pow(.70,DT)+satisfaction*(1-Math.pow(.70,DT))-(s.crisis?2*DT:0),0,100);
 const housing=d.services.housing, birth=.0009+.0002*p.family/100,death=.00065+(1-Math.min(1,d.services.health))*.0013+(1-d.food)*.0015;
 const migration=clamp(.009*(s.budget?.levels?.infra||0)+(s.wellbeing-69)*.00040+(1-d.unemployment/15)*.0015+(d.businessClimate-55)*.00009+(d.purchasingPower-1)*.003-Math.max(0,d.unemployment-8)*.00032-(1-Math.min(1,housing))*.030,-.018,.015+.009*(s.budget?.levels?.infra||0));
 const fractional=(s.popRemainder||0)+s.pop*(birth-death+migration)*DT;
 const change=Math.trunc(fractional);s.pop=Math.max(100,s.pop+change);s.popRemainder=fractional-change;
 if(monthEnd&&s.pop>s.housingBase*.92&&s.privateCash>150000&&d.businessClimate>25&&housing<1.25){
 const freeHousing=Math.max(0,(Math.ceil(s.housingBase/700)+available(s,'land'))*700-s.housingBase);
 const added=Math.min(freeHousing,Math.floor((s.privateCash-150000)/650),Math.max(40,round(s.pop*.018*(d.businessClimate/100+.2))));
 if(added>0){s.housingBase+=added;s.privateCash-=added*650;}}
 // Six hiring decisions per game month. Healthier and larger economies have
 // more investment capacity; a shortage can be reduced over multiple months.
 if((w.day||0)%5===0)investInJobs(w,s);
 if(monthEnd)resizeWeakBusinesses(w,s,derive(w,s));
 s.privateCash=Math.min(s.privateCash,s.pop*1800);const final=derive(w,s);final.food=d.food;final.goods=d.goods;final.gdp=(c.privateProduction+c.publicProduction+servicesTurnover+govWages+upkeep)*DAYS;final.growth=oldGDP>0?(final.gdp/oldGDP-1)*100:0;final.life=clamp(70+Math.min(1.2,final.services.health)*9+final.food*3+s.environment*.025,65,87);final.crime=clamp(1+final.poverty*18+final.unemployment*.12-Math.min(1.2,final.services.security)*1.3,0,20);final.trade=s.tradeTotals.exports-s.tradeTotals.imports;final.popChange=s.pop-oldPop;final.consumed=Object.fromEntries(GOODS.map(g=>[g.id,c.consumed[g.id]*DAYS]));final.production=Object.fromEntries(GOODS.map(g=>[g.id,c.production[g.id]*DAYS]));s.stats=final;if(s.id===0&&s.budget)budgetApply(w,s);if(monthEnd)record(s,w);
 if(monthEnd&&w.month%6===0&&final.food<.83)event(s,w,'Nahrungsversorgung nur '+round(final.food*100)+' %.','warn');
 }
 return w
}
function tick(w){for(let i=0;i<DAYS;i++)advanceDay(w);return w;}
// Shared policy application and projections. These methods work only on
// copied worlds, including all eight AI nations and existing construction.
function strategyValue(s,k){
 if(k==='income')return s.policies.taxMid;
 if(k==='social')return Math.round((s.policies.pension/250*.45+s.policies.benefits/300*.30+s.policies.family/50*.25)*100/25)*25;
 return s.policies[k];
}
function setStrategy(s,k,v){
 if(!Number.isFinite(Number(v)))return false;v=Number(v);
 if(k==='income'){
  v=clamp(Math.round(v),0,50);if(v===strategyValue(s,k))return true;
  setPolicy(s,'taxLow',v-5);setPolicy(s,'taxMid',v);setPolicy(s,'taxHigh',v+6);return true;
 }
 if(k==='social'){
  v=clamp(Math.round(v/25)*25,0,200);if(v===strategyValue(s,k))return true;
  for(const [id,base] of [['benefits',300],['pension',250],['family',50]])setPolicy(s,id,base*v/100);
  return true;
 }
 return setPolicy(s,k,v);
}
function forecastSnapshot(w){
 const s=w.states[0],d=derive(w,s);
 return {pop:s.pop,happy:s.wellbeing,employment:d.employed,unemployment:d.unemployment,privateJobs:d.privateJobs,climate:d.businessClimate,money:s.balance,cash:s.treasury,crisis:s.crisis,power:d.purchasingPower,education:s.education,learning:d.learningRate,services:d.services};
}
function projectForecast(w,decision=null,days=60){
 const copy=JSON.parse(JSON.stringify(w)),s=copy.states[0];
 if(decision){
  if(decision.type==='build'){if(build(copy,s,decision.id))return null;}
  else if(decision.type==='budget'){if(!setBudget(copy,decision.plan))return null;}
  else if(decision.type!=='policy'||!setStrategy(s,decision.key,decision.value))return null;
 }
 const immediate=forecastSnapshot(copy);
 for(let i=0;i<days;i++)advanceDay(copy);
 return {days,now:immediate,end:forecastSnapshot(copy)};
}
function compareForecast(base,changed){
 if(!base||!changed)return null;
 const a=base.end,b=changed.end;
 return {days:base.days,base:a,changed:b,now:changed.now,
  money:b.money-a.money,week:b.cash-a.cash,happy:b.happy-a.happy,
  climate:b.climate-a.climate,power:(b.power-a.power)*100,
  learning:(changed.now.learning-base.now.learning)*12,
  jobs:b.privateJobs-a.privateJobs,employment:b.employment-a.employment,
  unemployment:b.unemployment-a.unemployment,pop:b.pop-a.pop,education:b.education-a.education};
}
const ADVICE_POLICIES={
 population:[['income',-5,0,50],['social',25,0,200],['corp',-7,0,40],['energyPrice',-20,60,140]],
 happiness:[['income',-5,0,50],['social',25,0,200],['energyPrice',-20,60,140],['education',20,60,150]],
 employment:[['corp',-10,0,40],['energyPrice',-20,60,140],['subsidy',3,0,10]],
 climate:[['corp',-10,0,40],['energyPrice',-20,60,140],['subsidy',3,0,10],['income',-5,0,50]]
};
const ADVICE_SERVICES={
 population:['housing','power','water','health'],
 happiness:['housing','power','water','health','security','park','education'],
 employment:['power','road','digital','water'],
 climate:['power','road','digital']
};
const ADVICE_BUILD={housing:'housing',power:'gas',water:'water',health:'clinic',security:'police',park:'park',education:'school',road:'road',digital:'digital'};
function adviceCandidates(w,key,baseline){
 const s=w.states[0],d=derive(w,s),list=[];
 for(const [id,change,min,max] of ADVICE_POLICIES[key]||[]){
  const current=strategyValue(s,id),value=clamp(current+change,min,max);
  if(value!==current)list.push({type:'policy',key:id,value,days:60});
 }
 // Select the biggest relevant *uncovered* supply gaps. Already commissioned
 // capacity counts, so the advice does not ask for duplicate projects.
 const deficits=[];
 for(const kind of ADVICE_SERVICES[key]||[]){
  const demand=kind==='power'?d.energyNeed:s.pop;
  const queued=sum(s.projects.filter(p=>projectDef(p.id)?.kind===kind).map(p=>projectDef(p.id).capacity))
    *(kind==='education'?s.policies.education/100:kind==='health'?s.policies.health/100:kind==='security'?s.policies.security/100:1);
  const target=kind==='power'?1.10:1;
  const expected=Math.min(d.services[kind],baseline?.end.services[kind]??d.services[kind])+queued/Math.max(1,demand);
  if(expected>=target-.035)continue;
  const id=ADVICE_BUILD[kind],p=projectDef(id);
  if(s.crisis||available(s,p.site)<1||s.treasury<constructionQuote(s,p).total)continue;
  deficits.push({type:'build',id,kind,days:p.months*DAYS+45,priority:target-expected});
 }
 deficits.sort((a,b)=>b.priority-a.priority);
 if(s.budget){
  if(s.budget.amounts||s.budget.adaptive)return list;
  const seen=new Set(),proposals=[];
  // The actual alternative is a reallocation, not a secretly funded project.
  for(const deficit of deficits){
   const area=budgetAreaFor(deficit.kind),value=s.budget.plan[area]+Math.min(20,budgetRemaining(s.budget.plan));
   if(value===s.budget.plan[area]||seen.has(area))continue;
   seen.add(area);proposals.push({type:'budget',area,value,plan:budgetEdit(s.budget.plan,area,value),kind:deficit.kind,days:180});
  }
  return [...list,...proposals.slice(0,2)];
 }
 return [...list,...deficits.slice(0,2)];
}
function adviceScore(w,key,r){
 if(!r||r.changed.crisis||r.changed.cash<100000||r.changed.money<0&&r.changed.cash<-r.changed.money*2+150000)return 0;
 // An apparent improvement caused only by losing working-age citizens is
 // not a useful employment tip.
 if(key==='employment')return r.unemployment<=-.15&&r.employment>=2&&r.pop>=-Math.max(5,w.states[0].pop*.001)?-r.unemployment:0;
 if(key==='population')return r.pop>=Math.max(5,w.states[0].pop*.0003)?r.pop:0;
 if(key==='happiness')return r.happy>=.15?r.happy:0;
 if(key==='climate')return r.climate>=.4?r.climate:0;
 return 0;
}
function evaluateAdvice(w,key,baseline=projectForecast(w)){
 const cache=new Map([[baseline.days,baseline]]),verified=[],capacity=[];
 for(const action of adviceCandidates(w,key,baseline)){
  if(!cache.has(action.days))cache.set(action.days,projectForecast(w,null,action.days));
  const result=compareForecast(cache.get(action.days),projectForecast(w,action,action.days));
  const score=adviceScore(w,key,result);
  if(score>0)verified.push({action,result,score:score*60/action.days});
  // A capacity safeguard is displayed separately, not sold as a guaranteed
  // metric improvement. It still has to improve actual service coverage.
  else if((action.type==='build'||action.type==='budget')&&result&&!result.changed.crisis&&result.changed.cash>=100000&&result.changed.money>=0){
   const gain=result.changed.services[action.kind]-result.base.services[action.kind];
   if(gain>=.035&&result.base.services[action.kind]<.99)capacity.push({action,result,gain});
  }
 }
 return {baseline,verified:verified.sort((a,b)=>b.score-a.score).slice(0,3),capacity:capacity.sort((a,b)=>b.gain-a.gain).slice(0,1)};
}
function validate(w){return !!w&&w.version===VERSION&&Array.isArray(w.states)&&w.states.length===9&&w.states.every((s,i)=>s.id===i&&validName(s.name)&&validName(s.capital)&&s.stats&&s.policies&&s.stock&&s.reserve&&s.projects&&s.history&&s.relations&&Number.isFinite(s.treasury))&&Number.isInteger(w.month)&&w.month>=0&&(w.day===undefined||(Number.isInteger(w.day)&&w.day>=0&&w.day<DAYS))}
return {FUNDING_STAGES,enableAdaptive,setAdaptive,adaptiveRecommendations,adaptiveBuild,projectAdaptive,operatingCash,monthlyPlan,ledger,setMonthly,tender,VERSION,GOODS,G,PROJECTS,P,ISLANDS,DIFFICULTY,POLICIES,PALETTE,FLAG_PATTERNS,FLAG_SYMBOLS,DEFAULT_FLAG,createWorld,tick,advanceDay,DAYS,derive,laborPlan,serviceJobs,validate,validName,safeFlag,flagAllowed,cap,available,usedSites,island,debt,creditLimit,loanRate,borrow,repay,deposit,setPolicy,setStrategy,strategyValue,projectForecast,compareForecast,adviceCandidates,adviceScore,evaluateAdvice,setOrder,build,cancelProject,retire,projectDef,constructionQuote,projectNeedsMaterial,projectCanAdvance,pendingMaterial,agreement,tradeBetween,foreignProfile,partnershipPotential,projectPartnership,BUDGET_AREAS,DEFAULT_BUDGET,budgetRemaining,budgetEdit,budgetValid,enableBudget,budgetRebalance,setBudget,budgetFloor,budgetFunds,budgetFree,budgetMonthly,reconcileBudget,budgetCandidates,budgetAreaFor,projectBudget,demand,financeRows,clamp,round};
});

