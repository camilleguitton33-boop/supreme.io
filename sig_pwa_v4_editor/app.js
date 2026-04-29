// ===== State =====
let score = parseInt(localStorage.getItem("score") || "0");
let points = JSON.parse(localStorage.getItem("points") || "[]");

// ===== Map =====
const map = L.map('map').setView([44.8378, -0.5792], 13);

// Online tiles (first load). For full offline, replace with local tiles folder.
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '© OSM'
}).addTo(map);

// ===== Layers =====
let markersLayer = L.layerGroup().addTo(map);
let galleryLayer = L.layerGroup().addTo(map);
let geoLayer = L.layerGroup().addTo(map);
let drawnItems = new L.FeatureGroup().addTo(map);

// ===== Draw controls =====
const drawControl = new L.Control.Draw({
  edit: { featureGroup: drawnItems },
  draw: {
    polygon: false,
    rectangle: false,
    circle: false,
    circlemarker: false,
    marker: true,
    polyline: true
  }
});
map.addControl(drawControl);

// Save drawn features
map.on(L.Draw.Event.CREATED, function (e) {
  const layer = e.layer;
  drawnItems.addLayer(layer);
  saveDrawn();
});

map.on(L.Draw.Event.EDITED, saveDrawn);
map.on(L.Draw.Event.DELETED, saveDrawn);

function saveDrawn() {
  const data = drawnItems.toGeoJSON();
  localStorage.setItem("drawn", JSON.stringify(data));
}

function loadDrawn() {
  const saved = localStorage.getItem("drawn");
  if (!saved) return;
  const data = JSON.parse(saved);
  L.geoJSON(data).eachLayer(l => drawnItems.addLayer(l));
}

// ===== Galleries (demo) =====
const galleries = [
  [[44.8378, -0.5792],[44.8385, -0.5805],[44.8395, -0.5810]]
];

function drawGalleries() {
  galleryLayer.clearLayers();
  galleries.forEach(line => {
    L.polyline(line, { color: 'red', weight: 3, dashArray: '5,5' }).addTo(galleryLayer);
  });
}
drawGalleries();

// ===== Points =====
function addPoint() {
  const name = prompt("Nom du point ?");
  const center = map.getCenter();
  const marker = L.marker(center).addTo(markersLayer).bindPopup(name || "Point");
  points.push({ lat:center.lat, lng:center.lng, name });
  score++;
  updateUI();
}

function resetPoints() {
  points = [];
  score = 0;
  markersLayer.clearLayers();
  updateUI();
}

function updateUI() {
  document.getElementById("score").textContent = score;
  localStorage.setItem("score", score);
  localStorage.setItem("points", JSON.stringify(points));

  const list = document.getElementById("list");
  list.innerHTML = "";
  points.forEach(p => {
    const li = document.createElement("li");
    li.textContent = p.name || "Point";
    list.appendChild(li);
  });
}

// Reload points
points.forEach(p => {
  L.marker([p.lat, p.lng]).addTo(markersLayer).bindPopup(p.name || "Point");
});

// ===== Toggles =====
function toggleMarkers() {
  map.hasLayer(markersLayer) ? map.removeLayer(markersLayer) : map.addLayer(markersLayer);
}
function toggleGalleries() {
  map.hasLayer(galleryLayer) ? map.removeLayer(galleryLayer) : map.addLayer(galleryLayer);
}
function toggleGeo() {
  map.hasLayer(geoLayer) ? map.removeLayer(geoLayer) : map.addLayer(geoLayer);
}

// ===== Import GeoJSON =====
function loadGeoJSON() {
  const file = document.getElementById("fileInput").files[0];
  if (!file) return alert("Choisis un fichier");

  const reader = new FileReader();
  reader.onload = function(e) {
    const data = JSON.parse(e.target.result);
    geoLayer.clearLayers();
    L.geoJSON(data, { style: { color: 'yellow' } }).addTo(geoLayer);
    localStorage.setItem("geojson", JSON.stringify(data));
  };
  reader.readAsText(file);
}

// Reload GeoJSON
(function(){
  const saved = localStorage.getItem("geojson");
  if (saved) {
    L.geoJSON(JSON.parse(saved), { style: { color: 'yellow' } }).addTo(geoLayer);
  }
})();

// ===== Image overlay =====
let imageLayer;
function loadImage() {
  const file = document.getElementById("imageInput").files[0];
  if (!file) return alert("Choisis une image");

  const url = URL.createObjectURL(file);
  const bounds = [[44.8300,-0.5900],[44.8500,-0.5600]];

  if (imageLayer) map.removeLayer(imageLayer);
  imageLayer = L.imageOverlay(url, bounds).addTo(map);

  localStorage.setItem("imageBounds", JSON.stringify(bounds));
}

// ===== Export drawn =====
function exportGeoJSON() {
  const data = drawnItems.toGeoJSON();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "drawn.geojson";
  a.click();
}

// ===== Init =====
updateUI();
loadDrawn();
