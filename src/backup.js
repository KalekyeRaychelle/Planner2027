import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
const photoIds=docs=>[...new Set(docs.filter(d=>/^[ib]_/.test(d.id)).map(d=>d.data.a))];
export async function makeZip(docs,getBytes){const files={'data.json':strToU8(JSON.stringify({app:'planner2027',version:1,docs}))};
  for(const a of photoIds(docs))files['photos/'+encodeURIComponent(a)]=[await getBytes(a),{level:0}];
  return zipSync(files)}
const valid=docs=>Array.isArray(docs)&&docs.every(d=>typeof d?.id==='string'&&d.data&&typeof d.data==='object');
export function readBackup(bytes,name){
  if(name.endsWith('.txt')){const part=strFromU8(bytes).split('--- Full data ---')[1];
    const docs=(part||'').trim().split('\n').filter(Boolean).map(l=>{const{id,...data}=JSON.parse(l);return{id,data}});
    if(!docs.length||!valid(docs))throw Error('This is not a planner backup');return{docs,photos:{},merge:true}}
  const files=unzipSync(bytes),json=files['data.json']&&JSON.parse(strFromU8(files['data.json']));
  if(json?.app!=='planner2027'||!valid(json.docs))throw Error('This is not a planner backup');
  const photos={};for(const a of photoIds(json.docs)){const f=files['photos/'+encodeURIComponent(a)];if(!f)throw Error('Backup is incomplete: a photo is missing');photos[a]=f}
  return{docs:json.docs,photos,merge:false}}
