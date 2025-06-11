import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';

interface NotificationData {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: number;
  createdAt: string;
  fromUser?: {
    firstName?: string;
    lastName?: string;
    username?: string;
    email?: string;
  };
}

export function useNotifications() {
  const previousNotificationsRef = useRef<NotificationData[]>([]);

  // Request notification permission on first load
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const { data: notifications } = useQuery<NotificationData[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 30000, // Check for new notifications every 30 seconds
    staleTime: 25000, // Consider data fresh for 25 seconds
  });

  // Check for new notifications and show browser notifications
  useEffect(() => {
    if (!notifications || notifications.length === 0) return;

    const previousNotifications = previousNotificationsRef.current;
    
    // Find new unread notifications
    const newNotifications = notifications.filter(notification => {
      const isUnread = notification.isRead === 0;
      const isNew = !previousNotifications.some(prev => prev.id === notification.id);
      return isUnread && isNew;
    });

    // Show browser notifications for new chat messages
    newNotifications.forEach(notification => {
      if (notification.type === 'message' && 'Notification' in window && Notification.permission === 'granted') {
        const senderName = notification.fromUser?.firstName && notification.fromUser?.lastName
          ? `${notification.fromUser.firstName} ${notification.fromUser.lastName}`
          : notification.fromUser?.username || notification.fromUser?.email || 'Okänd användare';

        new Notification(notification.title, {
          body: notification.message,
          icon: '/favicon.ico',
          tag: `message-${notification.id}`, // Prevent duplicate notifications
        });
      }
    });

    // Update the reference
    previousNotificationsRef.current = notifications;
  }, [notifications]);

  return {
    notifications: notifications || [],
    unreadCount: notifications?.filter(n => n.isRead === 0).length || 0,
    messageCount: notifications?.filter(n => n.isRead === 0 && n.type === 'message').length || 0,
    friendRequestCount: notifications?.filter(n => n.isRead === 0 && n.type === 'friend_request').length || 0,
  };
}