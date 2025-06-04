import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Search, UserPlus, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SearchResult {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
}

export default function UserSearch() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [sentRequests, setSentRequests] = useState<Set<string>>(new Set());

  // Search users
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["/api/users/search", searchQuery],
    queryFn: async () => {
      if (searchQuery.length < 2) return [];
      const response = await fetch(`/api/users/search/${searchQuery}`);
      return await response.json();
    },
    enabled: searchQuery.length >= 2,
  });

  // Send friend request mutation
  const sendFriendRequestMutation = useMutation({
    mutationFn: async (addresseeId: string) => {
      const response = await fetch("/api/friends/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ addresseeId }),
      });
      
      if (!response.ok) {
        throw new Error("Failed to send friend request");
      }
      
      return await response.json();
    },
    onSuccess: (_, addresseeId) => {
      toast({
        title: "Vänförfrågan skickad",
        description: "Din vänförfrågan har skickats framgångsrikt.",
      });
      setSentRequests(prev => {
        const newSet = new Set(prev);
        newSet.add(addresseeId);
        return newSet;
      });
      queryClient.invalidateQueries({ queryKey: ["/api/friends"] });
      queryClient.invalidateQueries({ queryKey: ["/api/friend-requests"] });
    },
    onError: () => {
      toast({
        title: "Fel",
        description: "Kunde inte skicka vänförfrågan.",
        variant: "destructive",
      });
    },
  });

  const handleSendRequest = (addresseeId: string) => {
    sendFriendRequestMutation.mutate(addresseeId);
  };

  const getUserDisplayName = (searchUser: SearchResult) => {
    if (searchUser.username) return `@${searchUser.username}`;
    if (searchUser.firstName && searchUser.lastName) {
      return `${searchUser.firstName} ${searchUser.lastName}`;
    }
    return searchUser.email || "Okänd användare";
  };

  const getUserSecondaryInfo = (searchUser: SearchResult) => {
    if (searchUser.username && searchUser.firstName && searchUser.lastName) {
      return `${searchUser.firstName} ${searchUser.lastName}`;
    }
    if (searchUser.username && searchUser.email) {
      return searchUser.email;
    }
    if (!searchUser.username && searchUser.email) {
      return null; // Don't show email twice
    }
    return null;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search className="h-5 w-5" />
          Sök efter jägare
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Sök efter användarnamn, e-post eller namn..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {searchQuery.length >= 2 && (
          <div className="space-y-2">
            {isSearching ? (
              <div className="flex items-center justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-rust"></div>
              </div>
            ) : searchResults && searchResults.length > 0 ? (
              searchResults.map((searchUser: SearchResult) => (
                <div
                  key={searchUser.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage 
                        src={searchUser.profileImageUrl} 
                        alt={getUserDisplayName(searchUser)} 
                      />
                      <AvatarFallback className="text-sm">
                        {searchUser.username?.[0]?.toUpperCase() || 
                         searchUser.firstName?.[0]?.toUpperCase() || 
                         "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-charcoal">
                        {getUserDisplayName(searchUser)}
                      </p>
                      {getUserSecondaryInfo(searchUser) && (
                        <p className="text-sm text-gray-500">
                          {getUserSecondaryInfo(searchUser)}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {sentRequests.has(searchUser.id) ? (
                    <Button variant="outline" size="sm" disabled>
                      <Check className="h-4 w-4 mr-1" />
                      Skickad
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleSendRequest(searchUser.id)}
                      disabled={sendFriendRequestMutation.isPending}
                      size="sm"
                      className="bg-forest hover:bg-hunter"
                    >
                      <UserPlus className="h-4 w-4 mr-1" />
                      Lägg till
                    </Button>
                  )}
                </div>
              ))
            ) : searchQuery.length >= 2 ? (
              <div className="text-center py-4">
                <p className="text-gray-500 text-sm">
                  Inga användare hittades med "{searchQuery}"
                </p>
              </div>
            ) : null}
          </div>
        )}

        {searchQuery.length < 2 && searchQuery.length > 0 && (
          <p className="text-sm text-gray-500 text-center py-2">
            Skriv minst 2 tecken för att söka
          </p>
        )}
      </CardContent>
    </Card>
  );
}