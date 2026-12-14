export const getTrackingMapHtml = (custLat, custLng, workLat, workLng, polylineJson,
) => `
<!DOCTYPE html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;width:100%;margin:0;background:#e2e8f0}.pin{border:3px solid white;border-radius:50%;width:30px;height:30px;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px #0005;color:white;font-size:18px}.customer{background:#2563eb}.worker{background:#059669}</style>
</head><body><div id="map"></div><script>
var map=L.map('map',{zoomControl:true}).setView([10.7769,106.7009],13);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
var customer=null,worker=null,road=L.polyline([],{color:'#2563eb',weight:5}).addTo(map),trail=L.polyline([],{color:'#059669',weight:4,dashArray:'7 7'}).addTo(map);
var initialized=false,current={},animation;
var coords = ${polylineJson};
if (coords.length >= 2) L.polyline(coords,{color:'#2563eb',weight:5}).addTo(map);
if (${workLat} !== null && ${workLng} !== null) L.marker([${workLat},${workLng}]).addTo(map);
function pin(type,text){return L.divIcon({className:'',html:'<div class="pin '+type+'">'+text+'</div>',iconSize:[36,36],iconAnchor:[18,18]});}
function valid(p){return p && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude)<=90 && Math.abs(p.longitude)<=180;}
window.updateTrackingMap=function(data){
 current=data;
 if(valid(data.customer)){
  var cp=[data.customer.latitude,data.customer.longitude];
  if(!customer)customer=L.marker(cp,{icon:pin('customer','⌂')}).addTo(map);else customer.setLatLng(cp);
 }
 if(valid(data.worker)){
  var wp=[data.worker.latitude,data.worker.longitude];
  if(!worker)worker=L.marker(wp,{icon:pin('worker','●')}).addTo(map);
  else {
   cancelAnimationFrame(animation);var from=worker.getLatLng(),began=performance.now();
   function move(now){var t=Math.min(1,(now-began)/450);worker.setLatLng([from.lat+(wp[0]-from.lat)*t,from.lng+(wp[1]-from.lng)*t]);if(t<1)animation=requestAnimationFrame(move);}
   animation=requestAnimationFrame(move);
  }
 }else if(worker){map.removeLayer(worker);worker=null;}
 road.setLatLngs(data.route || []);trail.setLatLngs(data.trail || []);
 if(!initialized && customer){window.trackingMapAction('fit');initialized=true;}
};
window.trackingMapAction=function(action){
 if(action==='worker' && worker){map.setView(worker.getLatLng(),17);return;}
 var points=[];if(customer)points.push(customer.getLatLng());if(worker)points.push(worker.getLatLng());
 (current.route || []).forEach(function(p){points.push(p);});
 if(points.length)map.fitBounds(L.latLngBounds(points),{padding:[35,35],maxZoom:16});
};
window.updateTrackingMap({customer:${custLat === null ? "null" : `{latitude:${custLat},longitude:${custLng}}`},route:coords});
window.ReactNativeWebView && window.ReactNativeWebView.postMessage('map-ready');
</script></body></html>`;

