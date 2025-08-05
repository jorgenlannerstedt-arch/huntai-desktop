import { AlertTriangle, Smartphone, Shield, Globe } from 'lucide-react';

export default function MobileProductionInfo() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-6">
        <div className="text-center mb-6">
          <Smartphone className="w-16 h-16 mx-auto text-blue-600 mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Huntbase Mobile</h1>
          <p className="text-gray-600">Professionell jakthantering</p>
        </div>

        <div className="space-y-4 mb-6">
          <div className="flex items-start space-x-3">
            <Shield className="w-5 h-5 text-green-600 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-gray-900">Säker autentisering</h3>
              <p className="text-sm text-gray-600">Skyddad med Replit Auth och säkra sessioner</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <Globe className="w-5 h-5 text-blue-600 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-gray-900">Real-time data</h3>
              <p className="text-sm text-gray-600">Ingen hårdkodad data - allt från databasen</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <Smartphone className="w-5 h-5 text-purple-600 mt-1 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-gray-900">Mobil-optimerad</h3>
              <p className="text-sm text-gray-600">Responsiv design för alla enheter</p>
            </div>
          </div>
        </div>

        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-semibold text-orange-800">Produktionsklar</h4>
              <p className="text-sm text-orange-700">
                All utvecklingsdata har rensats bort. Systemet använder nu autentisk användardata från databasen.
              </p>
            </div>
          </div>
        </div>

        <div className="text-center">
          <a 
            href="/"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Gå till Huntbase
          </a>
        </div>
      </div>
    </div>
  );
}