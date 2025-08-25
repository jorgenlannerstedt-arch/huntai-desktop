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
import { MessageCircle, Users, UserMinus, Camera, Plus, Heart, MessageSquare, Share2, MapPin } from "lucide-react";
import type { User, Notification, WildlifeImage } from "@shared/schema";

// Extended notification type with user info
interface NotificationWithUser extends Notification {
  fromUserName?: string;
}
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

  const removeFriendMutation = useMutation({
    mutationFn: async (friendId: string) => {
      return await apiRequest('/api/friends/remove', 'DELETE', { friendId });
    },
    onSuccess: () => {
      toast({
        title: "Vän borttagen",
        description: "Vänskap har avslutats",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte ta bort vän",
        variant: "destructive",
      });
    }
  });

  const { data: friends, isLoading: isFriendsLoading } = useQuery({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
  });

  const { data: notifications } = useQuery({
    queryKey: ["/api/notifications"],
    enabled: isAuthenticated,
  });

  const { data: feedPosts, isLoading: isFeedLoading } = useQuery({
    queryKey: [viewMode === 'friends' ? "/api/friends/feed" : "/api/community/feed"],
    enabled: isAuthenticated,
  });

  const markNotificationReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return await apiRequest(`/api/notifications/${notificationId}/read`, 'POST');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    }
  });

  const createPostMutation = useMutation({
    mutationFn: async (postData: FormData) => {
      return await apiRequest('/api/friends/posts', 'POST', postData);
    },
    onSuccess: () => {
      toast({
        title: "Inlägg publicerat",
        description: "Ditt inlägg har delats med dina vänner",
      });
      setIsCreatePostOpen(false);
      setNewPost({ content: '', image: null });
      queryClient.invalidateQueries({ queryKey: ["/api/friends/feed"] });
      queryClient.invalidateQueries({ queryKey: ["/api/community/feed"] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte publicera inlägg",
        variant: "destructive",
      });
    }
  });

  const handleCreatePost = () => {
    if (!newPost.content.trim()) return;

    const formData = new FormData();
    formData.append('content', newPost.content);
    if (newPost.image) {
      formData.append('image', newPost.image);
    }

    createPostMutation.mutate(formData);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewPost(prev => ({ ...prev, image: file }));
    }
  };

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Ej inloggad",
        description: "Du måste logga in för att se dina vänner",
        variant: "destructive",
      });
    }
  }, [isLoading, isAuthenticated, toast]);

  if (isLoading) {
    return <div className="min-h-screen bg-gray-50"></div>;
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-2xl mx-auto pt-20 px-4">
          <Card className="text-center p-8">
            <h2 className="text-xl font-semibold mb-4">Vänlista</h2>
            <p className="text-gray-600">Du måste logga in för att se dina vänner</p>
          </Card>
        </div>
      </div>
    );
  }

  // Filter notifications for friend requests
  const friendRequests = (notifications as NotificationWithUser[])?.filter(n => n.type === "friend_request" && n.isRead === 0) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      {/* BackButton placed absolutely in top-left */}
      <div className="fixed top-20 left-4 z-40">
        <BackButton />
      </div>

      <div className="max-w-6xl mx-auto pt-28 px-4 pb-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-charcoal mb-4">Vänner & Community</h1>
          <p className="text-lg text-gray-600">Dela dina jaktupplevelser och håll kontakten med andra jägare</p>
        </div>

        {/* Feed Tabs */}
        <div className="mb-8">
          <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'friends' | 'community')} className="w-full">
            <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-6">
              <TabsTrigger value="friends" className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Vänner
              </TabsTrigger>
              <TabsTrigger value="community" className="flex items-center gap-2">
                <Share2 className="w-4 h-4" />
                Community
              </TabsTrigger>
            </TabsList>

            <TabsContent value="friends" className="space-y-6">
              {/* Create Post Button */}
              <div className="flex justify-center">
                <Dialog open={isCreatePostOpen} onOpenChange={setIsCreatePostOpen}>
                  <DialogTrigger asChild>
                    <Button className="flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      Skapa inlägg
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Skapa nytt inlägg</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="content">Innehåll</Label>
                        <Textarea
                          id="content"
                          value={newPost.content}
                          onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                          placeholder="Dela dina jaktupplevelser..."
                          rows={4}
                        />
                      </div>
                      <div>
                        <Label htmlFor="image">Bild (valfritt)</Label>
                        <Input
                          id="image"
                          type="file"
                          accept="image/*"
                          onChange={handleImageSelect}
                        />
                        {newPost.image && (
                          <p className="text-sm text-gray-600 mt-2">
                            Vald bild: {newPost.image.name}
                          </p>
                        )}
                      </div>
                      <Button 
                        onClick={handleCreatePost} 
                        disabled={createPostMutation.isPending || !newPost.content.trim()}
                        className="w-full"
                      >
                        {createPostMutation.isPending ? "Publicerar..." : "Publicera inlägg"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Friends Feed */}
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl text-charcoal flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    Vänners aktiviteter
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  {isFeedLoading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="space-y-3">
                          <div className="flex items-center gap-3">
                            <Skeleton className="w-10 h-10 rounded-full" />
                            <div className="space-y-1 flex-1">
                              <Skeleton className="h-4 w-32" />
                              <Skeleton className="h-3 w-20" />
                            </div>
                          </div>
                          <Skeleton className="h-20 w-full" />
                        </div>
                      ))}
                    </div>
                  ) : feedPosts && Array.isArray(feedPosts) && feedPosts.length > 0 ? (
                    <div className="space-y-6">
                      {feedPosts.map((post: FriendPost) => (
                        <div key={post.id} className="border-b border-gray-100 pb-6">
                          <div className="flex items-start gap-3 mb-3">
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={post.userImage} />
                              <AvatarFallback className="bg-orange-100 text-orange-600">
                                {post.userName.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-semibold text-charcoal">{post.userName}</p>
                                <span className="text-sm text-gray-500">{post.timestamp}</span>
                              </div>
                              <p className="text-gray-700 mb-3">{post.content}</p>
                              {post.imageUrl && (
                                <img 
                                  src={post.imageUrl} 
                                  alt="Inläggsbild" 
                                  className="w-full max-w-md rounded-lg mb-3"
                                />
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {post.likes}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" />
                              {post.comments}
                            </span>
                            {post.species && (
                              <Badge variant="secondary" className="text-xs">
                                {post.species}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">
                      {viewMode === 'friends' ? 'Inga vänner har delat aktivitet än.' : 'Ingen aktivitet i community-flödet än.'}
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="community" className="space-y-6">
              {/* Community Feed */}
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="text-xl text-charcoal flex items-center gap-2">
                    <Share2 className="w-5 h-5" />
                    Community-flöde
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  {isFeedLoading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="space-y-3">
                          <div className="flex items-center gap-3">
                            <Skeleton className="w-10 h-10 rounded-full" />
                            <div className="space-y-1 flex-1">
                              <Skeleton className="h-4 w-32" />
                              <Skeleton className="h-3 w-20" />
                            </div>
                          </div>
                          <Skeleton className="h-20 w-full" />
                        </div>
                      ))}
                    </div>
                  ) : feedPosts && Array.isArray(feedPosts) && feedPosts.length > 0 ? (
                    <div className="space-y-6">
                      {feedPosts.map((post: FriendPost) => (
                        <div key={post.id} className="border-b border-gray-100 pb-6">
                          <div className="flex items-start gap-3 mb-3">
                            <Avatar className="w-10 h-10">
                              <AvatarImage src={post.userImage} />
                              <AvatarFallback className="bg-orange-100 text-orange-600">
                                {post.userName.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="font-semibold text-charcoal">{post.userName}</p>
                                <span className="text-sm text-gray-500">{post.timestamp}</span>
                              </div>
                              <p className="text-gray-700 mb-3">{post.content}</p>
                              {post.imageUrl && (
                                <img 
                                  src={post.imageUrl} 
                                  alt="Inläggsbild" 
                                  className="w-full max-w-md rounded-lg mb-3"
                                />
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <Heart className="w-3 h-3" />
                              {post.likes}
                            </span>
                            <span className="flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" />
                              {post.comments}
                            </span>
                            {post.species && (
                              <Badge variant="secondary" className="text-xs">
                                {post.species}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">
                      {viewMode === 'friends' ? 'Inga vänner har delat aktivitet än.' : 'Ingen aktivitet i community-flödet än.'}
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
        
        {/* Friends Section */}
        <div className="max-w-md mx-auto mt-8 space-y-6">
          {/* Friends List */}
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
                  {Array.isArray(friends) ? friends.slice(0, 6).map((friend: User) => {
                    const friendHuntNotifications = Array.isArray(notifications) ? notifications.filter(n => 
                      n.type === "hunt_shared" && 
                      n.fromUserId === friend.id && 
                      n.isRead === 0
                    ) : [];
                    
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
                                friend.email?.[0]?.toUpperCase() || '?'
                              }
                            </div>
                          )}
                          {friendHuntNotifications.length > 0 && (
                            <div className="absolute -top-1 -right-1 w-5 h-5 bg-orange-500 rounded-full flex items-center justify-center">
                              <span className="text-xs text-white font-bold">
                                {friendHuntNotifications.length}
                              </span>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-charcoal truncate">
                              {friend.firstName && friend.lastName ? 
                                `${friend.firstName} ${friend.lastName}` : 
                                friend.email?.split('@')[0] || 'Okänd användare'
                              }
                            </p>
                            {getCountryFlag(friend.country) && (
                              <span className="text-sm">{getCountryFlag(friend.country)}</span>
                            )}
                          </div>
                          {friendHuntNotifications.length > 0 && (
                            <p className="text-xs text-orange-600 truncate">
                              {friendHuntNotifications.length === 1 
                                ? "Har delat en jakt" 
                                : `Har delat ${friendHuntNotifications.length} jakter`
                              }
                            </p>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setOpenChat({
                              friendId: friend.id,
                              friendName: friend.firstName && friend.lastName ? 
                                `${friend.firstName} ${friend.lastName}` : 
                                friend.email?.split('@')[0] || 'Okänd användare',
                              friendImage: friend.profileImageUrl || undefined
                            })}
                            className="p-2 h-8 w-8"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (confirm(`Är du säker på att du vill ta bort ${friend.firstName} ${friend.lastName} som vän?`)) {
                                removeFriendMutation.mutate(friend.id);
                              }
                            }}
                            className="p-2 h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <UserMinus className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  }) : (
                    <p className="text-gray-500 text-center py-4">
                      Inga vänner än
                    </p>
                  )}
                  
                  {Array.isArray(friends) && friends.length > 6 && (
                    <p className="text-xs text-gray-500 text-center mt-2">
                      ... och {friends.length - 6} till
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Friend Requests */}
          {friendRequests.length > 0 && (
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-lg text-charcoal flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Väntande vänförfrågningar
                  <Badge variant="destructive" className="ml-auto">
                    {friendRequests.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <div className="space-y-3">
                  {friendRequests.map((request: NotificationWithUser) => (
                    <div key={request.id} className="flex items-center gap-3 p-3 border rounded-lg">
                      <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-sm">
                        {(request as NotificationWithUser).fromUserName ? (request as NotificationWithUser).fromUserName![0] : '?'}
                      </div>
                      
                      <div className="flex-1">
                        <p className="font-medium text-sm text-charcoal">
                          {(request as NotificationWithUser).fromUserName || 'Okänd användare'}
                        </p>
                        <p className="text-xs text-gray-600">
                          Vill bli din vän
                        </p>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => {
                            acceptFriendMutation.mutate(request.fromUserId!);
                            markNotificationReadMutation.mutate(request.id);
                          }}
                          disabled={acceptFriendMutation.isPending}
                          className="text-xs px-3 py-1 h-7"
                        >
                          Acceptera
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markNotificationReadMutation.mutate(request.id)}
                          className="text-xs px-3 py-1 h-7"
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
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg text-charcoal">Hitta nya vänner</CardTitle>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <UserSearch />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Chat Window */}
      {openChat && (
        <ChatWindow
          friendId={openChat.friendId}
          friendName={openChat.friendName}
          friendImage={openChat.friendImage}
          onClose={() => setOpenChat(null)}
        />
      )}
    </div>
  );
}