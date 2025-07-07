import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Navigation from "@/components/navigation";
import ChatWindow from "@/components/chat-window";
import UserSearch from "@/components/user-search";
import BackButton from "@/components/back-button";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageCircle, Users, UserMinus } from "lucide-react";
import type { User, Notification } from "@shared/schema";
import { COUNTRIES } from "@shared/schema";


export default function Friends() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [openChat, setOpenChat] = useState<{ friendId: string; friendName: string; friendImage?: string } | null>(null);

  const acceptFriendMutation = useMutation({
    mutationFn: async (requesterId: string) => {
      const response = await fetch('/api/friends/accept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ requesterId }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to accept friend request');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Vänförfrågan accepterad",
        description: "Du är nu vänner!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte acceptera vänförfrågan",
        variant: "destructive",
      });
    }
  });

  // Helper function to get country flag
  const getCountryFlag = (countryCode: string | null | undefined) => {
    if (!countryCode) return null;
    const country = COUNTRIES.find(c => c.code === countryCode);
    return country ? country.flag : null;
  };

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Obehörig",
        description: "Du är utloggad. Loggar in igen...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: friends, isLoading: isFriendsLoading } = useQuery<User[]>({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
  });

  const { data: notifications, isLoading: isNotificationsLoading } = useQuery<Array<Notification & { fromUser: User | null }>>({
    queryKey: ["/api/notifications"],
    enabled: isAuthenticated,
  });

  // Get friends background
  const { data: friendsBackground } = useQuery<{ imageUrl?: string }>({
    queryKey: ['/api/friends-background'],
    staleTime: 0,
    refetchOnMount: true,
  });

  // Remove friend mutation
  const removeFriendMutation = useMutation({
    mutationFn: async (friendId: string) => {
      const response = await apiRequest(`/api/friends/${friendId}`, 'DELETE');
      if (!response.ok) {
        throw new Error('Failed to remove friend');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/friends'] });
      toast({
        title: "Vän borttagen",
        description: "Vännen har tagits bort från din lista.",
      });
    },
    onError: (error) => {
      toast({
        title: "Fel",
        description: "Kunde inte ta bort vän. Försök igen senare.",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !isAuthenticated) {
    return null;
  }

  const recentActivity = notifications?.filter(n => n.type === "hunt_shared").slice(0, 5) || [];
  const friendRequests = notifications?.filter(n => n.type === "friend_request" && !n.isRead) || [];

  return (
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: friendsBackground?.imageUrl ? `url(${friendsBackground.imageUrl})` : 'none',
        backgroundColor: '#f0eddf',
        backgroundSize: '100vw auto',
        backgroundPosition: 'center top',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed'
      }}
    >
      {/* Overlay for better readability */}
      <div className="absolute inset-0 bg-sage/90"></div>
      <div className="relative z-10">
        <Navigation />
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="flex items-center mb-4">
              <BackButton text="Tillbaka" className="mr-4 text-charcoal hover:text-hunter flex items-center" />
              <div>
                <h1 className="text-3xl font-bold text-charcoal mb-2">Jaktvänner</h1>
                <p className="text-gray-600">Dela prestationer och håll kontakt med andra jägare</p>
              </div>
            </div>
          </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Friends List */}
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-xl text-charcoal">Dina Vänner</h3>
                </div>
                
                {isFriendsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center">
                          <Skeleton className="w-12 h-12 rounded-full" />
                          <div className="ml-4 space-y-2">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-32" />
                          </div>
                        </div>
                        <Skeleton className="w-8 h-8" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {friends?.map((friend) => {
                      // Count unread hunt notifications from this friend
                      const friendHuntNotifications = notifications?.filter(n => 
                        n.type === "hunt_shared" && 
                        n.fromUserId === friend.id && 
                        n.isRead === 0
                      ) || [];
                      
                      return (
                        <div key={friend.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                          <div className="flex items-center">
                            <div className="relative">
                              {friend.profileImageUrl ? (
                                <img 
                                  src={friend.profileImageUrl} 
                                  alt={`${friend.firstName} ${friend.lastName}`}
                                  className="w-12 h-12 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-full bg-hunter flex items-center justify-center text-white font-medium">
                                  {friend.firstName?.[0] || friend.email?.[0] || '?'}
                                </div>
                              )}
                              {friendHuntNotifications.length > 0 && (
                                <Badge className="absolute -top-1 -right-1 bg-burnt-orange text-white text-xs h-5 w-5 flex items-center justify-center p-0">
                                  {friendHuntNotifications.length}
                                </Badge>
                              )}
                            </div>
                            <div className="ml-4">
                              <p className="font-medium text-charcoal flex items-center">
                                {friend.firstName && friend.lastName 
                                  ? `${friend.firstName} ${friend.lastName}` 
                                  : friend.email
                                }
                                {getCountryFlag(friend.country) && (
                                  <span className="ml-2 text-lg">
                                    {getCountryFlag(friend.country)}
                                  </span>
                                )}
                                {friendHuntNotifications.length > 0 && (
                                  <span className="ml-2 text-xs bg-forest text-white px-2 py-1 rounded-full">
                                    Ny jakt!
                                  </span>
                                )}
                              </p>
                              <p className="text-sm text-gray-500">
                                {friendHuntNotifications.length > 0 
                                  ? `${friendHuntNotifications.length} nya jaktupdateringar` 
                                  : "Aktiv jägare"
                                }
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-hunter hover:text-forest"
                            onClick={() => setOpenChat({
                              friendId: friend.id,
                              friendName: (friend as any).username || (friend.firstName && friend.lastName ? `${friend.firstName} ${friend.lastName}` : friend.email?.split('@')[0]) || "Okänd användare",
                              friendImage: friend.profileImageUrl || undefined
                            })}
                          >
                            <MessageCircle className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-hunter hover:text-forest"
                            onClick={() => window.location.href = `/friend/${friend.id}/trophies`}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-red-600 hover:text-red-800 hover:bg-red-50"
                            onClick={() => {
                              if (window.confirm(`Är du säker på att du vill ta bort ${friend.firstName && friend.lastName ? `${friend.firstName} ${friend.lastName}` : friend.email} från dina vänner?`)) {
                                removeFriendMutation.mutate(friend.id);
                              }
                            }}
                            disabled={removeFriendMutation.isPending}
                          >
                            <UserMinus className="w-4 h-4" />
                          </Button>
                          </div>
                        </div>
                      );
                    })}
                    {(!friends || friends.length === 0) && (
                      <div className="text-center py-8">
                        <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        <h3 className="text-lg font-medium text-gray-900 mb-2">Inga vänner än</h3>
                        <p className="text-gray-500">Anslut med andra jägare för att dela dina prestationer</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Search and Activity */}
          <div className="space-y-6">
            {/* Friend Requests */}
            {friendRequests.length > 0 && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-bold text-xl text-charcoal mb-4 flex items-center">
                    Vänförfrågningar
                    <Badge className="ml-2 bg-burnt-orange text-white rounded-full h-6 w-6 flex items-center justify-center p-0 text-xs">
                      {friendRequests.length}
                    </Badge>
                  </h3>
                  
                  <div className="space-y-3">
                    {friendRequests.map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-orange-200">
                        <div className="flex items-center">
                          <div className="relative">
                            {request.fromUser?.profileImageUrl ? (
                              <img 
                                src={request.fromUser.profileImageUrl} 
                                alt={`${request.fromUser.firstName} ${request.fromUser.lastName}`}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-hunter flex items-center justify-center text-white font-medium">
                                {request.fromUser?.firstName?.[0] || request.fromUser?.email?.[0] || '?'}
                              </div>
                            )}
                          </div>
                          <div className="ml-3">
                            <p className="font-medium text-charcoal text-sm">
                              {request.fromUser?.firstName && request.fromUser?.lastName 
                                ? `${request.fromUser.firstName} ${request.fromUser.lastName}` 
                                : request.fromUser?.email || 'Okänd användare'
                              }
                            </p>
                            <p className="text-xs text-gray-500">
                              Vill bli vän med dig
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button 
                            size="sm" 
                            className="bg-forest hover:bg-green-700 text-white text-xs px-3 py-1"
                            onClick={() => acceptFriendMutation.mutate(request.fromUserId)}
                            disabled={acceptFriendMutation.isPending}
                          >
                            Acceptera
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="text-xs px-3 py-1 border-gray-300"
                            onClick={async () => {
                              try {
                                const response = await fetch(`/api/notifications/${request.id}/read`, {
                                  method: 'POST',
                                });
                                
                                if (response.ok) {
                                  toast({
                                    title: "Vänförfrågan avvisad",
                                    description: "Förfrågan har tagits bort",
                                  });
                                  // Reload data
                                  window.location.reload();
                                } else {
                                  throw new Error('Failed to dismiss friend request');
                                }
                              } catch (error) {
                                toast({
                                  title: "Fel",
                                  description: "Kunde inte avvisa vänförfrågan",
                                  variant: "destructive",
                                });
                              }
                            }}
                          >
                            Avvisa
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            
            {/* User Search */}
            <UserSearch />

            {/* Recent Activity */}
            <Card>
              <CardContent className="p-6">
                <h3 className="font-bold text-xl text-charcoal mb-4">Senaste Aktivitet</h3>
                
                {isNotificationsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="border-l-4 border-forest pl-4">
                        <Skeleton className="h-4 w-32 mb-1" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recentActivity.map((activity) => (
                      <div key={activity.id} className="border-l-4 border-forest pl-4">
                        <p className="text-sm font-medium text-charcoal">
                          {activity.fromUser?.firstName || 'En vän'} {activity.message}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(activity.createdAt!).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                    {recentActivity.length === 0 && (
                      <div className="text-center py-4">
                        <p className="text-gray-500 text-sm">Ingen senaste aktivitet</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      
      {/* Chat Window */}
      {openChat && (
        <div className="fixed bottom-4 right-4 z-50">
          <ChatWindow
            friendId={openChat.friendId}
            friendName={openChat.friendName}
            friendImage={openChat.friendImage}
            onClose={() => setOpenChat(null)}
          />
        </div>
      )}
      </div>
    </div>
  );
}
