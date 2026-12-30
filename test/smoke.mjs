import {JSDOM} from 'jsdom';import assert from 'node:assert';
const dom=new JSDOM('<div id="app"><p></p></div><div id="status"></div>',{url:'http://localhost/'});
for(const k of['window','document','location','innerWidth','scrollY'])globalThis[k]=dom.window[k];
globalThis.addEventListener=dom.window.addEventListener.bind(dom.window);globalThis.scrollTo=()=>{};
const store=new Map();const{start}=await import('../src/app.js');
start({url:a=>a,assets:{},col:{doc:id=>({set:async d=>store.set(id,d),delete:async()=>store.delete(id)}),onSnapshot:cb=>cb({metadata:{},docs:[]})}});
const go=h=>{location.hash=h;dom.window.dispatchEvent(new dom.window.HashChangeEvent('hashchange'))};
for(const h of['start','motto','forward','goals','year','mental','mental-goals','birthday','months-0','jar','letter','favourites','firsts']){go(h);assert(document.querySelector('.land,main'),h)}
go('goals');const i=document.querySelector('[data-add]');i.value='Test goal';i.nextElementSibling.click();
await new Promise(r=>setTimeout(r,20));assert([...store.values()].some(d=>d.v==='Test goal'));
const{makeZip,readBackup}=await import('../src/backup.js');
const docs=[{id:'i_1',data:{a:'u/x.jpg',c:'cap',z:'L'}},{id:'motto',data:{v:'m'}}];
const out=readBackup(await makeZip(docs,async()=>new Uint8Array([1,2,3])),'b.zip');
assert.deepStrictEqual(out.docs,docs);assert.equal(out.photos['u/x.jpg'].length,3);
assert.throws(()=>readBackup(new Uint8Array([1,2]),'bad.zip'));
console.log('smoke tests passed');process.exit(0);
