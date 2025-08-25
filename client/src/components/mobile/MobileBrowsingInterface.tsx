import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Camera, Trophy, Users, Calendar, BarChart3 } from 'lucide-react';

export default function MobileBrowsingInterface() {
  const [currentFeature, setCurrentFeature] = useState(0);

  // Sample data for demonstration
  const { data: properties } = useQuery({
    queryKey: ['/api/properties'],
    enabled: false // Don't auto-fetch, just for demo
  });

  const { data: trophyCards } = useQuery({
    queryKey: ['/api/trophy-cards'],
    enabled: false
  });

  const features = [
    {
      icon: <MapPin className="w-8 h-8 text-orange-500" />,
      title: "Egendomar & Kartor",
      description: "Utforska jaktegendomar med interaktiva kartor och jaktpass",
      demo: "Se jaktpass, områden och tidigare jaktsessioner"
    },
    {
      icon: <Camera className="w-8 h-8 text-green-500" />,
      title: "Jaktspårning",
      description: "Dokumentera dina jakter med GPS, foton och detaljerade anteckningar",
      demo: "Automatisk registrering av skott och viltobservationer"
    },
    {
      icon: <Trophy className="w-8 h-8 text-yellow-500" />,
      title: "Trofésamling",
      description: "Bygg din digitala trofésamling och dela med community",
      demo: "Visa upp dina bästa fångster och jaktminnen"
    },
    {
      icon: <Users className="w-8 h-8 text-blue-500" />,
      title: "Social Community",
      description: "Anslut med andra jägare, dela erfarenheter och tips",
      demo: "Följ vänner och se deras jaktaktiviteter"
    },
    {
      icon: <Calendar className="w-8 h-8 text-purple-500" />,
      title: "Jaktinbjudningar",
      description: "Ta emot och hantera inbjudningar till jaktevenemang",
      demo: "Automatisk navigering till jaktpass vid aktiva jakter"
    },
    {
      icon: <BarChart3 className="w-8 h-8 text-red-500" />,
      title: "Statistik & Analys",
      description: "Analysera dina jaktresultat och förbättra din teknik",
      demo: "Detaljerad statistik över skott, träffar och viltobservationer"
    }
  ];

  // Auto-rotate features every 4 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % features.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [features.length]);

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-orange-50 to-orange-100 overflow-auto">
      {/* Header */}
      <div className="bg-white shadow-sm px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-800" style={{ fontFamily: 'Rockwell, serif' }}>
          HuntAi
        </h1>
        <p className="text-gray-600 text-sm mt-1" style={{ fontFamily: 'Rockwell, serif' }}>
          Utforska appens funktioner
        </p>
      </div>

      {/* Main Content */}
      <div className="px-6 py-8">
        {/* Status Card */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <div className="text-center">
            <div className="bg-gray-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-gray-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
              Ingen aktiv jakt
            </h2>
            <p className="text-gray-600 text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
              När du har en aktiv jakt aktiveras full funktionalitet automatiskt
            </p>
          </div>
        </div>

        {/* Feature Showcase */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="text-center mb-6">
            <h3 className="text-lg font-bold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
              HuntAi Funktioner
            </h3>
            <div className="flex justify-center space-x-2">
              {features.map((_, index) => (
                <div
                  key={index}
                  className={`w-2 h-2 rounded-full transition-colors ${
                    index === currentFeature ? 'bg-orange-500' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="text-center">
            <div className="mb-4">
              {features[currentFeature].icon}
            </div>
            <h4 className="text-lg font-semibold text-gray-800 mb-2" style={{ fontFamily: 'Rockwell, serif' }}>
              {features[currentFeature].title}
            </h4>
            <p className="text-gray-600 text-sm mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
              {features[currentFeature].description}
            </p>
            <div className="bg-orange-50 rounded-lg p-3">
              <p className="text-orange-700 text-xs" style={{ fontFamily: 'Rockwell, serif' }}>
                💡 {features[currentFeature].demo}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow p-4 text-center">
            <div className="text-2xl font-bold text-orange-600 mb-1">50K+</div>
            <div className="text-gray-600 text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
              Aktiva jägare
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-4 text-center">
            <div className="text-2xl font-bold text-green-600 mb-1">1M+</div>
            <div className="text-gray-600 text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
              Registrerade jakter
            </div>
          </div>
        </div>

        {/* How It Works */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4" style={{ fontFamily: 'Rockwell, serif' }}>
            Så här fungerar det
          </h3>
          
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <div className="bg-orange-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                1
              </div>
              <div>
                <p className="text-gray-800 font-medium text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
                  Ta emot jaktinbjudan
                </p>
                <p className="text-gray-600 text-xs mt-1">
                  Via email eller QR-kod från jaktledare
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="bg-orange-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                2
              </div>
              <div>
                <p className="text-gray-800 font-medium text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
                  Ankom till jaktområdet
                </p>
                <p className="text-gray-600 text-xs mt-1">
                  Appen aktiverar automatiskt jaktläge
                </p>
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="bg-orange-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                3
              </div>
              <div>
                <p className="text-gray-800 font-medium text-sm" style={{ fontFamily: 'Rockwell, serif' }}>
                  Full funktionalitet aktiverad
                </p>
                <p className="text-gray-600 text-xs mt-1">
                  GPS-navigation, skottregistrering och kommunikation
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 pt-6 border-t border-gray-200">
          <p className="text-gray-500 text-xs" style={{ fontFamily: 'Rockwell, serif' }}>
            © 2025 HuntAi • Sveriges ledande jaktapp
          </p>
        </div>
      </div>
    </div>
  );
}