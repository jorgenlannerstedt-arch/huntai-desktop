import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import MapboxHuntingMap from '@/components/mobile/MapboxHuntingMap';

export default function MobileDemo() {
  const { user, isAuthenticated } = useAuth();
  const [selectedProperty, setSelectedProperty] = useState<any>(null);
  const [huntingStands, setHuntingStands] = useState<any[]>([]);

  // Load user's properties
  const { data: properties } = useQuery({
    queryKey: ['/api/properties'],
    enabled: isAuthenticated
  });

  // Load stands for the selected property
  const { data: stands } = useQuery({
    queryKey: ['/api/properties', selectedProperty?.id, 'stands'],
    enabled: !!selectedProperty?.id
  });

  useEffect(() => {
    if (properties && Array.isArray(properties) && properties.length > 0 && !selectedProperty) {
      setSelectedProperty(properties[0]);
    }
  }, [properties, selectedProperty]);

  useEffect(() => {
    if (stands) {
      setHuntingStands(stands);
    }
  }, [stands]);

  if (!isAuthenticated) {
    return (
      <div className="h-screen w-full bg-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">HuntAi Mobile Demo</h1>
          <p className="text-gray-600">Please log in to view the hunting interface</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="mt-4 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-gray-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm p-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-800">HuntAi Mobile Demo</h1>
        <div className="text-sm text-gray-600">
          {selectedProperty?.name || 'No Property Selected'}
        </div>
      </div>

      {/* Property Selection */}
      {properties && properties.length > 1 && (
        <div className="bg-white border-b p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Property for Demo:
          </label>
          <select 
            value={selectedProperty?.id || ''} 
            onChange={(e) => {
              const property = properties.find(p => p.id === parseInt(e.target.value));
              setSelectedProperty(property);
            }}
            className="w-full p-2 border rounded-md"
          >
            {properties.map(property => (
              <option key={property.id} value={property.id}>
                {property.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Map Container */}
      <div className="flex-1 relative">
        {selectedProperty && (
          <MapboxHuntingMap
            userLocation={null}
            passLocations={{}}
            currentPassName=""
            onLocationUpdate={() => {}}
            passName=""
            mapStyle="light"
            className="absolute inset-0 w-full h-full"
            isNavigatingToPass={false}
            hideCurrentStand={false}
            targetPassName=""
            huntMode={undefined}
            hasProperties={true}
            userProperties={[selectedProperty]}
            user={user}
            passLocation={undefined}
            distanceToPass={null}
            directionToPass={null}
            showCompassElements={false}
            hundforareData={[]}
            allAssignedPasses={[]}
            allHuntingStands={huntingStands}
            hideAllPasses={false}
          />
        )}
        
        {!selectedProperty && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-700 mb-2">
                No Property Available
              </h2>
              <p className="text-gray-500">
                Create a property first to view the hunting map
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Demo Info Footer */}
      <div className="bg-gray-800 text-white p-4">
        <div className="text-sm">
          <div className="font-medium mb-1">Demo Features Available:</div>
          <div className="text-gray-300">
            • Interactive map with hunting stands
            • Property boundaries visualization  
            • Stand locations and details
            • Navigation interface (desktop optimized)
          </div>
        </div>
      </div>
    </div>
  );
}