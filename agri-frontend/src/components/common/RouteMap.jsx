import React, { useEffect, useRef } from 'react';
import { FaMapMarkerAlt, FaRoute } from 'react-icons/fa';

/**
 * RouteMap Component - Displays optimized route on a map
 * Uses Leaflet for map rendering (lightweight alternative to Google Maps)
 */
const RouteMap = ({ route, waypoints = [], height = '400px' }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    // Dynamically load Leaflet CSS and JS
    const loadLeaflet = async () => {
      if (window.L) {
        // Leaflet already loaded
        initMap();
        return;
      }

      // Load Leaflet CSS
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      link.crossOrigin = '';
      document.head.appendChild(link);

      // Load Leaflet JS
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = '';
      script.onload = () => {
        initMap();
      };
      document.body.appendChild(script);
    };

    const initMap = () => {
      if (!mapRef.current || !window.L) return;

      // Clean up existing map
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      // Get center point (use first waypoint or default)
      const center = waypoints.length > 0 
        ? [waypoints[0].lat, waypoints[0].lng]
        : route?.fromCoordinates 
          ? [route.fromCoordinates.lat, route.fromCoordinates.lng]
          : [28.6139, 77.2090]; // Default to Delhi

      // Initialize map
      const map = window.L.map(mapRef.current).setView(center, 6);

      // Add tile layer (OpenStreetMap)
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(map);

      // Add markers and route
      if (waypoints.length > 0) {
        // Add markers for each waypoint
        waypoints.forEach((point, index) => {
          const isStart = index === 0;
          const isEnd = index === waypoints.length - 1;
          
          const icon = window.L.divIcon({
            className: 'custom-marker',
            html: `
              <div style="
                background: ${isStart ? '#10b981' : isEnd ? '#ef4444' : '#3b82f6'};
                color: white;
                border-radius: 50%;
                width: 30px;
                height: 30px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: bold;
                border: 3px solid white;
                box-shadow: 0 2px 4px rgba(0,0,0,0.3);
              ">
                ${isStart ? 'S' : isEnd ? 'E' : index}
              </div>
            `,
            iconSize: [30, 30],
            iconAnchor: [15, 15]
          });

          window.L.marker([point.lat, point.lng], { icon })
            .addTo(map)
            .bindPopup(`
              <strong>${isStart ? 'Start' : isEnd ? 'End' : `Stop ${index}`}</strong><br>
              ${point.address || 'Location'}
            `);
        });

        // Draw route polyline
        if (waypoints.length > 1) {
          const routeCoords = waypoints.map(wp => [wp.lat, wp.lng]);
          window.L.polyline(routeCoords, {
            color: '#3b82f6',
            weight: 4,
            opacity: 0.7,
            dashArray: '10, 5'
          }).addTo(map);
        }
      } else if (route?.fromCoordinates && route?.toCoordinates) {
        // Fallback: show start and end points
        window.L.marker([route.fromCoordinates.lat, route.fromCoordinates.lng])
          .addTo(map)
          .bindPopup(`<strong>Start:</strong> ${route.from || 'Origin'}`);
        
        window.L.marker([route.toCoordinates.lat, route.toCoordinates.lng])
          .addTo(map)
          .bindPopup(`<strong>End:</strong> ${route.to || 'Destination'}`);

        // Draw straight line if no waypoints
        window.L.polyline([
          [route.fromCoordinates.lat, route.fromCoordinates.lng],
          [route.toCoordinates.lat, route.toCoordinates.lng]
        ], {
          color: '#3b82f6',
          weight: 4,
          opacity: 0.7,
          dashArray: '10, 5'
        }).addTo(map);
      }

      // Fit bounds to show all markers
      if (waypoints.length > 0) {
        const bounds = waypoints.map(wp => [wp.lat, wp.lng]);
        map.fitBounds(bounds, { padding: [50, 50] });
      } else if (route?.fromCoordinates && route?.toCoordinates) {
        map.fitBounds([
          [route.fromCoordinates.lat, route.fromCoordinates.lng],
          [route.toCoordinates.lat, route.toCoordinates.lng]
        ], { padding: [50, 50] });
      }

      mapInstanceRef.current = map;
    };

    loadLeaflet();

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [route, waypoints]);

  if (!route && waypoints.length === 0) {
    return (
      <div style={{ 
        height, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#f3f4f6',
        borderRadius: '8px',
        color: '#6b7280'
      }}>
        <div style={{ textAlign: 'center' }}>
          <FaRoute style={{ fontSize: '48px', marginBottom: '10px', opacity: 0.5 }} />
          <p>No route data available</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', height, borderRadius: '8px', overflow: 'hidden', border: '1px solid #e5e7eb' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      <style>{`
        .custom-marker {
          background: transparent !important;
          border: none !important;
        }
        .leaflet-container {
          font-family: inherit;
        }
      `}</style>
    </div>
  );
};

export default RouteMap;

