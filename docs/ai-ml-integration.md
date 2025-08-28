# AI/ML Integration Design - Enhanced Downloads System

## Overview
This document outlines the AI/ML integration strategy for the enhanced downloads system, covering content analysis, quality scoring, duplicate detection, auto-tagging, recommendation systems, and intelligent automation features.

## 1. Content Analysis Engine

### 1.1 Multi-Modal Content Analyzer
```typescript
// src/lib/ai/contentAnalyzer.ts
import { OpenAI } from 'openai';
import sharp from 'sharp';
import ffmpeg from 'fluent-ffmpeg';

interface ContentAnalysisResult {
  contentType: 'photo' | 'illustration' | 'vector' | 'design' | 'artwork' | 'video' | 'audio' | 'document';
  category: string;
  subcategory: string;
  qualityScore: number;
  technicalQuality: TechnicalQuality;
  visualAnalysis: VisualAnalysis;
  businessValue: BusinessValue;
  seoRecommendations: SEORecommendations;
  warnings: string[];
  confidence: number;
}

interface TechnicalQuality {
  resolution: 'low' | 'medium' | 'high' | 'ultra';
  sharpness: number;
  exposure: number;
  colorBalance: number;
  noise: number;
  compression: number;
}

interface VisualAnalysis {
  subjects: string[];
  colors: {
    dominant: string[];
    palette: string[];
    temperature: 'warm' | 'cool' | 'neutral';
  };
  composition: {
    ruleOfThirds: number;
    symmetry: number;
    balance: number;
  };
  emotions: string[];
  style: {
    artistic: string;
    photographic: string;
    modern: boolean;
    minimalist: boolean;
  };
}

interface BusinessValue {
  marketDemand: number;
  trending: boolean;
  commercialPotential: number;
  stockPhotoSuitability: number;
  brandingSuitability: number;
  socialMediaSuitability: number;
}

interface SEORecommendations {
  suggestedKeywords: string[];
  suggestedTags: string[];
  suggestedCategories: string[];
  altTextSuggestion: string;
  titleSuggestion: string;
  descriptionSuggestion: string;
}

export class ContentAnalyzer {
  private openai: OpenAI;
  private readonly models = {
    vision: 'gpt-4-vision-preview',
    text: 'gpt-4-turbo-preview',
    embedding: 'text-embedding-3-large'
  };

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }

  async analyzeContent(fileUrl: string, mimeType: string): Promise<ContentAnalysisResult> {
    try {
      if (mimeType.startsWith('image/')) {
        return await this.analyzeImage(fileUrl);
      } else if (mimeType.startsWith('video/')) {
        return await this.analyzeVideo(fileUrl);
      } else if (mimeType.startsWith('audio/')) {
        return await this.analyzeAudio(fileUrl);
      } else if (mimeType === 'application/pdf' || mimeType.startsWith('text/')) {
        return await this.analyzeDocument(fileUrl);
      } else {
        throw new Error(`Unsupported content type: ${mimeType}`);
      }
    } catch (error) {
      throw new Error(`Content analysis failed: ${error.message}`);
    }
  }

  private async analyzeImage(imageUrl: string): Promise<ContentAnalysisResult> {
    // Technical analysis using Sharp
    const technicalQuality = await this.analyzeTechnicalQuality(imageUrl);
    
    // AI visual analysis using OpenAI Vision
    const visualAnalysis = await this.performVisionAnalysis(imageUrl);
    
    // Combine results
    return this.combineAnalysisResults({
      technicalQuality,
      visualAnalysis,
      contentType: this.determineImageContentType(visualAnalysis),
      mimeType: 'image'
    });
  }

  private async analyzeTechnicalQuality(imageUrl: string): Promise<TechnicalQuality> {
    try {
      // Download and analyze image
      const response = await fetch(imageUrl);
      const buffer = Buffer.from(await response.arrayBuffer());
      
      const metadata = await sharp(buffer).metadata();
      const stats = await sharp(buffer).stats();
      
      // Calculate quality metrics
      const resolution = this.calculateResolutionScore(metadata.width!, metadata.height!);
      const sharpness = await this.calculateSharpness(buffer);
      const exposure = this.calculateExposure(stats);
      const colorBalance = this.calculateColorBalance(stats);
      const noise = await this.calculateNoise(buffer);
      const compression = this.calculateCompressionScore(metadata);
      
      return {
        resolution,
        sharpness,
        exposure,
        colorBalance,
        noise,
        compression
      };
    } catch (error) {
      throw new Error(`Technical analysis failed: ${error.message}`);
    }
  }

  private async performVisionAnalysis(imageUrl: string): Promise<any> {
    const response = await this.openai.chat.completions.create({
      model: this.models.vision,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analyze this image in detail and provide a comprehensive analysis in JSON format including:
              1. Content classification (photo, illustration, vector, design, artwork)
              2. Main subjects and objects
              3. Color analysis (dominant colors, temperature, palette)
              4. Composition analysis (rule of thirds, symmetry, balance)
              5. Emotional tone and mood
              6. Style and artistic elements
              7. Commercial and business value assessment
              8. SEO recommendations (keywords, tags, alt text)
              9. Quality assessment and potential improvements
              10. Warnings or issues detected
              
              Respond only with valid JSON.`
            },
            {
              type: 'image_url',
              image_url: {
                url: imageUrl,
                detail: 'high'
              }
            }
          ]
        }
      ],
      max_tokens: 2000,
      temperature: 0.1
    });

    return JSON.parse(response.choices[0].message.content || '{}');
  }

  private calculateResolutionScore(width: number, height: number): 'low' | 'medium' | 'high' | 'ultra' {
    const totalPixels = width * height;
    
    if (totalPixels >= 8000000) return 'ultra'; // 8MP+
    if (totalPixels >= 2000000) return 'high';  // 2MP+
    if (totalPixels >= 500000) return 'medium'; // 0.5MP+
    return 'low';
  }

  private async calculateSharpness(buffer: Buffer): Promise<number> {
    try {
      // Use Laplacian variance to measure sharpness
      const { data, info } = await sharp(buffer)
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      
      // Apply Laplacian kernel and calculate variance
      let variance = 0;
      const width = info.width;
      const height = info.height;
      
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          const laplacian = 
            -data[idx - width - 1] - data[idx - width] - data[idx - width + 1] -
            data[idx - 1] + 8 * data[idx] - data[idx + 1] -
            data[idx + width - 1] - data[idx + width] - data[idx + width + 1];
          
          variance += laplacian * laplacian;
        }
      }
      
      variance /= (width - 2) * (height - 2);
      
      // Normalize to 0-100 scale
      return Math.min(100, Math.max(0, variance / 1000));
    } catch {
      return 50; // Default moderate sharpness
    }
  }

  private calculateExposure(stats: sharp.Stats): number {
    // Calculate exposure based on luminance distribution
    const channels = stats.channels;
    if (!channels || channels.length === 0) return 50;
    
    const avgMean = channels.reduce((sum, ch) => sum + ch.mean, 0) / channels.length;
    
    // Normalize to 0-100 scale (50 is ideal exposure)
    return Math.min(100, Math.max(0, avgMean / 255 * 100));
  }

  private calculateColorBalance(stats: sharp.Stats): number {
    // Calculate color balance based on channel variance
    if (!stats.channels || stats.channels.length < 3) return 50;
    
    const [r, g, b] = stats.channels.slice(0, 3);
    const variance = Math.abs(r.mean - g.mean) + Math.abs(g.mean - b.mean) + Math.abs(r.mean - b.mean);
    
    // Lower variance = better color balance
    return Math.max(0, 100 - (variance / 3));
  }

  private async calculateNoise(buffer: Buffer): Promise<number> {
    try {
      // Use standard deviation to estimate noise
      const { data, info } = await sharp(buffer)
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      
      let sum = 0;
      let sumSquares = 0;
      const totalPixels = data.length;
      
      for (let i = 0; i < totalPixels; i++) {
        sum += data[i];
        sumSquares += data[i] * data[i];
      }
      
      const mean = sum / totalPixels;
      const variance = (sumSquares / totalPixels) - (mean * mean);
      const stdDev = Math.sqrt(variance);
      
      // Lower standard deviation = less noise (inverse scale)
      return Math.max(0, 100 - (stdDev / 255 * 100));
    } catch {
      return 50; // Default moderate noise level
    }
  }

  private calculateCompressionScore(metadata: sharp.Metadata): number {
    // Estimate compression quality based on file size vs resolution
    if (!metadata.size || !metadata.width || !metadata.height) return 50;
    
    const expectedSize = metadata.width * metadata.height * 3; // Uncompressed RGB
    const compressionRatio = metadata.size / expectedSize;
    
    // Higher ratio = less compression = better quality
    return Math.min(100, compressionRatio * 100);
  }

  private determineImageContentType(analysis: any): 'photo' | 'illustration' | 'vector' | 'design' | 'artwork' {
    const contentIndicators = analysis.contentClassification || {};
    
    if (contentIndicators.isPhotographic) return 'photo';
    if (contentIndicators.isVector || contentIndicators.hasCleanLines) return 'vector';
    if (contentIndicators.isDesign || contentIndicators.hasText) return 'design';
    if (contentIndicators.isArtistic) return 'artwork';
    
    return 'illustration';
  }

  private async analyzeVideo(videoUrl: string): Promise<ContentAnalysisResult> {
    // Extract key frames for analysis
    const keyFrames = await this.extractVideoFrames(videoUrl);
    
    // Analyze audio track
    const audioAnalysis = await this.analyzeVideoAudio(videoUrl);
    
    // Analyze visual content of key frames
    const frameAnalyses = await Promise.all(
      keyFrames.map(frame => this.performVisionAnalysis(frame))
    );
    
    // Combine video analysis results
    return this.combineVideoAnalysis(frameAnalyses, audioAnalysis);
  }

  private async extractVideoFrames(videoUrl: string): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const frames: string[] = [];
      
      ffmpeg(videoUrl)
        .screenshots({
          count: 5,
          folder: '/tmp/video-frames',
          filename: 'frame-%03d.png'
        })
        .on('end', () => {
          // Convert frame files to base64 URLs
          const framePromises = Array.from({ length: 5 }, (_, i) => 
            this.fileToDataUrl(`/tmp/video-frames/frame-${String(i + 1).padStart(3, '0')}.png`)
          );
          
          Promise.all(framePromises).then(resolve).catch(reject);
        })
        .on('error', reject);
    });
  }

  private async combineAnalysisResults(components: any): Promise<ContentAnalysisResult> {
    const { technicalQuality, visualAnalysis, contentType } = components;
    
    // Calculate overall quality score
    const qualityScore = this.calculateOverallQuality({
      technical: technicalQuality,
      visual: visualAnalysis
    });
    
    // Generate business value assessment
    const businessValue = this.assessBusinessValue(visualAnalysis, technicalQuality);
    
    // Generate SEO recommendations
    const seoRecommendations = this.generateSEORecommendations(visualAnalysis);
    
    // Detect potential issues
    const warnings = this.detectWarnings(technicalQuality, visualAnalysis);
    
    return {
      contentType,
      category: visualAnalysis.category || 'general',
      subcategory: visualAnalysis.subcategory || '',
      qualityScore,
      technicalQuality,
      visualAnalysis,
      businessValue,
      seoRecommendations,
      warnings,
      confidence: visualAnalysis.confidence || 0.8
    };
  }

  private calculateOverallQuality(analysis: any): number {
    const weights = {
      technical: 0.4,
      visual: 0.3,
      composition: 0.2,
      uniqueness: 0.1
    };
    
    const technicalScore = (
      analysis.technical.sharpness * 0.3 +
      analysis.technical.exposure * 0.2 +
      analysis.technical.colorBalance * 0.2 +
      analysis.technical.noise * 0.15 +
      analysis.technical.compression * 0.15
    );
    
    const visualScore = analysis.visual.overallAppeal || 70;
    const compositionScore = analysis.visual.composition?.score || 60;
    const uniquenessScore = analysis.visual.uniqueness || 50;
    
    return Math.round(
      technicalScore * weights.technical +
      visualScore * weights.visual +
      compositionScore * weights.composition +
      uniquenessScore * weights.uniqueness
    );
  }

  private assessBusinessValue(visual: any, technical: any): BusinessValue {
    const subjects = visual.subjects || [];
    const style = visual.style || {};
    
    // Market demand based on trending subjects and styles
    const marketDemand = this.calculateMarketDemand(subjects, style);
    
    // Commercial potential based on quality and style
    const commercialPotential = Math.min(100, 
      (technical.sharpness + technical.colorBalance) / 2 * 
      (style.professional ? 1.2 : 1.0)
    );
    
    return {
      marketDemand,
      trending: marketDemand > 70,
      commercialPotential,
      stockPhotoSuitability: this.calculateStockSuitability(visual, technical),
      brandingSuitability: this.calculateBrandingSuitability(visual, technical),
      socialMediaSuitability: this.calculateSocialMediaSuitability(visual)
    };
  }

  private calculateMarketDemand(subjects: string[], style: any): number {
    // Trending subjects (this would be updated based on market data)
    const trendingSubjects = new Set([
      'technology', 'business', 'lifestyle', 'health', 'sustainability',
      'remote work', 'ai', 'wellness', 'diversity', 'innovation'
    ]);
    
    const trendingScore = subjects.filter(subject => 
      trendingSubjects.has(subject.toLowerCase())
    ).length * 20;
    
    const styleScore = style.modern ? 20 : 0;
    
    return Math.min(100, trendingScore + styleScore + 30); // Base score
  }

  private calculateStockSuitability(visual: any, technical: any): number {
    const factors = [
      technical.sharpness > 70 ? 25 : 0,
      technical.exposure > 40 && technical.exposure < 80 ? 20 : 0,
      visual.composition?.ruleOfThirds > 60 ? 15 : 0,
      visual.subjects?.length > 0 ? 20 : 0,
      visual.style?.professional ? 20 : 0
    ];
    
    return factors.reduce((sum, score) => sum + score, 0);
  }

  private calculateBrandingSuitability(visual: any, technical: any): number {
    const factors = [
      visual.style?.minimalist ? 30 : 0,
      visual.style?.modern ? 25 : 0,
      technical.colorBalance > 70 ? 20 : 0,
      visual.composition?.balance > 60 ? 15 : 0,
      visual.colors?.temperature === 'neutral' ? 10 : 0
    ];
    
    return factors.reduce((sum, score) => sum + score, 0);
  }

  private calculateSocialMediaSuitability(visual: any): number {
    const factors = [
      visual.emotions?.includes('positive') ? 25 : 0,
      visual.colors?.vibrant ? 20 : 0,
      visual.subjects?.includes('people') ? 20 : 0,
      visual.style?.engaging ? 20 : 0,
      visual.composition?.dynamic ? 15 : 0
    ];
    
    return factors.reduce((sum, score) => sum + score, 0);
  }

  private generateSEORecommendations(visual: any): SEORecommendations {
    const subjects = visual.subjects || [];
    const colors = visual.colors?.dominant || [];
    const style = visual.style || {};
    
    // Generate keywords based on content
    const suggestedKeywords = [
      ...subjects,
      ...colors.map((color: string) => `${color} color`),
      style.artistic && style.artistic !== 'unknown' ? style.artistic : null,
      style.modern ? 'modern' : null,
      style.minimalist ? 'minimalist' : null
    ].filter(Boolean);
    
    // Generate tags
    const suggestedTags = [
      ...subjects.slice(0, 5),
      ...colors.slice(0, 3),
      visual.emotions?.[0]
    ].filter(Boolean);
    
    // Generate categories
    const suggestedCategories = [
      visual.category,
      style.artistic,
      subjects[0]
    ].filter(Boolean);
    
    return {
      suggestedKeywords: suggestedKeywords.slice(0, 10),
      suggestedTags: suggestedTags.slice(0, 8),
      suggestedCategories: suggestedCategories.slice(0, 3),
      altTextSuggestion: this.generateAltText(subjects, visual),
      titleSuggestion: this.generateTitle(subjects, style),
      descriptionSuggestion: this.generateDescription(visual)
    };
  }

  private generateAltText(subjects: string[], visual: any): string {
    const mainSubject = subjects[0] || 'image';
    const style = visual.style?.artistic || '';
    const mood = visual.emotions?.[0] || '';
    
    return `${style} ${mainSubject} with ${mood} mood`.trim();
  }

  private generateTitle(subjects: string[], style: any): string {
    const mainSubject = subjects[0] || 'Image';
    const styleDesc = style.modern ? 'Modern' : style.minimalist ? 'Minimalist' : '';
    
    return `${styleDesc} ${mainSubject}`.trim();
  }

  private generateDescription(visual: any): string {
    const elements = [
      visual.subjects?.join(', '),
      visual.colors?.dominant?.join(' and ') + ' colors',
      visual.style?.artistic,
      visual.emotions?.[0] + ' mood'
    ].filter(Boolean);
    
    return elements.join(' featuring ');
  }

  private detectWarnings(technical: any, visual: any): string[] {
    const warnings: string[] = [];
    
    if (technical.sharpness < 30) warnings.push('Image appears blurry or out of focus');
    if (technical.exposure < 20 || technical.exposure > 90) warnings.push('Poor exposure detected');
    if (technical.noise > 70) warnings.push('High noise levels detected');
    if (technical.compression < 30) warnings.push('Heavy compression artifacts detected');
    if (visual.subjects?.length === 0) warnings.push('No clear subjects identified');
    if (visual.composition?.balance < 30) warnings.push('Poor composition balance');
    
    return warnings;
  }
}
```

### 1.2 Duplicate Detection System
```typescript
// src/lib/ai/duplicateDetector.ts
import { createHash } from 'crypto';

interface DuplicateResult {
  isDuplicate: boolean;
  similarFiles: SimilarFile[];
  confidence: number;
}

interface SimilarFile {
  id: string;
  url: string;
  similarity: number;
  type: 'exact' | 'near' | 'similar';
}

export class DuplicateDetector {
  private readonly similarityThreshold = 0.85;
  private readonly nearDuplicateThreshold = 0.95;

  async detectDuplicates(
    fileUrl: string, 
    fileBuffer: Buffer,
    mimeType: string
  ): Promise<DuplicateResult> {
    // Generate multiple hashes for different levels of similarity
    const hashes = await this.generateFileHashes(fileBuffer, mimeType);
    
    // Check for exact duplicates
    const exactDuplicates = await this.findExactDuplicates(hashes.md5);
    if (exactDuplicates.length > 0) {
      return {
        isDuplicate: true,
        similarFiles: exactDuplicates.map(file => ({
          ...file,
          type: 'exact' as const,
          similarity: 1.0
        })),
        confidence: 1.0
      };
    }
    
    // Check for near duplicates using perceptual hashing
    const nearDuplicates = await this.findNearDuplicates(hashes.perceptual);
    
    // Check for similar content using embedding similarity
    const similarContent = await this.findSimilarContent(fileUrl, mimeType);
    
    const allSimilar = [...nearDuplicates, ...similarContent];
    const maxSimilarity = Math.max(...allSimilar.map(f => f.similarity), 0);
    
    return {
      isDuplicate: maxSimilarity >= this.nearDuplicateThreshold,
      similarFiles: allSimilar,
      confidence: maxSimilarity
    };
  }

  private async generateFileHashes(buffer: Buffer, mimeType: string): Promise<{
    md5: string;
    sha256: string;
    perceptual: string;
  }> {
    const md5 = createHash('md5').update(buffer).digest('hex');
    const sha256 = createHash('sha256').update(buffer).digest('hex');
    
    let perceptual = '';
    if (mimeType.startsWith('image/')) {
      perceptual = await this.generatePerceptualHash(buffer);
    }
    
    return { md5, sha256, perceptual };
  }

  private async generatePerceptualHash(imageBuffer: Buffer): Promise<string> {
    try {
      // Resize to 8x8 grayscale for pHash
      const { data } = await sharp(imageBuffer)
        .resize(8, 8)
        .greyscale()
        .raw()
        .toBuffer({ resolveWithObject: true });
      
      // Calculate average
      const average = data.reduce((sum, pixel) => sum + pixel, 0) / data.length;
      
      // Generate hash based on average comparison
      let hash = '';
      for (let i = 0; i < data.length; i++) {
        hash += data[i] > average ? '1' : '0';
      }
      
      return hash;
    } catch {
      return '';
    }
  }

  private async findExactDuplicates(md5Hash: string): Promise<SimilarFile[]> {
    const query = `
      SELECT qi.id, qi.url, aar.file_url
      FROM queue_items qi
      LEFT JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
      WHERE qi.metadata->>'md5Hash' = $1
    `;
    
    const result = await database.query(query, [md5Hash]);
    
    return result.rows.map(row => ({
      id: row.id,
      url: row.file_url || row.url,
      similarity: 1.0
    }));
  }

  private async findNearDuplicates(perceptualHash: string): Promise<SimilarFile[]> {
    if (!perceptualHash) return [];
    
    const query = `
      SELECT qi.id, qi.url, aar.file_url, qi.metadata->>'perceptualHash' as p_hash
      FROM queue_items qi
      LEFT JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
      WHERE qi.metadata->>'perceptualHash' IS NOT NULL
    `;
    
    const result = await database.query(query);
    const similar: SimilarFile[] = [];
    
    for (const row of result.rows) {
      const similarity = this.calculateHammingDistance(perceptualHash, row.p_hash);
      if (similarity >= this.similarityThreshold) {
        similar.push({
          id: row.id,
          url: row.file_url || row.url,
          similarity,
          type: similarity >= this.nearDuplicateThreshold ? 'near' : 'similar'
        });
      }
    }
    
    return similar.sort((a, b) => b.similarity - a.similarity);
  }

  private calculateHammingDistance(hash1: string, hash2: string): number {
    if (hash1.length !== hash2.length) return 0;
    
    let differences = 0;
    for (let i = 0; i < hash1.length; i++) {
      if (hash1[i] !== hash2[i]) differences++;
    }
    
    return 1 - (differences / hash1.length);
  }

  private async findSimilarContent(fileUrl: string, mimeType: string): Promise<SimilarFile[]> {
    if (!mimeType.startsWith('image/')) return [];
    
    try {
      // Generate embedding for the image
      const embedding = await this.generateImageEmbedding(fileUrl);
      
      // Find similar embeddings in database
      const query = `
        SELECT qi.id, qi.url, aar.file_url,
               (aar.metadata->>'embedding')::vector <=> $1::vector as distance
        FROM queue_items qi
        JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
        WHERE aar.metadata->>'embedding' IS NOT NULL
        ORDER BY distance ASC
        LIMIT 10
      `;
      
      const result = await database.query(query, [JSON.stringify(embedding)]);
      
      return result.rows
        .filter(row => row.distance < 0.3) // Similarity threshold
        .map(row => ({
          id: row.id,
          url: row.file_url || row.url,
          similarity: 1 - row.distance,
          type: 'similar' as const
        }));
    } catch {
      return [];
    }
  }

  private async generateImageEmbedding(imageUrl: string): Promise<number[]> {
    // This would integrate with a vision embedding model
    // For now, return a placeholder
    return new Array(512).fill(0).map(() => Math.random());
  }
}
```

## 2. Auto-Tagging System

### 2.1 Intelligent Tag Generation
```typescript
// src/lib/ai/autoTagger.ts
interface TagSuggestion {
  tag: string;
  confidence: number;
  source: 'ai' | 'metadata' | 'filename' | 'content';
  category: 'subject' | 'style' | 'color' | 'emotion' | 'technical';
}

export class AutoTagger {
  private readonly tagCategories = {
    subjects: ['person', 'animal', 'object', 'landscape', 'building', 'vehicle'],
    styles: ['modern', 'vintage', 'minimalist', 'abstract', 'realistic', 'artistic'],
    colors: ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black', 'white'],
    emotions: ['happy', 'sad', 'energetic', 'calm', 'dramatic', 'peaceful', 'exciting'],
    technical: ['high-resolution', 'professional', 'studio-lighting', 'natural-light']
  };

  async generateTags(
    analysisResult: any,
    filename: string,
    metadata: any
  ): Promise<TagSuggestion[]> {
    const suggestions: TagSuggestion[] = [];
    
    // Extract tags from AI analysis
    if (analysisResult.subjects) {
      suggestions.push(...this.extractSubjectTags(analysisResult.subjects));
    }
    
    if (analysisResult.colors) {
      suggestions.push(...this.extractColorTags(analysisResult.colors));
    }
    
    if (analysisResult.emotions) {
      suggestions.push(...this.extractEmotionTags(analysisResult.emotions));
    }
    
    if (analysisResult.style) {
      suggestions.push(...this.extractStyleTags(analysisResult.style));
    }
    
    // Extract tags from filename
    suggestions.push(...this.extractFilenameBasedTags(filename));
    
    // Extract tags from metadata
    if (metadata) {
      suggestions.push(...this.extractMetadataTags(metadata));
    }
    
    // Filter and rank suggestions
    return this.rankAndFilterTags(suggestions);
  }

  private extractSubjectTags(subjects: string[]): TagSuggestion[] {
    return subjects.map(subject => ({
      tag: subject.toLowerCase(),
      confidence: 0.9,
      source: 'ai' as const,
      category: 'subject' as const
    }));
  }

  private extractColorTags(colors: any): TagSuggestion[] {
    const colorTags: TagSuggestion[] = [];
    
    if (colors.dominant) {
      colorTags.push(...colors.dominant.slice(0, 3).map((color: string) => ({
        tag: color.toLowerCase(),
        confidence: 0.8,
        source: 'ai' as const,
        category: 'color' as const
      })));
    }
    
    if (colors.temperature) {
      colorTags.push({
        tag: `${colors.temperature}-colors`,
        confidence: 0.7,
        source: 'ai' as const,
        category: 'color' as const
      });
    }
    
    return colorTags;
  }

  private extractEmotionTags(emotions: string[]): TagSuggestion[] {
    return emotions.slice(0, 2).map(emotion => ({
      tag: emotion.toLowerCase(),
      confidence: 0.75,
      source: 'ai' as const,
      category: 'emotion' as const
    }));
  }

  private extractStyleTags(style: any): TagSuggestion[] {
    const styleTags: TagSuggestion[] = [];
    
    if (style.artistic && style.artistic !== 'unknown') {
      styleTags.push({
        tag: style.artistic.toLowerCase(),
        confidence: 0.8,
        source: 'ai' as const,
        category: 'style' as const
      });
    }
    
    if (style.modern) {
      styleTags.push({
        tag: 'modern',
        confidence: 0.7,
        source: 'ai' as const,
        category: 'style' as const
      });
    }
    
    if (style.minimalist) {
      styleTags.push({
        tag: 'minimalist',
        confidence: 0.7,
        source: 'ai' as const,
        category: 'style' as const
      });
    }
    
    return styleTags;
  }

  private extractFilenameBasedTags(filename: string): TagSuggestion[] {
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, '');
    const words = nameWithoutExt
      .split(/[_\-\s]+/)
      .filter(word => word.length > 2)
      .map(word => word.toLowerCase());
    
    return words.slice(0, 5).map(word => ({
      tag: word,
      confidence: 0.6,
      source: 'filename' as const,
      category: 'subject' as const
    }));
  }

  private extractMetadataTags(metadata: any): TagSuggestion[] {
    const tags: TagSuggestion[] = [];
    
    // Camera/device tags
    if (metadata.camera_make) {
      tags.push({
        tag: metadata.camera_make.toLowerCase(),
        confidence: 0.9,
        source: 'metadata' as const,
        category: 'technical' as const
      });
    }
    
    // Location tags
    if (metadata.location_name) {
      tags.push({
        tag: metadata.location_name.toLowerCase(),
        confidence: 0.8,
        source: 'metadata' as const,
        category: 'subject' as const
      });
    }
    
    // Quality-based tags
    if (metadata.width >= 4000 || metadata.height >= 3000) {
      tags.push({
        tag: 'high-resolution',
        confidence: 1.0,
        source: 'metadata' as const,
        category: 'technical' as const
      });
    }
    
    return tags;
  }

  private rankAndFilterTags(suggestions: TagSuggestion[]): TagSuggestion[] {
    // Remove duplicates and combine confidence scores
    const tagMap = new Map<string, TagSuggestion>();
    
    for (const suggestion of suggestions) {
      const existing = tagMap.get(suggestion.tag);
      if (existing) {
        // Combine confidence scores
        existing.confidence = Math.max(existing.confidence, suggestion.confidence);
      } else {
        tagMap.set(suggestion.tag, suggestion);
      }
    }
    
    // Sort by confidence and return top tags
    return Array.from(tagMap.values())
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 15) // Limit to 15 tags
      .filter(tag => tag.confidence >= 0.5); // Minimum confidence threshold
  }

  async learnFromUserFeedback(
    fileId: string,
    suggestedTags: string[],
    approvedTags: string[],
    rejectedTags: string[]
  ): Promise<void> {
    // Store feedback for model improvement
    const feedback = {
      fileId,
      suggested: suggestedTags,
      approved: approvedTags,
      rejected: rejectedTags,
      timestamp: new Date()
    };
    
    await database.query(`
      INSERT INTO tag_feedback (file_id, feedback_data, created_at)
      VALUES ($1, $2, $3)
    `, [fileId, JSON.stringify(feedback), feedback.timestamp]);
    
    // Update tag confidence scores based on feedback
    await this.updateTagConfidenceScores(approvedTags, rejectedTags);
  }

  private async updateTagConfidenceScores(
    approvedTags: string[],
    rejectedTags: string[]
  ): Promise<void> {
    // Increase confidence for approved tags
    for (const tag of approvedTags) {
      await database.query(`
        UPDATE tag_confidence_scores 
        SET approval_count = approval_count + 1,
            confidence = LEAST(1.0, confidence + 0.05)
        WHERE tag_name = $1
      `, [tag]);
    }
    
    // Decrease confidence for rejected tags
    for (const tag of rejectedTags) {
      await database.query(`
        UPDATE tag_confidence_scores 
        SET rejection_count = rejection_count + 1,
            confidence = GREATEST(0.0, confidence - 0.03)
        WHERE tag_name = $1
      `, [tag]);
    }
  }
}
```

## 3. Recommendation System

### 3.1 Content-Based Recommendations
```typescript
// src/lib/ai/recommendationEngine.ts
interface RecommendationResult {
  items: RecommendedItem[];
  reasoning: string;
  confidence: number;
}

interface RecommendedItem {
  id: string;
  url: string;
  title: string;
  similarity: number;
  reasons: string[];
}

export class RecommendationEngine {
  async getRecommendations(
    userId: string,
    itemId?: string,
    context?: 'similar' | 'complementary' | 'trending'
  ): Promise<RecommendationResult> {
    if (itemId) {
      return await this.getItemBasedRecommendations(itemId, context);
    } else {
      return await this.getUserBasedRecommendations(userId);
    }
  }

  private async getItemBasedRecommendations(
    itemId: string,
    context: 'similar' | 'complementary' | 'trending' = 'similar'
  ): Promise<RecommendationResult> {
    const sourceItem = await this.getItemAnalysis(itemId);
    if (!sourceItem) {
      throw new Error('Source item not found');
    }
    
    switch (context) {
      case 'similar':
        return await this.findSimilarItems(sourceItem);
      case 'complementary':
        return await this.findComplementaryItems(sourceItem);
      case 'trending':
        return await this.findTrendingItems(sourceItem);
      default:
        return await this.findSimilarItems(sourceItem);
    }
  }

  private async findSimilarItems(sourceItem: any): Promise<RecommendationResult> {
    const query = `
      SELECT 
        qi.id, qi.url, aar.file_url,
        fm.title,
        aar.content_type, aar.category, aar.subcategory,
        aar.subjects, aar.colors, aar.style,
        aar.quality_score,
        (
          -- Calculate similarity score based on multiple factors
          CASE WHEN aar.content_type = $2 THEN 20 ELSE 0 END +
          CASE WHEN aar.category = $3 THEN 15 ELSE 0 END +
          -- Add color similarity (simplified)
          CASE WHEN aar.colors::text ILIKE '%' || $4 || '%' THEN 10 ELSE 0 END +
          -- Add subject similarity  
          CASE WHEN aar.subjects::text ILIKE '%' || $5 || '%' THEN 15 ELSE 0 END +
          -- Quality bonus
          CASE WHEN aar.quality_score >= 70 THEN 10 ELSE 0 END
        ) as similarity_score
      FROM queue_items qi
      JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
      LEFT JOIN file_metadata fm ON qi.id = fm.queue_item_id
      WHERE qi.id != $1
        AND aar.analysis_status = 'completed'
        AND aar.quality_score >= 60
      ORDER BY similarity_score DESC, aar.quality_score DESC
      LIMIT 10
    `;
    
    const result = await database.query(query, [
      sourceItem.id,
      sourceItem.content_type,
      sourceItem.category,
      sourceItem.colors?.dominant?.[0] || '',
      sourceItem.subjects?.[0] || ''
    ]);
    
    const items = result.rows
      .filter(row => row.similarity_score > 30)
      .map(row => ({
        id: row.id,
        url: row.file_url || row.url,
        title: row.title || 'Untitled',
        similarity: row.similarity_score / 100,
        reasons: this.generateSimilarityReasons(sourceItem, row)
      }));
    
    return {
      items,
      reasoning: `Found ${items.length} items similar to your selection based on content type, subjects, and visual style.`,
      confidence: items.length > 0 ? Math.max(...items.map(i => i.similarity)) : 0
    };
  }

  private async findComplementaryItems(sourceItem: any): Promise<RecommendationResult> {
    // Find items that would work well together (opposite colors, different angles, etc.)
    const complementaryColors = this.getComplementaryColors(sourceItem.colors?.dominant || []);
    const complementarySubjects = this.getComplementarySubjects(sourceItem.subjects || []);
    
    const query = `
      SELECT 
        qi.id, qi.url, aar.file_url,
        fm.title,
        aar.content_type, aar.category,
        aar.subjects, aar.colors, aar.quality_score,
        (
          -- Calculate complementary score
          CASE WHEN aar.colors::text ILIKE ANY($2) THEN 25 ELSE 0 END +
          CASE WHEN aar.subjects::text ILIKE ANY($3) THEN 20 ELSE 0 END +
          CASE WHEN aar.content_type != $4 THEN 15 ELSE 0 END +
          CASE WHEN aar.quality_score >= 70 THEN 10 ELSE 0 END
        ) as complementary_score
      FROM queue_items qi
      JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
      LEFT JOIN file_metadata fm ON qi.id = fm.queue_item_id
      WHERE qi.id != $1
        AND aar.analysis_status = 'completed'
        AND aar.quality_score >= 60
      ORDER BY complementary_score DESC
      LIMIT 8
    `;
    
    const result = await database.query(query, [
      sourceItem.id,
      complementaryColors,
      complementarySubjects,
      sourceItem.content_type
    ]);
    
    const items = result.rows
      .filter(row => row.complementary_score > 20)
      .map(row => ({
        id: row.id,
        url: row.file_url || row.url,
        title: row.title || 'Untitled',
        similarity: row.complementary_score / 100,
        reasons: this.generateComplementaryReasons(sourceItem, row)
      }));
    
    return {
      items,
      reasoning: 'Found complementary items that would work well together in a collection or project.',
      confidence: 0.7
    };
  }

  private getComplementaryColors(dominantColors: string[]): string[] {
    const colorWheel = {
      red: 'green',
      green: 'red',
      blue: 'orange',
      orange: 'blue',
      yellow: 'purple',
      purple: 'yellow',
      pink: 'green',
      cyan: 'red'
    };
    
    return dominantColors.map(color => 
      colorWheel[color.toLowerCase() as keyof typeof colorWheel] || color
    );
  }

  private getComplementarySubjects(subjects: string[]): string[] {
    const complementaryMap = {
      'person': ['landscape', 'architecture', 'object'],
      'landscape': ['person', 'animal', 'vehicle'],
      'animal': ['nature', 'landscape', 'person'],
      'object': ['person', 'background', 'texture'],
      'building': ['sky', 'person', 'vehicle']
    };
    
    const complements: string[] = [];
    for (const subject of subjects) {
      const mapped = complementaryMap[subject.toLowerCase() as keyof typeof complementaryMap];
      if (mapped) complements.push(...mapped);
    }
    
    return [...new Set(complements)];
  }

  private generateSimilarityReasons(source: any, target: any): string[] {
    const reasons: string[] = [];
    
    if (source.content_type === target.content_type) {
      reasons.push(`Same content type (${source.content_type})`);
    }
    
    if (source.category === target.category) {
      reasons.push(`Same category (${source.category})`);
    }
    
    const commonSubjects = source.subjects?.filter((s: string) => 
      target.subjects?.includes(s)
    ) || [];
    
    if (commonSubjects.length > 0) {
      reasons.push(`Similar subjects (${commonSubjects.join(', ')})`);
    }
    
    if (target.quality_score >= 80) {
      reasons.push('High quality content');
    }
    
    return reasons;
  }

  private generateComplementaryReasons(source: any, target: any): string[] {
    const reasons: string[] = [];
    
    if (source.content_type !== target.content_type) {
      reasons.push('Different content types work well together');
    }
    
    const sourceColors = source.colors?.dominant || [];
    const targetColors = target.colors?.dominant || [];
    const hasComplementaryColors = sourceColors.some((sc: string) =>
      targetColors.some((tc: string) => this.areComplementaryColors(sc, tc))
    );
    
    if (hasComplementaryColors) {
      reasons.push('Complementary color scheme');
    }
    
    return reasons;
  }

  private areComplementaryColors(color1: string, color2: string): boolean {
    const complementaryPairs = [
      ['red', 'green'], ['blue', 'orange'], ['yellow', 'purple'],
      ['pink', 'green'], ['cyan', 'red']
    ];
    
    return complementaryPairs.some(([c1, c2]) =>
      (color1.includes(c1) && color2.includes(c2)) ||
      (color1.includes(c2) && color2.includes(c1))
    );
  }

  async getUserBasedRecommendations(userId: string): Promise<RecommendationResult> {
    // Analyze user's download history and preferences
    const userProfile = await this.buildUserProfile(userId);
    
    // Find trending content in user's preferred categories
    const trendingItems = await this.findTrendingInCategories(userProfile.preferredCategories);
    
    // Find high-quality items matching user's style preferences
    const styleMatches = await this.findStyleMatches(userProfile.preferredStyles);
    
    // Combine and rank recommendations
    const allRecommendations = [...trendingItems, ...styleMatches];
    const rankedItems = this.rankRecommendations(allRecommendations, userProfile);
    
    return {
      items: rankedItems.slice(0, 12),
      reasoning: 'Personalized recommendations based on your download history and preferences.',
      confidence: 0.8
    };
  }

  private async buildUserProfile(userId: string): Promise<{
    preferredCategories: string[];
    preferredStyles: string[];
    qualityThreshold: number;
    downloadPatterns: any;
  }> {
    const query = `
      SELECT 
        aar.category,
        aar.style,
        aar.quality_score,
        COUNT(*) as frequency
      FROM queue_items qi
      JOIN ai_analysis_results aar ON qi.id = aar.queue_item_id
      JOIN download_queues dq ON qi.queue_id = dq.id
      WHERE dq.user_id = $1
        AND qi.status = 'completed'
        AND qi.created_at >= CURRENT_TIMESTAMP - INTERVAL '90 days'
      GROUP BY aar.category, aar.style, aar.quality_score
      ORDER BY frequency DESC
    `;
    
    const result = await database.query(query, [userId]);
    
    const categoryFreq = new Map<string, number>();
    const styleFreq = new Map<string, number>();
    let totalQuality = 0;
    let qualityCount = 0;
    
    for (const row of result.rows) {
      if (row.category) {
        categoryFreq.set(row.category, (categoryFreq.get(row.category) || 0) + row.frequency);
      }
      
      if (row.style) {
        const styleStr = typeof row.style === 'string' ? row.style : JSON.stringify(row.style);
        styleFreq.set(styleStr, (styleFreq.get(styleStr) || 0) + row.frequency);
      }
      
      if (row.quality_score) {
        totalQuality += row.quality_score * row.frequency;
        qualityCount += row.frequency;
      }
    }
    
    return {
      preferredCategories: Array.from(categoryFreq.keys()).slice(0, 5),
      preferredStyles: Array.from(styleFreq.keys()).slice(0, 3),
      qualityThreshold: qualityCount > 0 ? totalQuality / qualityCount : 70,
      downloadPatterns: {
        totalDownloads: qualityCount,
        avgQuality: qualityCount > 0 ? totalQuality / qualityCount : 0
      }
    };
  }

  private rankRecommendations(items: any[], userProfile: any): RecommendedItem[] {
    return items.map(item => {
      let score = item.base_score || 50;
      
      // Category preference boost
      if (userProfile.preferredCategories.includes(item.category)) {
        score += 20;
      }
      
      // Quality preference boost
      if (item.quality_score >= userProfile.qualityThreshold) {
        score += 15;
      }
      
      // Trending boost
      if (item.trending) {
        score += 10;
      }
      
      return {
        id: item.id,
        url: item.url,
        title: item.title,
        similarity: Math.min(1, score / 100),
        reasons: this.generateRecommendationReasons(item, userProfile)
      };
    })
    .sort((a, b) => b.similarity - a.similarity);
  }

  private generateRecommendationReasons(item: any, userProfile: any): string[] {
    const reasons: string[] = [];
    
    if (userProfile.preferredCategories.includes(item.category)) {
      reasons.push('Matches your preferred category');
    }
    
    if (item.quality_score >= userProfile.qualityThreshold) {
      reasons.push('High quality content');
    }
    
    if (item.trending) {
      reasons.push('Currently trending');
    }
    
    if (item.quality_score >= 85) {
      reasons.push('Premium quality');
    }
    
    return reasons;
  }
}
```

## 4. Quality Assessment System

### 4.1 Multi-Dimensional Quality Scoring
```typescript
// src/lib/ai/qualityAssessment.ts
interface QualityMetrics {
  overall: number;
  technical: TechnicalMetrics;
  aesthetic: AestheticMetrics;
  commercial: CommercialMetrics;
  usability: UsabilityMetrics;
}

interface TechnicalMetrics {
  resolution: number;
  sharpness: number;
  exposure: number;
  colorAccuracy: number;
  noiseLevel: number;
  compression: number;
}

interface AestheticMetrics {
  composition: number;
  colorHarmony: number;
  visualBalance: number;
  creativity: number;
  emotionalImpact: number;
}

interface CommercialMetrics {
  marketAppeal: number;
  trendiness: number;
  versatility: number;
  brandingPotential: number;
  stockPhotoValue: number;
}

interface UsabilityMetrics {
  clarity: number;
  accessibility: number;
  editability: number;
  scalability: number;
}

export class QualityAssessment {
  async assessQuality(
    analysisResult: any,
    technicalData: any,
    marketData?: any
  ): Promise<QualityMetrics> {
    const technical = await this.assessTechnicalQuality(technicalData);
    const aesthetic = await this.assessAestheticQuality(analysisResult);
    const commercial = await this.assessCommercialValue(analysisResult, marketData);
    const usability = await this.assessUsability(analysisResult, technicalData);
    
    // Calculate weighted overall score
    const overall = this.calculateOverallScore({
      technical: technical.average,
      aesthetic: aesthetic.average,
      commercial: commercial.average,
      usability: usability.average
    });
    
    return {
      overall,
      technical,
      aesthetic,
      commercial,
      usability
    };
  }

  private async assessTechnicalQuality(technicalData: any): Promise<TechnicalMetrics & { average: number }> {
    const metrics = {
      resolution: this.scoreResolution(technicalData.width, technicalData.height),
      sharpness: technicalData.sharpness || 50,
      exposure: this.scoreExposure(technicalData.exposure),
      colorAccuracy: technicalData.colorBalance || 50,
      noiseLevel: 100 - (technicalData.noise || 50), // Invert noise (lower is better)
      compression: technicalData.compression || 50
    };
    
    const average = Object.values(metrics).reduce((sum, score) => sum + score, 0) / Object.keys(metrics).length;
    
    return { ...metrics, average };
  }

  private scoreResolution(width: number, height: number): number {
    const totalPixels = width * height;
    
    if (totalPixels >= 25000000) return 100; // 25MP+
    if (totalPixels >= 12000000) return 90;  // 12MP+
    if (totalPixels >= 8000000) return 80;   // 8MP+
    if (totalPixels >= 4000000) return 70;   // 4MP+
    if (totalPixels >= 2000000) return 60;   // 2MP+
    if (totalPixels >= 1000000) return 40;   // 1MP+
    return 20; // Below 1MP
  }

  private scoreExposure(exposure: number): number {
    // Ideal exposure is around 50, with falloff on either side
    const deviation = Math.abs(exposure - 50);
    return Math.max(0, 100 - (deviation * 2));
  }

  private async assessAestheticQuality(analysisResult: any): Promise<AestheticMetrics & { average: number }> {
    const metrics = {
      composition: this.scoreComposition(analysisResult.composition),
      colorHarmony: this.scoreColorHarmony(analysisResult.colors),
      visualBalance: analysisResult.composition?.balance || 50,
      creativity: this.scoreCreativity(analysisResult),
      emotionalImpact: this.scoreEmotionalImpact(analysisResult.emotions)
    };
    
    const average = Object.values(metrics).reduce((sum, score) => sum + score, 0) / Object.keys(metrics).length;
    
    return { ...metrics, average };
  }

  private scoreComposition(composition: any): number {
    if (!composition) return 50;
    
    const factors = [
      composition.ruleOfThirds || 0,
      composition.symmetry || 0,
      composition.balance || 0,
      composition.leadingLines || 0,
      composition.framing || 0
    ];
    
    return factors.reduce((sum, score) => sum + score, 0) / factors.length;
  }

  private scoreColorHarmony(colors: any): number {
    if (!colors) return 50;
    
    const palette = colors.palette || colors.dominant || [];
    
    // Simple harmony scoring based on color relationships
    let harmonyScore = 50;
    
    // Monochromatic bonus
    if (palette.length <= 2) harmonyScore += 20;
    
    // Temperature consistency bonus
    if (colors.temperature !== 'mixed') harmonyScore += 15;
    
    // Avoid too many colors penalty
    if (palette.length > 5) harmonyScore -= 20;
    
    return Math.max(0, Math.min(100, harmonyScore));
  }

  private scoreCreativity(analysisResult: any): number {
    let creativityScore = 40; // Base score
    
    if (analysisResult.style?.unique) creativityScore += 20;
    if (analysisResult.style?.artistic) creativityScore += 15;
    if (analysisResult.composition?.unusual) creativityScore += 15;
    if (analysisResult.subjects?.includes('abstract')) creativityScore += 10;
    
    return Math.min(100, creativityScore);
  }

  private scoreEmotionalImpact(emotions: string[]): number {
    if (!emotions || emotions.length === 0) return 30;
    
    const strongEmotions = ['dramatic', 'inspiring', 'peaceful', 'energetic'];
    const hasStrongEmotion = emotions.some(emotion => 
      strongEmotions.includes(emotion.toLowerCase())
    );
    
    return hasStrongEmotion ? 80 : 60;
  }

  private async assessCommercialValue(
    analysisResult: any,
    marketData?: any
  ): Promise<CommercialMetrics & { average: number }> {
    const metrics = {
      marketAppeal: this.scoreMarketAppeal(analysisResult.subjects, marketData),
      trendiness: this.scoreTrendiness(analysisResult, marketData),
      versatility: this.scoreVersatility(analysisResult),
      brandingPotential: this.scoreBrandingPotential(analysisResult),
      stockPhotoValue: this.scoreStockPhotoValue(analysisResult)
    };
    
    const average = Object.values(metrics).reduce((sum, score) => sum + score, 0) / Object.keys(metrics).length;
    
    return { ...metrics, average };
  }

  private scoreMarketAppeal(subjects: string[], marketData?: any): number {
    const popularSubjects = marketData?.popularSubjects || [
      'business', 'technology', 'lifestyle', 'health', 'education'
    ];
    
    const appealScore = subjects.filter(subject => 
      popularSubjects.includes(subject.toLowerCase())
    ).length * 20;
    
    return Math.min(100, appealScore + 30); // Base appeal
  }

  private scoreTrendiness(analysisResult: any, marketData?: any): number {
    const trendingElements = marketData?.trending || [
      'sustainability', 'remote work', 'ai', 'wellness', 'diversity'
    ];
    
    const subjects = analysisResult.subjects || [];
    const style = analysisResult.style || {};
    
    let trendScore = 30; // Base score
    
    // Check for trending subjects
    const trendingSubjectCount = subjects.filter((subject: string) =>
      trendingElements.some(trend => subject.toLowerCase().includes(trend))
    ).length;
    
    trendScore += trendingSubjectCount * 15;
    
    // Modern style bonus
    if (style.modern) trendScore += 20;
    if (style.minimalist) trendScore += 15;
    
    return Math.min(100, trendScore);
  }

  private scoreVersatility(analysisResult: any): number {
    let versatilityScore = 40;
    
    const subjects = analysisResult.subjects || [];
    const colors = analysisResult.colors || {};
    
    // Multiple subjects increase versatility
    if (subjects.length >= 2) versatilityScore += 15;
    if (subjects.length >= 4) versatilityScore += 10;
    
    // Neutral colors are more versatile
    if (colors.temperature === 'neutral') versatilityScore += 20;
    
    // Simple composition is more versatile
    if (analysisResult.style?.minimalist) versatilityScore += 15;
    
    return Math.min(100, versatilityScore);
  }

  private scoreBrandingPotential(analysisResult: any): number {
    let brandingScore = 30;
    
    const style = analysisResult.style || {};
    const composition = analysisResult.composition || {};
    
    if (style.professional) brandingScore += 25;
    if (style.minimalist) brandingScore += 20;
    if (composition.balance > 70) brandingScore += 15;
    if (analysisResult.colors?.temperature === 'neutral') brandingScore += 10;
    
    return Math.min(100, brandingScore);
  }

  private scoreStockPhotoValue(analysisResult: any): number {
    let stockScore = 20;
    
    const subjects = analysisResult.subjects || [];
    const style = analysisResult.style || {};
    
    // Business/professional subjects
    if (subjects.some((s: string) => ['business', 'office', 'meeting', 'technology'].includes(s))) {
      stockScore += 25;
    }
    
    // People in professional settings
    if (subjects.includes('person') && style.professional) {
      stockScore += 20;
    }
    
    // Generic/broad appeal subjects
    if (subjects.some((s: string) => ['lifestyle', 'health', 'education', 'family'].includes(s))) {
      stockScore += 15;
    }
    
    // High technical quality
    if (analysisResult.technicalQuality?.overall > 80) {
      stockScore += 20;
    }
    
    return Math.min(100, stockScore);
  }

  private async assessUsability(
    analysisResult: any,
    technicalData: any
  ): Promise<UsabilityMetrics & { average: number }> {
    const metrics = {
      clarity: this.scoreClarity(analysisResult, technicalData),
      accessibility: this.scoreAccessibility(analysisResult),
      editability: this.scoreEditability(technicalData),
      scalability: this.scoreScalability(technicalData)
    };
    
    const average = Object.values(metrics).reduce((sum, score) => sum + score, 0) / Object.keys(metrics).length;
    
    return { ...metrics, average };
  }

  private scoreClarity(analysisResult: any, technicalData: any): number {
    let clarityScore = (technicalData.sharpness || 50);
    
    if (analysisResult.subjects?.length > 0) clarityScore += 15;
    if (technicalData.noise < 30) clarityScore += 10;
    
    return Math.min(100, clarityScore);
  }

  private scoreAccessibility(analysisResult: any): number {
    let accessibilityScore = 50;
    
    // Good contrast
    if (analysisResult.colors?.contrast === 'high') accessibilityScore += 25;
    
    // Clear subjects
    if (analysisResult.subjects?.length > 0) accessibilityScore += 15;
    
    // Not too complex
    if (analysisResult.complexity === 'simple' || analysisResult.complexity === 'medium') {
      accessibilityScore += 10;
    }
    
    return Math.min(100, accessibilityScore);
  }

  private scoreEditability(technicalData: any): number {
    let editabilityScore = 40;
    
    // High resolution helps with editing
    if (technicalData.width >= 2000 && technicalData.height >= 1500) {
      editabilityScore += 25;
    }
    
    // Low compression preserves editing potential
    if (technicalData.compression > 70) editabilityScore += 20;
    
    // Low noise helps with editing
    if (technicalData.noise < 20) editabilityScore += 15;
    
    return Math.min(100, editabilityScore);
  }

  private scoreScalability(technicalData: any): number {
    // Vector or high-resolution content scales better
    if (technicalData.isVector) return 100;
    
    const resolution = this.scoreResolution(technicalData.width, technicalData.height);
    return Math.min(100, resolution * 1.2); // Slight boost for scalability
  }

  private calculateOverallScore(scores: {
    technical: number;
    aesthetic: number;
    commercial: number;
    usability: number;
  }): number {
    const weights = {
      technical: 0.3,
      aesthetic: 0.25,
      commercial: 0.25,
      usability: 0.2
    };
    
    return Math.round(
      scores.technical * weights.technical +
      scores.aesthetic * weights.aesthetic +
      scores.commercial * weights.commercial +
      scores.usability * weights.usability
    );
  }
}
```

## 5. AI Model Management

### 5.1 Model Pipeline Manager
```typescript
// src/lib/ai/modelManager.ts
interface ModelConfig {
  name: string;
  version: string;
  endpoint: string;
  apiKey?: string;
  rateLimits: {
    requestsPerMinute: number;
    requestsPerDay: number;
  };
  costPerRequest: number;
  capabilities: string[];
}

export class ModelManager {
  private models: Map<string, ModelConfig> = new Map();
  private requestCounts: Map<string, { minute: number, day: number, lastReset: Date }> = new Map();

  constructor() {
    this.initializeModels();
  }

  private initializeModels(): void {
    const configs: ModelConfig[] = [
      {
        name: 'openai-gpt4-vision',
        version: 'gpt-4-vision-preview',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: process.env.OPENAI_API_KEY,
        rateLimits: { requestsPerMinute: 100, requestsPerDay: 10000 },
        costPerRequest: 0.01,
        capabilities: ['image-analysis', 'content-classification', 'quality-assessment']
      },
      {
        name: 'azure-computer-vision',
        version: 'v3.2',
        endpoint: 'https://api.cognitive.microsoft.com/vision/v3.2',
        apiKey: process.env.AZURE_VISION_KEY,
        rateLimits: { requestsPerMinute: 20, requestsPerDay: 5000 },
        costPerRequest: 0.001,
        capabilities: ['object-detection', 'ocr', 'face-detection']
      },
      {
        name: 'google-vision',
        version: 'v1',
        endpoint: 'https://vision.googleapis.com/v1',
        apiKey: process.env.GOOGLE_VISION_KEY,
        rateLimits: { requestsPerMinute: 600, requestsPerDay: 50000 },
        costPerRequest: 0.0015,
        capabilities: ['label-detection', 'text-detection', 'landmark-detection']
      }
    ];
    
    configs.forEach(config => this.models.set(config.name, config));
  }

  async selectOptimalModel(
    capability: string,
    priority: 'cost' | 'quality' | 'speed' = 'quality'
  ): Promise<ModelConfig | null> {
    const availableModels = Array.from(this.models.values())
      .filter(model => model.capabilities.includes(capability))
      .filter(model => this.isWithinRateLimit(model.name));
    
    if (availableModels.length === 0) return null;
    
    switch (priority) {
      case 'cost':
        return availableModels.sort((a, b) => a.costPerRequest - b.costPerRequest)[0];
      case 'speed':
        return availableModels.sort((a, b) => b.rateLimits.requestsPerMinute - a.rateLimits.requestsPerMinute)[0];
      case 'quality':
      default:
        // Return the most capable model (OpenAI for quality)
        return availableModels.find(m => m.name.includes('openai')) || availableModels[0];
    }
  }

  private isWithinRateLimit(modelName: string): boolean {
    const model = this.models.get(modelName);
    if (!model) return false;
    
    const counts = this.requestCounts.get(modelName);
    if (!counts) return true;
    
    const now = new Date();
    const minutesSinceReset = (now.getTime() - counts.lastReset.getTime()) / (1000 * 60);
    
    if (minutesSinceReset >= 1) {
      // Reset minute counter
      counts.minute = 0;
      counts.lastReset = now;
    }
    
    return counts.minute < model.rateLimits.requestsPerMinute &&
           counts.day < model.rateLimits.requestsPerDay;
  }

  async recordRequest(modelName: string): Promise<void> {
    const counts = this.requestCounts.get(modelName) || {
      minute: 0,
      day: 0,
      lastReset: new Date()
    };
    
    counts.minute++;
    counts.day++;
    
    this.requestCounts.set(modelName, counts);
    
    // Store usage metrics
    await this.recordUsageMetrics(modelName);
  }

  private async recordUsageMetrics(modelName: string): Promise<void> {
    const model = this.models.get(modelName);
    if (!model) return;
    
    await database.query(`
      INSERT INTO ai_model_usage (
        model_name, timestamp, cost, capability_used
      ) VALUES ($1, CURRENT_TIMESTAMP, $2, $3)
    `, [modelName, model.costPerRequest, 'analysis']);
  }

  async getUsageStatistics(): Promise<{
    totalRequests: number;
    totalCost: number;
    modelBreakdown: any[];
  }> {
    const query = `
      SELECT 
        model_name,
        COUNT(*) as requests,
        SUM(cost) as total_cost,
        AVG(cost) as avg_cost
      FROM ai_model_usage
      WHERE timestamp >= CURRENT_TIMESTAMP - INTERVAL '30 days'
      GROUP BY model_name
      ORDER BY requests DESC
    `;
    
    const result = await database.query(query);
    
    const totalRequests = result.rows.reduce((sum, row) => sum + parseInt(row.requests), 0);
    const totalCost = result.rows.reduce((sum, row) => sum + parseFloat(row.total_cost), 0);
    
    return {
      totalRequests,
      totalCost,
      modelBreakdown: result.rows
    };
  }
}
```

## 6. Intelligent Automation

### 6.1 Smart Queue Management
```typescript
// src/lib/ai/smartQueue.ts
interface QueueOptimization {
  reorderedItems: string[];
  estimatedTime: number;
  reasoning: string;
}

export class SmartQueueManager {
  async optimizeQueue(queueId: string): Promise<QueueOptimization> {
    const items = await this.getQueueItems(queueId);
    const userPreferences = await this.getUserPreferences(queueId);
    
    // Score and rank items based on multiple factors
    const scoredItems = await Promise.all(
      items.map(item => this.scoreQueueItem(item, userPreferences))
    );
    
    // Sort by priority score
    const optimizedOrder = scoredItems
      .sort((a, b) => b.priorityScore - a.priorityScore)
      .map(item => item.id);
    
    const estimatedTime = this.calculateEstimatedTime(scoredItems);
    
    return {
      reorderedItems: optimizedOrder,
      estimatedTime,
      reasoning: this.generateOptimizationReasoning(scoredItems)
    };
  }

  private async scoreQueueItem(item: any, preferences: any): Promise<any> {
    let score = 0;
    
    // File size factor (smaller files first for quick wins)
    const sizeScore = item.file_size ? Math.max(0, 50 - (item.file_size / (1024 * 1024))) : 25;
    score += sizeScore * 0.2;
    
    // User priority
    const priorityMultiplier = {
      'urgent': 4,
      'high': 3,
      'normal': 2,
      'low': 1
    };
    score += 25 * (priorityMultiplier[item.priority] || 2);
    
    // Quality prediction (if available from previous analysis)
    if (item.predicted_quality) {
      score += item.predicted_quality * 0.3;
    }
    
    // Source reliability
    const sourceScore = await this.getSourceReliabilityScore(item.source_site);
    score += sourceScore * 0.2;
    
    // Time-based factors
    const hoursSinceAdded = (Date.now() - new Date(item.created_at).getTime()) / (1000 * 60 * 60);
    if (hoursSinceAdded > 24) score += 10; // Boost older items
    
    return {
      ...item,
      priorityScore: Math.round(score)
    };
  }

  private async getSourceReliabilityScore(sourceSite: string): Promise<number> {
    if (!sourceSite) return 50;
    
    const query = `
      SELECT 
        AVG(CASE WHEN qi.status = 'completed' THEN 100 ELSE 0 END) as success_rate,
        COUNT(*) as total_attempts
      FROM queue_items qi
      WHERE qi.source_site = $1
        AND qi.created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
    `;
    
    const result = await database.query(query, [sourceSite]);
    const row = result.rows[0];
    
    if (!row || row.total_attempts < 10) return 50; // Neutral score for new/unknown sources
    
    return Math.round(row.success_rate);
  }

  private calculateEstimatedTime(items: any[]): number {
    const avgDownloadSpeed = 1024 * 1024; // 1MB/s assumption
    const totalSize = items.reduce((sum, item) => sum + (item.file_size || 0), 0);
    
    return Math.round(totalSize / avgDownloadSpeed);
  }

  private generateOptimizationReasoning(items: any[]): string {
    const factors: string[] = [];
    
    const urgentCount = items.filter(i => i.priority === 'urgent').length;
    if (urgentCount > 0) {
      factors.push(`${urgentCount} urgent items prioritized`);
    }
    
    const smallFilesFirst = items.slice(0, 5).every(i => (i.file_size || 0) < 5 * 1024 * 1024);
    if (smallFilesFirst) {
      factors.push('Small files prioritized for quick completion');
    }
    
    const reliableSources = items.filter(i => (i.sourceScore || 0) > 80).length;
    if (reliableSources > 0) {
      factors.push(`${reliableSources} items from reliable sources prioritized`);
    }
    
    return factors.join(', ') || 'Queue optimized based on file size and priority';
  }

  async predictDownloadSuccess(item: any): Promise<{
    successProbability: number;
    factors: string[];
  }> {
    let probability = 0.7; // Base probability
    const factors: string[] = [];
    
    // Source reliability
    const sourceScore = await this.getSourceReliabilityScore(item.source_site);
    if (sourceScore > 80) {
      probability += 0.15;
      factors.push('Reliable source');
    } else if (sourceScore < 50) {
      probability -= 0.2;
      factors.push('Unreliable source');
    }
    
    // File size factor
    if (item.file_size && item.file_size > 50 * 1024 * 1024) {
      probability -= 0.1;
      factors.push('Large file size');
    }
    
    // URL characteristics
    if (item.url.includes('cdn') || item.url.includes('static')) {
      probability += 0.1;
      factors.push('CDN/static URL');
    }
    
    // Previous retry attempts
    if (item.retry_count > 0) {
      probability -= 0.05 * item.retry_count;
      factors.push(`${item.retry_count} previous attempts`);
    }
    
    return {
      successProbability: Math.max(0.1, Math.min(0.95, probability)),
      factors
    };
  }
}
```

This comprehensive AI/ML integration design provides intelligent content analysis, quality assessment, duplicate detection, auto-tagging, recommendations, and smart queue management. The system is designed to learn from user feedback and continuously improve its accuracy and usefulness.
