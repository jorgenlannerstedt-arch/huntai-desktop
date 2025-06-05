import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Send, MessageCircle, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ChatWindowProps {
  friendId: string;
  friendName: string;
  friendImage?: string;
  onClose: () => void;
}

interface ChatMessage {
  id: number;
  fromUserId: string;
  toUserId: string;
  message: string;
  huntId?: number;
  isRead: boolean;
  createdAt: string;
  fromUser: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
  toUser: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

export default function ChatWindow({ friendId, friendName, friendImage, onClose }: ChatWindowProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversation
  const { data: conversation, isLoading } = useQuery({
    queryKey: ["/api/chat/conversation", friendId],
    queryFn: async () => {
      const response = await fetch(`/api/chat/conversation/${friendId}?t=${Date.now()}`, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      if (!response.ok) {
        throw new Error('Failed to fetch conversation');
      }
      const data = await response.json();

      return data;
    },
    refetchInterval: 500, // Very frequent polling for immediate updates
    staleTime: 0, // Always consider data stale to ensure fresh fetches
    gcTime: 0, // Don't cache at all (React Query v5)
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      const response = await fetch("/api/chat/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache"
        },
        body: JSON.stringify({
          toUserId: friendId,
          message: messageText,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to send message');
      }
      return await response.json();
    },
    onSuccess: (data) => {
      setMessage("");
      // Force cache invalidation and immediate refetch
      queryClient.removeQueries({ queryKey: ["/api/chat/conversation", friendId] });
      queryClient.refetchQueries({ queryKey: ["/api/chat/conversation", friendId] });
    },
    onError: (error) => {
      console.error('Chat send error:', error);
      toast({
        title: "Fel",
        description: "Kunde inte skicka meddelandet.",
        variant: "destructive",
      });
    },
  });

  // Mark messages as read
  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/chat/mark-read/${friendId}`, {
        method: "PATCH",
      });
      return await response.json();
    },
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation]);

  // Mark messages as read when opening chat
  useEffect(() => {
    if (conversation && Array.isArray(conversation) && conversation.length > 0) {
      markAsReadMutation.mutate();
    }
  }, [conversation]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const formatMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return "nu";
    if (diffInMinutes < 60) return `${diffInMinutes}m`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h`;
    return date.toLocaleDateString("sv-SE");
  };

  return (
    <Card className="w-80 h-[32rem] flex flex-col shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 flex-shrink-0">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Avatar className="h-8 w-8">
            <AvatarImage src={friendImage} alt={friendName} />
            <AvatarFallback className="text-xs">
              {friendName[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span>{friendName}</span>
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-4 min-h-0">
        {/* Messages container */}
        <div className="flex-1 overflow-y-auto space-y-2 mb-4">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-rust"></div>
            </div>
          ) : conversation && Array.isArray(conversation) && conversation.length > 0 ? (
            <div className="space-y-3">
              <div className="text-xs text-gray-400 text-center">
                {conversation.length} meddelanden
              </div>
              {conversation.map((msg: ChatMessage, index) => {
                const isFromMe = msg.fromUserId === (user as any)?.id;
                return (
                  <div
                    key={`msg-${msg.id}-${index}`}
                    className={`flex ${isFromMe ? "justify-end" : "justify-start"} mb-2`}
                  >
                    <div
                      className={`max-w-[75%] rounded-lg px-4 py-3 shadow-sm border ${
                        isFromMe
                          ? "bg-rust text-white border-rust-200"
                          : "bg-gray-100 text-charcoal border-gray-300"
                      }`}
                    >
                      <p className="font-medium text-sm leading-relaxed">{msg.message}</p>
                      <p
                        className={`text-xs mt-2 ${
                          isFromMe ? "text-rust-100" : "text-gray-500"
                        }`}
                      >
                        {formatMessageTime(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-full text-gray-500 text-sm">
              <div className="text-center">
                <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>Inga meddelanden än</p>
                <p className="text-xs">Skriv det första meddelandet!</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Message input */}
        <div className="border-t pt-3 mt-3 flex-shrink-0">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Skriv ett meddelande..."
              className="flex-1 bg-white"
              disabled={sendMessageMutation.isPending}
              autoComplete="off"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!message.trim() || sendMessageMutation.isPending}
              className="bg-rust hover:bg-rust/90 text-white px-3"
            >
              {sendMessageMutation.isPending ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}