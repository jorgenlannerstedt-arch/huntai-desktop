import React, { useState, useEffect } from 'react';
import { Mail } from 'lucide-react';
import googleIcon from '@assets/Figma/google-color-svgrepo-com.svg';
import appleIcon from '@assets/Figma/apple-logo-svgrepo-com.svg';

interface MobileCreateAccountProps {
  onBack: () => void;
  onContinueEmail: () => void;
  onContinueGoogle: () => void;
  onContinueApple: () => void;
}

export default function MobileCreateAccount({
  onBack,
  onContinueEmail,
  onContinueGoogle,
  onContinueApple
}: MobileCreateAccountProps) {
  const [backgroundImage, setBackgroundImage] = useState<string>('');
  const [logo, setLogo] = useState<string>('');

  useEffect(() => {
    // Fetch background image
    fetch('/api/landing-background')
      .then(res => res.json())
      .then(data => {
        if (data.imageUrl) {
          setBackgroundImage(data.imageUrl);
        }
      })
      .catch(err => console.error('Error loading background:', err));

    // Fetch logo
    fetch('/api/logo-standing')
      .then(res => res.json())
      .then(data => {
        if (data.logoUrl) {
          setLogo(data.logoUrl);
        }
      })
      .catch(err => console.error('Error loading logo:', err));
  }, []);

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center relative"
      style={{
        backgroundImage: backgroundImage ? `url(${backgroundImage})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Logo - slightly smaller than welcome screen */}
      <div className="flex flex-col items-center mb-8">
        {logo && (
          <img 
            src={logo} 
            alt="Huntbase Logo"
            className="w-32 h-auto"
          />
        )}
      </div>
      
      {/* Main content */}
      <div className="flex flex-col items-center px-4 max-w-lg mx-auto w-full">
        
        {/* Title */}
        <div className="mb-8">
          <h1 className="text-gray-700 text-center"
             style={{ 
               fontFamily: 'Rockwell, serif',
               fontSize: '20px',
               fontWeight: 'normal'
             }}>
            Skapa ditt konto
          </h1>
        </div>

        {/* Authentication buttons */}
        <div className="w-full space-y-4 mb-8">
          {/* Email button */}
          <button
            onClick={onContinueEmail}
            className="w-full bg-white text-black font-bold rounded-md flex items-center justify-start px-4 mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px',
              paddingTop: '4px',
              margin: '0 auto'
            }}
          >
            <Mail className="w-5 h-5 mr-3" />
            Fortsätt med Email
          </button>

          {/* Google button */}
          <button
            onClick={onContinueGoogle}
            className="w-full bg-white text-black font-bold rounded-md flex items-center justify-start px-4 mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px',
              paddingTop: '4px',
              margin: '0 auto'
            }}
          >
            <img src={googleIcon} alt="Google" className="w-5 h-5 mr-3" />
            Fortsätt med Google
          </button>

          {/* Apple button */}
          <button
            onClick={onContinueApple}
            className="w-full bg-white text-black font-bold rounded-md flex items-center justify-start px-4 mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100"
            style={{
              fontFamily: 'Rockwell, serif',
              fontSize: '16px',
              maxWidth: '320px',
              height: '52px',
              paddingTop: '4px',
              margin: '0 auto'
            }}
          >
            <img src={appleIcon} alt="Apple" className="w-5 h-5 mr-3" />
            Fortsätt med Apple
          </button>
        </div>

        {/* Legal text */}
        <div className="px-4 text-center">
          <p className="text-gray-600"
             style={{ 
               fontFamily: 'Rockwell, serif',
               fontSize: '10px',
               fontWeight: 'normal',
               lineHeight: '1.4',
               maxWidth: '320px'
             }}>
            Genom att fortsätta godkänner du vårt{' '}
            <button 
              onClick={() => console.log('User agreement clicked')}
              className="text-gray-600 underline hover:text-gray-800"
              style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '10px',
                fontWeight: 'normal'
              }}
            >
              Användaravtal
            </button>
            {' '}och bekräftar att du förstår vår{' '}
            <button 
              onClick={() => console.log('Privacy policy clicked')}
              className="text-gray-600 underline hover:text-gray-800"
              style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '10px',
                fontWeight: 'normal'
              }}
            >
              Integritetspolicy
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  );
}