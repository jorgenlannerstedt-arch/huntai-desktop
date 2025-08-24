import { useQuery } from "@tanstack/react-query";
import { useLocation } from 'wouter';
import { Card } from "@/components/ui/card";

interface CustomTrophyCardProps {
  species: string;
  count: number;
  className?: string;
}

interface TrophyCard {
  id: number;
  species: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export default function CustomTrophyCard({ species, count, className = "" }: CustomTrophyCardProps) {
  // All hooks must be called at the top level, before any conditional logic
  const [, navigate] = useLocation();
  
  // Fetch all custom trophy cards
  const { data: trophyCards = [] } = useQuery<TrophyCard[]>({
    queryKey: ["/api/trophy-cards"],
    retry: false,
  });

  // Find trophy card for this specific species
  const trophyCard = trophyCards.find(card => card.species === species);

  // If no custom card exists, return null so we fall back to default trophy display
  if (!trophyCard) {
    console.log('No custom card found for species:', species, 'Available cards:', trophyCards.map(c => c.species));
    return null;
  }

  const handleClick = () => {
    console.log('Custom trophy card clicked for species:', species);
    console.log('Trophy card data:', trophyCard);
    const urlWithParams = `/jaktminnen?art=${encodeURIComponent(species)}`;
    console.log('Navigating to:', urlWithParams);
    navigate(urlWithParams);
  };

  console.log('Rendering custom trophy card for species:', species);

  return (
    <div 
      className={`cursor-pointer hover:scale-[1.06] flex flex-col ${className}`} 
      style={{ 
        transition: 'transform 0.5s ease-in',
        willChange: 'transform',
        pointerEvents: 'auto',
        zIndex: 10
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transition = 'transform 0.2s ease-out';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transition = 'transform 0.5s ease-in';
      }}
      onClick={(e) => {
        console.log('Click event triggered on custom trophy card for species:', species);
        alert(`Clicked on custom trophy card: ${species}`);
        e.preventDefault();
        e.stopPropagation();
        handleClick();
      }}
    >
      {/* PNG image with transparent background */}
      <div className="relative overflow-hidden" style={{ width: "140px", height: "140px" }}>
        <img
          src={trophyCard.imageUrl}
          alt={species}
          loading="lazy"
          className="w-full h-full object-contain"
          style={{ 
            imageRendering: 'auto',
            filter: 'blur(0)',
            transform: 'translateZ(0)',
            backfaceVisibility: 'hidden'
          }}
        />
      </div>
      
      {/* Text content below the illustration */}
      <div className="flex flex-col items-center justify-center text-center mt-2" style={{ width: "140px" }}>
        <h3 className="font-medium text-lg capitalize leading-tight text-black mb-1 text-center" style={{ transform: "translateY(2px)" }}>
          {species} [CUSTOM]
        </h3>
        <div className="bg-gray-800/80 w-5 h-5 rounded-md flex items-center justify-center" style={{ transform: "translateY(2px)" }}>
          <span className="text-xs font-bold text-white" style={{ 
            lineHeight: '1',
            fontFamily: 'Arial, sans-serif',
            fontSize: '10px'
          }}>
            {count}
          </span>
        </div>
      </div>
    </div>
  );
}