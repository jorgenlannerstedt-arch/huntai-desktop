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
import type { User, Notification, WildlifeImage } from "@shared/schema";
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

  // Get wildlife images for photo wall
  const { data: wildlifeImages } = useQuery<WildlifeImage[]>({
    queryKey: ["/api/wildlife-images"],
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
              {/* Real wildlife photos from database or fallback SVGs */}
              {(wildlifeImages && wildlifeImages.length > 0 ? 
                // Use real wildlife images if available
                wildlifeImages.slice(0, 9).map((image, index) => ({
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
                }))
                : 
                // Fallback to SVG placeholders if no images uploaded yet
                [
                {
                  id: 1,
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImEiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzM0NDkyMztzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMxOTI2MjE7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNhKSIvPjxwYXRoIGQ9Im0xNzUgMjMwYy0yMCAyNS0yNSA0NS0yMCA3MCA1IDMwIDEwIDQ1IDI1IDU1IDIwIDEwIDM1IDUgNDUgMCAxNS0xMCAyNS0yMCAzMC00MCA1LTI1LTUtNDUtMTUtNjUtMTUtMjAtMzUtMzAtNDUtMzAtMTAgMC0xNSA1LTIwIDEweiIgZmlsbD0iIzIyMSIgLz48ZWxsaXBzZSBjeD0iMjAwIiBjeT0iMTgwIiByeD0iOCIgcnk9IjE1IiBmaWxsPSIjMjIxIiB0cmFuc2Zvcm09InJvdGF0ZSgtMjAgMjAwIDE4MCkiLz48cGF0aCBkPSJtMTg1IDIwNWMwIDEwIDUgMjAgMTAgMjUgNSA1IDE1IDUgMjAgMCA1LTUgNS0xNSA1LTI1IDAtMTAtNS0yMC0xMC0yNS01LTUtMTUtNS0yMCAwLTUgNS01IDE1LTUgMjV6IiBmaWxsPSIjMjIxIiAvPjx0ZXh0IHg9IjUwJSIgeT0iODUlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMzIiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+VmlsZHN2aW48L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImIiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6Izc5NTU0ODtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM0YTMzMjc7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNiKSIvPjxwYXRoIGQ9Im0yNTAgMTcwYy0xNSAwLTMwIDEwLTM1IDI1LTUgMjAgMCE0NiAxNSA1NSAyMCAxMCA0MCA1IDUwIDAgMTAtMTAgMTUtMjUgMTAtNDAtNS0yMC0yNS0zNS00MC00MHoiIGZpbGw9IiMyMjEiIC8+PGVsbGlwc2UgY3g9IjI2MCIgY3k9IjE0MCIgcng9IjQiIHJ5PSI4IiBmaWxsPSIjMjIxIi8+PHBhdGggZD0ibTI0NSAxNTVjMCA1IDMgMTAgOCAxMCA1IDAgOC01IDgtMTAgMC01LTMtMTAtOC0xMC01IDAtOCA1LTggMTB6IiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0yNzAgMTM1Yy01LTEwLTUtMTUgMC0yMCA1LTUgMTUtNSAyMCAwIDUtNSA1IDEwIDAgMjAtMTAgMTAtMTUgMTAtMjAgMHoiIGZpbGw9IiMyMjEiIC8+PHBhdGggZD0ibTI0MiAxMzBjLTUtMTAtNS0xNSAwLTIwIDUtNSAxNS01IDIwIDAgNS01IDUgMTAgMCAyMC0xMCAxMC0xNSAxMC0yMCAweiIgZmlsbD0iIzIyMSIgLz48dGV4dCB4PSI1MCUiIHk9IjgyJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjM2IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPlLDpWRqdXI8L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjUwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImMiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6Izc5NDMzMTtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM0ZTI4MTg7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNjKSIvPjxwYXRoIGQ9Im0xNzAgMTUwYy0yNSA1LTQ1IDE1LTU1IDM1LTEwIDI1LTUgNTAgMTAgNjUgMjAgMjAgNDAgMjUgNjUgMjAgMzAtNSA1NS0yNSA2NS01MCA4LTIwIDUtNDUtNS02NS0xNS0yNS0zNS00MC01NS00NS0xNS01LTI1LTUtMjUgNXoiIGZpbGw9IiMyMjEiIC8+PGVsbGlwc2UgY3g9IjE4NSIgY3k9IjEzMCIgcng9IjYiIHJ5PSIxMiIgZmlsbD0iIzIyMSIgdHJhbnNmb3JtPSJyb3RhdGUoMTUgMTg1IDEzMCkiLz48cGF0aCBkPSJtMTc1IDEzNWM1LTMwIDEwLTQ1IDIwLTUwIDEwLTUgMjUtNSAzNSAwIDEwIDUgMTUgMjAgMjAgNTAgNSA0MCAyIDU1LTUgNjAtMTAgNS0yMCA1LTMwIDAtMTAtNS0xNS0yMC0yMC02MHoiIGZpbGw9IiMyMjEiIC8+PHRleHQgeD0iNTAlIiB5PSI4NyUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIzMiIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIsOEbGc8L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImQiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6Izk5NGUyZjtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM2ODMzMWQ7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNkKSIvPjxwYXRoIGQ9Im0yNzAgMTEwYy0yMCAyMC0yNSA0NS0yMCA2NSA1IDI1IDEwIDQwIDI1IDUwIDIwIDEwIDM1IDUgNDUgMCAxNS0xMCAyNS0yMCAzMC00MCA1LTI1LTUtNDUtMTUtNjAtMTUtMjAtMzUtMzAtNDUtMzAtMTAgMC0xNSA1LTIwIDEweiIgZmlsbD0iIzIyMSIgLz48ZWxsaXBzZSBjeD0iMjk1IiBjeT0iOTAiIHJ4PSI2IiByeT0iMTAiIGZpbGw9IiMyMjEiIC8+PHBhdGggZD0ibTI4NSAxMDBjNS0yNSAxMC0zNSAyMC00MCA1LTUgMTUtNSAyMCAwIDUtNSAxMCAxNSAxNSA0MCA1IDMwIDAgNDAtNSA0NS01IDUtMTUgNS0yMCAwLTEwLTUtMTUtMTUtMzAtNDV6IiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0yOTUgODVjNS0xNSAxMC0yNSAxNS0zMCA1LTUgMTAtMTAgMTUtMTAgNS01IDEwLTUgMTUtNSA1IDAgMTAgMCAxMCA1IDAgMTAtNSAyNS0xMCA0MC01IDE1LTEwIDI1LTE1IDMwLTEwIDUtMjAgMC0yNS01LTUtNS0xMC0yMC01LTI1eiIgZmlsbD0iIzIyMSIgLz48dGV4dCB4PSI1MCUiIHk9IjgwJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjMyIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iS3Jvbmhqb3J0PC90ZXh0Pjwvc3ZnPg==",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQ1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImUiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6I2I0NzQ0NjtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM4MDUyMzI7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNlKSIvPjxwYXRoIGQ9Im0xNzAgMTcwYy0xNSAwLTMwIDEwLTM1IDI1LTUgMjAgMCA0MCAxNSA1NSAyMCAxMCA0MCA1IDUwIDAgMTAtMTAgMTUtMjUgMTAtNDAtNS0yMC0yNS0zNS00MC00MHoiIGZpbGw9IiMyMjEiIC8+PGVsbGlwc2UgY3g9IjE4MCIgY3k9IjE0MCIgcng9IjQiIHJ5PSI4IiBmaWxsPSIjMjIxIi8+PHBhdGggZD0ibTE3NSAxNTVjMCA1IDMgMTAgOCAxMCA1IDAgOC01IDgtMTAgMC01LTMtMTAtOC0xMC01IDAtOCA1LTggMTB6IiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0xOTAgMTM1YzAtMTAtNS0xNSAwLTIwIDEwLTUgMTUtNSAyMCAwIDUtNSAwIDEwLTEwIDIwLTEwIDEwLTEwIDE1LTE1IDAtNS01LTUtMTAtNS0xNXoiIGZpbGw9IiMyMjEiIC8+PHBhdGggZD0ibTE2MiAxMzBjMC0xMC01LTE1IDAtMjAgMTAtNSAxNS01IDIwIDAgNS01IDAgMTAtMTAgMjAtMTAgMTAtMTAgMTUtMTUgMC01LTUtNS0xMC01LTE1eiIgZmlsbD0iIzIyMSIgLz48dGV4dCB4PSI1MCUiIHk9IjgyJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjMyIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iRG92aGpvcnQ8L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImYiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzhjOGM4YztzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM1YTVhNWE7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNmKSIvPjxwYXRoIGQ9Im0yNzAgMTUwYy0yNSAwLTQ1IDEwLTU1IDI1LTEwIDIwLTUgNDUgMTAgNjAgMjAgMTUgNDAgMjAgNjUgMTUgMzAtNSA1NS0yNSA2NS01MCA4LTIwIDUtNDAtNS02MC0xNS0yNS0zNS00MC01NS00NS0xNS01LTIwLTUtMjAgNXoiIGZpbGw9IiMyMjEiIC8+PGVsbGlwc2UgY3g9IjI4NSIgY3k9IjEzMCIgcng9IjUiIHJ5PSI4IiBmaWxsPSIjMjIxIi8+PHBhdGggZD0ibTI4MCA5MGM1LTIwIDEwLTMwIDIwLTM1IDEwLTUgMjAtNSAzMCAwIDEwIDUgMTUgMTUgMjAgMzUgNSAzMCAwIDQwLTUgNDUtMTAgNS0yMCA1LTMwIDAtMTAtNS0xNS0xNS0yMC0zMC01LTI1LTUtNDAtMTUtNDV6IiBmaWxsPSIjMjIxIiAvPjx0ZXh0IHg9IjUwJSIgeT0iODIlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMzYiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+UmVuPC90ZXh0Pjwvc3ZnPg==",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjU1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImciIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzJkNDAxYjtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiMxOTI2MjE7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNnKSIvPjxwYXRoIGQ9Im0xNjUgMjUwYy0yNSAzMC0yNSA1MC0yMCA3NSA1IDMwIDEwIDUwIDI1IDYwIDIwIDEwIDM4IDUgNDggMCAxNS0xMCAyNS0yMCAzMC00MCA1LTMwLTUtNTAtMTUtNzAtMTUtMjAtMzgtMzAtNDgtMzAtMTAgMC0xNSA1LTIwIDVaIiBmaWxsPSIjMjIxIiAvPjxlbGxpcHNlIGN4PSIxOTUiIGN5PSIyMDAiIHJ4PSIxMCIgcnk9IjE2IiBmaWxsPSIjMjIxIiB0cmFuc2Zvcm09InJvdGF0ZSgtMTUgMTk1IDIwMCkiLz48cGF0aCBkPSJtMTgwIDIyNWMwIDEyIDUgMjUgMTAgMzAgNSA1IDE1IDUgMjIgMCA1LTUgNS0xOCA1LTMwIDAtMTItNS0yNS0xMC0zMC01LTUtMTUtNS0yMiAwLTUgNS01IDE4LTUgMzB6IiBmaWxsPSIjMjIxIiAvPjx0ZXh0IHg9IjUwJSIgeT0iODglIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMzIiIGZpbGw9IndoaXRlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+VmlsZHN2aW48L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImgiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6Izc5NDMzNTtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM0ZTI4MWE7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNoKSIvPjxwYXRoIGQ9Im0yNTAgMTQwYy0zMCA1LTUwIDE1LTYwIDQwLTEwIDMwLTUgNTUgMTUgNzUgMjUgMjUgNDUgMzAgNzUgMjUgMzUtNSA2NS0zMCA3NS02MCA5LTI1IDUtNTAtMTAtNzUtMjAtMzAtNDUtNDUtNjUtNTAtMjAtNS0yNS01LTMwIDV6IiBmaWxsPSIjMjIxIiAvPjxlbGxpcHNlIGN4PSIyNzAiIGN5PSIxMjAiIHJ4PSI4IiByeT0iMTQiIGZpbGw9IiMyMjEiIHRyYW5zZm9ybT0icm90YXRlKDIwIDI3MCAxMjApIi8+PHBhdGggZD0ibTI2MCA5MGM1LTM1IDEwLTUwIDI1LTU1IDEwLTUgMzAtNSA0MCAwIDEwIDUgMTUgMjAgMjAgNTUgNSA0NSAyIDYwLTUgNjUtMTAgNS0yNSA1LTM1IDAtMTAtNS0xNS0yMC0yNS02NS01LTMwLTUtNDUtMjAtNTB6IiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0yOTAgOTBjNS0zNSAxMC01MCAyNS01NSAxMC01IDMwLTUgNDAgMCAxMCA1IDE1IDIwIDIwIDU1IDUgNDUgMiA2MC01IDY1LTEwIDUtMjUgNS0zNSAwLTEwLTUtMTUtMjAtMjUtNjUtNS0zMC01LTQ1LTIwLTUweiIgZmlsbD0iIzIyMSIgLz48dGV4dCB4PSI1MCUiIHk9IjgzJSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjMyIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iw4RsZzwvdGV4dD48L3N2Zz4=",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjUwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImkiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzgzNjM0ODtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM1MjQyMzI7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNpKSIvPjxwYXRoIGQ9Im0xODAgMjAwYy0yMCAwLTM1IDEwLTQwIDMwLTUgMjUgMCA1MCAyMCA2NSAyNSAxNSA0NSA1IDU1IDAgMTUtMTAgMjAtMzAgMTUtNTAtNS0yNS0zMC00MC00NS00NXoiIGZpbGw9IiMyMjEiIC8+PGVsbGlwc2UgY3g9IjE5NSIgY3k9IjE3MCIgcng9IjUiIHJ5PSIxMCIgZmlsbD0iIzIyMSIvPjxwYXRoIGQ9Im0xOTAgMTg1YzAgNSAzIDEwIDggMTAgNSAwIDgtNSA4LTEwIDAtNS0zLTEwLTgtMTAtNSAwLTggNS04IDEweiIgZmlsbD0iIzIyMSIgLz48cGF0aCBkPSJtMjA1IDE2NWMwLTEyLTUtMTggMC0yMyAxMC01IDE4LTUgMjMgMCA1LTUgMCAxMC0xMCAyMy0xMCAxMy0xMCAxOC0xOCA1LTUtNS01LTEwLTUtMTVaIiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0xNzcgMTYwYzAtMTItNS0xOCAwLTIzIDEwLTUgMTgtNSAyMyAwIDUtNSAwIDEwLTEwIDIzLTEwIDEzLTEwIDE4LTE4IDUtNS01LTUtMTAtNS0xNVoiIGZpbGw9IiMyMjEiIC8+PHRleHQgeD0iNTAlIiB5PSI4NSUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIzMiIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIlLDpWRqdXI8L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImoiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzgyNTUzNjtzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM1ZTMzMjI7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNqKSIvPjxwYXRoIGQ9Im0yOTAgMTEwYy0yMCAyNS0yNSA0NS0yMCA2NSA1IDI1IDEwIDQwIDI1IDUwIDIwIDEwIDM1IDUgNDUgMCAxNS0xMCAyNS0yMCAzMC00MCA1LTI1LTUtNDUtMTUtNjAtMTUtMjAtMzUtMzAtNDUtMzAtMTAgMC0xNSA1LTIwIDEweiIgZmlsbD0iIzIyMSIgLz48ZWxsaXBzZSBjeD0iMzE1IiBjeT0iOTAiIHJ4PSI2IiByeT0iMTAiIGZpbGw9IiMyMjEiIC8+PHBhdGggZD0ibTMwNSAxMDBjNS0yNSAxMC0zNSAyMC00MCA1LTUgMTUtNSAyMCAwIDUtNSAxMCAxNSAxNSA0MCA1IDMwIDAgNDAtNSA0NS01IDUtMTUgNS0yMCAwLTEwLTUtMTUtMTUtMzAtNDV6IiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0zMTUgODVjNS0xNSAxMC0yNSAxNS0zMCA1LTUgMTAtMTAgMTUtMTAgNS01IDEwLTUgMTUtNSA1IDAgMTAgMCAxMCA1IDAgMTAtNSAyNS0xMCA0MC01IDE1LTEwIDI1LTE1IDMwLTEwIDUtMjAgMC0yNS01LTUtNS0xMC0yMC01LTI1eiIgZmlsbD0iIzIyMSIgLz48cGF0aCBkPSJtMzQwIDg1YzUtMTUgMTAtMjUgMTUtMzAgNS01IDEwLTEwIDE1LTEwIDUtNSAxMC01IDE1LTUgNSAwIDEwIDAgMTAgNSAwIDEwLTUgMjUtMTAgNDAtNSAxNS0xMCAyNS0xNSAzMC0xMCA1LTIwIDAtMjUtNS01LTUtMTAtMjAtNS0yNXoiIGZpbGw9IiMyMjEiIC8+PHRleHQgeD0iNTAlIiB5PSI4MiUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIzMiIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIktSb25oam9ydDwvdGV4dD48L3N2Zz4=",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQ4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImsiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6I2E4NzM1NztzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM3ZjUyMzU7c3RvcC1vcGFjaXR5OjEiIC8+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNrKSIvPjxwYXRoIGQ9Im0xODAgMjAwYy0yMCAwLTM1IDEwLTQwIDMwLTUgMjUgMCA0NSAyMCA2MCAyNSAxNSA0NSA1IDU1IDAgMTUtMTAgMjAtMzAgMTUtNDUtNS0yNS0zMC00MC00NS00NXoiIGZpbGw9IiMyMjEiIC8+PGVsbGlwc2UgY3g9IjE5NSIgY3k9IjE3MCIgcng9IjUiIHJ5PSI4IiBmaWxsPSIjMjIxIi8+PHBhdGggZD0ibTE5MCAzODVjMCA1IDMgMTAgOCAxMCA1IDAgOC01IDgtMTAgMC01LTMtMTAtOC0xMC01IDAtOCA1LTggMTB6IiBmaWxsPSIjMjIxIiAvPjxwYXRoIGQ9Im0yMDUgMTY1YzAtMTAtNS0xNSAwLTIwIDEwLTUgMTUtNSAyMCAwIDUtNSAwIDEwLTEwIDIwLTEwIDEwLTEwIDE1LTE1IDAtNS01LTUtMTAtNS0xNVoiIGZpbGw9IiMyMjEiIC8+PHBhdGggZD0ibTE3NyAxNjBjMC0xMC01LTE1IDAtMjAgMTAtNSAxNS01IDIwIDAgNS01IDAgMTAtMTAgMjAtMTAgMTAtMTAgMTUtMTUgMC01LTUtNS0xMC01LTE1WiIgZmlsbD0iIzIyMSIgLz48dGV4dCB4PSI1MCUiIHk9Ijg4JSIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjMyIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iRG92aGpvcnQ8L3RleHQ+PC9zdmc+",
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
                  imageUrl: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjM4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImwiIGN4PSI1MCUiIGN5PSI1MCUiIHI9IjUwJSI+PHN0b3Agb2Zmc2V0PSIwJSIgc3R5bGU9InN0b3AtY29sb3I6IzljOWM5YztzdG9wLW9wYWNpdHk6MSIgLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0eWxlPSJzdG9wLWNvbG9yOiM2ODY4Njg7c3RvcC1vcGFjaXR5OjEiIC0+PC9yYWRpYWxHcmFkaWVudD48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNsKSIvPjxwYXRoIGQ9Im0yODAgMTQwYy0zMCAwLTUwIDEwLTYwIDMwLTEwIDI1LTUgNTAgMTUgNzAgMjUgMjAgNDUgMjUgNzUgMjAgMzUtNSA2NS0zMCA3NS02MCA5LTI1IDUtNTAtMTAtNzAtMjAtMzAtNDUtNDUtNjUtNTAtMjAtNS0yNS01LTMwIDVaIiBmaWxsPSIjMjIxIiAvPjxlbGxpcHNlIGN4PSIzMDAiIGN5PSIxMjAiIHJ4PSI2IiByeT0iMTAiIGZpbGw9IiMyMjEiLz48cGF0aCBkPSJtMjk1IDg1YzUtMjUgMTAtMzUgMjUtNDAgMTAtNSAyNS01IDM1IDAgMTAgNSAxNSAyMCAyMCA0NSA1IDM1IDAgNTAtNSA1NS0xMCA1LTI1IDUtMzUgMC0xMC01LTE1LTIwLTI1LTQ1LTUtMzAtNS00NS0xNS01MFoiIGZpbGw9IiMyMjEiIC8+PHRleHQgeD0iNTAlIiB5PSI4NiUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIzNiIgZmlsbD0id2hpdGUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIlJlbjwvdGV4dD48L3N2Zz4=",
                  userName: "Lisa Svensson",
                  message: "Renkalv i fjällen. Otrolig naturupplevelse.",
                  species: "Ren",
                  location: "Jämtland",
                  likes: 25,
                  comments: 12,
                  timestamp: "2024-08-09",
                  orientation: "landscape"
                }
              ]).map((photo) => (
                <div 
                  key={photo.id}
                  className="relative group cursor-pointer break-inside-avoid mb-4 rounded-lg overflow-hidden hover:shadow-md transition-all duration-300 transform hover:scale-102 hover:z-10"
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
