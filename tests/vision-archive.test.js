'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),api=require('../vision-archive');
function memory(){const m=new Map();return {getAll:async()=>[...m.values()],get:async id=>m.get(id),put:async x=>m.set(x.id,x),delete:async id=>m.delete(id)}}
const frame=(id='f1',size=4)=>({id,name:id+'.png',type:'image/png',width:2,height:2,blob:new Blob([new Uint8Array(size)],{type:'image/png'})});
test('IndexedDB archive validates frame types and per-image size',()=>{assert.equal(api.validFrame(frame()),true);assert.equal(api.validFrame({...frame(),type:'text/plain'}),false);assert.equal(api.validFrame({...frame(),blob:new Blob([new Uint8Array(api.MAX_FRAME+1)])}),false)});
test('local archive saves, lists, reads and removes original image blobs',async()=>{const a=api.createArchive(memory());await a.save(frame());assert.equal((await a.list())[0].bytes,4);assert.equal((await a.get('f1')).blob.size,4);await a.remove('f1');assert.equal((await a.list()).length,0)});
test('export and import preserve image bytes and metadata idempotently',async()=>{const a=api.createArchive(memory());await a.save(frame('same',8));const backup=await a.exportAll(),b=api.createArchive(memory());assert.equal((await b.importAll(backup)).imported,1);assert.equal((await b.get('same')).blob.size,8);assert.deepEqual(await b.importAll(backup),{imported:0,skipped:1})});
test('archive rejects malformed backups and does not write partial over-capacity imports',async()=>{const a=api.createArchive(memory());await assert.rejects(a.importAll({format:'wrong',version:1,frames:[]}));const tooLarge=[];tooLarge.length=api.MAX_FRAME+1;const huge={format:'abt-vision-archive',version:1,frames:[{id:'x',name:'x.png',type:'image/png',bytes:tooLarge}]};await assert.rejects(a.importAll(huge));assert.equal((await a.list()).length,0)});

test('restore rolls back earlier writes when a later IndexedDB write fails',async()=>{const base=memory();let calls=0;const failing={...base,put:async x=>{calls++;if(calls===2)throw new Error('quota');return base.put(x)}};const a=api.createArchive(failing),bundle={format:'abt-vision-archive',version:1,frames:['a','b'].map(id=>({id,name:id+'.png',type:'image/png',bytes:[1,2]}))};await assert.rejects(a.importAll(bundle),/已尝试回滚/);assert.equal((await base.getAll()).length,0)});

test('archive accepts only safe raster image types and validates imported byte arrays before writes',async()=>{assert.equal(api.validFrame({...frame(),type:'image/svg+xml'}),false);const a=api.createArchive(memory());for(const bytes of [[-1],[256],[1.5],[NaN]])await assert.rejects(a.importAll({format:'abt-vision-archive',version:1,frames:[{id:'bad-'+String(bytes[0]),name:'x.png',type:'image/png',bytes}]}),/二进制/);assert.equal((await a.list()).length,0)});
test('archive import rejects malformed metadata and oversized identifiers before storing',async()=>{const a=api.createArchive(memory());await assert.rejects(a.importAll({format:'abt-vision-archive',version:1,frames:[{id:'x'.repeat(121),name:'x.png',type:'image/png',bytes:[1]}]}),/记录无效/);await assert.rejects(a.importAll({format:'abt-vision-archive',version:1,frames:[{id:'x',name:'x.svg',type:'image/svg+xml',bytes:[1]}]}),/记录无效/);assert.equal((await a.list()).length,0)});

test('archive import rolls back a write that mutates and then throws',async()=>{const base=memory();let fail=true;const store={...base,put:async x=>{await base.put(x);if(fail){fail=false;throw Error('post-write failure')}}};const archive=api.createArchive(store),bundle={format:'abt-vision-archive',version:1,frames:[{id:'partial',name:'partial.png',type:'image/png',bytes:[1,2,3]}]};await assert.rejects(archive.importAll(bundle),/已尝试回滚/);assert.equal(await base.get('partial'),undefined)});
test('archive import reports rollback failures for data that could not be restored',async()=>{const base=memory();const store={...base,put:async x=>{await base.put(x);throw Error('write failure')},delete:async()=>{throw Error('rollback failure')}};const archive=api.createArchive(store),bundle={format:'abt-vision-archive',version:1,frames:[{id:'partial',name:'partial.png',type:'image/png',bytes:[1,2,3]}]};await assert.rejects(archive.importAll(bundle),/已尝试回滚但回滚失败项：partial/)});

test('concurrent archive saves serialize count checks and never exceed 500 frames',async()=>{const archive=api.createArchive(memory());const results=await Promise.allSettled(Array.from({length:501},(_,i)=>archive.save(frame('f'+i,1))));assert.equal(results.filter(x=>x.status==='fulfilled').length,500);assert.equal(results.filter(x=>x.status==='rejected').length,1);assert.equal((await archive.list()).length,500)});
test('archive restore checks combined existing and imported frame count before writing',async()=>{const store=memory();for(let i=0;i<500;i++)await store.put(frame('old'+i,1));const archive=api.createArchive(store);await assert.rejects(archive.importAll({format:'abt-vision-archive',version:1,frames:[{id:'new',name:'new.png',type:'image/png',bytes:[1]}]}),/500张/);assert.equal((await store.getAll()).length,500)});

test('archive validates image dimensions and capture timestamps when provided',()=>{
 assert.equal(api.validFrame({...frame(),width:12001,height:2}),false);const partial=frame();delete partial.height;assert.equal(api.validFrame({...partial,width:100}),false);
 assert.equal(api.validFrame({...frame(),width:10000,height:5000}),false);
 assert.equal(api.validFrame({...frame(),created_at:'not-a-date'}),false);
 assert.equal(api.validFrame({...frame(),width:100,height:100,created_at:'2026-01-01T00:00:00Z'}),true);
});
test('archive rejects duplicate IDs inside one import bundle before writing',async()=>{
 const store=memory(),archive=api.createArchive(store),row={id:'dup',name:'dup.png',type:'image/png',bytes:[1,2]};
 await assert.rejects(archive.importAll({format:'abt-vision-archive',version:1,frames:[row,{...row,bytes:[3]}]}),/重复 ID/);
 assert.equal((await store.getAll()).length,0);
});
test('archive skips an existing ID only after validating the incoming record',async()=>{
 const store=memory(),archive=api.createArchive(store);await archive.save(frame('existing',3));
 await assert.rejects(archive.importAll({format:'abt-vision-archive',version:1,frames:[{id:'existing',name:'x.png',type:'image/png',bytes:[999]}]}),/二进制/);
 assert.equal((await archive.get('existing')).blob.size,3);
});
test('archive rejects invalid imported dimensions and timestamps before writes',async()=>{
 const store=memory(),archive=api.createArchive(store);
 for(const row of [{id:'bad-size',name:'x.png',type:'image/png',width:12001,bytes:[1]},{id:'bad-time',name:'x.png',type:'image/png',created_at:'invalid',bytes:[1]}])await assert.rejects(archive.importAll({format:'abt-vision-archive',version:1,frames:[row]}),/记录无效/);
 assert.equal((await store.getAll()).length,0);
});
