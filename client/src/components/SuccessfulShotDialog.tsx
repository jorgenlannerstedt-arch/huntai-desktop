import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Target, CheckCircle, X } from 'lucide-react';
import { useSuccessfulShotNotifications } from '@/hooks/useSuccessfulShotNotifications';

interface SuccessfulShotDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SuccessfulShotDialog({ open, onOpenChange }: SuccessfulShotDialogProps) {
  const { shotDetails, markAsRead, isMarkingAsRead } = useSuccessfulShotNotifications();

  const handleAddToNyttVilt = () => {
    // Navigate to the "Nytt vilt" page
    window.location.href = '/add-hunt';
    
    // Mark notifications as read and close dialog
    markAsRead();
    onOpenChange(false);
  };

  const handleDismiss = () => {
    // Mark notifications as read and close dialog
    markAsRead();
    onOpenChange(false);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      // When dialog is closed by any means, mark as read
      markAsRead();
    }
    onOpenChange(open);
  };

  if (!shotDetails || shotDetails.length === 0) {
    return null;
  }

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const shotTime = new Date(date);
    const diffInMinutes = Math.floor((now.getTime() - shotTime.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return `${diffInMinutes} minuter sedan`;
    } else if (diffInMinutes < 1440) {
      const hours = Math.floor(diffInMinutes / 60);
      return `${hours} timmar sedan`;
    } else {
      const days = Math.floor(diffInMinutes / 1440);
      return `${days} dagar sedan`;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center pb-4">
          <div className="flex items-center justify-center mb-2">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <Target className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <DialogTitle className="text-xl font-semibold text-charcoal">
            Fällt vilt noterat!
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Du rapporterade {shotDetails.length > 1 ? `${shotDetails.length} lyckade skott` : 'ett lyckat skott'} från mobilen.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {shotDetails.map((shot: any, index: number) => (
            <div key={shot.notificationId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <div>
                  <div className="font-medium text-sm text-charcoal">
                    {shot.species?.includes('på ') ? shot.species.split('på ')[1] : 'Okänt vilt'}
                  </div>
                  <div className="text-xs text-gray-500">
                    {formatTimeAgo(shot.createdAt)}
                  </div>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                Skott #{index + 1}
              </Badge>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 pt-4">
          <Button 
            onClick={handleAddToNyttVilt}
            className="w-full bg-forest hover:bg-forest/90 text-white"
            disabled={isMarkingAsRead}
          >
            <Target className="w-4 h-4 mr-2" />
            Lägg till som Jaktminne
          </Button>
          
          <Button 
            variant="outline" 
            onClick={handleDismiss}
            className="w-full"
            disabled={isMarkingAsRead}
          >
            <X className="w-4 h-4 mr-2" />
            Avfärda notifiering
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}