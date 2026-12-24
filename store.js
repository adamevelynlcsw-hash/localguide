// Where statuses, visits and added places are kept. Same shape everywhere:
// {marks:{id:doc}, visits:{id:doc}, added:{id:doc}}; every doc has `at`, and the newest `at` wins.
// A removed doc stays as {deleted:true, at} so the removal reaches every copy.
//  - on claude.ai: the artifact's own database
//  - on the website: visits.json on the `data` branch of the site's public repo. Anyone can read it;
//    saving needs a GitHub token, entered once per device. A separate branch keeps saves from rebuilding the site.
const COLS=['marks','visits','added'],empty=()=>({marks:{},visits:{},added:{}});
const mergeData=(a,b)=>{const o=empty();for(const c of COLS)for(const src of[a?.[c]||{},b?.[c]||{}])for(const[k,v]of Object.entries(src))if(v&&(!o[c][k]||String(v.at||'')>String(o[c][k].at||'')))o[c][k]=v;return o};
const stable=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:1)):v,1);
const ls={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}},del(k){try{localStorage.removeItem(k)}catch{}}};

function artifactStore(changed){
 const s={kind:'artifact',data:empty(),ready:false,shared:true,note:''};let db;const chain={};
 s.start=async()=>{db=await window.claude.use('db');if(!db){s.note='Saving is not available in this view. Open the guide on claude.ai while signed in.';return changed()}
  const timer=setTimeout(()=>{s.note='Still connecting to your saved visits.';changed()},10000),seen={};
  const bad=()=>{clearTimeout(timer);s.ready=false;s.note='Your saved visits could not be reached. Reload to try again.';changed()};
  for(const c of COLS)db.collection(c).onSnapshot(q=>{s.data[c]=Object.fromEntries(q.docs.map(x=>[x.id,x.data()]));if(!q.metadata.fromCache){seen[c]=1;if(COLS.every(x=>seen[x])){clearTimeout(timer);if(!s.ready)s.note='';s.ready=true}}changed()},bad)};
 s.put=(c,id,doc)=>{const v={...doc,at:new Date().toISOString()},path=c+'/'+id;s.data[c]={...s.data[c],[id]:v};changed();
  return chain[path]=(chain[path]||Promise.resolve()).catch(()=>{}).then(()=>db.doc(path).set(v))};
 return s}

const REPO='adamevelynlcsw-hash/localguide',BRANCH='data';
function siteStore(changed){
 let gh=ls.get('lg-gh'),timer,running=null,again=false;
 const s={kind:'site',data:mergeData(gh&&ls.get('lg-data'),null),ready:!!gh,shared:!!gh,note:''};
 const api=async(path,opt={},token=gh.token)=>{const r=await fetch('https://api.github.com/repos/'+REPO+path,{cache:'no-store',...opt,headers:{accept:'application/vnd.github+json',authorization:'Bearer '+token,...opt.headers}});if(!r.ok)throw Object.assign(new Error('GitHub answered '+r.status),{status:r.status});return r.json()};
 const FILE='/contents/visits.json',dec=b=>new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g,'')),c=>c.charCodeAt(0))),enc=t=>{let o='';for(const b of new TextEncoder().encode(t))o+=String.fromCharCode(b);return btoa(o)};
 async function once(){for(let i=0;;i++){const f=await api(FILE+'?ref='+BRANCH),remote=JSON.parse(dec(f.content));
   s.data=mergeData(remote,s.data);ls.set('lg-data',s.data);
   if(stable(mergeData(remote,null))===stable(s.data))return;
   try{await api(FILE,{method:'PUT',body:JSON.stringify({message:'Update visits',branch:BRANCH,sha:f.sha,content:enc(stable(s.data)+'\n')})});return}catch(e){if(i>3||![409,422].includes(e.status))throw e}}}
 s.sync=()=>{if(!gh)return Promise.resolve();if(running){again=true;return running}
  s.note='Syncing…';changed();
  return running=once().then(()=>{s.note='Synced at '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'.'},e=>{s.note=e.status===401?'GitHub no longer accepts your token. Make a new one and connect again. Your changes are safe on this device.':e.status===403||e.status===404?'The token cannot write to the site’s repo. Check that it has Contents: read and write. Your changes are safe on this device.':'Not synced yet. Your changes are safe on this device and will sync when you are back online.'}).finally(()=>{running=null;changed();if(again){again=false;s.sync()}})};
 const read=()=>fetch(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/visits.json`).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(!gh){s.data=mergeData(d,null);changed()}}).catch(()=>{});
 s.start=async()=>{changed();addEventListener('online',()=>s.sync());document.addEventListener('visibilitychange',()=>document.hidden||s.sync());await(gh?s.sync():read())};
 s.put=async(c,id,doc)=>{s.data=mergeData(ls.get('lg-data'),s.data);s.data[c][id]={...doc,at:new Date().toISOString()};ls.set('lg-data',s.data);changed();clearTimeout(timer);timer=setTimeout(s.sync,700)};
 s.connect=async token=>{token=token.trim();let r;
  try{r=await api('',{},token)}catch(e){throw new Error(e.status===401?'GitHub did not accept that token.':e.status?'That token cannot see the site’s repo. Check its repository access.':'GitHub could not be reached. Try again.')}
  if(r.permissions&&!r.permissions.push)throw new Error('That account cannot save to the site’s repo.');
  gh={token};ls.set('lg-gh',gh);s.ready=s.shared=true;s.data=mergeData(ls.get('lg-data'),s.data);await s.sync()};
 s.disconnect=async()=>{await s.sync();if(!s.note.startsWith('Synced'))return;gh=null;ls.del('lg-gh');ls.del('lg-data');s.ready=s.shared=false;s.note='';changed();read()};
 return s}
const makeStore=changed=>typeof window.claude?.use==='function'?artifactStore(changed):siteStore(changed);
