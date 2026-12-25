const test=require('node:test'),assert=require('node:assert/strict');
const taxonomy=require('../vision-taxonomy');
const vision=require('../vision-evidence');
test('shared taxonomy exposes the full canonical gameplay annotation set',()=>{
 const ids=taxonomy.categories.map(x=>x.id);
 for(const id of ['player','enemy','shooter','projectile','danger','tnt','structure','wood','glass','stone','resource','transform','buddy','ui','obstacle','other'])assert.ok(ids.includes(id),id);
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(taxonomy.version,1);
});
test('taxonomy normalizes legacy aliases without changing unknown labels',()=>{
 assert.equal(taxonomy.normalize('Eggbot'),'enemy');
 assert.equal(taxonomy.normalize('bird'),'player');
 assert.equal(taxonomy.normalize('rock'),'stone');
 assert.equal(taxonomy.isKnown('metal'),true);
 assert.equal(taxonomy.isKnown('made-up'),false);
});
test('vision audit accepts every canonical taxonomy category',()=>{
 const marks=taxonomy.categories.map((x,i)=>({kind:x.id,x:.02+i*.06,y:.5}));
 const out=vision.auditMarks(marks);
 assert.equal(out.ready,true);
 assert.equal(out.issue_count,0);
 assert.equal(out.valid_count,taxonomy.categories.length);
});
