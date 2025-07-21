import { ChevronUp } from 'lucide-react';
import MapboxHuntingMap from './MapboxHuntingMap';
import HuntbaseLogo from '@assets/Figma/Huntbase_liggande.svg';

interface NavigateToStandProps {
  onMenuOpen?: () => void;
}

export default function NavigateToStand({ onMenuOpen }: NavigateToStandProps) {
  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {/* Map Background - Full Screen */}
      <div className="absolute inset-0">
        <MapboxHuntingMap className="w-full h-full" propertyId={1} />
      </div>

      {/* Bottom Navigation Bar */}
      <div 
        className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-4 z-50"
        style={{
          height: '60px',
          backgroundColor: '#EFEDDE'
        }}
      >
        {/* Logo Left */}
        <div className="flex items-center">
          <img 
            src={HuntbaseLogo} 
            alt="Huntbase" 
            className="h-10"
          />
        </div>

        {/* Menu Button Right */}
        <button
          onClick={onMenuOpen}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-black/10 hover:bg-black/20 transition-colors"
          aria-label="Open menu"
        >
          <ChevronUp className="w-6 h-6 text-black" />
        </button>
      </div>
    </div>
  );
}