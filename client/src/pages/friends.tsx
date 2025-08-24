import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Navigation from "@/components/navigation";
import ChatWindow from "@/components/chat-window";
import UserSearch from "@/components/user-search";
import BackButton from "@/components/back-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageCircle, Users, UserMinus, Camera, Plus, Heart, MessageSquare, Share2 } from "lucide-react";
import type { User, Notification } from "@shared/schema";
import { COUNTRIES } from "@shared/schema";


interface FriendPost {
  id: string;
  userId: string;
  userName: string;
  userImage?: string;
  content: string;
  imageUrl?: string;
  timestamp: string;
  likes: number;
  comments: number;
  species?: string;
  location?: string;
}



export default function Friends() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [openChat, setOpenChat] = useState<{ friendId: string; friendName: string; friendImage?: string } | null>(null);
  const [viewMode, setViewMode] = useState<'friends' | 'community'>('friends');
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [newPost, setNewPost] = useState({ content: '', image: null as File | null });

  const acceptFriendMutation = useMutation({
    mutationFn: async (requesterId: string) => {
      return await apiRequest('/api/friends/accept', 'POST', { requesterId });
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

  // Get friend posts
  const { data: friendPosts, isLoading: isPostsLoading } = useQuery<FriendPost[]>({
    queryKey: ['/api/friend-posts', viewMode],
    queryFn: () => fetch(`/api/friend-posts/${viewMode}`).then(res => res.json()),
    enabled: isAuthenticated,
  });

  // Remove friend mutation
  const removeFriendMutation = useMutation({
    mutationFn: async (friendId: string) => {
      return await apiRequest(`/api/friends/${friendId}`, 'DELETE', {});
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
            <BackButton text="Tillbaka till Jaktminnen" forceHome={true} />
            <div className="flex items-center justify-between mt-4">
              <h1 className="text-3xl font-bold text-charcoal">Vänner</h1>
              
              {/* Right aligned buttons */}
              <div className="flex items-center gap-4">
                {/* Community Toggle */}
                <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'friends' | 'community')}>
                  <TabsList className="grid w-fit grid-cols-2">
                    <TabsTrigger value="friends" className="px-4">Vänner</TabsTrigger>
                    <TabsTrigger value="community" className="px-4">HuntAi</TabsTrigger>
                  </TabsList>
                </Tabs>
                
                {/* Create Post Button */}
                <Dialog open={isCreatePostOpen} onOpenChange={setIsCreatePostOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-orange-500 hover:bg-orange-600 text-white font-semibold px-6 py-3 flex items-center gap-2">
                      <Camera className="w-5 h-5" />
                      Skapa post
                    </Button>
                  </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Skapa ny post</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="post-content">Vad händer?</Label>
                    <Textarea
                      id="post-content"
                      placeholder="Dela dina jaktupplevelser..."
                      value={newPost.content}
                      onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="post-image">Bild (valfritt)</Label>
                    <Input
                      id="post-image"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setNewPost({ ...newPost, image: e.target.files?.[0] || null })}
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setIsCreatePostOpen(false)}>
                      Avbryt
                    </Button>
                    <Button className="bg-orange-500 hover:bg-orange-600 text-white">
                      Publicera
                    </Button>
                  </div>
                </div>
              </DialogContent>
                </Dialog>
              </div>
            </div>
            <p className="text-gray-600 mt-2">
              {viewMode === 'friends' ? 'Dela prestationer med dina jaktvänner' : 'Upptäck jägare från hela HuntAi-communityn'}
            </p>
          </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Photo Wall - Left Side */}
          <div className="lg:col-span-2">
            {/* Photo Grid with mixed landscape and portrait orientations */}
            <div className="grid grid-cols-12 gap-3 auto-rows-[140px]">
              {/* Large landscape image */}
              <div className="col-span-8 row-span-2 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1551632811-561732d1e306?w=600&h=300&fit=crop&crop=center"
                  alt="Hunting landscape"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-4">
                      <h4 className="font-semibold text-lg mb-1">Skånes Jaktmark</h4>
                      <p className="text-sm">2024-08-20 - Erik Andersson har skjutit en vildsvin</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Portrait image */}
              <div className="col-span-4 row-span-2 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1574263867128-2da7b7fd8b94?w=300&h=240&fit=crop&crop=center"
                  alt="Hunter portrait"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-3">
                      <h4 className="font-semibold text-sm mb-1">Värmlands Skog</h4>
                      <p className="text-xs">Anna Lindberg - Rådjur</p>
                    </div>
                  </div>
                </div>
              
              {/* Continue with more photo grid items */}
              <div className="col-span-4 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=140&fit=crop&crop=center"
                  alt="Forest hunting"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-2">
                      <h4 className="font-semibold text-xs mb-1">Norrlands Revir</h4>
                      <p className="text-xs">Lars - Älg</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="col-span-4 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=300&h=140&fit=crop&crop=center"
                  alt="Deer in forest"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-2">
                      <h4 className="font-semibold text-xs mb-1">Smålands Marker</h4>
                      <p className="text-xs">Maria - Kronhjort</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="col-span-4 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1574263867128-2da7b7fd8b94?w=300&h=140&fit=crop&crop=top"
                  alt="Wildlife tracking"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-2">
                      <h4 className="font-semibold text-xs mb-1">Gotlands Jaktområde</h4>
                      <p className="text-xs">Johan - Dovhjort</p>
                    </div>
                  </div>
                </div>
              
              {/* Add more photo grid items to complete the layout */}
              <div className="col-span-6 row-span-2 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=280&fit=crop&crop=center"
                  alt="Mountain hunting"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-4">
                      <h4 className="font-semibold text-base mb-1">Dalarnas Vildmark</h4>
                      <p className="text-sm">2024-08-15 - Astrid Nilsson har skjutit en hjort</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="col-span-3 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1520637836862-4d197d17c93a?w=200&h=140&fit=crop&crop=center"
                  alt="Hunter gear"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-2">
                      <h4 className="font-semibold text-xs">Utrustning</h4>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="col-span-3 relative group overflow-hidden rounded-lg shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer">
                <img 
                  src="https://images.unsplash.com/photo-1551632811-561732d1e306?w=200&h=140&fit=crop&crop=bottom"
                  alt="Hunting landscape"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300">
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="text-white text-center p-2">
                      <h4 className="font-semibold text-xs">Jaktspår</h4>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
                      <Card key={i} className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <Skeleton className="w-10 h-10 rounded-full" />
                          <div className="space-y-1">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-16" />
                          </div>
                        </div>
                        <Skeleton className="h-16 w-full mb-3" />
                        <div className="flex gap-4">
                          <Skeleton className="h-8 w-16" />
                          <Skeleton className="h-8 w-20" />
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {friendPosts?.map((post) => (
                      <Card key={post.id} className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                          {post.userImage ? (
                            <img 
                              src={post.userImage} 
                              alt={post.userName}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-hunter flex items-center justify-center text-white text-sm font-medium">
                              {post.userName?.split(' ').map(name => name[0]).join('').slice(0, 2) || '??'}
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-charcoal">{post.userName}</p>
                            <p className="text-sm text-gray-500">
                              {new Date(post.timestamp).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex gap-4 mb-3">
                          {post.imageUrl && (
                            <div className="flex-shrink-0">
                              <img 
                                src={post.imageUrl} 
                                alt="Post image"
                                className="w-20 h-20 rounded-lg object-cover"
                              />
                            </div>
                          )}
                          <div className="flex-1">
                            <p className="text-charcoal">{post.content}</p>
                            {post.species && (
                              <div className="mt-2 flex items-center gap-2">
                                <Badge variant="secondary" className="bg-forest/10 text-forest">
                                  {post.species}
                                </Badge>
                                {post.location && (
                                  <Badge variant="outline" className="text-gray-600">
                                    {post.location}
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4 pt-2 border-t">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="flex items-center gap-2 text-gray-600 hover:text-red-500"
                            onClick={() => {
                              toast({
                                title: "Gillad!",
                                description: `Du gillade ${post.userName}s inlägg om ${post.species}`,
                              });
                            }}
                          >
                            <Heart className="w-4 h-4" />
                            {post.likes}
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="flex items-center gap-2 text-gray-600 hover:text-blue-500"
                            onClick={() => {
                              toast({
                                title: "Kommentarer",
                                description: "Kommentarsfunktion kommer snart!",
                              });
                            }}
                          >
                            <MessageSquare className="w-4 h-4" />
                            {post.comments}
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="flex items-center gap-2 text-gray-600 hover:text-green-500"
                            onClick={() => {
                              navigator.clipboard.writeText(`${post.userName} har skjutit en ${post.species} i ${post.location}: "${post.content}"`).then(() => {
                                toast({
                                  title: "Delat!",
                                  description: "Inlägget har kopierats till urklipp",
                                });
                              }).catch(() => {
                                toast({
                                  title: "Delning",
                                  description: "Delningsfunktion kommer snart!",
                                  variant: "destructive",
                                });
                              });
                            }}
                          >
                            <Share2 className="w-4 h-4" />
                            Dela
                          </Button>
                        </div>
                      </Card>
                    ))}
                    {(!friendPosts || friendPosts.length === 0) && (
                      <div className="text-center py-8">
                        <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 mb-2">Inga inlägg än</h3>
                        <p className="text-gray-500">
                          {viewMode === 'friends' 
                            ? 'Inlägg från dina vänner kommer att visas här' 
                            : 'Inlägg från HuntAi-communityn kommer att visas här'
                          }
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Right Sidebar - Friends List and Search */}
          <div className="space-y-6">
            {/* Friends List - Moved to Right Side */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-xl text-charcoal flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Dina vänner
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                {isFriendsLoading ? (
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-full" />
                        <div className="space-y-1 flex-1">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-3 w-16" />
                        </div>
                        <Skeleton className="w-8 h-8" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {friends?.slice(0, 6).map((friend) => {
                      const friendHuntNotifications = notifications?.filter(n => 
                        n.type === "hunt_shared" && 
                        n.fromUserId === friend.id && 
                        n.isRead === 0
                      ) || [];
                      
                      return (
                        <div key={friend.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                          <div className="relative">
                            {friend.profileImageUrl ? (
                              <img 
                                src={friend.profileImageUrl} 
                                alt={`${friend.firstName} ${friend.lastName}`}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-hunter flex items-center justify-center text-white font-medium text-sm">
                                {(friend.firstName && friend.lastName) ? 
                                  `${friend.firstName[0]}${friend.lastName[0]}` : 
                                  friend.firstName?.[0] || friend.email?.[0] || '??'
                                }
                              </div>
                            )}
                            {friendHuntNotifications.length > 0 && (
                              <div className="absolute -top-1 -right-1 w-4 h-4 bg-burnt-orange rounded-full flex items-center justify-center">
                                <span className="text-white text-xs">{friendHuntNotifications.length}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-charcoal text-sm truncate flex items-center">
                              {friend.firstName && friend.lastName 
                                ? `${friend.firstName} ${friend.lastName}` 
                                : friend.email
                              }
                              {getCountryFlag(friend.country) && (
                                <span className="ml-1 text-sm">
                                  {getCountryFlag(friend.country)}
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {friendHuntNotifications.length > 0 
                                ? `${friendHuntNotifications.length} nya jaktuppdateringar` 
                                : "Aktiv jägare"
                              }
                            </p>
                          </div>
                          <div className="flex gap-1">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="text-hunter hover:text-forest p-1 h-8 w-8"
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
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 h-8 w-8"
                              onClick={async () => {
                                if (confirm(`Är du säker på att du vill ta bort ${friend.firstName && friend.lastName ? `${friend.firstName} ${friend.lastName}` : friend.email} som vän?`)) {
                                  try {
                                    await apiRequest(`/api/friends/${friend.id}`, 'DELETE', {});
                                    toast({
                                      title: "Vän borttagen",
                                      description: `${friend.firstName && friend.lastName ? `${friend.firstName} ${friend.lastName}` : friend.email} har tagits bort från dina vänner`,
                                    });
                                    // Reload friends data
                                    window.location.reload();
                                  } catch (error) {
                                    toast({
                                      title: "Fel",
                                      description: "Kunde inte ta bort vän. Försök igen.",
                                      variant: "destructive",
                                    });
                                  }
                                }
                              }}
                            >
                              <UserMinus className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                    {(!friends || friends.length === 0) && (
                      <div className="text-center py-6">
                        <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">Inga vänner än</p>
                      </div>
                    )}
                    {friends && friends.length > 6 && (
                      <div className="text-center pt-2">
                        <Button variant="outline" size="sm" className="text-xs">
                          Visa alla ({friends.length})
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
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
                              <div className="w-10 h-10 rounded-full bg-hunter flex items-center justify-center text-white font-medium text-sm">
                                {(request.fromUser?.firstName && request.fromUser?.lastName) ? 
                                  `${request.fromUser.firstName[0]}${request.fromUser.lastName[0]}` : 
                                  request.fromUser?.firstName?.[0] || request.fromUser?.email?.[0] || '??'
                                }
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
                            onClick={() => acceptFriendMutation.mutate(request.fromUserId!)}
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
                                await apiRequest(`/api/notifications/${request.id}/read`, 'POST', {});
                                
                                toast({
                                  title: "Vänförfrågan avvisad",
                                  description: "Förfrågan har tagits bort",
                                });
                                // Reload data
                                window.location.reload();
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
                <h3 className="font-bold text-xl text-charcoal mb-4">Senaste aktivitet</h3>
                
                <div className="space-y-4">
                  {/* Demo recent activity data */}
                  <div className="border-l-4 border-forest pl-4">
                    <p className="text-sm font-medium text-charcoal">
                      Skånes Jaktmark
                    </p>
                    <p className="text-xs text-gray-500">
                      2024-08-20 - Erik Andersson har skjutit en vildsvin
                    </p>
                  </div>
                  
                  <div className="border-l-4 border-forest pl-4">
                    <p className="text-sm font-medium text-charcoal">
                      Värmlands Skog
                    </p>
                    <p className="text-xs text-gray-500">
                      2024-08-19 - Anna Lindberg har skjutit en rådjur
                    </p>
                  </div>
                  
                  <div className="border-l-4 border-forest pl-4">
                    <p className="text-sm font-medium text-charcoal">
                      Norrlands Revir
                    </p>
                    <p className="text-xs text-gray-500">
                      2024-08-18 - Lars Johansson har skjutit en älg
                    </p>
                  </div>
                  
                  <div className="border-l-4 border-forest pl-4">
                    <p className="text-sm font-medium text-charcoal">
                      Smålands Marker
                    </p>
                    <p className="text-xs text-gray-500">
                      2024-08-17 - Maria Svensson har skjutit en kronhjort
                    </p>
                  </div>
                  
                  <div className="border-l-4 border-forest pl-4">
                    <p className="text-sm font-medium text-charcoal">
                      Gotlands Jaktområde
                    </p>
                    <p className="text-xs text-gray-500">
                      2024-08-16 - Johan Petersson har skjutit en dovhjort
                    </p>
                  </div>
                </div>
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
