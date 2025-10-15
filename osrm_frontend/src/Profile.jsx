import React, { useState } from 'react';

const Profile = () => {
  const [userProfile, setUserProfile] = useState({
    name: 'Captain Rajesh Kumar',
    email: 'captain.rajesh@maritime.com',
    license: 'IND-2023-001234',
    experience: '15 years',
    vesselType: 'Cargo'
  });

  const [isEditing, setIsEditing] = useState(false);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">👨‍✈️ Captain Profile</h1>
          <p className="text-gray-400">Manage your maritime profile and preferences</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-6">
              <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-3xl">
                RK
              </div>
              <div>
                <h2 className="text-2xl font-semibold">{userProfile.name}</h2>
                <p className="text-gray-400">Maritime License: {userProfile.license}</p>
              </div>
            </div>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg"
            >
              {isEditing ? 'Cancel' : 'Edit Profile'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Full Name</label>
              <input
                type="text"
                value={userProfile.name}
                onChange={(e) => setUserProfile({...userProfile, name: e.target.value})}
                disabled={!isEditing}
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 disabled:bg-gray-600"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                value={userProfile.email}
                onChange={(e) => setUserProfile({...userProfile, email: e.target.value})}
                disabled={!isEditing}
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 disabled:bg-gray-600"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Experience</label>
              <input
                type="text"
                value={userProfile.experience}
                onChange={(e) => setUserProfile({...userProfile, experience: e.target.value})}
                disabled={!isEditing}
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 disabled:bg-gray-600"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Vessel Type</label>
              <select
                value={userProfile.vesselType}
                onChange={(e) => setUserProfile({...userProfile, vesselType: e.target.value})}
                disabled={!isEditing}
                className="w-full p-3 bg-gray-700 rounded-lg border border-gray-600 disabled:bg-gray-600"
              >
                <option value="Cargo">Cargo</option>
                <option value="Container">Container</option>
                <option value="Tanker">Tanker</option>
                <option value="Passenger">Passenger</option>
              </select>
            </div>
          </div>

          {isEditing && (
            <div className="mt-6 pt-6 border-t border-gray-600">
              <button
                onClick={() => {
                  setIsEditing(false);
                  alert('Profile updated successfully!');
                }}
                className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded-lg"
              >
                Save Changes
              </button>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-blue-900/40 p-4 rounded-lg border border-blue-600">
              <div className="text-2xl font-bold text-blue-400">247</div>
              <div className="text-sm text-blue-200">Routes Calculated</div>
            </div>
            
            <div className="bg-green-900/40 p-4 rounded-lg border border-green-600">
              <div className="text-2xl font-bold text-green-400">15,420</div>
              <div className="text-sm text-green-200">Nautical Miles</div>
            </div>
            
            <div className="bg-yellow-900/40 p-4 rounded-lg border border-yellow-600">
              <div className="text-2xl font-bold text-yellow-400">8,320</div>
              <div className="text-sm text-yellow-200">Fuel Saved (kg)</div>
            </div>
            
            <div className="bg-purple-900/40 p-4 rounded-lg border border-purple-600">
              <div className="text-2xl font-bold text-purple-400">98.5%</div>
              <div className="text-sm text-purple-200">Safety Score</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;