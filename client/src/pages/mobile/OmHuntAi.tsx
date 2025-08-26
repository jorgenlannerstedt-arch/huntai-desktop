import { useState } from 'react';
import { ChevronLeft, Mail, Send, LogOut } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

export default function OmHuntAi() {
  const [, setLocation] = useLocation();
  const [suggestions, setSuggestions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const appVersion = "2.1.4";
  const lastUpdated = "24 augusti 2025";

  const handleSupportContact = () => {
    const subject = encodeURIComponent('Support - HuntAi App');
    const body = encodeURIComponent(`Hej HuntAi Support,

Jag behöver hjälp med:

[Beskriv ditt problem här]

App version: ${appVersion}
Datum: ${new Date().toLocaleDateString('sv-SE')}

Mvh,
`);
    
    window.location.href = `mailto:support@huntai.se?subject=${subject}&body=${body}`;
  };

  const handleSuggestionsSubmit = async () => {
    if (!suggestions.trim()) {
      toast({
        title: "Tomt meddelande",
        description: "Skriv ditt förslag innan du skickar.",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      const subject = encodeURIComponent('Förslag på förbättringar - HuntAi App');
      const body = encodeURIComponent(`Förslag på förbättringar:

${suggestions}

App version: ${appVersion}
Datum: ${new Date().toLocaleDateString('sv-SE')}
`);
      
      window.location.href = `mailto:support@huntai.se?subject=${subject}&body=${body}`;
      
      // Clear the form after a short delay
      setTimeout(() => {
        setSuggestions('');
        toast({
          title: "Tack för ditt förslag!",
          description: "Ditt e-postprogram öppnas nu för att skicka förslaget.",
        });
      }, 1000);
      
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte öppna e-postprogrammet. Försök igen.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = () => {
    // Clear all authentication data
    localStorage.removeItem('mobile_auth_data');
    localStorage.removeItem('mobile_auth_timestamp');
    localStorage.removeItem('mobile_auth_method');
    localStorage.removeItem('guest_access_token');
    localStorage.removeItem('guest_hunt_data');
    
    toast({
      title: "Utloggad",
      description: "Du har loggats ut från HuntAi.",
    });
    
    // Navigate to mobile app welcome screen
    setTimeout(() => {
      setLocation('/mobile?login=true');
    }, 1000);
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#6B7280' }}>
      {/* Header */}
      <div className="sticky top-0 z-50" style={{ backgroundColor: '#6B7280' }}>
        <div className="flex items-center justify-between px-4 py-4">
          <button
            onClick={() => setLocation('/mobile')}
            className="flex items-center text-white hover:text-gray-200 transition-colors"
          >
            <ChevronLeft className="w-6 h-6 mr-2" />
            <span className="font-semibold">Tillbaka</span>
          </button>
          <h1 className="text-white text-lg font-bold">Om HuntAi</h1>
          <div className="w-20"></div> {/* Spacer for centering */}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-6 space-y-6">
        {/* Version Information */}
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Versionsinformation</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">Version:</span>
              <span className="text-gray-800 font-bold">{appVersion}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600 font-medium">Senast uppdaterad:</span>
              <span className="text-gray-800 font-bold">{lastUpdated}</span>
            </div>
          </div>
        </div>

        {/* Suggestions Section */}
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Förslag på förbättringar</h2>
          <p className="text-gray-600 mb-4">
            Har du idéer om hur vi kan förbättra HuntAi? Vi uppskattar all feedback och förslag!
          </p>
          
          <div className="space-y-4">
            <div>
              <label htmlFor="suggestions" className="block text-sm font-medium text-gray-700 mb-2">
                Ditt förslag:
              </label>
              <Textarea
                id="suggestions"
                placeholder="Beskriv ditt förslag här..."
                value={suggestions}
                onChange={(e) => setSuggestions(e.target.value)}
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 resize-none"
              />
            </div>
            
            <Button
              onClick={handleSuggestionsSubmit}
              disabled={isSubmitting || !suggestions.trim()}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4 mr-2" />
              {isSubmitting ? 'Skickar...' : 'Skicka förslag'}
            </Button>
          </div>
        </div>

        {/* Support Contact */}
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Behöver du hjälp?</h2>
          <p className="text-gray-600 mb-4">
            Kontakta vår support för teknisk hjälp eller frågor om appen.
          </p>
          
          <Button
            onClick={handleSupportContact}
            className="w-full bg-forest hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            <Mail className="w-4 h-4 mr-2" />
            Kontakta support
          </Button>
          
          <p className="text-sm text-gray-500 mt-2 text-center">
            support@huntai.se
          </p>
        </div>

        {/* App Info */}
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Om HuntAi</h2>
          <p className="text-gray-600 leading-relaxed">
            HuntAi är det optimala jaktverktyget för jägare, jaktledare och markägare. 
            Appen hjälper dig att organisera jakter, bjuda in jaktkamrater, dokumentera 
            upplevelser och få överblick över din jaktmark. Se mer på www.huntai.se
          </p>
        </div>

        {/* Logout Button */}
        <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-lg">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Kontoinställningar</h2>
          <p className="text-gray-600 mb-4">
            Logga ut från HuntAi och återgå till välkomstskärmen.
          </p>
          
          <Button
            onClick={handleLogout}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logga ut
          </Button>
        </div>
      </div>
    </div>
  );
}