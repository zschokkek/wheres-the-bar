import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {distanceMeters,scoreForDistance,pickBars,ROUNDS} from './docs/core.mjs';
const bars=JSON.parse(await readFile(new URL('./docs/bars.json',import.meta.url)));
test('great-circle distance agrees with independent city distance and is symmetric',()=>{
 const ny={lat:40.7128,lng:-74.006},bos={lat:42.3601,lng:-71.0589};
 const d=distanceMeters(ny,bos);assert.ok(d>305000&&d<307000);assert.equal(d,distanceMeters(bos,ny));assert.equal(distanceMeters(ny,ny),0);
});
test('scoring tolerates address-point differences and falls with distance',()=>{
 assert.equal(scoreForDistance(0),1000);assert.equal(scoreForDistance(100),1000);
 assert.ok(scoreForDistance(500)<scoreForDistance(101));assert.ok(scoreForDistance(5000)<scoreForDistance(1000));assert.equal(scoreForDistance(50000),0);
});
test('every game has exactly five distinct bars from the selected city',()=>{
 for(const city of ['nyc','boston'])for(let i=0;i<100;i++){
 const ids=pickBars(bars,city);assert.equal(ids.length,ROUNDS);assert.equal(new Set(ids).size,ROUNDS);
 assert.ok(ids.every(id=>bars.find(b=>b.id===id).city===city));
 }
});
test('all bars have unique IDs, sourced addresses, and coordinates in their city',()=>{
 assert.equal(new Set(bars.map(b=>b.id)).size,bars.length);
 for(const b of bars){assert.ok(b.address&&b.source.startsWith('https://'));assert.ok(Number.isFinite(b.lat)&&Number.isFinite(b.lng));
 if(b.city==='nyc'){assert.ok(b.lat>40.5&&b.lat<40.92&&b.lng>-74.25&&b.lng<-73.7);}else{assert.ok(b.lat>42.25&&b.lat<42.41&&b.lng>-71.2&&b.lng<-70.98);}}
});
