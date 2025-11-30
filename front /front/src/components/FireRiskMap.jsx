import React, { useRef, useEffect, useState } from 'react';
import Map from 'react-map-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import 'mapbox-gl/dist/mapbox-gl.css';
import * as turf from '@turf/turf';

const draw = new MapboxDraw({
  displayControlsDefault: false,
  controls: {
    polygon: true,
    trash: true
  },
  styles: [  // STYLES POUR RECTANGLE ÉNORME ET VISIBLE
    // Bord actif (épais et clignotant)
    {
      "id": "gl-draw-line-active",
      "type": "line",
      "paint": {
        "line-color": "#3b82f6",
        "line-width": 8,  // ÉPAIS !
        "line-dasharray": [2, 2]  // Clignotant
      }
    },
    // Remplissage actif (large et transparent)
    {
      "id": "gl-draw-polygon-fill-active",
      "type": "fill",
      "paint": {
        "fill-color": "#3b82f6",
        "fill-opacity": 0.25  // Plus visible !
      }
    },
    // Points de sélection (gros et clairs)
    {
      "id": "gl-draw-polygon-vertex-active",
      "type": "circle",
      "paint": {
        "circle-radius": 12,  // GÉANT !
        "circle-color": "#fff",
        "circle-stroke-width": 5,
        "circle-stroke-color": "#3b82f6"
      }
    },
    // Bord statique (quand fini)
    {
      "id": "gl-draw-line-static",
      "type": "line",
      "paint": {
        "line-color": "#3b82f6",
        "line-width": 6
      }
    },
    // Remplissage statique
    {
      "id": "gl-draw-polygon-fill-static",
      "type": "fill",
      "paint": {
        "fill-color": "#3b82f6",
        "fill-opacity": 0.15
      }
    }
  ]
});

export default function FireRiskMap() {
  const mapRef = useRef();
  const [features, setFeatures] = useState([]);
  const [loading, setLoading] = useState(false);

  const MAPBOX_TOKEN = 'pk.eyJ1IjoibWF0eWxvIiwiYSI6ImNtaW0wYm1hNDByaWwzY3MxMzY0MDEzOWEifQ.a_4jV_sIgR1zoNuWS_2SbQ';

  const analyzeZone = async (e) => {
    if (e.features.length === 0) return;
    const bbox = turf.bbox(e.features[0]);

    setLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/fire-risk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bbox, days: 2 })
      });
      const data = await res.json();
      setFeatures(data.hotspots || []);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;

    map.addControl(draw);
    draw.changeMode('draw_polygon');

    map.on('draw.create', analyzeZone);
    map.on('draw.update', analyzeZone);
    map.on('draw.delete', () => setFeatures([]));

    return () => {
      map.removeControl(draw);
    };
  }, []);

  return (
    <div className="relative w-full h-screen">
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: -98.5795,
          latitude: 39.8283,
          zoom: 4
        }}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/streets-v12"  // STYLE OFFICIEL MAGNIFIQUE
        mapboxAccessToken={MAPBOX_TOKEN}
      >
        {/* Points de feu */}
        {features.length > 0 && (
          <Source type="geojson" data={{ type: 'FeatureCollection', features }}>
            <Layer
              id="fire-points"
              type="circle"
              paint={{
                'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 8, 10, 25],
                'circle-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'risk'],
                  0, '#00ff00',
                  50, '#ffff00',
                  80, '#ff0000'
                ],
                'circle-opacity': 0.9,
                'circle-stroke-width': 2,
                'circle-stroke-color': '#000'
              }}
            />
          </Source>
        )}

        {/* Loading */}
        {loading && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/95 px-8 py-4 rounded-xl shadow-2xl text-lg font-bold z-10">
            🔥 Analyse FIRMS NASA en cours...
          </div>
        )}

        {/* Bouton effacer */}
        <button
          onClick={() => {
            draw.deleteAll();
            setFeatures([]);
          }}
          className="absolute top-4 right-4 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg shadow-lg z-10 font-bold"
        >
          Effacer tout
        </button>
      </Map>
    </div>
  );
}
