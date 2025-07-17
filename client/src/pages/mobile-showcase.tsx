import React, { useState } from 'react';
import { MobileWelcome } from '@/components/mobile/mobile-welcome';
import MobileWelcomeImproved from '@/components/mobile/mobile-welcome-improved';
import MobileCreateAccount from '@/components/mobile/mobile-create-account';
import MobileLoginForm from '@/components/mobile/mobile-login-form';
import MobilePasswordRecovery from '@/components/mobile/mobile-password-recovery';
import OfflineCredentialsSetup from '@/components/mobile/offline-credentials-setup';
import HuntVerificationDemo from '@/components/mobile/hunt-verification-demo';

export default function MobileShowcase() {
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'create-account' | 'login' | 'password-recovery' | 'offline-setup' | 'hunt-verification' | 'authenticated'>('welcome');

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Navigation Bar */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <h1 className="text-xl font-bold text-gray-800 mb-4">Mobile App Design Showcase</h1>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCurrentScreen('welcome')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'welcome' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Welcome
            </button>
            <button
              onClick={() => setCurrentScreen('create-account')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'create-account' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Create Account
            </button>
            <button
              onClick={() => setCurrentScreen('login')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'login' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Login
            </button>
            <button
              onClick={() => setCurrentScreen('password-recovery')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'password-recovery' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Password Recovery
            </button>
            <button
              onClick={() => setCurrentScreen('offline-setup')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'offline-setup' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Offline Setup
            </button>
            <button
              onClick={() => setCurrentScreen('authenticated')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'authenticated' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Authenticated
            </button>
            <button
              onClick={() => setCurrentScreen('hunt-verification')}
              className={`px-3 py-1 rounded text-sm ${currentScreen === 'hunt-verification' ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-700'}`}
            >
              Hunt Verification
            </button>
          </div>
        </div>
      </div>

      {/* Screen Display */}
      <div className="max-w-md mx-auto bg-white shadow-lg" style={{ minHeight: '800px' }}>
        {currentScreen === 'welcome' && (
          <MobileWelcomeImproved 
            onCreateAccount={() => console.log('Create account clicked')}
            onLogin={() => console.log('Login clicked')}
          />
        )}

        {currentScreen === 'create-account' && (
          <MobileCreateAccount
            onContinueEmail={() => console.log('Continue with email')}
            onContinueGoogle={() => console.log('Continue with Google')}
            onContinueApple={() => console.log('Continue with Apple')}
            onBack={() => setCurrentScreen('welcome')}
          />
        )}

        {currentScreen === 'login' && (
          <MobileLoginForm
            onBack={() => setCurrentScreen('welcome')}
            onLogin={(email, password) => console.log('Login:', email, password)}
            onForgotPassword={() => setCurrentScreen('password-recovery')}
            isLoading={false}
            error=""
          />
        )}

        {currentScreen === 'password-recovery' && (
          <MobilePasswordRecovery
            onBack={() => setCurrentScreen('login')}
            onSendRecovery={(email) => console.log('Send recovery to:', email)}
            isLoading={false}
            error=""
            success={false}
          />
        )}

        {currentScreen === 'offline-setup' && (
          <OfflineCredentialsSetup
            onBack={() => setCurrentScreen('create-account')}
            onComplete={() => console.log('Offline setup complete')}
            userEmail="test@example.com"
            authMethod="google"
          />
        )}

        {currentScreen === 'authenticated' && (
          <div className="h-screen w-full bg-gray-100 flex items-center justify-center">
            <div className="text-center p-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-4">Välkommen tillbaka!</h1>
              <p className="text-gray-600 mb-8">Du är inloggad och kan nu använda alla funktioner.</p>
              
              <div className="space-y-4">
                <button
                  onClick={() => setCurrentScreen('hunt-verification')}
                  className="w-full bg-orange-500 text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-orange-600"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    height: '52px',
                    paddingTop: '4px'
                  }}
                >
                  Testa jaktverifiering
                </button>
                
                <button
                  onClick={() => console.log('Show prototypes')}
                  className="text-blue-600 hover:text-blue-800 transition-colors text-sm"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '12px',
                    fontWeight: 'normal',
                    textDecoration: 'underline'
                  }}
                >
                  Visa prototyper (utveckling)
                </button>
              </div>
            </div>
          </div>
        )}

        {currentScreen === 'hunt-verification' && (
          <HuntVerificationDemo />
        )}
      </div>
    </div>
  );
}