import React, { useState, useEffect } from 'react';
import { indiaPorts, calculateDistance, generateWeatherData, calculateFuelEfficiency, calculateSafetyRating } from './data/indiaPorts.js';

const Rescue = () => {
  const [emergencyLocation, setEmergencyLocation] = useState('');
  const [selectedPort, setSelectedPort] = useState('');
  const [emergencyType, setEmergencyType] = useState('medical');
  const [isSearching, setIsSearching] = useState(false);
  const [rescueRoutes, setRescueRoutes] = useState([]);
  const [showRoutes, setShowRoutes] = useState(false);

  const emergencyTypes = [
    { value: 'medical', label: 'Medical Emergency', icon: '🏥' },
    { value: 'mechanical', label: 'Mechanical Failure', icon: '⚙️' },
    { value: 'weather', label: 'Weather Distress', icon: '🌪️' },
    { value: 'navigation', label: 'Navigation Emergency', icon: '🧭' },
    { value: 'fire', label: 'Fire/Safety', icon: '🔥' },
    { value: 'collision', label: 'Collision Damage', icon: '💥' }
  ];

  const getPortSuggestions = (query) => {
    if (query.length < 2) return [];
    
    return indiaPorts.filter(port => 
      port.name.toLowerCase().includes(query.toLowerCase()) ||
      port.state.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 8);
  };

  const calculateEmergencyRoutes = (emergencyLat, emergencyLng, rescuePort) => {
    const routes = [];
    
    // Route 1: Direct Emergency Route (Fastest)
    const directDistance = calculateDistance(emergencyLat, emergencyLng, rescuePort.latitude, rescuePort.longitude);
    const directWeather = generateWeatherData();
    const directFuel = calculateFuelEfficiency(directDistance, directWeather);
    const directSafety = calculateSafetyRating(directWeather);
    
    routes.push({
      id: 1,
      name: "Emergency Direct Route",
      type: "emergency_direct",
      coordinates: [
        [emergencyLng, emergencyLat],
        [rescuePort.longitude, rescuePort.latitude]
      ],
      distance_km: directDistance,
      distance_nm: directDistance / 1.852,
      estimated_time_hours: directDistance / 25, // Faster speed for emergency
      fuel_consumption_kg: directFuel.consumption,
      fuel_efficiency: directFuel,
      weather_conditions: directWeather,
      safety_rating: directSafety,
      emergency_priority: 'high',
      description: "Fastest route for emergency response"
    });
    
    // Route 2: Weather-Safe Emergency Route
    const midLat = (emergencyLat + rescuePort.latitude) / 2;
    const midLng = (emergencyLng + rescuePort.longitude) / 2;
    
    const waypoint1 = [midLng - 0.3, midLat + 0.8];
    const waypoint2 = [midLng + 0.2, midLat + 0.5];
    
    const safeCoords = [
      [emergencyLng, emergencyLat],
      waypoint1,
      waypoint2,
      [rescuePort.longitude, rescuePort.latitude]
    ];
    
    const safeDistance = calculateRouteDistance(safeCoords);
    const safeWeather = generateWeatherData();
    safeWeather.stormRisk = "low";
    safeWeather.waveHeight = Math.min(safeWeather.waveHeight, 2.0);
    
    const safeFuel = calculateFuelEfficiency(safeDistance, safeWeather);
    const safeSafety = calculateSafetyRating(safeWeather);
    
    routes.push({
      id: 2,
      name: "Weather-Safe Emergency Route",
      type: "emergency_safe",
      coordinates: safeCoords,
      distance_km: safeDistance,
      distance_nm: safeDistance / 1.852,
      estimated_time_hours: safeDistance / 22,
      fuel_consumption_kg: safeFuel.consumption,
      fuel_efficiency: safeFuel,
      weather_conditions: safeWeather,
      safety_rating: safeSafety,
      emergency_priority: 'medium',
      description: "Safer route avoiding severe weather conditions"
    });
    
    // Route 3: Coastal Emergency Route (Near shore support)
    const waypoint3 = [midLng + 0.5, midLat - 0.8];
    const waypoint4 = [midLng - 0.2, midLat - 0.5];
    
    const coastalCoords = [
      [emergencyLng, emergencyLat],
      waypoint3,
      waypoint4,
      [rescuePort.longitude, rescuePort.latitude]
    ];
    
    const coastalDistance = calculateRouteDistance(coastalCoords);
    const coastalWeather = generateWeatherData();
    coastalWeather.visibility = Math.max(coastalWeather.visibility, 12); // Better visibility
    
    const coastalFuel = calculateFuelEfficiency(coastalDistance, coastalWeather);
    const coastalSafety = calculateSafetyRating(coastalWeather);
    
    routes.push({
      id: 3,
      name: "Coastal Emergency Route",
      type: "emergency_coastal",
      coordinates: coastalCoords,
      distance_km: coastalDistance,
      distance_nm: coastalDistance / 1.852,
      estimated_time_hours: coastalDistance / 20,
      fuel_consumption_kg: coastalFuel.consumption,
      fuel_efficiency: coastalFuel,
      weather_conditions: coastalWeather,
      safety_rating: coastalSafety,
      emergency_priority: 'medium',
      description: "Coastal route with better visibility and support access"
    });
    
    // Sort by emergency priority and time
    routes.sort((a, b) => {
      if (a.emergency_priority === 'high' && b.emergency_priority !== 'high') return -1;
      if (b.emergency_priority === 'high' && a.emergency_priority !== 'high') return 1;
      return a.estimated_time_hours - b.estimated_time_hours;
    });
    
    return routes;
  };

  const calculateRouteDistance = (coordinates) => {
    let totalDistance = 0;
    for (let i = 0; i < coordinates.length - 1; i++) {
      const [lon1, lat1] = coordinates[i];
      const [lon2, lat2] = coordinates[i + 1];
      totalDistance += calculateDistance(lat1, lon1, lat2, lon2);
    }
    return totalDistance;
  };

  const handleEmergencySearch = async () => {
    if (!emergencyLocation || !selectedPort) {
      console.error('Please provide emergency location and rescue port');
      return;
    }

    setIsSearching(true);
    
    try {
      // Parse emergency location (assuming lat,lng format or port name)
      let emergencyLat, emergencyLng;
      
      if (emergencyLocation.includes(',')) {
        const [lat, lng] = emergencyLocation.split(',').map(Number);
        emergencyLat = lat;
        emergencyLng = lng;
      } else {
        // Try to find port by name
        const port = indiaPorts.find(p => p.name.toLowerCase().includes(emergencyLocation.toLowerCase()));
        if (port) {
          emergencyLat = port.latitude;
          emergencyLng = port.longitude;
        } else {
          console.error('Emergency location not found');
          return;
        }
      }

      const rescuePort = indiaPorts.find(port => port.name === selectedPort);
      if (!rescuePort) {
        console.error('Rescue port not found');
        return;
      }

      const routes = calculateEmergencyRoutes(emergencyLat, emergencyLng, rescuePort);
      setRescueRoutes(routes);
      setShowRoutes(true);
      
    } catch (error) {
      console.error('Emergency route calculation failed:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const [portSuggestions, setPortSuggestions] = useState([]);
  const [showPortSuggestions, setShowPortSuggestions] = useState(false);

  const handlePortChange = (e) => {
    const value = e.target.value;
    setSelectedPort(value);
    
    const suggestions = getPortSuggestions(value);
    setPortSuggestions(suggestions);
    setShowPortSuggestions(value.length >= 2);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">🚨 Emergency Rescue Routes</h1>
          <p className="text-gray-400">Calculate fastest and safest routes for maritime emergencies</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Emergency Input Panel */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Emergency Details</h2>
              
              {/* Emergency Type */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Emergency Type</label>
                <select
                  value={emergencyType}
                  onChange={(e) => setEmergencyType(e.target.value)}
                  className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600"
                >
                  {emergencyTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.icon} {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Emergency Location */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Emergency Location</label>
                <input
                  type="text"
                  placeholder="Enter coordinates (lat,lng) or port name"
                  className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600"
                  value={emergencyLocation}
                  onChange={(e) => setEmergencyLocation(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">Example: 18.9339,72.8531 or Mumbai</p>
              </div>

              {/* Rescue Port */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Nearest Rescue Port</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Type port name..."
                    className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600"
                    value={selectedPort}
                    onChange={handlePortChange}
                    onFocus={() => setShowPortSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowPortSuggestions(false), 200)}
                  />
                  
                  {showPortSuggestions && portSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-gray-700 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                      {portSuggestions.map((suggestion, index) => (
                        <button
                          key={index}
                          className="w-full text-left p-3 hover:bg-gray-600 border-b border-gray-600 last:border-b-0"
                          onClick={() => {
                            setSelectedPort(suggestion.name);
                            setShowPortSuggestions(false);
                            setPortSuggestions([]);
                          }}
                        >
                          <div className="font-medium text-white">{suggestion.name}</div>
                          <div className="text-sm text-gray-400">{suggestion.state} • {suggestion.type}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleEmergencySearch}
                disabled={isSearching}
                className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
              >
                {isSearching ? 'Calculating Emergency Routes...' : '🚨 Find Emergency Routes'}
              </button>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2">
            {showRoutes && rescueRoutes.length > 0 ? (
              <div className="space-y-4">
                <div className="bg-red-900/40 p-4 rounded-lg border border-red-600">
                  <h3 className="text-lg font-semibold text-red-200 mb-2">
                    🚨 Emergency Response Routes
                  </h3>
                  <p className="text-red-300 text-sm">
                    Emergency Type: {emergencyTypes.find(t => t.value === emergencyType)?.label}
                  </p>
                </div>

                {rescueRoutes.map((route, index) => (
                  <div key={route.id} className={`p-4 rounded-lg border ${
                    index === 0 ? 'bg-green-900/40 border-green-600' : 'bg-gray-800 border-gray-600'
                  }`}>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-semibold text-lg">
                          {index === 0 ? '🏆 Recommended Route' : route.name}
                        </h4>
                        <p className="text-sm text-gray-400">{route.description}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-green-400">
                          {route.estimated_time_hours.toFixed(1)}h
                        </div>
                        <div className="text-sm text-gray-400">
                          {route.distance_nm.toFixed(1)} nm
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400">Fuel:</span>
                        <div className="font-semibold">{route.fuel_consumption_kg.toFixed(0)} kg</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Safety:</span>
                        <div className="font-semibold text-green-400">{route.safety_rating.rating}</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Weather:</span>
                        <div className="font-semibold">{route.weather_conditions.stormRisk} risk</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Waves:</span>
                        <div className="font-semibold">{route.weather_conditions.waveHeight.toFixed(1)}m</div>
                      </div>
                    </div>

                    {index === 0 && (
                      <div className="mt-3 p-3 bg-green-800/30 rounded border border-green-500">
                        <p className="text-green-200 text-sm">
                          ⚡ This route offers the best balance of speed and safety for emergency response
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gray-800 rounded-lg p-8 text-center">
                <div className="text-6xl mb-4">🚨</div>
                <h3 className="text-xl font-semibold mb-2">Emergency Route Calculator</h3>
                <p className="text-gray-400">
                  Enter emergency details to calculate the fastest and safest rescue routes
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Rescue;

