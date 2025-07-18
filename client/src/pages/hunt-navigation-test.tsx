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
      latitude: 59.8586,  // Central Sweden forest area
      longitude: 17.6389
    },
    address: "Bergvik Skogsområde, 742 91 Östhammar",
    huntingStands: [
      {
        id: "1",
        name: "T1 - Björkpasset",
        latitude: 59.8600,
        longitude: 17.6400
      },
      {
        id: "2", 
        name: "T2 - Granpasset",
        latitude: 59.8570,
        longitude: 17.6370
      },
      {
        id: "3",
        name: "T3 - Tallpasset", 
        latitude: 59.8590,
        longitude: 17.6420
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