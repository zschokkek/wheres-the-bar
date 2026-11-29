import { ROUNDS,distanceMeters,scoreForDistance,pickBars,distanceLabel } from './core.mjs';

const $=s=>document.querySelector(s);
const cities={
  nyc:{name:'NEW YORK CITY',short:'NYC',view:[[40.625,-74.10],[40.865,-73.86]],bounds:[[40.46,-74.3],[40.94,-73.68]],minZoom:10,
    labels:[[40.79,-73.965,'MANHATTAN',1],[40.675,-73.943,'BROOKLYN',1],[40.753,-73.856,'QUEENS',1],[40.851,-73.889,'THE BRONX',1],[40.62,-74.096,'STATEN ISLAND',1],[40.729,-74.003,'WEST VILLAGE'],[40.725,-73.982,'EAST VILLAGE'],[40.715,-73.987,'LOWER EAST SIDE'],[40.707,-74.01,'FINANCIAL DISTRICT'],[40.74,-73.991,'FLATIRON'],[40.762,-73.976,'MIDTOWN'],[40.766,-73.955,'UPPER EAST SIDE'],[40.719,-73.955,'WILLIAMSBURG'],[40.747,-73.94,'LONG ISLAND CITY'],[40.77,-73.917,'ASTORIA'],[40.674,-74.012,'RED HOOK'],[40.685,-73.993,'COBBLE HILL']]},
  boston:{name:'BOSTON',short:'BOSTON',view:[[42.306,-71.103],[42.385,-71.037]],bounds:[[42.23,-71.22],[42.44,-70.92]],minZoom:11,
    labels:[[42.365,-71.111,'CAMBRIDGE',1],[42.357,-71.06,'BOSTON',1],[42.337,-71.047,'SOUTH BOSTON',1],[42.314,-71.065,'DORCHESTER',1],[42.377,-71.065,'CHARLESTOWN',1],[42.366,-71.053,'NORTH END'],[42.359,-71.07,'BEACON HILL'],[42.349,-71.083,'BACK BAY'],[42.341,-71.069,'SOUTH END'],[42.346,-71.101,'FENWAY'],[42.351,-71.06,'CHINATOWN'],[42.352,-71.043,'SEAPORT'],[42.357,-71.054,'FINANCIAL DISTRICT']]}
};
let bars=[],byId,map,tiles,labelsLayer,guessMarker,answerMarker,answerLine,state;
const storageKey='wheres-the-bar-v1';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const total=()=>state.results.reduce((n,r)=>n+r.score,0);

function save(){try{sessionStorage.setItem(storageKey,JSON.stringify(state));}catch{/* The game also works without browser storage. */}}
function fresh(city){return {city,ids:pickBars(bars,city),round:0,phase:'guess',guess:null,results:[]};}
function validPoint(p){return p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&p.lat>=-90&&p.lat<=90&&p.lng>=-180&&p.lng<=180;}
function readState(city){
  try{
    const s=JSON.parse(sessionStorage.getItem(storageKey));
    if(!s||s.city!==city||!Array.isArray(s.ids)||s.ids.length!==ROUNDS||new Set(s.ids).size!==ROUNDS||s.ids.some(id=>byId.get(id)?.city!==city))return null;
    if(!Number.isInteger(s.round)||s.round<0||s.round>=ROUNDS||!['guess','result','finished'].includes(s.phase)||!Array.isArray(s.results))return null;
    if(s.results.length!==(s.phase==='guess'?s.round:s.round+1)||s.results.some(r=>!validPoint(r.guess))||(s.guess&&!validPoint(s.guess)))return null;
    if(s.phase==='finished'&&s.results.length!==ROUNDS)return null;
    s.results=s.results.map((r,i)=>{const distance=distanceMeters(r.guess,byId.get(s.ids[i]));return {guess:r.guess,distance,score:scoreForDistance(distance)};});
    return s;
  }catch{return null;}
}
function pinIcon(kind){
  const color=kind==='guess'?'#2563eb':'#16a34a';
  const face='<circle cx="18" cy="17" r="5" fill="white"/>';
  return L.divIcon({className:'pin-marker',html:`<div class="pin-body"><svg viewBox="0 0 36 45"><path d="M18 43S2 28 2 18a16 16 0 1 1 32 0c0 10-16 25-16 25Z" fill="${color}" stroke="#29252f" stroke-width="2.5"/>${face}</svg></div>`,iconSize:[36,45],iconAnchor:[18,43],tooltipAnchor:[0,-43]});
}
function clearPins(){[guessMarker,answerMarker,answerLine].forEach(layer=>{if(layer)map.removeLayer(layer);});guessMarker=answerMarker=answerLine=null;}
function cityView(){map.fitBounds(cities[state.city].view,{padding:[30,35],animate:!reduced});}
function setCityMap(){
  clearPins();const city=cities[state.city];map.setMinZoom(city.minZoom);map.setMaxBounds(city.bounds);cityView();renderLabels();
}
function renderLabels(){
  if(!state||!labelsLayer)return;
  labelsLayer.clearLayers();
  const detailed=map.getZoom()>=13;
  cities[state.city].labels.filter(l=>l[3]||detailed).forEach(([lat,lng,name,major])=>{
    // At street scale the neighborhood names take over from the large borough labels.
    if(major&&map.getZoom()>=15)return;
    L.marker([lat,lng],{interactive:false,keyboard:false,icon:L.divIcon({className:'place-label'+(major?' major':''),html:name,iconSize:[180,22],iconAnchor:[90,11]})}).addTo(labelsLayer);
  });
}
function drawGuess(point,draggable){
  if(guessMarker)map.removeLayer(guessMarker);
  guessMarker=L.marker(point,{icon:pinIcon('guess'),draggable,keyboard:true,title:'Your guess',alt:'Your guess'}).addTo(map);
  if(draggable)guessMarker.on('dragend',()=>{const p=guessMarker.getLatLng();placeGuess({lat:p.lat,lng:p.lng});});
}
function placeGuess(p){
  if(state.phase!=='guess'||!validPoint(p))return;
  state.guess={lat:p.lat,lng:p.lng};drawGuess(state.guess,true);save();render();
  $('#announcement').textContent='Pin placed. You can move it or lock in your guess.';
}
function drawResult(fit=true){
  clearPins();const bar=byId.get(state.ids[state.round]),result=state.results[state.round];
  drawGuess(result.guess,false);
  answerLine=L.polyline([result.guess,[bar.lat,bar.lng]],{color:'#2563eb',weight:2,dashArray:'7 9',opacity:.85,interactive:false}).addTo(map);
  answerMarker=L.marker([bar.lat,bar.lng],{icon:pinIcon('answer'),title:bar.name,alt:'Actual bar location'}).addTo(map).bindTooltip('ACTUALLY HERE',{permanent:true,direction:'top',className:'pin-label',offset:[0,-1]});
  if(fit)map.fitBounds(L.latLngBounds([result.guess,[bar.lat,bar.lng]]),{paddingTopLeft:[65,95],paddingBottomRight:[65,85],maxZoom:16,animate:!reduced,duration:.4});
}
function render(){
  const bar=byId.get(state.ids[state.round]);const result=state.phase!=='guess';
  document.title=`Where’s the bar? — ${cities[state.city].short}`;
  document.querySelectorAll('[data-city]').forEach(b=>{b.classList.toggle('selected',b.dataset.city===state.city);b.setAttribute('aria-pressed',String(b.dataset.city===state.city));});
  $('#city-label').textContent=cities[state.city].name;
  $('#round-label').textContent=`ROUND ${state.round+1} OF ${ROUNDS}`;
  $('#progress').innerHTML=Array.from({length:ROUNDS},(_,i)=>`<span class="${i<state.results.length?'done':i===state.round?'current':''}" aria-label="Round ${i+1}${i<state.results.length?', complete':i===state.round?', current':''}"></span>`).join('');
  $('#total-score').innerHTML=`${total().toLocaleString()}<span> / 5,000</span>`;
  $('#bar-name').textContent=bar.name;
  $('.prompt-intro').textContent=result?'that was':'okay, where’s';
  $('.big-question').hidden=result;
  $('#round-instruction').textContent=result?'Blue is your guess. Green is the bar.':'Click the map to place your guess.';
  $('#map-tip').hidden=result||!!state.guess;
  $('#map-legend').hidden=!result;
  const button=$('#guess-button');
  if(result){
    const r=state.results[state.round];
    $('#action-copy').innerHTML=`<strong>${distanceLabel(r.distance)} away<span class="points">+${r.score.toLocaleString()} points</span></strong><span><a class="address-link" href="${escapeHTML(bar.source)}" target="_blank" rel="noopener noreferrer">${escapeHTML(bar.address)}</a></span>`;
    button.disabled=false;button.textContent=state.round===ROUNDS-1?'See results':'Next bar';
  }else{
    $('#action-copy').innerHTML=state.guess?'<strong>Pin placed.</strong><span>Click again to move it, or submit your guess.</span>':'<strong>Where is it?</strong><span>Zoom in and click to drop a pin.</span>';
    button.disabled=!state.guess;button.textContent='Guess';
  }
}
function commit(){
  if(state.phase==='finished'){showResults();return;}
  if(state.phase==='result'){
    if(state.round===ROUNDS-1){state.phase='finished';save();showResults();return;}
    state.round++;state.phase='guess';state.guess=null;clearPins();cityView();save();render();
    $('#announcement').textContent=`Round ${state.round+1}. Find ${byId.get(state.ids[state.round]).name}.`;
    return;
  }
  if(!state.guess)return;
  const bar=byId.get(state.ids[state.round]);const distance=distanceMeters(state.guess,bar);
  state.results.push({guess:{...state.guess},distance,score:scoreForDistance(distance)});state.phase='result';save();render();drawResult();
}
function showResults(){
  const score=total();
  $('#results-title').textContent='Final score';$('#verdict').textContent='';$('#final-score').textContent=score.toLocaleString();
  $('#results-list').innerHTML=state.results.map((r,i)=>`<div class="result-item"><span class="result-number">${i+1}</span><div class="result-info"><strong>${escapeHTML(byId.get(state.ids[i]).name)}</strong><span>${distanceLabel(r.distance)} away</span></div><span class="result-points">${r.score.toLocaleString()}</span></div>`).join('');
  $('#play-again').textContent='Play again';
  $('#other-city').textContent=state.city==='nyc'?'Try Boston':'Try NYC';
  if(!$('#results-dialog').open)$('#results-dialog').showModal();
}
function start(city){
  if($('#results-dialog').open)$('#results-dialog').close();
  state=fresh(city);history.replaceState(null,'',`${location.pathname}?city=${city}`);save();setCityMap();render();
}
async function init(){
  const response=await fetch('./bars.json');if(!response.ok)throw new Error('Bar list unavailable');
  bars=await response.json();byId=new Map(bars.map(b=>[b.id,b]));
  const city=new URLSearchParams(location.search).get('city')==='boston'?'boston':'nyc';state=readState(city)||fresh(city);
  if(!window.L)throw new Error('Map library unavailable');
  map=L.map('map',{zoomControl:false,attributionControl:true,maxZoom:18,zoomSnap:.5,maxBoundsViscosity:.8,keyboard:true,doubleClickZoom:false});
  map.attributionControl.setPrefix(false);
  map.setView([40.74,-73.98],12);
  tiles=MaplibreGLLeaflet.maplibreGL({style:'./assets/map-style.json',attribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(map);
  const gl=tiles.getMaplibreMap();
  gl.on('error',()=>{$('#map-error').hidden=false;});
  gl.on('idle',()=>{$('#map-error').hidden=true;});
  L.control.zoom({position:'topright'}).addTo(map);labelsLayer=L.layerGroup().addTo(map);
  map.on('zoomend',renderLabels);
  map.on('click',e=>placeGuess(e.latlng));
  $('#map').addEventListener('keydown',e=>{if(e.target===$('#map')&&e.key==='Enter'&&state.phase==='guess'){e.preventDefault();placeGuess(map.getCenter());}});
  $('#reset-map').addEventListener('click',cityView);
  $('#retry-map').addEventListener('click',()=>{location.reload();});
  $('#guess-button').addEventListener('click',commit);
  $('#play-again').addEventListener('click',()=>start(state.city));
  $('#other-city').addEventListener('click',()=>start(state.city==='nyc'?'boston':'nyc'));
  document.querySelectorAll('[data-city]').forEach(b=>b.addEventListener('click',()=>{if(state.city!==b.dataset.city)start(b.dataset.city);}));
  new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('#map'));
  setCityMap();render();
  if(state.phase==='guess'&&state.guess)drawGuess(state.guess,true);
  if(state.phase!=='guess')drawResult();
  if(state.phase==='finished')showResults();
}
init().catch(error=>{
  console.error(error);$('#bar-name').textContent='Well, this is awkward.';
  $('#round-instruction').textContent='The game couldn’t load. Check your connection and try again.';
  $('#guess-button').textContent='TRY AGAIN';$('#guess-button').disabled=false;$('#guess-button').onclick=()=>location.reload();
});
