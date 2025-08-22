import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface ShotDetail {
  notificationId: number;
  species: string;
  createdAt: string;
  huntId: number | null;
}

export function useSuccessfulShotNotifications() {
  const queryClient = useQueryClient();

  // Get unread count
  const { data: unreadCount = 0 } = useQuery<number>({
    queryKey: ["/api/successful-shots/unread-count"],
    refetchInterval: 10000, // Check every 10 seconds
    retry: false,
    enabled: true,
  });

  // Get shot details for dialog
  const { data: shotDetails = [] } = useQuery<ShotDetail[]>({
    queryKey: ["/api/successful-shots/details"],
    retry: false,
    enabled: unreadCount > 0,
  });

  // Mark as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/successful-shots/mark-read", "POST");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/successful-shots/unread-count"] });
      queryClient.invalidateQueries({ queryKey: ["/api/successful-shots/details"] });
    }
  });

  return {
    unreadCount,
    shotDetails,
    markAsRead: markAsReadMutation.mutate,
    isMarkingAsRead: markAsReadMutation.isPending
  };
}