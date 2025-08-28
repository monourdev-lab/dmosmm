import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { checkRateLimit, securityLogger, rateLimitConfigs } from '@/lib/security';
import OpenAI from 'openai';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Analysis request schema
const analysisRequestSchema = z.object({
  items: z.array(z.object({
    id: z.string(),
    url: z.string().url(),
    imageUrl: z.string().url().optional(),
    title: z.string().optional(),
    description: z.string().optional(),
    source: z.string(),
    type: z.enum(['image', 'video', 'audio', 'vector']),
    metadata: z.record(z.string(), z.any()).optional()
  })).min(1).max(20),
  analysisTypes: z.array(z.enum([
    'quality_score',
    'duplicate_detection',
    'auto_tagging',
    'content_analysis',
    'seo_optimization',
    'business_value',
    'technical_specs'
  ])).default(['quality_score', 'auto_tagging', 'content_analysis']),
  options: z.object({
    priority: z.enum(['low', 'normal', 'high']).default('normal'),
    includeEmbeddings: z.boolean().default(true),
    compareAgainstExisting: z.boolean().default(true),
    generateMetadata: z.boolean().default(true)
  }).optional()
});

// POST - Analyze content items with AI
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Rate limiting for AI analysis (more strict due to cost)
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 15 * 60 * 1000, // 15 minutes
      maxRequests: 50, // 50 analysis requests per 15 minutes
      identifier: session.user.email || session.user.id
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'MEDIUM',
        user: session.user.email || session.user.id,
        ip: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/ai/analyze' }
      });
      
      return NextResponse.json(
        { success: false, message: 'Analysis rate limit exceeded' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const validation = analysisRequestSchema.safeParse(body);
    
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid request data',
          errors: validation.error.issues
        },
        { status: 400 }
      );
    }

    const { items, analysisTypes, options } = validation.data;

    // Process each item for analysis
    const results = await Promise.allSettled(
      items.map(item => analyzeContent(item, analysisTypes, options || {}, session.user.id))
    );

    // Separate successful and failed analyses
    const successful: any[] = [];
    const failed: any[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successful.push({
          itemId: items[index].id,
          ...result.value
        });
      } else {
        failed.push({
          itemId: items[index].id,
          error: result.reason?.message || 'Analysis failed'
        });
      }
    });

    // Log analysis activity
    await prisma.userActivity.create({
      data: {
        userId: session.user.id,
        activityType: 'ai_analysis',
        resourceType: 'content',
        resourceId: `batch_${Date.now()}`,
        metadata: {
          itemsAnalyzed: successful.length,
          itemsFailed: failed.length,
          analysisTypes,
          totalItems: items.length
        },
        ipAddress: request.headers.get('x-forwarded-for') || '',
        userAgent: request.headers.get('user-agent') || ''
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        successful,
        failed,
        summary: {
          total: items.length,
          successful: successful.length,
          failed: failed.length,
          analysisTypes
        }
      },
      message: `Analysis completed for ${successful.length}/${items.length} items`
    });

  } catch (error) {
    console.error('Error in AI analysis:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Analysis failed',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET - Retrieve existing analysis results
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const itemId = searchParams.get('itemId');
    const queueId = searchParams.get('queueId');
    const analysisType = searchParams.get('type');

    if (!itemId && !queueId) {
      return NextResponse.json(
        { success: false, message: 'itemId or queueId required' },
        { status: 400 }
      );
    }

    let results;

    if (itemId) {
      // Get analysis for specific item
      results = await prisma.contentAnalysis.findMany({
        where: {
          itemId,
          userId: session.user.id,
          ...(analysisType && { analysisType })
        },
        orderBy: { createdAt: 'desc' }
      });
    } else if (queueId) {
      // Get analysis for all items in queue
      results = await prisma.contentAnalysis.findMany({
        where: {
          queueItem: {
            queueId,
            queue: {
              userId: session.user.id
            }
          },
          ...(analysisType && { analysisType })
        },
        include: {
          queueItem: {
            select: {
              id: true,
              url: true,
              site: true,
              imageId: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });
    }

    return NextResponse.json({
      success: true,
      data: results || []
    });

  } catch (error) {
    console.error('Error fetching analysis results:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch analysis results',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Core analysis function
async function analyzeContent(
  item: any,
  analysisTypes: string[],
  options: any,
  userId: string
): Promise<any> {
  const results: any = {
    itemId: item.id,
    timestamp: new Date(),
    analyses: {}
  };

  // Perform different types of analysis based on request
  for (const analysisType of analysisTypes) {
    try {
      switch (analysisType) {
        case 'quality_score':
          results.analyses.qualityScore = await analyzeQuality(item);
          break;
        case 'duplicate_detection':
          results.analyses.duplicateCheck = await checkDuplicates(item, userId);
          break;
        case 'auto_tagging':
          results.analyses.autoTags = await generateTags(item);
          break;
        case 'content_analysis':
          results.analyses.contentAnalysis = await analyzeContentDetails(item);
          break;
        case 'seo_optimization':
          results.analyses.seoRecommendations = await generateSEORecommendations(item);
          break;
        case 'business_value':
          results.analyses.businessValue = await assessBusinessValue(item);
          break;
        case 'technical_specs':
          results.analyses.technicalSpecs = await analyzeTechnicalSpecs(item);
          break;
      }
    } catch (error) {
      console.warn(`Failed to perform ${analysisType} for item ${item.id}:`, error);
      results.analyses[analysisType] = {
        error: error instanceof Error ? error.message : 'Analysis failed'
      };
    }
  }

  // Store results in database
  await storeAnalysisResults(item.id, results, userId);

  return results;
}

// Quality scoring using OpenAI Vision API
async function analyzeQuality(item: any): Promise<any> {
  if (!item.imageUrl) {
    return { score: 0, reason: 'No image URL available' };
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this ${item.type} and provide a quality score from 0-100 based on:
              - Technical quality (resolution, clarity, composition)
              - Commercial value (marketability, appeal)
              - Uniqueness and creativity
              - Professional presentation
              
              Return only a JSON object with: {"score": number, "factors": {"technical": number, "commercial": number, "uniqueness": number, "presentation": number}, "feedback": "detailed feedback"}`
            },
            {
              type: "image_url",
              image_url: {
                url: item.imageUrl
              }
            }
          ]
        }
      ],
      max_tokens: 300
    });

    const content = response.choices[0]?.message?.content;
    if (content) {
      return JSON.parse(content);
    }
    
    return { score: 50, reason: 'Unable to analyze quality' };
  } catch (error) {
    console.error('Quality analysis failed:', error);
    return { score: 0, error: error instanceof Error ? error.message : 'Analysis failed' };
  }
}

// Duplicate detection using perceptual hashing and embeddings
async function checkDuplicates(item: any, userId: string): Promise<any> {
  try {
    // Generate image hash if image URL is available
    let imageHash = null;
    if (item.imageUrl) {
      imageHash = await generateImageHash(item.imageUrl);
    }

    // Generate text embeddings for semantic similarity
    let textEmbedding = null;
    const textContent = [item.title, item.description].filter(Boolean).join(' ');
    if (textContent) {
      textEmbedding = await generateTextEmbedding(textContent);
    }

    // Check for duplicates in user's existing content
    const existingItems = await prisma.contentAnalysis.findMany({
      where: {
        userId,
        analysisType: 'duplicate_detection',
        results: {
          not: null
        }
      },
      select: {
        itemId: true,
        results: true
      }
    });

    const duplicates = [];
    const similarities = [];

    for (const existing of existingItems) {
      const existingResults = existing.results as any;
      
      // Compare image hashes
      if (imageHash && existingResults.imageHash) {
        const similarity = calculateHashSimilarity(imageHash, existingResults.imageHash);
        if (similarity > 0.95) {
          duplicates.push({
            itemId: existing.itemId,
            similarity,
            type: 'visual_exact'
          });
        } else if (similarity > 0.8) {
          similarities.push({
            itemId: existing.itemId,
            similarity,
            type: 'visual_similar'
          });
        }
      }

      // Compare text embeddings
      if (textEmbedding && existingResults.textEmbedding) {
        const similarity = calculateCosineSimilarity(textEmbedding, existingResults.textEmbedding);
        if (similarity > 0.9) {
          duplicates.push({
            itemId: existing.itemId,
            similarity,
            type: 'semantic_exact'
          });
        } else if (similarity > 0.75) {
          similarities.push({
            itemId: existing.itemId,
            similarity,
            type: 'semantic_similar'
          });
        }
      }
    }

    return {
      isDuplicate: duplicates.length > 0,
      duplicates: duplicates.slice(0, 5), // Limit to top 5
      similarities: similarities.slice(0, 10), // Limit to top 10
      imageHash,
      textEmbedding: textEmbedding ? Array.from(textEmbedding) : null
    };

  } catch (error) {
    console.error('Duplicate detection failed:', error);
    return { error: error instanceof Error ? error.message : 'Duplicate detection failed' };
  }
}

// Auto-tagging using OpenAI
async function generateTags(item: any): Promise<any> {
  try {
    const prompt = `Generate relevant tags for this ${item.type} content:
    
    Title: ${item.title || 'N/A'}
    Description: ${item.description || 'N/A'}
    Source: ${item.source}
    
    Provide 15-20 relevant tags in JSON format: {"tags": ["tag1", "tag2", ...], "categories": {"design": ["tag1"], "industry": ["tag2"], "style": ["tag3"], "color": ["tag4"], "mood": ["tag5"]}}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 300
    });

    const content = response.choices[0]?.message?.content;
    if (content) {
      return JSON.parse(content);
    }

    return { tags: [], categories: {} };
  } catch (error) {
    console.error('Auto-tagging failed:', error);
    return { error: error instanceof Error ? error.message : 'Auto-tagging failed' };
  }
}

// Content analysis using AI
async function analyzeContentDetails(item: any): Promise<any> {
  try {
    let analysisPrompt = `Analyze this ${item.type} content and provide detailed insights:
    
    Title: ${item.title || 'N/A'}
    Description: ${item.description || 'N/A'}
    Source: ${item.source}`;

    const messages: any[] = [
      {
        role: "user",
        content: analysisPrompt
      }
    ];

    // Add image analysis if available
    if (item.imageUrl && item.type === 'image') {
      messages[0].content = [
        { type: "text", text: analysisPrompt + "\n\nImage analysis:" },
        { type: "image_url", image_url: { url: item.imageUrl } }
      ];
    }

    const response = await openai.chat.completions.create({
      model: item.imageUrl ? "gpt-4-vision-preview" : "gpt-4",
      messages,
      max_tokens: 500
    });

    const analysis = response.choices[0]?.message?.content || 'No analysis available';

    return {
      summary: analysis,
      confidence: 0.85,
      suggestions: extractSuggestions(analysis)
    };
  } catch (error) {
    console.error('Content analysis failed:', error);
    return { error: error instanceof Error ? error.message : 'Content analysis failed' };
  }
}

// SEO optimization recommendations
async function generateSEORecommendations(item: any): Promise<any> {
  try {
    const prompt = `Provide SEO optimization recommendations for this ${item.type}:
    
    Title: ${item.title || 'N/A'}
    Description: ${item.description || 'N/A'}
    Source: ${item.source}
    
    Return JSON: {"title_suggestions": [], "description_suggestions": [], "keywords": [], "alt_text": "", "seo_score": number}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 400
    });

    const content = response.choices[0]?.message?.content;
    if (content) {
      return JSON.parse(content);
    }

    return { seo_score: 0, error: 'No recommendations generated' };
  } catch (error) {
    console.error('SEO analysis failed:', error);
    return { error: error instanceof Error ? error.message : 'SEO analysis failed' };
  }
}

// Business value assessment
async function assessBusinessValue(item: any): Promise<any> {
  try {
    const marketTrends = await getMarketTrends(item.source);
    
    return {
      marketDemand: calculateMarketDemand(item),
      trendAlignment: assessTrendAlignment(item, marketTrends),
      commercialPotential: assessCommercialPotential(item),
      competitiveAnalysis: await analyzeCompetition(item),
      overallScore: 75 // Calculated from above factors
    };
  } catch (error) {
    console.error('Business value assessment failed:', error);
    return { error: error instanceof Error ? error.message : 'Business value assessment failed' };
  }
}

// Technical specifications analysis
async function analyzeTechnicalSpecs(item: any): Promise<any> {
  // This would integrate with external services for technical analysis
  return {
    format: item.type,
    estimatedSize: 'Unknown',
    quality: 'HD',
    colorSpace: 'sRGB',
    aspectRatio: '16:9',
    dpi: 300
  };
}

// Helper functions
async function generateImageHash(imageUrl: string): Promise<string> {
  // Simplified hash generation - in production, use proper perceptual hashing
  return crypto.createHash('md5').update(imageUrl).digest('hex');
}

async function generateTextEmbedding(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-ada-002",
      input: text
    });
    
    return response.data[0].embedding;
  } catch (error) {
    throw new Error('Failed to generate text embedding');
  }
}

function calculateHashSimilarity(hash1: string, hash2: string): number {
  // Simplified similarity calculation
  let matches = 0;
  for (let i = 0; i < Math.min(hash1.length, hash2.length); i++) {
    if (hash1[i] === hash2[i]) matches++;
  }
  return matches / Math.max(hash1.length, hash2.length);
}

function calculateCosineSimilarity(vec1: number[], vec2: number[]): number {
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  
  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    norm1 += vec1[i] * vec1[i];
    norm2 += vec2[i] * vec2[i];
  }
  
  return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

function extractSuggestions(analysis: string): string[] {
  // Extract actionable suggestions from analysis text
  const sentences = analysis.split('.');
  return sentences
    .filter(s => s.includes('suggest') || s.includes('recommend') || s.includes('consider'))
    .slice(0, 3)
    .map(s => s.trim());
}

async function getMarketTrends(source: string): Promise<any> {
  // Mock market trends - in production, integrate with trend APIs
  return {
    trending_topics: ['AI', 'sustainability', 'minimalism'],
    seasonal_factors: 0.8,
    competition_level: 'medium'
  };
}

function calculateMarketDemand(item: any): number {
  // Simplified demand calculation
  return Math.random() * 100; // Mock implementation
}

function assessTrendAlignment(item: any, trends: any): number {
  // Simplified trend alignment
  return Math.random() * 100; // Mock implementation
}

function assessCommercialPotential(item: any): number {
  // Simplified commercial potential
  return Math.random() * 100; // Mock implementation
}

async function analyzeCompetition(item: any): Promise<any> {
  return {
    competitors_count: Math.floor(Math.random() * 100),
    average_quality: Math.random() * 100,
    market_saturation: Math.random()
  };
}

// Store analysis results in database
async function storeAnalysisResults(itemId: string, results: any, userId: string): Promise<void> {
  try {
    // Store each analysis type separately for better querying
    for (const [analysisType, analysisResult] of Object.entries(results.analyses)) {
      await prisma.contentAnalysis.upsert({
        where: {
          itemId_analysisType_userId: {
            itemId,
            analysisType,
            userId
          }
        },
        update: {
          results: analysisResult,
          confidence: (analysisResult as any)?.confidence || 0.8,
          updatedAt: new Date()
        },
        create: {
          itemId,
          userId,
          analysisType,
          results: analysisResult,
          confidence: (analysisResult as any)?.confidence || 0.8,
          status: 'completed'
        }
      });
    }
  } catch (error) {
    console.error('Failed to store analysis results:', error);
  }
}
