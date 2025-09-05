import { prisma } from '@/lib/prisma';

interface Product {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  originalPrice?: number;
  currency: string;
  image?: string;
  isFeatured: boolean;
  categoryId: string;
  category: {
    id: string;
    name: string;
    nameAr: string;
  };
}

interface UserBehavior {
  userId: string;
  productId: string;
  action: 'view' | 'wishlist' | 'purchase' | 'cart_add';
  timestamp: Date;
  sessionId?: string;
}

interface RecommendationResult {
  products: Product[];
  reason: string;
  confidence: number;
}

export class RecommendationEngine {
  /**
   * Get personalized recommendations for a user
   */
  async getPersonalizedRecommendations(
    userId: string,
    limit: number = 8
  ): Promise<RecommendationResult> {
    try {
      // Get user's purchase and interaction history
      const userHistory = await this.getUserBehaviorHistory(userId);
      
      if (userHistory.length === 0) {
        // New user - show trending/featured products
        return await this.getTrendingRecommendations(limit);
      }

      // Analyze user preferences
      const categoryPreferences = this.analyzeCategoryPreferences(userHistory);
      const pricePreferences = this.analyzePricePreferences(userHistory);

      // Get recommendations based on user behavior
      const recommendations = await this.generateBehaviorBasedRecommendations(
        userId,
        categoryPreferences,
        pricePreferences,
        limit
      );

      return {
        products: recommendations,
        reason: 'Based on your browsing and purchase history',
        confidence: 0.85
      };
    } catch (error) {
      console.error('Error generating personalized recommendations:', error);
      return await this.getFallbackRecommendations(limit);
    }
  }

  /**
   * Get "Customers who bought this also bought" recommendations
   */
  async getSimilarProductRecommendations(
    productId: string,
    limit: number = 6
  ): Promise<RecommendationResult> {
    try {
      // Find users who purchased this product
      const productBuyers = await prisma.marketplaceOrder.findMany({
        where: {
          productId: productId,
          status: 'DELIVERED'
        },
        select: {
          userId: true
        },
        take: 100 // Limit to recent buyers
      });

      const buyerIds = productBuyers.map(order => order.userId);

      if (buyerIds.length === 0) {
        // Fallback to category-based recommendations
        return await this.getCategoryBasedRecommendations(productId, limit);
      }

      // Find other products these users bought
      const copurchasedProducts = await prisma.marketplaceOrder.findMany({
        where: {
          userId: { in: buyerIds },
          productId: { not: productId },
          status: 'DELIVERED'
        },
        include: {
          product: {
            include: {
              category: true
            }
          }
        }
      });

      // Count frequency of each product
      const productCounts = new Map<string, { product: Product; count: number }>();
      
      copurchasedProducts.forEach(order => {
        if (order.product && order.productId !== productId) {
          const existing = productCounts.get(order.productId);
          if (existing) {
            existing.count++;
          } else {
            productCounts.set(order.productId, {
              product: order.product as Product,
              count: 1
            });
          }
        }
      });

      // Sort by frequency and take top recommendations
      const sortedProducts = Array.from(productCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, limit)
        .map(item => item.product);

      return {
        products: sortedProducts,
        reason: 'Customers who bought this item also bought',
        confidence: 0.9
      };
    } catch (error) {
      console.error('Error generating similar product recommendations:', error);
      return await this.getCategoryBasedRecommendations(productId, limit);
    }
  }

  /**
   * Get trending/popular products for new users
   */
  async getTrendingRecommendations(limit: number = 8): Promise<RecommendationResult> {
    try {
      // Get products with most recent purchases and high ratings
      const trendingProducts = await prisma.marketplaceProduct.findMany({
        where: {
          isActive: true
        },
        include: {
          category: true,
          _count: {
            select: {
              orders: {
                where: {
                  createdAt: {
                    gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
                  },
                  status: 'DELIVERED'
                }
              }
            }
          }
        },
        orderBy: [
          { isFeatured: 'desc' },
          { orders: { _count: 'desc' } },
          { createdAt: 'desc' }
        ],
        take: limit
      });

      return {
        products: trendingProducts as Product[],
        reason: 'Trending and popular products',
        confidence: 0.7
      };
    } catch (error) {
      console.error('Error getting trending recommendations:', error);
      return await this.getFallbackRecommendations(limit);
    }
  }

  /**
   * Get recommendations based on browsing session (for anonymous users)
   */
  async getSessionBasedRecommendations(
    sessionId: string,
    viewedProductIds: string[],
    limit: number = 6
  ): Promise<RecommendationResult> {
    try {
      if (viewedProductIds.length === 0) {
        return await this.getTrendingRecommendations(limit);
      }

      // Get categories of viewed products
      const viewedProducts = await prisma.marketplaceProduct.findMany({
        where: {
          id: { in: viewedProductIds }
        },
        include: {
          category: true
        }
      });

      const categoryIds = Array.from(new Set(viewedProducts.map(p => p.categoryId)));

      // Get similar products from same categories
      const similarProducts = await prisma.marketplaceProduct.findMany({
        where: {
          categoryId: { in: categoryIds },
          id: { notIn: viewedProductIds },
          isActive: true
        },
        include: {
          category: true
        },
        orderBy: [
          { isFeatured: 'desc' },
          { createdAt: 'desc' }
        ],
        take: limit
      });

      return {
        products: similarProducts as Product[],
        reason: 'Based on your current browsing session',
        confidence: 0.75
      };
    } catch (error) {
      console.error('Error generating session-based recommendations:', error);
      return await this.getFallbackRecommendations(limit);
    }
  }

  /**
   * Get price drop recommendations for user's wishlist
   */
  async getPriceDropRecommendations(userId: string): Promise<RecommendationResult> {
    try {
      // This would require a wishlist table - for now return empty
      // In the future, implement price tracking and notifications
      return {
        products: [],
        reason: 'Price drops on your wishlist items',
        confidence: 0.95
      };
    } catch (error) {
      console.error('Error getting price drop recommendations:', error);
      return { products: [], reason: '', confidence: 0 };
    }
  }

  /**
   * Private helper methods
   */
  private async getUserBehaviorHistory(userId: string): Promise<any[]> {
    // This would require a user behavior tracking table
    // For now, use order history as behavior proxy
    const orders = await prisma.marketplaceOrder.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            category: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 50
    });

    return orders.map(order => ({
      userId,
      productId: order.productId,
      action: 'purchase',
      timestamp: order.createdAt,
      product: order.product
    }));
  }

  private analyzeCategoryPreferences(history: any[]): Map<string, number> {
    const preferences = new Map<string, number>();
    
    history.forEach(item => {
      if (item.product?.categoryId) {
        const current = preferences.get(item.product.categoryId) || 0;
        preferences.set(item.product.categoryId, current + 1);
      }
    });

    return preferences;
  }

  private analyzePricePreferences(history: any[]): { min: number; max: number; avg: number } {
    const prices = history
      .map(item => item.product?.price)
      .filter(price => price != null);

    if (prices.length === 0) {
      return { min: 0, max: 1000, avg: 100 };
    }

    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const avg = prices.reduce((sum, price) => sum + price, 0) / prices.length;

    return { min, max, avg };
  }

  private async generateBehaviorBasedRecommendations(
    userId: string,
    categoryPreferences: Map<string, number>,
    pricePreferences: { min: number; max: number; avg: number },
    limit: number
  ): Promise<Product[]> {
    // Get user's previous purchases to exclude
    const userOrders = await prisma.marketplaceOrder.findMany({
      where: { userId }
    });
    
    const purchasedProductIds = userOrders.map(order => order.productId);

    // Get preferred categories (sorted by frequency)
    const sortedCategories = Array.from(categoryPreferences.entries())
      .sort(([, a], [, b]) => b - a)
      .map(([categoryId]) => categoryId);

    // Find products in preferred categories within price range
    const recommendations = await prisma.marketplaceProduct.findMany({
      where: {
        categoryId: { in: sortedCategories },
        id: { notIn: purchasedProductIds },
        price: {
          gte: Math.max(0, pricePreferences.avg * 0.5),
          lte: pricePreferences.avg * 2
        },
        isActive: true
      },
      include: {
        category: true
      },
      orderBy: [
        { isFeatured: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit
    });

    return recommendations as Product[];
  }

  private async getCategoryBasedRecommendations(
    productId: string,
    limit: number
  ): Promise<RecommendationResult> {
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: productId },
      include: { category: true }
    });

    if (!product) {
      return await this.getFallbackRecommendations(limit);
    }

    const similarProducts = await prisma.marketplaceProduct.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: productId },
        isActive: true
      },
      include: {
        category: true
      },
      orderBy: [
        { isFeatured: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit
    });

    return {
      products: similarProducts as Product[],
      reason: `More products in ${product.category.nameAr}`,
      confidence: 0.8
    };
  }

  private async getFallbackRecommendations(limit: number): Promise<RecommendationResult> {
    const fallbackProducts = await prisma.marketplaceProduct.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: [
        { isFeatured: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit
    });

    return {
      products: fallbackProducts as Product[],
      reason: 'Featured products',
      confidence: 0.6
    };
  }
}

// Export singleton instance
export const recommendationEngine = new RecommendationEngine();
