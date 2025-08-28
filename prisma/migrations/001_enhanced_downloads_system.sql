-- Enhanced Downloads & Files System Database Schema
-- Migration: 001_enhanced_downloads_system

-- =====================================================
-- 1. DOWNLOAD QUEUES SYSTEM
-- =====================================================

-- Download Queues Table
CREATE TABLE IF NOT EXISTS download_queues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    priority INTEGER DEFAULT 0, -- 0=normal, 1=high, -1=low
    status VARCHAR(50) DEFAULT 'pending', -- pending, processing, paused, completed, error
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    scheduled_for TIMESTAMP,
    is_template BOOLEAN DEFAULT FALSE,
    template_name VARCHAR(255),
    settings JSONB DEFAULT '{}', -- queue-specific settings
    metadata JSONB DEFAULT '{}' -- additional queue metadata
);

-- Queue Items Table
CREATE TABLE IF NOT EXISTS queue_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    queue_id UUID NOT NULL REFERENCES download_queues(id) ON DELETE CASCADE,
    url TEXT NOT NULL,
    site VARCHAR(100),
    image_id VARCHAR(255),
    priority INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, error, retrying
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    estimated_cost DECIMAL(10,2) DEFAULT 0,
    actual_cost DECIMAL(10,2),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    processed_at TIMESTAMP,
    download_url TEXT,
    file_id UUID REFERENCES user_files(id), -- linked when completed
    ai_analysis_id UUID, -- will reference ai_analysis table
    metadata JSONB DEFAULT '{}' -- item-specific metadata
);

-- =====================================================
-- 2. COLLECTIONS & ORGANIZATION SYSTEM
-- =====================================================

-- Collections Table
CREATE TABLE IF NOT EXISTS collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6', -- hex color code
    icon VARCHAR(50) DEFAULT 'folder', -- icon name
    is_shared BOOLEAN DEFAULT FALSE,
    share_token VARCHAR(255) UNIQUE,
    parent_id UUID REFERENCES collections(id), -- for nested collections
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    settings JSONB DEFAULT '{}' -- auto-organization rules, etc.
);

-- Collection Files Junction Table
CREATE TABLE IF NOT EXISTS collection_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    file_id UUID NOT NULL REFERENCES user_files(id) ON DELETE CASCADE,
    added_at TIMESTAMP DEFAULT NOW(),
    added_by UUID REFERENCES users(id),
    sort_order INTEGER DEFAULT 0,
    UNIQUE(collection_id, file_id)
);

-- =====================================================
-- 3. AI ANALYSIS & INTELLIGENT FEATURES
-- =====================================================

-- AI Analysis Results Table
CREATE TABLE IF NOT EXISTS ai_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    file_id UUID REFERENCES user_files(id) ON DELETE CASCADE,
    queue_item_id UUID REFERENCES queue_items(id),
    analysis_type VARCHAR(50) DEFAULT 'complete', -- complete, quick, custom
    categories JSONB DEFAULT '[]', -- ["business", "nature", "technology"]
    tags JSONB DEFAULT '[]', -- auto-generated tags
    custom_tags JSONB DEFAULT '[]', -- user-added tags
    quality_score DECIMAL(3,2), -- 0.00 to 10.00
    color_palette JSONB DEFAULT '[]', -- dominant colors
    dominant_colors JSONB DEFAULT '[]',
    image_type VARCHAR(50), -- photo, vector, illustration, icon
    style JSONB DEFAULT '[]', -- artistic styles
    mood JSONB DEFAULT '[]', -- emotional tones
    objects JSONB DEFAULT '[]', -- detected objects with confidence
    duplicate_hash VARCHAR(255), -- perceptual hash for duplicate detection
    similarity_hash VARCHAR(255), -- for finding similar images
    recommendations JSONB DEFAULT '[]', -- similar content suggestions
    analysis_metadata JSONB DEFAULT '{}', -- raw analysis data
    confidence_score DECIMAL(3,2), -- overall analysis confidence
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 4. ENHANCED USER FILES SYSTEM
-- =====================================================

-- Add new columns to existing user_files table
DO $$
BEGIN
    -- Add AI analysis reference
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'ai_analysis_id') THEN
        ALTER TABLE user_files ADD COLUMN ai_analysis_id UUID REFERENCES ai_analysis(id);
    END IF;

    -- Add collections reference (primary collection)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'primary_collection_id') THEN
        ALTER TABLE user_files ADD COLUMN primary_collection_id UUID REFERENCES collections(id);
    END IF;

    -- Add custom tags
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'custom_tags') THEN
        ALTER TABLE user_files ADD COLUMN custom_tags JSONB DEFAULT '[]';
    END IF;

    -- Add enhanced metadata
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'enhanced_metadata') THEN
        ALTER TABLE user_files ADD COLUMN enhanced_metadata JSONB DEFAULT '{}';
    END IF;

    -- Add file hash for duplicate detection
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'file_hash') THEN
        ALTER TABLE user_files ADD COLUMN file_hash VARCHAR(255);
    END IF;

    -- Add preview optimization
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'preview_generated') THEN
        ALTER TABLE user_files ADD COLUMN preview_generated BOOLEAN DEFAULT FALSE;
    END IF;

    -- Add usage tracking
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'access_count') THEN
        ALTER TABLE user_files ADD COLUMN access_count INTEGER DEFAULT 0;
    END IF;

    -- Add last accessed timestamp
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'last_accessed') THEN
        ALTER TABLE user_files ADD COLUMN last_accessed TIMESTAMP;
    END IF;

    -- Add quality metrics
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'user_files' AND column_name = 'quality_score') THEN
        ALTER TABLE user_files ADD COLUMN quality_score DECIMAL(3,2);
    END IF;
END $$;

-- =====================================================
-- 5. SEARCH & FILTERING SYSTEM
-- =====================================================

-- Saved Searches Table
CREATE TABLE IF NOT EXISTS saved_searches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    search_query TEXT NOT NULL,
    filters JSONB DEFAULT '{}',
    search_type VARCHAR(50) DEFAULT 'files', -- files, downloads, collections, all
    is_favorite BOOLEAN DEFAULT FALSE,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    last_used TIMESTAMP
);

-- =====================================================
-- 6. USER PREFERENCES & SETTINGS
-- =====================================================

-- User Preferences Table
CREATE TABLE IF NOT EXISTS user_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    preference_key VARCHAR(100) NOT NULL,
    preference_value JSONB NOT NULL,
    category VARCHAR(50) DEFAULT 'general', -- ui, downloads, ai, security, etc.
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_id, preference_key)
);

-- =====================================================
-- 7. ANALYTICS & INSIGHTS
-- =====================================================

-- User Activity Log
CREATE TABLE IF NOT EXISTS user_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    activity_type VARCHAR(100) NOT NULL, -- download, preview, search, collection_create, etc.
    resource_type VARCHAR(50), -- file, collection, queue, etc.
    resource_id UUID,
    metadata JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Cost Analytics Table
CREATE TABLE IF NOT EXISTS cost_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period_start TIMESTAMP NOT NULL,
    period_end TIMESTAMP NOT NULL,
    period_type VARCHAR(20) DEFAULT 'daily', -- daily, weekly, monthly
    site VARCHAR(100),
    total_downloads INTEGER DEFAULT 0,
    total_cost DECIMAL(10,2) DEFAULT 0,
    average_cost DECIMAL(10,2) DEFAULT 0,
    cost_savings DECIMAL(10,2) DEFAULT 0, -- from optimizations
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 8. SECURITY & AUDIT
-- =====================================================

-- Security Audit Log
CREATE TABLE IF NOT EXISTS security_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    event_type VARCHAR(100) NOT NULL, -- login, download, access_denied, etc.
    ip_address INET,
    user_agent TEXT,
    resource VARCHAR(255),
    result VARCHAR(50), -- success, failure, blocked
    risk_level INTEGER DEFAULT 0, -- 0=low, 1=medium, 2=high
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Rate Limiting Table
CREATE TABLE IF NOT EXISTS rate_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    ip_address INET,
    endpoint VARCHAR(255) NOT NULL,
    request_count INTEGER DEFAULT 1,
    window_start TIMESTAMP NOT NULL,
    window_end TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- 9. INDEXES FOR PERFORMANCE
-- =====================================================

-- Queue System Indexes
CREATE INDEX IF NOT EXISTS idx_download_queues_user_id ON download_queues(user_id);
CREATE INDEX IF NOT EXISTS idx_download_queues_status ON download_queues(status);
CREATE INDEX IF NOT EXISTS idx_download_queues_scheduled ON download_queues(scheduled_for) WHERE scheduled_for IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_queue_items_queue_id ON queue_items(queue_id);
CREATE INDEX IF NOT EXISTS idx_queue_items_status ON queue_items(status);
CREATE INDEX IF NOT EXISTS idx_queue_items_priority ON queue_items(priority DESC);

-- Collections Indexes
CREATE INDEX IF NOT EXISTS idx_collections_user_id ON collections(user_id);
CREATE INDEX IF NOT EXISTS idx_collections_parent_id ON collections(parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_collection_files_collection_id ON collection_files(collection_id);
CREATE INDEX IF NOT EXISTS idx_collection_files_file_id ON collection_files(file_id);

-- AI Analysis Indexes
CREATE INDEX IF NOT EXISTS idx_ai_analysis_file_id ON ai_analysis(file_id);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_duplicate_hash ON ai_analysis(duplicate_hash) WHERE duplicate_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ai_analysis_quality_score ON ai_analysis(quality_score DESC) WHERE quality_score IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ai_analysis_categories ON ai_analysis USING GIN(categories);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_tags ON ai_analysis USING GIN(tags);

-- User Files Enhanced Indexes
CREATE INDEX IF NOT EXISTS idx_user_files_ai_analysis ON user_files(ai_analysis_id) WHERE ai_analysis_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_files_primary_collection ON user_files(primary_collection_id) WHERE primary_collection_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_files_custom_tags ON user_files USING GIN(custom_tags) WHERE custom_tags IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_files_quality_score ON user_files(quality_score DESC) WHERE quality_score IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_files_file_hash ON user_files(file_hash) WHERE file_hash IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_files_last_accessed ON user_files(last_accessed DESC) WHERE last_accessed IS NOT NULL;

-- Search & Activity Indexes
CREATE INDEX IF NOT EXISTS idx_saved_searches_user_id ON saved_searches(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_user_id ON user_activity(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_created_at ON user_activity(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_type ON user_activity(activity_type);

-- Security Indexes
CREATE INDEX IF NOT EXISTS idx_security_audit_user_id ON security_audit(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_security_audit_ip ON security_audit(ip_address) WHERE ip_address IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_security_audit_created_at ON security_audit(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rate_limits_user_ip ON rate_limits(user_id, ip_address, endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start, window_end);

-- =====================================================
-- 10. TRIGGERS & FUNCTIONS
-- =====================================================

-- Auto-update timestamps function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply update triggers to relevant tables
CREATE TRIGGER update_download_queues_updated_at BEFORE UPDATE ON download_queues
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_queue_items_updated_at BEFORE UPDATE ON queue_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_collections_updated_at BEFORE UPDATE ON collections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_analysis_updated_at BEFORE UPDATE ON ai_analysis
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update access count and last accessed
CREATE OR REPLACE FUNCTION update_file_access()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE user_files 
    SET access_count = COALESCE(access_count, 0) + 1,
        last_accessed = NOW()
    WHERE id = NEW.resource_id 
    AND NEW.activity_type = 'file_access';
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER track_file_access AFTER INSERT ON user_activity
    FOR EACH ROW EXECUTE FUNCTION update_file_access();

-- =====================================================
-- 11. DEFAULT DATA
-- =====================================================

-- Insert default collections for existing users
INSERT INTO collections (user_id, name, description, color, icon)
SELECT 
    u.id,
    'All Downloads',
    'Default collection for all downloaded files',
    '#3B82F6',
    'download'
FROM users u
WHERE NOT EXISTS (
    SELECT 1 FROM collections c WHERE c.user_id = u.id AND c.name = 'All Downloads'
);

-- Insert default user preferences
INSERT INTO user_preferences (user_id, preference_key, preference_value, category)
SELECT 
    u.id,
    'default_view_mode',
    '"grid"',
    'ui'
FROM users u
WHERE NOT EXISTS (
    SELECT 1 FROM user_preferences p 
    WHERE p.user_id = u.id AND p.preference_key = 'default_view_mode'
);

INSERT INTO user_preferences (user_id, preference_key, preference_value, category)
SELECT 
    u.id,
    'max_queue_size',
    '50',
    'downloads'
FROM users u
WHERE NOT EXISTS (
    SELECT 1 FROM user_preferences p 
    WHERE p.user_id = u.id AND p.preference_key = 'max_queue_size'
);

-- =====================================================
-- 12. VIEWS FOR COMMON QUERIES
-- =====================================================

-- Enhanced files view with AI analysis and collections
CREATE OR REPLACE VIEW enhanced_user_files AS
SELECT 
    uf.*,
    ai.categories as ai_categories,
    ai.tags as ai_tags,
    ai.quality_score as ai_quality_score,
    ai.color_palette as ai_color_palette,
    ai.image_type as ai_image_type,
    c.name as primary_collection_name,
    c.color as primary_collection_color
FROM user_files uf
LEFT JOIN ai_analysis ai ON uf.ai_analysis_id = ai.id
LEFT JOIN collections c ON uf.primary_collection_id = c.id;

-- Queue processing view
CREATE OR REPLACE VIEW queue_processing_status AS
SELECT 
    dq.id as queue_id,
    dq.name as queue_name,
    dq.user_id,
    dq.status as queue_status,
    COUNT(qi.id) as total_items,
    COUNT(CASE WHEN qi.status = 'completed' THEN 1 END) as completed_items,
    COUNT(CASE WHEN qi.status = 'error' THEN 1 END) as failed_items,
    COUNT(CASE WHEN qi.status = 'processing' THEN 1 END) as processing_items,
    SUM(COALESCE(qi.actual_cost, qi.estimated_cost, 0)) as total_cost
FROM download_queues dq
LEFT JOIN queue_items qi ON dq.id = qi.queue_id
GROUP BY dq.id, dq.name, dq.user_id, dq.status;

-- User analytics view
CREATE OR REPLACE VIEW user_download_analytics AS
SELECT 
    u.id as user_id,
    u.email,
    COUNT(DISTINCT uf.id) as total_files,
    COUNT(DISTINCT dq.id) as total_queues,
    COUNT(DISTINCT c.id) as total_collections,
    SUM(COALESCE(qi.actual_cost, 0)) as total_spent,
    AVG(COALESCE(ai.quality_score, 0)) as avg_quality_score,
    MAX(uf.created_at) as last_download,
    COUNT(DISTINCT DATE(uf.created_at)) as active_days
FROM users u
LEFT JOIN user_files uf ON u.id = uf.user_id
LEFT JOIN download_queues dq ON u.id = dq.user_id
LEFT JOIN queue_items qi ON dq.id = qi.queue_id
LEFT JOIN collections c ON u.id = c.user_id AND NOT c.name = 'All Downloads'
LEFT JOIN ai_analysis ai ON uf.ai_analysis_id = ai.id
GROUP BY u.id, u.email;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

COMMENT ON TABLE download_queues IS 'Smart queue system for batch downloads';
COMMENT ON TABLE queue_items IS 'Individual items within download queues';
COMMENT ON TABLE collections IS 'User-created collections for organizing files';
COMMENT ON TABLE ai_analysis IS 'AI-powered analysis results for files';
COMMENT ON TABLE user_preferences IS 'User-specific preferences and settings';
COMMENT ON TABLE user_activity IS 'Comprehensive user activity tracking';
COMMENT ON TABLE cost_analytics IS 'Cost analysis and optimization data';
COMMENT ON TABLE security_audit IS 'Security events and audit trail';

-- Success message
SELECT 'Enhanced Downloads & Files System - Database Schema Migration Complete!' as status;
