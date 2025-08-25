import React from 'react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';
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
            src={HuntbaseLogoVertical} 
            alt="HuntAi Logo" 
            className="w-40 h-auto"
          />
        </div>
        
        {/* Main content */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          
          {/* Status message */}
          <div className="mb-6 px-2">
            <h2 className="text-gray-700 text-center mb-2"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '24px',
                 fontWeight: 'normal'
               }}>
              Ingen jakt för närvarande
            </h2>
            <p className="text-gray-600 text-center mobile-text-safe"
               style={{ 
                 fontSize: 'clamp(17px, 4.4vw, 21px)',
                 lineHeight: '1.3',
                 wordBreak: 'keep-all',
                 overflowWrap: 'break-word'
               }}>
              Du har inga aktiva jakter just nu. Sök efter jakter eller vänta på inbjudningar från jaktledare.
            </p>
          </div>
          
          {/* Action buttons */}
          <button
            onClick={onEnterApp}
            className="w-full bg-orange-500 text-white font-bold rounded-md mb-4 mobile-touch-target transition-colors hover:bg-orange-600 active:bg-orange-700 flex items-center justify-center"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px',
              paddingTop: '4px'
            }}
          >
            Öppna HuntAi
          </button>
          
          <button
            onClick={onEnterApp}
            className="w-full bg-black text-white font-bold rounded-md mb-4 mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900 flex items-center justify-center"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px',
              paddingTop: '4px'
            }}
          >
            <Search className="w-5 h-5 mr-2" />
            Sök efter jakter
          </button>
          
          <button
            onClick={onEnterApp}
            className="w-full border-2 border-black text-black font-bold rounded-md mb-6 mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100 flex items-center justify-center"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px',
              paddingTop: '4px'
            }}
          >
            <Calendar className="w-5 h-5 mr-2" />
            Kommande jakter
          </button>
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