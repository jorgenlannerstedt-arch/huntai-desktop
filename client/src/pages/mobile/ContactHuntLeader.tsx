import { useState, useEffect } from 'react';
import { ChevronLeft, Phone, MessageCircle, Send, User, MapPin, Clock, AlertCircle } from 'lucide-react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface HuntLeaderInfo {
  name: string;
  phone: string;
  email: string;
  role: string;
  status: 'online' | 'offline' | 'in-hunt';
}

interface QuickMessage {
  id: string;
  text: string;
  category: 'safety' | 'status' | 'help';
}

export default function ContactHuntLeader() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [messageText, setMessageText] = useState('');
  const [selectedQuickMessage, setSelectedQuickMessage] = useState<string | null>(null);

  // Fetch hunt leader data from hunt invitation
  const { data: huntData } = useQuery({
    queryKey: ['/api/mobile-hunt/18/my-assignments'],
    enabled: true
  });

  // Static hunt leader data (would come from hunt invitation in real app)
  const huntLeader: HuntLeaderInfo = {
    name: 'Lars Andersson',
    phone: '+46 70 123 45 67',
    email: 'lars.andersson@huntbase.se',
    role: 'Jaktledare',
    status: 'in-hunt'
  };

  const quickMessages: QuickMessage[] = [
    {
      id: 'arrived',
      text: 'Jag är framme vid mitt pass och redo för jakt',
      category: 'status'
    },
    {
      id: 'emergency',
      text: 'AKUT: Behöver omedelbar hjälp',
      category: 'safety'
    },
    {
      id: 'wildlife-spotted',
      text: 'Har observerat vilt i området',
      category: 'status'
    },
    {
      id: 'leaving-position',
      text: 'Lämnar mitt pass, på väg tillbaka',
      category: 'status'
    },
    {
      id: 'lost',
      text: 'Behöver hjälp med navigation/position',
      category: 'help'
    },
    {
      id: 'equipment-issue',
      text: 'Problem med utrustning',
      category: 'help'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-100 text-green-800';
      case 'in-hunt': return 'bg-orange-100 text-orange-800';
      case 'offline': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'online': return 'Online';
      case 'in-hunt': return 'På jakt';
      case 'offline': return 'Offline';
      default: return 'Okänd status';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'safety': return 'bg-red-500 hover:bg-red-600';
      case 'status': return 'bg-green-500 hover:bg-green-600';
      case 'help': return 'bg-blue-500 hover:bg-blue-600';
      default: return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  const handleQuickMessage = (message: QuickMessage) => {
    setSelectedQuickMessage(message.id);
    setMessageText(message.text);
  };

  const handleSendMessage = () => {
    if (!messageText.trim()) return;
    
    // TODO: Send message via API
    toast({
      title: "Meddelande skickat",
      description: `Ditt meddelande har skickats till ${huntLeader.name}.`,
    });
    setMessageText('');
    setSelectedQuickMessage(null);
  };

  const handlePhoneCall = () => {
    window.location.href = `tel:${huntLeader.phone}`;
  };

  const getCurrentTime = () => {
    return new Date().toLocaleTimeString('sv-SE', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-900 to-blue-700">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setLocation('/navigate-to-stand')}
          className="flex items-center space-x-2 text-white hover:text-gray-200 transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
          <span style={{ fontFamily: 'Rockwell, serif' }}>Tillbaka</span>
        </button>
        <h1 className="text-lg font-bold text-white" style={{ fontFamily: 'Rockwell, serif' }}>
          Kontakta jaktledaren
        </h1>
        <div className="w-16"></div>
      </div>

      {/* Hunt Leader Info */}
      <div className="p-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardContent className="p-4">
            <div className="flex items-center space-x-4">
              <Avatar className="w-16 h-16">
                <AvatarFallback className="bg-blue-100 text-blue-700 text-lg font-bold">
                  {huntLeader.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="text-lg font-bold" style={{ fontFamily: 'Rockwell, serif' }}>
                  {huntLeader.name}
                </h3>
                <p className="text-gray-600">{huntLeader.role}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <Badge className={getStatusColor(huntLeader.status)}>
                    {getStatusText(huntLeader.status)}
                  </Badge>
                  <span className="text-xs text-gray-500">•</span>
                  <span className="text-xs text-gray-500 flex items-center">
                    <Clock className="w-3 h-3 mr-1" />
                    {getCurrentTime()}
                  </span>
                </div>
              </div>
            </div>

            {/* Contact Buttons */}
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Button 
                onClick={handlePhoneCall}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Phone className="w-4 h-4 mr-2" />
                Ring upp
              </Button>
              <Button 
                variant="outline"
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                <MessageCircle className="w-4 h-4 mr-2" />
                SMS
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Messages */}
      <div className="p-4">
        <h2 className="text-lg font-bold text-white mb-3" style={{ fontFamily: 'Rockwell, serif' }}>
          Snabbmeddelanden
        </h2>
        <div className="space-y-2">
          {quickMessages.map((message) => (
            <Button
              key={message.id}
              variant="outline"
              onClick={() => handleQuickMessage(message)}
              className={`w-full text-left justify-start p-3 h-auto ${
                selectedQuickMessage === message.id ? 'ring-2 ring-blue-400' : ''
              } bg-white/95 backdrop-blur-sm hover:bg-white text-gray-800 border-gray-200`}
            >
              <div className={`w-3 h-3 rounded-full mr-3 ${getCategoryColor(message.category)}`}></div>
              <span className="text-sm">{message.text}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Custom Message */}
      <div className="p-4">
        <Card className="bg-white/95 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-base" style={{ fontFamily: 'Rockwell, serif' }}>
              Eget meddelande
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="message">Meddelande</Label>
              <Textarea
                id="message"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Skriv ditt meddelande här..."
                rows={4}
                className="resize-none"
              />
            </div>
            
            <Button 
              onClick={handleSendMessage}
              disabled={!messageText.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Send className="w-4 h-4 mr-2" />
              Skicka meddelande
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Emergency Notice */}
      <div className="p-4">
        <Card className="bg-red-50 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-red-800 mb-1">
                  Vid akut nödsituation
                </h3>
                <p className="text-sm text-red-700 mb-3">
                  Vid allvarlig skada eller livsfara - ring 112 omedelbart
                </p>
                <Button 
                  size="sm"
                  className="bg-red-600 hover:bg-red-700 text-white"
                  onClick={() => window.location.href = 'tel:112'}
                >
                  <Phone className="w-4 h-4 mr-1" />
                  Ring 112
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}