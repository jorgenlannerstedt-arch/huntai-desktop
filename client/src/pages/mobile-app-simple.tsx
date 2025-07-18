import React from 'react';

export default function MobileAppSimple() {
  console.log('MobileAppSimple component rendered');
  
  return (
    <div className="fixed inset-0 bg-blue-100 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-blue-800 mb-4">Mobile App Test</h1>
        <p className="text-blue-600 mb-4">This is a simple mobile app test</p>
        <button 
          onClick={() => console.log('Button clicked')}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg font-bold"
        >
          Test Button
        </button>
      </div>
    </div>
  );
}