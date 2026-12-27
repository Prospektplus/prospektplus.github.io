/* ProspektPlus – gemeinsamer Monatskalender für regionale Veranstaltungen */
(() => {
  "use strict";
  const CONFIGS={
    burgheim:{name:"Burgheim",source:"https://www.heimat-info.de/gemeinden/burgheim/veranstaltungen",sourceName:"Heimat-Info",linkLabel:"Alle Veranstaltungen bei Heimat-Info ↗",file:"burgheim-events.json"},
    augsburg:{name:"Augsburg",source:"https://www.augsburg.de/veranstaltungen",sourceName:"der Stadt Augsburg",linkLabel:"Alle städtischen Veranstaltungen ↗",file:"augsburg-events.json",more:"https://www.augsburg-city.de/events-kultur/veranstaltungskalender/"}
  };
  let config=CONFIGS.burgheim;
  const rawURL=()=> "https://raw.githubusercontent.com/Prospektplus/prospektplus.github.io/main/"+config.file;
  const zone="Europe/Berlin";
  const monthFormat=new Intl.DateTimeFormat("de-DE",{month:"long",year:"numeric",timeZone:"UTC"});
  const dayFormat=new Intl.DateTimeFormat("de-DE",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
  const todayKey=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const key=d=>d.toISOString().slice(0,10);
  const parse=d=>new Date(d+"T12:00:00Z");
  const monthStart=d=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,12));
  const move=(d,n)=>new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+n,1,12));
  const text=(tag,value,className)=>{const n=document.createElement(tag);n.textContent=value;if(className)n.className=className;return n};
  const sourceLink=(url,label)=>{const a=text("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
  const safeURL=s=>{try{const u=new URL(s);if(u.protocol!=="https:")return null;const allowed=config===CONFIGS.augsburg?(["www.augsburg.de","augsburg.de"].includes(u.hostname)&&/^\/detail-kalender\/[^/]+\/\d+-\d+-\d{8}\/?$/.test(u.pathname)):(u.hostname==="www.heimat-info.de"&&/^\/veranstaltungen\/[\w-]+\/?$/.test(u.pathname));return allowed?u.href:null}catch{return null}};
  let panel,dialog,grid,heading,status,nextButton,trigger,selectedDay,selectedButton,month,items=[],loaded=false,loading=false,updated=null,lastFetch=0,byDate=new Map();

  function adopt(data){
    if(!Array.isArray(data?.events)||!Number.isFinite(Date.parse(data.updated))||(data.source&&data.source!==config.source))throw Error("Ungültige Termindaten");
    const rows=data.events.filter(e=>typeof e.title==="string"&&e.title.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&safeURL(e.url));
    if(data.events.length&&!rows.length)throw Error("Keine lesbaren Termindaten");
    items=rows.sort((a,b)=>a.date.localeCompare(b.date)||String(a.time||"99:99").localeCompare(String(b.time||"99:99")));
    updated=new Date(data.updated);byDate=new Map();
    for(const e of items){if(!byDate.has(e.date))byDate.set(e.date,[]);byDate.get(e.date).push(e)}
    loaded=true;render();
  }
  async function get(url){
    const c=new AbortController(),timer=setTimeout(()=>c.abort(),7000);
    try{const r=await fetch(url,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",signal:c.signal});if(!r.ok)throw Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(timer)}
  }
  async function refresh(){
    if(loading||loaded&&Date.now()-lastFetch<300000)return;
    loading=true;lastFetch=Date.now();if(!loaded)render();
    try{adopt(await get("./"+config.file))}catch{}
    // GitHub Pages may retain an older deployment than the data branch.
    if(!loaded||Date.now()-updated.getTime()>36*3600000){
      try{const fresh=await get(rawURL());if(!loaded||Date.parse(fresh.updated)>updated.getTime())adopt(fresh)}catch{}
    }
    loading=false;render();
    if(dialog?.open&&selectedDay)fillDay(selectedDay);
  }
  function fillDay(date){
    selectedDay=date;
    dialog.querySelector("#pp-event-day-title").textContent=dayFormat.format(parse(date));
    const list=dialog.querySelector(".pp-event-list");list.replaceChildren();
    const rows=byDate.get(date)||[];
    if(!loaded){list.append(text("p",loading?"Termine werden geladen …":"Termine sind derzeit nicht verfügbar."));return}
    if(!rows.length){list.append(text("p","Für diesen Tag sind im Kalender "+config.sourceName+" keine Termine veröffentlicht."));return}
    for(const item of rows){
      const a=sourceLink(safeURL(item.url),"");a.className="pp-event-item";
      const time=text("span",item.time?item.time+(item.endTime?"–"+item.endTime:"")+" Uhr":item.timeNote||"Uhrzeit offen","pp-event-time");
      const title=text("strong",item.title);
      const desc=text("small",[item.place,item.organizer].filter(Boolean).join(" · "));
      const details=document.createElement("span");details.append(title);if(desc.textContent)details.append(desc);
      a.append(time,details,text("span","›","pp-event-arrow"));list.append(a);
    }
  }
  function showDay(date,button){
    selectedButton=button;fillDay(date);
    if(!dialog.open)dialog.showModal();
  }
  function render(){
    if(!panel||!month)return;
    heading.textContent=monthFormat.format(month);
    grid.replaceChildren();
    const today=todayKey(),y=month.getUTCFullYear(),m=month.getUTCMonth(),prefix=key(month).slice(0,7);
    const blanks=(month.getUTCDay()+6)%7,days=new Date(Date.UTC(y,m+1,0)).getUTCDate();
    for(let i=0;i<blanks;i++){const blank=document.createElement("span");blank.setAttribute("aria-hidden","true");grid.append(blank)}
    for(let i=1;i<=days;i++){
      const d=new Date(Date.UTC(y,m,i,12)),date=key(d),events=byDate.get(date)||[];
      const b=text("button",String(i),"pp-cal-day");b.type="button";b.dataset.date=date;
      if(date===today){b.classList.add("pp-today");b.setAttribute("aria-current","date")}
      if(events.length){
        b.classList.add("pp-has-events");const mark=document.createElement("span");mark.className="pp-event-dot";mark.setAttribute("aria-hidden","true");b.append(mark);
      }
      b.setAttribute("aria-label",dayFormat.format(d)+(date===today?", heute":"")+(loaded?", "+events.length+(events.length===1?" Veranstaltung":" Veranstaltungen"):", Termindaten noch nicht verfügbar"));
      b.addEventListener("click",()=>showDay(date,b));grid.append(b);
    }
    const count=items.filter(e=>e.date.startsWith(prefix)).length;
    if(!loaded)status.textContent=loading?"Termine werden geladen …":"Termine konnten nicht geladen werden. Die Originalübersicht ist unten verlinkt.";
    else{
      const dat=new Intl.DateTimeFormat("de-DE",{dateStyle:"medium",timeZone:zone}).format(updated);
      const old=Date.now()-updated.getTime()>36*3600000;
      status.textContent=(count?count+(count===1?" veröffentlichter Termin":" veröffentlichte Termine"):"Keine veröffentlichten Termine")+" · Stand: "+dat+(old?" (bitte Quelle prüfen)":"");
    }
    const next=items.find(e=>e.date>=today);
    nextButton.hidden=!next||next.date.startsWith(prefix);
    if(next&&!nextButton.hidden){
      nextButton.textContent="Nächster Termin: "+parse(next.date).toLocaleDateString("de-DE",{day:"numeric",month:"long",timeZone:"UTC"})+" ›";
      nextButton.onclick=()=>{month=monthStart(parse(next.date));render()};
    }
  }
  function create(b){
    trigger=b;
    const style=document.createElement("style");style.id="pp-burgheim-calendar-style";style.textContent=CSS;document.head.append(style);
    panel=document.createElement("section");panel.id="pp-burgheim-calendar";panel.hidden=true;panel.setAttribute("aria-label","Veranstaltungskalender "+config.name);
    panel.innerHTML='<div class="pp-cal-top"><button type="button" class="pp-cal-prev" aria-label="Vorheriger Monat">‹</button><strong class="pp-cal-month" aria-live="polite"></strong><button type="button" class="pp-cal-next" aria-label="Nächster Monat">›</button></div><div class="pp-cal-week" aria-hidden="true"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div><div class="pp-cal-grid" role="group" aria-label="Kalendertage"></div><div class="pp-cal-legend"><span><i class="pp-legend-today"></i> Heute</span><span><i class="pp-legend-dot"></i> Veranstaltung</span></div><p class="pp-cal-status" role="status"></p><button class="pp-cal-upcoming" type="button" hidden></button>';
    panel.append(sourceLink(config.source,config.linkLabel));if(config.more)panel.append(sourceLink(config.more,"Weitere Events bei Augsburg Marketing ↗"));b.after(panel);
    b.setAttribute("aria-controls",panel.id);b.setAttribute("aria-expanded","false");
    grid=panel.querySelector(".pp-cal-grid");heading=panel.querySelector(".pp-cal-month");status=panel.querySelector(".pp-cal-status");nextButton=panel.querySelector(".pp-cal-upcoming");
    panel.querySelector(".pp-cal-prev").onclick=()=>{month=move(month,-1);render()};
    panel.querySelector(".pp-cal-next").onclick=()=>{month=move(month,1);render()};
    dialog=document.createElement("dialog");dialog.id="pp-burgheim-event-day";dialog.setAttribute("aria-labelledby","pp-event-day-title");
    dialog.innerHTML='<div class="pp-event-heading"><h2 id="pp-event-day-title"></h2><button class="pp-event-close" type="button" aria-label="Fenster schließen">×</button></div><div class="pp-event-list"></div>';
    document.body.append(dialog);
    dialog.querySelector(".pp-event-close").onclick=()=>dialog.close();
    dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
    dialog.addEventListener("close",()=>{const current=selectedDay&&grid.querySelector('[data-date="'+selectedDay+'"]');(current||selectedButton||trigger)?.focus({preventScroll:true})});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!panel.hidden){render();refresh()}});
  }
  window.ppEventsCalendar=window.ppBurgheimCalendar=(b,city="burgheim")=>{
    if(!panel){config=CONFIGS[city]||CONFIGS.burgheim;create(b)}
    if(!panel.hidden){panel.hidden=true;b.setAttribute("aria-expanded","false");b.querySelector("i").textContent="⌄";return}
    panel.hidden=false;b.setAttribute("aria-expanded","true");b.querySelector("i").textContent="⌃";
    month=monthStart(parse(todayKey()));render();refresh();
    requestAnimationFrame(()=>panel.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"}));
  };

  const CSS=
    ''+
    '#pp-burgheim-calendar[hidden],#pp-burgheim-calendar [hidden]{display:none!important}'+
    '#pp-burgheim-calendar{grid-column:1/-1;min-width:0;background:#fffefa;border:1px solid #d5dacd;border-radius:12px;padding:13px;margin:0 0 4px;box-shadow:0 3px 8px #183d3010;--cal-ink:#253f32;--cal-muted:#647768;--cal-line:#d8e1d7;--cal-active:#28513d;--cal-dot:#527d54;--cal-event:#e3eddf;color:var(--cal-ink)}'+
    '#pp-burgheim-calendar .pp-cal-top{display:grid;grid-template-columns:40px minmax(0,1fr) 40px;align-items:center;gap:8px;margin-bottom:12px}'+
    '#pp-burgheim-calendar .pp-cal-month{font-size:19px;letter-spacing:-.4px;text-align:center}'+
    '#pp-burgheim-calendar button{font:inherit;cursor:pointer;min-width:0;-webkit-tap-highlight-color:transparent}'+
    '#pp-burgheim-calendar :is(.pp-cal-prev,.pp-cal-next){display:grid;place-items:center;width:40px;height:40px;padding:0;border:1px solid var(--cal-line);border-radius:10px;background:transparent;color:var(--cal-ink);font-size:28px;line-height:1}'+
    '#pp-burgheim-calendar :is(.pp-cal-week,.pp-cal-grid){display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}'+
    '#pp-burgheim-calendar .pp-cal-week{margin-bottom:5px;text-align:center;color:var(--cal-muted);font-size:11px;font-weight:650}'+
    '#pp-burgheim-calendar .pp-cal-day{display:grid;place-items:center;position:relative;min-height:38px;height:clamp(38px,10.4vw,54px);border:1px solid transparent;border-radius:9px;background:transparent;color:var(--cal-ink);font-size:14px;font-weight:600;padding:0 0 3px;box-shadow:none;margin:0}'+
    '#pp-burgheim-calendar .pp-cal-day.pp-has-events{background:var(--cal-event);font-weight:750}'+
    '#pp-burgheim-calendar .pp-event-dot{position:absolute;width:6px;height:6px;border-radius:50%;background:var(--cal-dot);bottom:4px;left:50%;transform:translateX(-50%)}'+
    '#pp-burgheim-calendar .pp-cal-day.pp-today{background:var(--cal-active);color:white;border-color:var(--cal-active);font-weight:750}'+
    '#pp-burgheim-calendar .pp-cal-day.pp-today .pp-event-dot{background:#e8c879}'+
    '#pp-burgheim-calendar .pp-cal-day:focus-visible{outline:2px solid #a68e4d;outline-offset:1px}'+
    '#pp-burgheim-calendar .pp-cal-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:12px 0 10px;color:var(--cal-muted);font-size:11px}'+
    '#pp-burgheim-calendar .pp-cal-legend span{display:inline-flex;align-items:center;gap:5px}'+
    '#pp-burgheim-calendar .pp-cal-legend i{display:inline-block;width:10px;height:10px;background:var(--cal-active);border-radius:3px}'+
    '#pp-burgheim-calendar .pp-cal-legend i.pp-legend-dot{width:7px;height:7px;background:var(--cal-dot);border-radius:50%}'+
    '#pp-burgheim-calendar .pp-cal-status{font-size:11px;text-align:center;line-height:1.55;color:var(--cal-muted);margin:8px 0}'+
    '#pp-burgheim-calendar .pp-cal-upcoming{display:block;width:100%;padding:10px;border:1px solid var(--cal-line);border-radius:9px;background:var(--cal-event);color:var(--cal-ink);font-size:12px;font-weight:650;margin-top:8px}'+
    '#pp-burgheim-calendar>a{display:block;min-height:0;border:0;background:transparent!important;box-shadow:none!important;text-align:center;padding:11px 0 2px;font-size:12px;font-weight:600;text-decoration:underline;color:var(--cal-muted)!important}'+
    '#pp-burgheim-event-day{width:min(440px,calc(100% - 28px));max-height:80dvh;padding:18px;border-radius:18px;background:#fffefa;color:#253f32;overflow:auto;--ev-muted:#5c7061;--ev-line:#d9e2d7}'+
    '#pp-burgheim-event-day .pp-event-heading{display:flex;gap:10px;justify-content:space-between;align-items:center;margin-bottom:12px}'+
    '#pp-burgheim-event-day h2{margin:0;font-size:22px;line-height:1.2;letter-spacing:-.5px}'+
    '#pp-burgheim-event-day .pp-event-close{flex:none;display:grid;place-items:center;width:38px;min-height:38px;height:38px;padding:0;margin:0;box-shadow:none;border:0;background:#e1e8e1;color:#293d31;border-radius:50%;font-size:26px;line-height:1}'+
    '#pp-burgheim-event-day .pp-event-item{display:grid;grid-template-columns:minmax(0,96px) minmax(0,1fr) 12px;gap:10px;align-items:start;min-height:0;padding:12px 10px;border:1px solid var(--ev-line);border-radius:11px;margin:8px 0;box-shadow:none;color:inherit;text-decoration:none;background:#f6f7f0}'+
    '#pp-burgheim-event-day .pp-event-time{font-size:12px;font-weight:750;white-space:normal;line-height:1.35;color:var(--ev-muted)}'+
    '#pp-burgheim-event-day .pp-event-item strong{display:block;font-size:15px;line-height:1.3;overflow-wrap:anywhere}'+
    '#pp-burgheim-event-day .pp-event-item small{display:block;font-size:12px;line-height:1.4;margin-top:4px;color:var(--ev-muted)}'+
    '#pp-burgheim-event-day .pp-event-arrow{font-size:20px;line-height:1;color:var(--ev-muted)}'+
    'html[data-theme=dark] #pp-burgheim-calendar{background:#263b31;border-color:#435c4c;--cal-ink:#f0f3e9;--cal-muted:#bacdba;--cal-line:#47604e;--cal-active:#54765f;--cal-dot:#b9da9e;--cal-event:#354f40}'+
    'html[data-theme=dark] #pp-burgheim-calendar .pp-cal-day{background:transparent!important;color:var(--cal-ink)!important}'+
    'html[data-theme=dark] #pp-burgheim-calendar .pp-cal-day.pp-has-events,html[data-theme=dark] #pp-burgheim-calendar .pp-cal-upcoming{background:var(--cal-event)!important;color:var(--cal-ink)!important}'+
    'html[data-theme=dark] #pp-burgheim-calendar .pp-cal-day.pp-today{background:var(--cal-active)!important;color:#fff!important}'+
    'html[data-theme=dark] #pp-burgheim-event-day{background:#20342a!important;color:#f0f3e9!important;--ev-muted:#b2c7b5;--ev-line:#435c4c}'+
    'html[data-theme=dark] #pp-burgheim-event-day .pp-event-item{background:#263b31!important;border-color:var(--ev-line)!important}'+
    'html[data-theme=dark] #pp-burgheim-event-day .pp-event-close{background:#354f40!important;color:#fff!important}'+
    '@media(max-width:350px){#pp-burgheim-calendar{padding:9px}#pp-burgheim-calendar .pp-cal-week,#pp-burgheim-calendar .pp-cal-grid{gap:2px}#pp-burgheim-calendar .pp-cal-day{min-height:32px;height:34px;font-size:13px}}';
})();