import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Navigation from "@/components/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, MessageSquare } from "lucide-react";
import forestBackground from "@assets/forest_1749141956319.jpg";

interface Friend {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  profileImageUrl: string;
}

interface Message {
  id: number;
  fromUserId: string;
  toUserId: string;
  message: string;
  createdAt: string;
  isRead: boolean;
  fromUser: Friend;
  toUser: Friend;
}

export default function Messages() {
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [messageText, setMessageText] = useState("");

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

  // Get friends list
  const { data: friends = [], isLoading: friendsLoading } = useQuery({
    queryKey: ["/api/friends"],
    enabled: isAuthenticated,
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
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
    },
  });

  // Get conversation with selected friend
  const { data: messages = [] } = useQuery({
    queryKey: ["/api/messages", selectedFriend?.id],
    enabled: isAuthenticated && !!selectedFriend,
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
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
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (params: { toUserId: string; message: string }) => {
      return await apiRequest("/api/messages", "POST", params);
    },
    onSuccess: () => {
      setMessageText("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages", selectedFriend?.id] });
      toast({
        title: "Meddelande skickat",
        description: "Ditt meddelande har skickats.",
      });
    },
    onError: (error: any) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Fel",
        description: error.message || "Kunde inte skicka meddelandet.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = () => {
    if (!selectedFriend || !messageText.trim()) return;
    
    sendMessageMutation.mutate({
      toUserId: selectedFriend.id,
      message: messageText.trim(),
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sage to-forest bg-fixed bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${forestBackground})` }}>
        <Navigation />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-lg text-white">Laddar...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sage to-forest bg-fixed bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${forestBackground})` }}>
      <Navigation />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-charcoal mb-8 flex items-center">
            <MessageSquare className="mr-3 h-8 w-8" />
            Meddelanden
          </h1>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Friends List */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h2 className="text-xl font-semibold text-charcoal mb-4">Vänner</h2>
                
                {friendsLoading ? (
                  <div className="text-center py-8">
                    <div className="text-gray-500">Laddar vänner...</div>
                  </div>
                ) : friends.length === 0 ? (
                  <div className="text-center py-8">
                    <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-500">Du har inga vänner än.</p>
                    <Button 
                      onClick={() => window.location.href = "/friends"}
                      variant="outline" 
                      className="mt-3"
                    >
                      Hitta vänner
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {friends.map((friend: Friend) => (
                      <button
                        key={friend.id}
                        onClick={() => setSelectedFriend(friend)}
                        className={`w-full p-3 rounded-lg text-left transition-colors ${
                          selectedFriend?.id === friend.id 
                            ? "bg-rust/10 border-l-4 border-rust" 
                            : "hover:bg-gray-50"
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={friend.profileImageUrl} />
                            <AvatarFallback className="bg-rust text-white">
                              {friend.firstName?.[0] || friend.username?.[0] || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-charcoal truncate">
                              {friend.firstName && friend.lastName 
                                ? `${friend.firstName} ${friend.lastName}`
                                : friend.username || friend.email
                              }
                            </p>
                            <p className="text-sm text-gray-500 truncate">
                              @{friend.username}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Chat Area */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-lg flex flex-col h-[600px]">
                {selectedFriend ? (
                  <>
                    {/* Chat Header */}
                    <div className="p-4 border-b border-gray-200">
                      <div className="flex items-center space-x-3">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={selectedFriend.profileImageUrl} />
                          <AvatarFallback className="bg-rust text-white">
                            {selectedFriend.firstName?.[0] || selectedFriend.username?.[0] || "?"}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h3 className="font-semibold text-charcoal">
                            {selectedFriend.firstName && selectedFriend.lastName 
                              ? `${selectedFriend.firstName} ${selectedFriend.lastName}`
                              : selectedFriend.username
                            }
                          </h3>
                          <p className="text-sm text-gray-500">@{selectedFriend.username}</p>
                        </div>
                      </div>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                      {messages.length === 0 ? (
                        <div className="text-center py-8">
                          <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                          <p className="text-gray-500">Inga meddelanden än. Starta en konversation!</p>
                        </div>
                      ) : (
                        messages.map((message: Message) => (
                          <div
                            key={message.id}
                            className={`flex ${message.fromUserId === (user as any)?.id ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                                message.fromUserId === (user as any)?.id
                                  ? "bg-rust text-white"
                                  : "bg-gray-100 text-charcoal"
                              }`}
                            >
                              <p className="text-sm">{message.message}</p>
                              <p className={`text-xs mt-1 ${
                                message.fromUserId === (user as any)?.id ? "text-rust-100" : "text-gray-500"
                              }`}>
                                {new Date(message.createdAt).toLocaleString('sv-SE', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Message Input */}
                    <div className="p-4 border-t border-gray-200">
                      <div className="flex space-x-2">
                        <Input
                          value={messageText}
                          onChange={(e) => setMessageText(e.target.value)}
                          placeholder="Skriv ett meddelande..."
                          onKeyPress={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                            }
                          }}
                          className="flex-1"
                        />
                        <Button
                          onClick={handleSendMessage}
                          disabled={!messageText.trim() || sendMessageMutation.isPending}
                          className="bg-rust hover:bg-rust/90"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                      <MessageSquare className="mx-auto h-16 w-16 text-gray-400 mb-4" />
                      <h3 className="text-lg font-medium text-charcoal mb-2">Välj en vän att chatta med</h3>
                      <p className="text-gray-500">Klicka på en vän till vänster för att starta en konversation.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}