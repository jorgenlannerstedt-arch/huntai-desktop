import React, { useState } from 'react';
import { Mail, ChevronLeft, Check } from 'lucide-react';
import CreateAccountBg from '@assets/Figma/create_account.jpg?v=2';
import HuntcenterLogoVertical from '@assets/Figma/Huntbase_logo_vert.svg';

interface MobileCreateAccountProps {
  onBack: () => void;
  onContinueEmail: () => void;
  onCreateAccount: (userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  isLoading?: boolean;
  error?: string;
}

export default function MobileCreateAccount({
  onBack,
  onContinueEmail,
  onCreateAccount,
  isLoading = false,
  error
}: MobileCreateAccountProps) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  });

  const isFieldValid = (field: string) => {
    const value = formData[field as keyof typeof formData];
    return value.trim().length > 0;
  };

  const isEmailValid = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(formData.email);
  };

  const isPhoneValid = () => {
    // Swedish phone number validation (10 digits, starting with 0)
    const phoneRegex = /^0\d{9}$/;
    return phoneRegex.test(formData.phone.replace(/\s/g, ''));
  };

  const isPasswordValid = () => {
    return formData.password.length >= 6;
  };

  const isConfirmPasswordValid = () => {
    return formData.confirmPassword === formData.password && formData.password.length > 0;
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async () => {
    if (!isEmailValid() || !isPhoneValid() || !isPasswordValid() || !isConfirmPasswordValid()) {
      return;
    }
    
    if (!isFieldValid('firstName') || !isFieldValid('lastName')) {
      return;
    }

    await onCreateAccount({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      password: formData.password
    });
  };
  return (
    <div className="fixed inset-0 bg-white overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img 
          src={CreateAccountBg} 
          alt="Create Account Background" 
          className="w-full h-full object-cover min-h-screen"
        />
      </div>
      
      {/* Content overlay with proper React components */}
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

          {/* Title close to logo */}
          <div className="mb-8">
            <h1 className="text-black text-center"
               style={{ 
                 fontFamily: 'Rockwell, serif',
                 fontSize: '20px',
                 fontWeight: 'normal'
               }}>
              Skapa ditt konto
            </h1>
          </div>

          {/* Form container */}
          <div className="w-full max-w-sm space-y-4">
            {/* Name fields row */}
            <div className="flex space-x-3">
              {/* First Name */}
              <div className="flex-1">
                <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                  Förnamn *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                    style={{
                      fontFamily: 'Rockwell, serif',
                      fontSize: '16px',
                      height: '48px'
                    }}
                    placeholder="Förnamn"
                  />
                  {isFieldValid('firstName') && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <Check className="w-5 h-5 text-green-500" />
                    </div>
                  )}
                </div>
              </div>

              {/* Last Name */}
              <div className="flex-1">
                <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                  Efternamn *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                    style={{
                      fontFamily: 'Rockwell, serif',
                      fontSize: '16px',
                      height: '48px'
                    }}
                    placeholder="Efternamn"
                  />
                  {isFieldValid('lastName') && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <Check className="w-5 h-5 text-green-500" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Email field */}
            <div>
              <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                E-postadress *
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    height: '48px'
                  }}
                  placeholder="din@email.com"
                />
                {isEmailValid() && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Phone field */}
            <div>
              <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                Telefonnummer *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleInputChange('phone', e.target.value)}
                  className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    height: '48px'
                  }}
                  placeholder="0701234567"
                />
                {isPhoneValid() && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                Lösenord *
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    height: '48px'
                  }}
                  placeholder="Minst 6 tecken"
                />
                {isPasswordValid() && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Confirm Password field */}
            <div>
              <label className="block text-black text-xs mb-1" style={{ fontFamily: 'Rockwell, serif' }}>
                Bekräfta lösenord *
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  className="w-full bg-white/90 text-black rounded-md px-4 py-3 pr-10 focus:outline-none focus:ring-2 focus:ring-white/50"
                  style={{
                    fontFamily: 'Rockwell, serif',
                    fontSize: '16px',
                    height: '48px'
                  }}
                  placeholder="Upprepa lösenord"
                />
                {isConfirmPasswordValid() && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <Check className="w-5 h-5 text-green-500" />
                  </div>
                )}
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md">
                {error}
              </div>
            )}

            {/* Create Account button */}
            <div className="pt-4">
              <button
                onClick={handleSubmit}
                disabled={isLoading || !isEmailValid() || !isPhoneValid() || !isPasswordValid() || !isConfirmPasswordValid() || !isFieldValid('firstName') || !isFieldValid('lastName')}
                className="w-full bg-black text-white font-bold rounded-md mobile-touch-target transition-colors hover:bg-gray-800 active:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  fontFamily: 'Rockwell, serif',
                  fontSize: '16px',
                  height: '52px',
                  paddingTop: '4px'
                }}
              >
                {isLoading ? 'Skapar konto...' : 'Skapa konto'}
              </button>
            </div>
          </div>

          {/* Legal text */}
          <div className="px-4 text-center mt-6 max-w-sm">
            <div style={{ 
              fontFamily: 'Rockwell, serif',
              fontSize: '10px',
              fontWeight: 'normal',
              color: 'black',
              lineHeight: '1.4'
            }}>
              Genom att registrera dig accepterar du våra{' '}
              <span style={{ textDecoration: 'underline' }}>användarvillkor</span>
              {' '}och{' '}
              <span style={{ textDecoration: 'underline' }}>integritetspolicy</span>
            </div>
          </div>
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