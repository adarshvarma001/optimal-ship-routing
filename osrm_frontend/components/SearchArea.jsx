import React, { useState, useEffect } from 'react';
import { indiaPorts, calculateDistance, generateWeatherData, calculateFuelEfficiency, calculateSafetyRating } from '../src/data/indiaPorts.js';

const SearchArea = ({ onSearch, onPredict, collapsed = false, onToggle, hasRoutes = false }) => {
  const [sourceLat, setSourceLat] = useState('');
  const [sourceLng, setSourceLng] = useState('');
  const [destinationLat, setDestinationLat] = useState('');
  const [destinationLng, setDestinationLng] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  
  // Port suggestion states
  const [sourcePort, setSourcePort] = useState('');
  const [destinationPort, setDestinationPort] = useState('');
  const [sourceSuggestions, setSourceSuggestions] = useState([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState([]);
  const [showSourceSuggestions, setShowSourceSuggestions] = useState(false);
  const [showDestinationSuggestions, setShowDestinationSuggestions] = useState(false);
  const [searchMode, setSearchMode] = useState('ports'); // Default to ports mode for India focus

  // Get port suggestions from India ports data
  const getPortSuggestions = (query, type) => {
    if (query.length < 2) {
      if (type === 'source') {
        setSourceSuggestions([]);
      } else {
        setDestinationSuggestions([]);
      }
      return;
    }
    
    const filteredPorts = indiaPorts.filter(port => 
      port.name.toLowerCase().includes(query.toLowerCase()) ||
      port.state.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 8); // Limit to 8 suggestions
    
    if (type === 'source') {
      setSourceSuggestions(filteredPorts);
    } else {
      setDestinationSuggestions(filteredPorts);
    }
  };

  // Handle source port input change
  const handleSourcePortChange = (e) => {
    const value = e.target.value;
    setSourcePort(value);
    
    getPortSuggestions(value, 'source');
    setShowSourceSuggestions(value.length >= 2);
  };

  // Handle destination port input change
  const handleDestinationPortChange = (e) => {
    const value = e.target.value;
    setDestinationPort(value);
    
    getPortSuggestions(value, 'destination');
    setShowDestinationSuggestions(value.length >= 2);
  };

  // Select a port suggestion
  const selectPortSuggestion = (suggestion, type) => {
    console.log('selectPortSuggestion called:', suggestion.name, type);
    if (type === 'source') {
      setSourcePort(suggestion.name);
      setSourceLat(suggestion.latitude.toString());
      setSourceLng(suggestion.longitude.toString());
      setShowSourceSuggestions(false);
      setSourceSuggestions([]);
      console.log('Source port set to:', suggestion.name);
    } else {
      setDestinationPort(suggestion.name);
      setDestinationLat(suggestion.latitude.toString());
      setDestinationLng(suggestion.longitude.toString());
      setShowDestinationSuggestions(false);
      setDestinationSuggestions([]);
      console.log('Destination port set to:', suggestion.name);
    }
  };

  // Handle suggestion click with proper event handling
  const handleSuggestionClick = (suggestion, type, event) => {
    event.preventDefault();
    event.stopPropagation();
    console.log('Suggestion clicked:', suggestion.name, type);
    selectPortSuggestion(suggestion, type);
  };

  const validateInputs = () => {
    if (searchMode === 'coordinates') {
      const sLat = parseFloat(sourceLat);
      const sLng = parseFloat(sourceLng);
      const dLat = parseFloat(destinationLat);
      const dLng = parseFloat(destinationLng);

      if (isNaN(sLat) || isNaN(sLng) || isNaN(dLat) || isNaN(dLng)) {
        return { valid: false, message: 'Please enter valid coordinates' };
      }

      if (sLat < -90 || sLat > 90 || dLat < -90 || dLat > 90) {
        return { valid: false, message: 'Latitude must be between -90 and 90' };
      }

      if (sLng < -180 || sLng > 180 || dLng < -180 || dLng > 180) {
        return { valid: false, message: 'Longitude must be between -180 and 180' };
      }
    } else {
      if (!sourcePort.trim() || !destinationPort.trim()) {
        return { valid: false, message: 'Please select both source and destination ports' };
      }
    }

    return { valid: true };
  };

  // Calculate multiple sea routes with weather analysis
  const calculateSeaRoutes = (sourceLat, sourceLng, destLat, destLng) => {
    const routes = [];
    
    // Route 1: Direct Route (Shortest Distance)
    const directDistance = calculateDistance(sourceLat, sourceLng, destLat, destLng);
    const directWeather = generateWeatherData();
    const directFuel = calculateFuelEfficiency(directDistance, directWeather);
    const directSafety = calculateSafetyRating(directWeather);
    
    routes.push({
      id: 1,
      name: "Direct Route",
      type: "shortest",
      coordinates: [
        [sourceLng, sourceLat],
        [destLng, destLat]
      ],
      distance_km: directDistance,
      distance_nm: directDistance / 1.852,
      estimated_time_hours: directDistance / 15,
      fuel_consumption_kg: directFuel.consumption,
      fuel_efficiency: directFuel,
      weather_conditions: directWeather,
      safety_rating: directSafety,
      overall_score: (directFuel.efficiency * 100 + directSafety.score) / 2,
      description: "Most direct path between ports"
    });
    
    // Route 2: Northern Route (Weather Avoidance)
    const midLat = (sourceLat + destLat) / 2;
    const midLng = (sourceLng + destLng) / 2;
    
    // Add waypoints slightly north for weather avoidance
    const waypoint1 = [midLng - 0.5, midLat + 1];
    const waypoint2 = [midLng + 0.3, midLat + 0.5];
    
    const northernCoords = [
      [sourceLng, sourceLat],
      waypoint1,
      waypoint2,
      [destLng, destLat]
    ];
    
    const northernDistance = calculateRouteDistance(northernCoords);
    const northernWeather = generateWeatherData();
    northernWeather.stormRisk = "low"; // Better weather avoidance
    northernWeather.waveHeight = Math.min(northernWeather.waveHeight, 2.5);
    
    const northernFuel = calculateFuelEfficiency(northernDistance, northernWeather);
    const northernSafety = calculateSafetyRating(northernWeather);
    
    routes.push({
      id: 2,
      name: "Northern Route",
      type: "weather_avoidance",
      coordinates: northernCoords,
      distance_km: northernDistance,
      distance_nm: northernDistance / 1.852,
      estimated_time_hours: northernDistance / 14,
      fuel_consumption_kg: northernFuel.consumption,
      fuel_efficiency: northernFuel,
      weather_conditions: northernWeather,
      safety_rating: northernSafety,
      overall_score: (northernFuel.efficiency * 100 + northernSafety.score) / 2,
      description: "Northern route avoiding potential storm areas"
    });
    
    // Route 3: Southern Route (Fuel Efficient)
    const waypoint3 = [midLng + 0.5, midLat - 1];
    const waypoint4 = [midLng - 0.3, midLat - 0.5];
    
    const southernCoords = [
      [sourceLng, sourceLat],
      waypoint3,
      waypoint4,
      [destLng, destLat]
    ];
    
    const southernDistance = calculateRouteDistance(southernCoords);
    const southernWeather = generateWeatherData();
    southernWeather.currentSpeed = Math.min(southernWeather.currentSpeed, 1.5); // Favorable currents
    southernWeather.windSpeed = Math.min(southernWeather.windSpeed, 15);
    
    const southernFuel = calculateFuelEfficiency(southernDistance, southernWeather);
    const southernSafety = calculateSafetyRating(southernWeather);
    
    routes.push({
      id: 3,
      name: "Southern Route",
      type: "fuel_efficient",
      coordinates: southernCoords,
      distance_km: southernDistance,
      distance_nm: southernDistance / 1.852,
      estimated_time_hours: southernDistance / 16,
      fuel_consumption_kg: southernFuel.consumption,
      fuel_efficiency: southernFuel,
      weather_conditions: southernWeather,
      safety_rating: southernSafety,
      overall_score: (southernFuel.efficiency * 100 + southernSafety.score) / 2,
      description: "Southern route with favorable currents and winds"
    });
    
    // Sort routes by overall score (best first)
    routes.sort((a, b) => b.overall_score - a.overall_score);
    
    return routes;
  };
  
  // Calculate total distance for a route with multiple waypoints
  const calculateRouteDistance = (coordinates) => {
    let totalDistance = 0;
    for (let i = 0; i < coordinates.length - 1; i++) {
      const [lon1, lat1] = coordinates[i];
      const [lon2, lat2] = coordinates[i + 1];
      totalDistance += calculateDistance(lat1, lon1, lat2, lon2);
    }
    return totalDistance;
  };

  const handleSearch = async () => {
    const validation = validateInputs();
    if (!validation.valid) {
      console.error('Validation failed:', validation.message);
      return;
    }

    setIsSearching(true);
    
    try {
      let sourceLat, sourceLng, destLat, destLng;
      
      if (searchMode === 'coordinates') {
        sourceLat = parseFloat(sourceLat);
        sourceLng = parseFloat(sourceLng);
        destLat = parseFloat(destinationLat);
        destLng = parseFloat(destinationLng);
      } else {
        // Get coordinates from selected ports
        const sourcePortData = indiaPorts.find(port => port.name === sourcePort);
        const destPortData = indiaPorts.find(port => port.name === destinationPort);
        
        if (!sourcePortData || !destPortData) {
          console.error('Invalid port selection');
          return;
        }
        
        sourceLat = sourcePortData.latitude;
        sourceLng = sourcePortData.longitude;
        destLat = destPortData.latitude;
        destLng = destPortData.longitude;
      }
      
      // Calculate multiple sea routes
      const routes = calculateSeaRoutes(sourceLat, sourceLng, destLat, destLng);
      
      const payload = {
        mode: searchMode,
        coords: {
          source: { lat: sourceLat, lng: sourceLng },
          destination: { lat: destLat, lng: destLng },
        },
        routes: routes,
        best_route: routes[0] // First route is the best one
      };
      
      console.log('Calculated sea routes:', routes);
      console.log('Best route:', routes[0]);
      console.log('Payload being sent:', payload);
      
      if (onSearch) {
        console.log('Calling onSearch with payload');
        await onSearch(payload);
      } else {
        console.error('onSearch function not provided');
      }
    } catch (error) {
      console.error('Search failed:', error);
      // Error will be handled by the parent component
    } finally {
      setIsSearching(false);
    }
  };

  const handlePredict = () => {
    const validation = validateInputs();
    if (!validation.valid) {
      console.error('Validation failed:', validation.message);
      return;
    }

    let payload;
    
    if (searchMode === 'coordinates') {
      const sLat = parseFloat(sourceLat);
      const sLng = parseFloat(sourceLng);
      const dLat = parseFloat(destinationLat);
      const dLng = parseFloat(destinationLng);
      
      payload = {
        mode: 'coords',
        coords: {
          source: { lat: sLat, lng: sLng },
          destination: { lat: dLat, lng: dLng },
        },
      };
    } else {
      payload = {
        mode: 'ports',
        source_port: sourcePort,
        destination_port: destinationPort,
      };
    }
    
    console.log('Predicting route', payload);
    if (onPredict) onPredict(payload);
  };

  if (collapsed) {
    return (
      <div className="bg-gray-800 text-white p-2 rounded-lg shadow-lg flex items-center justify-center">
        <button
          onClick={onToggle}
          className="p-2 hover:bg-gray-700 rounded"
          aria-label="Expand search"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 text-white p-4 rounded-lg shadow-lg w-96">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">Ship Route Finder</h2>
        <button 
          onClick={onToggle}
          className="p-1 hover:bg-gray-700 rounded"
          aria-label="Collapse search"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      
      {/* Search Mode Toggle */}
      <div className="flex mb-4 bg-gray-700 rounded-lg p-1">
        <button
          onClick={() => setSearchMode('coordinates')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            searchMode === 'coordinates' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-300 hover:text-white'
          }`}
        >
          Coordinates
        </button>
        <button
          onClick={() => setSearchMode('ports')}
          className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
            searchMode === 'ports' 
              ? 'bg-blue-600 text-white' 
              : 'text-gray-300 hover:text-white'
          }`}
        >
          Ports
        </button>
      </div>
      
      <div className="space-y-4">
        {/* Source Input */}
        <div className="space-y-2">
          <h3 className="font-semibold">Source</h3>
          
          {searchMode === 'coordinates' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Latitude</label>
                <input
                  type="number"
                  placeholder="e.g., 18.92"
                  className="w-full p-2 bg-gray-700 rounded"
                  value={sourceLat}
                  onChange={(e) => setSourceLat(e.target.value)}
                  step="any"
                  min="-90"
                  max="90"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Longitude</label>
                <input
                  type="number"
                  placeholder="e.g., 72.85"
                  className="w-full p-2 bg-gray-700 rounded"
                  value={sourceLng}
                  onChange={(e) => setSourceLng(e.target.value)}
                  step="any"
                  min="-180"
                  max="180"
                />
              </div>
            </div>
          ) : (
            <div className="relative">
              <input
                type="text"
                placeholder="Type port name (e.g., Mumbai)"
                className="w-full p-2 bg-gray-700 rounded"
                value={sourcePort}
                onChange={handleSourcePortChange}
                onFocus={() => setShowSourceSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSourceSuggestions(false), 300)}
              />
              
              {/* Port Suggestions */}
              {showSourceSuggestions && sourceSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-gray-700 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                  {sourceSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      className="w-full text-left p-3 hover:bg-gray-600 border-b border-gray-600 last:border-b-0"
                      onMouseDown={(e) => handleSuggestionClick(suggestion, 'source', e)}
                      onClick={(e) => e.preventDefault()}
                    >
                      <div className="font-medium text-white">{suggestion.name}</div>
                      <div className="text-sm text-gray-400">{suggestion.state} • {suggestion.type}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Destination Input */}
        <div className="space-y-2">
          <h3 className="font-semibold">Destination</h3>
          
          {searchMode === 'coordinates' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Latitude</label>
                <input
                  type="number"
                  placeholder="e.g., 13.08"
                  className="w-full p-2 bg-gray-700 rounded"
                  value={destinationLat}
                  onChange={(e) => setDestinationLat(e.target.value)}
                  step="any"
                  min="-90"
                  max="90"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Longitude</label>
                <input
                  type="number"
                  placeholder="e.g., 80.27"
                  className="w-full p-2 bg-gray-700 rounded"
                  value={destinationLng}
                  onChange={(e) => setDestinationLng(e.target.value)}
                  step="any"
                  min="-180"
                  max="180"
                />
              </div>
            </div>
          ) : (
            <div className="relative">
              <input
                type="text"
                placeholder="Type port name (e.g., Chennai)"
                className="w-full p-2 bg-gray-700 rounded"
                value={destinationPort}
                onChange={handleDestinationPortChange}
                onFocus={() => setShowDestinationSuggestions(true)}
                onBlur={() => setTimeout(() => setShowDestinationSuggestions(false), 300)}
              />
              
              {/* Port Suggestions */}
              {showDestinationSuggestions && destinationSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-gray-700 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                  {destinationSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      className="w-full text-left p-3 hover:bg-gray-600 border-b border-gray-600 last:border-b-0"
                      onMouseDown={(e) => handleSuggestionClick(suggestion, 'destination', e)}
                      onClick={(e) => e.preventDefault()}
                    >
                      <div className="font-medium text-white">{suggestion.name}</div>
                      <div className="text-sm text-gray-400">{suggestion.state} • {suggestion.type}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="flex space-x-2 pt-2">
          <button
            onClick={handleSearch}
            disabled={isSearching}
            className={`px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded flex-1 flex items-center justify-center ${
              isSearching ? 'opacity-75 cursor-not-allowed' : ''
            }`}
          >
            {isSearching ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Searching...
              </>
            ) : 'Find Route'}
          </button>
          
          {hasRoutes && (
            <button
              onClick={handlePredict}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded flex items-center justify-center"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clipRule="evenodd" />
              </svg>
              Predict
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchArea;
