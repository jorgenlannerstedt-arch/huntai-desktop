import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, MessageCircle, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface HuntInteractionsProps {
  huntId: number;
}

interface HuntLike {
  id: number;
  huntId: number;
  userId: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

interface HuntComment {
  id: number;
  huntId: number;
  userId: string;
  comment: string;
  createdAt: string;
  user: {
    id: string;
    username: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

export default function HuntInteractions({ huntId }: HuntInteractionsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");

  // Query for checking if current user liked the hunt
  const { data: likedData } = useQuery<{ isLiked: boolean }>({
    queryKey: [`/api/hunts/${huntId}/liked`],
    enabled: !!user && !!huntId,
  });

  // Query for hunt likes
  const { data: likes = [] } = useQuery<HuntLike[]>({
    queryKey: [`/api/hunts/${huntId}/likes`],
    enabled: !!huntId,
  });

  // Query for hunt comments
  const { data: comments = [] } = useQuery<HuntComment[]>({
    queryKey: [`/api/hunts/${huntId}/comments`],
    enabled: !!huntId,
  });

  // Like/unlike mutation
  const likeMutation = useMutation({
    mutationFn: async () => {
      const endpoint = `/api/hunts/${huntId}/like`;
      if (likedData?.isLiked) {
        return await fetch(endpoint, {
          method: "DELETE",
          credentials: "include",
        });
      } else {
        return await fetch(endpoint, {
          method: "POST",
          credentials: "include",
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${huntId}/liked`] });
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${huntId}/likes`] });
    },
    onError: (error) => {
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
        description: "Misslyckades att uppdatera gillning",
        variant: "destructive",
      });
    },
  });

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async (comment: string) => {
      return await fetch(`/api/hunts/${huntId}/comments`, {
        method: "POST",
        body: JSON.stringify({ comment }),
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
    },
    onSuccess: () => {
      setNewComment("");
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${huntId}/comments`] });
      toast({
        title: "Kommentar tillagd",
        description: "Din kommentar har lagts till",
      });
    },
    onError: (error) => {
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
        description: "Misslyckades att lägga till kommentar",
        variant: "destructive",
      });
    },
  });

  // Delete comment mutation
  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: number) => {
      return await fetch(`/api/hunts/${huntId}/comments/${commentId}`, {
        method: "DELETE",
        credentials: "include",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/hunts/${huntId}/comments`] });
      toast({
        title: "Kommentar borttagen",
        description: "Kommentaren har tagits bort",
      });
    },
    onError: (error) => {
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
        description: "Misslyckades att ta bort kommentar",
        variant: "destructive",
      });
    },
  });

  const handleLike = () => {
    likeMutation.mutate();
  };

  const handleAddComment = () => {
    if (newComment.trim()) {
      addCommentMutation.mutate(newComment.trim());
    }
  };

  const handleDeleteComment = (commentId: number) => {
    deleteCommentMutation.mutate(commentId);
  };

  const getUserDisplayName = (user: any) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user.username || user.email || "Okänd användare";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("sv-SE", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Likes Section */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-lg">Gillningar</h3>
            <Button
              onClick={handleLike}
              disabled={likeMutation.isPending}
              variant={likedData?.isLiked ? "default" : "outline"}
              size="sm"
              className="flex items-center gap-2"
            >
              <Heart
                className={`w-4 h-4 ${
                  likedData?.isLiked ? "fill-current text-red-500" : ""
                }`}
              />
              {likedData?.isLiked ? "Ogilla" : "Gilla"}
            </Button>
          </div>

          {likes.length > 0 ? (
            <div className="space-y-2">
              <p className="text-sm text-gray-600">
                {likes.length} person{likes.length !== 1 ? "er" : ""} gillar detta
              </p>
              <div className="flex flex-wrap gap-2">
                {likes.map((like) => (
                  <div
                    key={like.id}
                    className="flex items-center gap-2 text-sm bg-gray-50 rounded-lg p-2"
                  >
                    {like.user.profileImageUrl && (
                      <img
                        src={like.user.profileImageUrl}
                        alt="Profilbild"
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    )}
                    <span>{getUserDisplayName(like.user)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Inga gillningar än</p>
          )}
        </CardContent>
      </Card>

      {/* Comments Section */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold text-lg mb-4">Kommentarer</h3>

          {/* Add Comment */}
          <div className="space-y-3 mb-6">
            <Textarea
              placeholder="Skriv en kommentar..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="min-h-[80px]"
            />
            <Button
              onClick={handleAddComment}
              disabled={!newComment.trim() || addCommentMutation.isPending}
              size="sm"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Lägg till kommentar
            </Button>
          </div>

          {/* Comments List */}
          {comments.length > 0 ? (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="border-b pb-4 last:border-b-0">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {comment.user.profileImageUrl && (
                        <img
                          src={comment.user.profileImageUrl}
                          alt="Profilbild"
                          className="w-8 h-8 rounded-full object-cover mt-1"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">
                            {getUserDisplayName(comment.user)}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDate(comment.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-gray-700">{comment.comment}</p>
                      </div>
                    </div>
                    {user && user.id === comment.userId && (
                      <Button
                        onClick={() => handleDeleteComment(comment.id)}
                        disabled={deleteCommentMutation.isPending}
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700 ml-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">Inga kommentarer än</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}