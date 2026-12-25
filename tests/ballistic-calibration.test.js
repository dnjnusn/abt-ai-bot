'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{evaluate}=require('../ballistic-calibration');
const sample=(x,source='measured')=>({character:'A',weapon:'W',source,predicted_x:.5,predicted_y:.5,observed_x:.5+x,observed_y:.5});
test('ballistic calibration separates measured and inferred points',()=>{const r=evaluate([sample(.01),sample(.02),sample(.03),sample(.9,'predicted')],{character:'A',weapon:'W'});assert.equal(r.measured_count,3);assert.equal(r.inferred_count,1);assert.ok(r.mean_residual<.03);assert.match(r.source_policy,/不混入/)});
test('insufficient or malformed measured samples cannot produce a calibration',()=>{assert.equal(evaluate([sample(.01),sample(.02)],{character:'A',weapon:'W'}).status,'insufficient');assert.equal(evaluate([sample(2),sample(.02),sample(.03)],{character:'A',weapon:'W'}).measured_count,2)});
test('high residuals are flagged and never pass advisory gate',()=>{const r=evaluate([sample(.2),sample(.3),sample(.25),sample(.22),sample(.28)],{character:'A',weapon:'W'});assert.equal(r.usable_for_advisory,false);assert.match(r.status,/误差偏高/)});

test('ballistic confidence interval uses the correct small-sample t critical value',()=>{const four=evaluate([sample(.01),sample(.02),sample(.03),sample(.04)],{character:'A',weapon:'W'});const five=evaluate([sample(.01),sample(.02),sample(.03),sample(.04),sample(.05)],{character:'A',weapon:'W'});assert.equal(four.critical_value_95,3.182);assert.equal(five.critical_value_95,2.776)});
test('invalid context does not allow mixed character or weapon calibration',()=>{const rows=[sample(.01),sample(.02),sample(.03),{...sample(.04),weapon:'other'},{...sample(.04),character:'other'}];const r=evaluate(rows,{character:'A',weapon:'W'});assert.equal(r.measured_count,3);assert.equal(r.valid,true)});

test('ballistic calibration reports RMSE, nearest-rank p90 and worst residual',()=>{const r=evaluate([sample(.01),sample(.02),sample(.03),sample(.04)],{character:'A',weapon:'W'});assert.equal(r.p90_residual,.04);assert.equal(r.max_residual,.04);assert.ok(r.rmse>r.mean_residual);assert.ok(r.rmse<.03)});

test('ballistic calibration rejects oversized sample sets before filtering',()=>{assert.throws(()=>evaluate(Array(12001).fill(sample(.01)),{character:'A',weapon:'W'}),/12000/)});
