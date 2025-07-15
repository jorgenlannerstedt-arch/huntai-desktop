import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Clock, Users, Navigation, MessageSquare, Settings } from "lucide-react";
import { useLocation } from "wouter";

interface MobileDashboardProps {
  huntId: string;
  userId: string;
}

export default function MobileDashboard({ huntId, userId }: MobileDashboardProps) {
  const [, setLocation] = useLocation();

  // Get hunt details
  const { data: huntData } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}`],
  });

  // Get user's assignments
  const { data: assignments } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/my-assignments`],
  });

  // Get active hunters
  const { data: activeHunters } = useQuery({
    queryKey: [`/api/mobile-hunt/${huntId}/active-hunters`],
  });

  if (!huntData) {
    return (
      <div className="min-h-screen bg-sage flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sage">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">{huntData.title}</h1>
            <p className="text-sm text-gray-600">{huntData.property?.name}</p>
          </div>
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            Aktiv
          </Badge>
        </div>
      </div>

      {/* Main content */}
      <div className="p-4 space-y-4">
        
        {/* Hunt Info Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Jaktinformation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <Clock className="h-4 w-4 text-gray-500" />
              <span className="text-sm">
                {new Date(huntData.huntDate).toLocaleDateString('sv-SE')} kl {huntData.huntTime}
              </span>
            </div>
            
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-gray-500" />
              <span className="text-sm">{huntData.meetingPoint || 'Mötesplats ej angiven'}</span>
            </div>
            
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-gray-500" />
              <span className="text-sm">{activeHunters?.length || 0} aktiva jägare</span>
            </div>
          </CardContent>
        </Card>

        {/* My Assignments Card */}
        {assignments && assignments.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Mina pass</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {assignments.map((assignment: any, index: number) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{assignment.standName}</p>
                      <p className="text-xs text-gray-600">{assignment.description}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {assignment.dayIndex === 0 ? 'Dag 1' : `Dag ${assignment.dayIndex + 1}`}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <Button 
            variant="outline"
            className="h-20 flex-col gap-2"
            onClick={() => setLocation(`/mobile-hunt/${huntId}/map`)}
          >
            <Navigation className="h-5 w-5" />
            <span className="text-sm">Karta</span>
          </Button>
          
          <Button 
            variant="outline"
            className="h-20 flex-col gap-2"
            onClick={() => setLocation(`/mobile-hunt/${huntId}/chat`)}
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-sm">Chatt</span>
          </Button>
        </div>

        {/* Active Hunters */}
        {activeHunters && activeHunters.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Aktiva jägare</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {activeHunters.map((hunter: any) => (
                  <div key={hunter.id} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium text-green-800">
                          {hunter.name.charAt(0)}
                        </span>
                      </div>
                      <span className="text-sm font-medium">{hunter.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-xs text-gray-600">Online</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Settings */}
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3"
          onClick={() => setLocation('/settings')}
        >
          <Settings className="h-4 w-4" />
          Inställningar
        </Button>
      </div>
    </div>
  );
}