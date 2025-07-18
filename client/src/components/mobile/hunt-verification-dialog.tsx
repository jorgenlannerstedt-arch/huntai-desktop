import React, { useState } from 'react';
import { Camera, Send, AlertTriangle, X } from 'lucide-react';

interface HuntVerificationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  huntTitle: string;
  onQRScan: () => void;
  onSendRequest: () => void;
}

export default function HuntVerificationDialog({
  isOpen,
  onClose,
  userEmail,
  huntTitle,
  onQRScan,
  onSendRequest
}: HuntVerificationDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md mx-4 relative">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-black">Inbjudan saknas</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-6">
            <p className="text-gray-700 mb-3">
              Din e-post <span className="font-bold">{userEmail}</span> eller angivet telefonnummer hittas inte i jaktinbjudan för:
            </p>
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="font-bold text-black">{huntTitle}</p>
            </div>
            <p className="text-gray-700 mt-4">
              Låt oss hitta ett alternativ för inloggning:
            </p>
          </div>

          <div className="space-y-3">
            {/* Send Request Option */}
            <button
              onClick={onSendRequest}
              className="w-full flex items-center justify-center space-x-3 bg-black text-white py-4 px-6 rounded-lg hover:bg-gray-800 transition-colors"
              style={{ 
                fontFamily: 'Rockwell, serif',
                paddingTop: '20px',
                paddingBottom: '16px'
              }}
            >
              <Send className="w-6 h-6" />
              <span className="text-lg font-medium" style={{ paddingTop: '4px' }}>Pinga jaktledaren</span>
            </button>

            {/* QR Code Option */}
            <button
              onClick={onQRScan}
              className="w-full flex items-center justify-center space-x-3 bg-black text-white py-4 px-6 rounded-lg hover:bg-gray-800 transition-colors"
              style={{ 
                fontFamily: 'Rockwell, serif',
                paddingTop: '20px',
                paddingBottom: '16px'
              }}
            >
              <Camera className="w-6 h-6" />
              <span className="text-lg font-medium" style={{ paddingTop: '4px' }}>Anslut med QR-kod</span>
            </button>
          </div>

          <div className="mt-4 text-sm text-gray-600 text-center">
            <p>QR-koden kan genereras av alla som har tillgång till jakten via menyn i appen.</p>
          </div>
        </div>
      </div>
    </div>
  );
}