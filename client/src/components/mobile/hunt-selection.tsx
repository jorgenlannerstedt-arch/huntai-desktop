import React, { useState } from 'react';
import { Calendar, MapPin, Users, Clock, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import callingBackgroundImage from "@assets/Figma/ Web Save date/images/calling.jpg";

interface Hunt {
  id: number;
  title: string;
  huntDate: string;
  propertyName: string;
  propertyId: number;
  participantCount?: number;
  huntTime?: string;
  description?: string;
  status?: 'active' | 'upcoming' | 'past';
  areaAssignments?: string[];
}

interface HuntSelectionProps {
  availableHunts: Hunt[];
  onHuntSelect: (hunt: Hunt) => void;
  onBack: () => void;
  isLoading?: boolean;
}

export default function HuntSelection({ 
  availableHunts, 
  onHuntSelect, 
  onBack, 
  isLoading = false 
}: HuntSelectionProps) {
  const [selectedHuntId, setSelectedHuntId] = useState<number | null>(null);

  const handleHuntSelect = () => {
    const selectedHunt = availableHunts.find(hunt => hunt.id === selectedHuntId);
    if (selectedHunt) {
      onHuntSelect(selectedHunt);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Okänt datum';
      }
      
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      
      // Format as day name + date
      const dayName = date.toLocaleDateString('sv-SE', { weekday: 'long' });
      const formattedDate = date.toLocaleDateString('sv-SE', { 
        day: 'numeric', 
        month: 'short' 
      });
      
      // Add "Idag" or "Imorgon" for today/tomorrow
      if (date.toDateString() === today.toDateString()) {
        return `Idag (${dayName} ${formattedDate})`;
      } else if (date.toDateString() === tomorrow.toDateString()) {
        return `Imorgon (${dayName} ${formattedDate})`;
      } else {
        return `${dayName.charAt(0).toUpperCase() + dayName.slice(1)} ${formattedDate}`;
      }
    } catch (error) {
      return 'Okänt datum';
    }
  };

  const getHuntStatus = (hunt: Hunt) => {
    try {
      const huntDate = new Date(hunt.huntDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      huntDate.setHours(0, 0, 0, 0);
      
      if (huntDate.getTime() === today.getTime()) {
        return { label: 'Pågår', color: 'text-green-600 bg-green-100' };
      } else if (huntDate > today) {
        return { label: 'Kommande', color: 'text-blue-600 bg-blue-100' };
      } else {
        return { label: 'Avslutad', color: 'text-gray-600 bg-gray-100' };
      }
    } catch (error) {
      return { label: 'Okänd', color: 'text-gray-600 bg-gray-100' };
    }
  };

  return (
    <div 
      className="min-h-screen bg-cover bg-center bg-no-repeat flex flex-col relative"
      style={{
        backgroundImage: `url(${callingBackgroundImage})`,
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-black/40"></div>
      
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <div className="flex-shrink-0 p-6 pt-12">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-2">
              Välj jakt
            </h1>
            <p className="text-white/90 text-sm leading-relaxed">
              Du har flera aktiva jakter. Välj vilken jakt du vill delta i.
            </p>
          </div>
        </div>

        {/* Hunt Cards */}
        <div className="flex-1 px-6 pb-6 space-y-4 overflow-y-auto">
          {availableHunts && availableHunts.length > 0 ? availableHunts.map((hunt) => {
            const status = getHuntStatus(hunt);
            return (
              <div
                key={hunt.id}
                className={`
                  bg-white/95 backdrop-blur-sm rounded-xl p-4 border-2 transition-all duration-200 cursor-pointer
                  ${selectedHuntId === hunt.id 
                    ? 'border-orange-500 bg-orange-50/95 shadow-lg scale-[1.02]' 
                    : 'border-white/20 hover:border-orange-300 hover:bg-orange-50/50'
                  }
                `}
                onClick={() => setSelectedHuntId(hunt.id)}
              >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {/* Hunt Title and Status */}
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900 flex-1">
                      {hunt.title || 'Namnlös jakt'}
                    </h3>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                  
                  {/* Date and Time */}
                  <div className="flex items-center text-sm text-gray-600 mb-2">
                    <Calendar size={16} className="mr-2 text-orange-500" />
                    <span>{formatDate(hunt.huntDate)}</span>
                    {hunt.huntTime && (
                      <>
                        <Clock size={16} className="ml-4 mr-2 text-orange-500" />
                        <span>{hunt.huntTime}</span>
                      </>
                    )}
                  </div>
                  
                  {/* Property */}
                  <div className="flex items-center text-sm text-gray-600 mb-2">
                    <MapPin size={16} className="mr-2 text-orange-500" />
                    <span>{hunt.propertyName || 'Okänd egendom'}</span>
                  </div>
                  
                  {/* Participants */}
                  {hunt.participantCount && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Users size={16} className="mr-2 text-orange-500" />
                      <span>{hunt.participantCount} deltagare</span>
                    </div>
                  )}
                  
                  {/* Description */}
                  {hunt.description && (
                    <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                      {hunt.description}
                    </p>
                  )}
                </div>
                
                {/* Selection Indicator */}
                <div className={`
                  w-6 h-6 rounded-full border-2 flex items-center justify-center ml-4 flex-shrink-0
                  ${selectedHuntId === hunt.id 
                    ? 'border-orange-500 bg-orange-500' 
                    : 'border-gray-300'
                  }
                `}>
                  {selectedHuntId === hunt.id && (
                    <div className="w-3 h-3 bg-white rounded-full"></div>
                  )}
                </div>
              </div>
            </div>
            );
          }) : (
            <div className="bg-white/95 backdrop-blur-sm rounded-xl p-6 text-center">
              <p className="text-gray-600">Inga jakter tillgängliga</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex-shrink-0 p-6 space-y-3">
          <Button
            onClick={handleHuntSelect}
            disabled={!selectedHuntId || isLoading}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 text-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <div className="flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                Ansluter...
              </div>
            ) : (
              <div className="flex items-center justify-center">
                Gå till vald jakt
                <ChevronRight size={20} className="ml-2" />
              </div>
            )}
          </Button>
          
          <Button
            onClick={onBack}
            variant="outline"
            className="w-full bg-white/10 border-white/30 text-white hover:bg-white/20 py-3"
            disabled={isLoading}
          >
            Tillbaka
          </Button>
        </div>
      </div>
    </div>
  );
}