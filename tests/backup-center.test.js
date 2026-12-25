'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),backup=require('../backup-center');
function store(seed={}){const data=new Map(Object.entries(seed));return {get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.has(k)?data.get(k):null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),dump:()=>Object.fromEntries(data)}}
test('backup exports only allowlisted JSON data with version and checksum',()=>{const routines='{"daily":["map:0"],"weekly":[]}';const s=store({'abt-battle-journal-v1':'[{"id":"a"}]','unrelated-secret':'do-not-export'}),b=backup.createBundle(s,Date.parse('2026-01-01T00:00:00Z'));assert.equal(b.version,1);assert.equal(b.keys,1);assert.deepEqual(Object.keys(b.data),['abt-battle-journal-v1']);assert.ok(b.checksum)});
test('backup preview merges new records and preserves conflicting existing records',()=>{const s=store({'abt-battle-journal-v1':'[{"id":"a","score":10}]'}),b=backup.createBundle(store({'abt-battle-journal-v1':'[{"id":"a","score":99},{"id":"b","score":20}]'})),p=backup.inspectBundle(b,s);assert.equal(p.added,1);assert.equal(p.conflicts,1);assert.equal(p.items[0].changed,true)});
test('restore merges without overwriting existing records and is idempotent',()=>{const s=store({'abt-battle-journal-v1':'[{"id":"a","score":10}]'}),b=backup.createBundle(store({'abt-battle-journal-v1':'[{"id":"a","score":99},{"id":"b","score":20}]'}));const first=backup.restoreBundle(b,s),second=backup.restoreBundle(b,s),rows=JSON.parse(s.getItem('abt-battle-journal-v1'));assert.equal(first.added,1);assert.equal(first.conflicts,1);assert.equal(second.restored,0);assert.deepEqual(rows,[{id:'a',score:10},{id:'b',score:20}])});
test('backup rejects tampering, unknown keys, unsupported versions and malformed JSON',()=>{const b=backup.createBundle(store({'abt-battle-journal-v1':'[]'}));assert.throws(()=>backup.parseBundle({...b,created_at:'2027-01-01T00:00:00Z'}),/校验/);const bad={...b,data:{...b.data,'private-key':'x'}};bad.checksum=backup.checksum(JSON.stringify({format:bad.format,version:bad.version,created_at:bad.created_at,keys:bad.keys,data:bad.data}));assert.throws(()=>backup.parseBundle(bad),/未知数据项/);assert.throws(()=>backup.parseBundle('{'),/有效 JSON/)});
test('restore rolls back earlier writes if a later storage write fails',()=>{const data=new Map([['abt-battle-journal-v1','[]']]);let calls=0;const s={getItem:k=>data.has(k)?data.get(k):null,setItem(k,v){if(++calls===2)throw Error('quota');data.set(k,v)},removeItem:k=>data.delete(k)};const b=backup.createBundle(store({'abt-battle-journal-v1':'[{"id":"b"}]','abt-field-tests-v1':'[{"id":"x"}]'}));assert.throws(()=>backup.restoreBundle(b,s),/已尝试回滚/);assert.equal(data.get('abt-battle-journal-v1'),'[]')});
test('empty backup is valid and does not touch unrelated local data',()=>{const s=store({'unrelated':'x'}),b=backup.createBundle(s);assert.equal(b.keys,0);assert.equal(backup.restoreBundle(b,s).restored,0);assert.equal(s.getItem('unrelated'),'x')});

test('storage report counts local usage and registered data without mutating storage',()=>{const s=store({'abt-battle-journal-v1':'[{"id":"a"}]','abt-field-tests-v1':'{bad','unrelated-cache':'123456789'}),before=s.dump(),r=backup.storageReport(s);assert.equal(r.key_count,3);assert.equal(r.registered_key_count,2);assert.equal(r.malformed_registered_count,1);assert.equal(r.registered_bytes,s.getItem('abt-battle-journal-v1').length+s.getItem('abt-field-tests-v1').length);assert.equal(r.total_bytes,r.registered_bytes+'123456789'.length);assert.equal(r.largest[0].key,'abt-battle-journal-v1');assert.deepEqual(s.dump(),before);assert.match(r.policy,/不自动删除/);});
test('storage report warns at four megabytes and validates adapter',()=>{const s=store({'abt-vision-labels-v1':JSON.stringify('x'.repeat(4*1024*1024))}),r=backup.storageReport(s);assert.match(r.warning,/4 MB/);assert.throws(()=>backup.storageReport({getItem:()=>null}),/storage adapter/);});

test('backup allowlist includes daily and weekly operations checklist progress',()=>{const b=backup.createBundle(store({'abt-operations-routines-v1':'{"daily":["map:0"],"weekly":[]}'}));assert.deepEqual(b.data['abt-operations-routines-v1'],{daily:['map:0'],weekly:[]})});

test('backup includes the player-owned strategy knowledge library',()=>{const value=[{id:'s1',title:'TNT',level:'1-1',character:'A',weapon:'W',steps:[],source_url:'https://example.org',evidence_status:'unverified'}];const b=backup.createBundle(store({'abt-strategy-library-v1':JSON.stringify(value)}));assert.deepEqual(b.data['abt-strategy-library-v1'],value)});

test('backup includes all newly registered ABT intelligence and model governance datasets',()=>{const values={'abt-source-ledger-v1':[{id:'s',title:'source',url:'https://example.org',license_status:'unknown',usage_restrictions:'reference only'}],'abt-knowledge-records-v1':[{id:'k',topic:'levels',title:'note',claim:'observation',source_ids:[],game_version:'unknown',status:'needs_review'}],'abt-reward-decisions-v1':[{id:'r',offer:'offer',reward_value:1,time_seconds:10,choice:'skip',automation:false}],'abt-model-review-queue-v1':[{id:'q',image_id:'i',prediction:{kind:'enemy'},review_status:'pending',truth_eligible:false}],'abt-model-evaluation-history-v1':[{id:'e',model_version:'m',dataset_version:'d',precision:1,recall:1,f1:1}]};const bundle=backup.createBundle(store(Object.fromEntries(Object.entries(values).map(([k,v])=>[k,JSON.stringify(v)]))));for(const key of Object.keys(values))assert.deepEqual(bundle.data[key],values[key])});



test('storage report bounds top-five selection and preserves all counters',()=>{const data=new Map(Array.from({length:1200},(_,i)=>['other-'+i,'x'.repeat(i%31)]));data.set('abt-battle-journal-v1','{broken'+ 'x'.repeat(100));const storage={get length(){return data.size},key:i=>[...data.keys()][i]??null,getItem:k=>data.get(k)??null};const r=backup.storageReport(storage);assert.equal(r.key_count,1201);assert.equal(r.malformed_registered_count,1);assert.equal(r.largest.length,5);assert.ok(r.largest.every((x,i,a)=>i===0||a[i-1].bytes>=x.bytes));assert.equal(r.largest.some(x=>x.key==='abt-battle-journal-v1'),true);assert.equal(r.largest.find(x=>x.key==='abt-battle-journal-v1').json_valid,false)});

test('backup rejects oversized object bundles before preview or restore',()=>{const b=backup.createBundle(store({'abt-battle-journal-v1':'[]'}));const huge={...b,data:{...b.data,'abt-battle-journal-v1':'x'.repeat(backup.MAX_BYTES)}};huge.keys=1;huge.checksum=backup.checksum(JSON.stringify({format:huge.format,version:huge.version,created_at:huge.created_at,keys:huge.keys,data:huge.data}));assert.throws(()=>backup.parseBundle(huge),/超过10MB/)});
test('backup allowlist has unique keys',()=>assert.equal(new Set(backup.KEYS).size,backup.KEYS.length));

test('restore rolls back a storage write that mutates and then throws',()=>{const data=new Map([['abt-battle-journal-v1','[]']]);let fail=true;const storage={getItem:k=>data.has(k)?data.get(k):null,setItem(k,v){data.set(k,String(v));if(fail){fail=false;throw Error('post-write quota failure')}},removeItem:k=>data.delete(k)};const bundle=backup.createBundle(store({'abt-battle-journal-v1':'[{\"id\":\"new\"}]'}));assert.throws(()=>backup.restoreBundle(bundle,storage),/已尝试回滚/);assert.equal(data.get('abt-battle-journal-v1'),'[]')});
test('restore reports keys whose rollback also fails instead of claiming complete recovery',()=>{const data=new Map([['abt-battle-journal-v1','[]']]);const storage={getItem:k=>data.has(k)?data.get(k):null,setItem(k,v){data.set(k,String(v));throw Error('write failure')},removeItem:k=>data.delete(k)};const bundle=backup.createBundle(store({'abt-battle-journal-v1':'[{\"id\":\"new\"}]'}));assert.throws(()=>backup.restoreBundle(bundle,storage),/已尝试回滚但.*abt-battle-journal-v1/)});

test('backup rejects cycles, non-JSON values, accessors and excessive nesting before restore',()=>{
 const b=backup.createBundle(store({'abt-battle-journal-v1':'[]'}));
 const cycle={};cycle.self=cycle;assert.throws(()=>backup.parseBundle({...b,data:{...b.data,'abt-battle-journal-v1':cycle}}),/循环引用/);
 assert.throws(()=>backup.parseBundle({...b,data:{...b.data,'abt-battle-journal-v1':{value:NaN}}}),/非有限数字/);
 assert.throws(()=>backup.parseBundle({...b,unexpected:true}),/格式或版本/);
 const deep={};let cursor=deep;for(let i=0;i<45;i++){cursor.next={};cursor=cursor.next}
 assert.throws(()=>backup.parseBundle({...b,data:{...b.data,'abt-battle-journal-v1':deep}}),/过于复杂/);
 const accessor={};Object.defineProperty(accessor,'secret',{enumerable:true,get(){return 'x'}});
 assert.throws(()=>backup.parseBundle({...b,data:{...b.data,'abt-battle-journal-v1':accessor}}),/访问器/);
});
test('backup rejects sparse arrays and non-plain object instances',()=>{
 const b=backup.createBundle(store({'abt-battle-journal-v1':'[]'})),sparse=[];sparse.length=2;sparse[1]='x';
 assert.throws(()=>backup.parseBundle({...b,data:{...b.data,'abt-battle-journal-v1':sparse}}),/空项/);
 assert.throws(()=>backup.parseBundle({...b,data:{...b.data,'abt-battle-journal-v1':new Date()}}),/普通 JSON/);
});

test('backup accepts normal arrays with multi-digit indexes',()=>{
 const rows=Array.from({length:40},(_,i)=>({id:'r'+i,value:i}));
 const bundle=backup.createBundle(store({'abt-battle-journal-v1':JSON.stringify(rows)}));
 assert.equal(backup.parseBundle(bundle).data['abt-battle-journal-v1'].length,40);
});
