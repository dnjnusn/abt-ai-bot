'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ops=require('../game-operations');
const html=fs.readFileSync(require.resolve('../game-manager.html'),'utf8');
test('game manager inline JavaScript parses without browser execution',()=>{
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
 assert.ok(scripts.length>0,'inline application script exists');
 for(const source of scripts)new Function(source);
});
test('every supported game-operation screen is selectable in the manager',()=>{
 const select=html.match(/<select id="screen">([\s\S]*?)<\/select>/)?.[1]||'';
 const values=[...select.matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]);
 for(const key of Object.keys(ops.screens).filter(x=>x!=='unknown'))assert.ok(values.includes(key),'missing screen option: '+key);
});
test('every game area playbook has a matching manager selector option',()=>{
 const select=html.match(/<select id="levelArea">([\s\S]*?)<\/select>/)?.[1]||'';
 const values=[...select.matchAll(/<option value="([^"]+)"/g)].map(x=>x[1]);
 for(const key of Object.keys(ops.areas))assert.ok(values.includes(key),'missing area option: '+key);
});
test('manager keeps explicit manual execution boundary visible',()=>{
 assert.match(html,/不会自动点击游戏、购买物品或启动广告/);
 assert.match(html,/不能读取另一个 App 的实时画面或向游戏注入触摸/);
});

test('mission candidate and bot JSON are included in save and restore paths',()=>{
 assert.match(html,/missionCandidates:readArray\('missionCandidates'\)/);
 assert.match(html,/missionBots:readArray\('missionBots'\)/);
 assert.match(html,/missionCandidates:'missionCandidates',missionBots:'missionBots'/);
 assert.match(html,/e\.value=JSON\.stringify\(s\[k\],null,2\)/);
});

test('Game Manager provides versioned settings backup and guarded restore',()=>{assert.match(html,/id="exportState"/);assert.match(html,/id="stateBackupFile"/);assert.match(html,/id="importState"/);assert.match(html,/schema_version:1/);assert.match(html,/validateFile\(file,\{maxBytes:1024\*1024,extensions:\['json'\]\}\)/);assert.match(html,/parseJson\(await file\.text\(\),\{maxBytes:1024\*1024\}\)/);assert.match(html,/abt-game-ops-state-backup/);assert.match(html,/恢复备份将替换当前保存的游戏运营配置/);assert.match(html,/当前配置未被覆盖/)});
test('Game Manager restore validates screen, inventory and mission collections before replacing state',()=>{assert.match(html,/window\.ABTGameOperations\.screens\[s\.screen\]/);assert.match(html,/Array\.isArray\(s\.missionCandidates\)/);assert.match(html,/Array\.isArray\(s\.missionBots\)/);assert.match(html,/location\.reload\(\)/)});

test('Game Manager exposes character roster JSON and persists it in save and restore paths',()=>{assert.match(html,/id="characterRoster"/);assert.match(html,/characterRoster:readArray\('characterRoster'\)/);assert.match(html,/characterRoster:'characterRoster'/);assert.match(html,/id==='characterRoster'/)});

test('Game Manager validates numeric fields and refuses malformed JSON arrays instead of silently replacing them',()=>{assert.match(html,/ABTDataContracts\.validateForm/);assert.match(html,/function readArray\(id\).*parseJson/s);assert.match(html,/必须是 JSON 数组/)});
