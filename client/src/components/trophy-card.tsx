import { useLocation } from "wouter";

interface TrophyCardProps {
  species: string;
  count: number;
  lastHuntDate: string | null;
  bestDistance: number | null;
  lastAmmunitionType: string | null;
  lastAnimalAge: number | null;
  lastAnimalWeight: number | null;
}

const getSpeciesImage = (species: string): string => {
  const imageMap: Record<string, string> = {
    älg: "https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    rådjur: "https://images.unsplash.com/photo-1544550285-f813152fb2fd?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    kronhjort: "https://images.unsplash.com/photo-1518709268805-4e9042af2176?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    dovhjort: "https://images.unsplash.com/photo-1571115764595-644a1f56a55c?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    vildsvin: "https://images.unsplash.com/photo-1605027990121-3b2c6c89f6b4?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    björn: "https://images.unsplash.com/photo-1516896274811-966dffd2b076?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    varg: "https://images.unsplash.com/photo-1546182990-dffeafbe841d?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    lodjur: "https://images.unsplash.com/photo-1515491959654-b5b37ff60433?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    hare: "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    kanin: "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    räv: "https://images.unsplash.com/photo-1474511320723-9a56873867b5?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    fasantupp: "https://images.unsplash.com/photo-1587464013671-7c38ef5c9f7d?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    gräsand: "https://images.unsplash.com/photo-1571068316344-75bc76f77890?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    grågås: "https://images.unsplash.com/photo-1605027990041-2d4c1cc6a03b?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    morkulla: "https://images.unsplash.com/photo-1551717743-49959800b1f6?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    kråka: "https://images.unsplash.com/photo-1555169062-013468b47731?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
    bäver: "https://images.unsplash.com/photo-1551632436-cbf8dd35adfa?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=400&q=80",
  };
  
  return imageMap[species] || imageMap.rådjur;
};

const getSpeciesDisplayName = (species: string): string => {
  // Species names are already in Swedish, just capitalize first letter
  return species.charAt(0).toUpperCase() + species.slice(1);
};

export default function TrophyCard({ species, count, lastHuntDate, bestDistance, lastAmmunitionType, lastAnimalAge, lastAnimalWeight }: TrophyCardProps) {
  const [, setLocation] = useLocation();
  
  const handleClick = () => {
    console.log('Default trophy card clicked for species:', species);
    console.log('Trophy data:', { species, count, lastHuntDate, bestDistance });
    const urlWithParams = `/jaktminnen?species=${encodeURIComponent(species)}`;
    console.log('Navigating to:', urlWithParams);
    // Use window.location.href to force reload with URL parameters
    window.location.href = urlWithParams;
  };

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return "Inga jakter";
    const date = new Date(dateString);
    const months = [
      'jan', 'feb', 'mar', 'apr', 'maj', 'jun',
      'jul', 'aug', 'sep', 'okt', 'nov', 'dec'
    ];
    return `${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  return (
    <div 
      key={`trophy-${species}-v2`}
      onClick={(e) => {
        console.log('Click event triggered on default trophy card for species:', species);
        alert(`Clicked on default trophy card: ${species}`);
        e.preventDefault();
        e.stopPropagation();
        handleClick();
      }}
      className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 hover:scale-[1.02]"
      style={{
        pointerEvents: 'auto',
        zIndex: 10
      }}
    >
      <div className="p-6 text-center">
        <img 
          src={getSpeciesImage(species)} 
          alt={`${species} jaktminne`} 
          loading="lazy"
          className="w-12 h-12 mx-auto mb-4 rounded-full object-cover border-4 border-warm-brown"
        />
        <h3 className="font-medium text-xl text-charcoal mb-4">
          {getSpeciesDisplayName(species)} [DEFAULT]
        </h3>
        <div className="flex items-center justify-center mb-3">
          <span className="text-3xl font-bold text-forest">{count}</span>
        </div>
        <div className="text-sm text-gray-500 space-y-1">
          <p>
            <svg className="inline w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM5 19V8h14v11H5z"/>
            </svg>
            Senast: {formatDate(lastHuntDate)}
          </p>
          <p>
            <svg className="inline w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
            </svg>
            Avstånd: {bestDistance ? `${bestDistance} m` : 'Ej angivet'}
          </p>
          {lastAmmunitionType && (
            <p>
              <svg className="inline w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
              </svg>
              Ammunition: {lastAmmunitionType.charAt(0).toUpperCase() + lastAmmunitionType.slice(1)}
            </p>
          )}
          {lastAnimalAge && (
            <p>
              🎂 Ålder: {lastAnimalAge} år
            </p>
          )}
          {lastAnimalWeight && (
            <p>
              ⚖️ Vikt: {lastAnimalWeight} kg
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
