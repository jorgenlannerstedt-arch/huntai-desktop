import { useEffect, useState } from "react";
import { Link } from "wouter";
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
import { MessageCircle, Users, UserMinus, Camera, Plus, Heart, MessageSquare, Share2, MapPin, Activity, UserPlus, Search, Send, Trash2, ChevronDown, ChevronUp, Trophy } from "lucide-react";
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
  const [shareWithCommunity, setShareWithCommunity] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResult, setSearchResult] = useState<User | null>(null);
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [isPostDetailOpen, setIsPostDetailOpen] = useState(false);
  const [friendToDelete, setFriendToDelete] = useState<any>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isFriendsExpanded, setIsFriendsExpanded] = useState(false);
  const [newComment, setNewComment] = useState('');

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
      setIsDeleteConfirmOpen(false);
      setFriendToDelete(null);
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

  const sendFriendRequestMutation = useMutation({
    mutationFn: async (addresseeId: string) => {
      const response = await apiRequest('/api/friends/request', 'POST', { addresseeId });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Vänförfrågan skickad",
        description: "Förfrågan har skickats",
      });
      setSearchTerm('');
      setSearchResults([]);
      setSearchResult(null);
    },
    onError: (error: any) => {
      toast({
        title: "Fel",
        description: error.message || "Kunde inte skicka vänförfrågan",
        variant: "destructive",
      });
    },
  });

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    
    setIsSearching(true);
    setHasSearched(true);
    try {
      const response = await apiRequest(`/api/users/search/${encodeURIComponent(searchTerm.trim())}`, 'GET');
      const results = await response.json();
      setSearchResults(Array.isArray(results) ? results : []);
    } catch (error) {
      toast({
        title: "Fel",
        description: "Kunde inte söka användare",
        variant: "destructive",
      });
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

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

  // Get friends background image
  const { data: backgroundData } = useQuery({
    queryKey: ["/api/friends-background"],
    enabled: isAuthenticated,
  });

  // Get wildlife demo images
  const { data: wildlifeImagesRaw = [] } = useQuery({
    queryKey: ["/api/admin/wildlife-images"],
    enabled: isAuthenticated,
  });

  // Filter and sort wildlife images - only show images from last 2 weeks, newest first
  const wildlifeImages = (Array.isArray(wildlifeImagesRaw) ? wildlifeImagesRaw : [])
    .filter((image: any) => {
      if (!image.createdAt) return true; // Keep images without creation date
      const imageDate = new Date(image.createdAt);
      const twoWeeksAgo = new Date();
      twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
      return imageDate >= twoWeeksAgo;
    })
    .sort((a: any, b: any) => {
      // Sort by creation date, newest first
      if (!a.createdAt && !b.createdAt) return 0;
      if (!a.createdAt) return 1; // Images without date go to the end
      if (!b.createdAt) return -1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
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

  // Reset hasSearched when search term changes
  useEffect(() => {
    setHasSearched(false);
  }, [searchTerm]);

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
    <div 
      className="min-h-screen relative"
      style={{
        backgroundImage: (backgroundData as any)?.imageUrl ? `url(${(backgroundData as any).imageUrl})` : 'none',
        backgroundColor: '#f0f4f1',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Background overlay for better readability */}
      <div className="absolute inset-0 bg-sage/80"></div>
      
      <div className="relative z-10">
        <Navigation />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8 text-left">
            <h1 className="text-3xl font-bold text-charcoal mb-2">Vänner</h1>
            <p className="text-gray-600">Dela dina jaktupplevelser med vänner och jaktsällskap</p>
          </div>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Activity Feed (Wider) */}
            <div className="lg:col-span-2">
              <div className="bg-transparent">
                <div className="mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {viewMode === 'friends' && (
                      <h3 className="text-lg font-semibold text-charcoal flex items-center gap-2 mt-1">
                        <Users className="w-5 h-5" />
                        Dina vänners jaktbilder
                      </h3>
                    )}
                    {viewMode === 'community' && (
                      <h3 className="text-lg font-semibold text-charcoal flex items-center gap-2 mt-1">
                        <Camera className="w-5 h-5" />
                        HuntAi community
                      </h3>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex gap-2">
                      <Button
                        variant={viewMode === 'friends' ? 'default' : 'outline'}
                        onClick={() => setViewMode('friends')}
                        size="sm"
                        className="text-sm"
                      >
                        Vänner
                      </Button>
                      <Button
                        variant={viewMode === 'community' ? 'default' : 'outline'}
                        onClick={() => setViewMode('community')}
                        size="sm"
                        className="text-sm"
                      >
                        HuntAi Community
                      </Button>
                    </div>
                    <Button 
                      onClick={() => setIsCreatePostOpen(true)}
                      className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-sm font-bold"
                      style={{ paddingTop: '12px' }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Skapa inlägg
                    </Button>
                  </div>
                </div>
                
{viewMode === 'friends' ? (
                  // Friends photos section
                  friends && friends.length > 0 ? (
                    <div>
                      <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                        {wildlifeImages?.slice(0, Math.floor(wildlifeImages.length / 2)).map((image: any, index: number) => {
                          // Use actual friend data for friend posts
                          const friend = friends[index % friends.length];
                          const friendName = friend.firstName && friend.lastName ? 
                            `${friend.firstName} ${friend.lastName}` : 
                            friend.email?.split('@')[0] || 'Okänd användare';
                          
                          const mockPost = {
                            id: `friend-${image.id}`,
                            imageUrl: image.imageUrl,
                            content: `Underbar jakt idag! Fick syn på denna ${image.species.toLowerCase()} i skogen.`,
                            authorName: friendName,
                            authorEmail: friend.email,
                            timestamp: new Date().toLocaleDateString('sv-SE'),
                            likes: Math.floor(Math.random() * 15) + 3,
                            comments: Math.floor(Math.random() * 8),
                            species: image.species,
                            isUserPost: false,
                            isFriendPost: true,
                            commentsList: [
                              {
                                id: 1,
                                author: 'Du',
                                content: 'Grattis till fin observation!',
                                timestamp: '30 min sedan'
                              }
                            ]
                          };

                          return (
                            <div 
                              key={`friend-${image.id}`}
                              className="break-inside-avoid mb-4 relative group cursor-pointer"
                              onClick={() => {
                                setSelectedPost(mockPost);
                                setIsPostDetailOpen(true);
                              }}
                            >
                              <img 
                                src={image.imageUrl} 
                                alt={image.species}
                                className="w-full rounded-lg shadow-md hover:shadow-xl transition-all duration-200 cursor-pointer"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg pointer-events-none"></div>
                              <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded pointer-events-none flex items-center gap-1">
                                {friend.profileImageUrl ? (
                                  <img 
                                    src={friend.profileImageUrl} 
                                    alt="Profile" 
                                    className="w-4 h-4 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-4 h-4 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-medium text-[10px]">
                                    {friendName.split(' ').map(name => name[0]).join('')}
                                  </div>
                                )}
                                {friendName}
                              </div>
                              <div className="absolute top-2 right-2 bg-white/80 text-gray-800 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                Klicka för detaljer
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-16 text-gray-500">
                      <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p>Inga vänner har delat jaktbilder än</p>
                    </div>
                  )
                ) : (
                  // Community photos section
                  Array.isArray(wildlifeImages) && wildlifeImages.length > 0 ? (
                    <div>
                      <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                        {wildlifeImages.map((image: any, index: number) => {
                          // Create community authors for demo posts
                          const communityAuthors = [
                            { name: 'Erik Svensson', email: 'erik.svensson@email.com' },
                            { name: 'Anna Karlsson', email: 'anna.karlsson@email.com' },
                            { name: 'Magnus Lindberg', email: 'magnus.lindberg@email.com' },
                            { name: 'Lisa Andersson', email: 'lisa.andersson@email.com' },
                            { name: 'Johan Petersson', email: 'johan.petersson@email.com' },
                            { name: 'Sara Nilsson', email: 'sara.nilsson@email.com' }
                          ];
                          
                          const author = communityAuthors[index % communityAuthors.length];
                          
                          const mockPost = {
                            id: image.id,
                            imageUrl: image.imageUrl,
                            content: `Fantastisk observation av ${image.species.toLowerCase()} under dagens jakt! Vilken upplevelse att få se detta vackra djur i sin naturliga miljö.`,
                            authorName: author.name,
                            authorEmail: author.email,
                            timestamp: new Date().toLocaleDateString('sv-SE'),
                            likes: Math.floor(Math.random() * 20) + 1,
                            comments: Math.floor(Math.random() * 10),
                            species: image.species,
                            isUserPost: false,
                            isFriendPost: false,
                            commentsList: [
                              {
                                id: 1,
                                author: 'Maria Svensson',
                                content: 'Vilken fantastisk syn! Gratulerar till observationen.',
                                timestamp: '1 timme sedan'
                              },
                              {
                                id: 2,
                                author: 'Henrik Lindqvist',
                                content: 'Imponerande bild! Var någonstans såg du denna?',
                                timestamp: '2 timmar sedan'
                              }
                            ]
                          };

                          return (
                            <div 
                              key={image.id} 
                              className="break-inside-avoid mb-4 relative group cursor-pointer"
                              onClick={() => {
                                setSelectedPost(mockPost);
                                setIsPostDetailOpen(true);
                              }}
                            >
                              <img 
                                src={image.imageUrl} 
                                alt={image.species}
                                className="w-full rounded-lg shadow-md hover:shadow-xl transition-all duration-200 cursor-pointer"
                              />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-lg pointer-events-none"></div>
                              <div className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded pointer-events-none flex items-center gap-1">
                                <div className="w-4 h-4 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-[10px]">
                                  {author.name.split(' ').map(name => name[0]).join('')}
                                </div>
                                {author.name}
                              </div>
                              <div className="absolute top-2 right-2 bg-white/80 text-gray-800 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                Klicka för detaljer
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-16 text-gray-500">
                      <Camera className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p>Ingen aktivitet att visa än</p>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Right Column - Friends Sections */}
            <div className="space-y-6">
              {/* Dina vänner */}
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg border-0">
                <CardHeader className="pb-2">
                  <CardTitle 
                    className="text-lg text-charcoal flex items-center gap-2 cursor-pointer hover:text-gray-600 transition-colors mt-1"
                    onClick={() => setIsFriendsExpanded(!isFriendsExpanded)}
                  >
                    <Users className="w-4 h-4" />
                    <span className="mt-1">Dina vänner</span>
                    {isFriendsExpanded ? (
                      <ChevronUp className="w-4 h-4 ml-auto" />
                    ) : (
                      <ChevronDown className="w-4 h-4 ml-auto" />
                    )}
                  </CardTitle>
                </CardHeader>
                {isFriendsExpanded && (
                  <CardContent className="p-6 pt-0">
                    {Array.isArray(friends) && friends.length > 0 ? (
                      <div className="space-y-3">
                        {friends
                          .sort((a: any, b: any) => {
                            const nameA = a.firstName && a.lastName ? 
                              `${a.firstName} ${a.lastName}` : 
                              a.email?.split('@')[0] || 'Okänd användare';
                            const nameB = b.firstName && b.lastName ? 
                              `${b.firstName} ${b.lastName}` : 
                              b.email?.split('@')[0] || 'Okänd användare';
                            return nameA.localeCompare(nameB, 'sv');
                          })
                          .slice(0, 6).map((friend: any) => (
                        <div key={friend.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                          {friend.profileImageUrl ? (
                            <img 
                              src={friend.profileImageUrl} 
                              alt="Profile" 
                              className="w-8 h-8 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-sm">
                              {(friend.firstName?.[0] || '') + (friend.lastName?.[0] || '') || friend.email?.[0] || '?'}
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm text-gray-900 truncate">
                              {friend.firstName && friend.lastName ? 
                                `${friend.firstName} ${friend.lastName}` : 
                                friend.email?.split('@')[0] || 'Okänd användare'
                              }
                            </div>
                          </div>
                          <div className="flex gap-1 -mt-1">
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
                              className="p-1 h-6 w-6"
                            >
                              <MessageCircle className="w-3 h-3" />
                            </Button>
                            <Link href={`/friend-trophies/${friend.id}`}>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="p-1 h-6 w-6 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                              >
                                <Trophy className="w-3 h-3" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setFriendToDelete(friend);
                                setIsDeleteConfirmOpen(true);
                              }}
                              className="p-1 h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                        
                        {friends.length > 6 && (
                          <p className="text-xs text-gray-500 text-center mt-2">
                            ... och {friends.length - 6} till
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-500 text-center py-4 text-sm">
                        Inga vänner än
                      </p>
                    )}
                  </CardContent>
                )}
              </Card>

              {/* Hitta nya vänner */}
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg border-0">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg text-charcoal flex items-center gap-2 mt-1" style={{ paddingTop: '4px' }}>
                    <UserPlus className="w-4 h-4" />
                    Hitta nya vänner
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  <form onSubmit={handleSearchSubmit} className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        type="text"
                        placeholder="Sök efter namn eller e-postadress..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 text-sm"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      disabled={isSearching || !searchTerm.trim()}
                      className="w-full text-sm"
                      size="sm"
                    >
                      {isSearching ? "Söker..." : "Sök"}
                    </Button>
                  </form>
                  
                  {searchResults.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <h4 className="text-sm font-medium text-gray-700">Sökresultat:</h4>
                      <div className="space-y-2 max-h-60 overflow-y-auto">
                        {searchResults.map((result) => {
                          // Check if this user is already a friend
                          const isAlreadyFriend = friends && Array.isArray(friends) && friends.some((friend: any) => friend.id === result.id);
                          
                          return (
                            <div key={result.id} className="p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center gap-3">
                                {result.profileImageUrl ? (
                                  <img 
                                    src={result.profileImageUrl} 
                                    alt="Profile" 
                                    className="w-8 h-8 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-sm">
                                    {(result.firstName?.[0] || '') + (result.lastName?.[0] || '') || result.email?.[0] || '?'}
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-sm text-gray-900">
                                    {result.firstName && result.lastName ? 
                                      `${result.firstName} ${result.lastName}` : 
                                      result.email?.split('@')[0] || 'Okänd användare'
                                    }
                                  </div>
                                  <div className="text-xs text-gray-500">{result.email}</div>
                                </div>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    if (isAlreadyFriend) {
                                      // Open chat window with friend
                                      setOpenChat({
                                        friendId: result.id,
                                        friendName: result.firstName && result.lastName ? 
                                          `${result.firstName} ${result.lastName}` : 
                                          result.email?.split('@')[0] || 'Okänd användare',
                                        friendImage: result.profileImageUrl
                                      });
                                    } else {
                                      sendFriendRequestMutation.mutate(result.id);
                                    }
                                  }}
                                  disabled={sendFriendRequestMutation.isPending}
                                  className="text-xs px-3 py-1 h-7"
                                >
                                  {sendFriendRequestMutation.isPending ? "Skickar..." : 
                                   isAlreadyFriend ? "Skicka meddelande" : "Skicka vänförfrågan"}
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  
                  {searchTerm && searchResults.length === 0 && !isSearching && hasSearched && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg text-center text-sm text-gray-500">
                      Inga användare hittades för "{searchTerm}"
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Senaste aktivitet */}
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg border-0">
                <CardHeader className="pb-4">
                  <CardTitle className="text-lg text-charcoal flex items-center gap-2 mt-2">
                    <Activity className="w-4 h-4" />
                    Senaste vänaktivitet
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 pt-0">
                  {isFeedLoading ? (
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="animate-pulse">
                          <div className="flex space-x-3">
                            <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                            <div className="flex-1 space-y-2">
                              <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                              <div className="h-2 bg-gray-200 rounded w-1/2"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : Array.isArray(feedPosts) && feedPosts.length > 0 ? (
                    <div className="space-y-3 max-h-[240px] overflow-y-auto">
                      {feedPosts.filter((post: any) => {
                        const postDate = new Date(post.createdAt);
                        const oneWeekAgo = new Date();
                        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
                        // Only show posts from friends
                        const isFriendPost = friends && Array.isArray(friends) && friends.some((friend: any) => friend.id === post.userId);
                        return postDate >= oneWeekAgo && isFriendPost;
                      }).slice(0, 6).map((post: any) => (
                        <div key={post.id} className="text-sm">
                          <div className="flex items-start gap-2">
                            <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                              {post.userName?.[0] || '?'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-gray-900 text-xs">
                                {post.userName || 'Okänd användare'}
                              </div>
                              <div className="text-gray-600 text-xs line-clamp-2">
                                {post.content}
                              </div>
                              <div className="text-xs text-gray-400 mt-1">
                                {new Date(post.createdAt).toLocaleDateString('sv-SE')}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[240px] overflow-y-auto">
                      {/* Demo friend activity data - recent activities only */}
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                            MO
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">
                              Mats Olsson
                            </div>
                            <div className="text-gray-600 text-xs line-clamp-2">
                              Delade en fantastisk bild på ett rådjur från dagens morgonpass
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              2 timmar sedan
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                            AL
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">
                              Anders Larsson
                            </div>
                            <div className="text-gray-600 text-xs line-clamp-2">
                              Observerade en björn i närområdet. Var extra försiktiga!
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              4 timmar sedan
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                            LN
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">
                              Lisa Nilsson
                            </div>
                            <div className="text-gray-600 text-xs line-clamp-2">
                              Slutförde passet vid Bergvik - såg flera älgspår längs stigen
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              1 dag sedan
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                            PJ
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">
                              Per Johansson
                            </div>
                            <div className="text-gray-600 text-xs line-clamp-2">
                              Lyckad jakt - fällde en kronhjort vid gryningen efter lång väntan
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              2 dagar sedan
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                            EK
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">
                              Erik Karlsson
                            </div>
                            <div className="text-gray-600 text-xs line-clamp-2">
                              Upptäckte nya vildsvinsspår vid södra porten - viktigt att hålla utkik
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              3 dagar sedan
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-sm">
                        <div className="flex items-start gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs">
                            MH
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">
                              Maria Hedberg
                            </div>
                            <div className="text-gray-600 text-xs line-clamp-2">
                              Genomförde eftermiddagspass vid Tallskogen - såg flera harar
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              5 dagar sedan
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Friend Requests Section */}
          {friendRequests.length > 0 && (
            <div className="mt-8">
              <Card className="bg-white/95 backdrop-blur-sm shadow-lg border-0">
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
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900">
                            {(request as NotificationWithUser).fromUserName || 'Okänd användare'}
                          </div>
                          <div className="text-sm text-gray-600">
                            Vill bli vän med dig
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => request.fromUserId && acceptFriendMutation.mutate(request.fromUserId)}
                            disabled={acceptFriendMutation.isPending || !request.fromUserId}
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
            </div>
          )}
        </main>
      </div>

      {/* Create Post Dialog */}
      <Dialog open={isCreatePostOpen} onOpenChange={setIsCreatePostOpen}>
        <DialogContent className="sm:max-w-[425px]">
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
                className="resize-none"
              />
            </div>
            
            <div>
              <Label>Var vill du dela ditt inlägg?</Label>
              <div className="space-y-2 mt-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="friends-only"
                    name="sharing"
                    checked={!shareWithCommunity}
                    onChange={() => setShareWithCommunity(false)}
                    className="w-4 h-4 text-orange-500 border-gray-300 focus:ring-orange-500"
                  />
                  <Label htmlFor="friends-only" className="text-sm font-normal cursor-pointer">
                    Endast till mina vänner
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="friends-and-community"
                    name="sharing"
                    checked={shareWithCommunity}
                    onChange={() => setShareWithCommunity(true)}
                    className="w-4 h-4 text-orange-500 border-gray-300 focus:ring-orange-500"
                  />
                  <Label htmlFor="friends-and-community" className="text-sm font-normal cursor-pointer">
                    Till mina vänner och HuntAi community
                  </Label>
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="image">Bild (valfritt)</Label>
              <Input
                id="image"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  setNewPost(prev => ({ ...prev, image: file }));
                }}
              />
              {newPost.image && (
                <p className="text-sm text-gray-600 mt-2">
                  Vald bild: {newPost.image.name}
                </p>
              )}
            </div>
            <Button 
              onClick={() => {
                // Placeholder for create post functionality
                toast({
                  title: "Inlägg skapat",
                  description: shareWithCommunity 
                    ? "Ditt inlägg har publicerats till vänner och HuntAi community"
                    : "Ditt inlägg har publicerats till dina vänner",
                });
                setNewPost({ content: '', image: null });
                setShareWithCommunity(false);
                setIsCreatePostOpen(false);
              }}
              disabled={!newPost.content.trim()}
              className="w-full"
            >
              Publicera inlägg
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Friend Confirmation Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Ta bort vän</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-gray-700">
              Är du säker på att du vill ta bort{' '}
              <span className="font-semibold">
                {friendToDelete?.firstName && friendToDelete?.lastName ? 
                  `${friendToDelete.firstName} ${friendToDelete.lastName}` : 
                  friendToDelete?.email?.split('@')[0] || 'denna vän'
                }
              </span>{' '}
              från din vänlista?
            </p>
            <p className="text-sm text-gray-500">
              Denna åtgärd kan inte ångras. Du kommer behöva skicka en ny vänförfrågan för att bli vänner igen.
            </p>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setFriendToDelete(null);
                }}
              >
                Avbryt
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (friendToDelete) {
                    removeFriendMutation.mutate(friendToDelete.id);
                  }
                }}
                disabled={removeFriendMutation.isPending}
              >
                {removeFriendMutation.isPending ? 'Tar bort...' : 'Ta bort vän'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Post Detail Dialog */}
      <Dialog open={isPostDetailOpen} onOpenChange={(open) => {
        setIsPostDetailOpen(open);
        if (!open) {
          setSelectedPost(null);
        }
      }}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto z-50">
          {selectedPost && (
            <div className="space-y-4">
              {/* Post Header */}
              <div className="flex items-center gap-3 pb-2 border-b">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium">
                  {selectedPost.authorName?.split(' ').map((name: string) => name[0]).join('') || '?'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">{selectedPost.authorName}</div>
                  <div className="text-sm text-gray-500">{selectedPost.timestamp}</div>
                </div>
              </div>

              {/* Post Image */}
              <div className="w-full">
                <img 
                  src={selectedPost.imageUrl} 
                  alt={selectedPost.species}
                  className="w-full rounded-lg shadow-md"
                />
              </div>

              {/* Post Content */}
              <div className="space-y-3">
                <div>
                  <p className="text-gray-700 leading-relaxed">{selectedPost.content}</p>
                </div>

                {/* Comments Section */}
                {selectedPost.commentsList && selectedPost.commentsList.length > 0 && (
                  <div className="space-y-3 pt-3 border-t">
                    <h4 className="font-medium text-gray-900 text-sm">Kommentarer</h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {selectedPost.commentsList.map((comment: any) => (
                        <div key={comment.id} className="flex gap-2 text-sm">
                          <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-medium text-xs flex-shrink-0">
                            {comment.author.split(' ').map((name: string) => name[0]).join('')}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-xs">{comment.author}</div>
                            <div className="text-gray-600 text-xs">{comment.content}</div>
                            <div className="text-xs text-gray-400 mt-1">{comment.timestamp}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Post Statistics */}
                <div className="flex items-center gap-4 text-sm text-gray-500 py-2 border-t">
                  <span>{selectedPost.likes} gillningar</span>
                  <span>{selectedPost.commentsList ? selectedPost.commentsList.length : selectedPost.comments} kommentarer</span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 pt-2 border-t">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => {
                      // Update the selected post with increased like count
                      const updatedPost = {
                        ...selectedPost,
                        likes: selectedPost.likes + 1
                      };
                      setSelectedPost(updatedPost);
                      
                      // Also update the post in the feed data by invalidating the query
                      queryClient.invalidateQueries({ queryKey: ["/api/friends/feed"] });
                      
                      toast({
                        title: "Gillad!",
                        description: "Du har gillat detta inlägg",
                      });
                    }}
                  >
                    <Heart className="w-4 h-4" />
                    Gilla
                  </Button>
                  
                  {/* Friend Request Button - only show for community posts (not friend posts) */}
                  {!selectedPost.isFriendPost && selectedPost.authorEmail && selectedPost.authorEmail !== user?.email && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex items-center gap-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => {
                        setSearchEmail(selectedPost.authorEmail);
                        sendFriendRequestMutation.mutate(selectedPost.authorEmail, {
                          onSuccess: () => {
                            toast({
                              title: "Vänförfrågan skickad!",
                              description: `Vänförfrågan skickad till ${selectedPost.authorName}`,
                            });
                          },
                          onError: (error: any) => {
                            toast({
                              title: "Fel",
                              description: error.message || "Kunde inte skicka vänförfrågan",
                              variant: "destructive",
                            });
                          }
                        });
                      }}
                      disabled={sendFriendRequestMutation.isPending}
                    >
                      <UserPlus className="w-4 h-4" />
                      {sendFriendRequestMutation.isPending ? "Skickar..." : "Lägg till vän"}
                    </Button>
                  )}
                </div>

                {/* Comment Input Section */}
                <div className="pt-4 border-t">
                  <div className="flex gap-2">
                    <Input
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Skriv en kommentar..."
                      className="flex-1"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && newComment.trim()) {
                          // Add new comment to the list
                          const updatedPost = {
                            ...selectedPost,
                            commentsList: [
                              {
                                id: Date.now(),
                                author: user?.firstName && user?.lastName ? 
                                  `${user.firstName} ${user.lastName}` : 
                                  user?.email?.split('@')[0] || 'Du',
                                content: newComment.trim(),
                                timestamp: 'nu'
                              },
                              ...(selectedPost.commentsList || [])
                            ]
                          };
                          setSelectedPost(updatedPost);
                          setNewComment('');
                          toast({
                            title: "Kommentar tillagd!",
                            description: "Din kommentar har publicerats",
                          });
                        }
                      }}
                    />
                    <Button 
                      size="sm"
                      onClick={() => {
                        if (newComment.trim()) {
                          // Add new comment to the list
                          const updatedPost = {
                            ...selectedPost,
                            commentsList: [
                              {
                                id: Date.now(),
                                author: user?.firstName && user?.lastName ? 
                                  `${user.firstName} ${user.lastName}` : 
                                  user?.email?.split('@')[0] || 'Du',
                                content: newComment.trim(),
                                timestamp: 'nu'
                              },
                              ...(selectedPost.commentsList || [])
                            ]
                          };
                          setSelectedPost(updatedPost);
                          setNewComment('');
                          toast({
                            title: "Kommentar tillagd!",
                            description: "Din kommentar har publicerats",
                          });
                        }
                      }}
                      disabled={!newComment.trim()}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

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