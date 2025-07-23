import HuntNavigationSimple from '@/components/mobile/hunt-navigation-simple';

export default function NavigateToStandPage() {
  const handleMenuOpen = () => {
    console.log('Menu button clicked - slide up menu to be implemented');
  };

  // Test data for hunt navigation
  const testUser = {
    firstName: "Magnus",
    lastName: "Svensson"
  };

  const testHuntData = {
    title: "Morgonjakten vid Bergvik",
    assignedPass: "S1", 
    currentSat: 1,
    totalSats: 2,
    location: {
      latitude: 59.290707,
      longitude: 18.388554
    },
    huntingStands: [
      { id: 'S1', name: 'S1', latitude: 59.285876, longitude: 18.395489 },
      { id: 'S2', name: 'S2', latitude: 59.287234, longitude: 18.391123 }
    ]
  };

  return <HuntNavigationSimple user={testUser} huntData={testHuntData} />;
}