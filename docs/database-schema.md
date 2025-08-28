# Database Schema Design - Enhanced Downloads System

## Overview
This document outlines the database schema design for the enhanced downloads system, including queue management, AI analysis, collections, user preferences, and comprehensive metadata storage.

## Schema Updates and New Tables

### 1. Queue Management Tables

#### `download_queues`
```sql
CREATE TABLE download_queues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status queue_status DEFAULT 'pending',
  priority queue_priority DEFAULT 'normal',
  total_items INTEGER DEFAULT 0,
  completed_items INTEGER DEFAULT 0,
  failed_items INTEGER DEFAULT 0,
  total_size BIGINT DEFAULT 0,
  downloaded_size BIGINT DEFAULT 0,
  estimated_completion TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  settings JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}'
);

CREATE TYPE queue_status AS ENUM (
  'pending', 'processing', 'completed', 'failed', 
  'paused', 'cancelled', 'retrying'
);

CREATE TYPE queue_priority AS ENUM (
  'low', 'normal', 'high', 'urgent'
);

CREATE INDEX idx_download_queues_user_id ON download_queues(user_id);
CREATE INDEX idx_download_queues_status ON download_queues(status);
CREATE INDEX idx_download_queues_priority ON download_queues(priority);
CREATE INDEX idx_download_queues_created_at ON download_queues(created_at);
```

#### `queue_items`
```sql
CREATE TABLE queue_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id UUID NOT NULL REFERENCES download_queues(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  filename VARCHAR(500),
  file_type VARCHAR(100),
  file_size BIGINT,
  downloaded_size BIGINT DEFAULT 0,
  status item_status DEFAULT 'pending',
  priority queue_priority DEFAULT 'normal',
  progress DECIMAL(5,2) DEFAULT 0.00,
  download_speed BIGINT DEFAULT 0,
  estimated_time INTEGER,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  error_message TEXT,
  source_site VARCHAR(255),
  thumbnail_url TEXT,
  local_path TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  metadata JSONB DEFAULT '{}'
);

CREATE TYPE item_status AS ENUM (
  'pending', 'processing', 'completed', 'failed', 
  'paused', 'cancelled', 'retrying', 'analyzing'
);

CREATE INDEX idx_queue_items_queue_id ON queue_items(queue_id);
CREATE INDEX idx_queue_items_status ON queue_items(status);
CREATE INDEX idx_queue_items_priority ON queue_items(priority);
CREATE INDEX idx_queue_items_url ON queue_items(url);
```

### 2. AI Analysis Tables

#### `ai_analysis_results`
```sql
CREATE TABLE ai_analysis_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_item_id UUID REFERENCES queue_items(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  analysis_status analysis_status DEFAULT 'pending',
  confidence DECIMAL(3,2),
  
  -- Quality Metrics
  quality_score INTEGER,
  technical_quality JSONB DEFAULT '{}',
  
  -- Content Classification
  content_type content_type_enum,
  category VARCHAR(100),
  subcategory VARCHAR(100),
  
  -- Visual Analysis
  subjects JSONB DEFAULT '[]',
  colors JSONB DEFAULT '[]',
  emotions JSONB DEFAULT '[]',
  style JSONB DEFAULT '{}',
  
  -- Business Intelligence
  commercial_value JSONB DEFAULT '{}',
  
  -- SEO Data
  seo_score INTEGER,
  suggested_keywords JSONB DEFAULT '[]',
  suggested_tags JSONB DEFAULT '[]',
  suggested_categories JSONB DEFAULT '[]',
  
  -- Recommendations
  improvements JSONB DEFAULT '[]',
  warnings JSONB DEFAULT '[]',
  
  -- Similar Content
  similar_content JSONB DEFAULT '[]',
  duplicates JSONB DEFAULT '[]',
  
  -- Analysis Metadata
  analysis_time INTEGER,
  model_name VARCHAR(100),
  model_version VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE analysis_status AS ENUM (
  'pending', 'analyzing', 'completed', 'failed', 'skipped'
);

CREATE TYPE content_type_enum AS ENUM (
  'photo', 'illustration', 'vector', 'design', 'artwork', 'video', 'audio', 'document', 'other'
);

CREATE INDEX idx_ai_analysis_queue_item ON ai_analysis_results(queue_item_id);
CREATE INDEX idx_ai_analysis_status ON ai_analysis_results(analysis_status);
CREATE INDEX idx_ai_analysis_content_type ON ai_analysis_results(content_type);
CREATE INDEX idx_ai_analysis_quality ON ai_analysis_results(quality_score);
```

#### `ai_analysis_feedback`
```sql
CREATE TABLE ai_analysis_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_id UUID NOT NULL REFERENCES ai_analysis_results(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  feedback_type feedback_type_enum NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comments TEXT,
  corrections JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE feedback_type_enum AS ENUM (
  'quality_rating', 'category_correction', 'tag_suggestion', 'general_feedback'
);

CREATE INDEX idx_ai_feedback_analysis ON ai_analysis_feedback(analysis_id);
CREATE INDEX idx_ai_feedback_user ON ai_analysis_feedback(user_id);
```

### 3. Collections and Organization Tables

#### `collections`
```sql
CREATE TABLE collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  slug VARCHAR(255) UNIQUE,
  thumbnail_url TEXT,
  visibility collection_visibility DEFAULT 'private',
  item_count INTEGER DEFAULT 0,
  total_size BIGINT DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  settings JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE collection_visibility AS ENUM (
  'private', 'public', 'shared', 'unlisted'
);

CREATE INDEX idx_collections_user_id ON collections(user_id);
CREATE INDEX idx_collections_visibility ON collections(visibility);
CREATE INDEX idx_collections_tags ON collections USING GIN(tags);
CREATE INDEX idx_collections_slug ON collections(slug);
```

#### `collection_items`
```sql
CREATE TABLE collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  queue_item_id UUID REFERENCES queue_items(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  filename VARCHAR(500),
  file_type VARCHAR(100),
  file_size BIGINT,
  thumbnail_url TEXT,
  local_path TEXT,
  sort_order INTEGER DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  custom_metadata JSONB DEFAULT '{}',
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_collection_items_collection ON collection_items(collection_id);
CREATE INDEX idx_collection_items_queue_item ON collection_items(queue_item_id);
CREATE INDEX idx_collection_items_tags ON collection_items USING GIN(tags);
CREATE INDEX idx_collection_items_sort_order ON collection_items(collection_id, sort_order);
```

#### `collection_collaborators`
```sql
CREATE TABLE collection_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role collaborator_role DEFAULT 'viewer',
  permissions JSONB DEFAULT '{}',
  invited_by UUID REFERENCES users(id),
  invited_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  accepted_at TIMESTAMP,
  
  UNIQUE(collection_id, user_id)
);

CREATE TYPE collaborator_role AS ENUM (
  'viewer', 'editor', 'admin'
);

CREATE INDEX idx_collection_collaborators_collection ON collection_collaborators(collection_id);
CREATE INDEX idx_collection_collaborators_user ON collection_collaborators(user_id);
```

### 4. User Preferences and Settings

#### `user_preferences`
```sql
CREATE TABLE user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  
  -- Download Preferences
  default_download_path TEXT,
  max_concurrent_downloads INTEGER DEFAULT 3,
  auto_retry_failed BOOLEAN DEFAULT true,
  max_retry_attempts INTEGER DEFAULT 3,
  preferred_quality VARCHAR(50) DEFAULT 'high',
  
  -- UI Preferences
  theme VARCHAR(20) DEFAULT 'light',
  language VARCHAR(10) DEFAULT 'ar',
  view_mode VARCHAR(20) DEFAULT 'grid',
  items_per_page INTEGER DEFAULT 20,
  show_thumbnails BOOLEAN DEFAULT true,
  enable_animations BOOLEAN DEFAULT true,
  
  -- Notification Preferences
  email_notifications BOOLEAN DEFAULT true,
  push_notifications BOOLEAN DEFAULT true,
  sound_notifications BOOLEAN DEFAULT true,
  notification_types JSONB DEFAULT '{}',
  
  -- AI Preferences
  enable_ai_analysis BOOLEAN DEFAULT true,
  auto_tag_content BOOLEAN DEFAULT true,
  quality_threshold INTEGER DEFAULT 60,
  enable_duplicate_detection BOOLEAN DEFAULT true,
  
  -- Privacy Preferences
  profile_visibility VARCHAR(20) DEFAULT 'private',
  allow_collection_sharing BOOLEAN DEFAULT true,
  data_retention_days INTEGER DEFAULT 365,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_preferences_user_id ON user_preferences(user_id);
```

#### `user_activity_log`
```sql
CREATE TABLE user_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action_type activity_type NOT NULL,
  resource_type VARCHAR(50),
  resource_id UUID,
  details JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE activity_type AS ENUM (
  'login', 'logout', 'download_start', 'download_complete', 'download_failed',
  'queue_create', 'queue_delete', 'collection_create', 'collection_update',
  'collection_delete', 'ai_analysis_start', 'ai_analysis_complete',
  'settings_update', 'profile_update', 'sharing_create', 'sharing_revoke'
);

CREATE INDEX idx_user_activity_user_id ON user_activity_log(user_id);
CREATE INDEX idx_user_activity_action_type ON user_activity_log(action_type);
CREATE INDEX idx_user_activity_created_at ON user_activity_log(created_at);
```

### 5. Enhanced Metadata and Tags

#### `tags`
```sql
CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  category VARCHAR(50),
  color VARCHAR(7), -- Hex color code
  usage_count INTEGER DEFAULT 0,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tags_name ON tags(name);
CREATE INDEX idx_tags_slug ON tags(slug);
CREATE INDEX idx_tags_category ON tags(category);
CREATE INDEX idx_tags_usage_count ON tags(usage_count DESC);
```

#### `file_metadata`
```sql
CREATE TABLE file_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_item_id UUID REFERENCES queue_items(id) ON DELETE CASCADE,
  collection_item_id UUID REFERENCES collection_items(id) ON DELETE CASCADE,
  
  -- Basic Metadata
  title VARCHAR(500),
  description TEXT,
  alt_text TEXT,
  caption TEXT,
  
  -- Technical Metadata
  width INTEGER,
  height INTEGER,
  resolution VARCHAR(20),
  color_space VARCHAR(50),
  file_format VARCHAR(50),
  compression_type VARCHAR(50),
  bit_depth INTEGER,
  
  -- EXIF Data (for images)
  camera_make VARCHAR(100),
  camera_model VARCHAR(100),
  lens_model VARCHAR(100),
  focal_length DECIMAL(6,2),
  aperture DECIMAL(4,2),
  shutter_speed VARCHAR(20),
  iso INTEGER,
  flash_used BOOLEAN,
  
  -- Location Data
  gps_latitude DECIMAL(10,8),
  gps_longitude DECIMAL(11,8),
  location_name VARCHAR(255),
  
  -- Copyright and Licensing
  copyright_holder VARCHAR(255),
  license_type VARCHAR(100),
  license_url TEXT,
  attribution_required BOOLEAN DEFAULT false,
  commercial_use_allowed BOOLEAN DEFAULT false,
  
  -- Custom Fields
  custom_fields JSONB DEFAULT '{}',
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_file_metadata_queue_item ON file_metadata(queue_item_id);
CREATE INDEX idx_file_metadata_collection_item ON file_metadata(collection_item_id);
CREATE INDEX idx_file_metadata_dimensions ON file_metadata(width, height);
```

### 6. System Metrics and Analytics

#### `system_metrics`
```sql
CREATE TABLE system_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_type metric_type_enum NOT NULL,
  metric_name VARCHAR(100) NOT NULL,
  metric_value DECIMAL(15,4) NOT NULL,
  tags JSONB DEFAULT '{}',
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE metric_type_enum AS ENUM (
  'downloads', 'performance', 'usage', 'errors', 'ai_analysis', 'storage'
);

CREATE INDEX idx_system_metrics_type ON system_metrics(metric_type);
CREATE INDEX idx_system_metrics_name ON system_metrics(metric_name);
CREATE INDEX idx_system_metrics_timestamp ON system_metrics(timestamp);
```

#### `error_logs`
```sql
CREATE TABLE error_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  error_type error_type_enum NOT NULL,
  error_code VARCHAR(50),
  error_message TEXT NOT NULL,
  stack_trace TEXT,
  user_id UUID REFERENCES users(id),
  queue_item_id UUID REFERENCES queue_items(id),
  request_url TEXT,
  request_method VARCHAR(10),
  request_headers JSONB,
  request_body TEXT,
  response_status INTEGER,
  ip_address INET,
  user_agent TEXT,
  severity error_severity DEFAULT 'error',
  resolved BOOLEAN DEFAULT false,
  resolved_at TIMESTAMP,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE error_type_enum AS ENUM (
  'download_error', 'ai_analysis_error', 'database_error', 'api_error', 
  'validation_error', 'authentication_error', 'authorization_error', 'system_error'
);

CREATE TYPE error_severity AS ENUM (
  'low', 'medium', 'high', 'critical'
);

CREATE INDEX idx_error_logs_type ON error_logs(error_type);
CREATE INDEX idx_error_logs_severity ON error_logs(severity);
CREATE INDEX idx_error_logs_created_at ON error_logs(created_at);
CREATE INDEX idx_error_logs_resolved ON error_logs(resolved);
```

### 7. Notifications System

#### `notifications`
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type notification_type NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  priority notification_priority DEFAULT 'normal',
  read BOOLEAN DEFAULT false,
  persistent BOOLEAN DEFAULT false,
  auto_close INTEGER, -- seconds
  actions JSONB DEFAULT '[]',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP,
  expires_at TIMESTAMP
);

CREATE TYPE notification_type AS ENUM (
  'download_complete', 'download_failed', 'queue_complete', 'ai_analysis_complete',
  'collection_shared', 'system_update', 'storage_warning', 'account_update'
);

CREATE TYPE notification_priority AS ENUM (
  'low', 'normal', 'high', 'urgent'
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
```

### 8. Background Jobs and Processing

#### `background_jobs`
```sql
CREATE TABLE background_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type job_type_enum NOT NULL,
  job_name VARCHAR(255) NOT NULL,
  status job_status DEFAULT 'pending',
  priority job_priority DEFAULT 'normal',
  payload JSONB NOT NULL,
  result JSONB,
  error_message TEXT,
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  scheduled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TYPE job_type_enum AS ENUM (
  'download_file', 'ai_analysis', 'thumbnail_generation', 'metadata_extraction',
  'duplicate_detection', 'queue_processing', 'cleanup_task', 'export_data',
  'send_notification', 'backup_data'
);

CREATE TYPE job_status AS ENUM (
  'pending', 'processing', 'completed', 'failed', 'cancelled', 'retrying'
);

CREATE TYPE job_priority AS ENUM (
  'low', 'normal', 'high', 'urgent'
);

CREATE INDEX idx_background_jobs_type ON background_jobs(job_type);
CREATE INDEX idx_background_jobs_status ON background_jobs(status);
CREATE INDEX idx_background_jobs_priority ON background_jobs(priority);
CREATE INDEX idx_background_jobs_scheduled_at ON background_jobs(scheduled_at);
```

## Database Functions and Triggers

### 1. Update Timestamps
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply to all tables with updated_at column
CREATE TRIGGER update_download_queues_updated_at BEFORE UPDATE
    ON download_queues FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_queue_items_updated_at BEFORE UPDATE
    ON queue_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_analysis_results_updated_at BEFORE UPDATE
    ON ai_analysis_results FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collections_updated_at BEFORE UPDATE
    ON collections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at BEFORE UPDATE
    ON user_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_file_metadata_updated_at BEFORE UPDATE
    ON file_metadata FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_background_jobs_updated_at BEFORE UPDATE
    ON background_jobs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 2. Queue Statistics Updates
```sql
CREATE OR REPLACE FUNCTION update_queue_statistics()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE download_queues 
        SET total_items = total_items + 1,
            total_size = total_size + COALESCE(NEW.file_size, 0)
        WHERE id = NEW.queue_id;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        -- Update completed/failed counts based on status change
        IF OLD.status != NEW.status THEN
            UPDATE download_queues SET
                completed_items = (
                    SELECT COUNT(*) FROM queue_items 
                    WHERE queue_id = NEW.queue_id AND status = 'completed'
                ),
                failed_items = (
                    SELECT COUNT(*) FROM queue_items 
                    WHERE queue_id = NEW.queue_id AND status = 'failed'
                ),
                downloaded_size = (
                    SELECT COALESCE(SUM(downloaded_size), 0) FROM queue_items 
                    WHERE queue_id = NEW.queue_id
                )
            WHERE id = NEW.queue_id;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE download_queues 
        SET total_items = total_items - 1,
            total_size = total_size - COALESCE(OLD.file_size, 0)
        WHERE id = OLD.queue_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER queue_statistics_trigger
    AFTER INSERT OR UPDATE OR DELETE ON queue_items
    FOR EACH ROW EXECUTE FUNCTION update_queue_statistics();
```

### 3. Collection Statistics Updates
```sql
CREATE OR REPLACE FUNCTION update_collection_statistics()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE collections 
        SET item_count = item_count + 1,
            total_size = total_size + COALESCE(NEW.file_size, 0)
        WHERE id = NEW.collection_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE collections 
        SET item_count = item_count - 1,
            total_size = total_size - COALESCE(OLD.file_size, 0)
        WHERE id = OLD.collection_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER collection_statistics_trigger
    AFTER INSERT OR DELETE ON collection_items
    FOR EACH ROW EXECUTE FUNCTION update_collection_statistics();
```

### 4. Tag Usage Count Updates
```sql
CREATE OR REPLACE FUNCTION update_tag_usage_count()
RETURNS TRIGGER AS $$
DECLARE
    tag_name TEXT;
BEGIN
    IF TG_OP = 'INSERT' AND NEW.tags IS NOT NULL THEN
        FOREACH tag_name IN ARRAY NEW.tags
        LOOP
            INSERT INTO tags (name, slug, usage_count)
            VALUES (tag_name, LOWER(REPLACE(tag_name, ' ', '-')), 1)
            ON CONFLICT (name) DO UPDATE SET usage_count = tags.usage_count + 1;
        END LOOP;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' AND OLD.tags IS DISTINCT FROM NEW.tags THEN
        -- Decrease count for removed tags
        IF OLD.tags IS NOT NULL THEN
            FOREACH tag_name IN ARRAY OLD.tags
            LOOP
                IF NEW.tags IS NULL OR NOT (tag_name = ANY(NEW.tags)) THEN
                    UPDATE tags SET usage_count = usage_count - 1 WHERE name = tag_name;
                END IF;
            END LOOP;
        END IF;
        -- Increase count for new tags
        IF NEW.tags IS NOT NULL THEN
            FOREACH tag_name IN ARRAY NEW.tags
            LOOP
                IF OLD.tags IS NULL OR NOT (tag_name = ANY(OLD.tags)) THEN
                    INSERT INTO tags (name, slug, usage_count)
                    VALUES (tag_name, LOWER(REPLACE(tag_name, ' ', '-')), 1)
                    ON CONFLICT (name) DO UPDATE SET usage_count = tags.usage_count + 1;
                END IF;
            END LOOP;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.tags IS NOT NULL THEN
        FOREACH tag_name IN ARRAY OLD.tags
        LOOP
            UPDATE tags SET usage_count = usage_count - 1 WHERE name = tag_name;
        END LOOP;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tag_usage_count_trigger_collections
    AFTER INSERT OR UPDATE OR DELETE ON collections
    FOR EACH ROW EXECUTE FUNCTION update_tag_usage_count();

CREATE TRIGGER tag_usage_count_trigger_collection_items
    AFTER INSERT OR UPDATE OR DELETE ON collection_items
    FOR EACH ROW EXECUTE FUNCTION update_tag_usage_count();
```

## Views for Common Queries

### 1. Queue Overview View
```sql
CREATE VIEW queue_overview AS
SELECT 
    dq.id,
    dq.user_id,
    dq.name,
    dq.status,
    dq.priority,
    dq.total_items,
    dq.completed_items,
    dq.failed_items,
    dq.total_size,
    dq.downloaded_size,
    CASE 
        WHEN dq.total_size > 0 THEN (dq.downloaded_size * 100.0 / dq.total_size)
        ELSE 0
    END as progress_percentage,
    dq.created_at,
    dq.updated_at,
    COUNT(qi.id) FILTER (WHERE qi.status = 'processing') as processing_items
FROM download_queues dq
LEFT JOIN queue_items qi ON dq.id = qi.queue_id
GROUP BY dq.id;
```

### 2. User Analytics View
```sql
CREATE VIEW user_analytics AS
SELECT 
    u.id as user_id,
    COUNT(DISTINCT dq.id) as total_queues,
    COUNT(DISTINCT qi.id) as total_downloads,
    COUNT(DISTINCT qi.id) FILTER (WHERE qi.status = 'completed') as completed_downloads,
    COUNT(DISTINCT qi.id) FILTER (WHERE qi.status = 'failed') as failed_downloads,
    COALESCE(SUM(qi.file_size) FILTER (WHERE qi.status = 'completed'), 0) as total_downloaded_size,
    COUNT(DISTINCT c.id) as total_collections,
    COUNT(DISTINCT ci.id) as total_collection_items,
    COUNT(DISTINCT aar.id) as total_ai_analyses,
    AVG(aar.quality_score) as avg_quality_score
FROM users u
LEFT JOIN download_queues dq ON u.id = dq.user_id
LEFT JOIN queue_items qi ON dq.id = qi.queue_id
LEFT JOIN collections c ON u.id = c.user_id
LEFT JOIN collection_items ci ON c.id = ci.collection_id
LEFT JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
GROUP BY u.id;
```

### 3. Content Analytics View
```sql
CREATE VIEW content_analytics AS
SELECT 
    aar.content_type,
    aar.category,
    COUNT(*) as total_items,
    AVG(aar.quality_score) as avg_quality,
    AVG((aar.commercial_value->>'marketDemand')::integer) as avg_commercial_value,
    COUNT(*) FILTER (WHERE aar.quality_score >= 80) as high_quality_count,
    COUNT(*) FILTER (WHERE array_length(aar.duplicates, 1) > 0) as duplicate_count,
    COUNT(*) FILTER (WHERE array_length(aar.warnings, 1) > 0) as warning_count
FROM ai_analysis_results aar
WHERE aar.analysis_status = 'completed'
GROUP BY aar.content_type, aar.category;
```

## Security Considerations

### Row Level Security (RLS)
```sql
-- Enable RLS on user-specific tables
ALTER TABLE download_queues ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can only access their own queues" ON download_queues
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can only access their own collections" ON collections
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can only access their own preferences" ON user_preferences
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can only access their own activity" ON user_activity_log
    FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Users can only access their own notifications" ON notifications
    FOR ALL USING (user_id = auth.uid());
```

### Data Encryption
```sql
-- Encrypt sensitive fields
ALTER TABLE file_metadata 
ADD COLUMN encrypted_custom_fields BYTEA;

-- Create function for encryption/decryption
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION encrypt_sensitive_data(data TEXT)
RETURNS BYTEA AS $$
BEGIN
    RETURN pgp_sym_encrypt(data, current_setting('app.encryption_key'));
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## Performance Optimization

### Partitioning for Large Tables
```sql
-- Partition user_activity_log by month
CREATE TABLE user_activity_log_template (
    LIKE user_activity_log INCLUDING ALL
) PARTITION BY RANGE (created_at);

-- Create monthly partitions
CREATE TABLE user_activity_log_y2024m01 PARTITION OF user_activity_log_template
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Auto-create partitions function
CREATE OR REPLACE FUNCTION create_monthly_partition(table_name TEXT, start_date DATE)
RETURNS VOID AS $$
DECLARE
    partition_name TEXT;
    end_date DATE;
BEGIN
    partition_name := table_name || '_y' || EXTRACT(YEAR FROM start_date) || 'm' || LPAD(EXTRACT(MONTH FROM start_date)::TEXT, 2, '0');
    end_date := start_date + INTERVAL '1 month';
    
    EXECUTE format('CREATE TABLE IF NOT EXISTS %I PARTITION OF %I FOR VALUES FROM (%L) TO (%L)',
                   partition_name, table_name, start_date, end_date);
END;
$$ LANGUAGE plpgsql;
```

### Database Maintenance
```sql
-- Cleanup old data function
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS VOID AS $$
BEGIN
    -- Delete old completed queue items (older than 30 days)
    DELETE FROM queue_items 
    WHERE status = 'completed' 
    AND completed_at < CURRENT_TIMESTAMP - INTERVAL '30 days';
    
    -- Delete old activity logs (older than 1 year)
    DELETE FROM user_activity_log 
    WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '1 year';
    
    -- Delete old notifications (older than 90 days)
    DELETE FROM notifications 
    WHERE created_at < CURRENT_TIMESTAMP - INTERVAL '90 days'
    AND read = true;
    
    -- Update statistics
    ANALYZE;
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (requires pg_cron extension)
SELECT cron.schedule('cleanup-old-data', '0 2 * * *', 'SELECT cleanup_old_data();');
```

This comprehensive database schema provides a robust foundation for the enhanced downloads system with proper indexing, relationships, and performance considerations.
