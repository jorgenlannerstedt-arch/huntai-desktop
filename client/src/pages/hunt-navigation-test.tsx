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
    assignedPass: "Hangaren",  // Using actual stand from the property
    currentSat: 1,
    totalSats: 3,
    location: {
      latitude: 59.290707,  // Actual Bergvik property coordinates  
      longitude: 18.388554
    },
    address: "Bergvik Skogsområde, 742 91 Östhammar",
    boundary: [
      [59.303507, 18.380636], [59.305106, 18.355539], [59.304366, 18.355449], [59.30426, 18.353856], [59.303699, 18.354234], [59.301831, 18.352114], [59.301551, 18.350085], [59.302056, 18.348304], [59.301323, 18.347735], [59.300913, 18.347794], [59.300653, 18.348446], [59.299548, 18.346369], [59.298941, 18.348055], [59.298311, 18.348282], [59.297811, 18.343991], [59.295774, 18.344125], [59.291985, 18.355904], [59.289257, 18.371277], [59.287521, 18.370553], [59.286638, 18.362024], [59.285111, 18.362288], [59.282313, 18.363496], [59.280337, 18.366996], [59.276189, 18.371597], [59.275691, 18.37152], [59.272657, 18.377073], [59.274321, 18.381822], [59.271535, 18.393523], [59.269114, 18.401525], [59.268638, 18.408079], [59.269917, 18.411029], [59.268254, 18.416881], [59.270079, 18.423635], [59.27605560064646, 18.42716217041016], [59.27956350704184, 18.421840667724613], [59.28272031381474, 18.422012329101566], [59.28473700934552, 18.42063903808594], [59.285876827885154, 18.415489196777347], [59.286282, 18.409639], [59.287162, 18.406069], [59.288635, 18.404837], [59.289196, 18.400788], [59.289937, 18.400823], [59.289626, 18.405751], [59.290029, 18.410325], [59.289652, 18.413035], [59.289723, 18.431087], [59.292921, 18.430896], [59.29374, 18.435493], [59.295873, 18.440347], [59.297746, 18.439293], [59.299821, 18.423001], [59.301516, 18.420348], [59.301137, 18.419022], [59.301634, 18.417695], [59.303901, 18.403221], [59.305105, 18.402971], [59.306354, 18.387959], [59.303507, 18.380636]
    ],
    huntingStands: [
      {
        id: "1",
        name: "Hangaren",
        latitude: 59.279713,
        longitude: 18.38733
      },
      {
        id: "2", 
        name: "S10",
        latitude: 59.27406,
        longitude: 18.401281
      },
      {
        id: "3",
        name: "72", 
        latitude: 59.29738,
        longitude: 18.360968
      },
      {
        id: "4",
        name: "Brasan",
        latitude: 59.299152,
        longitude: 18.365463
      },
      {
        id: "5",
        name: "Pass 7",
        latitude: 59.29319,
        longitude: 18.361395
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