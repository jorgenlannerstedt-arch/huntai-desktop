import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ChevronLeft } from 'lucide-react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileLoginFormProps {
  onBack: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  isLoading: boolean;
  error?: string;
}

export default function MobileLoginForm({
  onBack,
  onLogin,
  isLoading,
  error
}: MobileLoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    await onLogin(email, password);
  };

  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={MobSplashBg} 
          alt="Huntbase Mobile Background" 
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
            <ChevronLeft className="w-6 h-6 text-gray-700" />
          </button>
        </div>
        
        {/* Logo */}
        <div className="flex justify-center" style={{ paddingTop: '48px', paddingBottom: '24px' }}>
          <img 
            src={HuntbaseLogoVertical} 
            alt="Huntbase Logo"
            className="w-32 h-auto"
          />
        </div>
        
        {/* Main content */}
        <div className="flex flex-col items-center px-4 max-w-xl mx-auto w-full" style={{ paddingTop: '16px' }}>
          {/* Title */}
          <div className="mb-4">
            <h1 className="text-gray-700 text-center"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '20px',
                 fontWeight: 'normal'
               }}>
              Logga in
            </h1>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-md w-full max-w-xs">
              <p className="text-red-700 text-sm text-center"
                 style={{ 
                   fontFamily: 'Rockwell, serif',
                   fontSize: '12px'
                 }}>
                {error}
              </p>
            </div>
          )}

          {/* Login form */}
          <form onSubmit={handleSubmit} className="w-full space-y-4 mb-8">
            {/* Email input */}
            <div className="relative" style={{ maxWidth: '320px', margin: '0 auto' }}>
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                <Mail className="w-5 h-5 text-black" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                className="w-full bg-white text-black rounded-md pr-4 mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px',
                  paddingLeft: '48px',
                  border: '1px solid #e5e7eb'
                }}
              />
            </div>

            {/* Password input */}
            <div className="relative" style={{ maxWidth: '320px', margin: '0 auto' }}>
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10">
                <Lock className="w-5 h-5 text-black" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Lösenord"
                required
                className="w-full bg-white text-black rounded-md pr-12 mobile-touch-target transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px',
                  paddingLeft: '48px',
                  border: '1px solid #e5e7eb'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5 text-gray-500" />
                ) : (
                  <Eye className="w-5 h-5 text-gray-500" />
                )}
              </button>
            </div>

            {/* Login button */}
            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full bg-black text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900 disabled:bg-gray-400 disabled:cursor-not-allowed"
              style={{
                fontFamily: 'Rockwell, serif',
                fontSize: '16px',
                maxWidth: '320px',
                height: '52px',
                paddingTop: '4px',
                margin: '0 auto',
                display: 'block'
              }}
            >
              {isLoading ? 'Loggar in...' : 'Logga in'}
            </button>
          </form>

          {/* Forgot password link */}
          <div className="text-center mb-6">
            <button
              type="button"
              onClick={() => console.log('Forgot password clicked')}
              className="text-gray-600 hover:text-gray-800 transition-colors"
              style={{ 
                fontFamily: 'Rockwell, serif',
                fontSize: '14px',
                textDecoration: 'underline',
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              Glömt lösenord?
            </button>
          </div>

          {/* Offline mode info */}
          <div className="text-center mb-6">
            <p className="text-gray-600 text-sm" style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '11px',
              maxWidth: '320px',
              margin: '0 auto',
              lineHeight: '1.4'
            }}>
              Fungerar offline efter första inloggningen
            </p>
          </div>
          
          {/* Legal text */}
          <div className="px-4 text-center mb-6">
            <div style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '10px',
              fontWeight: 'normal',
              maxWidth: '320px',
              margin: '0 auto',
              color: '#666',
              height: '24px',
              overflow: 'hidden'
            }}>
              <span style={{ 
                display: 'block',
                lineHeight: '12px',
                height: '12px',
                marginBottom: '0px'
              }}>
                Genom att fortsätta godkänner du vårt{' '}
                <span 
                  onClick={() => console.log('User agreement clicked')}
                  style={{ 
                    textDecoration: 'underline',
                    cursor: 'pointer'
                  }}
                >
                  Användaravtal
                </span>
              </span>
              <span style={{ 
                display: 'block',
                lineHeight: '12px',
                height: '12px'
              }}>
                och bekräftar att du förstår vår{' '}
                <span 
                  onClick={() => console.log('Privacy policy clicked')}
                  style={{ 
                    textDecoration: 'underline',
                    cursor: 'pointer'
                  }}
                >
                  Integritetspolicy
                </span>
                .
              </span>
            </div>
          </div>
        </div>
        
        {/* Copyright text at the bottom */}
        <div className="mt-auto pb-safe-area-inset-bottom" style={{ paddingBottom: '24px' }}>
          <p className="text-center text-gray-600"
             style={{ 
               fontFamily: 'Rockwell, serif',
               fontSize: '12px',
               fontWeight: 'normal'
             }}>
            © 2025 Huntbase
          </p>
        </div>
      </div>
    </div>
  );
}