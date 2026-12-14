export function bookingPinMapHtml(initial) {
  const lat = initial?.lat ?? 10.7769,
    lng = initial?.lng ?? 106.7009;
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><style>html,body,#map{margin:0;width:100%;height:100%;background:#e2e8f0}</style></head><body><div id="map"></div><script>
var map=L.map('map').setView([${lat},${lng}],${initial ? 17 : 12}),pin,accuracy;
var tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap'}).addTo(map);
function send(data){window.ReactNativeWebView.postMessage(JSON.stringify(data));}
function picked(){var p=pin.getLatLng();if(accuracy){map.removeLayer(accuracy);accuracy=null;}send({lat:p.lat,lng:p.lng});}
window.setPin=function(lat,lng,radius){if(pin)pin.setLatLng([lat,lng]);else pin=L.marker([lat,lng],{draggable:true}).addTo(map).on('dragend',picked);if(accuracy)map.removeLayer(accuracy);accuracy=radius?L.circle([lat,lng],{radius:radius,color:'#2563eb',weight:1,fillOpacity:0.1}).addTo(map):null;map.setView([lat,lng],17);};
map.on('click',function(e){window.setPin(e.latlng.lat,e.latlng.lng);picked();});
${initial ? `window.setPin(${lat},${lng});` : ''}
send({type:'ready'});
</script></body></html>`;
}
