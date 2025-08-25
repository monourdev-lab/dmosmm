'use client';

import { useState } from 'react';
import { User } from 'lucide-react';
import { generateUserAvatar, AVATAR_STYLES, type AvatarConfig } from '@/lib/avatar';

interface AvatarProps {
  src?: string | null;
  name?: string;
  email?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  className?: string;
  fallbackClassName?: string;
  style?: 'initials' | 'geometric' | 'gradient';
  onClick?: () => void;
  showFallback?: boolean;
  title?: string;
}

const sizeMap = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80
};

export default function Avatar({
  src,
  name = '',
  email = '',
  size = 'md',
  className = '',
  fallbackClassName = '',
  style = 'gradient',
  onClick,
  showFallback = true,
  title
}: AvatarProps) {
  const [imageError, setImageError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const actualSize = typeof size === 'number' ? size : sizeMap[size];
  const avatarConfig: AvatarConfig = {
    ...AVATAR_STYLES[style],
    size: actualSize,
    fontSize: Math.round(actualSize * 0.4)
  };

  // Generate fallback avatar if no src or error
  const fallbackAvatar = generateUserAvatar(name, email, avatarConfig);

  const handleImageLoad = () => {
    setIsLoading(false);
    setImageError(false);
  };

  const handleImageError = () => {
    setIsLoading(false);
    setImageError(true);
  };

  const baseClasses = `
    relative inline-flex items-center justify-center 
    bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300
    overflow-hidden transition-all duration-200
  `.replace(/\s+/g, ' ').trim();

  const sizeClasses = typeof size === 'number' 
    ? `w-[${size}px] h-[${size}px]` 
    : {
        xs: 'w-6 h-6',
        sm: 'w-8 h-8', 
        md: 'w-10 h-10',
        lg: 'w-14 h-14',
        xl: 'w-20 h-20'
      }[size];

  const roundedClasses = 'rounded-full';

  const combinedClasses = `${baseClasses} ${sizeClasses} ${roundedClasses} ${className}`;

  return (
    <div 
      className={combinedClasses}
      onClick={onClick}
      title={title || name || email || 'مستخدم'}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      {src && !imageError ? (
        <>
          {isLoading && showFallback && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-4 h-4 border-2 border-gray-300 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          <img
            src={src}
            alt={name || 'مستخدم'}
            className={`w-full h-full object-cover ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity`}
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        </>
      ) : (
        <>
          {/* Show generated avatar or fallback */}
          {name || email ? (
            <img
              src={fallbackAvatar}
              alt={name || email || 'مستخدم'}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className={`flex items-center justify-center w-full h-full ${fallbackClassName}`}>
              <User 
                size={Math.round(actualSize * 0.5)} 
                className="text-current" 
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

// Avatar group component for showing multiple avatars
interface AvatarGroupProps {
  users: Array<{
    id: string;
    name?: string;
    email?: string;
    image?: string | null;
  }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  showMore?: boolean;
}

export function AvatarGroup({
  users,
  max = 5,
  size = 'md',
  className = '',
  showMore = true
}: AvatarGroupProps) {
  const visibleUsers = users.slice(0, max);
  const remainingCount = users.length - max;

  const sizeClasses = {
    xs: 'w-6 h-6 -mr-1',
    sm: 'w-8 h-8 -mr-2',
    md: 'w-10 h-10 -mr-2',
    lg: 'w-12 h-12 -mr-3'
  }[size];

  return (
    <div className={`flex items-center ${className}`}>
      {visibleUsers.map((user, index) => (
        <div
          key={user.id}
          className={`${sizeClasses} border-2 border-white dark:border-gray-800 rounded-full`}
          style={{ zIndex: max - index }}
        >
          <Avatar
            src={user.image}
            name={user.name}
            email={user.email}
            size={size}
            className="border-0"
          />
        </div>
      ))}
      
      {showMore && remainingCount > 0 && (
        <div
          className={`${sizeClasses} border-2 border-white dark:border-gray-800 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-xs font-medium text-gray-600 dark:text-gray-300`}
          style={{ zIndex: 0 }}
        >
          +{remainingCount}
        </div>
      )}
    </div>
  );
}
