// Enhanced Downloads & Files System - TypeScript Types
// This file contains all type definitions for the enhanced system

// =====================================================
// 1. QUEUE SYSTEM TYPES
// =====================================================

export interface DownloadQueue {
  id: string;
  userId: string;
  name: string;
  description?: string;
  priority: QueuePriority;
  status: QueueStatus;
  createdAt: Date;
  updatedAt: Date;
  scheduledFor?: Date;
  isTemplate: boolean;
  templateName?: string;
  settings: QueueSettings;
  metadata: Record<string, any>;
  items?: QueueItem[];
  stats?: QueueStats;
}

export type QueuePriority = 'high' | 'normal' | 'low';
export type QueueStatus = 'pending' | 'processing' | 'paused' | 'completed' | 'error';

export interface QueueItem {
  id: string;
  queueId: string;
  url: string;
  site?: string;
  imageId?: string;
  priority: number;
  status: QueueItemStatus;
  retryCount: number;
  maxRetries: number;
  estimatedCost: number;
  actualCost?: number;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
  processedAt?: Date;
  downloadUrl?: string;
  fileId?: string;
  aiAnalysisId?: string;
  metadata: Record<string, any>;
  aiAnalysis?: AIAnalysis;
  fileInfo?: EnhancedStockInfo;
}

export type QueueItemStatus = 'pending' | 'processing' | 'completed' | 'error' | 'retrying' | 'paused';

export interface QueueSettings {
  autoRetry: boolean;
  maxRetries: number;
  retryDelay: number; // in seconds
  batchSize: number;
  pauseOnError: boolean;
  notifyOnComplete: boolean;
  autoOrganize: boolean;
  defaultCollection?: string;
  costOptimization: boolean;
}

export interface QueueStats {
  totalItems: number;
  completedItems: number;
  failedItems: number;
  processingItems: number;
  totalCost: number;
  estimatedTimeRemaining?: number;
  successRate: number;
}

// =====================================================
// 2. AI ANALYSIS TYPES
// =====================================================

export interface AIAnalysis {
  id: string;
  fileId?: string;
  queueItemId?: string;
  analysisType: 'complete' | 'quick' | 'custom';
  categories: string[];
  tags: string[];
  customTags: string[];
  qualityScore?: number; // 0-10
  colorPalette: string[];
  dominantColors: string[];
  imageType?: ImageType;
  style: string[];
  mood: string[];
  objects: DetectedObject[];
  duplicateHash?: string;
  similarityHash?: string;
  recommendations: string[];
  analysisMetadata: Record<string, any>;
  confidenceScore?: number;
  createdAt: Date;
  updatedAt: Date;
}

export type ImageType = 'photo' | 'vector' | 'illustration' | 'icon' | 'graphic' | 'texture';

export interface DetectedObject {
  name: string;
  confidence: number;
  boundingBox: BoundingBox;
  category?: string;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ColorAnalysis {
  dominantColors: ColorInfo[];
  palette: ColorInfo[];
  averageColor: string;
  colorHarmony: string;
  colorTemperature: 'warm' | 'cool' | 'neutral';
}

export interface ColorInfo {
  hex: string;
  rgb: [number, number, number];
  percentage: number;
  name?: string;
}

// =====================================================
// 3. COLLECTIONS & ORGANIZATION
// =====================================================

export interface Collection {
  id: string;
  userId: string;
  name: string;
  description?: string;
  color: string; // hex color
  icon: string;
  isShared: boolean;
  shareToken?: string;
  parentId?: string;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  metadata: Record<string, any>;
  settings: CollectionSettings;
  files?: EnhancedUserFile[];
  subCollections?: Collection[];
  stats?: CollectionStats;
}

export interface CollectionSettings {
  autoOrganize: boolean;
  organizationRules: OrganizationRule[];
  defaultView: ViewMode;
  sortBy: SortOption;
  sortOrder: 'asc' | 'desc';
  notifyOnAdd: boolean;
}

export interface OrganizationRule {
  condition: string; // e.g., "site === 'shutterstock'"
  action: 'move_to_collection' | 'add_tag' | 'set_priority';
  value: string;
}

export interface CollectionStats {
  fileCount: number;
  totalSize: number;
  averageQuality?: number;
  mostUsedTags: string[];
  costBreakdown: Record<string, number>;
  lastActivity: Date;
}

// =====================================================
// 4. ENHANCED FILE TYPES
// =====================================================

export interface EnhancedUserFile {
  id: string;
  userId: string;
  url: string;
  source: string;
  imageId: string;
  thumbnail?: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  format?: string;
  size?: string;
  cost?: number;
  aiAnalysisId?: string;
  primaryCollectionId?: string;
  customTags: string[];
  enhancedMetadata: FileMetadata;
  fileHash?: string;
  previewGenerated: boolean;
  accessCount: number;
  lastAccessed?: Date;
  qualityScore?: number;
  
  // Joined data
  aiAnalysis?: AIAnalysis;
  primaryCollection?: Collection;
  collections?: Collection[];
}

export interface FileMetadata {
  originalFilename?: string;
  dimensions?: {
    width: number;
    height: number;
  };
  fileSize?: number;
  mimeType?: string;
  exifData?: Record<string, any>;
  colorSpace?: string;
  dpi?: number;
  orientation?: 'landscape' | 'portrait' | 'square';
  aspectRatio?: number;
  downloadedFrom?: {
    site: string;
    originalUrl: string;
    downloadedAt: Date;
  };
  processingInfo?: {
    optimized: boolean;
    compressionRatio?: number;
    thumbnailGenerated: boolean;
  };
}

export interface EnhancedStockInfo {
  title: string;
  source: string;
  image: string;
  ext: string;
  cost: number;
  author?: string;
  description?: string;
  keywords?: string[];
  license?: string;
  dimensions?: {
    width: number;
    height: number;
  };
  fileSize?: string;
  sizeInBytes?: number;
  downloadFormats?: DownloadFormat[];
  similarImages?: string[];
  relatedTags?: string[];
}

export interface DownloadFormat {
  format: string;
  size: string;
  cost: number;
  dimensions?: {
    width: number;
    height: number;
  };
}

// =====================================================
// 5. SEARCH & FILTERING
// =====================================================

export interface SearchQuery {
  term?: string;
  filters: SearchFilters;
  sortBy: SortOption;
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

export interface SearchFilters {
  sites?: string[];
  formats?: string[];
  collections?: string[];
  tags?: string[];
  categories?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  costRange?: {
    min: number;
    max: number;
  };
  qualityRange?: {
    min: number;
    max: number;
  };
  dimensions?: {
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
  };
  orientation?: 'landscape' | 'portrait' | 'square' | 'any';
  imageType?: ImageType[];
  colors?: string[];
  hasAIAnalysis?: boolean;
  isInCollection?: boolean;
}

export type SortOption = 
  | 'created_at' 
  | 'updated_at' 
  | 'last_accessed' 
  | 'access_count' 
  | 'quality_score' 
  | 'cost' 
  | 'name' 
  | 'size' 
  | 'relevance';

export interface SavedSearch {
  id: string;
  userId: string;
  name: string;
  searchQuery: string;
  filters: SearchFilters;
  searchType: 'files' | 'downloads' | 'collections' | 'all';
  isFavorite: boolean;
  usageCount: number;
  createdAt: Date;
  lastUsed?: Date;
}

// =====================================================
// 6. USER PREFERENCES & SETTINGS
// =====================================================

export interface UserPreferences {
  // UI Preferences
  defaultViewMode: ViewMode;
  theme: 'light' | 'dark' | 'auto';
  language: string;
  itemsPerPage: number;
  showPreviewOnHover: boolean;
  enableKeyboardShortcuts: boolean;
  
  // Download Preferences
  maxQueueSize: number;
  autoRetryFailedDownloads: boolean;
  defaultRetryCount: number;
  enableBackgroundDownloads: boolean;
  notifyOnDownloadComplete: boolean;
  
  // AI Preferences
  enableAIAnalysis: boolean;
  autoGenerateTags: boolean;
  duplicateDetectionEnabled: boolean;
  qualityScoringEnabled: boolean;
  contentRecommendationsEnabled: boolean;
  
  // Organization Preferences
  autoCreateCollections: boolean;
  defaultCollectionName: string;
  autoTaggingRules: string[];
  enableSmartFolders: boolean;
  
  // Security Preferences
  enableActivityLogging: boolean;
  sessionTimeout: number; // in minutes
  requireReauthForSensitiveActions: boolean;
  
  // Integration Preferences
  defaultCloudStorage?: string;
  enableWebhooks: boolean;
  webhookUrl?: string;
}

export type ViewMode = 'grid' | 'list' | 'card' | 'masonry' | 'timeline';

// =====================================================
// 7. ANALYTICS & INSIGHTS
// =====================================================

export interface UserActivity {
  id: string;
  userId: string;
  activityType: ActivityType;
  resourceType?: 'file' | 'collection' | 'queue' | 'search';
  resourceId?: string;
  metadata: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

export type ActivityType = 
  | 'download' | 'preview' | 'search' | 'collection_create' | 'collection_add'
  | 'tag_add' | 'file_access' | 'queue_create' | 'queue_process'
  | 'login' | 'logout' | 'settings_change' | 'export';

export interface CostAnalytics {
  id: string;
  userId: string;
  periodStart: Date;
  periodEnd: Date;
  periodType: 'daily' | 'weekly' | 'monthly' | 'yearly';
  site?: string;
  totalDownloads: number;
  totalCost: number;
  averageCost: number;
  costSavings: number;
  createdAt: Date;
}

export interface UsageAnalytics {
  downloads: {
    total: number;
    thisMonth: number;
    trend: 'up' | 'down' | 'stable';
    topSites: Array<{ site: string; count: number; cost: number }>;
  };
  collections: {
    total: number;
    mostUsed: Array<{ name: string; accessCount: number }>;
  };
  costs: {
    total: number;
    thisMonth: number;
    savings: number;
    projectedMonthly: number;
  };
  quality: {
    averageScore: number;
    distribution: Record<string, number>;
  };
}

// =====================================================
// 8. SECURITY & VALIDATION
// =====================================================

export interface SecurityAudit {
  id: string;
  userId?: string;
  eventType: SecurityEventType;
  ipAddress?: string;
  userAgent?: string;
  resource?: string;
  result: 'success' | 'failure' | 'blocked';
  riskLevel: 0 | 1 | 2; // low, medium, high
  metadata: Record<string, any>;
  createdAt: Date;
}

export type SecurityEventType = 
  | 'login' | 'logout' | 'download' | 'access_denied' | 'rate_limit_exceeded'
  | 'suspicious_activity' | 'malicious_file_detected' | 'unauthorized_access';

export interface RateLimit {
  id: string;
  userId?: string;
  ipAddress?: string;
  endpoint: string;
  requestCount: number;
  windowStart: Date;
  windowEnd: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  site?: string;
  imageId?: string;
  estimatedCost?: number;
  metadata?: Record<string, any>;
}

// =====================================================
// 9. EXTERNAL INTEGRATIONS
// =====================================================

export interface CloudStorageConfig {
  provider: 'google_drive' | 'dropbox' | 'onedrive' | 'aws_s3';
  accessToken: string;
  refreshToken?: string;
  folderPath?: string;
  autoUpload: boolean;
  settings: Record<string, any>;
}

export interface DesignToolIntegration {
  tool: 'figma' | 'adobe_creative' | 'canva' | 'sketch';
  apiKey?: string;
  projectId?: string;
  autoImport: boolean;
  settings: Record<string, any>;
}

export interface WebhookConfig {
  id: string;
  userId: string;
  url: string;
  events: WebhookEvent[];
  isActive: boolean;
  secret?: string;
  retryConfig: {
    maxRetries: number;
    retryDelay: number;
  };
}

export type WebhookEvent = 
  | 'download_completed' | 'queue_completed' | 'file_analyzed' 
  | 'collection_created' | 'duplicate_detected';

// =====================================================
// 10. UI COMPONENT TYPES
// =====================================================

export interface PreviewModalProps {
  isOpen: boolean;
  items: QueueItem[];
  totalCost: number;
  userCredits: number;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export interface QueueManagementProps {
  queue: DownloadQueue;
  onUpdateQueue: (queue: DownloadQueue) => Promise<void>;
  onDeleteQueue: (queueId: string) => Promise<void>;
  onProcessQueue: (queueId: string) => Promise<void>;
  onPauseQueue: (queueId: string) => Promise<void>;
}

export interface BulkActionsProps {
  selectedItems: Set<string>;
  totalItems: number;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onBulkAction: (action: BulkAction, items: string[]) => Promise<void>;
  availableActions: BulkAction[];
}

export type BulkAction = 
  | 'download' | 'delete' | 'add_to_collection' | 'remove_from_collection'
  | 'add_tags' | 'remove_tags' | 'set_priority' | 'retry' | 'export';

export interface SmartFiltersProps {
  filters: SearchFilters;
  onFiltersChange: (filters: SearchFilters) => void;
  suggestions: FilterSuggestions;
  savedFilters: SavedSearch[];
}

export interface FilterSuggestions {
  sites: Array<{ name: string; count: number }>;
  tags: Array<{ name: string; count: number }>;
  categories: Array<{ name: string; count: number }>;
  formats: Array<{ name: string; count: number }>;
  collections: Array<{ name: string; count: number }>;
}

// =====================================================
// 11. API RESPONSE TYPES
// =====================================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
    hasNext?: boolean;
    hasPrev?: boolean;
  };
}

export interface QueueProcessingResult {
  queueId: string;
  processed: number;
  successful: number;
  failed: number;
  totalCost: number;
  errors: Array<{
    itemId: string;
    error: string;
  }>;
}

export interface AIAnalysisResult {
  analysis: AIAnalysis;
  suggestions: {
    similarImages: string[];
    relatedTags: string[];
    qualityImprovements: string[];
  };
  duplicates: Array<{
    fileId: string;
    similarity: number;
    thumbnail: string;
  }>;
}

// =====================================================
// 12. BULK OPERATIONS
// =====================================================

export interface BulkOperationConfig {
  operation: BulkOperation;
  items: string[];
  options?: Record<string, any>;
  batchSize?: number;
  parallel?: boolean;
}

export type BulkOperation = 
  | 'analyze_ai' | 'generate_thumbnails' | 'detect_duplicates'
  | 'update_quality_scores' | 'organize_into_collections'
  | 'export_metadata' | 'backup_to_cloud';

export interface BulkOperationResult {
  operation: BulkOperation;
  totalItems: number;
  processedItems: number;
  successfulItems: number;
  failedItems: number;
  errors: Array<{
    itemId: string;
    error: string;
  }>;
  results: Record<string, any>;
}

// =====================================================
// 13. COST OPTIMIZATION
// =====================================================

export interface CostOptimization {
  currentCost: number;
  optimizedCost: number;
  savings: number;
  suggestions: CostSuggestion[];
  alternatives: Alternative[];
}

export interface CostSuggestion {
  type: 'alternative_site' | 'bulk_discount' | 'different_format' | 'similar_free';
  description: string;
  savings: number;
  confidence: number;
  actionRequired?: string;
}

export interface Alternative {
  site: string;
  imageId: string;
  url: string;
  cost: number;
  qualityScore?: number;
  similarity: number;
  thumbnail: string;
}

// =====================================================
// 14. BACKGROUND PROCESSING
// =====================================================

export interface BackgroundJob {
  id: string;
  type: JobType;
  status: JobStatus;
  progress: number; // 0-100
  data: Record<string, any>;
  result?: Record<string, any>;
  error?: string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  retryCount: number;
  maxRetries: number;
}

export type JobType = 
  | 'process_queue' | 'analyze_ai' | 'generate_thumbnails' 
  | 'detect_duplicates' | 'backup_files' | 'send_notification';

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

// =====================================================
// 15. REAL-TIME UPDATES
// =====================================================

export interface RealtimeUpdate {
  type: UpdateType;
  userId: string;
  data: Record<string, any>;
  timestamp: Date;
}

export type UpdateType = 
  | 'queue_progress' | 'download_complete' | 'ai_analysis_complete'
  | 'collection_updated' | 'credit_balance_changed';

// =====================================================
// 16. KEYBOARD SHORTCUTS
// =====================================================

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: string;
  description: string;
  scope: 'global' | 'downloads' | 'files' | 'collections';
}

// =====================================================
// 17. EXPORT & IMPORT
// =====================================================

export interface ExportConfig {
  format: 'json' | 'csv' | 'excel' | 'pdf';
  includeMetadata: boolean;
  includeAIAnalysis: boolean;
  includeThumbnails: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  collections?: string[];
  filters?: SearchFilters;
}

export interface ImportConfig {
  format: 'json' | 'csv' | 'excel' | 'text';
  file: File;
  mapping: Record<string, string>; // column mapping
  options: {
    createCollections: boolean;
    defaultCollection?: string;
    skipDuplicates: boolean;
    validateUrls: boolean;
  };
}

// =====================================================
// 18. TEAM COLLABORATION (Future Phase)
// =====================================================

export interface TeamWorkspace {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  members: TeamMember[];
  settings: WorkspaceSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamMember {
  userId: string;
  role: 'owner' | 'admin' | 'editor' | 'viewer';
  permissions: Permission[];
  joinedAt: Date;
}

export interface Permission {
  resource: 'downloads' | 'files' | 'collections' | 'analytics';
  actions: ('create' | 'read' | 'update' | 'delete')[];
  conditions?: AccessCondition[];
}

export interface AccessCondition {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than';
  value: any;
}

export interface WorkspaceSettings {
  requireApprovalForDownloads: boolean;
  maxDownloadsPerDay: number;
  allowedSites: string[];
  budgetLimit: number;
  budgetPeriod: 'daily' | 'weekly' | 'monthly';
}
