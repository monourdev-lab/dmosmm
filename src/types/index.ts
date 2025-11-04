export interface FilePreview {
  id: string;
  url: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  fileType: 'image' | 'vector' | 'video' | 'audio' | 'document' | 'other';
  fileSize?: string;
  dimensions?: string;
  provider: string;
  tags?: string[];
  downloadUrl?: string;
  isAvailable: boolean;
  createdAt: Date;
}

export interface DownloadProvider {
  id: string;
  name: string;
  nameAr: string;
  logo: string;
  baseUrl: string;
  isActive: boolean;
  supportedTypes: FileType[];
}

export interface User {
  id: string;
  email: string;
  name?: string;
  nameAr?: string;
  image?: string;
  credits: number;
  plan: 'free' | 'premium' | 'pro';
  createdAt: Date;
  lastLoginAt: Date;
}

export interface PricingPlan {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  currency: string;
  credits: number;
  features: string[];
  featuresAr: string[];
  isPopular?: boolean;
}

export type FileType = 'image' | 'vector' | 'video' | 'audio' | 'document' | 'other';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface DownloadRequest {
  url: string;
  userId?: string;
  userEmail?: string;
  source: string;
  imageId?: string;
  selectedPlan?: 'credit' | 'monthly';
  subscriptionId?: string;
}
