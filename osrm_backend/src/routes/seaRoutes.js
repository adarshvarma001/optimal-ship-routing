const express = require('express');
const router = express.Router();
const turf = require('@turf/turf');

// Predefined ports in India
const portsInIndia = [
  { name: 'Mumbai Port', state: 'Maharashtra', coordinates: [18.96, 72.81] },
  { name: 'Chennai Port', state: 'Tamil Nadu', coordinates: [13.08, 80.27] },
  { name: 'Kolkata Port', state: 'West Bengal', coordinates: [22.57, 88.36] },
  { name: 'Visakhapatnam Port', state: 'Andhra Pradesh', coordinates: [17.69, 83.23] },
  { name: 'Cochin Port', state: 'Kerala', coordinates: [9.97, 76.28] },
  { name: 'Mormugao Port', state: 'Goa', coordinates: [15.40, 73.80] },
  { name: 'Paradip Port', state: 'Odisha', coordinates: [20.27, 86.68] },
  { name: 'Kandla Port', state: 'Gujarat', coordinates: [23.03, 70.22] },
];

router.post('/find-sea-route', (req, res) => {
  const { source, destination } = req.body;

  // Find the nearest ports to the source and destination
  const nearestSourcePort = turf.nearestPoint(
    turf.point(source),
    turf.featureCollection(portsInIndia.map((port) => turf.point(port.coordinates)))
  );

  const nearestDestinationPort = turf.nearestPoint(
    turf.point(destination),
    turf.featureCollection(portsInIndia.map((port) => turf.point(port.coordinates)))
  );

  // Generate sea routes between the nearest ports
  const routes = [
    [nearestSourcePort.geometry.coordinates, nearestDestinationPort.geometry.coordinates],
  ];

  // Return the routes immediately
  res.json({ routes });
});

module.exports = router;