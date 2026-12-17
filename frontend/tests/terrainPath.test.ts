import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodePassages,planTrail,type PassageGrid,type Waypoint} from '../src/terrainPath.ts';

function flat():PassageGrid{
  return {width:32,height:24,scale:1,left:0,top:0,cells:new Uint8Array(32*24).fill(3)};
}

function inspect(points:Waypoint[],check:(x:number,y:number)=>void){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    for(let j=0;j<=500;j++)check(a.x+(b.x-a.x)*j/500,a.y+(b.y-a.y)*j/500);
  }
}

test('a continuous wall forces the beam and sparks through the only opening',()=>{
  const grid=flat(),a={x:6.5,y:7.5},b={x:26.5,y:7.5};
  for(let y=0;y<24;y++)if(y!==15)grid.cells[y*32+16]=15;
  const path=planTrail(grid,a,b);
  assert.equal(path.kind,'detour');
  assert.equal(path.points[0],a);
  assert.equal(path.points.at(-1),b);
  let gate=false;
  inspect(path.points,(x,y)=>{
    if(Math.floor(x)===16){
      assert.equal(Math.floor(y),15);
      gate=true;
    }
  });
  assert.ok(gate);
  assert.equal(planTrail(grid,a,b,false,[0,0,32,14]).kind,'blocked');
  grid.cells[15*32+16]=15;
  assert.equal(planTrail(grid,a,b).kind,'blocked');
});

test('reject a blocked corner and a blocked arc even when its chord is clear',()=>{
  const grid=flat(),a={x:2.5,y:8.5},b={x:29.5,y:8.5};
  grid.cells[10*32+16]=15;
  const path=planTrail(grid,a,b);
  assert.ok(['direct','detour'].includes(path.kind));
  inspect(path.points,(x,y)=>assert.notEqual(grid.cells[Math.floor(y)*32+Math.floor(x)],15));
  grid.cells.fill(15);
  grid.cells[1*32+1]=grid.cells[2*32+2]=3;
  assert.equal(planTrail(grid,{x:1.5,y:1.5},{x:2.5,y:2.5}).kind,'blocked');
});

test('Saintsbridge is used to cross the ravine on the calibrated overworld sheet',()=>{
  const grid=decodePassages(readFileSync(new URL('../src/art/routes/overworld.bin',import.meta.url)));
  const path=planTrail(grid,{x:108.5,y:173.7},{x:110.9,y:173.7});
  assert.equal(path.kind,'detour');
  let crossed=false;
  inspect(path.points,(x,y)=>{
    if(Math.abs(x-109.3)<.04){
      crossed=true;
      assert.ok(y>175.1&&y<175.8);
    }
  });
  assert.ok(crossed);
});

test('truncated data, missing terrain, interiors, teleports and coincident sites stay distinct',()=>{
  const a={x:5,y:5},b={x:15,y:11};
  assert.throws(()=>decodePassages(new Uint8Array(12)));
  assert.equal(planTrail(undefined,a,b).kind,'loading');
  assert.equal(planTrail(null,a,b).kind,'bearing');
  assert.equal(planTrail(flat(),a,b,true).kind,'indoor');
  assert.equal(planTrail(flat(),a,b,false,undefined,'boss_ug_04_regal_ancestor_spirit').kind,'transition');
  assert.equal(planTrail(flat(),a,a).kind,'near');
});
