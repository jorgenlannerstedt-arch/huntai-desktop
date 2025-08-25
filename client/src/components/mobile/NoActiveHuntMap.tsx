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
        
        {/* Main content - minimal interface */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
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