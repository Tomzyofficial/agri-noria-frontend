"use client";

import React, { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import * as turf from '@turf/turf';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || 'your_mapbox_token_here';

const FALLBACK_CENTER = { lng: 7.49508, lat: 9.05785 }; // Abuja

export default function MapboxFarmCapture({ onCapture, initialPolygon }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const draw = useRef(null);
  const locationRef = useRef(null);
  const onCaptureRef = useRef(onCapture);
  const [areaHectares, setAreaHectares] = useState(0);
  const [mapError, setMapError] = useState(null);

  // Always call the latest onCapture without re-initializing the map
  useEffect(() => {
    onCaptureRef.current = onCapture;
  }, [onCapture]);

  useEffect(() => {
    let cancelled = false;

    const updateArea = (isInitialization = false) => {
      if (!draw.current) return;
      const data = draw.current.getAll();
      if (data.features.length > 0) {
        const hectares = Math.round((turf.area(data) / 10000) * 100) / 100;
        setAreaHectares(hectares);
        if (onCaptureRef.current && !isInitialization) {
          onCaptureRef.current({ polygon: data, hectares, location: locationRef.current });
        }
      } else {
        setAreaHectares(0);
        if (onCaptureRef.current && !isInitialization) {
          onCaptureRef.current(null);
        }
      }
    };

    const initializeMap = (lng, lat) => {
      // The component may have unmounted (or re-keyed) while waiting for GPS
      if (cancelled || map.current || !mapContainer.current) return;

      try {
        map.current = new mapboxgl.Map({
          container: mapContainer.current,
          style: 'mapbox://styles/mapbox/satellite-v9', // satellite view for farms
          center: [lng, lat],
          zoom: 16,
        });
      } catch (err) {
        console.error("Failed to initialize map", err);
        setMapError("The map could not be loaded. Check your connection and refresh to try again.");
        return;
      }

      draw.current = new MapboxDraw({
        displayControlsDefault: false,
        controls: { polygon: true, trash: true },
        defaultMode: initialPolygon ? 'simple_select' : 'draw_polygon',
      });

      map.current.addControl(draw.current);
      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

      map.current.on('draw.create', () => updateArea());
      map.current.on('draw.delete', () => updateArea());
      map.current.on('draw.update', () => updateArea());
      map.current.on('error', (e) => console.error("Mapbox error", e?.error || e));

      // Draw needs the style loaded before features can be added
      map.current.on('load', () => {
        if (cancelled || !initialPolygon || !draw.current) return;
        try {
          draw.current.add(initialPolygon);
          updateArea(true);
          const [minX, minY, maxX, maxY] = turf.bbox(initialPolygon);
          if ([minX, minY, maxX, maxY].every(Number.isFinite)) {
            map.current.fitBounds([[minX, minY], [maxX, maxY]], { padding: 40, maxZoom: 18, duration: 0 });
          }
        } catch (err) {
          // A malformed saved boundary should not block capturing a new one
          console.warn("Saved farm boundary could not be displayed; starting a fresh capture.", err);
          draw.current.changeMode('draw_polygon');
        }
      });
    };

    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          locationRef.current = { latitude, longitude };
          initializeMap(longitude, latitude);
        },
        (error) => {
          console.warn("Error getting location; using fallback center", error);
          initializeMap(FALLBACK_CENTER.lng, FALLBACK_CENTER.lat);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } else {
      initializeMap(FALLBACK_CENTER.lng, FALLBACK_CENTER.lat);
    }

    return () => {
      cancelled = true;
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
      draw.current = null;
    };
    // initialPolygon is read once per mount; the parent re-keys this component per farmer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex justify-between items-center bg-gray-100 dark:bg-gray-800 p-4 rounded-md">
         <div>
            <h3 className="font-semibold text-lg">Farm Boundary Capture</h3>
            <p className="text-sm text-gray-500">Draw a polygon around the farm boundary</p>
         </div>
         <div className="text-right">
            <span className="block text-xs uppercase text-gray-500 font-bold">Calculated Area</span>
            <span className="text-2xl font-black text-(--greenish-color)">{areaHectares} Ha</span>
         </div>
      </div>
      {mapError ? (
        <div className="w-full h-[500px] rounded-md border border-red-200 bg-red-50 dark:bg-red-950/30 flex items-center justify-center p-6 text-center text-sm font-bold text-red-600">
          {mapError}
        </div>
      ) : (
        <div ref={mapContainer} className="w-full h-[500px] rounded-md overflow-hidden border border-gray-300 shadow-sm" />
      )}
    </div>
  );
}
