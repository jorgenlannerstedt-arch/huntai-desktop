import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ChevronLeft } from 'lucide-react';
import MobSplashBg from '@assets/Figma/mobsplash.jpg';
import HuntbaseLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileLoginFormProps {
  onBack: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onGoogleLogin?: () => void;
  onAppleLogin?: () => void;
  isLoading: boolean;
  error?: string;
}

export default function MobileLoginForm({
  onBack,
  onLogin,
  onGoogleLogin,
  onAppleLogin,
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

          {/* Divider */}
          <div className="flex items-center w-full mb-6" style={{ maxWidth: '320px', margin: '0 auto' }}>
            <div className="flex-1 border-t border-gray-300"></div>
            <span className="px-4 text-gray-500" style={{ fontSize: '14px', fontFamily: 'Inter, sans-serif' }}>ELLER</span>
            <div className="flex-1 border-t border-gray-300"></div>
          </div>

          {/* OAuth Login Buttons */}
          <div className="space-y-3 mb-6">
            {/* Google Login */}
            {onGoogleLogin && (
              <button
                onClick={onGoogleLogin}
                disabled={isLoading}
                className="w-full bg-white text-black font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-50 active:bg-gray-100 disabled:bg-gray-200 disabled:cursor-not-allowed flex items-center justify-center"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  maxWidth: '320px',
                  height: '52px',
                  paddingTop: '4px',
                  margin: '0 auto',
                  display: 'block',
                  border: '2px solid #4285f4'
                }}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285f4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#fbbc05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#ea4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Fortsätt med Google
              </button>
            )}

            {/* Apple Login */}
            {onAppleLogin && (
              <button
                onClick={onAppleLogin}
                disabled={isLoading}
                className="w-full bg-black text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900 disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center"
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
                <svg className="w-5 h-5 mr-2 fill-current" viewBox="0 0 24 24">
                  <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>
                </svg>
                Fortsätt med Apple
              </button>
            )}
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