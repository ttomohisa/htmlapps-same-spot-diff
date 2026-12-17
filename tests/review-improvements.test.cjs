const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,html}=require('./runtime-harness.cjs');
const corners=[{x:.12,y:.16},{x:.87,y:.16},{x:.87,y:.82},{x:.12,y:.82}];
test('manual registration validates distinct, well-distributed pairs and rejects crossing or mirrored mappings',()=>{
 const v=fixture().api.manualPointSetsValid;
 assert.equal(v(corners,corners),true);
 assert.equal(v(corners,corners.slice(0,3)),false);
 assert.equal(v(corners,[corners[0],corners[0],corners[2],corners[3]]),false);
 assert.equal(v(corners,corners.map(p=>({x:p.x,y:p.x}))),false);
 assert.equal(v(corners,[corners[0],corners[2],corners[1],corners[3]]),false);
 assert.equal(v(corners,corners.map(p=>({x:1-p.x,y:p.y}))),false);
});
test('After preserves ignores only when opted in; replacing Before always clears them',async()=>{
 const f=fixture();f.result();f.api.state.ignoredRegions=[{x:.1,y:.2,width:.1,height:.2}];
 f.get('keepIgnores').checked=true;
 let p=f.api.setSource('compare',f.file('next.png'));f.decodes.at(-1).resolve(f.drawable('next'));assert.equal(await p,true);
 assert.equal(f.api.state.ignoredRegions.length,1);assert.equal(f.api.state.result,null);assert.equal(f.get('keepIgnores').checked,false);
 f.get('keepIgnores').checked=true;
 p=f.api.setSource('reference',f.file('new-reference.png'));f.decodes.at(-1).resolve(f.drawable('new-reference'));assert.equal(await p,true);
 assert.equal(f.api.state.ignoredRegions.length,0);assert.equal(f.get('keepIgnores').checked,false);
});
test('on-image divider is keyboard accessible and canvas never caps a single axis',async()=>{
 const f=fixture();f.result([],1800,450);f.api.setView('slider');
 assert.equal(f.get('splitHandle').getAttribute('aria-valuenow'),'50');
 await f.get('splitHandle').emit('keydown',{key:'ArrowRight'});assert.equal(f.get('splitHandle').getAttribute('aria-valuenow'),'52');
 await f.get('splitHandle').emit('keydown',{key:'Home'});assert.equal(f.get('splitHandle').getAttribute('aria-valuenow'),'0');
 await f.get('splitHandle').emit('keydown',{key:'End'});assert.equal(f.get('splitHandle').getAttribute('aria-valuenow'),'100');
 assert.doesNotMatch(html,/id="sliderRange"/);
 assert.doesNotMatch(html,/#resultCanvas\s*\{[^}]*max-height/);
});
