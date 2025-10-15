// India Ports Data
export const indiaPorts = [
  {
    name: "Mumbai Port",
    latitude: 18.9339,
    longitude: 72.8531,
    state: "Maharashtra",
    type: "Major Port"
  },
  {
    name: "Chennai Port",
    latitude: 13.0827,
    longitude: 80.2707,
    state: "Tamil Nadu",
    type: "Major Port"
  },
  {
    name: "Kolkata Port",
    latitude: 22.5726,
    longitude: 88.3639,
    state: "West Bengal",
    type: "Major Port"
  },
  {
    name: "Visakhapatnam Port",
    latitude: 17.6868,
    longitude: 83.2185,
    state: "Andhra Pradesh",
    type: "Major Port"
  },
  {
    name: "Cochin Port",
    latitude: 9.9312,
    longitude: 76.2673,
    state: "Kerala",
    type: "Major Port"
  },
  {
    name: "Paradip Port",
    latitude: 20.3163,
    longitude: 86.6085,
    state: "Odisha",
    type: "Major Port"
  },
  {
    name: "New Mangalore Port",
    latitude: 12.9141,
    longitude: 74.8560,
    state: "Karnataka",
    type: "Major Port"
  },
  {
    name: "Tuticorin Port",
    latitude: 8.7642,
    longitude: 78.1348,
    state: "Tamil Nadu",
    type: "Major Port"
  },
  {
    name: "Ennore Port",
    latitude: 13.2423,
    longitude: 80.3322,
    state: "Tamil Nadu",
    type: "Major Port"
  },
  {
    name: "Kandla Port",
    latitude: 23.0225,
    longitude: 70.2149,
    state: "Gujarat",
    type: "Major Port"
  },
  {
    name: "Mormugao Port",
    latitude: 15.4036,
    longitude: 73.7924,
    state: "Goa",
    type: "Major Port"
  },
  {
    name: "Jawaharlal Nehru Port (JNPT)",
    latitude: 18.9997,
    longitude: 72.9282,
    state: "Maharashtra",
    type: "Major Port"
  },
  {
    name: "Port Blair",
    latitude: 11.6670,
    longitude: 92.7354,
    state: "Andaman and Nicobar Islands",
    type: "Major Port"
  },
  {
    name: "Kakinada Port",
    latitude: 16.9884,
    longitude: 82.2521,
    state: "Andhra Pradesh",
    type: "Minor Port"
  },
  {
    name: "Haldia Port",
    latitude: 22.0257,
    longitude: 88.0583,
    state: "West Bengal",
    type: "Minor Port"
  },
  {
    name: "Pipavav Port",
    latitude: 20.9114,
    longitude: 71.5074,
    state: "Gujarat",
    type: "Private Port"
  },
  {
    name: "Mundra Port",
    latitude: 22.7743,
    longitude: 69.6683,
    state: "Gujarat",
    type: "Private Port"
  },
  {
    name: "Krishnapatnam Port",
    latitude: 14.2846,
    longitude: 80.1224,
    state: "Andhra Pradesh",
    type: "Private Port"
  },
  {
    name: "Dhamra Port",
    latitude: 20.7264,
    longitude: 86.9939,
    state: "Odisha",
    type: "Private Port"
  },
  {
    name: "Dahej Port",
    latitude: 21.7041,
    longitude: 72.6114,
    state: "Gujarat",
    type: "Minor Port"
  },
  {
    name: "Hazira Port",
    latitude: 21.0681,
    longitude: 72.6378,
    state: "Gujarat",
    type: "Private Port"
  }
];

// Weather conditions for different sea regions around India
export const weatherConditions = {
  "Arabian Sea": {
    windSpeed: { min: 8, max: 25 },
    waveHeight: { min: 1.5, max: 4.0 },
    currentSpeed: { min: 0.5, max: 2.5 },
    stormRisk: "medium",
    monsoon: { active: true, months: [6, 7, 8, 9] }
  },
  "Bay of Bengal": {
    windSpeed: { min: 10, max: 30 },
    waveHeight: { min: 2.0, max: 5.0 },
    currentSpeed: { min: 0.8, max: 3.0 },
    stormRisk: "high",
    cyclone: { active: true, months: [4, 5, 10, 11] }
  },
  "Indian Ocean": {
    windSpeed: { min: 6, max: 20 },
    waveHeight: { min: 1.0, max: 3.5 },
    currentSpeed: { min: 0.3, max: 2.0 },
    stormRisk: "low",
    tradeWinds: { active: true }
  }
};

// Route calculation utilities
export const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

export const generateWeatherData = (route) => {
  const weather = {
    windSpeed: Math.random() * (25 - 8) + 8,
    waveHeight: Math.random() * (4 - 1.5) + 1.5,
    currentSpeed: Math.random() * (2.5 - 0.5) + 0.5,
    visibility: Math.random() * (15 - 8) + 8,
    stormRisk: Math.random() > 0.7 ? "high" : Math.random() > 0.4 ? "medium" : "low",
    cycloneRisk: Math.random() > 0.8 ? "medium" : "low"
  };
  
  return weather;
};

export const calculateFuelEfficiency = (distance, weather) => {
  let baseConsumption = distance * 2.5; // Base fuel consumption per km
  
  // Adjust for weather conditions
  if (weather.windSpeed > 20) baseConsumption *= 1.3;
  else if (weather.windSpeed < 10) baseConsumption *= 0.9;
  
  if (weather.waveHeight > 3) baseConsumption *= 1.2;
  else if (weather.waveHeight < 2) baseConsumption *= 0.95;
  
  if (weather.currentSpeed > 2) baseConsumption *= 1.1;
  else if (weather.currentSpeed < 1) baseConsumption *= 0.9;
  
  return {
    consumption: baseConsumption,
    efficiency: distance / baseConsumption,
    rating: baseConsumption < distance * 2.2 ? "Excellent" : 
            baseConsumption < distance * 2.5 ? "Good" : 
            baseConsumption < distance * 2.8 ? "Average" : "Poor"
  };
};

export const calculateSafetyRating = (weather) => {
  let score = 100;
  
  if (weather.stormRisk === "high") score -= 30;
  else if (weather.stormRisk === "medium") score -= 15;
  
  if (weather.cycloneRisk === "medium") score -= 20;
  
  if (weather.waveHeight > 3.5) score -= 20;
  else if (weather.waveHeight > 2.5) score -= 10;
  
  if (weather.windSpeed > 20) score -= 15;
  else if (weather.windSpeed > 15) score -= 8;
  
  if (weather.visibility < 10) score -= 10;
  
  score = Math.max(0, score);
  
  return {
    score,
    rating: score >= 80 ? "Very Safe" : 
            score >= 60 ? "Safe" : 
            score >= 40 ? "Moderate Risk" : "High Risk"
  };
};

