import React, { useState } from 'react';

const SavedMaps = () => {
  const [savedRoutes, setSavedRoutes] = useState([
    {
      id: 1,
      name: 'Mumbai to Chennai - Cargo Route',
      source: 'Mumbai Port',
      destination: 'Chennai Port',
      distance: '645 nm',
      duration: '43 hours',
      fuelEfficiency: 'Excellent',
      safetyRating: 'Very Safe',
      createdAt: '2024-01-15',
      lastUsed: '2024-01-20',
      tags: ['Cargo', 'Frequent', 'Optimized']
    },
    {
      id: 2,
      name: 'Kolkata to Cochin - Weather Route',
      source: 'Kolkata Port',
      destination: 'Cochin Port',
      distance: '1,234 nm',
      duration: '82 hours',
      fuelEfficiency: 'Good',
      safetyRating: 'Safe',
      createdAt: '2024-01-10',
      lastUsed: '2024-01-18',
      tags: ['Weather', 'Monsoon', 'Alternative']
    },
    {
      id: 3,
      name: 'Visakhapatnam to Mumbai - Direct',
      source: 'Visakhapatnam Port',
      destination: 'Mumbai Port',
      distance: '789 nm',
      duration: '52 hours',
      fuelEfficiency: 'Excellent',
      safetyRating: 'Very Safe',
      createdAt: '2024-01-08',
      lastUsed: '2024-01-22',
      tags: ['Direct', 'Fast', 'Preferred']
    }
  ]);

  const [selectedRoute, setSelectedRoute] = useState(null);
  const [filterTag, setFilterTag] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const allTags = ['all', 'Cargo', 'Weather', 'Direct', 'Frequent', 'Monsoon', 'Alternative', 'Fast', 'Optimized', 'Preferred'];

  const filteredRoutes = savedRoutes.filter(route => {
    const matchesSearch = route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         route.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         route.destination.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTag = filterTag === 'all' || route.tags.includes(filterTag);
    
    return matchesSearch && matchesTag;
  });

  const handleDeleteRoute = (id) => {
    if (confirm('Are you sure you want to delete this route?')) {
      setSavedRoutes(routes => routes.filter(route => route.id !== id));
      if (selectedRoute?.id === id) {
        setSelectedRoute(null);
      }
    }
  };

  const handleLoadRoute = (route) => {
    // In a real app, this would load the route on the map
    alert(`Loading route: ${route.name}`);
  };

  const handleDuplicateRoute = (route) => {
    const newRoute = {
      ...route,
      id: Date.now(),
      name: `${route.name} (Copy)`,
      createdAt: new Date().toISOString().split('T')[0],
      lastUsed: null
    };
    setSavedRoutes(routes => [...routes, newRoute]);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">🗺️ Saved Routes</h1>
          <p className="text-gray-400">Manage your favorite maritime routes and navigation plans</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Filters and Search */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Filter Routes</h2>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Search</label>
                <input
                  type="text"
                  placeholder="Search routes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Filter by Tag</label>
                <select
                  value={filterTag}
                  onChange={(e) => setFilterTag(e.target.value)}
                  className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600"
                >
                  {allTags.map(tag => (
                    <option key={tag} value={tag}>
                      {tag === 'all' ? 'All Routes' : tag}
                    </option>
                  ))}
                </select>
              </div>

              <div className="text-sm text-gray-400">
                Showing {filteredRoutes.length} of {savedRoutes.length} routes
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <button className="w-full bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors">
                  📊 Export All Routes
                </button>
                <button className="w-full bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg transition-colors">
                  📥 Import Routes
                </button>
                <button className="w-full bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg transition-colors">
                  📋 Share Route Collection
                </button>
              </div>
            </div>
          </div>

          {/* Route List */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold">Saved Routes</h2>
                <button className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors">
                  ➕ Add New Route
                </button>
              </div>

              {filteredRoutes.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🗺️</div>
                  <h3 className="text-xl font-semibold mb-2">No routes found</h3>
                  <p className="text-gray-400">Try adjusting your search or filters</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRoutes.map(route => (
                    <div
                      key={route.id}
                      className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                        selectedRoute?.id === route.id
                          ? 'bg-blue-900/40 border-blue-600'
                          : 'bg-gray-700 border-gray-600 hover:bg-gray-600'
                      }`}
                      onClick={() => setSelectedRoute(route)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{route.name}</h3>
                          <p className="text-gray-400">
                            {route.source} → {route.destination}
                          </p>
                          
                          <div className="flex flex-wrap gap-2 mt-2">
                            {route.tags.map(tag => (
                              <span
                                key={tag}
                                className="bg-blue-600 px-2 py-1 rounded-full text-xs"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                            <div>
                              <span className="text-gray-400">Distance:</span>
                              <div className="font-semibold">{route.distance}</div>
                            </div>
                            <div>
                              <span className="text-gray-400">Duration:</span>
                              <div className="font-semibold">{route.duration}</div>
                            </div>
                            <div>
                              <span className="text-gray-400">Efficiency:</span>
                              <div className="font-semibold text-green-400">{route.fuelEfficiency}</div>
                            </div>
                            <div>
                              <span className="text-gray-400">Safety:</span>
                              <div className="font-semibold text-blue-400">{route.safetyRating}</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col space-y-2 ml-4">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLoadRoute(route);
                            }}
                            className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm transition-colors"
                          >
                            Load
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateRoute(route);
                            }}
                            className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm transition-colors"
                          >
                            Copy
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRoute(route.id);
                            }}
                            className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      
                      <div className="mt-3 pt-3 border-t border-gray-600 text-xs text-gray-400">
                        Created: {route.createdAt} • Last used: {route.lastUsed || 'Never'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Route Details Modal */}
        {selectedRoute && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold">{selectedRoute.name}</h2>
                <button
                  onClick={() => setSelectedRoute(null)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-400">Source</label>
                    <p className="text-lg">{selectedRoute.source}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400">Destination</label>
                    <p className="text-lg">{selectedRoute.destination}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-700 p-3 rounded">
                    <div className="text-sm text-gray-400">Distance</div>
                    <div className="font-semibold">{selectedRoute.distance}</div>
                  </div>
                  <div className="bg-gray-700 p-3 rounded">
                    <div className="text-sm text-gray-400">Duration</div>
                    <div className="font-semibold">{selectedRoute.duration}</div>
                  </div>
                  <div className="bg-gray-700 p-3 rounded">
                    <div className="text-sm text-gray-400">Fuel Efficiency</div>
                    <div className="font-semibold text-green-400">{selectedRoute.fuelEfficiency}</div>
                  </div>
                  <div className="bg-gray-700 p-3 rounded">
                    <div className="text-sm text-gray-400">Safety</div>
                    <div className="font-semibold text-blue-400">{selectedRoute.safetyRating}</div>
                  </div>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {selectedRoute.tags.map(tag => (
                    <span key={tag} className="bg-blue-600 px-3 py-1 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={() => handleLoadRoute(selectedRoute)}
                    className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg transition-colors"
                  >
                    🗺️ Load on Map
                  </button>
                  <button
                    onClick={() => handleDuplicateRoute(selectedRoute)}
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                  >
                    📋 Duplicate
                  </button>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${selectedRoute.source} → ${selectedRoute.destination}`);
                      alert('Route copied to clipboard!');
                    }}
                    className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded-lg transition-colors"
                  >
                    📤 Share
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SavedMaps;

