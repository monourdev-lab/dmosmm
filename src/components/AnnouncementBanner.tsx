'use client';

import { useState, useEffect } from 'react';
import { X, AlertCircle, Info, CheckCircle, AlertTriangle } from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'INFO' | 'WARNING' | 'SYSTEM' | 'SUCCESS' | 'ERROR';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  createdAt: string;
  targetRole: string | null;
}

interface AnnouncementBannerProps {
  className?: string;
  maxAnnouncements?: number;
}

export default function AnnouncementBanner({ 
  className = '', 
  maxAnnouncements = 3 
}: AnnouncementBannerProps) {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedAnnouncements, setDismissedAnnouncements] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActiveAnnouncements();
    
    // Refresh announcements every 5 minutes
    const interval = setInterval(fetchActiveAnnouncements, 5 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, []);

  const fetchActiveAnnouncements = async () => {
    try {
      const response = await fetch('/api/announcements/active');
      
      if (response.ok) {
        const result = await response.json();
        if (result.success && Array.isArray(result.data)) {
          // Filter out dismissed announcements and limit the count
          const activeAnnouncements = result.data
            .filter((announcement: Announcement) => 
              !dismissedAnnouncements.includes(announcement.id)
            )
            .slice(0, maxAnnouncements);
          
          setAnnouncements(activeAnnouncements);
        }
      }
    } catch (error) {
      console.error('Error fetching announcements:', error);
    } finally {
      setLoading(false);
    }
  };

  const dismissAnnouncement = (announcementId: string) => {
    setDismissedAnnouncements(prev => [...prev, announcementId]);
    setAnnouncements(prev => prev.filter(announcement => announcement.id !== announcementId));
    
    // Store dismissed announcements in localStorage
    const dismissed = [...dismissedAnnouncements, announcementId];
    localStorage.setItem('dismissedAnnouncements', JSON.stringify(dismissed));
  };

  // Load dismissed announcements from localStorage on mount
  useEffect(() => {
    const dismissed = localStorage.getItem('dismissedAnnouncements');
    if (dismissed) {
      try {
        setDismissedAnnouncements(JSON.parse(dismissed));
      } catch (error) {
        console.error('Error parsing dismissed announcements:', error);
      }
    }
  }, []);

  const getAnnouncementStyle = (type: string, priority: string) => {
    const baseClass = 'border-l-4 p-4 rounded-lg shadow-sm';
    
    switch (type) {
      case 'ERROR':
        return `${baseClass} bg-red-50 border-red-400 text-red-800`;
      case 'WARNING':
        return `${baseClass} bg-yellow-50 border-yellow-400 text-yellow-800`;
      case 'SUCCESS':
        return `${baseClass} bg-green-50 border-green-400 text-green-800`;
      case 'SYSTEM':
        return `${baseClass} bg-blue-50 border-blue-400 text-blue-800`;
      default:
        return `${baseClass} bg-blue-50 border-blue-400 text-blue-800`;
    }
  };

  const getAnnouncementIcon = (type: string) => {
    switch (type) {
      case 'ERROR':
        return <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />;
      case 'WARNING':
        return <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0" />;
      case 'SUCCESS':
        return <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />;
      case 'SYSTEM':
        return <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />;
    }
  };

  if (loading || announcements.length === 0) {
    return null;
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {announcements.map((announcement) => (
        <div
          key={announcement.id}
          className={getAnnouncementStyle(announcement.type, announcement.priority)}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 space-x-reverse">
              {getAnnouncementIcon(announcement.type)}
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold mb-1">
                  {announcement.title}
                </h3>
                <p className="text-sm">
                  {announcement.content}
                </p>
                <p className="text-xs opacity-75 mt-2">
                  {new Date(announcement.createdAt).toLocaleString('ar-SA', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
            </div>
            <button
              onClick={() => dismissAnnouncement(announcement.id)}
              className="text-gray-400 hover:text-gray-600 transition-colors ml-4"
              aria-label="إخفاء الإعلان"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
