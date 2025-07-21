import React from 'react';
import MapboxHuntNavigation from '@/components/mobile/MapboxHuntNavigation';

function MobileBasic() {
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

    boundary: [
      [59.303507, 18.380636] as [number, number], [59.305106, 18.355539] as [number, number], [59.304366, 18.355449] as [number, number], [59.30426, 18.353856] as [number, number], [59.303699, 18.354234] as [number, number], [59.301831, 18.352114] as [number, number], [59.301551, 18.350085] as [number, number], [59.302056, 18.348304] as [number, number], [59.301323, 18.347735] as [number, number], [59.300913, 18.347794] as [number, number], [59.300653, 18.348446] as [number, number], [59.299548, 18.346369] as [number, number], [59.298941, 18.348055] as [number, number], [59.298311, 18.348282] as [number, number], [59.297811, 18.343991] as [number, number], [59.295774, 18.344125] as [number, number], [59.291985, 18.355904] as [number, number], [59.289257, 18.371277] as [number, number], [59.287521, 18.370553] as [number, number], [59.286638, 18.362024] as [number, number], [59.285111, 18.362288] as [number, number], [59.282313, 18.363496] as [number, number], [59.280337, 18.366996] as [number, number], [59.276189, 18.371597] as [number, number], [59.275691, 18.37152] as [number, number], [59.272657, 18.377073] as [number, number], [59.274321, 18.381822] as [number, number], [59.271535, 18.393523] as [number, number], [59.269114, 18.401525] as [number, number], [59.268638, 18.408079] as [number, number], [59.269917, 18.411029] as [number, number], [59.268254, 18.416881] as [number, number], [59.270079, 18.423635] as [number, number], [59.27605560064646, 18.42716217041016] as [number, number], [59.27956350704184, 18.421840667724613] as [number, number], [59.28272031381474, 18.422012329101566] as [number, number], [59.28473700934552, 18.42063903808594] as [number, number], [59.285876827885154, 18.415489196777347] as [number, number], [59.286282, 18.409639] as [number, number], [59.287162, 18.406069] as [number, number], [59.288635, 18.404837] as [number, number], [59.289196, 18.400788] as [number, number], [59.289937, 18.400823] as [number, number], [59.289626, 18.405751] as [number, number], [59.290029, 18.410325] as [number, number], [59.289652, 18.413035] as [number, number], [59.289723, 18.431087] as [number, number], [59.292921, 18.430896] as [number, number], [59.29374, 18.435493] as [number, number], [59.295873, 18.440347] as [number, number], [59.297746, 18.439293] as [number, number], [59.299821, 18.423001] as [number, number], [59.301516, 18.420348] as [number, number], [59.301137, 18.419022] as [number, number], [59.301634, 18.417695] as [number, number], [59.303901, 18.403221] as [number, number], [59.305105, 18.402971] as [number, number], [59.306354, 18.387959] as [number, number], [59.303507, 18.380636] as [number, number]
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
    // Menu toggle functionality
  };

  const handleNavigateToPass = () => {
    // Navigate to assigned pass
  };

  return (
    <div>
      <MapboxHuntNavigation 
        user={testUser}
        huntData={testHuntData}
        onMenuToggle={handleMenuToggle}
        onNavigateToPass={handleNavigateToPass}
      />
    </div>
  );
}

export default MobileBasic;