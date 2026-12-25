'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Decision=require('../autopilot-decision-adapter');

test('decision adapter reuses local character and weapon combination ranking',()=>{
 const result=Decision.analyze({
  characters:[
   {id:'bot-a',health_percent:90,tags:['air'],verified_samples:6,verified_success_rate:.8},
   {id:'bot-b',health_percent:60,tags:['ground'],verified_samples:1,verified_success_rate:.4}
  ],
  weapons:[
   {id:'weapon-air',effective_targets:['air'],verified_samples:6,verified_success_rate:.75},
   {id:'weapon-ground',effective_targets:['ground'],verified_samples:1,verified_success_rate:.5}
  ],
  context:{target:'air',required_tags:['air']}
 });
 assert.equal(result.decision_mode,'advisory_only');
 assert.equal(result.automatic_selection,false);
 assert.equal(result.team.loadouts[0].character,'bot-a');
 assert.equal(result.team.loadouts[0].weapon,'weapon-air');
 assert.equal(result.team.loadouts[0].evidence_status,'初步实测组合');
 assert.equal(result.inputs.loadout_count,4);
});

test('loadout ranking stays empty without both player-owned catalogs',()=>{
 const result=Decision.analyze({characters:[{id:'bot-a',health_percent:80}]});
 assert.deepEqual(result.team.loadouts,[]);
 assert.equal(result.inputs.weapon_count,0);
});
