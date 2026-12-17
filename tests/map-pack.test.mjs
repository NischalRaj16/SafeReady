import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {server} from '../server.mjs';
import {MAX_TILES,tilesForArea,tilesForTaiwanOverview,tileIntersectsTaiwan} from '../dist/map-pack.mjs';

test('Taiwan and local offline plans stay bounded and cover the chosen location',()=>{
  for(const [lon,lat] of [[121.565,25.033],[121.6,23.98],[120.99,23.47]]){
    const tiles=tilesForArea(lon,lat,20);
    assert.ok(tiles.length>100&&tiles.length<=MAX_TILES);
    assert.ok(tiles.every(([z,x,y])=>z>=6&&z<=14&&tileIntersectsTaiwan(z,x,y)));
  }
  const overview=tilesForTaiwanOverview();
  assert.ok(overview.length>100&&overview.length<MAX_TILES);
  assert.ok(overview.every(([z,x,y])=>z>=6&&z<=10&&tileIntersectsTaiwan(z,x,y)));
  assert.throws(()=>tilesForArea(139.7,35.7,10));
  assert.throws(()=>tilesForArea(121.5,25,100));
});

test('map tile endpoint rejects invalid tiles and methods without fetching upstream',async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  try{
    const base='http://127.0.0.1:'+server.address().port;
    assert.equal((await fetch(base+'/api/map/tiles/14/0/0.pbf')).status,404);
    assert.equal((await fetch(base+'/api/map/tiles/15/13500/6500.pbf')).status,404);
    assert.equal((await fetch(base+'/api/map/tiles/6/53/27.pbf',{method:'POST'})).status,405);
    assert.equal((await fetch(base+'/maps.mjs')).status,200);
    assert.equal((await fetch(base+'/vendor/maplibre/maplibre-gl-worker.mjs')).status,200);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
