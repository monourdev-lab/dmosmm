import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isValidUrl(string: string): boolean {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

export function extractDomain(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return domain.replace('www.', '');
  } catch (_) {
    return '';
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getFileTypeFromUrl(url: string): string {
  const extension = url.split('.').pop()?.toLowerCase();
  
  const imageTypes = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
  const vectorTypes = ['svg', 'ai', 'eps', 'pdf'];
  const videoTypes = ['mp4', 'mov', 'avi', 'mkv', 'webm'];
  const audioTypes = ['mp3', 'wav', 'flac', 'aac', 'ogg'];
  
  if (imageTypes.includes(extension || '')) return 'image';
  if (vectorTypes.includes(extension || '')) return 'vector';
  if (videoTypes.includes(extension || '')) return 'video';
  if (audioTypes.includes(extension || '')) return 'audio';
  
  return 'other';
}

export function detectProvider(url: string): string {
  const domain = extractDomain(url);
  
  const providers: Record<string, string> = {
    'shutterstock.com': 'Shutterstock',
    'gettyimages.com': 'Getty Images',
    'freepik.com': 'Freepik',
    'pexels.com': 'Pexels',
    'unsplash.com': 'Unsplash',
    'pixabay.com': 'Pixabay',
    'depositphotos.com': 'Depositphotos',
    'dreamstime.com': 'Dreamstime',
    'istockphoto.com': 'iStock',
    'adobe.com': 'Adobe Stock',
  };
  
  return providers[domain] || 'Unknown';
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

export function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}
