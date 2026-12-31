const CATS={mental:'Mental',physical:'Physical',financial:'Financial',social:'Social',romance:'Romance',travel:'Travel',work:'Work & Education',care:'Self Care',birthday:'My Birthday'};
const NAMES={motto:'My Motto',vision:'Vision Board',forward:'What to Carry Forward',goals:'General Goals',year:'Across the Year',...CATS,months:'Monthly Reflections',jar:'The Jar & The Coffin',letter:'A Letter to Myself',favourites:'My Favourites',firsts:'My Firsts'};
const PERIODS=[{id:'p1',name:'January – April'},{id:'p2',name:'May – August'},{id:'p3',name:'September – December'}];
const $=s=>document.querySelector(s),app=$('#app');
let downloads,url,api,data={},col,assets,ready=false,later=false;
const timers={},chains={},dirty={};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const say=t=>$('#status').textContent=t;
const val=(id,d='')=>data[id]?.v??d;
const periods=()=>data.periods?.list??PERIODS;

function push(id){clearTimeout(timers[id]);delete timers[id];
  const n=dirty[id];
  chains[id]=(chains[id]||Promise.resolve()).then(()=>data[id]?col.doc(id).set(data[id]):col.doc(id).delete())
  .then(()=>{if(dirty[id]===n)delete dirty[id];if(!Object.keys(dirty).length){say('Saved ✓');setTimeout(()=>{if(!Object.keys(dirty).length)say('')},1800)}})
  .catch(e=>{say('Not saved. Retrying… '+(e.message||''));clearTimeout(timers[id]);timers[id]=setTimeout(push,5000,id)})}
function save(id,obj,wait){if(obj&&typeof obj.v==='string')obj={...obj,u:Date.now()};if(obj)data[id]=obj;else delete data[id];dirty[id]=(dirty[id]||0)+1;say('Saving…');clearTimeout(timers[id]);
  if(wait)timers[id]=setTimeout(push,700,id);else push(id)}
addEventListener('visibilitychange',()=>Object.keys(timers).forEach(push));
addEventListener('beforeunload',e=>{if(Object.keys(dirty).length){Object.keys(timers).forEach(push);e.preventDefault()}});

function el(tag,props={},...kids){const e=document.createElement(tag);for(const k in props)k in e&&k!=='list'?e[k]=props[k]:e.setAttribute(k,props[k]);e.append(...kids.filter(Boolean));return e}
const grow=t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};
function field(id,ph,def=''){return el('textarea',{'data-k':id,rows:1,value:val(id,def),placeholder:ph,'aria-label':ph,oninput:e=>{save(id,{v:e.target.value},true);grow(e.target)}})}
const heading=(key,def,cls='head')=>el('h1',{className:'serif '+cls},field('h_'+key,def,def));
function del(fn,label='Delete'){const b=el('button',{type:'button',className:'quiet',textContent:label,onclick:()=>{if(b.dataset.sure)fn();else{b.dataset.sure=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent=label},3000)}}});return b}

async function shrink(file){const img=await createImageBitmap(file),s=Math.min(1,1600/Math.max(img.width,img.height));
  const c=el('canvas',{width:img.width*s,height:img.height*s});c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return new Promise(r=>c.toBlob(r,'image/jpeg',.85))}
function picker(multi,done){return el('input',{type:'file',accept:'image/*',multiple:multi,onchange:async e=>{
  const files=[...e.target.files];
  for(const f of files){say('Uploading…');try{const up=await assets.upload(await shrink(f));done(up.id)}catch(err){say('Upload failed. Try a JPG or PNG. '+(err.message||''))}}
  render()}})}
const drop=a=>setTimeout(async()=>{await Promise.all(Object.values(chains));if(!Object.keys(dirty).length&&!Object.values(data).some(d=>d.a===a))assets.delete(a).catch(()=>{})});
const ALL=['natural','square','tall','wide','arch','oval','circle','polaroid'],LAYOUTS={feature:'Feature',pair:'Two-up',grid:'Gallery',collage:'Collage'};
let editing=false,slotNow=null,seen='',fresh='',popped='';const bars={};
const pics=slot=>Object.keys(data).filter(k=>k.startsWith('i_')&&data[k].s===slot).sort((a,b)=>order(a)-order(b));
const order=k=>data[k].n??parseInt(k.slice(2,-4),36);
const change=(k,c,wait)=>save(k,{...data[k],...c},wait);
async function addFiles(slot,list){const files=[...list].filter(f=>f.type.startsWith('image/'));
  for(const[i,f]of files.entries()){say(`Uploading ${i+1} of ${files.length}…`);
    try{const up=await assets.upload(await shrink(f));save('i_'+uid(),{s:slot,a:up.id,shape:'natural',n:Date.now()});render()}catch(e){say('Upload failed. Try a JPG or PNG. '+(e.message||''))}}}
function backdrop(page,slot){if(!assets)return null;const id='b_'+page,cur=data[id];
  return el('div',{className:'bgbar'},slot?el('label',{},'Add photos',el('input',{type:'file',accept:'image/*',multiple:true,onchange:e=>addFiles(slot,e.target.files)})):null,
    el('label',{},cur?'Change background':'Add background picture',picker(false,a=>{if(cur)drop(cur.a);save(id,{a})})),
    cur?del(()=>{drop(cur.a);save(id,null);render()},'Remove background'):null)}
function view(keys,i){const d=el('dialog'),img=el('img',{alt:'Your photo'}),cap=el('p');
  const show=n=>{i=(n+keys.length)%keys.length;img.src=url(data[keys[i]].a);cap.textContent=data[keys[i]].c||''};
  d.append(img,cap,el('button',{textContent:'Previous',onclick:()=>show(i-1)}),el('button',{textContent:'Close',onclick:()=>d.close()}),el('button',{textContent:'Next',onclick:()=>show(i+1)}));
  d.onkeydown=e=>{if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1)};
  d.onclose=()=>d.remove();document.body.append(d);show(i);d.showModal()}
function gallery(slot){const keys=pics(slot);if(!assets||!keys.length)return el('div',{className:'gal'});
  const mode=val('l_'+slot,['vision','social','romance','travel','birthday'].includes(slot)?'collage':'grid');
  const tools=el('div',{className:'tools'},...(keys.length>1?Object.entries(LAYOUTS).map(([id,t])=>el('button',{textContent:t,'aria-pressed':String(id===mode),onclick:()=>{save('l_'+slot,{v:id});render()}})):[]),
    el('button',{textContent:editing?'Done':'Edit photos',onclick:()=>{editing=!editing;render()}}));
  const move=(i,d)=>{const k=keys[i],o=keys[i+d];if(!o)return;const a=order(k),b=order(o);change(k,{n:b});change(o,{n:a});render()};
  const list=keys.map((k,i)=>{const p=data[k],shape=ALL.includes(p.shape)?p.shape:'natural';
    const pick=(label,opts,cur,key)=>{const q=el('select',{'aria-label':label,onchange:e=>{change(k,{[key]:e.target.value});render()}},...opts.map(([v,t])=>el('option',{value:v,textContent:t})));q.value=cur;return q};
    return el('figure',{className:`s-${shape} ${p.z||'M'}`},
      el('div',{className:'mat',onclick:()=>view(keys,i)},el('img',{src:url(p.a),alt:p.c||'Your photo'})),
      editing?el('div',{className:'ctl'},el('input',{value:p.c||'',placeholder:'Add a caption','aria-label':'Caption',oninput:e=>change(k,{c:e.target.value},true)}),
        el('button',{textContent:'←','aria-label':'Move earlier',onclick:()=>move(i,-1)}),el('button',{textContent:'→','aria-label':'Move later',onclick:()=>move(i,1)}),
        pick('Size',[['S','Small'],['M','Medium'],['L','Large']],p.z||'M','z'),pick('Shape',ALL.map(v=>[v,v==='natural'?'Original':v[0].toUpperCase()+v.slice(1)]),shape,'shape'),
        el('label',{},'Replace',picker(false,a=>{drop(data[k].a);change(k,{a})})),del(()=>{drop(data[k].a);save(k,null);render()},'Remove'))
      :el('figcaption',{},el('span',{textContent:p.c||''})))});
  return el('div',{className:'gal '+(keys.length>1?mode:'')},tools,el('div',{className:'pics'},...list))}
function meter(id,v){const i=el('i');i.style.width=(bars[id]??v)*100+'%';bars[id]=v;setTimeout(()=>i.style.width=v*100+'%',30);
  return el('div',{className:'bar',role:'progressbar','aria-valuenow':Math.round(v*100)},i)}
function goals(section){const box=el('div');
  const keys=Object.keys(data).filter(k=>k.startsWith('g_')&&data[k].s===section).sort((a,b)=>data[a].n-data[b].n);
  const share=g=>g.steps.length?g.steps.filter(s=>s.done).length/g.steps.length:+g.done;
  if(keys.length){const total=keys.reduce((t,k)=>t+(data[k].done?1:share(data[k])),0);
    box.append(meter(section,total/keys.length),el('div',{className:'quiet',textContent:keys.filter(k=>data[k].done).length+' of '+keys.length+' completed'}))}
  keys.forEach((k,i)=>{const g=data[k];
    const put=(c,wait)=>save(k,{...data[k],...c},wait);
    const steps=fn=>{const s=data[k].steps.map(x=>({...x}));fn(s);return{steps:s}};
    const line=(value,done,ph,onText,onTick)=>[el('input',{type:'checkbox',checked:done,'aria-label':'Completed',onchange:e=>{onTick(e.target.checked);render()}}),
      el('textarea',{rows:1,value,placeholder:ph,'aria-label':ph,oninput:e=>{onText(e.target.value);grow(e.target)}})];
    const list=el('div',{className:'steps'},...g.steps.map((s,j)=>el('div',{className:s.done?'done':''},el('div',{className:'row'},
      ...line(s.v,s.done,'A small step',v=>put(steps(a=>a[j].v=v),true),c=>put(steps(a=>a[j].done=c))),del(()=>{put(steps(a=>a.splice(j,1)));render()},'Remove')))));
    const tools=el('details',{className:'steps'},el('summary',{className:'quiet','aria-label':'Goal options',textContent:'⋯'}),
      el('button',{className:'quiet',textContent:'Break into steps',onclick:()=>{put(steps(a=>a.push({v:'',done:false})));render()}}),
      i?el('button',{className:'quiet',textContent:'Move up',onclick:()=>{const o=keys[i-1],n=data[o].n;save(o,{...data[o],n:data[k].n});put({n});render()}}):null,
      del(()=>{save(k,null);render()}));
    if(section.startsWith('per_')){const sel=el('select',{'aria-label':'Move to period',onchange:e=>{put({s:'per_'+e.target.value});render()}},...periods().map(p=>el('option',{value:p.id,textContent:p.name})));sel.value=section.slice(4);tools.append(sel)}
    box.append(el('div',{className:'goal'+(g.done?' done':'')+(k===popped?' pop':'')+(k===fresh?' new':'')},el('div',{className:'row'},...line(g.v,g.done,'Write a goal',v=>put({v},true),done=>{if(done){popped=k;say('Goal completed ✓');setTimeout(say,1800,'')}put({done})})),list,tools))});
  const input=el('input',{placeholder:'Add a goal','data-add':section,'aria-label':'Add a goal'});
  const add=()=>{if(!input.value.trim())return;fresh='g_'+uid();save(fresh,{s:section,v:input.value.trim(),done:false,steps:[],n:Date.now()});input.blur();render();app.querySelector(`[data-add="${section}"]`)?.focus()};
  input.onkeydown=e=>{if(e.key==='Enter')add()};
  if(!keys.length)box.append(el('p',{className:'quiet',textContent:'Each goal is one line you can tick off. Bigger ones can be broken into steps.'}));
  box.append(el('div',{className:'row'},input,el('button',{className:'btn',textContent:'Add',onclick:add})));
  return box}

function year(){const setP=(list,wait)=>save('periods',{list},wait);
  return el('div',{},...periods().map(p=>el('section',{className:'period'},
    el('h3',{},el('input',{value:p.name,placeholder:'Name this period','aria-label':'Period name',oninput:e=>setP(periods().map(x=>x.id===p.id?{...x,name:e.target.value}:x),true)})),
    el('h2',{textContent:'Notes'}),field('about_'+p.id,'Write something…'),
    el('h2',{textContent:'Expectations'}),field('expect_'+p.id,'What do you expect from this period?'),
    el('h2',{textContent:'Goals'}),goals('per_'+p.id),
    del(()=>{Object.keys(data).filter(k=>data[k].s==='per_'+p.id).forEach(k=>save(k,null));['about_','expect_'].forEach(x=>{if(data[x+p.id])save(x+p.id,null)});setP(periods().filter(x=>x.id!==p.id));render()},'Delete this period'))),
    el('button',{className:'btn',textContent:'Add a period',onclick:()=>{setP([...periods(),{id:uid(),name:''}]);render()}}))}

const BOW='<svg class="bow" viewBox="0 0 120 80" aria-hidden="true"><path d="M55 30C30 0 5 5 10 28s30 14 45 8M65 30c25-30 50-25 45-2S80 42 65 36M55 38Q42 55 38 76l10-6 4 9q4-22 8-39M65 38q13 17 17 38l-10-6-4 9q-4-22-8-39"/><circle cx="60" cy="33" r="6"/></svg>';
function forwardList(){const items=()=>data.forward_list?.items?[...data.forward_list.items]:val('forward').split('\n').filter(t=>t.trim());
  const set=(a,wait)=>save('forward_list',{items:a},wait),shown=items().length?items():[''];
  const add=j=>{const a=[...shown];a.splice(j,0,'');set(a);render();app.querySelector(`[data-item="${j}"]`).focus()};
  return el('div',{className:'paper'},el('ul',{className:'carry'},...shown.map((t,j)=>el('li',{},el('div',{className:'row'},
    el('textarea',{rows:1,value:t,'data-item':j,placeholder:'Write something…','aria-label':'List item',oninput:e=>{const a=[...shown];shown[j]=a[j]=e.target.value;set(a,true);grow(e.target)},onkeydown:e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();add(j+1)}}}),
    del(()=>{const a=[...shown];a.splice(j,1);set(a);render()},'Remove'))))),
    el('button',{className:'btn',textContent:'Add to list',onclick:()=>add(shown.length)}))}
const MONTHS='January February March April May June July August September October November December'.split(' ');
const ASKS=[['loved','What I loved','Each new line becomes its own note in your jar'],['big','Big moments','Write something…'],['bad','What I didn’t like','Each new line is laid in the coffin'],['honest','Honest thoughts','Write something…']];
const locked=m=>{const now=new Date();return now<new Date(2027,m,1)?'early':''};
const day=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
function sheet(m){const state=locked(m);if(state==='early')return el('div',{className:'paper','data-m':m},el('h2',{textContent:MONTHS[m]}),el('p',{textContent:'This month opens on '+day(new Date(2027,m,1))+'.'}));const paper=el('div',{className:'paper','data-m':m},el('h2',{textContent:MONTHS[m]}),el('p',{className:'quiet',textContent:'You can come back and edit this any time.'}),...ASKS.flatMap(([k,t,ph])=>[el('h3',{textContent:t}),field(`m${m}_${k}`,ph)]));
  if(state)paper.querySelectorAll('textarea').forEach(t=>{t.readOnly=true;t.placeholder=''});return paper}
function shots(m){if(locked(m)==='early')return el('div',{className:'gal'});if(locked(m))editing=false;const g=gallery('m'+m);if(locked(m))g.querySelector('.tools')?.lastChild.remove();return g}
function monthly(m){const q=new URLSearchParams({action:'TEMPLATE',text:'Write my monthly reflection',dates:'20270131/20270201',recur:'RRULE:FREQ=MONTHLY;BYMONTHDAY=-1',details:'My planner: '+location.origin+'/#months'});
  return[el('div',{className:'tools months'},...MONTHS.map((t,i)=>el('button',{disabled:locked(i)==='early',textContent:t.slice(0,3),'aria-pressed':String(i===m),onclick:()=>location.hash='months-'+i}))),
    sheet(m),
    shots(m),
    el('p',{},el('a',{className:'btn',href:'https://calendar.google.com/calendar/render?'+q,target:'_blank',rel:'noopener',textContent:'Set up my monthly email reminder'})),
    el('p',{className:'quiet',textContent:'In Google Calendar, change the notification to Email before saving.'})]}
const ART={jar:'<svg viewBox="0 0 200 260" aria-hidden="true"><defs><linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#8fb9c4" stop-opacity=".75"/><stop offset=".25" stop-color="#fff" stop-opacity=".55"/><stop offset=".7" stop-color="#cfe6ea" stop-opacity=".35"/><stop offset="1" stop-color="#7aa5b1" stop-opacity=".8"/></linearGradient><linearGradient id="mt" x1="0" x2="1"><stop offset="0" stop-color="#8a6a2f"/><stop offset=".35" stop-color="#ffe9a8"/><stop offset="1" stop-color="#9a7733"/></linearGradient></defs><ellipse cx="100" cy="248" rx="80" ry="9" fill="#0002"/><path d="M62 46h76v16c0 14 34 20 34 50v108q0 26-28 26H56q-28 0-28-26V112c0-30 34-36 34-50z" fill="url(#gl)" stroke="#6f97a3" stroke-width="2.5"/><path d="M44 116q-4 50 2 106M156 122v30" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/><path d="M38 232q62 16 124 0" fill="none" stroke="#6f97a3" opacity=".6" stroke-width="3"/><g class="lid"><rect x="55" y="16" width="90" height="32" rx="6" fill="url(#mt)"/><path d="M57 26h86M57 37h86" stroke="#7a5c26" opacity=".6"/></g><path d="M62 60h76" stroke="#a94864" stroke-width="7"/><path d="M100 61c-24-20-40 4-4 4zm0 0c24-20 40 4 4 4zM96 65l-12 28M104 65l12 28" fill="#d9798f" stroke="#a94864" stroke-width="3" stroke-linejoin="round"/></svg>',
  coffin:'<svg viewBox="0 0 200 260" aria-hidden="true"><defs><linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#4a2316"/><stop offset=".45" stop-color="#8a4a2c"/><stop offset="1" stop-color="#57291a"/></linearGradient></defs><ellipse cx="108" cy="249" rx="76" ry="9" fill="#0002"/><path d="M68 16h72l44 64-34 164H82L44 80z" fill="#2e140c"/><path d="M58 10h72l44 64-34 164H72L28 74z" fill="#3a1a10"/><path d="M65 24h58l35 54-30 146H81L44 78z" fill="#f6cbd5"/><g class="lid c"><path d="M58 10h72l44 64-34 164H72L28 74z" fill="url(#wd)" stroke="#2e140c" stroke-width="2"/><path d="M65 24h58l35 54-30 146H81L44 78z" fill="none" stroke="#c48a5c" stroke-width="2" opacity=".7"/><path d="M62 50q12 70 26 160M132 40q-10 90-14 170M94 160q6 30 2 60" fill="none" stroke="#2e140c" opacity=".3" stroke-width="2"/><g stroke="#e3bd6b" stroke-width="6" stroke-linecap="round"><path d="M40 98l6 30M162 98l-6 30M52 156l6 30M150 156l-6 30"/></g><path d="M101 88c-28-24-46 6-4 5zm0 0c28-24 46 6 4 5zM97 93l-13 34M105 93l13 34" fill="#d9798f" stroke="#a94864" stroke-width="3" stroke-linejoin="round"/></g></svg>'};
let opened='',preview=false;
function book(title,notes,closed){const d=el('dialog',{className:'book','aria-label':title}),page=el('div',{className:'leaf'});let i=0;
  const prev=el('button',{textContent:'Previous',onclick:()=>turn(-1)}),next=el('button',{textContent:'Next',onclick:()=>turn(1)});
  const show=back=>{const n=notes[i];page.textContent='';page.append(el('h2',{textContent:n?n.month:title}),el('p',{textContent:n?n.text:'Nothing in here yet.'}),el('small',{textContent:n?`${i+1} of ${notes.length}`:''}));
    page.dataset.m=n?MONTHS.indexOf(n.month):'';page.className='leaf';void page.offsetWidth;page.className='leaf '+(back?'turnback':'turn');prev.disabled=i<1;next.disabled=i>=notes.length-1};
  const turn=by=>{if(notes[i+by]){i+=by;show(by<0)}};
  d.append(page,el('div',{className:'row'},prev,el('button',{textContent:'Close',onclick:()=>d.close()}),next));
  [[prev,'Previous note','M15 5l-7 7 7 7'],[next,'Next note','M9 5l7 7-7 7']].forEach(([b,t,path])=>{b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;b.title=t;b.setAttribute('aria-label',t);b.className='arrow'});
  let x=null;page.ontouchstart=e=>x=e.touches[0].clientX;page.ontouchend=e=>{const by=e.changedTouches[0].clientX-x;if(Math.abs(by)>40)turn(by<0?1:-1)};
  d.onkeydown=e=>{if(e.key==='ArrowLeft')turn(-1);if(e.key==='ArrowRight')turn(1)};
  d.onclose=()=>{d.remove();closed()};document.body.append(d);show();d.showModal()}
function keepsakes(){const open=preview||new Date()>=new Date(2027,11,29);
  const box=(kind,key,title)=>{const b=el('button',{className:'vessel',disabled:!open,onclick:()=>{if(b.classList.contains('open'))return;b.classList.add('open');
      const notes=preview?['January','February','March'].map((month,n)=>({month,text:'Example note '+(n+1)})):MONTHS.flatMap((month,m)=>val(`m${m}_${key}`).split('\n').filter(x=>x.trim()).map(text=>({month,text})));
      setTimeout(()=>{if(b.isConnected)book(title,notes,()=>b.classList.remove('open'))},1100)}});
    b.innerHTML=ART[kind];b.append(el('h2',{textContent:title}),el('span',{className:'quiet',textContent:open?'Tap to open':'Sealed until 29 December 2027'}));return b};
  return el('div',{},el('div',{className:'vessels'},box('jar','loved','The Jar'),box('coffin','bad','The Coffin')))}
const ENVELOPE='<svg viewBox="0 0 240 160" aria-hidden="true"><rect x="8" y="8" width="224" height="144" rx="6"/><path d="M8 12l112 82 112-82M8 150l80-74M232 150l-80-74"/><path class="seal" d="M120 94c-32-26-52 8-5 6zm0 0c32-26 52 8 5 6zM115 101l-12 30M125 101l12 30"/></svg>';
function letter(){const sealed=!!data.letter_sealed,open=new Date()>=new Date(2027,11,29);
  if(sealed&&!open){const box=el('div',{className:'envelope'});box.innerHTML=ENVELOPE;box.append(el('p',{textContent:'Your letter is sealed until 29 December 2027.'}));return box}
  const paper=el('div',{className:'paper'},el('h2',{textContent:'Dear me,'}),field('letter','Write something…'));
  if(sealed)paper.querySelector('textarea').readOnly=true;
  else paper.append(del(()=>{if(!val('letter').trim())return say('Write your letter first.');save('letter_sealed',{v:'1'});render(true)},'Seal my letter'));
  return paper}
function datepick(value,pick){const d=el('dialog',{className:'cal','aria-label':'Choose a date'});const start=value?new Date(value+'T00:00'):new Date(2027,0,1);let y=start.getFullYear(),m=start.getMonth();
  const draw=()=>{const step=by=>{const t=new Date(y,m+by,1);y=t.getFullYear();m=t.getMonth();draw()};d.textContent='';
    d.append(el('div',{className:'calhead'},el('button',{textContent:'‹','aria-label':'Previous month',onclick:()=>step(-1)}),el('h2',{textContent:new Date(y,m).toLocaleDateString('en-GB',{month:'long',year:'numeric'})}),el('button',{textContent:'›','aria-label':'Next month',onclick:()=>step(1)})),
      el('div',{className:'days7'},...['Mo','Tu','We','Th','Fr','Sa','Su'].map(t=>el('small',{textContent:t})),...Array.from({length:(new Date(y,m,1).getDay()+6)%7},()=>el('span')),...Array.from({length:new Date(y,m+1,0).getDate()},(_,i)=>{const v=`${y}-${String(m+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`;return el('button',{textContent:i+1,'aria-pressed':String(v===value),onclick:()=>{d.close();pick(v)}})})),
      el('button',{textContent:'Close',onclick:()=>d.close()}))};
  return el('button',{type:'button',className:'btn',textContent:value?new Date(value+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'Pick a date',onclick:()=>{draw();d.onclose=()=>d.remove();document.body.append(d);d.showModal()}})}
function entries(id,hint,dated){const all=()=>[...(data[id]?.items||[])],shown=all().length?all():[{t:'',d:''}];
  const set=(j,c,wait)=>{shown[j]={...shown[j],...c};save(id,{items:[...shown]},wait)};
  return el('div',{className:'paper'},...shown.map((x,j)=>el('div',{className:'goal row'},
    el('textarea',{rows:1,value:x.t,placeholder:hint,'aria-label':hint,oninput:e=>{set(j,{t:e.target.value},true);grow(e.target)}}),
    dated?datepick(x.d,v=>{set(j,{d:v});render()}):null,
    del(()=>{shown.splice(j,1);save(id,{items:[...shown]});render()},'Remove'))),
    el('button',{className:'btn',textContent:'Add another',onclick:()=>{save(id,{items:[...shown,{t:'',d:''}]});render()}}))}
function shelf(){return el('div',{},...[['books','Books'],['songs','Songs'],['films','Films and shows'],['places','Places']].map(([k,t])=>el('section',{},el('h2',{textContent:t}),entries('fav_'+k,'Add a favourite'))))}
function countdown(){const d=val('bday','2027-02-17'),out=el('p',{className:'serif days'});
  if(d){const[,mo,day]=d.split('-').map(Number),now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());let next=new Date(today.getFullYear(),mo-1,day);if(next<today)next.setFullYear(next.getFullYear()+1);
    const n=Math.round((next-today)/864e5);out.textContent=n?`${n} day${n>1?'s':''} to my birthday`:'Happy birthday!'}
  return el('div',{className:'paper'},out,el('div',{},'My birthday ',datepick(d,v=>{save('bday',{v});render()})))}
async function flush(){Object.keys(timers).forEach(push);await Promise.all(Object.values(chains));if(Object.keys(dirty).length)throw Error('Some changes are not saved yet')}
async function run(label,fn){try{say(label);await flush();await fn()}catch(e){say(e.message||'That did not work')}}
const backup=()=>run('Preparing backup…',async()=>{await api.backup();say('Backup downloaded ✓')});
function restorer(){return el('label',{className:'dl',title:'Restore a backup','aria-label':'Restore a backup'},'↥',el('input',{type:'file',accept:'.zip,.txt',onchange:e=>{const f=e.target.files[0];if(f&&window.confirm('Restore this backup? A .zip replaces everything in your planner.'))run('Restoring… keep this page open',async()=>{await api.restore(f);say('Restored ✓')})}}))}
const leave=()=>el('button',{className:'dl',title:'Sign out','aria-label':'Sign out',textContent:'⏻',onclick:()=>run('Signing out…',()=>api.signOut())});
function render(enter){if(!ready)return;later=false;
  const [page,view_]=(location.hash.slice(1)||'start').split('-');
  const y=scrollY;app.textContent='';
  const here=NAMES[page]?page:'start';slotNow=here==='start'?'landing':['motto','vision','forward','favourites'].includes(page)||(CATS[page]&&view_!=='goals')?page:null;
  const month=view_?+view_:(new Date().getFullYear()===2027?new Date().getMonth():0);if(page==='months')slotNow=locked(month)?null:'m'+month;document.body.dataset.page=here;
  const back=data['b_'+here];if(back&&here!=='start'){const wash='color-mix(in srgb,var(--butter) 45%,transparent)';app.append(el('div',{className:'bg',style:`background-image:linear-gradient(${wash},${wash}),url(${url(back.a)})`}))}
  if(!NAMES[page]){
    const bow=el('div');bow.innerHTML=BOW;
    const cover=el('div',{className:'cover'},backdrop('start','landing'),bow,heading('name',"Raychelle Kalekye's",'title'),el('div',{className:'year',textContent:'2027'}),field('intro','Write something…'),
      el('div',{},el('a',{href:'#motto',className:'btn',onclick:e=>{e.preventDefault();e.target.closest('.land').classList.add('leaving');setTimeout(()=>location.hash='motto',450)},textContent:'Open my planner',style:'display:inline-block;color:inherit;text-decoration:none'})));
    if(back){const w='color-mix(in srgb,var(--pink) 55%,transparent)';cover.style.background=`linear-gradient(${w},${w}),url(${url(back.a)}) center/cover`}
    const shots=gallery('landing');app.append(el('div',{className:'land'+(shots.children.length?'':' solo')},cover,shots.children.length?shots:null));
  }else{
    const link=(id,text)=>el('a',{href:'#'+id,textContent:text,...(id===page?{'aria-current':'page'}:{})});
    const nav=el('nav',{'aria-label':'Sections'},link('start','Cover'),el('hr'));
    for(const id in NAMES){if(id==='mental'||id==='months')nav.append(el('hr'));nav.append(link(id,val('h_'+id)||NAMES[id]))}
    const main=el('main',{},backdrop(page,slotNow),heading(page,NAMES[page]),el('div',{className:'dots'}));
    if(page==='motto')main.append(el('div',{className:'motto serif'},field('motto','Add your motto')),el('div',{className:'paper'},field('motto_note','Write something…')),gallery('motto'));
    else if(page==='vision')main.append(el('p',{className:'quiet',textContent:pics('vision').length?'':'Use “Add photos” to start your board.'}),gallery('vision'));
    else if(page==='forward')main.append(forwardList(),gallery('forward'));
    else if(page==='goals')main.append(el('div',{className:'paper'},goals('general')));
    else if(page==='year')main.append(year());
    else if(page==='months')main.append(...monthly(month));
    else if(page==='jar')main.append(keepsakes());
    else if(page==='letter')main.append(letter());
    else if(page==='favourites')main.append(shelf(),gallery('favourites'));
    else if(page==='firsts')main.append(entries('firsts','Something I did for the first time',true));
    else{const isG=view_==='goals';
      main.append(el('div',{className:'tabs'},...[['','My Thoughts'],['-goals','My Goals']].map(([s,t])=>el('a',{href:'#'+page+s,textContent:t,...(isG===!!s?{'aria-current':'page'}:{})}))));
      if(isG)main.append(el('div',{className:'paper'},goals(page)));
      else{main.append(el('div',{className:'paper'},field('t_'+page,'Add your thoughts here')));
        if(page==='birthday')main.append(countdown());
        if(page==='birthday')main.append(el('div',{className:'paper'},el('h2',{textContent:'Plans and ideas'}),field('ideas','Write something…')));
        main.append(gallery(page))}}
    if(downloads){const b=el('button',{className:'dl',title:'Download backup','aria-label':'Download backup',onclick:backup});b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>';nav.append(el('hr'),b,restorer(),leave())}
    app.append(el('div',{className:'shell'},nav,main));
    const cur=nav.querySelector('[aria-current]');if(innerWidth<=760)nav.scrollLeft=cur.offsetLeft-20;
  }
  const top=app.querySelector('main>.gal');if(top)app.querySelector('main>.dots').after(top);
  app.querySelectorAll('textarea[data-k]').forEach(t=>{const k=t.dataset.k,u=data[k]?.u;if(u&&/^(t_|m\d|about_|expect_|motto_note|ideas)/.test(k))t.after(el('small',{className:'quiet stamp',textContent:'Last edited '+new Date(u).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}))});
  app.querySelectorAll('textarea').forEach(grow);
  if(enter)app.querySelector('main,.cover').classList.add(seen===here?'swap':'enter');else scrollTo(0,y);
  seen=here;popped=fresh=''}
addEventListener('hashchange',()=>{editing=false;preview=false;opened='';render(true);scrollTo(0,0)});
for(const t of['dragover','dragleave','drop'])addEventListener(t,e=>{if(!assets||!slotNow||!e.dataTransfer.types.includes('Files'))return;e.preventDefault();document.body.classList.toggle('drag',t==='dragover');if(t==='drop')addFiles(slotNow,e.dataTransfer.files)});
addEventListener('focusout',()=>setTimeout(()=>{if(later&&!document.activeElement.matches('textarea,input'))render()},150));

addEventListener('focusout',()=>Object.keys(timers).forEach(push));
export function start(backend){api=backend;({col,assets,url}=api);downloads=true;
  const fail=()=>{if(!ready)app.firstElementChild.textContent='Your planner could not be loaded, so editing is off to protect it. Check your connection and Supabase setup, then refresh.'};
  const timer=setTimeout(fail,20000);
  col.onSnapshot(snap=>{if(!ready&&snap.metadata.fromCache&&!snap.docs.length)return;
    const next={};snap.docs.forEach(d=>next[d.id]=d.data());
    for(const k in dirty){if(data[k])next[k]=data[k];else delete next[k]}
    const changed=JSON.stringify(next)!==JSON.stringify(data);data=next;clearTimeout(timer);
    if(!ready){ready=true;render(true)}else if(changed){if(document.activeElement.matches('textarea,input'))later=true;else render()}
  },fail)}