import test from 'node:test';
import assert from 'node:assert/strict';
import {getPosition,locationError,taiwanPosition} from '../dist/location.mjs';

test('location errors explain permission and timeout while preserving manual selection',()=>{
  assert.match(locationError({code:1}),/permission was denied/i);
  assert.match(locationError({code:3}),/timed out/i);
  assert.match(locationError({code:'outside'}),/outside Taiwan/i);
  assert.match(locationError({code:1},'zh'),/權限遭拒/);
});

test('Taiwan bounds accept a local fix and reject a foreign fix',()=>{
  assert.equal(taiwanPosition({coords:{latitude:25.03,longitude:121.56}}),true);
  assert.equal(taiwanPosition({coords:{latitude:35,longitude:139}}),false);
});

test('desktop geolocation requests a cached, lower accuracy fix with a longer timeout',async()=>{
  const original=globalThis.navigator;
  let options;
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{geolocation:{getCurrentPosition(success,_failure,value){options=value;success({coords:{latitude:25,longitude:121}});}}}});
  try {assert.equal((await getPosition()).coords.latitude,25);assert.equal(options.enableHighAccuracy,false);assert.equal(options.timeout,20000);}
  finally {Object.defineProperty(globalThis,'navigator',{configurable:true,value:original});}
});
