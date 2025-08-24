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
            <div className="masonry-grid columns-2 md:columns-3 gap-4">
              {/* Nordic wildlife photos with mixed orientations */}
              {[
                {
                  id: 1,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImEiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMyZTVkMzY7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMWEzYTIwO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjYSkiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPlZpbGRzdmluPC90ZXh0Pjwvc3ZnPg==",
                  userName: "Erik Andersson",
                  message: "Stor vildsvingalt vid Skåne. Perfekt skott på 80m.",
                  species: "Vildsvin",
                  location: "Skåne",
                  likes: 12,
                  comments: 4,
                  timestamp: "2024-08-20",
                  orientation: "portrait"
                },
                {
                  id: 2,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImIiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM4YjQzMTM7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojNGEyMzBhO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjYikiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPlLDpWRqdXI8L3RleHQ+PC9zdmc+",
                  userName: "Anna Lindberg",
                  message: "Vackert rådjur från årets första jakt i morgonljuset.",
                  species: "Rådjur",
                  location: "Värmland",
                  likes: 8,
                  comments: 2,
                  timestamp: "2024-08-19",
                  orientation: "landscape"
                },
                {
                  id: 3,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjUwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImMiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM2YjQ2MjM7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojNGEzMDE4O3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjYykiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPsOEbGc8L3RleHQ+PC9zdmc+",
                  userName: "Lars Johansson",
                  message: "Magnifik älgtjur från Norrlands skogar efter tre dagars väntan.",
                  species: "Älg",
                  location: "Norrland",
                  likes: 15,
                  comments: 6,
                  timestamp: "2024-08-18",
                  orientation: "portrait"
                },
                {
                  id: 4,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImQiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMyNTYzZWI7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMWU0MGFmO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZCkiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iS3Jvbmhqb3J0PC90ZXh0Pjwvc3ZnPg==",
                  userName: "Maria Svensson",
                  message: "Vacker kronhjort i kvällsljuset. Tacksam för naturen.",
                  species: "Kronhjort",
                  location: "Småland",
                  likes: 9,
                  comments: 3,
                  timestamp: "2024-08-17",
                  orientation: "landscape"
                },
                {
                  id: 5,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQ1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImUiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNkMTAwNDI7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojOWYwMDM2O3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZSkiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iRG92aGpvcnQ8L3RleHQ+PC9zdmc+",
                  userName: "Johan Petersson",
                  message: "Första dovhjorten för säsongen. Gotland levererar!",
                  species: "Dovhjort",
                  location: "Gotland",
                  likes: 11,
                  comments: 5,
                  timestamp: "2024-08-16",
                  orientation: "portrait"
                },
                {
                  id: 6,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImYiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM0YzUxNDY7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMzMzNzMxO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZikiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iUmVuPC90ZXh0Pjwvc3ZnPg==",
                  userName: "Peter Lindström",
                  message: "Morgondimma och perfekt renbock i Lappland.",
                  species: "Ren",
                  location: "Lappland",
                  likes: 14,
                  comments: 7,
                  timestamp: "2024-08-15",
                  orientation: "landscape"
                },
                {
                  id: 7,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjU1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImciIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMyZTVkMzY7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMWEzYTIwO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZykiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjM4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iVmlsZHN2aW48L3RleHQ+PC9zdmc+",
                  userName: "Mats Björklund",
                  message: "Vildsvinsugga med ungar. Spännande jakt i Blekinge.",
                  species: "Vildsvin",
                  location: "Blekinge",
                  likes: 18,
                  comments: 9,
                  timestamp: "2024-08-14",
                  orientation: "portrait"
                },
                {
                  id: 8,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImgiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM2YjQ2MjM7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojNGEzMDE4O3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjaCkiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPsOEbGc8L3RleHQ+PC9zdmc+",
                  userName: "Sofia Eriksson",
                  message: "Älgko med kalv. Fantastisk upplevelse i Värmland.",
                  species: "Älg",
                  location: "Värmland",
                  likes: 22,
                  comments: 11,
                  timestamp: "2024-08-13",
                  orientation: "landscape"
                },
                {
                  id: 9,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjUwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImkiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM4YjQzMTM7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojNGEyMzBhO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjaSkiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjM4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPlLDpWRqdXI8L3RleHQ+PC9zdmc+",
                  userName: "Andreas Nilsson",
                  message: "Råbock i gryningen. Perfekt skott i Halland.",
                  species: "Rådjur",
                  location: "Halland",
                  likes: 13,
                  comments: 4,
                  timestamp: "2024-08-12",
                  orientation: "portrait"
                },
                {
                  id: 10,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImoiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMyNTYzZWI7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMWU0MGFmO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjaikiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjM4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iS3Jvbmhqb3J0PC90ZXh0Pjwvc3ZnPg==",
                  userName: "Emma Johansson",
                  message: "Kronhjortshind i Skånes bokskog. Minnesvärd jakt.",
                  species: "Kronhjort",
                  location: "Skåne",
                  likes: 16,
                  comments: 6,
                  timestamp: "2024-08-11",
                  orientation: "landscape"
                },
                {
                  id: 11,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQ4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImsiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiNkMTAwNDI7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojOWYwMDM2O3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjaykiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjM4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iRG92aGpvcnQ8L3RleHQ+PC9zdmc+",
                  userName: "Carl Andersson",
                  message: "Dovhjortsbock vid solnedgång på Gotland.",
                  species: "Dovhjort",
                  location: "Gotland",
                  likes: 19,
                  comments: 8,
                  timestamp: "2024-08-10",
                  orientation: "portrait"
                },
                {
                  id: 12,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImwiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM0YzUxNDY7c3RvcC1vcGFjaXR5OjEiIC8+PHN0b3Agb2Zmc2V0PSIxMDAlIiBzdHlsZT0ic3RvcC1jb2xvcjojMzMzNzMxO3N0b3Atb3BhY2l0eToxIiAvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjbCkiLz48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iUmVuPC90ZXh0Pjwvc3ZnPg==",
                  userName: "Lisa Svensson",
                  message: "Renkalv i fjällen. Otrolig naturupplevelse.",
                  species: "Ren",
                  location: "Jämtland",
                  likes: 25,
                  comments: 12,
                  timestamp: "2024-08-09",
                  orientation: "landscape"
                }
              ].map((photo) => (
                <div 
                  key={photo.id}
                  className="relative group cursor-pointer break-inside-avoid mb-4 rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                >
                  <img 
                    src={photo.imageUrl}
                    alt={`${photo.userName} - ${photo.species}`}
                    className="w-full h-auto object-cover"
                  />
                  
                  {/* Hover overlay with better responsive design */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-3">
                    <div className="text-white">
                      {/* User info - always visible on hover */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded-full bg-hunter flex items-center justify-center text-white font-medium text-xs">
                          {photo.userName?.split(' ').map(name => name[0]).join('').slice(0, 2) || '??'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-xs truncate">{photo.userName}</p>
                          <p className="text-xs text-gray-300">{photo.timestamp}</p>
                        </div>
                      </div>
                      
                      {/* Message - truncated for smaller images */}
                      <p className="text-xs mb-2 line-clamp-2 leading-tight">{photo.message}</p>
                      
                      {/* Tags */}
                      <div className="flex items-center gap-1 mb-2 flex-wrap">
                        <span className="bg-forest/80 text-white text-xs px-2 py-1 rounded-full font-medium">
                          {photo.species}
                        </span>
                        <span className="bg-white/20 text-white text-xs px-2 py-1 rounded-full">
                          {photo.location}
                        </span>
                      </div>
                      
                      {/* Action buttons - compact design */}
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
              ))}
            </div>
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
