import React, { useEffect, useRef, useState, useCallback } from 'react';
import SearchArea from './SearchArea';

const MapArea = () => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const [lastSearch, setLastSearch] = useState(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [arePointsVisible, setArePointsVisible] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [markersRef, setMarkersRef] = useState({ source: null, destination: null });
  const indiaStatesRef = useRef(null);
  const landPolygonsRef = useRef(null);
  const shipMarkerRef = useRef(null);
  const routesRef = useRef([]);
  const [routeAltCount, setRouteAltCount] = useState(0);
  const multiDestMetaRef = useRef([]);
  const [routeDistancesNm, setRouteDistancesNm] = useState([]);

  useEffect(() => {
    // Initialize map if not already done and MapLibre is available globally
    if (!mapRef.current && window.maplibregl && mapContainerRef.current) {
      mapRef.current = new window.maplibregl.Map({
        container: mapContainerRef.current,
        style: 'https://demotiles.maplibre.org/style.json',
        center: [0, 0],
        zoom: 2,
      });

      // Add navigation controls
      mapRef.current.addControl(new window.maplibregl.NavigationControl(), 'top-right');

      mapRef.current.on('load', async () => {
        // Load India states GeoJSON and add layers (for context)
        try {
          const res = await fetch('https://raw.githubusercontent.com/datameet/india-geojson/master/india_states.geojson');
          const states = await res.json();
          if (!states || !states.features) return;
          if (mapRef.current.getSource('india-states')) return;
          indiaStatesRef.current = states;
          mapRef.current.addSource('india-states', {
            type: 'geojson',
            data: states,
          });
          mapRef.current.addLayer({
            id: 'india-states-fill',
            type: 'fill',
            source: 'india-states',
            paint: {
              'fill-color': '#1e293b',
              'fill-opacity': 0.25,
            },
          });
          mapRef.current.addLayer({
            id: 'india-states-outline',
            type: 'line',
            source: 'india-states',
            paint: {
              'line-color': '#94a3b8',
              'line-width': 1.2,
            },
          });
          mapRef.current.addLayer({
            id: 'india-states-label',
            type: 'symbol',
            source: 'india-states',
            layout: {
              'text-field': ['get', 'st_nm'],
              'text-size': 12,
              'text-allow-overlap': false,
            },
            paint: {
              'text-color': '#e2e8f0',
              'text-halo-color': '#0f172a',
              'text-halo-width': 1.2,
            },
          });
        } catch (e) {
          console.error('Failed to load India states', e);
        }

        // Load global land polygons to keep sea routes off land
        try {
          // Natural Earth 110m land polygons (lightweight global land mask)
          const landRes = await fetch('https://raw.githubusercontent.com/datasets/geo-boundaries-world-110m/master/geojson/110m_land.geojson');
          const land = await landRes.json();
          if (land && land.features) {
            landPolygonsRef.current = land;
            if (!mapRef.current.getSource('world-land')) {
              mapRef.current.addSource('world-land', { type: 'geojson', data: land });
              mapRef.current.addLayer({
                id: 'world-land-fill',
                type: 'fill',
                source: 'world-land',
                paint: {
                  'fill-color': '#0b1220',
                  'fill-opacity': 0.9,
                },
              }, 'india-states-outline');
            }
          }
        } catch (e) {
          console.error('Failed to load global land polygons', e);
        }

        // Add OpenSeaMap seamarks overlay for marine context
        try {
          if (!mapRef.current.getSource('seamarks')) {
            mapRef.current.addSource('seamarks', {
              type: 'raster',
              tiles: ['https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: 'Map data: © OpenSeaMap contributors',
            });
            mapRef.current.addLayer({
              id: 'seamarks-layer',
              type: 'raster',
              source: 'seamarks',
              paint: { 'raster-opacity': 0.85 },
            });
          }
        } catch (e) {
          console.error('Failed to add OpenSeaMap seamarks', e);
        }
      });
    }
  }, []);

  const upsertMarker = (id, lngLat) => {
    if (!mapRef.current || !window.maplibregl) return;
    setMarkersRef((prev) => {
      const existing = prev[id];
      if (existing) {
        existing.setLngLat(lngLat);
        return prev;
      }
      const marker = new window.maplibregl.Marker({ color: id === 'source' ? '#22c55e' : '#ef4444' })
        .setLngLat(lngLat)
        .addTo(mapRef.current);
      return { ...prev, [id]: marker };
    });
  };

  const handleSearch = useCallback(async (payload) => {
    if (!payload) {
      console.error('No search payload provided');
      return;
    }

    setLastSearch(payload);
    if (!mapRef.current) {
      console.error('Map not initialized');
      return;
    }
    
    // Clear any existing routes and show loading state
    clearRoutes();
    setIsNavigating(true);
    
    try {
      // Validate coordinates
      const { source, destination } = payload.coords || {};
      if (!source || !destination || 
          typeof source.lat !== 'number' || typeof source.lng !== 'number' ||
          typeof destination.lat !== 'number' || typeof destination.lng !== 'number') {
        throw new Error('Invalid coordinates provided');
      }
      
      const sLL = [source.lng, source.lat];
      const dLL = [destination.lng, destination.lat];
      
      // Update markers
      upsertMarker('source', sLL);
      upsertMarker('destination', dLL);
      
      // Fly to source first
      flyToCoordinate({ lng: sLL[0], lat: sLL[1] });
      
      // If routes are provided (from frontend calculation), use them
      if (payload.routes && payload.routes.length > 0) {
        console.log('Using frontend routes:', payload.routes.length, 'routes');
        setTimeout(() => {
          drawMultipleRoutes(payload.routes, sLL, dLL);
          fitToPoints([sLL, dLL]);
          setIsNavigating(false); // Mark navigation as complete
        }, 1000);
      } else {
        // Fallback to original route generation
        setTimeout(() => {
          drawSeaRoute(sLL, dLL);
          fitToPoints([sLL, dLL]);
          setIsNavigating(false); // Mark navigation as complete
        }, 1000);
      }
      
      // Update UI state
      setIsCollapsed(true);
      setArePointsVisible(true);
      
    } catch (err) {
      console.error('Search error:', err);
      
      // More user-friendly error messages
      let errorMessage = 'An error occurred during search. ';
      if (err.message.includes('Place not found')) {
        errorMessage = 'Could not find one or both locations. Please try different search terms.';
      } else if (err.message.includes('network') || err.message.includes('Failed to fetch')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else {
        errorMessage += err.message || 'Please try again.';
      }
      
      // Show error to user
      alert(errorMessage);
      
      // Reset search state
      setLastSearch(null);
      clearRoutes();
      
    } finally {
      setIsNavigating(false);
    }
  }, []);

  const fitToPoints = (lngLatPairs) => {
    if (!mapRef.current) return;
    
    // Don't navigate immediately - wait for the 2-second delay in drawSeaRoute
    // This function is called from handleSearch, but actual navigation happens in drawSeaRoute
    
    // Just set the navigating state to show user that something is happening
    setIsNavigating(true);
    
    // Calculate the bounds that include all points
    const bounds = new window.maplibregl.LngLatBounds();
    lngLatPairs.forEach((p) => bounds.extend(p));
    
    // Add some padding around the bounds for better visibility
    let padding = 150; // Increased padding for better view
    
    // Calculate the distance between points to determine appropriate zoom
    if (lngLatPairs.length >= 2) {
      const [start, end] = lngLatPairs;
      const distance = window.turf ? 
        window.turf.distance(
          window.turf.point(start), 
          window.turf.point(end), 
          { units: 'kilometers' }
        ) : 0;
      
      // Adjust padding based on distance for better zoom levels
      if (distance > 1000) {
        // Long distance routes - use larger padding
        padding = 200;
      } else if (distance < 100) {
        // Short distance routes - use smaller padding
        padding = 80;
      }
    }
    
    // Store bounds for later use in drawSeaRoute
    if (!mapRef.current._routeBounds) {
      mapRef.current._routeBounds = { bounds, padding };
    }
    
    // Navigation will happen in drawSeaRoute after 2-second delay
    setTimeout(() => {
      setIsNavigating(false);
    }, 2000);
  };

  const removeMarkers = () => {
    setMarkersRef((prev) => {
      if (prev.source) prev.source.remove();
      if (prev.destination) prev.destination.remove();
      return { source: null, destination: null };
    });
  };

  // Draw multiple routes with weather and fuel analysis
  const drawMultipleRoutes = (routes, source, destination) => {
    console.log('drawMultipleRoutes called with:', routes.length, 'routes');
    if (!mapRef.current || !window.turf) {
      console.error('Map or turf not available');
      return;
    }
    
    // Remove markers as requested
    removeMarkers();

    // Clear previous alternative routes
    for (let i = 0; i < 10; i++) {
      const srcId = `sea-route-source-${i}`;
      const layerId = `sea-route-layer-${i}`;
      if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
    }

    // Store routes for later reference
    routesRef.current = routes.map(route => ({
      type: 'Feature',
      geometry: {
        type: 'LineString',
        coordinates: route.coordinates
      },
      properties: route
    }));

    setRouteAltCount(routes.length);
    console.log('Route count set to:', routes.length);
    console.log('Routes data:', routes);

    // Compute distances in nautical miles
    try {
      const turf = window.turf;
      const nms = routes.map((route) => route.distance_nm);
      setRouteDistancesNm(nms);
    } catch {
      setRouteDistancesNm(routes.map(r => r.distance_nm));
    }

    // Define colors for different route types
    const routeColors = {
      'shortest': '#22c55e',      // Green for direct route
      'weather_avoidance': '#3b82f6',  // Blue for northern route
      'fuel_efficient': '#10b981'      // Emerald for southern route
    };

    // Draw each route
    routes.forEach((route, idx) => {
      const srcId = `sea-route-source-${idx}`;
      const layerId = `sea-route-layer-${idx}`;
      
      const routeFeature = {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: route.coordinates
        },
        properties: route
      };

      mapRef.current.addSource(srcId, { type: 'geojson', data: routeFeature });
      
      const color = routeColors[route.type] || '#64748b';
      const width = idx === 0 ? 4 : 3; // Make best route thicker
      const opacity = idx === 0 ? 1.0 : 0.8; // Make best route more opaque

      mapRef.current.addLayer({
        id: layerId,
        type: 'line',
        source: srcId,
        paint: {
          'line-color': color,
          'line-width': width,
          'line-opacity': opacity,
        },
      });

      // Add click handler for route details
      mapRef.current.on('click', layerId, (e) => {
        showRouteDetails(route, e.lngLat);
      });

      // Change cursor on hover
      mapRef.current.on('mouseenter', layerId, () => {
        mapRef.current.getCanvas().style.cursor = 'pointer';
      });

      mapRef.current.on('mouseleave', layerId, () => {
        mapRef.current.getCanvas().style.cursor = '';
      });
    });

    // Place ship marker at source
    const placeShipMarker = () => {
      const el = document.createElement('div');
      el.style.fontSize = '20px';
      el.style.transform = 'translate(-50%, -50%)';
      el.textContent = '🚢';
      return new window.maplibregl.Marker({ element: el })
        .setLngLat(source)
        .addTo(mapRef.current);
    };
    
    if (shipMarkerRef.current) {
      shipMarkerRef.current.setLngLat(source);
    } else {
      shipMarkerRef.current = placeShipMarker();
    }

    // Start countdown for navigation
    setCountdown(2);
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Wait 2 seconds before navigating to route area
    setTimeout(() => {
      setIsNavigating(true);
      
      // Create bounds that include both source and destination
      const bounds = new window.maplibregl.LngLatBounds();
      bounds.extend(source);
      bounds.extend(destination);
      
      // Add padding based on route distance
      const distance = window.turf.distance(window.turf.point(source), window.turf.point(destination), { units: 'kilometers' });
      let padding = 200;
      if (distance < 100) padding = 100;
      if (distance > 1000) padding = 300;
      
      mapRef.current.fitBounds(bounds, {
        padding: padding,
        duration: 1500,
        easing: (t) => t * (2 - t),
        maxZoom: 12
      });
      
      setTimeout(() => {
        setIsNavigating(false);
      }, 1500);
    }, 2000);

    // Auto-highlight best route after navigation completes
    setTimeout(() => {
      if (routesRef.current.length > 0) {
        showBestRoute();
      }
    }, 4000);
  };

  // Show route details popup
  const showRouteDetails = (route, lngLat) => {
    const popup = new window.maplibregl.Popup({
      closeButton: true,
      closeOnClick: false
    });

    const content = `
      <div class="route-popup">
        <h3 class="font-bold text-lg mb-2">${route.name}</h3>
        <div class="space-y-1 text-sm">
          <div><strong>Distance:</strong> ${route.distance_nm.toFixed(1)} nm</div>
          <div><strong>Time:</strong> ${route.estimated_time_hours.toFixed(1)} hours</div>
          <div><strong>Fuel:</strong> ${route.fuel_consumption_kg.toFixed(0)} kg</div>
          <div><strong>Efficiency:</strong> ${route.fuel_efficiency.rating}</div>
          <div><strong>Safety:</strong> ${route.safety_rating.rating}</div>
          <div><strong>Weather:</strong> ${route.weather_conditions.stormRisk} risk</div>
          <div><strong>Waves:</strong> ${route.weather_conditions.waveHeight.toFixed(1)}m</div>
          <div><strong>Wind:</strong> ${route.weather_conditions.windSpeed.toFixed(1)} knots</div>
        </div>
        <p class="text-xs mt-2 text-gray-600">${route.description}</p>
      </div>
    `;

    popup.setLngLat(lngLat).setHTML(content).addTo(mapRef.current);
  };

  // Show best route (highest overall score)
  const showBestRoute = () => {
    if (!mapRef.current || routesRef.current.length === 0) return;
    
    // Highlight the best route (first in sorted array)
    for (let i = 0; i < routesRef.current.length; i++) {
      const layerId = `sea-route-layer-${i}`;
      if (!mapRef.current.getLayer(layerId)) continue;
      
      if (i === 0) {
        // Highlight best route
        mapRef.current.setPaintProperty(layerId, 'line-color', '#22c55e');
        mapRef.current.setPaintProperty(layerId, 'line-width', 5);
        mapRef.current.setPaintProperty(layerId, 'line-opacity', 1.0);
      } else {
        // Dim other routes
        mapRef.current.setPaintProperty(layerId, 'line-color', '#64748b');
        mapRef.current.setPaintProperty(layerId, 'line-width', 2);
        mapRef.current.setPaintProperty(layerId, 'line-opacity', 0.4);
      }
    }

    // Show notification about best route
    const bestRoute = routesRef.current[0].properties;
    console.log(`Best route: ${bestRoute.name} - Score: ${bestRoute.overall_score.toFixed(1)}`);
  };

  const drawSeaRoute = (s, d) => {
    if (!mapRef.current || !window.turf) return;
    // Remove markers as requested
    removeMarkers();

    // Clear previous alternative routes
    for (let i = 0; i < 3; i++) {
      const srcId = `sea-route-source-${i}`;
      const layerId = `sea-route-layer-${i}`;
      if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
    }

    const alternatives = generateSeaRoutesAvoidingLand(s, d);
    routesRef.current = alternatives;
    setRouteAltCount(alternatives.length);
    // Compute distances in nautical miles (1 NM = 1.852 km)
    try {
      const turf = window.turf;
      const kms = alternatives.map((feature) => turf.length(feature, { units: 'kilometers' }));
      const nms = kms.map((km) => km / 1.852);
      setRouteDistancesNm(nms);
    } catch {
      setRouteDistancesNm([]);
    }
    alternatives.forEach((feature, idx) => {
      const srcId = `sea-route-source-${idx}`;
      const layerId = `sea-route-layer-${idx}`;
      mapRef.current.addSource(srcId, { type: 'geojson', data: feature });
      mapRef.current.addLayer({
        id: layerId,
        type: 'line',
        source: srcId,
        paint: {
          'line-color': idx === 0 ? '#22d3ee' : idx === 1 ? '#38bdf8' : '#60a5fa',
          'line-width': idx === 0 ? 3.5 : 2.5,
          'line-opacity': 0.95,
        },
      });
    });

    // Place/update ship marker at source
    const placeShipMarker = () => {
      const el = document.createElement('div');
      el.style.fontSize = '20px';
      el.style.transform = 'translate(-50%, -50%)';
      el.textContent = '🚢';
      return new window.maplibregl.Marker({ element: el })
        .setLngLat(s)
        .addTo(mapRef.current);
    };
    if (shipMarkerRef.current) {
      shipMarkerRef.current.setLngLat(s);
    } else {
      shipMarkerRef.current = placeShipMarker();
    }

    // Start countdown for navigation
    setCountdown(2);
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Wait 2 seconds before navigating to route area
    setTimeout(() => {
      setIsNavigating(true);
      
      // Create a bounds that includes both source and destination with some padding
      const bounds = new window.maplibregl.LngLatBounds();
      bounds.extend(s);
      bounds.extend(d);
      
      // Add padding based on route distance
      const distance = window.turf.distance(window.turf.point(s), window.turf.point(d), { units: 'kilometers' });
      let padding = 200;
      if (distance < 100) padding = 100;
      if (distance > 1000) padding = 300;
      
      mapRef.current.fitBounds(bounds, {
        padding: padding,
        duration: 1500,
        easing: (t) => t * (2 - t),
        maxZoom: 12
      });
      
      // Navigation complete
      setTimeout(() => {
        setIsNavigating(false);
      }, 1500);
    }, 2000); // 2 second delay

    // Auto-highlight shortest route after navigation completes
    setTimeout(() => {
      if (routesRef.current.length > 0) {
        showShortestRoute();
      }
    }, 4000); // Increased delay to account for 2s wait + 1.5s navigation
  };

  const generateSeaRoutesAvoidingLand = (s, d) => {
    const turf = window.turf;
    const start = turf.point(s);
    const end = turf.point(d);
    const baselineBearing = turf.bearing(start, end);
    const perpendicularLeft = baselineBearing - 90;
    const perpendicularRight = baselineBearing + 90;

    // Generate exactly 3 routes with different offsets
    const offsetsKm = [80, 150, 220]; // Increased offsets for better water-only routing
    const sides = [perpendicularLeft, perpendicularRight, perpendicularLeft]; // Alternate sides for variety

    const altFeatures = [];
    for (let i = 0; i < 3; i++) {
      const along1 = turf.along(turf.lineString([s, d]), turf.distance(start, end) / 3, { units: 'kilometers' });
      const along2 = turf.along(turf.lineString([s, d]), (2 * turf.distance(start, end)) / 3, { units: 'kilometers' });
      const ctrl1 = turf.transformTranslate(along1, offsetsKm[i], sides[i], { units: 'kilometers' });
      const ctrl2 = turf.transformTranslate(along2, offsetsKm[i], sides[i], { units: 'kilometers' });

      const rough = turf.lineString([s, ctrl1.geometry.coordinates, ctrl2.geometry.coordinates, d]);
      let curved = turf.bezierSpline(rough, { sharpness: 0.6, resolution: 20000 });

      // Densify into points every ~8km for better precision
      const totalKm = turf.length(curved, { units: 'kilometers' });
      const stepKm = 8;
      const coords = [];
      for (let dkm = 0; dkm <= totalKm; dkm += stepKm) {
        const p = turf.along(curved, dkm, { units: 'kilometers' });
        coords.push(p.geometry.coordinates);
      }
      if (coords.length === 0) coords.push(s, d);

      // Enhanced water-only routing with iterative land avoidance
      const routeCoords = coords.map((coord, idx) => {
        if (idx === 0 || idx === coords.length - 1) return coord; // Keep start and end points
        
        let pt = turf.point(coord);
        let iterations = 0;
        const maxIterations = 50; // Increased for better water routing
        
        // Iteratively move points offshore until they're in water
        while (iterations < maxIterations && isOnLand(pt)) {
          // Calculate perpendicular direction for nudging
          const sideDirection = sides[i];
          pt = turf.transformTranslate(pt, 15, sideDirection, { units: 'kilometers' });
          iterations++;
        }
        
        return pt.geometry.coordinates;
      });

      // Create the final route with water-only coordinates
      const waterRoute = turf.lineString(routeCoords);
      const finalCurved = turf.bezierSpline(waterRoute, { sharpness: 0.5, resolution: 25000 });
      
      // Validate that the route is mostly on water
      if (isRouteValid(finalCurved)) {
        altFeatures.push(finalCurved);
      }
    }

    // Ensure we have at least 2 routes, maximum 3
    if (altFeatures.length < 2) {
      // Generate a simple direct route if we don't have enough
      const directRoute = turf.lineString([s, d]);
      const directCurved = turf.bezierSpline(directRoute, { sharpness: 0.3, resolution: 15000 });
      altFeatures.push(directCurved);
    }

    return altFeatures.slice(0, 3); // Return maximum 3 routes
  };

  // Helper function to check if a route is valid (mostly on water)
  const isRouteValid = (route) => {
    if (!window.turf || !route.geometry || !route.geometry.coordinates) return false;
    
    const turf = window.turf;
    const coords = route.geometry.coordinates;
    let waterPoints = 0;
    let totalPoints = coords.length;
    
    // Sample points along the route to check water percentage
    const sampleSize = Math.min(20, totalPoints);
    const step = Math.max(1, Math.floor(totalPoints / sampleSize));
    
    for (let i = 0; i < totalPoints; i += step) {
      const coord = coords[i];
      const pt = turf.point(coord);
      if (!isOnLand(pt)) {
        waterPoints++;
      }
    }
    
    // Route is valid if at least 80% of sampled points are on water
    const waterPercentage = waterPoints / sampleSize;
    return waterPercentage >= 0.8;
  };

  // Enhanced function to check if a point is on land
  const isOnLand = (pt) => {
    if (!pt || !pt.geometry || !pt.geometry.coordinates) return false;
    
    const land = landPolygonsRef.current;
    const indiaStates = indiaStatesRef.current;
    
    // Check global land polygons first
    if (land && land.features) {
      for (const feature of land.features) {
        if (window.turf && window.turf.booleanPointInPolygon(pt, feature)) {
          return true;
        }
      }
    }
    
    // Fallback to India states if global land not loaded
    if (indiaStates && indiaStates.features) {
      for (const feature of indiaStates.features) {
        if (window.turf && window.turf.booleanPointInPolygon(pt, feature)) {
          return true;
        }
      }
    }
    
    return false;
  };

  const adjustBackendLineOffLand = (lineFeature) => {
    if (!window.turf) return lineFeature;
    const turf = window.turf;
    const coords = lineFeature.geometry.coordinates;
    if (!coords || coords.length < 2) return lineFeature;
    // Estimate baseline bearing from endpoints
    const start = turf.point(coords[0]);
    const end = turf.point(coords[coords.length - 1]);
    const baselineBearing = turf.bearing(start, end);
    const perpendicularRight = baselineBearing + 90;

    const isOnLand = (pt) => {
      const land = landPolygonsRef.current;
      if (land) {
        for (const feature of land.features) {
          if (turf.booleanPointInPolygon(pt, feature)) return true;
        }
      } else if (indiaStatesRef.current) {
        for (const feature of indiaStatesRef.current.features) {
          if (turf.booleanPointInPolygon(pt, feature)) return true;
        }
      }
      return false;
    };

    const adjusted = coords.map((c, idx) => {
      if (idx === 0 || idx === coords.length - 1) return c;
      let pt = turf.point(c);
      let i = 0;
      while (i < 30 && isOnLand(pt)) {
        pt = turf.transformTranslate(pt, 10, perpendicularRight, { units: 'kilometers' });
        i++;
      }
      return pt.geometry.coordinates;
    });

    const adjustedLine = turf.lineString(adjusted);
    return turf.bezierSpline(adjustedLine, { sharpness: 0.5, resolution: 20000 });
  };

  const fetchNearbyIndianPorts = async (centerLL, maxCount = 2) => {
    try {
      const [lng, lat] = centerLL;
      const delta = 1.0;
      const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=IN&bounded=1&viewbox=${viewbox}&limit=${maxCount + 4}&q=${encodeURIComponent('port')}`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      if (!res.ok) return [];
      const rows = await res.json();
      const uniq = [];
      const seen = new Set();
      for (const r of rows) {
        const name = r.display_name || `${r.lat},${r.lon}`;
        if (seen.has(name)) continue;
        seen.add(name);
        const coords = [parseFloat(r.lon), parseFloat(r.lat)];
        uniq.push({ name, coords });
        if (uniq.length >= maxCount) break;
      }
      return uniq;
    } catch {
      return [];
    }
  };

  const drawRoutesToMultipleDestinations = async (sLL, dLL, labels) => {
    clearRoute();
    const el = document.createElement('div');
    el.style.fontSize = '20px';
    el.style.transform = 'translate(-50%, -50%)';
    el.textContent = '🚢';
    shipMarkerRef.current = new window.maplibregl.Marker({ element: el }).setLngLat(sLL).addTo(mapRef.current);

    const nearby = await fetchNearbyIndianPorts(dLL, 2);
    const dests = [{ name: labels?.destinationLabel || 'Destination Port', coords: dLL }, ...nearby];
    multiDestMetaRef.current = dests;
    drawPortAreas(sLL, dLL, { sourceLabel: labels?.sourceLabel, destinationLabel: dests[0].name });

    const colors = ['#22d3ee', '#60a5fa', '#f59e0b', '#10b981', '#f472b6', '#a78bfa'];
    routesRef.current = [];
    dests.forEach((dst, idx) => {
      const alts = generateSeaRoutesAvoidingLand(sLL, dst.coords);
      const feature = alts[0];
      if (!feature) return;
      routesRef.current.push(feature);
      const srcId = `multi-dest-route-source-${idx}`;
      const layerId = `multi-dest-route-layer-${idx}`;
      if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
      mapRef.current.addSource(srcId, { type: 'geojson', data: feature });
      mapRef.current.addLayer({ id: layerId, type: 'line', source: srcId, paint: { 'line-color': colors[idx % colors.length], 'line-width': 3.5, 'line-opacity': 0.95 } });

      const dstPtId = `multi-dest-point-${idx}`;
      const dstFc = { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { name: dst.name }, geometry: { type: 'Point', coordinates: dst.coords } }] };
      if (mapRef.current.getSource(dstPtId)) mapRef.current.removeSource(dstPtId);
      mapRef.current.addSource(dstPtId, { type: 'geojson', data: dstFc });
      mapRef.current.addLayer({ id: `${dstPtId}-circle`, type: 'circle', source: dstPtId, paint: { 'circle-radius': 4, 'circle-color': colors[idx % colors.length], 'circle-stroke-color': '#0f172a', 'circle-stroke-width': 1 } });
      mapRef.current.addLayer({ id: `${dstPtId}-label`, type: 'symbol', source: dstPtId, layout: { 'text-field': ['get', 'name'], 'text-size': 10, 'text-offset': [0, 1.2] }, paint: { 'text-color': '#cbd5e1', 'text-halo-color': '#0f172a', 'text-halo-width': 1 } });
    });
    setRouteAltCount(dests.length);
  };

  const handlePredictFromSearch = async (payload) => {
    try {
      let sLL, dLL;
      if (payload.mode === 'coords') {
        const { source, destination } = payload.coords;
        sLL = [source.lng, source.lat];
        dLL = [destination.lng, destination.lat];
      } else {
        const [s, d] = await Promise.all([
          geocodePlace(payload.places.source || ''),
          geocodePlace(payload.places.destination || ''),
        ]);
        sLL = [s.lng, s.lat];
        dLL = [d.lng, d.lat];
      }

      // Predict routes for multiple destinations via backend
      const nearby = await fetchNearbyIndianPorts(dLL, 2);
      const dests = [{ name: 'Primary', coords: dLL }, ...nearby];

      // Clear old backend multi layers
      for (let k = 0; k < 8; k++) {
        const srcId = `backend-multi-route-source-${k}`;
        const layerId = `backend-multi-route-layer-${k}`;
        if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
        if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
      }

      const apiBase = (import.meta && import.meta.env && import.meta.env.VITE_API_BASE) || 'http://localhost:8000';
      const colors = ['#22c55e', '#84cc16', '#f59e0b'];
      routesRef.current = [];
      for (let i = 0; i < dests.length; i++) {
        const dst = dests[i];
        try {
          const resp = await fetch(`${apiBase}/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ source: sLL, destination: dst.coords }),
          });
          if (!resp.ok) continue;
          const data = await resp.json();
          let feature = null;
          if (data && data.type === 'Feature' && data.geometry && data.geometry.type === 'LineString') {
            feature = data;
          } else if (data && data.geometry && data.geometry.coordinates) {
            feature = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: data.geometry.coordinates } };
          } else if (data && data.coordinates) {
            feature = { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: data.coordinates } };
          }
          if (!feature) continue;
          const adjusted = adjustBackendLineOffLand(feature);
          const srcId = `backend-multi-route-source-${i}`;
          const layerId = `backend-multi-route-layer-${i}`;
          mapRef.current.addSource(srcId, { type: 'geojson', data: adjusted });
          mapRef.current.addLayer({ id: layerId, type: 'line', source: srcId, paint: { 'line-color': colors[i % colors.length], 'line-width': 4.5, 'line-opacity': 1.0 } });
          routesRef.current.push(adjusted);
        } catch {}
      }
      setRouteAltCount(routesRef.current.length);
      fitToPoints([sLL, dLL]);
      setIsCollapsed(true);
      setArePointsVisible(false);
    } catch (e) {
      console.error(e);
    }
  };

  const showShortestRoute = () => {
    if (!mapRef.current || !window.turf || routesRef.current.length === 0) return;
    const turf = window.turf;
    let bestIdx = 0;
    let bestLen = Infinity;
    
    // Find the shortest route
    routesRef.current.forEach((feature, idx) => {
      const len = turf.length(feature, { units: 'kilometers' });
      if (len < bestLen) {
        bestLen = len;
        bestIdx = idx;
      }
    });

    // Highlight the shortest route and dim others
    for (let i = 0; i < routesRef.current.length; i++) {
      const layerId = `sea-route-layer-${i}`;
      if (!mapRef.current.getLayer(layerId)) continue;
      
      if (i === bestIdx) {
        // Highlight shortest route
        mapRef.current.setPaintProperty(layerId, 'line-color', '#22c55e');
        mapRef.current.setPaintProperty(layerId, 'line-width', 5);
        mapRef.current.setPaintProperty(layerId, 'line-opacity', 1.0);
      } else {
        // Dim other routes
        mapRef.current.setPaintProperty(layerId, 'line-color', '#64748b');
        mapRef.current.setPaintProperty(layerId, 'line-width', 2);
        mapRef.current.setPaintProperty(layerId, 'line-opacity', 0.4);
      }
    }

    // Show notification about shortest route
    const shortestDistance = (bestLen / 1.852).toFixed(1); // Convert to nautical miles
    console.log(`Shortest route is Route ${bestIdx + 1} with distance: ${shortestDistance} nm`);
    
    // Force re-render to update route information
    setRouteAltCount(routeAltCount);
  };

  const showAllRoutes = () => {
    if (!mapRef.current || routesRef.current.length === 0) return;
    
    // Show all routes with their original colors and widths
    for (let i = 0; i < routesRef.current.length; i++) {
      const layerId = `sea-route-layer-${i}`;
      if (!mapRef.current.getLayer(layerId)) continue;
      
      const colors = ['#22d3ee', '#38bdf8', '#60a5fa'];
      mapRef.current.setPaintProperty(layerId, 'line-color', colors[i % colors.length]);
      mapRef.current.setPaintProperty(layerId, 'line-width', i === 0 ? 3.5 : 2.5);
      mapRef.current.setPaintProperty(layerId, 'line-opacity', 0.95);
    }
  };

  const getRouteInfo = () => {
    if (!window.turf || routesRef.current.length === 0) return [];
    
    const turf = window.turf;
    let shortestIdx = 0;
    let shortestLength = Infinity;
    
    // Find the shortest route first
    routesRef.current.forEach((feature, idx) => {
      const len = turf.length(feature, { units: 'kilometers' });
      if (len < shortestLength) {
        shortestLength = len;
        shortestIdx = idx;
      }
    });
    
    return routesRef.current.map((feature, idx) => {
      const lengthKm = turf.length(feature, { units: 'kilometers' });
      const lengthNm = (lengthKm / 1.852).toFixed(1);
      
      // Get route characteristics
      const coords = feature.geometry.coordinates;
      const startPoint = coords[0];
      const endPoint = coords[coords.length - 1];
      
      // Calculate bearing
      const start = turf.point(startPoint);
      const end = turf.point(endPoint);
      const bearing = turf.bearing(start, end);
      
      return {
        id: idx + 1,
        lengthKm: lengthKm.toFixed(1),
        lengthNm,
        bearing: bearing.toFixed(1),
        coordinates: coords.length,
        isShortest: idx === shortestIdx
      };
    });
  };

  const togglePoints = () => {
    const newVisible = !arePointsVisible;
    setArePointsVisible(newVisible);
    if (!mapRef.current) return;
    const payload = lastSearch;
    if (!payload) return;
    if (newVisible) {
      if (payload.mode === 'coords') {
        const { source, destination } = payload.coords;
        upsertMarker('source', [source.lng, source.lat]);
        upsertMarker('destination', [destination.lng, destination.lat]);
      } else if (payload.mode === 'place') {
        // Not storing resolved coords; re-geocode quickly
        Promise.all([
          geocodePlace(payload.places.source || ''),
          geocodePlace(payload.places.destination || ''),
        ])
          .then(([s, d]) => {
            upsertMarker('source', [s.lng, s.lat]);
            upsertMarker('destination', [d.lng, d.lat]);
          })
          .catch(() => {});
      }
    } else {
      removeMarkers();
    }
  };

  const clearRoute = () => {
    if (!mapRef.current) return;
    removeMarkers();
    setArePointsVisible(false);
    const routeSourceId = 'sea-route-source';
    const routeLayerId = 'sea-route-layer';
    // Remove any old single-route ids
    if (mapRef.current.getLayer(routeLayerId)) mapRef.current.removeLayer(routeLayerId);
    if (mapRef.current.getSource(routeSourceId)) mapRef.current.removeSource(routeSourceId);
    // Remove alternative routes
    for (let i = 0; i < 3; i++) {
      const srcId = `sea-route-source-${i}`;
      const layerId = `sea-route-layer-${i}`;
      if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
    }
    routesRef.current = [];
    setRouteAltCount(0);
    if (shipMarkerRef.current) {
      shipMarkerRef.current.remove();
      shipMarkerRef.current = null;
    }
    // Port areas removed from app per requirements
    // Remove suggestions
    ['source', 'destination'].forEach((role) => {
      const srcId = `port-suggest-${role}`;
      if (mapRef.current.getLayer(`${srcId}-points`)) mapRef.current.removeLayer(`${srcId}-points`);
      if (mapRef.current.getLayer(`${srcId}-labels`)) mapRef.current.removeLayer(`${srcId}-labels`);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
    });
    // Remove multi-destination routes and destination markers
    for (let k = 0; k < 8; k++) {
      const layerId = `multi-dest-route-layer-${k}`;
      const srcId = `multi-dest-route-source-${k}`;
      if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
      const dstPt = `multi-dest-point-${k}`;
      if (mapRef.current.getLayer(`${dstPt}-circle`)) mapRef.current.removeLayer(`${dstPt}-circle`);
      if (mapRef.current.getLayer(`${dstPt}-label`)) mapRef.current.removeLayer(`${dstPt}-label`);
      if (mapRef.current.getSource(dstPt)) mapRef.current.removeSource(dstPt);
    }
    for (let k = 0; k < 8; k++) {
      const layerId = `backend-multi-route-layer-${k}`;
      const srcId = `backend-multi-route-source-${k}`;
      if (mapRef.current.getLayer(layerId)) mapRef.current.removeLayer(layerId);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
    }
    multiDestMetaRef.current = [];
  };

  // Removed port area rendering per latest requirements

  const drawPortSuggestions = async (text, role) => {
    try {
      if (!mapRef.current) return;
      const srcId = `port-suggest-${role}`;
      if (!text || text.trim().length < 2) {
        if (mapRef.current.getLayer(`${srcId}-points`)) mapRef.current.removeLayer(`${srcId}-points`);
        if (mapRef.current.getLayer(`${srcId}-labels`)) mapRef.current.removeLayer(`${srcId}-labels`);
        if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);
        return;
      }
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=8&countrycodes=IN&q=${encodeURIComponent(text + ' port')}`;
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
      if (!res.ok) return;
      const rows = await res.json();
      const features = rows.map((r) => ({
        type: 'Feature',
        properties: { name: r.display_name },
        geometry: { type: 'Point', coordinates: [parseFloat(r.lon), parseFloat(r.lat)] },
      }));
      const fc = { type: 'FeatureCollection', features };

      if (mapRef.current.getLayer(`${srcId}-points`)) mapRef.current.removeLayer(`${srcId}-points`);
      if (mapRef.current.getLayer(`${srcId}-labels`)) mapRef.current.removeLayer(`${srcId}-labels`);
      if (mapRef.current.getSource(srcId)) mapRef.current.removeSource(srcId);

      mapRef.current.addSource(srcId, { type: 'geojson', data: fc });
      mapRef.current.addLayer({
        id: `${srcId}-points`,
        type: 'circle',
        source: srcId,
        paint: {
          'circle-radius': 4,
          'circle-color': role === 'source' ? '#38bdf8' : '#fbbf24',
          'circle-stroke-color': '#0f172a',
          'circle-stroke-width': 1,
        },
      });
      mapRef.current.addLayer({
        id: `${srcId}-labels`,
        type: 'symbol',
        source: srcId,
        layout: { 'text-field': ['get', 'name'], 'text-size': 10, 'text-offset': [0, 1.2] },
        paint: { 'text-color': '#cbd5e1', 'text-halo-color': '#0f172a', 'text-halo-width': 1 },
      });
    } catch (e) {
      // no-op
    }
  };

  const predictBestRoute = () => {
    if (!mapRef.current || !window.turf || routesRef.current.length === 0) return;
    const turf = window.turf;
    let bestIdx = 0;
    let bestLen = Infinity;
    routesRef.current.forEach((feature, idx) => {
      const len = turf.length(feature, { units: 'kilometers' });
      if (len < bestLen) {
        bestLen = len;
        bestIdx = idx;
      }
    });
    for (let i = 0; i < routesRef.current.length; i++) {
      const layerId = `sea-route-layer-${i}`;
      if (!mapRef.current.getLayer(layerId)) continue;
      mapRef.current.setPaintProperty(layerId, 'line-color', i === bestIdx ? '#22c55e' : '#64748b');
      mapRef.current.setPaintProperty(layerId, 'line-width', i === bestIdx ? 4.5 : 2);
      mapRef.current.setPaintProperty(layerId, 'line-opacity', i === bestIdx ? 1.0 : 0.6);
    }
  };

  return (
    <div className="relative h-screen bg-black text-white">
      <div className="absolute top-4 w-full p-4 z-10">
        <SearchArea
          onSearch={handleSearch}
          onPredict={showShortestRoute}
          collapsed={isCollapsed}
          onToggle={() => setIsCollapsed((v) => !v)}
          onSourceChanged={(text) => drawPortSuggestions(text, 'source')}
          onDestinationChanged={(text) => drawPortSuggestions(text, 'destination')}
          hasRoutes={routeAltCount > 0}
        />
      </div>
      <div className="h-full">
        <div ref={mapContainerRef} className="w-full h-full" />
      </div>
      {/* Options overlay after search */}
      {lastSearch && (
        <div className="absolute bottom-4 right-4 z-10 bg-gray-900/90 border border-gray-700 rounded-md p-3 space-x-2">
          {routeAltCount > 0 && (
            <>
              <button
                onClick={predictBestRoute}
                className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-700"
              >
                Highlight Shortest
              </button>
              <button
                onClick={showAllRoutes}
                className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700"
              >
                Show All Routes
              </button>
              <span className="text-xs text-gray-300 ml-2">
                {routeDistancesNm.length > 0
                  ? routeDistancesNm
                      .map((nm, idx) => `R${idx + 1}: ${nm.toFixed(1)} nm`)
                      .join(' | ')
                  : ''}
              </span>
            </>
          )}
          <button
            onClick={togglePoints}
            className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700"
          >
            {arePointsVisible ? 'Hide Points' : 'Show Points'}
          </button>
          <button
            onClick={clearRoute}
            className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-700"
          >
            Clear Route
          </button>
          <button
            onClick={() => {
              clearRoute();
              setIsCollapsed(false);
              setLastSearch(null);
            }}
            className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-700"
          >
            New Search
          </button>
        </div>
      )}

      {/* Navigation Indicator */}
      {isNavigating && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          <span className="text-sm font-medium">Navigating to route area...</span>
        </div>
      )}

      {/* Countdown Display */}
      {countdown > 0 && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 bg-amber-600 text-white px-6 py-3 rounded-lg shadow-lg text-center">
          <div className="text-2xl font-bold mb-1">{countdown}</div>
          <div className="text-sm">Navigating in {countdown} second{countdown !== 1 ? 's' : ''}...</div>
        </div>
      )}

      {/* Route Generation Indicator */}
      {lastSearch && countdown === 0 && !isNavigating && routeAltCount === 0 && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          <span className="text-sm font-medium">Generating water-only routes...</span>
        </div>
      )}

      {/* Navigation Success Toast */}
      {!isNavigating && lastSearch && routeAltCount > 0 && (
        <div className="absolute top-24 left-1/2 transform -translate-x-1/2 z-20 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg">
          <span className="text-sm font-medium">✓ {routeAltCount} water-only route{routeAltCount !== 1 ? 's' : ''} generated successfully</span>
        </div>
      )}

      {/* Enhanced Route Information Panel */}
      {routeAltCount > 0 && (
        <div className="absolute top-20 left-4 z-10 bg-gray-900/90 border border-gray-700 rounded-md p-4 max-w-sm">
          <h3 className="text-lg font-semibold mb-3 text-white">India Sea Routes</h3>
          
          {/* Best Route Highlight */}
          {routesRef.current.length > 0 && (
            <div className="bg-green-900/40 p-3 rounded border border-green-600 mb-3">
              <div className="text-sm text-green-200 space-y-1">
                <div className="flex justify-between">
                  <span>Best Route:</span>
                  <span className="font-semibold">{routesRef.current[0].properties.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Score:</span>
                  <span className="font-semibold text-green-400">
                    {routesRef.current[0].properties.overall_score.toFixed(1)}/100
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Distance:</span>
                  <span className="font-semibold text-blue-400">
                    {routesRef.current[0].properties.distance_nm.toFixed(1)} nm
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Fuel Efficiency:</span>
                  <span className="font-semibold text-yellow-400">
                    {routesRef.current[0].properties.fuel_efficiency.rating}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Safety:</span>
                  <span className="font-semibold text-green-400">
                    {routesRef.current[0].properties.safety_rating.rating}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {routesRef.current.map((routeFeature, idx) => {
              const route = routeFeature.properties;
              const isBest = idx === 0;
              
              return (
                <div key={route.id} className={`p-3 rounded border ${
                  isBest ? 'bg-green-900/60 border-green-500' : 'bg-gray-800/80 border-gray-600'
                }`}>
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center space-x-2">
                      <span className={`font-medium ${
                        isBest ? 'text-green-400' : 
                        route.type === 'weather_avoidance' ? 'text-blue-400' : 
                        'text-emerald-400'
                      }`}>
                        {route.name}
                      </span>
                      {isBest && (
                        <span className="text-xs bg-green-600 text-white px-2 py-1 rounded-full">
                          Best
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-gray-300">{route.distance_nm.toFixed(1)} nm</span>
                  </div>
                  
                  <div className="text-xs text-gray-400 space-y-1">
                    <div>Time: {route.estimated_time_hours.toFixed(1)} hours</div>
                    <div>Fuel: {route.fuel_consumption_kg.toFixed(0)} kg</div>
                    <div>Efficiency: {route.fuel_efficiency.rating}</div>
                    <div>Safety: {route.safety_rating.rating}</div>
                    <div>Weather: {route.weather_conditions.stormRisk} risk</div>
                    <div>Waves: {route.weather_conditions.waveHeight.toFixed(1)}m</div>
                    <div>Wind: {route.weather_conditions.windSpeed.toFixed(1)} knots</div>
                  </div>
                  
                  <p className="text-xs mt-2 text-gray-500">{route.description}</p>
                </div>
              );
            })}
          </div>
          
          <div className="mt-3 pt-3 border-t border-gray-600">
            <div className="text-xs text-gray-300">
              <div className="text-center text-blue-300 font-medium mb-2">
                🌊 Click on routes for detailed analysis
              </div>
              <div className="text-center text-green-400 text-xs">
                Routes optimized for Indian waters with weather & fuel analysis
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapArea;
