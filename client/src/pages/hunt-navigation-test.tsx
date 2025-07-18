import React from 'react';
import HuntNavigation from '@/components/mobile/hunt-navigation';

export default function HuntNavigationTest() {
  // Sample test data for the hunt navigation
  const testUser = {
    firstName: "Erik",
    lastName: "Johansson"
  };

  const testHuntData = {
    title: "Morgonjakten vid Bergvik",
    assignedPass: "Pass T1 - Björkpasset",
    currentSat: 1,
    totalSats: 3,
    location: {
      latitude: 59.3293,  // Stockholm coordinates for testing
      longitude: 18.0686
    },
    huntingStands: [
      {
        id: "1",
        name: "T1 - Björkpasset",
        latitude: 59.3300,
        longitude: 18.0700
      },
      {
        id: "2", 
        name: "T2 - Granpasset",
        latitude: 59.3280,
        longitude: 18.0650
      },
      {
        id: "3",
        name: "T3 - Tallpasset", 
        latitude: 59.3310,
        longitude: 18.0720
      }
    ]
  };

  const handleMenuToggle = () => {
    console.log('Menu toggle clicked');
  };

  const handleNavigateToPass = () => {
    console.log('Navigate to pass clicked:', testHuntData.assignedPass);
    alert(`Navigera till: ${testHuntData.assignedPass}`);
  };

  return (
    <div>
      <HuntNavigation 
        user={testUser}
        huntData={testHuntData}
        onMenuToggle={handleMenuToggle}
        onNavigateToPass={handleNavigateToPass}
      />
    </div>
  );
}