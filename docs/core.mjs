export const ROUNDS=5;
export function distanceMeters(a,b){
  const r=Math.PI/180, dlat=(b.lat-a.lat)*r, dlng=(b.lng-a.lng)*r;
  const h=Math.sin(dlat/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dlng/2)**2;
  return 6371000*2*Math.atan2(Math.sqrt(Math.min(1,h)),Math.sqrt(Math.max(0,1-h)));
}
export function scoreForDistance(distance){return Math.round(1000*Math.exp(-Math.max(0,distance-100)/1600));}
export function pickBars(bars,city,random=Math.random){
  const pool=bars.filter(b=>b.city===city);
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.slice(0,ROUNDS).map(b=>b.id);
}
export function distanceLabel(meters){return meters<1000?`${Math.round(meters)} m`:`${(meters/1000).toFixed(1)} km`;}
