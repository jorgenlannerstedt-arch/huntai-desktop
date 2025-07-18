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
      latitude: 62.3875,  // Northern Sweden hunting ground coordinates
      longitude: 17.2773
    },
    huntingStands: [
      {
        id: "1",
        name: "T1 - Björkpasset",
        latitude: 62.3900,
        longitude: 17.2800
      },
      {
        id: "2", 
        name: "T2 - Granpasset",
        latitude: 62.3850,
        longitude: 17.2750
      },
      {
        id: "3",
        name: "T3 - Tallpasset", 
        latitude: 62.3920,
        longitude: 17.2820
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