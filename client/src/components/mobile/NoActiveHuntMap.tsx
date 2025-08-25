import React from 'react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntAiLogo from '@assets/HuntAi_vert.svg';
import { Settings, Search, Calendar } from 'lucide-react';

interface NoActiveHuntMapProps {
  onLocationUpdate?: (location: { latitude: number; longitude: number }) => void;
  onEnterApp?: () => void;
}

const NoActiveHuntMap: React.FC<NoActiveHuntMapProps> = ({ onLocationUpdate, onEnterApp }) => {
  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={MobSplashBg} 
          alt="HuntAi Mobile Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      
      {/* Content overlay */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Logo at the top */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntAiLogo} 
            alt="HuntAi Logo" 
            className="w-56 h-auto"
          />
        </div>
        
        {/* Main content */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          
          {/* Welcome message */}
          <div className="mb-6 px-2">
            <h2 className="text-gray-700 text-center mb-2"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '24px',
                 fontWeight: 'normal'
               }}>
              Välkommen till HuntAi
            </h2>
            <p className="text-gray-600 text-center mobile-text-safe"
               style={{ 
                 fontSize: 'clamp(17px, 4.4vw, 21px)',
                 lineHeight: '1.3',
                 wordBreak: 'keep-all',
                 overflowWrap: 'break-word'
               }}>
              Utforska kartor, hantera egendomar och förbered dig för nästa jakt.
            </p>
          </div>
          
          {/* App is ready to explore */}
          <div className="text-center">
            <p className="text-gray-500 text-sm" style={{ fontSize: '14px' }}>
              Appen är redo att utforskas
            </p>
          </div>
          
          {/* Additional feature info */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center text-gray-600">
              <Calendar className="w-5 h-5 mr-3" />
              <span className="text-sm">Få inbjudningar från jaktledare</span>
            </div>
            <div className="flex items-center text-gray-600">
              <Search className="w-5 h-5 mr-3" />
              <span className="text-sm">Hitta närliggande jakter</span>
            </div>
            <div className="flex items-center text-gray-600">
              <Settings className="w-5 h-5 mr-3" />
              <span className="text-sm">Hantera dina jaktinställningar</span>
            </div>
          </div>
        </div>
        
        {/* Bottom copyright */}
        <div className="mt-auto mb-4 flex justify-center">
          <p className="text-gray-500 text-center"
             style={{ 
               fontFamily: 'Rockwell, serif',
               fontSize: '12px',
               fontWeight: 'normal'
             }}>
            © 2025 HuntAi
          </p>
        </div>
      </div>
    </div>
  );
};

export default NoActiveHuntMap;