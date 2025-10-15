from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import os
import subprocess
import threading
import time

# Define base directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Initialize Flask application
app = Flask(__name__)
CORS(app)  # Enable CORS for frontend integration

# Load port data from CSV
ports_df = pd.read_csv(os.path.join(BASE_DIR, 'ports_coordinates.csv'))

# Function to safely load the CSV file for ocean points
def load_csv_safe(filepath):
    try:
        df = pd.read_csv(filepath)
        if df.empty:
            raise ValueError("CSV file is empty.")
        df.columns = df.columns.str.strip()  # Ensure column names are clean
        return df
    except (pd.errors.EmptyDataError, ValueError) as e:
        print(f"Error loading CSV file: {e}")
        return None

# Function to calculate multiple routes using simplified algorithm
def calculate_multiple_routes_algorithm(source_coords, destination_coords):
    """Calculate multiple route options between source and destination"""
    import math
    
    routes = []
    source_lat, source_lon = source_coords
    dest_lat, dest_lon = destination_coords
    
    # Calculate basic route metrics
    distance = calculate_distance(source_coords, destination_coords)
    
    # Route 1: Direct route (shortest distance)
    direct_route = {
        'id': 1,
        'name': 'Direct Route',
        'type': 'shortest',
        'coordinates': [source_coords, destination_coords],
        'distance_km': distance,
        'distance_nm': distance / 1.852,
        'estimated_time_hours': distance / 15,  # Assuming 15 knots average speed
        'fuel_consumption_kg': distance * 2.5,  # Rough estimate: 2.5 kg per km
        'weather_risk': 'medium',
        'description': 'Most direct path between points'
    }
    routes.append(direct_route)
    
    # Route 2: Northern route (avoiding potential weather)
    mid_lat = (source_lat + dest_lat) / 2
    mid_lon = (source_lon + dest_lon) / 2
    
    # Add waypoint slightly north
    waypoint1 = [mid_lat + 1, mid_lon - 0.5]
    waypoint2 = [mid_lat + 0.5, mid_lon + 0.3]
    
    northern_coords = [source_coords, waypoint1, waypoint2, destination_coords]
    northern_distance = calculate_route_distance(northern_coords)
    
    northern_route = {
        'id': 2,
        'name': 'Northern Route',
        'type': 'weather_avoidance',
        'coordinates': northern_coords,
        'distance_km': northern_distance,
        'distance_nm': northern_distance / 1.852,
        'estimated_time_hours': northern_distance / 14,  # Slightly slower due to waypoints
        'fuel_consumption_kg': northern_distance * 2.3,  # Better fuel efficiency
        'weather_risk': 'low',
        'description': 'Northern route avoiding potential storm areas'
    }
    routes.append(northern_route)
    
    # Route 3: Southern route (alternative path)
    waypoint3 = [mid_lat - 1, mid_lon + 0.5]
    waypoint4 = [mid_lat - 0.5, mid_lon - 0.3]
    
    southern_coords = [source_coords, waypoint3, waypoint4, destination_coords]
    southern_distance = calculate_route_distance(southern_coords)
    
    southern_route = {
        'id': 3,
        'name': 'Southern Route',
        'type': 'fuel_efficient',
        'coordinates': southern_coords,
        'distance_km': southern_distance,
        'distance_nm': southern_distance / 1.852,
        'estimated_time_hours': southern_distance / 16,  # Faster due to currents
        'fuel_consumption_kg': southern_distance * 2.1,  # Most fuel efficient
        'weather_risk': 'low',
        'description': 'Southern route with favorable currents'
    }
    routes.append(southern_route)
    
    return routes

def calculate_distance(coord1, coord2):
    """Calculate distance between two coordinates in kilometers"""
    import math
    
    lat1, lon1 = coord1
    lat2, lon2 = coord2
    
    # Haversine formula
    R = 6371  # Earth's radius in kilometers
    
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = (math.sin(dlat/2) * math.sin(dlat/2) +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon/2) * math.sin(dlon/2))
    
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1-a))
    distance = R * c
    
    return distance

def calculate_route_distance(coordinates):
    """Calculate total distance for a route with multiple waypoints"""
    total_distance = 0
    for i in range(len(coordinates) - 1):
        total_distance += calculate_distance(coordinates[i], coordinates[i + 1])
    return total_distance

def analyze_routes_for_prediction(routes):
    """Analyze routes and add prediction data"""
    analyzed_routes = []
    
    for route in routes:
        # Add weather analysis
        weather_conditions = analyze_weather_conditions(route['coordinates'])
        
        # Add fuel efficiency rating
        fuel_efficiency = calculate_fuel_efficiency(route)
        
        # Add safety rating
        safety_rating = calculate_safety_rating(route, weather_conditions)
        
        # Enhanced route data
        enhanced_route = route.copy()
        enhanced_route.update({
            'weather_conditions': weather_conditions,
            'fuel_efficiency_rating': fuel_efficiency,
            'safety_rating': safety_rating,
            'overall_score': (fuel_efficiency['score'] + safety_rating['score']) / 2,
            'recommended_for': get_recommendation_criteria(route, weather_conditions)
        })
        
        analyzed_routes.append(enhanced_route)
    
    # Sort by overall score (best first)
    analyzed_routes.sort(key=lambda x: x['overall_score'], reverse=True)
    
    return analyzed_routes

def analyze_weather_conditions(coordinates):
    """Analyze weather conditions along route"""
    # Simulate weather analysis based on route characteristics
    import random
    
    # Generate realistic weather conditions
    conditions = {
        'wind_speed_avg': random.uniform(8, 25),  # knots
        'wave_height_avg': random.uniform(1.5, 4.0),  # meters
        'current_speed_avg': random.uniform(0.5, 3.0),  # knots
        'visibility_avg': random.uniform(8, 15),  # nautical miles
        'storm_risk': random.choice(['low', 'medium', 'high']),
        'cyclone_risk': 'low',  # Assume low cyclone risk
        'ice_risk': 'none'  # Assume no ice risk
    }
    
    return conditions

def calculate_fuel_efficiency(route):
    """Calculate fuel efficiency rating"""
    distance = route['distance_km']
    fuel_consumption = route['fuel_consumption_kg']
    
    # Fuel efficiency = distance / fuel consumption
    efficiency = distance / fuel_consumption if fuel_consumption > 0 else 0
    
    # Rating scale (0-100)
    if efficiency > 0.5:
        rating = 90
        category = 'Excellent'
    elif efficiency > 0.4:
        rating = 75
        category = 'Good'
    elif efficiency > 0.3:
        rating = 60
        category = 'Average'
    else:
        rating = 40
        category = 'Poor'
    
    return {
        'score': rating,
        'category': category,
        'efficiency_per_km': efficiency,
        'estimated_savings_percent': max(0, (0.5 - efficiency) * 100)
    }

def calculate_safety_rating(route, weather_conditions):
    """Calculate safety rating based on weather and route characteristics"""
    score = 100
    
    # Deduct points for poor weather
    if weather_conditions['storm_risk'] == 'high':
        score -= 30
    elif weather_conditions['storm_risk'] == 'medium':
        score -= 15
    
    if weather_conditions['wave_height_avg'] > 3.5:
        score -= 20
    elif weather_conditions['wave_height_avg'] > 2.5:
        score -= 10
    
    if weather_conditions['wind_speed_avg'] > 20:
        score -= 15
    elif weather_conditions['wind_speed_avg'] > 15:
        score -= 8
    
    # Deduct points for cyclone risk
    if weather_conditions['cyclone_risk'] == 'high':
        score -= 40
    elif weather_conditions['cyclone_risk'] == 'medium':
        score -= 20
    
    # Ensure score doesn't go below 0
    score = max(0, score)
    
    if score >= 80:
        category = 'Very Safe'
    elif score >= 60:
        category = 'Safe'
    elif score >= 40:
        category = 'Moderate Risk'
    else:
        category = 'High Risk'
    
    return {
        'score': score,
        'category': category,
        'risk_factors': get_risk_factors(weather_conditions)
    }

def get_risk_factors(weather_conditions):
    """Identify risk factors from weather conditions"""
    risks = []
    
    if weather_conditions['storm_risk'] in ['medium', 'high']:
        risks.append('Storm conditions expected')
    
    if weather_conditions['wave_height_avg'] > 3.0:
        risks.append('High waves')
    
    if weather_conditions['wind_speed_avg'] > 18:
        risks.append('Strong winds')
    
    if weather_conditions['visibility_avg'] < 10:
        risks.append('Reduced visibility')
    
    if weather_conditions['cyclone_risk'] in ['medium', 'high']:
        risks.append('Cyclone risk')
    
    return risks if risks else ['No significant risks identified']

def get_recommendation_criteria(route, weather_conditions):
    """Get recommendation criteria for the route"""
    criteria = []
    
    if route['fuel_consumption_kg'] < 200:
        criteria.append('Fuel Efficient')
    
    if route['estimated_time_hours'] < 24:
        criteria.append('Time Efficient')
    
    if weather_conditions['storm_risk'] == 'low':
        criteria.append('Weather Safe')
    
    if route['distance_km'] < 500:
        criteria.append('Short Distance')
    
    if weather_conditions['wave_height_avg'] < 2.0:
        criteria.append('Calm Seas')
    
    return criteria if criteria else ['Standard Route']

def generate_route_recommendations(analyzed_routes):
    """Generate overall recommendations"""
    if not analyzed_routes:
        return []
    
    best_route = analyzed_routes[0]
    
    recommendations = [
        f"Recommended route: {best_route['name']}",
        f"Best for: {', '.join(best_route['recommended_for'])}",
        f"Estimated fuel savings: {best_route['fuel_efficiency_rating']['estimated_savings_percent']:.1f}%",
        f"Safety rating: {best_route['safety_rating']['category']}"
    ]
    
    # Add weather recommendations
    weather = best_route['weather_conditions']
    if weather['storm_risk'] == 'high':
        recommendations.append("⚠️ Consider delaying departure due to storm risk")
    elif weather['wave_height_avg'] > 3.0:
        recommendations.append("⚠️ High waves expected - ensure vessel stability")
    
    # Add fuel efficiency recommendations
    if best_route['fuel_efficiency_rating']['category'] == 'Excellent':
        recommendations.append("✅ Excellent fuel efficiency - optimal for cost savings")
    
    return recommendations

# Global variable to track route calculation status
route_status = {
    'status': 'idle',  # idle, calculating, completed, error
    'message': '',
    'route_id': None,
    'progress': 0
}

# API endpoint to get list of available ports
@app.route('/api/ports', methods=['GET'])
def get_ports():
    try:
        ports = ports_df['Port_Name'].tolist()
        return jsonify({
            'success': True,
            'ports': ports,
            'count': len(ports)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# API endpoint to get port coordinates
@app.route('/api/ports/<port_name>/coordinates', methods=['GET'])
def get_port_coordinates(port_name):
    try:
        port_data = ports_df[ports_df['Port_Name'] == port_name]
        if port_data.empty:
            return jsonify({
                'success': False,
                'error': 'Port not found'
            }), 404
        
        coordinates = {
            'latitude': float(port_data['Latitude'].iloc[0]),
            'longitude': float(port_data['Longitude'].iloc[0])
        }
        
        return jsonify({
            'success': True,
            'port_name': port_name,
            'coordinates': coordinates
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# Function to run pathfinding in background
def run_pathfinding_script():
    global route_status
    script_path = os.path.join(BASE_DIR, 'pathfinding.py')
    
    if not os.path.isfile(script_path):
        route_status.update({
            'status': 'error',
            'message': 'Pathfinding script not found',
            'progress': 0
        })
        return
    
    try:
        route_status.update({
            'status': 'calculating',
            'message': 'Calculating optimal route...',
            'progress': 25
        })
        
        result = subprocess.run(["python", script_path], check=True, capture_output=True, text=True)
        print(result.stdout)
        
        route_status.update({
            'status': 'completed',
            'message': 'Route calculation completed successfully',
            'progress': 100
        })
    except subprocess.CalledProcessError as e:
        print(f"Error running the script: {e}")
        print(e.stderr)
        route_status.update({
            'status': 'error',
            'message': f'Error calculating route: {str(e)}',
            'progress': 0
        })

# API endpoint for port suggestions (autocomplete)
@app.route('/api/ports/suggest', methods=['GET'])
def suggest_ports():
    query = request.args.get('q', '').strip()
    
    if len(query) < 2:
        return jsonify({
            'success': True,
            'suggestions': []
        })
    
    try:
        # Filter ports based on query (case-insensitive)
        matching_ports = ports_df[
            ports_df['Port_Name'].str.contains(query, case=False, na=False)
        ].head(10)  # Limit to 10 suggestions
        
        suggestions = []
        for _, row in matching_ports.iterrows():
            suggestions.append({
                'name': row['Port_Name'],
                'coordinates': {
                    'latitude': float(row['Latitude']),
                    'longitude': float(row['Longitude'])
                },
                'country': row.get('Country', 'Unknown')
            })
        
        return jsonify({
            'success': True,
            'suggestions': suggestions,
            'query': query
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# API endpoint to calculate multiple routes (for frontend coordinate-based search)
@app.route('/api/route/calculate-multiple', methods=['POST'])
def calculate_multiple_routes():
    global route_status
    
    # Get JSON data from request
    data = request.get_json()
    
    if not data:
        return jsonify({
            'success': False,
            'error': 'No JSON data provided'
        }), 400
    
    # Support both coordinate-based and port-based requests
    source_coords = None
    destination_coords = None
    source_name = "Source Location"
    destination_name = "Destination Location"
    
    if 'coords' in data:
        # Coordinate-based request (from your frontend)
        coords = data['coords']
        source_coords = [coords['source']['lat'], coords['source']['lng']]
        destination_coords = [coords['destination']['lat'], coords['destination']['lng']]
    elif 'source_port' in data and 'destination_port' in data:
        # Port-based request
        source_port = data['source_port']
        destination_port = data['destination_port']
        
        if source_port == destination_port:
            return jsonify({
                'success': False,
                'error': 'Source and destination ports cannot be the same'
            }), 400
        
        try:
            source_data = ports_df[ports_df['Port_Name'] == source_port]
            destination_data = ports_df[ports_df['Port_Name'] == destination_port]
            
            if source_data.empty or destination_data.empty:
                return jsonify({
                    'success': False,
                    'error': 'One or both ports not found'
                }), 404
            
            source_coords = [float(source_data['Latitude'].iloc[0]), float(source_data['Longitude'].iloc[0])]
            destination_coords = [float(destination_data['Latitude'].iloc[0]), float(destination_data['Longitude'].iloc[0])]
            source_name = source_port
            destination_name = destination_port
            
        except Exception as e:
            return jsonify({
                'success': False,
                'error': f'Error getting port coordinates: {str(e)}'
            }), 500
    else:
        return jsonify({
            'success': False,
            'error': 'Either coords or source_port/destination_port required'
        }), 400

    try:
        # Save the coordinates to a text file
        selected_ports_file = os.path.join(BASE_DIR, 'selected_ports.txt')
        with open(selected_ports_file, 'w') as f:
            f.write(f"{source_coords[0]},{source_coords[1]}\n")
            f.write(f"{destination_coords[0]},{destination_coords[1]}")

        # Generate unique route ID
        route_id = f"route_{int(time.time())}"
        route_status.update({
            'status': 'calculating',
            'message': 'Calculating multiple route options...',
            'route_id': route_id,
            'progress': 20
        })

        # Calculate multiple routes using the pathfinding algorithm
        routes = calculate_multiple_routes_algorithm(source_coords, destination_coords)
        
        if not routes:
            route_status.update({
                'status': 'error',
                'message': 'No routes found',
                'progress': 0
            })
            return jsonify({
                'success': False,
                'error': 'No valid routes found between the given coordinates'
            }), 404

        route_status.update({
            'status': 'completed',
            'message': f'Found {len(routes)} route options',
            'progress': 100
        })

        return jsonify({
            'success': True,
            'message': f'Found {len(routes)} route options',
            'route_id': route_id,
            'source': {
                'name': source_name,
                'coordinates': {
                    'latitude': source_coords[0],
                    'longitude': source_coords[1]
                }
            },
            'destination': {
                'name': destination_name,
                'coordinates': {
                    'latitude': destination_coords[0],
                    'longitude': destination_coords[1]
                }
            },
            'routes': routes
        })
        
    except Exception as e:
        route_status.update({
            'status': 'error',
            'message': str(e),
            'progress': 0
        })
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# API endpoint for route prediction and analysis
@app.route('/api/route/predict', methods=['POST'])
def predict_route():
    data = request.get_json()
    
    if not data:
        return jsonify({
            'success': False,
            'error': 'No JSON data provided'
        }), 400
    
    try:
        # Get coordinates
        source = data.get('source')
        destination = data.get('destination')
        
        if not source or not destination:
            return jsonify({
                'success': False,
                'error': 'Source and destination coordinates required'
            }), 400
        
        source_coords = [source[1], source[0]]  # Convert [lng, lat] to [lat, lng]
        destination_coords = [destination[1], destination[0]]
        
        # Calculate routes
        routes = calculate_multiple_routes_algorithm(source_coords, destination_coords)
        
        if not routes:
            return jsonify({
                'success': False,
                'error': 'No valid routes found'
            }), 404
        
        # Analyze routes for predictions
        analyzed_routes = analyze_routes_for_prediction(routes)
        
        return jsonify({
            'success': True,
            'routes': analyzed_routes,
            'best_route': analyzed_routes[0] if analyzed_routes else None,
            'recommendations': generate_route_recommendations(analyzed_routes)
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

# API endpoint to get route calculation status
@app.route('/api/route/status', methods=['GET'])
def get_route_status():
    global route_status
    return jsonify({
        'success': True,
        'status': route_status
    })

# API endpoint to get route results
@app.route('/api/route/results', methods=['GET'])
def get_route_results():
    global route_status
    
    if route_status['status'] != 'completed':
        return jsonify({
            'success': False,
            'error': 'Route calculation not completed yet',
            'status': route_status['status']
        }), 400
    
    # Check if the route HTML file exists
    route_html_path = os.path.join(BASE_DIR, 'ship_route.html')
    
    if not os.path.exists(route_html_path):
        return jsonify({
            'success': False,
            'error': 'Route results file not found'
        }), 404
    
    try:
        # Read the HTML file content
        with open(route_html_path, 'r', encoding='utf-8') as f:
            html_content = f.read()
        
        return jsonify({
            'success': True,
            'message': 'Route calculation completed',
            'html_content': html_content,
            'route_id': route_status.get('route_id'),
            'file_path': route_html_path
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Error reading route results: {str(e)}'
        }), 500

# API endpoint to reset route status
@app.route('/api/route/reset', methods=['POST'])
def reset_route_status():
    global route_status
    route_status = {
        'status': 'idle',
        'message': '',
        'route_id': None,
        'progress': 0
    }
    return jsonify({
        'success': True,
        'message': 'Route status reset'
    })

# Root endpoint
@app.route('/', methods=['GET'])
def root():
    return jsonify({
        'success': True,
        'message': 'Optimal Ship Routing API',
        'endpoints': {
            'GET /api/ports': 'Get list of available ports',
            'GET /api/ports/<port_name>/coordinates': 'Get coordinates for a specific port',
            'POST /api/route/calculate': 'Calculate optimal route between ports',
            'GET /api/route/status': 'Get route calculation status',
            'GET /api/route/results': 'Get route calculation results',
            'POST /api/route/reset': 'Reset route status',
            'GET /api/health': 'Health check'
        }
    })

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'success': True,
        'status': 'healthy',
        'message': 'Optimal Ship Routing API is running',
        'timestamp': time.time()
    })

# Run the Flask app
if __name__ == '__main__':
    app.run(debug=True)
