import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Heart, MessageSquare, Share2, Users, Search, UserPlus, Bell } from "lucide-react";
import { Link } from "wouter";

interface WildlifeImage {
  id: number;
  imageUrl: string;
  species: string;
  uploadedAt: string;
}

interface Friend {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImageUrl?: string;
}

interface Notification {
  id: string;
  type: string;
  fromUserId: string;
  isRead: number;
}

export default function Friends() {
  const { toast } = useToast();

  // Fetch wildlife images
  const { data: wildlifeImages, isLoading: isWildlifeLoading } = useQuery<WildlifeImage[]>({
    queryKey: ['/api/wildlife/images'],
    retry: false,
  });

  // Fetch friends
  const { data: friends, isLoading: isFriendsLoading } = useQuery<Friend[]>({
    queryKey: ['/api/friends'],
    retry: false,
  });

  // Fetch notifications
  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    retry: false,
  });

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-charcoal">HuntAi Community</h1>
              <p className="text-gray-600 mt-1">Dela dina jaktminnen med vänner och community</p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" className="hidden sm:flex">
                <UserPlus className="w-4 h-4 mr-2" />
                Bjud in vänner
              </Button>
              <Link href="/notifications">
                <Button variant="outline" size="icon" className="relative">
                  <Bell className="w-4 h-4" />
                  {notifications?.filter(n => n.isRead === 0).length > 0 && (
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-burnt-orange rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">{notifications.filter(n => n.isRead === 0).length}</span>
                    </div>
                  )}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input 
              placeholder="Sök efter vänner eller jaktminnen..." 
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Photo Wall - Left Side */}
          <div className="lg:col-span-2">
            <div className="masonry-grid columns-2 md:columns-3 gap-4">
              {/* Wildlife photos from database - clean grid approach */}
              {isWildlifeLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="w-full h-48 mb-4 rounded-lg" />
                ))
              ) : wildlifeImages && wildlifeImages.length > 0 ? (
                wildlifeImages.slice(0, 9).map((image, index) => {
                  const photo = {
                    id: image.id,
                    imageUrl: image.imageUrl,
                    userName: ["Erik Andersson", "Anna Lindberg", "Lars Johansson", "Maria Svensson", "Johan Petersson", "Peter Lindström", "Mats Björklund", "Sofia Eriksson", "Andreas Nilsson"][index % 9],
                    message: `${image.species} från en lyckad jakt. Stor glädje över denna fångst!`,
                    species: image.species,
                    location: ["Skåne", "Värmland", "Norrland", "Småland", "Gotland", "Lappland", "Blekinge", "Värmland", "Halland"][index % 9],
                    likes: Math.floor(Math.random() * 20) + 8,
                    comments: Math.floor(Math.random() * 10) + 2,
                    timestamp: new Date(image.uploadedAt).toISOString().split('T')[0],
                    orientation: index % 3 === 0 ? "portrait" : "landscape"
                  };
                  
                  return (
                    <div 
                      key={photo.id}
                      className="relative group cursor-pointer break-inside-avoid mb-4 rounded-lg overflow-hidden hover:shadow-md transition-all duration-300 transform hover:scale-102 hover:z-10"
                    >
                      <img 
                        src={photo.imageUrl}
                        alt={`${photo.userName} - ${photo.species}`}
                        className="w-full h-auto object-cover"
                      />
                      
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-3">
                        <div className="text-white">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-6 h-6 rounded-full bg-hunter flex items-center justify-center text-white font-medium text-xs">
                              {photo.userName?.split(' ').map(name => name[0]).join('').slice(0, 2) || '??'}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-xs truncate">{photo.userName}</p>
                              <p className="text-xs text-gray-300">{photo.timestamp}</p>
                            </div>
                          </div>
                          
                          <p className="text-xs mb-2 line-clamp-2 leading-tight">{photo.message}</p>
                          
                          <div className="flex items-center gap-1 mb-2 flex-wrap">
                            <span className="bg-forest/80 text-white text-xs px-2 py-1 rounded-full font-medium">
                              {photo.species}
                            </span>
                            <span className="bg-white/20 text-white text-xs px-2 py-1 rounded-full">
                              {photo.location}
                            </span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                            <button 
                              className="flex items-center gap-1 text-white hover:text-red-400 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                toast({
                                  title: "Gillad!",
                                  description: `Du gillade ${photo.userName}s inlägg`,
                                });
                              }}
                            >
                              <Heart className="w-3 h-3" />
                              <span className="text-xs">{photo.likes}</span>
                            </button>
                            <button 
                              className="flex items-center gap-1 text-white hover:text-blue-400 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                toast({
                                  title: "Kommentarer",
                                  description: "Kommentarsfunktion kommer snart!",
                                });
                              }}
                            >
                              <MessageSquare className="w-3 h-3" />
                              <span className="text-xs">{photo.comments}</span>
                            </button>
                            <button 
                              className="flex items-center gap-1 text-white hover:text-green-400 transition-colors"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigator.clipboard.writeText(`${photo.userName} - ${photo.species} i ${photo.location}: "${photo.message}"`);
                                toast({
                                  title: "Delat!",
                                  description: "Inlägget har kopierats",
                                });
                              }}
                            >
                              <Share2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="col-span-full text-center py-12">
                  <p className="text-gray-500 text-lg">Inga delade minnen än</p>
                  <p className="text-gray-400 text-sm mt-2">Här kommer delade jaktminnen från dina vänner att visas</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Right Sidebar - Friends List and Search */}
          <div className="space-y-6">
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
                ) : friends && friends.length > 0 ? (
                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {friends.slice(0, 6).map((friend) => {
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
                            <p className="font-medium text-charcoal text-sm truncate">
                              {friend.firstName} {friend.lastName}
                            </p>
                            <p className="text-gray-500 text-xs truncate">{friend.email}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <p className="text-gray-500">Inga vänner än</p>
                    <p className="text-gray-400 text-sm mt-1">Bjud in vänner för att dela jaktminnen</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Activity Feed */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-xl text-charcoal">Senaste aktivitet</CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <div className="space-y-4">
                  <div className="text-center py-6">
                    <p className="text-gray-500">Ingen aktivitet än</p>
                    <p className="text-gray-400 text-sm mt-1">Aktivitet från dina vänner visas här</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}