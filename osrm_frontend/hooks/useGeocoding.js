import { useState, useCallback } from 'react';

export const useGeocoding = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const geocodePlace = useCallback(async (name) => {
    if (!name?.trim()) {
      throw new Error('Place name is required');
    }

    setIsLoading(true);
    setError(null);

    try {
      const query = `${name} port`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=IN&q=${encodeURIComponent(query)}`;
      
      const response = await fetch(url, { 
        headers: { 
          'Accept-Language': 'en',
          'User-Agent': 'OSRFrontend/1.0 (your-email@example.com)' 
        } 
      });

      if (!response.ok) {
        throw new Error(`Geocoding API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data || !data[0]) {
        throw new Error('Place not found');
      }

      return { 
        lat: parseFloat(data[0].lat), 
        lng: parseFloat(data[0].lon),
        displayName: data[0].display_name
      };
    } catch (err) {
      console.error('Geocoding error:', err);
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { geocodePlace, isLoading, error };
};

export default useGeocoding;
