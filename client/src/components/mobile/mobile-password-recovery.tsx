import React, { useState } from 'react';
import { Mail, ChevronLeft, Check } from 'lucide-react';
import CreateAccountBg from '@assets/Figma/create_account.jpg';
import HuntcenterLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobilePasswordRecoveryProps {
  onBack: () => void;
  onSendRecovery: (email: string) => Promise<void>;
  isLoading: boolean;
  error?: string;
  success?: boolean;
}

export default function MobilePasswordRecovery({
  onBack,
  onSendRecovery,
  isLoading,
  error,
  success
}: MobilePasswordRecoveryProps) {
  const [email, setEmail] = useState('');

  const isEmailValid = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEmailValid()) return;
    await onSendRecovery(email);
  };

  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={CreateAccountBg} 
          alt="Password Recovery Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      
      {/* Content overlay */}
      <div className="relative z-10 flex flex-col h-full">
        {/* Back button */}
        <div className="absolute top-4 left-4 z-20">
          <button
            onClick={onBack}
            className="p-2 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/30 transition-colors"
            style={{ marginTop: '16px' }}
          >
            <ChevronLeft className="w-6 h-6 text-black" />
          </button>
        </div>

        {/* Main content area */}
        <div className="flex-1 flex flex-col items-center justify-start pt-20 px-4">
          {/* Logo */}
          <div className="mb-4">
            <img 
              src={HuntcenterLogoVertical} 
              alt="Huntcenter Logo" 
              className="mx-auto"
              style={{ height: '80px', width: 'auto' }}
            />
          </div>

          {/* Title */}
          <div className="mb-8">
            <h1 className="text-black text-center"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '20px',
                 fontWeight: 'normal'
               }}>
              Återställ lösenord
            </h1>
          </div>

          {/* Success message */}
          {success ? (
            <div className="w-full max-w-sm space-y-6">
              <div className="text-center">
                <div className="mb-4">
                  <Check className="w-16 h-16 text-green-500 mx-auto" />
                </div>
                <div className="mb-4">
                  <p className="text-black text-center"
                     style={{ 
                       fontFamily: 'Rockwell, serif',
                       fontSize: '16px',
                       fontWeight: 'normal',
                       lineHeight: '1.5'
                     }}>
                    Vi har skickat en återställningslänk till din e-postadress.
                  </p>
                </div>
                <div className="mb-6">
                  <p className="text-black text-center"
                     style={{ 
                       fontFamily: 'Rockwell, serif',
                       fontSize: '14px',
                       fontWeight: 'normal',
                       lineHeight: '1.4'
                     }}>
                    Kontrollera din inkorg och följ instruktionerna för att återställa ditt lösenord.
                  </p>
                </div>
                <button
                  onClick={onBack}
                  className="w-full bg-black text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    height: '52px',
                    paddingTop: '4px'
                  }}
                >
                  Tillbaka till inloggning
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-sm space-y-6">
              {/* Description */}
              <div className="text-center mb-6">
                <p className="text-black text-center"
                   style={{ 
                     fontFamily: 'Rockwell, serif',
                     fontSize: '14px',
                     fontWeight: 'normal',
                     lineHeight: '1.4'
                   }}>
                  Ange din e-postadress så skickar vi en länk för att återställa ditt lösenord.
                </p>
              </div>

              {/* Error message */}
              {error && (
                <div className="p-3 bg-red-100 border border-red-300 rounded-md">
                  <p className="text-red-700 text-sm text-center"
                     style={{ 
                       fontFamily: 'Rockwell, serif',
                       fontSize: '12px'
                     }}>
                    {error}
                  </p>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Email field */}
                <div>
                  <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                    E-postadress *
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                      style={{
                        fontFamily: 'Rockwell, serif',
                        fontSize: '16px',
                        height: '48px'
                      }}
                      placeholder="din@email.com"
                      required
                    />
                    {isEmailValid() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <Check className="w-5 h-5 text-green-500" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Send button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isLoading || !isEmailValid()}
                    className="w-full bg-black text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    style={{
                      fontFamily: 'Rockwell, serif',
                      fontSize: '16px',
                      height: '52px',
                      paddingTop: '4px'
                    }}
                  >
                    {isLoading ? 'Skickar...' : 'Skicka återställningslänk'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Copyright at very bottom */}
        <div className="absolute bottom-4 left-0 right-0 text-center">
          <div style={{ 
            fontFamily: 'Rockwell, serif',
            fontSize: '10px',
            fontWeight: 'normal',
            color: 'black'
          }}>
            © 2025 Huntcenter
          </div>
        </div>
      </div>
    </div>
  );
}