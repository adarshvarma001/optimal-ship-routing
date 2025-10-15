import React, { useEffect, useState } from 'react';
import ErrorBoundary from '../components/ErrorBoundary';
import MapArea from '../components/MapArea';
import Navbar from '../components/Navbar';
import Rescue from './Rescue';
import Profile from './Profile';
import SavedMaps from './SavedMaps';

// Global error handler for uncaught errors
const handleGlobalError = (event) => {
  console.error('Global error:', event.error);
  // You can add error reporting here (e.g., Sentry, LogRocket)
};

const App = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [routeData, setRouteData] = useState(null); // State to store route data

  useEffect(() => {
    // Add global error event listener
    window.addEventListener('error', handleGlobalError);
    
    // Cleanup
    return () => {
      window.removeEventListener('error', handleGlobalError);
    };
  }, []);

  const handleFindRoute = async (source, destination) => {
    try {
      // Replace with your API key and endpoint
      const API_KEY = 'YOUR_API_KEY_HERE';
      const endpoint = `https://api.mapbox.com/directions/v5/mapbox/driving/${source[0]},${source[1]};${destination[0]},${destination[1]}?geometries=geojson&access_token=${API_KEY}`;

      const response = await fetch(endpoint);
      const data = await response.json();

      if (data.routes && data.routes.length > 0) {
        setRouteData(data.routes[0].geometry); // Store the route geometry
      } else {
        console.error('No routes found');
      }
    } catch (error) {
      console.error('Error fetching route:', error);
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'rescue':
        return <Rescue />;
      case 'profile':
        return <Profile />;
      case 'saved':
        return <SavedMaps />;
      default:
        return (
          <div className="min-h-screen bg-gray-900 text-white">
            <MapArea routeData={routeData} onFindRoute={handleFindRoute} />
          </div>
        );
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-900 text-white">
        <Navbar currentPage={currentPage} onPageChange={setCurrentPage} />
        {renderPage()}
      </div>
    </ErrorBoundary>
  );
};

export default App;
