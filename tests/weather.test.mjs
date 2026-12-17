import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {server} from '../server.mjs';
import {validTaiwanPoint,parseWeather} from '../weather.mjs';

test('weather accepts Taiwan points and rejects malformed provider data',()=>{
  assert.equal(validTaiwanPoint(23.5,121),true);assert.equal(validTaiwanPoint(35,139),false);
  assert.deepEqual(parseWeather({current:{time:'2026-12-09T12:00',temperature_2m:20,wind_speed_10m:12,precipitation:0,weather_code:3}}),{time:'2026-12-09T12:00',temperatureC:20,windKmh:12,precipitationMm:0,weatherCode:3,source:'Open-Meteo model data'});
  assert.throws(()=>parseWeather({current:{temperature_2m:'20'}}));
});
test('weather endpoint rejects outside Taiwan and unsupported methods',async()=>{
  server.listen(0,'127.0.0.1');await once(server,'listening');
  try{const base='http://127.0.0.1:'+server.address().port;
    assert.equal((await fetch(base+'/api/weather?lat=35&lon=139')).status,400);
    assert.equal((await fetch(base+'/api/weather?lat=23&lon=121',{method:'POST'})).status,405);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
