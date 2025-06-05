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
  const [optimisticMessages, setOptimisticMessages] = useState<any[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversation
  const { data: conversation, isLoading, refetch } = useQuery({
    queryKey: ["/api/chat/conversation", friendId],
    queryFn: async () => {
      const response = await fetch(`/api/chat/conversation/${friendId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch conversation');
      }
      const data = await response.json();
      return data;
    },
    refetchInterval: 2000, // Poll every 2 seconds for new messages
    staleTime: 0, // Always consider data stale to ensure fresh fetches
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      const response = await fetch("/api/chat/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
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
    onMutate: async (messageText: string) => {
      // Cancel any outgoing refetches (so they don't overwrite our optimistic update)
      await queryClient.cancelQueries({ queryKey: ["/api/chat/conversation", friendId] });

      // Snapshot the previous value
      const previousConversation = queryClient.getQueryData(["/api/chat/conversation", friendId]);

      // Optimistically update to the new value
      const optimisticMessage = {
        id: Date.now(), // Temporary ID
        fromUserId: user?.id,
        toUserId: friendId,
        message: messageText,
        createdAt: new Date().toISOString(),
        isRead: false,
        fromUser: {
          id: user?.id,
          username: user?.username || '',
          firstName: user?.firstName,
          lastName: user?.lastName,
          profileImageUrl: user?.profileImageUrl
        },
        toUser: {
          id: friendId,
          username: friendName,
          firstName: '',
          lastName: '',
          profileImageUrl: friendImage
        }
      };

      queryClient.setQueryData(["/api/chat/conversation", friendId], (old: any) => {
        return [...(old || []), optimisticMessage];
      });

      // Return a context object with the snapshotted value
      return { previousConversation };
    },
    onSuccess: (data) => {
      setMessage("");
      // Refetch to get the real message with correct ID
      queryClient.invalidateQueries({ queryKey: ["/api/chat/conversation", friendId] });
    },
    onError: (error, variables, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      queryClient.setQueryData(["/api/chat/conversation", friendId], context?.previousConversation);
      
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
            conversation.map((msg: ChatMessage) => {
              const isFromMe = msg.fromUserId === (user as any)?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isFromMe ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                      isFromMe
                        ? "bg-rust text-white"
                        : "bg-gray-100 text-charcoal"
                    }`}
                  >
                    <p>{msg.message}</p>
                    <p
                      className={`text-xs mt-1 ${
                        isFromMe ? "text-rust-100" : "text-gray-500"
                      }`}
                    >
                      {formatMessageTime(msg.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })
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