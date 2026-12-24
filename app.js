{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const M=['January','February','March','April','May','June','July','August','September','October','November','December'],T={eat:'Food and drink',farm:'Farm',hike:'Hike',park:'Park',wild:'Wildlife',market:'Farmers market',show:'Music and comedy',event:'Event'};
const S={'':'No status',want:'Want to go',fav:'Favorite',skip:'Skip'};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),nice=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?new Date(s+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'}):'';
const now=new Date(),mo=now.getMonth()+1,today=iso(now);
let P=[],E=[],K=[],R=[],road=ls.get('lg-road')||'',nowOnly=false,newOnly=false,later=false,loaded=false;
const isNew=p=>!!p.new&&now-new Date(p.new+'T00:00')<45*864e5;
let t='';[[20,150],[62,190],[108,160],[150,120],[196,140],[246,96],[930,96],[978,130],[1024,170],[1070,140],[1118,190],[1166,160]].forEach(([x,h])=>{const b=432,w=h*.24;t+=`<path d="M${x} ${b-h}l${w*.5} ${h*.34}h-${w*.2}l${w*.42} ${h*.3}h-${w*.24}l${w*.5} ${h*.36}h-${w*1.96}l${w*.5}-${h*.36}h-${w*.24}l${w*.42}-${h*.3}h-${w*.2}z"/>`});$('tr').innerHTML=t;
const say=m=>$('msg').textContent=m;
const store=makeStore(()=>refresh());
const live=c=>Object.entries(store.data[c]).filter(([,v])=>v&&!v.deleted).map(([id,v])=>({...v,id}));
const mark=id=>{const m=store.data.marks[id];return m&&!m.deleted?m:{}};
let byPlace={};
const index=()=>{byPlace={};for(const v of live('visits'))(byPlace[v.place]??=[]).push(v);for(const l of Object.values(byPlace))l.sort((a,b)=>a.date<b.date?1:-1)};
const visits=id=>byPlace[id]||[],score=id=>{const r=visits(id).map(v=>+v.rating).filter(Boolean);return r.length?r.reduce((a,b)=>a+b)/r.length:0},one=n=>String(Math.round(n*10)/10);
const all=()=>[...live('added').map(x=>({...x,mine:1})),...P],find=id=>all().find(x=>x.id===id)||E.find(x=>x.id===id);
const trip=()=>R.find(r=>r.id===road),pool=()=>{const r=trip();return r?P.filter(p=>p.trip===road||r.also.includes(p.id)):all().filter(p=>!p.trip)};
// ---- cards
const log=id=>{const l=visits(id);if(!l.length)return'';return `<div class="log">${l.map(v=>`<p><b>Done ${esc(nice(v.date))}</b>${v.rating?`, <span class="rt">${esc(v.rating)}/10</span>`:', not rated'}${v.note?`. ${esc(v.note)}`:''} <button class="ln" data-edit="${esc(v.id)}">Edit</button></p>`).join('')}</div>`};
const acts=(id,n)=>{const on=!!plan[id];return `<div class="acts"><button class="go" data-done="${esc(id)}" id="d-${esc(id)}"${store.ready?'':' disabled'} aria-label="Mark ${esc(n)} done">${visits(id).length?'Done again':'Mark done'}</button><button data-plan="${esc(id)}" id="w-${esc(id)}" class="${on?'on':''}" aria-pressed="${on}" aria-label="Wanderlog: ${esc(n)}">${on?'Picked for Wanderlog':'Add to Wanderlog'}</button></div>`};
const card=p=>{const k=mark(p.id),dis=store.ready?'':' disabled';return `<article class="card${k.status==='fav'?' fav':''}" id="p-${esc(p.id)}"><h3>${esc(p.n)}</h3><p class="meta">${[T[p.t]||'Place',esc(p.town),p.d?'about '+esc(p.d)+' min':'',p.shape==='loop'?'loop':p.shape?'out and back':''].filter(Boolean).join(', ')}</p><p>${esc(p.why)}</p>${p.do?`<p><b>${p.t==='eat'||p.t==='farm'?'Get':'Do'}:</b> ${esc(p.do)}</p>`:''}${p.mo?`<div class="mo" role="img" aria-label="Best: ${p.mo.length===12?'all year':p.mo.map(m=>M[m-1]).join(', ')}">${M.map((m,i)=>`<i class="${p.mo.includes(i+1)?'y':''}${i+1===mo?' c':''}">${m[0]}</i>`).join('')}</div>`:''}${p.know?`<p class="know">${esc(p.know)}</p>`:''}<p class="src">${isNew(p)?'<b class="nw">New</b>':''}${/^https:\/\//.test(p.src||'')?`<a href="${esc(p.src)}">Source</a>`:''}${p.mine?`<span>Added by you</span> <button class="ln" data-x="${esc(p.id)}">Remove</button>`:p.ok?'':'<span class="chk">Check first</span>'}</p>${log(p.id)}<div class="mark"><select data-s="${esc(p.id)}" id="s-${esc(p.id)}" aria-label="Status for ${esc(p.n)}"${dis}>${Object.entries(S).map(([v,l])=>`<option value="${v}"${(k.status||'')===v?' selected':''}>${l}</option>`).join('')}</select><input data-n="${esc(p.id)}" id="n-${esc(p.id)}" value="${esc(k.note)}" placeholder="Planning note" maxlength="500" aria-label="Planning note for ${esc(p.n)}"${dis}></div>${acts(p.id,p.n)}</article>`};
function show(p){const k=mark(p.id).status||'',v=visits(p.id),s=score(p.id),f=$('f-stat').value,rt=$('f-rate').value,r=$('f-drive').value.split('-'),q=$('q').value.trim().toLowerCase(),ty=$('f-type').value,ln=$('f-len').value;
 return(!ty||(ty==='fit'?p.fit:ty==='drink'?p.drink:ty==='bear'?p.bear:p.t===ty))
 &&(!ln||(p.mi>=3&&p.mi<=8&&(ln==='mid'||p.shape==='loop')))&&(!newOnly||isNew(p))
 &&(r.length<2||(p.d>=+r[0]&&p.d<=+r[1]))
 &&(f==='done'?v.length:f==='todo'?!v.length&&k!=='skip':f?k===f:k!=='skip')
 &&(!rt||(rt==='none'?v.length&&!s:rt==='low'?s&&s<5:s>=+rt))
 &&(!nowOnly||!p.mo||p.mo.includes(mo))
 &&(!q||[p.n,p.town,p.why,p.do,p.know,mark(p.id).note,...v.map(x=>x.note)].join(' ').toLowerCase().includes(q))}
function draw(){index();const o=$('f-sort').value,fav=p=>mark(p.id).status==='fav',last=p=>visits(p.id)[0]?.date||'';
 const L=pool().filter(show).sort((a,b)=>o==='rate'?score(b.id)-score(a.id)||(a.d||999)-(b.d||999):o==='last'?(last(a)<last(b)?1:last(a)>last(b)?-1:0)||(a.d||999)-(b.d||999):fav(b)-fav(a)||(a.d||999)-(b.d||999));
 $('grid').innerHTML=L.map(card).join('');
 const n=pool().filter(p=>visits(p.id).length).length;
 $('count').textContent=L.length?`${L.length} of ${pool().length} places${trip()?' for '+trip().n:''}, ${o==='rate'?'highest rated first':o==='last'?'most recently done first':'favorites first, then closest'}. ${n?n+' done so far.':'Mark places done as you go, and you can search by your ratings.'}`:'Nothing matches. Clear a filter to see more.';
 evs();history();wander()}
// redraw on any change, but never pull a field out from under someone typing
function refresh(){if(!loaded){index();return}
 const a=document.activeElement;if(a?.matches?.('[data-n]')){later=true;return}
 const id=a?.id;later=false;draw();sync();if(id&&document.activeElement!==$(id))$(id)?.focus({preventScroll:true})}
document.addEventListener('focusout',()=>later&&setTimeout(refresh));
function sync(){document.body.classList.toggle('ro',store.kind==='site'&&!store.ready);say(store.kind==='artifact'?store.note:'');
 for(const x of document.querySelectorAll('.ours'))x.hidden=!store.shared;
 if(store.kind!=='site')return;$('sync').hidden=false;$('sy-on').hidden=!store.shared;$('sy-off').hidden=store.shared;$('sy-note').textContent=store.shared?store.note:'';}
function top(){const by=Object.fromEntries([...P,...E].map(x=>[x.id,x])),r=trip(),x=(r?r.top.filter(i=>by[i].mo.includes(mo)).slice(0,4):(K.find(k=>k.month===mo)||{ids:[]}).ids).map(i=>by[i]).filter(Boolean);
 $('roads').innerHTML=[{id:'',n:'Everyday'},...R].map(t=>`<button data-road="${esc(t.id)}" id="rd-${esc(t.id)}" class="${t.id===road?'on':''}" aria-pressed="${t.id===road}">${esc(t.n)}</button>`).join('');
 $('nowh').textContent=r?`${r.n} in ${M[mo-1]}`:'Do this in '+M[mo-1];$('ph').textContent=r?`Places for ${r.n}`:'Places to go';
 $('rnote').hidden=!r;if(r)$('rnote').innerHTML=`${esc(r.away[0].toUpperCase()+r.away.slice(1))} from Granite Falls. ${esc(r.note)}${r.asof?` As of ${esc(r.asof)}.`:''} <a href="${esc(r.link)}">${esc(r.ln)}</a>`;
 $('picks').innerHTML=x.map((p,i)=>`<div>${i?'':'<b>Top pick</b>'}<h3><a href="#${p.t?'p-':'e-'}${esc(p.id)}" data-go="${p.t?esc(p.id):''}">${esc(p.n)}</a></h3><p>${esc(p.why||p.when+'. '+p.what)}</p><p>${esc(p.do||p.plan)}</p></div>`).join('')}
function evs(){const nx=e=>{if(e.end>=today)return e.s;const y=+today.slice(0,4)+(today.slice(5)>e.end.slice(5)?1:0);return y+e.s.slice(4)};
 $('evs').innerHTML=E.map(e=>[nx(e),e]).sort((a,b)=>a[0]<b[0]?-1:1).map(([k,e])=>{const past=e.end<today,st=past?'Past. Next date to come':e.st==='ok'?'Confirmed by the organizer':e.st==='rep'?'Reported, not confirmed by the organizer':'2027 date not announced';
 return `<article class="ev" id="e-${esc(e.id)}"><div class="d">${esc(e.when)}<small>${st}</small></div><div><h3>${esc(e.n)}</h3><p class="meta">${esc(e.town)}${e.last?'. '+(e.st==='tba'?'Last: ':'')+esc(e.last)+'.':''}</p><p>${esc(e.what)}</p><p><b>Plan:</b> ${esc(e.plan)} <a href="${esc(e.src)}">Source</a></p>${log(e.id)}${acts(e.id,e.n)}</div></article>`}).join('')}
function history(){const l=live('visits').sort((a,b)=>a.date<b.date?1:-1),r=l.map(v=>+v.rating).filter(Boolean);
 $('hsum').textContent=l.length?`${l.length} ${l.length===1?'outing':'outings'}${r.length?`, average rating ${one(r.reduce((a,b)=>a+b)/r.length)}`:''}.`:'Nothing yet. Tap Mark done on any place or event, and it shows up here with its date, rating and notes.';
 $('hist').innerHTML=l.map(v=>{const p=find(v.place);return `<div class="hr"><b class="sc">${v.rating?esc(v.rating):'–'}</b><div><h3>${esc(p?.n||v.n)}</h3><p class="meta">${esc(nice(v.date))}${p?', '+esc(p.town):''}</p>${v.note?`<p>${esc(v.note)}</p>`:''}</div><button data-edit="${esc(v.id)}">Edit</button></div>`}).join('')}
// ---- mark done
let cur=null;
$('dr').innerHTML=Array.from({length:10},(_,i)=>`<label><input type="radio" name="rate" id="r-${i+1}" value="${i+1}"><span>${i+1}</span></label>`).join('');
function openDone(place,id){const v=id?store.data.visits[id]:null,p=find(place);cur={place,id,n:p?.n||v?.n||'',t:p?.t||(p?'event':v?.t||'')};
 $('dt').textContent=cur.n;$('dd-date').max=iso(new Date());$('dd-date').value=v?.date||iso(new Date());$('dd-note').value=v?.note||'';
 for(const x of document.querySelectorAll('[name=rate]'))x.checked=v?.rating===+x.value;
 $('dd-del').hidden=!id;$('dd-del').textContent='Delete';delete $('dd-del').dataset.sure;$('dd-err').textContent='';$('dd').showModal()}
$('dd-form').addEventListener('submit',async e=>{e.preventDefault();const c=cur,id=c.id||crypto.randomUUID(),rating=+document.querySelector('[name=rate]:checked')?.value||null;
 try{const w=store.put('visits',id,{place:c.place,n:c.n,t:c.t,date:$('dd-date').value,rating,note:$('dd-note').value.trim()});$('dd').close();await w;if(plan[c.place]){delete plan[c.place];keep();draw()}}catch{fail()}});
const fail=()=>{say('That change did not save. Try it again.');$('msg').scrollIntoView({block:'center'})};
$('dd-x').addEventListener('click',()=>$('dd').close());
$('dd-clr').addEventListener('click',()=>{for(const x of document.querySelectorAll('[name=rate]'))x.checked=false});
$('dd-del').addEventListener('click',async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}$('dd').close();try{await store.put('visits',cur.id,{deleted:true})}catch{fail()}});
// ---- Wanderlog prompt: picks stay in this browser
let plan=ls.get('lg-plan')||{};const keep=()=>ls.set('lg-plan',plan);
const tkey=()=>road?'lg-trip-'+road:'lg-trip',tname=()=>trip()?trip().n+' trip':'Granite Falls local guide',setTrip=()=>{$('w-trip').value=ls.get(tkey())||tname()};
const evDate=x=>x.when&&x.st==='ok'?(x.s>=today?x.s:x.end>=today?today:''):'';
function wander(){const ids=Object.keys(plan).filter(find);
 $('bar').hidden=!ids.length;$('barn').textContent=`${ids.length} picked for Wanderlog`;
 $('w-none').hidden=!!ids.length;$('w-out').hidden=!ids.length;
 const a=document.activeElement;if(!a?.matches?.('#w-list input'))$('w-list').innerHTML=ids.map(i=>`<div class="wr"><h3>${esc(find(i).n)}</h3><label>Date<input type="date" data-wd="${esc(i)}" id="wd-${esc(i)}" value="${esc(plan[i].date)}" min="${today}"></label><label>Start time<input type="time" data-wt="${esc(i)}" id="wt-${esc(i)}" value="${esc(plan[i].time)}"></label><button data-plan="${esc(i)}">Remove</button></div>`).join('');
 text(ids)}
function text(ids=Object.keys(plan).filter(find)){const name=$('w-trip').value.trim()||tname();
 $('w-text').textContent=`Add ${ids.length===1?'this activity':`these ${ids.length} activities`} to my Wanderlog trip "${name}". It is ${trip()?'a road trip from':'an ongoing local guide for the'} Granite Falls, Washington${trip()?'':' area'}, so keep everything that is already in it. All times are Pacific.

How to do it
1. Use the Wanderlog tools you have, or open wanderlog.com in my browser, where I am signed in. If you can reach neither, tell me and stop.
2. Open the trip. If no trip has that name, ask me which one to use before you create anything.
3. Before you add anything, confirm the date and time of every activity with me. Show one table: activity, matched place and address, date, start time, and whether it is open then according to its official site. Where I left the date or time open, suggest one and say why. Point out clashes and tight drives. Then wait for my yes, and use any corrections I give.
4. After I confirm, add each activity to its confirmed date with its start time, and paste in its note and link. Pick the exact place match, not a similar name.
5. If a date is outside the trip's dates, ask me whether to extend the trip or save the place to a list with no date.
6. Skip anything already in the trip on that date. Do not delete or move anything else.
7. Finish by listing what you added with its date and time, what you skipped, and anything that needs a booking.

Activities
${ids.map((i,n)=>{const p=find(i),w=plan[i],ev=!p.t;return `${n+1}. ${p.n} (${ev?'Event':T[p.t]||'Place'}, ${p.town||'town unknown'}${ev||/, BC$/.test(p.town)?'':', WA'})
   Date: ${w.date?nice(w.date):'open, suggest one and ask me'}
   Start time: ${w.time?new Date('2000-01-01T'+w.time).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}):'open, suggest one and ask me'}${ev?`\n   Event dates: ${p.when}${p.st==='ok'?'':' (not confirmed, check first)'}`:''}
   Note: ${[ev?p.what:p.why,ev?p.plan:p.do,p.know,mark(i).note].filter(Boolean).join(' ')}${p.d?`\n   Drive: about ${p.d} minutes from Granite Falls (estimate)`:''}${/^https:\/\//.test(p.src||'')?`\n   Link: ${p.src}`:''}`}).join('\n')}`}
$('w-trip').addEventListener('input',()=>{ls.set(tkey(),$('w-trip').value);text()});
$('w-list').addEventListener('input',e=>{const s=e.target.dataset,i=s.wd||s.wt;if(!i)return;plan[i][s.wd?'date':'time']=e.target.value;keep();text()});
$('w-clear').addEventListener('click',()=>{plan={};keep();draw()});
// ---- events
for(const i of['f-type','f-drive','f-len','f-stat','f-rate','f-sort'])$(i).addEventListener('change',draw);$('q').addEventListener('input',draw);
const setNow=v=>{nowOnly=v;$('f-now').classList.toggle('on',v);$('f-now').setAttribute('aria-pressed',v)},setNew=v=>{newOnly=v;$('f-new').classList.toggle('on',v);$('f-new').setAttribute('aria-pressed',v)};
$('f-new').addEventListener('click',()=>{setNew(!newOnly);draw()});$('f-now').addEventListener('click',()=>{setNow(!nowOnly);draw()});
const clear=()=>{for(const i of['f-type','f-drive','f-len','f-stat','f-rate','f-sort','q'])$(i).value='';setNow(false);setNew(false);draw()};$('reset').addEventListener('click',clear);
$('picks').addEventListener('click',e=>{const a=e.target.closest('[data-go]');if(a&&a.dataset.go&&!$('p-'+a.dataset.go))clear()});
const go=id=>{road=R.some(r=>r.id===id)?id:'';ls.set('lg-road',road);setTrip();top();clear()};
$('roads').addEventListener('click',e=>{const b=e.target.closest('[data-road]');if(!b)return;go(b.dataset.road);$('rd-'+road).focus({preventScroll:true})});
document.addEventListener('change',e=>{const s=e.target.dataset;if(!store.ready||!(s.s||s.n))return;const id=s.s||s.n,m=mark(id);store.put('marks',id,{status:s.s?e.target.value:m.status||'',note:s.n?e.target.value.trim():m.note||''}).catch(fail)});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const s=b.dataset;
 if(s.done)return openDone(s.done);
 if(s.edit&&store.data.visits[s.edit])return openDone(store.data.visits[s.edit].place,s.edit);
 if(s.plan){const x=find(s.plan);if(plan[s.plan])delete plan[s.plan];else plan[s.plan]={date:evDate(x),time:''};keep();const id=b.id;draw();if(id)$(id)?.focus({preventScroll:true});return}
 if(s.x&&store.ready){if(!s.sure){s.sure=1;b.textContent='Tap again to remove';return}store.put('added',s.x,{deleted:true}).catch(fail)}
 if(s.copy){const el=$(s.copy),was=b.textContent;navigator.clipboard.writeText(el.textContent).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent=was,2000)},()=>b.textContent='Select the text to copy')}});
$('af').addEventListener('submit',async e=>{e.preventDefault();if(!store.ready){say('Saving is not available in this view.');$('msg').scrollIntoView({block:'center'});return}
 const id='u-'+crypto.randomUUID();try{await store.put('added',id,{n:$('a-name').value.trim(),town:$('a-town').value.trim(),t:$('a-type').value,d:+$('a-min').value||0,why:$('a-why').value.trim(),do:$('a-do').value.trim()});$('af').reset();go('');say('Added to your guide.');$('p-'+id)?.scrollIntoView()}catch{fail()}});
$('sy-form').addEventListener('submit',async e=>{e.preventDefault();$('sy-err').textContent='Connecting…';try{await store.connect($('gh-token').value);$('gh-token').value='';$('sy-err').textContent=''}catch(x){$('sy-err').textContent=x.message}});
$('sy-now').addEventListener('click',()=>store.sync());$('sy-x').addEventListener('click',()=>store.disconnect());
Promise.all(['places','events','picks','trips'].map(f=>fetch(f+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}))).then(([a,b,c,d])=>{P=a;E=b;K=c;R=d;if(!trip())road='';loaded=true;setTrip();top();draw();sync();if(/^#[pe]-/.test(location.hash))$(location.hash.slice(1))?.scrollIntoView();store.start()}).catch(()=>$('count').textContent='The guide could not load. Reload the page.');
}
