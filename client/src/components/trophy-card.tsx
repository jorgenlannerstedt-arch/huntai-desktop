interface TrophyCardProps {
  species: string;
  count: number;
  lastHuntDate: string | null;
  bestDistance: number | null;
}

const getSpeciesIcon = (species: string): JSX.Element => {
  const iconMap: Record<string, JSX.Element> = {
    älg: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="50" r="45" fill="#8B4513" stroke="#654321" strokeWidth="2"/>
        <path d="M20 30 Q15 25 10 30 Q12 35 20 35 M80 30 Q85 25 90 30 Q88 35 80 35" fill="#654321"/>
        <path d="M30 45 Q50 35 70 45 Q65 55 50 50 Q35 55 30 45" fill="#A0522D"/>
        <circle cx="40" cy="42" r="3" fill="#000"/>
        <circle cx="60" cy="42" r="3" fill="#000"/>
        <path d="M45 52 Q50 55 55 52" stroke="#000" strokeWidth="2" fill="none"/>
      </svg>
    ),
    rådjur: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="50" r="35" fill="#D2691E" stroke="#A0522D" strokeWidth="2"/>
        <path d="M35 25 L40 15 M40 25 L45 15 M55 25 L60 15 M60 25 L65 15" stroke="#8B4513" strokeWidth="2"/>
        <circle cx="42" cy="45" r="2" fill="#000"/>
        <circle cx="58" cy="45" r="2" fill="#000"/>
        <path d="M47 55 Q50 58 53 55" stroke="#000" strokeWidth="2" fill="none"/>
        <path d="M48 52 Q50 50 52 52" fill="#000"/>
      </svg>
    ),
    kronhjort: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="35" fill="#8B4513" stroke="#654321" strokeWidth="2"/>
        <path d="M25 20 Q20 10 15 25 Q18 15 25 20 M30 15 Q25 5 20 20 M35 18 Q30 8 25 23" stroke="#654321" strokeWidth="3" fill="none"/>
        <path d="M75 20 Q80 10 85 25 Q82 15 75 20 M70 15 Q75 5 80 20 M65 18 Q70 8 75 23" stroke="#654321" strokeWidth="3" fill="none"/>
        <circle cx="42" cy="50" r="2" fill="#000"/>
        <circle cx="58" cy="50" r="2" fill="#000"/>
        <path d="M47 60 Q50 63 53 60" stroke="#000" strokeWidth="2" fill="none"/>
      </svg>
    ),
    dovhjort: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="35" fill="#CD853F" stroke="#A0522D" strokeWidth="2"/>
        <path d="M30 25 Q25 15 20 30 Q25 20 30 25 M35 20 Q30 10 25 25" stroke="#8B4513" strokeWidth="2" fill="none"/>
        <path d="M70 25 Q75 15 80 30 Q75 20 70 25 M65 20 Q70 10 75 25" stroke="#8B4513" strokeWidth="2" fill="none"/>
        <circle cx="42" cy="50" r="2" fill="#000"/>
        <circle cx="58" cy="50" r="2" fill="#000"/>
        <circle cx="35" cy="45" r="3" fill="#FFF" opacity="0.8"/>
        <circle cx="65" cy="48" r="2" fill="#FFF" opacity="0.8"/>
        <path d="M47 60 Q50 63 53 60" stroke="#000" strokeWidth="2" fill="none"/>
      </svg>
    ),
    vildsvin: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="35" fill="#696969" stroke="#2F4F4F" strokeWidth="2"/>
        <path d="M30 45 Q20 40 15 50 Q20 55 30 50" fill="#8B4513"/>
        <path d="M70 45 Q80 40 85 50 Q80 55 70 50" fill="#8B4513"/>
        <circle cx="40" cy="48" r="2" fill="#000"/>
        <circle cx="60" cy="48" r="2" fill="#000"/>
        <path d="M45 58 Q50 62 55 58" stroke="#000" strokeWidth="2" fill="none"/>
        <path d="M42 60 L45 65 M58 60 L55 65" stroke="#FFF" strokeWidth="2"/>
      </svg>
    ),
    björn: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="40" fill="#654321" stroke="#8B4513" strokeWidth="2"/>
        <circle cx="35" cy="35" r="12" fill="#654321" stroke="#8B4513" strokeWidth="1"/>
        <circle cx="65" cy="35" r="12" fill="#654321" stroke="#8B4513" strokeWidth="1"/>
        <circle cx="40" cy="50" r="2" fill="#000"/>
        <circle cx="60" cy="50" r="2" fill="#000"/>
        <path d="M45 62 Q50 67 55 62" stroke="#000" strokeWidth="3" fill="none"/>
        <path d="M48 58 Q50 56 52 58" fill="#000"/>
      </svg>
    ),
    varg: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="35" fill="#708090" stroke="#2F4F4F" strokeWidth="2"/>
        <path d="M30 30 Q25 20 20 35 Q25 25 30 30" fill="#708090"/>
        <path d="M70 30 Q75 20 80 35 Q75 25 70 30" fill="#708090"/>
        <circle cx="40" cy="48" r="2" fill="#FFD700"/>
        <circle cx="60" cy="48" r="2" fill="#FFD700"/>
        <path d="M45 58 Q50 62 55 58" stroke="#000" strokeWidth="2" fill="none"/>
        <path d="M48 55 Q50 53 52 55" fill="#000"/>
      </svg>
    ),
    lodjur: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="35" fill="#DEB887" stroke="#D2691E" strokeWidth="2"/>
        <path d="M30 30 Q25 20 20 35 Q25 25 30 30 L32 22" fill="#DEB887" stroke="#8B4513" strokeWidth="1"/>
        <path d="M70 30 Q75 20 80 35 Q75 25 70 30 L68 22" fill="#DEB887" stroke="#8B4513" strokeWidth="1"/>
        <circle cx="40" cy="48" r="2" fill="#228B22"/>
        <circle cx="60" cy="48" r="2" fill="#228B22"/>
        <circle cx="35" cy="45" r="1" fill="#8B4513"/>
        <circle cx="45" cy="42" r="1" fill="#8B4513"/>
        <circle cx="55" cy="44" r="1" fill="#8B4513"/>
        <path d="M45 58 Q50 62 55 58" stroke="#000" strokeWidth="2" fill="none"/>
      </svg>
    ),
    hare: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="60" r="30" fill="#D2B48C" stroke="#DEB887" strokeWidth="2"/>
        <ellipse cx="35" cy="30" rx="8" ry="20" fill="#D2B48C" stroke="#DEB887" strokeWidth="1"/>
        <ellipse cx="65" cy="30" rx="8" ry="20" fill="#D2B48C" stroke="#DEB887" strokeWidth="1"/>
        <circle cx="42" cy="55" r="2" fill="#000"/>
        <circle cx="58" cy="55" r="2" fill="#000"/>
        <path d="M46 65 Q50 68 54 65" stroke="#000" strokeWidth="2" fill="none"/>
        <ellipse cx="50" cy="75" rx="4" ry="2" fill="#FFF"/>
      </svg>
    ),
    kanin: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="60" r="28" fill="#DEB887" stroke="#D2B48C" strokeWidth="2"/>
        <ellipse cx="38" cy="35" rx="6" ry="18" fill="#DEB887" stroke="#D2B48C" strokeWidth="1"/>
        <ellipse cx="62" cy="35" rx="6" ry="18" fill="#DEB887" stroke="#D2B48C" strokeWidth="1"/>
        <circle cx="43" cy="55" r="2" fill="#000"/>
        <circle cx="57" cy="55" r="2" fill="#000"/>
        <path d="M47 65 Q50 68 53 65" stroke="#000" strokeWidth="2" fill="none"/>
        <ellipse cx="50" cy="73" rx="3" ry="2" fill="#FFF"/>
      </svg>
    ),
    räv: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="32" fill="#FF6347" stroke="#DC143C" strokeWidth="2"/>
        <path d="M32 35 Q28 25 25 40 Q30 30 32 35" fill="#FF6347"/>
        <path d="M68 35 Q72 25 75 40 Q70 30 68 35" fill="#FF6347"/>
        <circle cx="42" cy="50" r="2" fill="#000"/>
        <circle cx="58" cy="50" r="2" fill="#000"/>
        <path d="M45 60 Q50 65 55 60" stroke="#000" strokeWidth="2" fill="none"/>
        <path d="M48 57 Q50 55 52 57" fill="#000"/>
        <path d="M35 70 Q25 75 20 85" stroke="#FF6347" strokeWidth="4"/>
      </svg>
    ),
    fasantupp: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="30" fill="#8B4513" stroke="#654321" strokeWidth="2"/>
        <path d="M45 30 Q50 25 55 30 Q52 35 50 32 Q48 35 45 30" fill="#DC143C"/>
        <circle cx="43" cy="50" r="2" fill="#000"/>
        <circle cx="57" cy="50" r="2" fill="#000"/>
        <path d="M48 58 Q50 60 52 58" stroke="#FFD700" strokeWidth="2" fill="none"/>
        <path d="M25 60 Q15 65 10 75 M75 60 Q85 65 90 75" stroke="#228B22" strokeWidth="3"/>
        <path d="M30 70 Q20 80 15 90 M70 70 Q80 80 85 90" stroke="#228B22" strokeWidth="2"/>
      </svg>
    ),
    gräsand: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="30" fill="#228B22" stroke="#006400" strokeWidth="2"/>
        <circle cx="50" cy="35" r="15" fill="#006400" stroke="#228B22" strokeWidth="1"/>
        <circle cx="45" cy="32" r="1" fill="#000"/>
        <circle cx="55" cy="32" r="1" fill="#000"/>
        <path d="M48 38 Q50 40 52 38" stroke="#FFD700" strokeWidth="2" fill="none"/>
        <path d="M25 70 Q15 75 10 85 M75 70 Q85 75 90 85" stroke="#4169E1" strokeWidth="3"/>
      </svg>
    ),
    grågås: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="32" fill="#696969" stroke="#2F4F4F" strokeWidth="2"/>
        <circle cx="50" cy="32" r="18" fill="#696969" stroke="#2F4F4F" strokeWidth="1"/>
        <circle cx="45" cy="28" r="1" fill="#000"/>
        <circle cx="55" cy="28" r="1" fill="#000"/>
        <path d="M48 35 Q50 38 52 35" stroke="#FFD700" strokeWidth="2" fill="none"/>
        <path d="M20 70 Q10 75 5 85 M80 70 Q90 75 95 85" stroke="#4169E1" strokeWidth="4"/>
      </svg>
    ),
    morkulla: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="28" fill="#8B4513" stroke="#654321" strokeWidth="2"/>
        <circle cx="45" cy="48" r="1.5" fill="#000"/>
        <circle cx="55" cy="48" r="1.5" fill="#000"/>
        <path d="M45 58 Q55 65 60 58" stroke="#8B4513" strokeWidth="3" fill="none"/>
        <circle cx="35" cy="50" r="1" fill="#D2691E"/>
        <circle cx="42" cy="45" r="1" fill="#D2691E"/>
        <circle cx="58" cy="47" r="1" fill="#D2691E"/>
        <circle cx="65" cy="52" r="1" fill="#D2691E"/>
      </svg>
    ),
    kråka: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="30" fill="#000" stroke="#2F2F2F" strokeWidth="2"/>
        <circle cx="45" cy="48" r="2" fill="#000"/>
        <circle cx="55" cy="48" r="2" fill="#000"/>
        <path d="M45 58 Q50 62 55 58" stroke="#333" strokeWidth="2" fill="none"/>
        <path d="M25 65 Q15 70 10 80 M75 65 Q85 70 90 80" stroke="#000" strokeWidth="3"/>
      </svg>
    ),
    bäver: (
      <svg viewBox="0 0 100 100" className="w-20 h-20 mx-auto mb-4">
        <circle cx="50" cy="55" r="32" fill="#8B4513" stroke="#654321" strokeWidth="2"/>
        <circle cx="42" cy="50" r="2" fill="#000"/>
        <circle cx="58" cy="50" r="2" fill="#000"/>
        <path d="M45 60 Q50 63 55 60" stroke="#000" strokeWidth="2" fill="none"/>
        <path d="M48 57 Q50 55 52 57" fill="#000"/>
        <path d="M40 65 Q30 70 25 80" stroke="#8B4513" strokeWidth="4"/>
        <path d="M60 65 Q70 70 75 80" stroke="#8B4513" strokeWidth="4"/>
        <rect x="47" y="62" width="6" height="4" fill="#FFF"/>
      </svg>
    ),
  };
  
  return iconMap[species] || iconMap.rådjur;
};

const getSpeciesDisplayName = (species: string): string => {
  // Species names are already in Swedish, just capitalize first letter
  return species.charAt(0).toUpperCase() + species.slice(1);
};

export default function TrophyCard({ species, count, lastHuntDate, bestDistance }: TrophyCardProps) {
  const handleClick = () => {
    window.location.href = `/hunts/species/${species}`;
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
      onClick={handleClick}
      className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1"
    >
      <div className="p-6 text-center">
        <div className="rounded-full border-4 border-warm-brown p-2 inline-block mb-4 bg-sage">
          {getSpeciesIcon(species)}
        </div>
        <h3 className="font-bold text-xl text-charcoal mb-2">
          {getSpeciesDisplayName(species)}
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
        </div>
      </div>
    </div>
  );
}
