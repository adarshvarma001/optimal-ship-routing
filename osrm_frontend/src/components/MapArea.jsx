import React, { useState } from 'react';

const MapArea = ({ onFindRoute }) => {
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');

  const handleFindClick = async () => {
    const sourceCoords = source.split(',').map(Number);
    const destinationCoords = destination.split(',').map(Number);

    if (
      sourceCoords[0] >= 6.0 && sourceCoords[0] <= 37.0 &&
      sourceCoords[1] >= 68.0 && sourceCoords[1] <= 97.0 &&
      destinationCoords[0] >= 6.0 && destinationCoords[0] <= 37.0 &&
      destinationCoords[1] >= 68.0 && destinationCoords[1] <= 97.0
    ) {
      try {
        const response = await fetch('http://localhost:5000/api/find-sea-route', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            source: sourceCoords,
            destination: destinationCoords,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to fetch sea routes');
        }

        const data = await response.json();
        onFindRoute(data.routes);

        // Immediately navigate to the source and destination on the map
        const map = document.getElementById('map');
        if (map) {
          map.scrollIntoView({ behavior: 'smooth' });
        }
      } catch (err) {
        console.error('Error finding sea routes:', err);
      }
    } else {
      alert('Please enter locations within India.');
    }
  };

  return (
    <div className="p-4">
      <div className="flex flex-col space-y-4">
        <input
          type="text"
          placeholder="Enter source (latitude,longitude)"
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="p-2 border border-gray-300 rounded"
        />
        <input
          type="text"
          placeholder="Enter destination (latitude,longitude)"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          className="p-2 border border-gray-300 rounded"
        />
        <button
          onClick={handleFindClick}
          className="bg-blue-500 text-white p-2 rounded hover:bg-blue-600 transition"
        >
          Find Route
        </button>
      </div>
      <div className="mt-4">
        <div id="map" className="w-full h-[500px] bg-gray-800">
          {/* Render the map */}
        </div>
      </div>
    </div>
  );
};

export default MapArea;