# External Integrations Architecture

## Overview
This document outlines the architecture for external integrations including cloud storage solutions, design tools, webhooks, browser extensions, team collaboration features, and third-party API integrations.

## 1. Cloud Storage Integration

### 1.1 Multi-Provider Cloud Storage Manager
```typescript
// src/lib/integrations/cloudStorage.ts
interface CloudProvider {
  name: string;
  type: 'aws_s3' | 'google_drive' | 'dropbox' | 'onedrive' | 'box';
  config: CloudProviderConfig;
  client: any;
}

interface CloudProviderConfig {
  apiKey?: string;
  secretKey?: string;
  region?: string;
  bucket?: string;
  refreshToken?: string;
  accessToken?: string;
}

interface CloudFile {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  url: string;
  downloadUrl?: string;
  createdAt: Date;
  modifiedAt: Date;
}

interface CloudUploadResult {
  fileId: string;
  url: string;
  publicUrl?: string;
  metadata: any;
}

export class CloudStorageManager {
  private providers: Map<string, CloudProvider> = new Map();

  async registerProvider(
    userId: string,
    providerType: 'aws_s3' | 'google_drive' | 'dropbox' | 'onedrive' | 'box',
    config: CloudProviderConfig
  ): Promise<void> {
    const providerId = `${userId}_${providerType}`;
    
    const provider: CloudProvider = {
      name: providerType,
      type: providerType,
      config,
      client: await this.createProviderClient(providerType, config)
    };

    // Test connection
    await this.testConnection(provider);

    this.providers.set(providerId, provider);

    // Store provider configuration (encrypted)
    await this.storeProviderConfig(userId, providerType, config);
  }

  private async createProviderClient(
    type: 'aws_s3' | 'google_drive' | 'dropbox' | 'onedrive' | 'box',
    config: CloudProviderConfig
  ): Promise<any> {
    switch (type) {
      case 'aws_s3':
        const { S3Client } = await import('@aws-sdk/client-s3');
        return new S3Client({
          region: config.region || 'us-east-1',
          credentials: {
            accessKeyId: config.apiKey!,
            secretAccessKey: config.secretKey!
          }
        });

      case 'google_drive':
        const { google } = await import('googleapis');
        const auth = new google.auth.OAuth2(
          process.env.GOOGLE_CLIENT_ID,
          process.env.GOOGLE_CLIENT_SECRET,
          process.env.GOOGLE_REDIRECT_URI
        );
        auth.setCredentials({
          access_token: config.accessToken,
          refresh_token: config.refreshToken
        });
        return google.drive({ version: 'v3', auth });

      case 'dropbox':
        const { Dropbox } = await import('dropbox');
        return new Dropbox({
          accessToken: config.accessToken,
          clientId: process.env.DROPBOX_CLIENT_ID,
          clientSecret: process.env.DROPBOX_CLIENT_SECRET
        });

      case 'onedrive':
        const { Client } = await import('@microsoft/microsoft-graph-client');
        return Client.initWithMiddleware({
          authProvider: {
            getAccessToken: async () => config.accessToken!
          }
        });

      case 'box':
        const BoxSDK = await import('box-node-sdk');
        const sdk = new BoxSDK.default({
          clientID: process.env.BOX_CLIENT_ID!,
          clientSecret: process.env.BOX_CLIENT_SECRET!
        });
        return sdk.getBasicClient(config.accessToken!);

      default:
        throw new Error(`Unsupported provider type: ${type}`);
    }
  }

  async uploadFile(
    userId: string,
    providerType: string,
    filePath: string,
    remotePath: string,
    options: {
      makePublic?: boolean;
      folderPath?: string;
      metadata?: any;
    } = {}
  ): Promise<CloudUploadResult> {
    const providerId = `${userId}_${providerType}`;
    const provider = this.providers.get(providerId);
    
    if (!provider) {
      throw new Error(`Provider not configured: ${providerType}`);
    }

    switch (provider.type) {
      case 'aws_s3':
        return await this.uploadToS3(provider, filePath, remotePath, options);
      case 'google_drive':
        return await this.uploadToGoogleDrive(provider, filePath, remotePath, options);
      case 'dropbox':
        return await this.uploadToDropbox(provider, filePath, remotePath, options);
      case 'onedrive':
        return await this.uploadToOneDrive(provider, filePath, remotePath, options);
      case 'box':
        return await this.uploadToBox(provider, filePath, remotePath, options);
      default:
        throw new Error(`Unsupported provider: ${provider.type}`);
    }
  }

  private async uploadToS3(
    provider: CloudProvider,
    filePath: string,
    remotePath: string,
    options: any
  ): Promise<CloudUploadResult> {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const { createReadStream } = await import('fs');
    
    const fileStream = createReadStream(filePath);
    const key = options.folderPath ? `${options.folderPath}/${remotePath}` : remotePath;

    const command = new PutObjectCommand({
      Bucket: provider.config.bucket!,
      Key: key,
      Body: fileStream,
      ContentType: options.metadata?.mimeType,
      Metadata: options.metadata,
      ACL: options.makePublic ? 'public-read' : 'private'
    });

    const result = await provider.client.send(command);
    
    const url = `https://${provider.config.bucket}.s3.${provider.config.region}.amazonaws.com/${key}`;
    const publicUrl = options.makePublic ? url : undefined;

    return {
      fileId: key,
      url,
      publicUrl,
      metadata: result
    };
  }

  private async uploadToGoogleDrive(
    provider: CloudProvider,
    filePath: string,
    remotePath: string,
    options: any
  ): Promise<CloudUploadResult> {
    const { createReadStream } = await import('fs');
    const { stat } = await import('fs/promises');
    
    const fileStats = await stat(filePath);
    const media = {
      mimeType: options.metadata?.mimeType,
      body: createReadStream(filePath)
    };

    const fileMetadata = {
      name: remotePath,
      parents: options.folderPath ? [options.folderPath] : undefined
    };

    const result = await provider.client.files.create({
      resource: fileMetadata,
      media,
      fields: 'id,name,webViewLink,webContentLink'
    });

    // Make public if requested
    if (options.makePublic) {
      await provider.client.permissions.create({
        fileId: result.data.id,
        resource: {
          role: 'reader',
          type: 'anyone'
        }
      });
    }

    return {
      fileId: result.data.id!,
      url: result.data.webViewLink!,
      publicUrl: options.makePublic ? result.data.webContentLink : undefined,
      metadata: result.data
    };
  }

  private async uploadToDropbox(
    provider: CloudProvider,
    filePath: string,
    remotePath: string,
    options: any
  ): Promise<CloudUploadResult> {
    const { createReadStream } = await import('fs');
    const { stat } = await import('fs/promises');
    
    const fileStats = await stat(filePath);
    const fileStream = createReadStream(filePath);
    
    const fullPath = options.folderPath ? `/${options.folderPath}/${remotePath}` : `/${remotePath}`;

    const uploadResult = await provider.client.filesUpload({
      path: fullPath,
      contents: fileStream,
      mode: 'add',
      autorename: true
    });

    let publicUrl;
    if (options.makePublic) {
      const sharedLink = await provider.client.sharingCreateSharedLinkWithSettings({
        path: fullPath,
        settings: {
          requested_visibility: 'public'
        }
      });
      publicUrl = sharedLink.result.url;
    }

    return {
      fileId: uploadResult.result.id,
      url: `https://dropbox.com/home${fullPath}`,
      publicUrl,
      metadata: uploadResult.result
    };
  }

  async syncToCloud(
    userId: string,
    queueItemId: string,
    providers: string[]
  ): Promise<{ [provider: string]: CloudUploadResult }> {
    const queueItem = await this.getQueueItem(queueItemId);
    if (!queueItem?.local_path) {
      throw new Error('File not found locally');
    }

    const results: { [provider: string]: CloudUploadResult } = {};
    
    for (const providerType of providers) {
      try {
        const result = await this.uploadFile(
          userId,
          providerType,
          queueItem.local_path,
          queueItem.filename,
          {
            makePublic: false,
            folderPath: 'DMOSMM_Downloads',
            metadata: {
              mimeType: queueItem.file_type,
              originalUrl: queueItem.url,
              queueItemId: queueItemId
            }
          }
        );
        
        results[providerType] = result;
        
        // Update queue item with cloud URLs
        await this.updateQueueItemCloudUrls(queueItemId, providerType, result);
        
      } catch (error) {
        console.error(`Failed to sync to ${providerType}:`, error);
        results[providerType] = { error: error.message } as any;
      }
    }

    return results;
  }

  private async testConnection(provider: CloudProvider): Promise<void> {
    try {
      switch (provider.type) {
        case 'aws_s3':
          const { HeadBucketCommand } = await import('@aws-sdk/client-s3');
          await provider.client.send(new HeadBucketCommand({
            Bucket: provider.config.bucket!
          }));
          break;

        case 'google_drive':
          await provider.client.about.get({ fields: 'user' });
          break;

        case 'dropbox':
          await provider.client.usersGetCurrentAccount();
          break;

        case 'onedrive':
          await provider.client.api('/me').get();
          break;

        case 'box':
          await provider.client.users.get('me');
          break;
      }
    } catch (error) {
      throw new Error(`Failed to connect to ${provider.type}: ${error.message}`);
    }
  }
}
```

### 1.2 Cloud Storage Sync Service
```typescript
// src/lib/integrations/cloudSync.ts
interface SyncRule {
  id: string;
  userId: string;
  name: string;
  enabled: boolean;
  trigger: SyncTrigger;
  conditions: SyncCondition[];
  actions: SyncAction[];
  providers: string[];
}

interface SyncTrigger {
  type: 'download_complete' | 'queue_complete' | 'manual' | 'scheduled';
  schedule?: string; // cron expression for scheduled syncs
}

interface SyncCondition {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than';
  value: any;
}

interface SyncAction {
  type: 'upload' | 'organize' | 'notify';
  config: any;
}

export class CloudSyncService {
  private cloudManager: CloudStorageManager;
  private activeRules: Map<string, SyncRule> = new Map();

  constructor(cloudManager: CloudStorageManager) {
    this.cloudManager = cloudManager;
    this.loadSyncRules();
  }

  async createSyncRule(rule: Omit<SyncRule, 'id'>): Promise<string> {
    const ruleId = `sync_rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullRule: SyncRule = { ...rule, id: ruleId };

    // Store in database
    await database.query(`
      INSERT INTO sync_rules (
        id, user_id, name, enabled, trigger_config, conditions, actions, providers
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      ruleId,
      rule.userId,
      rule.name,
      rule.enabled,
      JSON.stringify(rule.trigger),
      JSON.stringify(rule.conditions),
      JSON.stringify(rule.actions),
      JSON.stringify(rule.providers)
    ]);

    this.activeRules.set(ruleId, fullRule);

    // Schedule if needed
    if (rule.trigger.type === 'scheduled' && rule.trigger.schedule) {
      await this.scheduleSync(ruleId, rule.trigger.schedule);
    }

    return ruleId;
  }

  async processSyncEvent(
    eventType: string,
    data: any
  ): Promise<void> {
    const relevantRules = Array.from(this.activeRules.values())
      .filter(rule => 
        rule.enabled && 
        rule.trigger.type === eventType &&
        this.evaluateConditions(rule.conditions, data)
      );

    for (const rule of relevantRules) {
      try {
        await this.executeSyncRule(rule, data);
      } catch (error) {
        console.error(`Sync rule execution failed for ${rule.id}:`, error);
        await this.logSyncError(rule.id, error.message);
      }
    }
  }

  private evaluateConditions(conditions: SyncCondition[], data: any): boolean {
    return conditions.every(condition => {
      const fieldValue = this.getNestedValue(data, condition.field);
      
      switch (condition.operator) {
        case 'equals':
          return fieldValue === condition.value;
        case 'contains':
          return String(fieldValue).includes(condition.value);
        case 'greater_than':
          return Number(fieldValue) > Number(condition.value);
        case 'less_than':
          return Number(fieldValue) < Number(condition.value);
        default:
          return false;
      }
    });
  }

  private async executeSyncRule(rule: SyncRule, data: any): Promise<void> {
    for (const action of rule.actions) {
      switch (action.type) {
        case 'upload':
          await this.executeUploadAction(rule, action, data);
          break;
        case 'organize':
          await this.executeOrganizeAction(rule, action, data);
          break;
        case 'notify':
          await this.executeNotifyAction(rule, action, data);
          break;
      }
    }
  }

  private async executeUploadAction(
    rule: SyncRule,
    action: SyncAction,
    data: any
  ): Promise<void> {
    const { queueItemId, filePath, filename } = data;
    
    for (const provider of rule.providers) {
      const folderPath = this.generateFolderPath(action.config.folderTemplate, data);
      
      await this.cloudManager.uploadFile(
        rule.userId,
        provider,
        filePath,
        filename,
        {
          makePublic: action.config.makePublic || false,
          folderPath,
          metadata: {
            syncRuleId: rule.id,
            originalQueueItemId: queueItemId
          }
        }
      );
    }
  }

  private generateFolderPath(template: string, data: any): string {
    const now = new Date();
    const replacements = {
      '{YYYY}': now.getFullYear().toString(),
      '{MM}': (now.getMonth() + 1).toString().padStart(2, '0'),
      '{DD}': now.getDate().toString().padStart(2, '0'),
      '{category}': data.category || 'uncategorized',
      '{quality}': data.qualityScore ? `quality_${Math.floor(data.qualityScore / 10) * 10}` : 'unknown',
      '{fileType}': data.fileType || 'unknown'
    };

    let folderPath = template;
    for (const [placeholder, value] of Object.entries(replacements)) {
      folderPath = folderPath.replace(new RegExp(placeholder, 'g'), value);
    }

    return folderPath;
  }

  async getProviderQuota(userId: string, providerType: string): Promise<{
    used: number;
    total: number;
    available: number;
  }> {
    const providerId = `${userId}_${providerType}`;
    const provider = this.providers.get(providerId);
    
    if (!provider) {
      throw new Error('Provider not configured');
    }

    switch (provider.type) {
      case 'aws_s3':
        // S3 doesn't have quotas by default, return large numbers
        return { used: 0, total: Number.MAX_SAFE_INTEGER, available: Number.MAX_SAFE_INTEGER };

      case 'google_drive':
        const about = await provider.client.about.get({
          fields: 'storageQuota'
        });
        const quota = about.data.storageQuota;
        return {
          used: parseInt(quota.usage || '0'),
          total: parseInt(quota.limit || '0'),
          available: parseInt(quota.limit || '0') - parseInt(quota.usage || '0')
        };

      case 'dropbox':
        const spaceUsage = await provider.client.usersGetSpaceUsage();
        return {
          used: spaceUsage.result.used,
          total: spaceUsage.result.allocation.allocated,
          available: spaceUsage.result.allocation.allocated - spaceUsage.result.used
        };

      default:
        throw new Error(`Quota check not implemented for ${provider.type}`);
    }
  }
}
```

## 2. Design Tools Integration

### 2.1 Design Platform Connectors
```typescript
// src/lib/integrations/designTools.ts
interface DesignToolConfig {
  name: string;
  type: 'figma' | 'sketch' | 'adobe_cc' | 'canva' | 'invision';
  apiKey: string;
  webhook?: string;
  features: string[];
}

interface DesignAsset {
  id: string;
  name: string;
  type: 'component' | 'frame' | 'artboard' | 'image';
  url: string;
  thumbnailUrl?: string;
  lastModified: Date;
  metadata: any;
}

export class DesignToolsIntegration {
  private configurations: Map<string, DesignToolConfig> = new Map();

  async connectFigma(userId: string, accessToken: string): Promise<void> {
    const config: DesignToolConfig = {
      name: 'Figma',
      type: 'figma',
      apiKey: accessToken,
      features: ['import_assets', 'export_frames', 'sync_components']
    };

    // Test connection
    await this.testFigmaConnection(accessToken);

    this.configurations.set(`${userId}_figma`, config);
    await this.storeDesignToolConfig(userId, config);
  }

  private async testFigmaConnection(token: string): Promise<void> {
    const response = await fetch('https://api.figma.com/v1/me', {
      headers: {
        'X-Figma-Token': token
      }
    });

    if (!response.ok) {
      throw new Error('Failed to connect to Figma');
    }
  }

  async importFromFigma(
    userId: string,
    fileId: string,
    nodeIds?: string[]
  ): Promise<DesignAsset[]> {
    const config = this.configurations.get(`${userId}_figma`);
    if (!config) throw new Error('Figma not configured');

    // Get file information
    const fileResponse = await fetch(
      `https://api.figma.com/v1/files/${fileId}${nodeIds ? `?ids=${nodeIds.join(',')}` : ''}`,
      {
        headers: { 'X-Figma-Token': config.apiKey }
      }
    );

    if (!fileResponse.ok) {
      throw new Error('Failed to fetch Figma file');
    }

    const fileData = await fileResponse.json();

    // Get image exports
    const imageResponse = await fetch(
      `https://api.figma.com/v1/images/${fileId}?format=png&scale=2${nodeIds ? `&ids=${nodeIds.join(',')}` : ''}`,
      {
        headers: { 'X-Figma-Token': config.apiKey }
      }
    );

    const imageData = await imageResponse.json();

    // Process and create design assets
    const assets: DesignAsset[] = [];
    
    for (const [nodeId, imageUrl] of Object.entries(imageData.images)) {
      const node = this.findNodeById(fileData.document, nodeId);
      if (node && imageUrl) {
        assets.push({
          id: nodeId,
          name: node.name || `Frame ${nodeId}`,
          type: this.mapFigmaNodeType(node.type),
          url: imageUrl as string,
          lastModified: new Date(fileData.lastModified),
          metadata: {
            figmaFileId: fileId,
            nodeId,
            nodeType: node.type,
            bounds: node.absoluteBoundingBox
          }
        });
      }
    }

    // Queue downloads for imported assets
    await this.queueDesignAssetDownloads(userId, assets);

    return assets;
  }

  async exportToFigma(
    userId: string,
    collectionId: string,
    figmaFileId: string
  ): Promise<void> {
    const config = this.configurations.get(`${userId}_figma`);
    if (!config) throw new Error('Figma not configured');

    const collection = await this.getCollection(collectionId);
    const items = await this.getCollectionItems(collectionId);

    // Create a new page in Figma file for the collection
    const pageResponse = await fetch(
      `https://api.figma.com/v1/files/${figmaFileId}/pages`,
      {
        method: 'POST',
        headers: {
          'X-Figma-Token': config.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: collection.name,
          nodes: await this.createFigmaNodesFromItems(items)
        })
      }
    );

    if (!pageResponse.ok) {
      throw new Error('Failed to export to Figma');
    }
  }

  private async createFigmaNodesFromItems(items: any[]): Promise<any[]> {
    const nodes = [];
    let x = 0;
    let y = 0;
    const spacing = 300;

    for (const item of items) {
      if (item.file_type?.startsWith('image/')) {
        nodes.push({
          type: 'RECTANGLE',
          x,
          y,
          width: 250,
          height: 200,
          fills: [{
            type: 'IMAGE',
            imageRef: await this.uploadImageToFigma(item.url)
          }],
          name: item.filename
        });

        x += spacing;
        if (x > 1200) { // Wrap to next row
          x = 0;
          y += spacing;
        }
      }
    }

    return nodes;
  }

  async setupWebhook(
    userId: string,
    providerType: 'figma' | 'sketch' | 'adobe_cc',
    webhookUrl: string
  ): Promise<void> {
    const config = this.configurations.get(`${userId}_${providerType}`);
    if (!config) throw new Error(`${providerType} not configured`);

    switch (providerType) {
      case 'figma':
        await this.setupFigmaWebhook(config, webhookUrl);
        break;
      // Add other providers as needed
    }
  }

  private async setupFigmaWebhook(config: DesignToolConfig, webhookUrl: string): Promise<void> {
    const response = await fetch('https://api.figma.com/v2/webhooks', {
      method: 'POST',
      headers: {
        'X-Figma-Token': config.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        event_type: 'FILE_UPDATE',
        team_id: process.env.FIGMA_TEAM_ID,
        endpoint: webhookUrl,
        passcode: process.env.FIGMA_WEBHOOK_SECRET
      })
    });

    if (!response.ok) {
      throw new Error('Failed to setup Figma webhook');
    }
  }

  async handleWebhook(
    providerType: string,
    payload: any
  ): Promise<void> {
    switch (providerType) {
      case 'figma':
        await this.handleFigmaWebhook(payload);
        break;
      // Add other providers
    }
  }

  private async handleFigmaWebhook(payload: any): Promise<void> {
    const { event_type, file_key, triggered_by } = payload;

    if (event_type === 'FILE_UPDATE') {
      // Find users who have this file configured for sync
      const users = await this.getUsersWithFigmaFile(file_key);
      
      for (const userId of users) {
        // Queue sync job
        await this.queueSyncJob({
          userId,
          providerType: 'figma',
          fileId: file_key,
          eventType: 'file_update',
          triggeredBy: triggered_by
        });
      }
    }
  }
}
```

## 3. Webhook System

### 3.1 Webhook Management
```typescript
// src/lib/integrations/webhooks.ts
interface WebhookConfig {
  id: string;
  userId: string;
  name: string;
  url: string;
  events: string[];
  active: boolean;
  secret?: string;
  retryConfig: {
    maxRetries: number;
    retryDelay: number;
    backoffMultiplier: number;
  };
  filters?: WebhookFilter[];
}

interface WebhookFilter {
  field: string;
  operator: 'equals' | 'contains' | 'not_equals';
  value: any;
}

interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  payload: any;
  response?: {
    status: number;
    body: string;
    headers: Record<string, string>;
  };
  attempts: number;
  delivered: boolean;
  deliveredAt?: Date;
  createdAt: Date;
}

export class WebhookManager {
  private webhooks: Map<string, WebhookConfig> = new Map();
  private deliveryQueue: WebhookDelivery[] = [];

  async registerWebhook(config: Omit<WebhookConfig, 'id'>): Promise<string> {
    const webhookId = `webhook_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullConfig: WebhookConfig = { ...config, id: webhookId };

    // Validate webhook URL
    await this.validateWebhookUrl(config.url);

    // Store configuration
    await database.query(`
      INSERT INTO webhooks (
        id, user_id, name, url, events, active, secret, retry_config, filters
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      webhookId,
      config.userId,
      config.name,
      config.url,
      JSON.stringify(config.events),
      config.active,
      config.secret,
      JSON.stringify(config.retryConfig),
      JSON.stringify(config.filters || [])
    ]);

    this.webhooks.set(webhookId, fullConfig);
    return webhookId;
  }

  async triggerWebhook(
    userId: string,
    event: string,
    payload: any
  ): Promise<void> {
    const userWebhooks = Array.from(this.webhooks.values())
      .filter(webhook => 
        webhook.userId === userId &&
        webhook.active &&
        webhook.events.includes(event) &&
        this.passesFilters(webhook.filters || [], payload)
      );

    for (const webhook of userWebhooks) {
      const delivery: WebhookDelivery = {
        id: `delivery_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        webhookId: webhook.id,
        event,
        payload,
        attempts: 0,
        delivered: false,
        createdAt: new Date()
      };

      this.deliveryQueue.push(delivery);
      
      // Process delivery asynchronously
      this.processWebhookDelivery(delivery, webhook);
    }
  }

  private async processWebhookDelivery(
    delivery: WebhookDelivery,
    webhook: WebhookConfig
  ): Promise<void> {
    const maxRetries = webhook.retryConfig.maxRetries;
    
    while (delivery.attempts < maxRetries && !delivery.delivered) {
      try {
        delivery.attempts++;
        
        const response = await this.sendWebhook(webhook, delivery.event, delivery.payload);
        
        delivery.response = {
          status: response.status,
          body: await response.text(),
          headers: Object.fromEntries(response.headers.entries())
        };

        if (response.ok) {
          delivery.delivered = true;
          delivery.deliveredAt = new Date();
          
          await this.logWebhookDelivery(delivery, true);
        } else {
          throw new Error(`HTTP ${response.status}: ${delivery.response.body}`);
        }

      } catch (error) {
        console.error(`Webhook delivery failed (attempt ${delivery.attempts}):`, error);
        
        if (delivery.attempts >= maxRetries) {
          await this.logWebhookDelivery(delivery, false, error.message);
          break;
        }

        // Wait before retry with exponential backoff
        const delay = webhook.retryConfig.retryDelay * 
                     Math.pow(webhook.retryConfig.backoffMultiplier, delivery.attempts - 1);
        
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  private async sendWebhook(
    webhook: WebhookConfig,
    event: string,
    payload: any
  ): Promise<Response> {
    const webhookPayload = {
      event,
      timestamp: new Date().toISOString(),
      data: payload
    };

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'User-Agent': 'DMOSMM-Webhooks/1.0'
    };

    // Add signature if secret is configured
    if (webhook.secret) {
      const signature = await this.generateSignature(
        JSON.stringify(webhookPayload),
        webhook.secret
      );
      headers['X-DMOSMM-Signature'] = signature;
    }

    return fetch(webhook.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(webhookPayload),
      timeout: 30000 // 30 seconds
    });
  }

  private async generateSignature(payload: string, secret: string): Promise<string> {
    const crypto = await import('crypto');
    return `sha256=${crypto.createHmac('sha256', secret).update(payload).digest('hex')}`;
  }

  private passesFilters(filters: WebhookFilter[], payload: any): boolean {
    return filters.every(filter => {
      const value = this.getNestedValue(payload, filter.field);
      
      switch (filter.operator) {
        case 'equals':
          return value === filter.value;
        case 'contains':
          return String(value).includes(filter.value);
        case 'not_equals':
          return value !== filter.value;
        default:
          return true;
      }
    });
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  async getWebhookStats(userId: string): Promise<{
    totalWebhooks: number;
    activeWebhooks: number;
    deliveries24h: number;
    successRate: number;
  }> {
    const query = `
      SELECT 
        COUNT(DISTINCT w.id) as total_webhooks,
        COUNT(DISTINCT w.id) FILTER (WHERE w.active = true) as active_webhooks,
        COUNT(wd.id) FILTER (WHERE wd.created_at >= CURRENT_TIMESTAMP - INTERVAL '24 hours') as deliveries_24h,
        AVG(CASE WHEN wd.delivered THEN 100 ELSE 0 END) as success_rate
      FROM webhooks w
      LEFT JOIN webhook_deliveries wd ON w.id = wd.webhook_id
      WHERE w.user_id = $1
    `;

    const result = await database.query(query, [userId]);
    const stats = result.rows[0] || {};

    return {
      totalWebhooks: parseInt(stats.total_webhooks) || 0,
      activeWebhooks: parseInt(stats.active_webhooks) || 0,
      deliveries24h: parseInt(stats.deliveries_24h) || 0,
      successRate: parseFloat(stats.success_rate) || 0
    };
  }
}
```

## 4. Browser Extension Integration

### 4.1 Extension Communication API
```typescript
// src/lib/integrations/browserExtension.ts
interface ExtensionMessage {
  type: 'download_urls' | 'get_collections' | 'add_to_collection' | 'get_status';
  data: any;
  tabId?: string;
  timestamp: Date;
}

interface ExtensionResponse {
  success: boolean;
  data?: any;
  error?: string;
}

export class BrowserExtensionAPI {
  private activeConnections: Map<string, WebSocket> = new Map();

  async handleExtensionRequest(
    message: ExtensionMessage,
    userId: string
  ): Promise<ExtensionResponse> {
    try {
      switch (message.type) {
        case 'download_urls':
          return await this.handleDownloadUrls(message.data, userId);
        
        case 'get_collections':
          return await this.handleGetCollections(userId);
        
        case 'add_to_collection':
          return await this.handleAddToCollection(message.data, userId);
        
        case 'get_status':
          return await this.handleGetStatus(message.data, userId);
        
        default:
          return { success: false, error: 'Unknown message type' };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  private async handleDownloadUrls(
    data: { urls: string[], queueName?: string },
    userId: string
  ): Promise<ExtensionResponse> {
    // Validate URLs
    const validUrls = [];
    for (const url of data.urls) {
      if (await this.isValidDownloadUrl(url)) {
        validUrls.push(url);
      }
    }

    if (validUrls.length === 0) {
      return { success: false, error: 'No valid URLs provided' };
    }

    // Create download queue
    const queueName = data.queueName || `Extension Download ${new Date().toLocaleString()}`;
    const queueId = await this.createDownloadQueue(userId, queueName, validUrls);

    return {
      success: true,
      data: {
        queueId,
        queueName,
        urlCount: validUrls.length,
        rejectedUrls: data.urls.length - validUrls.length
      }
    };
  }

  private async handleGetCollections(userId: string): Promise<ExtensionResponse> {
    const collections = await database.query(`
      SELECT id, name, description, item_count, thumbnail_url
      FROM collections
      WHERE user_id = $1 AND visibility != 'deleted'
      ORDER BY updated_at DESC
      LIMIT 20
    `, [userId]);

    return {
      success: true,
      data: collections.rows
    };
  }

  private async handleAddToCollection(
    data: { collectionId: string, urls: string[] },
    userId: string
  ): Promise<ExtensionResponse> {
    // Verify collection ownership
    const collection = await database.query(`
      SELECT id FROM collections 
      WHERE id = $1 AND user_id = $2
    `, [data.collectionId, userId]);

    if (collection.rows.length === 0) {
      return { success: false, error: 'Collection not found' };
    }

    // Add URLs to collection
    let addedCount = 0;
    for (const url of data.urls) {
      try {
        await this.addUrlToCollection(data.collectionId, url);
        addedCount++;
      } catch (error) {
        console.error(`Failed to add URL to collection:`, error);
      }
    }

    return {
      success: true,
      data: { addedCount, totalUrls: data.urls.length }
    };
  }

  private async handleGetStatus(
    data: { queueId?: string },
    userId: string
  ): Promise<ExtensionResponse> {
    if (data.queueId) {
      // Get specific queue status
      const queueStatus = await this.getQueueStatus(data.queueId, userId);
      return { success: true, data: queueStatus };
    } else {
      // Get overall user status
      const userStatus = await this.getUserDownloadStatus(userId);
      return { success: true, data: userStatus };
    }
  }

  async generateExtensionToken(userId: string): Promise<string> {
    const token = `ext_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
    
    // Store token with expiration (24 hours)
    await this.redis.setex(`extension_token:${token}`, 24 * 3600, userId);
    
    return token;
  }

  async validateExtensionToken(token: string): Promise<string | null> {
    return await this.redis.get(`extension_token:${token}`);
  }

  // WebSocket connection for real-time updates to extension
  setupExtensionWebSocket(ws: WebSocket, userId: string): void {
    const connectionId = `ext_ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.activeConnections.set(connectionId, ws);

    ws.on('message', async (message: string) => {
      try {
        const parsed = JSON.parse(message);
        const response = await this.handleExtensionRequest(parsed, userId);
        ws.send(JSON.stringify(response));
      } catch (error) {
        ws.send(JSON.stringify({ success: false, error: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      this.activeConnections.delete(connectionId);
    });

    // Subscribe to user events
    this.subscribeToUserEvents(userId, (event) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(event));
      }
    });
  }
}
```

## 5. Team Collaboration Features

### 5.1 Team Management System
```typescript
// src/lib/collaboration/teamManager.ts
interface Team {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  members: TeamMember[];
  settings: TeamSettings;
  createdAt: Date;
  updatedAt: Date;
}

interface TeamMember {
  userId: string;
  role: TeamRole;
  permissions: TeamPermission[];
  joinedAt: Date;
  invitedBy: string;
}

enum TeamRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
  VIEWER = 'viewer'
}

interface TeamPermission {
  resource: 'queues' | 'collections' | 'analytics' | 'settings' | 'members';
  actions: ('read' | 'write' | 'delete' | 'share')[];
}

interface TeamSettings {
  defaultQueueSettings: any;
  aiAnalysisEnabled: boolean;
  sharedStorageLimit: number;
  allowExternalSharing: boolean;
  requireApprovalForDownloads: boolean;
}

export class TeamManager {
  async createTeam(
    ownerId: string,
    name: string,
    description?: string
  ): Promise<string> {
    const teamId = `team_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const team: Team = {
      id: teamId,
      name,
      description,
      ownerId,
      members: [{
        userId: ownerId,
        role: TeamRole.OWNER,
        permissions: this.getOwnerPermissions(),
        joinedAt: new Date(),
        invitedBy: ownerId
      }],
      settings: this.getDefaultTeamSettings(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await database.query(`
      INSERT INTO teams (
        id, name, description, owner_id, settings, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [
      teamId, name, description, ownerId,
      JSON.stringify(team.settings),
      team.createdAt, team.updatedAt
    ]);

    // Add owner as team member
    await this.addTeamMember(teamId, ownerId, TeamRole.OWNER, ownerId);

    return teamId;
  }

  async inviteTeamMember(
    teamId: string,
    inviterId: string,
    email: string,
    role: TeamRole
  ): Promise<void> {
    // Verify inviter has permission
    const canInvite = await this.hasTeamPermission(teamId, inviterId, 'members', 'write');
    if (!canInvite) {
      throw new Error('Insufficient permissions to invite members');
    }

    // Create invitation
    const invitationId = `invite_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const invitationToken = await this.generateInvitationToken();

    await database.query(`
      INSERT INTO team_invitations (
        id, team_id, email, role, invited_by, invitation_token, expires_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [
      invitationId, teamId, email, role, inviterId,
      invitationToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    ]);

    // Send invitation email
    await this.sendTeamInvitationEmail(email, teamId, invitationToken);
  }

  async acceptTeamInvitation(token: string, userId: string): Promise<void> {
    const invitation = await database.query(`
      SELECT ti.*, t.name as team_name
      FROM team_invitations ti
      JOIN teams t ON ti.team_id = t.id
      WHERE ti.invitation_token = $1 
        AND ti.expires_at > CURRENT_TIMESTAMP
        AND ti.accepted_at IS NULL
    `, [token]);

    if (invitation.rows.length === 0) {
      throw new Error('Invalid or expired invitation');
    }

    const invite = invitation.rows[0];

    // Add user to team
    await this.addTeamMember(invite.team_id, userId, invite.role, invite.invited_by);

    // Mark invitation as accepted
    await database.query(`
      UPDATE team_invitations 
      SET accepted_at = CURRENT_TIMESTAMP, accepted_by = $1
      WHERE id = $2
    `, [userId, invite.id]);
  }

  private async addTeamMember(
    teamId: string,
    userId: string,
    role: TeamRole,
    invitedBy: string
  ): Promise<void> {
    const permissions = this.getRolePermissions(role);

    await database.query(`
      INSERT INTO team_members (
        team_id, user_id, role, permissions, invited_by, joined_at
      ) VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
    `, [
      teamId, userId, role,
      JSON.stringify(permissions),
      invitedBy
    ]);
  }

  async shareQueueWithTeam(
    queueId: string,
    teamId: string,
    ownerId: string,
    permissions: string[]
  ): Promise<void> {
    // Verify queue ownership
    const queue = await database.query(`
      SELECT id FROM download_queues 
      WHERE id = $1 AND user_id = $2
    `, [queueId, ownerId]);

    if (queue.rows.length === 0) {
      throw new Error('Queue not found or access denied');
    }

    // Create team share
    await database.query(`
      INSERT INTO team_queue_shares (
        queue_id, team_id, shared_by, permissions, shared_at
      ) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
    `, [queueId, teamId, ownerId, JSON.stringify(permissions)]);

    // Notify team members
    await this.notifyTeamMembers(teamId, 'queue_shared', {
      queueId,
      sharedBy: ownerId,
      permissions
    });
  }

  async getTeamAnalytics(teamId: string, userId: string): Promise<any> {
    // Verify team membership
    const isMember = await this.isTeamMember(teamId, userId);
    if (!isMember) {
      throw new Error('Access denied');
    }

    const query = `
      SELECT 
        COUNT(DISTINCT dq.id) as total_queues,
        COUNT(DISTINCT qi.id) as total_downloads,
        COUNT(DISTINCT qi.id) FILTER (WHERE qi.status = 'completed') as completed_downloads,
        SUM(qi.file_size) FILTER (WHERE qi.status = 'completed') as total_size,
        COUNT(DISTINCT c.id) as total_collections,
        AVG(aar.quality_score) as avg_quality
      FROM team_members tm
      JOIN download_queues dq ON tm.user_id = dq.user_id
      LEFT JOIN queue_items qi ON dq.id = qi.queue_id
      LEFT JOIN collections c ON tm.user_id = c.user_id
      LEFT JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
      WHERE tm.team_id = $1
        AND tm.joined_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
    `;

    const result = await database.query(query, [teamId]);
    return result.rows[0] || {};
  }

  private getRolePermissions(role: TeamRole): TeamPermission[] {
    const permissionSets = {
      [TeamRole.OWNER]: [
        { resource: 'queues', actions: ['read', 'write', 'delete', 'share'] },
        { resource: 'collections', actions: ['read', 'write', 'delete', 'share'] },
        { resource: 'analytics', actions: ['read'] },
        { resource: 'settings', actions: ['read', 'write'] },
        { resource: 'members', actions: ['read', 'write', 'delete'] }
      ],
      [TeamRole.ADMIN]: [
        { resource: 'queues', actions: ['read', 'write', 'share'] },
        { resource: 'collections', actions: ['read', 'write', 'share'] },
        { resource: 'analytics', actions: ['read'] },
        { resource: 'members', actions: ['read', 'write'] }
      ],
      [TeamRole.MEMBER]: [
        { resource: 'queues', actions: ['read', 'write'] },
        { resource: 'collections', actions: ['read', 'write'] },
        { resource: 'analytics', actions: ['read'] }
      ],
      [TeamRole.VIEWER]: [
        { resource: 'queues', actions: ['read'] },
        { resource: 'collections', actions: ['read'] }
      ]
    };

    return permissionSets[role] || [];
  }

  private async hasTeamPermission(
    teamId: string,
    userId: string,
    resource: string,
    action: string
  ): Promise<boolean> {
    const member = await database.query(`
      SELECT permissions FROM team_members
      WHERE team_id = $1 AND user_id = $2
    `, [teamId, userId]);

    if (member.rows.length === 0) return false;

    const permissions: TeamPermission[] = JSON.parse(member.rows[0].permissions);
    
    return permissions.some(perm => 
      perm.resource === resource && perm.actions.includes(action as any)
    );
  }
}
```

### 5.2 Real-Time Collaboration
```typescript
// src/lib/collaboration/realTimeCollaboration.ts
interface CollaborationSession {
  id: string;
  collectionId: string;
  participants: Participant[];
  startedAt: Date;
  lastActivity: Date;
}

interface Participant {
  userId: string;
  name: string;
  avatar?: string;
  cursor?: { x: number; y: number };
  selectedItems: string[];
  joinedAt: Date;
}

interface CollaborationEvent {
  type: 'user_joined' | 'user_left' | 'cursor_moved' | 'item_selected' | 'item_modified';
  userId: string;
  data: any;
  timestamp: Date;
}

export class RealTimeCollaboration {
  private sessions: Map<string, CollaborationSession> = new Map();
  private io: SocketIOServer;

  constructor(io: SocketIOServer) {
    this.io = io;
  }

  async joinCollaborationSession(
    collectionId: string,
    userId: string,
    socket: any
  ): Promise<void> {
    // Verify access to collection
    const hasAccess = await this.verifyCollectionAccess(collectionId, userId);
    if (!hasAccess) {
      throw new Error('Access denied to collection');
    }

    let session = this.sessions.get(collectionId);
    
    if (!session) {
      session = {
        id: `session_${Date.now()}`,
        collectionId,
        participants: [],
        startedAt: new Date(),
        lastActivity: new Date()
      };
      this.sessions.set(collectionId, session);
    }

    // Add participant
    const user = await this.getUserInfo(userId);
    const participant: Participant = {
      userId,
      name: user.name,
      avatar: user.avatar,
      selectedItems: [],
      joinedAt: new Date()
    };

    session.participants.push(participant);
    session.lastActivity = new Date();

    // Join socket room
    socket.join(`collaboration:${collectionId}`);

    // Notify other participants
    socket.to(`collaboration:${collectionId}`).emit('user_joined', {
      participant,
      totalParticipants: session.participants.length
    });

    // Send current session state to new participant
    socket.emit('session_state', {
      participants: session.participants.filter(p => p.userId !== userId),
      collectionId
    });

    // Handle collaboration events
    this.setupCollaborationEventHandlers(socket, collectionId, userId);
  }

  private setupCollaborationEventHandlers(
    socket: any,
    collectionId: string,
    userId: string
  ): void {
    socket.on('cursor_move', (data: { x: number; y: number }) => {
      this.updateParticipantCursor(collectionId, userId, data);
      socket.to(`collaboration:${collectionId}`).emit('cursor_moved', {
        userId,
        cursor: data
      });
    });

    socket.on('select_items', (itemIds: string[]) => {
      this.updateParticipantSelection(collectionId, userId, itemIds);
      socket.to(`collaboration:${collectionId}`).emit('items_selected', {
        userId,
        selectedItems: itemIds
      });
    });

    socket.on('modify_item', async (data: { itemId: string; changes: any }) => {
      // Verify permission to modify
      const canModify = await this.canModifyItem(collectionId, userId, data.itemId);
      if (!canModify) {
        socket.emit('error', { message: 'Permission denied' });
        return;
      }

      // Apply changes
      await this.applyItemChanges(data.itemId, data.changes, userId);

      // Broadcast to other participants
      socket.to(`collaboration:${collectionId}`).emit('item_modified', {
        userId,
        itemId: data.itemId,
        changes: data.changes,
        timestamp: new Date()
      });
    });

    socket.on('disconnect', () => {
      this.leaveCollaborationSession(collectionId, userId);
    });
  }

  private updateParticipantCursor(
    collectionId: string,
    userId: string,
    cursor: { x: number; y: number }
  ): void {
    const session = this.sessions.get(collectionId);
    if (!session) return;

    const participant = session.participants.find(p => p.userId === userId);
    if (participant) {
      participant.cursor = cursor;
      session.lastActivity = new Date();
    }
  }

  private updateParticipantSelection(
    collectionId: string,
    userId: string,
    selectedItems: string[]
  ): void {
    const session = this.sessions.get(collectionId);
    if (!session) return;

    const participant = session.participants.find(p => p.userId === userId);
    if (participant) {
      participant.selectedItems = selectedItems;
      session.lastActivity = new Date();
    }
  }

  async leaveCollaborationSession(collectionId: string, userId: string): Promise<void> {
    const session = this.sessions.get(collectionId);
    if (!session) return;

    // Remove participant
    session.participants = session.participants.filter(p => p.userId !== userId);

    // Notify other participants
    this.io.to(`collaboration:${collectionId}`).emit('user_left', {
      userId,
      remainingParticipants: session.participants.length
    });

    // Clean up empty sessions
    if (session.participants.length === 0) {
      this.sessions.delete(collectionId);
    } else {
      session.lastActivity = new Date();
    }
  }

  async getActiveCollaborationSessions(): Promise<CollaborationSession[]> {
    return Array.from(this.sessions.values())
      .filter(session => session.participants.length > 1); // Only multi-user sessions
  }
}
```

## 6. API Integration Framework

### 6.1 Third-Party API Manager
```typescript
// src/lib/integrations/apiManager.ts
interface APIIntegration {
  id: string;
  name: string;
  type: 'rest' | 'graphql' | 'webhook';
  baseUrl: string;
  authentication: APIAuthentication;
  rateLimits: APIRateLimits;
  endpoints: APIEndpoint[];
}

interface APIAuthentication {
  type: 'bearer' | 'api_key' | 'oauth2' | 'basic';
  credentials: Record<string, string>;
}

interface APIRateLimits {
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
}

interface APIEndpoint {
  name: string;
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  parameters: APIParameter[];
  responseSchema: any;
}

interface APIParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'object';
  required: boolean;
  description?: string;
}

export class ThirdPartyAPIManager {
  private integrations: Map<string, APIIntegration> = new Map();
  private requestCounts: Map<string, { minute: number; hour: number; day: number; lastReset: Date }> = new Map();

  async registerIntegration(integration: APIIntegration): Promise<void> {
    // Validate integration configuration
    await this.validateIntegration(integration);

    this.integrations.set(integration.id, integration);

    // Store in database
    await database.query(`
      INSERT INTO api_integrations (
        id, name, type, base_url, authentication, rate_limits, endpoints
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [
      integration.id,
      integration.name,
      integration.type,
      integration.baseUrl,
      JSON.stringify(integration.authentication),
      JSON.stringify(integration.rateLimits),
      JSON.stringify(integration.endpoints)
    ]);
  }

  async makeAPIRequest(
    integrationId: string,
    endpointName: string,
    parameters: Record<string, any>
  ): Promise<any> {
    const integration = this.integrations.get(integrationId);
    if (!integration) {
      throw new Error('Integration not found');
    }

    const endpoint = integration.endpoints.find(ep => ep.name === endpointName);
    if (!endpoint) {
      throw new Error('Endpoint not found');
    }

    // Check rate limits
    await this.checkRateLimit(integrationId, integration.rateLimits);

    // Validate parameters
    this.validateParameters(endpoint.parameters, parameters);

    // Build request
    const url = this.buildUrl(integration.baseUrl, endpoint.path, parameters);
    const headers = await this.buildHeaders(integration.authentication);

    const requestOptions: RequestInit = {
      method: endpoint.method,
      headers,
      timeout: 30000
    };

    if (['POST', 'PUT'].includes(endpoint.method)) {
      requestOptions.body = JSON.stringify(parameters);
      headers['Content-Type'] = 'application/json';
    }

    // Make request
    const response = await fetch(url, requestOptions);
    
    // Record request
    await this.recordAPIRequest(integrationId, endpointName, response.status);

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  private async validateIntegration(integration: APIIntegration): Promise<void> {
    // Test basic connectivity
    try {
      const testUrl = `${integration.baseUrl}/health`;
      const response = await fetch(testUrl, { 
        timeout: 10000,
        headers: await this.buildHeaders(integration.authentication)
      });
      // Don't require 200, just that the endpoint exists
    } catch (error) {
      // Log but don't fail - many APIs don't have health endpoints
      console.warn(`Integration test failed for ${integration.name}:`, error.message);
    }
  }

  private async buildHeaders(auth: APIAuthentication): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      'User-Agent': 'DMOSMM-Integrations/1.0'
    };

    switch (auth.type) {
      case 'bearer':
        headers['Authorization'] = `Bearer ${auth.credentials.token}`;
        break;
      case 'api_key':
        headers[auth.credentials.headerName || 'X-API-Key'] = auth.credentials.apiKey;
        break;
      case 'basic':
        const encoded = Buffer.from(`${auth.credentials.username}:${auth.credentials.password}`).toString('base64');
        headers['Authorization'] = `Basic ${encoded}`;
        break;
      case 'oauth2':
        headers['Authorization'] = `Bearer ${auth.credentials.accessToken}`;
        break;
    }

    return headers;
  }

  private buildUrl(baseUrl: string, path: string, parameters: Record<string, any>): string {
    let url = `${baseUrl}${path}`;
    
    // Replace path parameters
    for (const [key, value] of Object.entries(parameters)) {
      url = url.replace(`{${key}}`, encodeURIComponent(String(value)));
    }

    return url;
  }

  private async checkRateLimit(
    integrationId: string,
    limits: APIRateLimits
  ): Promise<void> {
    const counts = this.requestCounts.get(integrationId) || {
      minute: 0,
      hour: 0,
      day: 0,
      lastReset: new Date()
    };

    const now = new Date();
    
    // Reset counters if needed
    if (now.getTime() - counts.lastReset.getTime() >= 60000) {
      counts.minute = 0;
      counts.lastReset = now;
    }

    // Check limits
    if (counts.minute >= limits.requestsPerMinute) {
      throw new Error('Rate limit exceeded (per minute)');
    }

    counts.minute++;
    counts.hour++;
    counts.day++;

    this.requestCounts.set(integrationId, counts);
  }

  private validateParameters(
    endpointParams: APIParameter[],
    providedParams: Record<string, any>
  ): void {
    for (const param of endpointParams) {
      if (param.required && !(param.name in providedParams)) {
        throw new Error(`Required parameter missing: ${param.name}`);
      }

      if (param.name in providedParams) {
        const value = providedParams[param.name];
        
        // Type validation
        switch (param.type) {
          case 'number':
            if (typeof value !== 'number') {
              throw new Error(`Parameter ${param.name} must be a number`);
            }
            break;
          case 'boolean':
            if (typeof value !== 'boolean') {
              throw new Error(`Parameter ${param.name} must be a boolean`);
            }
            break;
          case 'string':
            if (typeof value !== 'string') {
              throw new Error(`Parameter ${param.name} must be a string`);
            }
            break;
        }
      }
    }
  }
}
```

## 7. Export and Import System

### 7.1 Multi-Format Export Engine
```typescript
// src/lib/export/exportEngine.ts
interface ExportConfig {
  format: 'zip' | 'csv' | 'json' | 'pdf' | 'xlsx';
  includeMetadata: boolean;
  includeAIAnalysis: boolean;
  includeFiles: boolean;
  filters?: ExportFilter[];
  customization?: ExportCustomization;
}

interface ExportFilter {
  field: string;
  operator: string;
  value: any;
}

interface ExportCustomization {
  columns?: string[];
  template?: string;
  formatting?: any;
}

export class ExportEngine {
  async exportCollection(
    collectionId: string,
    userId: string,
    config: ExportConfig
  ): Promise<{ downloadUrl: string; expiresAt: Date }> {
    // Verify access
    const hasAccess = await this.verifyCollectionAccess(collectionId, userId);
    if (!hasAccess) {
      throw new Error('Access denied');
    }

    // Get collection data
    const collection = await this.getCollectionWithItems(collectionId, config.filters);

    // Generate export based on format
    const exportData = await this.generateExport(collection, config);

    // Store export file
    const exportPath = await this.storeExportFile(exportData, config.format);

    // Generate download URL with expiration
    const downloadUrl = await this.generateDownloadUrl(exportPath);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Log export activity
    await this.logExportActivity(userId, collectionId, config.format);

    return { downloadUrl, expiresAt };
  }

  private async generateExport(collection: any, config: ExportConfig): Promise<Buffer> {
    switch (config.format) {
      case 'zip':
        return await this.generateZipExport(collection, config);
      case 'csv':
        return await this.generateCSVExport(collection, config);
      case 'json':
        return await this.generateJSONExport(collection, config);
      case 'pdf':
        return await this.generatePDFExport(collection, config);
      case 'xlsx':
        return await this.generateExcelExport(collection, config);
      default:
        throw new Error(`Unsupported export format: ${config.format}`);
    }
  }

  private async generateZipExport(collection: any, config: ExportConfig): Promise<Buffer> {
    const JSZip = await import('jszip');
    const zip = new JSZip.default();

    // Add metadata file
    if (config.includeMetadata) {
      const metadata = {
        collection: {
          name: collection.name,
          description: collection.description,
          createdAt: collection.created_at,
          itemCount: collection.items.length
        },
        exportedAt: new Date(),
        exportConfig: config
      };
      zip.file('metadata.json', JSON.stringify(metadata, null, 2));
    }

    // Add files
    if (config.includeFiles) {
      for (const item of collection.items) {
        if (item.local_path && await this.fileExists(item.local_path)) {
          const fileData = await fs.readFile(item.local_path);
          zip.file(`files/${item.filename}`, fileData);
        }
      }
    }

    // Add AI analysis data
    if (config.includeAIAnalysis) {
      const analysisData = collection.items
        .filter((item: any) => item.ai_analysis)
        .map((item: any) => ({
          filename: item.filename,
          analysis: item.ai_analysis
        }));
      
      zip.file('ai_analysis.json', JSON.stringify(analysisData, null, 2));
    }

    return await zip.generateAsync({ type: 'nodebuffer' });
  }

  private async generateCSVExport(collection: any, config: ExportConfig): Promise<Buffer> {
    const { stringify } = await import('csv-stringify/sync');
    
    const columns = config.customization?.columns || [
      'filename', 'file_type', 'file_size', 'url', 'created_at'
    ];

    if (config.includeAIAnalysis) {
      columns.push('quality_score', 'category', 'subjects', 'tags');
    }

    const data = collection.items.map((item: any) => {
      const row: Record<string, any> = {};
      
      for (const column of columns) {
        switch (column) {
          case 'subjects':
            row[column] = item.ai_analysis?.subjects?.join(', ') || '';
            break;
          case 'tags':
            row[column] = item.tags?.join(', ') || '';
            break;
          case 'quality_score':
            row[column] = item.ai_analysis?.quality_score || '';
            break;
          default:
            row[column] = item[column] || '';
        }
      }
      
      return row;
    });

    const csv = stringify(data, {
      header: true,
      columns: columns.map(col => ({ key: col, header: col.replace('_', ' ').toUpperCase() }))
    });

    return Buffer.from(csv, 'utf8');
  }

  private async generatePDFExport(collection: any, config: ExportConfig): Promise<Buffer> {
    const PDFDocument = await import('pdfkit');
    const doc = new PDFDocument.default();
    
    const chunks: Buffer[] = [];
    doc.on('data', chunk => chunks.push(chunk));
    
    return new Promise((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      
      // Add title
      doc.fontSize(20).text(collection.name, 50, 50);
      doc.fontSize(12).text(collection.description || '', 50, 80);
      
      let yPosition = 120;
      
      // Add items
      for (const item of collection.items.slice(0, 50)) { // Limit for PDF
        if (yPosition > 700) {
          doc.addPage();
          yPosition = 50;
        }
        
        doc.text(`${item.filename}`, 50, yPosition);
        doc.text(`Size: ${this.formatFileSize(item.file_size)}`, 300, yPosition);
        doc.text(`Type: ${item.file_type}`, 450, yPosition);
        
        if (config.includeAIAnalysis && item.ai_analysis) {
          doc.text(`Quality: ${item.ai_analysis.quality_score}/100`, 50, yPosition + 15);
          doc.text(`Category: ${item.ai_analysis.category}`, 200, yPosition + 15);
        }
        
        yPosition += 40;
      }
      
      doc.end();
    });
  }

  async importFromFile(
    userId: string,
    filePath: string,
    format: 'csv' | 'json' | 'xlsx'
  ): Promise<{ imported: number; errors: string[] }> {
    let data: any[];
    
    switch (format) {
      case 'csv':
        data = await this.parseCSVFile(filePath);
        break;
      case 'json':
        data = await this.parseJSONFile(filePath);
        break;
      case 'xlsx':
        data = await this.parseExcelFile(filePath);
        break;
      default:
        throw new Error(`Unsupported import format: ${format}`);
    }

    const results = { imported: 0, errors: [] as string[] };

    for (const item of data) {
      try {
        await this.importSingleItem(userId, item);
        results.imported++;
      } catch (error) {
        results.errors.push(`Row ${data.indexOf(item) + 1}: ${error.message}`);
      }
    }

    return results;
  }

  private async parseCSVFile(filePath: string): Promise<any[]> {
    const { parse } = await import('csv-parse/sync');
    const content = await fs.readFile(filePath, 'utf8');
    
    return parse(content, {
      columns: true,
      skip_empty_lines: true
    });
  }

  private async parseJSONFile(filePath: string): Promise<any[]> {
    const content = await fs.readFile(filePath, 'utf8');
    const data = JSON.parse(content);
    
    return Array.isArray(data) ? data : [data];
  }

  private async parseExcelFile(filePath: string): Promise<any[]> {
    const XLSX = await import('xlsx');
    const workbook = XLSX.readFile(filePath);
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    
    return XLSX.utils.sheet_to_json(worksheet);
  }

  private async importSingleItem(userId: string, item: any): Promise<void> {
    // Validate required fields
    if (!item.url) {
      throw new Error('URL is required');
    }

    // Create queue item
    const queueId = await this.getOrCreateImportQueue(userId);
    
    await database.query(`
      INSERT INTO queue_items (
        queue_id, url, filename, file_type, metadata
      ) VALUES ($1, $2, $3, $4, $5)
    `, [
      queueId,
      item.url,
      item.filename || this.extractFilenameFromUrl(item.url),
      item.file_type || 'unknown',
      JSON.stringify({ imported: true, importData: item })
    ]);
  }
}
```

This comprehensive external integrations architecture provides seamless connectivity with cloud storage providers, design tools, team collaboration features, webhook systems, and flexible import/export capabilities. The system is designed to be extensible and can easily accommodate new integrations as requirements evolve.
