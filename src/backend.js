import {makeZip,readBackup} from './backup.js';
const ok=({data,error})=>{if(error)throw error;return data};
export function createBackend(sb,userId){
  const table=()=>sb.from('planner_docs'),bucket=sb.storage.from('photos'),cache=new Map();
  async function all(){const rows=[];for(let i=0;;i+=1000){const page=ok(await table().select('id,data').order('id').range(i,i+999));rows.push(...page);if(page.length<1000)return rows}}
  const blob=async a=>ok(await bucket.download(a));
  const preload=rows=>Promise.all(rows.filter(r=>r.data.a&&!cache.has(r.data.a)).map(async r=>{try{cache.set(r.data.a,URL.createObjectURL(await blob(r.data.a)))}catch{}}));
  async function upload(file){const path=`${userId}/${crypto.randomUUID()}.jpg`;ok(await bucket.upload(path,file,{contentType:'image/jpeg'}));cache.set(path,URL.createObjectURL(file));return{id:path}}
  let listener;
  async function refresh(onError){try{const rows=await all();await preload(rows);listener({metadata:{fromCache:false},docs:rows.map(r=>({id:r.id,data:()=>r.data}))})}catch(e){onError?.(e)}}
  return{
    url:a=>cache.get(a)||'',
    col:{doc:id=>({set:async data=>ok(await table().upsert({user_id:userId,id,data})),delete:async()=>ok(await table().delete().eq('id',id))}),
      onSnapshot(cb,onError){listener=cb;refresh(onError);const again=()=>{if(!document.hidden)refresh()};document.addEventListener('visibilitychange',again);addEventListener('online',again)}},
    assets:{upload,delete:async a=>ok(await bucket.remove([a]))},
    async backup(){const zip=await makeZip(await all(),async a=>new Uint8Array(await(await blob(a)).arrayBuffer()));
      const link=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob([zip],{type:'application/zip'})),download:`planner-2027-${new Date().toISOString().slice(0,10)}.zip`});link.click()},
    async restore(file){const{docs,photos,merge}=readBackup(new Uint8Array(await file.arrayBuffer()),file.name);
      const old=(await all()).map(r=>r.data.a).filter(Boolean),added=[],map={};
      try{for(const[a,bytes]of Object.entries(photos)){map[a]=(await upload(new Blob([bytes],{type:'image/jpeg'}))).id;added.push(map[a])}
        const rows=docs.map(d=>d.data.a?{id:d.id,data:{...d.data,a:map[d.data.a]}}:d);
        ok(await sb.rpc('restore_planner',{docs:rows,replace:!merge}))}
      catch(e){if(added.length)await bucket.remove(added);throw e}
      if(!merge&&old.length)await bucket.remove(old);
      location.reload()},
    async signOut(){ok(await sb.auth.signOut());location.reload()}}}
