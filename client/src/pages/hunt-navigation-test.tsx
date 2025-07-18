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
      latitude: 59.290707,  // Actual Bergvik property coordinates
      longitude: 18.388554
    },
    address: "Bergvik Skogsområde, 742 91 Östhammar",
    huntingStands: [
      {
        id: "1",
        name: "T1 - Björkpasset",
        latitude: 59.292000,
        longitude: 18.390000
      },
      {
        id: "2", 
        name: "T2 - Granpasset",
        latitude: 59.289000,
        longitude: 18.385000
      },
      {
        id: "3",
        name: "T3 - Tallpasset", 
        latitude: 59.294000,
        longitude: 18.392000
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