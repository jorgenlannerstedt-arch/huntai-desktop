import React, { useState } from 'react';
import { MobileWelcome } from '@/components/mobile/mobile-welcome';
import MobileWelcomeImproved from '@/components/mobile/mobile-welcome-improved';
import MobileCreateAccount from '@/components/mobile/mobile-create-account';
import MobileLoginForm from '@/components/mobile/mobile-login-form';
import MobilePasswordRecovery from '@/components/mobile/mobile-password-recovery';

import HuntVerificationDemo from '@/components/mobile/hunt-verification-demo';

export default function MobileShowcase() {
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'create-account' | 'login' | 'password-recovery' | 'hunt-verification'>('welcome');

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





        {currentScreen === 'hunt-verification' && (
          <HuntVerificationDemo 
            user={{
              id: 'demo-user',
              email: 'demo@huntbase.se',
              firstName: 'Demo',
              lastName: 'Användare'
            }}
          />
        )}
      </div>
    </div>
  );
}