import { prisma } from '@/lib/prisma'
import { z } from 'zod'

// Validation schemas
export const CouponCreateSchema = z.object({
  code: z.string()
    .min(3, 'Coupon code must be at least 3 characters')
    .max(20, 'Coupon code must be at most 20 characters')
    .regex(/^[A-Z0-9_-]+$/, 'Coupon code can only contain uppercase letters, numbers, underscores, and dashes'),
  name: z.string().min(1, 'Name is required').optional(),
  description: z.string().optional(),
  type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING', 'BUY_X_GET_Y']),
  value: z.number().positive('Value must be positive'),
  minOrderAmount: z.number().positive().optional(),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  userLimit: z.number().int().positive().optional(),
  isActive: z.boolean().default(true),
  startDate: z.date().optional(),
  endDate: z.date().optional(),
  applicableProducts: z.array(z.string()).default([]),
  applicableCategories: z.array(z.string()).default([]),
})

export const CouponValidationSchema = z.object({
  code: z.string().min(1, 'Coupon code is required'),
  userId: z.string().min(1, 'User ID is required'),
  orderAmount: z.number().positive('Order amount must be positive'),
  productIds: z.array(z.string()).default([]),
  categoryIds: z.array(z.string()).default([]),
})

export type CouponCreateInput = z.infer<typeof CouponCreateSchema>
export type CouponValidationInput = z.infer<typeof CouponValidationSchema>

export interface CouponApplication {
  isValid: boolean
  discount: number
  finalAmount: number
  message: string
  couponId?: string
}

export interface CouponAnalytics {
  totalCoupons: number
  activeCoupons: number
  totalUsage: number
  totalDiscount: number
  topCoupons: Array<{
    id: string
    code: string
    usageCount: number
    totalDiscount: number
  }>
}

class CouponService {
  // Generate a random coupon code
  generateCouponCode(prefix?: string, length: number = 8): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let result = prefix ? `${prefix}_` : ''
    
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    
    return result
  }

  // Create a new coupon
  async createCoupon(data: CouponCreateInput, createdBy?: string): Promise<any> {
    try {
      // Validate input
      const validatedData = CouponCreateSchema.parse(data)

      // Check if coupon code already exists
      const existingCoupon = await prisma.coupon.findUnique({
        where: { code: validatedData.code }
      })

      if (existingCoupon) {
        throw new Error('Coupon code already exists')
      }

      // Validate percentage values
      if (validatedData.type === 'PERCENTAGE' && validatedData.value > 100) {
        throw new Error('Percentage discount cannot exceed 100%')
      }

      // Validate date range
      if (validatedData.startDate && validatedData.endDate && validatedData.startDate >= validatedData.endDate) {
        throw new Error('End date must be after start date')
      }

      // Create the coupon
      const coupon = await prisma.coupon.create({
        data: {
          ...validatedData,
          createdBy,
        }
      })

      return coupon
    } catch (error) {
      console.error('Error creating coupon:', error)
      throw error
    }
  }

  // Validate a coupon for a specific order
  async validateCoupon(input: CouponValidationInput): Promise<CouponApplication> {
    try {
      const { code, userId, orderAmount, productIds, categoryIds } = CouponValidationSchema.parse(input)

      // Find the coupon
      const coupon = await prisma.coupon.findUnique({
        where: { code: code.toUpperCase() },
        include: {
          usageHistory: {
            where: { userId }
          }
        }
      })

      if (!coupon) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: 'Coupon code not found'
        }
      }

      // Check if coupon is active
      if (!coupon.isActive) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: 'This coupon is no longer active'
        }
      }

      // Check date validity
      const now = new Date()
      if (coupon.startDate && now < coupon.startDate) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: 'This coupon is not yet valid'
        }
      }

      if (coupon.endDate && now > coupon.endDate) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: 'This coupon has expired'
        }
      }

      // Check usage limits
      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: 'This coupon has reached its usage limit'
        }
      }

      // Check per-user limits
      if (coupon.userLimit && coupon.usageHistory.length >= coupon.userLimit) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: 'You have already used this coupon the maximum number of times'
        }
      }

      // Check minimum order amount
      if (coupon.minOrderAmount && orderAmount < coupon.minOrderAmount) {
        return {
          isValid: false,
          discount: 0,
          finalAmount: orderAmount,
          message: `Minimum order amount of $${coupon.minOrderAmount.toFixed(2)} required`
        }
      }

      // Check product/category applicability
      if (coupon.applicableProducts.length > 0) {
        const hasApplicableProduct = productIds.some(id => coupon.applicableProducts.includes(id))
        if (!hasApplicableProduct) {
          return {
            isValid: false,
            discount: 0,
            finalAmount: orderAmount,
            message: 'This coupon is not applicable to the selected products'
          }
        }
      }

      if (coupon.applicableCategories.length > 0) {
        const hasApplicableCategory = categoryIds.some(id => coupon.applicableCategories.includes(id))
        if (!hasApplicableCategory) {
          return {
            isValid: false,
            discount: 0,
            finalAmount: orderAmount,
            message: 'This coupon is not applicable to the selected product categories'
          }
        }
      }

      // Calculate discount
      let discount = 0
      switch (coupon.type) {
        case 'PERCENTAGE':
          discount = (orderAmount * coupon.value) / 100
          if (coupon.maxDiscount && discount > coupon.maxDiscount) {
            discount = coupon.maxDiscount
          }
          break
          
        case 'FIXED_AMOUNT':
          discount = Math.min(coupon.value, orderAmount)
          break
          
        case 'FREE_SHIPPING':
          // For free shipping, we'll assume a fixed shipping cost
          // This should be customized based on your shipping logic
          discount = Math.min(10, orderAmount) // Assuming $10 shipping cost
          break
          
        case 'BUY_X_GET_Y':
          // This requires more complex logic based on cart items
          // For now, we'll treat it as a percentage discount
          discount = (orderAmount * coupon.value) / 100
          break
      }

      const finalAmount = Math.max(0, orderAmount - discount)

      return {
        isValid: true,
        discount,
        finalAmount,
        message: `Coupon applied successfully! You saved $${discount.toFixed(2)}`,
        couponId: coupon.id
      }

    } catch (error) {
      console.error('Error validating coupon:', error)
      return {
        isValid: false,
        discount: 0,
        finalAmount: input.orderAmount,
        message: 'Error validating coupon'
      }
    }
  }

  // Apply a coupon to an order (record usage)
  async applyCoupon(couponId: string, userId: string, orderId: string, discount: number): Promise<void> {
    try {
      await prisma.$transaction(async (tx) => {
        // Record coupon usage
        await tx.couponUsage.create({
          data: {
            couponId,
            userId,
            orderId,
            discount
          }
        })

        // Increment usage count
        await tx.coupon.update({
          where: { id: couponId },
          data: {
            usageCount: {
              increment: 1
            }
          }
        })
      })
    } catch (error) {
      console.error('Error applying coupon:', error)
      throw error
    }
  }

  // Get all coupons with pagination and filters
  async getCoupons(options: {
    page?: number
    limit?: number
    isActive?: boolean
    search?: string
    type?: string
  } = {}): Promise<{
    coupons: any[]
    total: number
    pages: number
  }> {
    const { page = 1, limit = 20, isActive, search, type } = options
    const skip = (page - 1) * limit

    const where: any = {}

    if (isActive !== undefined) {
      where.isActive = isActive
    }

    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ]
    }

    if (type) {
      where.type = type
    }

    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          usageHistory: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true
                }
              }
            }
          },
          _count: {
            select: {
              orders: true,
              usageHistory: true
            }
          }
        }
      }),
      prisma.coupon.count({ where })
    ])

    return {
      coupons,
      total,
      pages: Math.ceil(total / limit)
    }
  }

  // Get coupon by ID or code
  async getCoupon(identifier: string, byCode: boolean = false): Promise<any | null> {
    const where = byCode ? { code: identifier.toUpperCase() } : { id: identifier }

    return await prisma.coupon.findUnique({
      where,
      include: {
        usageHistory: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        orders: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            product: {
              select: {
                id: true,
                name: true,
                nameAr: true
              }
            }
          }
        }
      }
    })
  }

  // Update a coupon
  async updateCoupon(id: string, data: Partial<CouponCreateInput>): Promise<any> {
    try {
      // Validate percentage values if updating
      if (data.type === 'PERCENTAGE' && data.value && data.value > 100) {
        throw new Error('Percentage discount cannot exceed 100%')
      }

      // Validate date range if updating dates
      if (data.startDate && data.endDate && data.startDate >= data.endDate) {
        throw new Error('End date must be after start date')
      }

      return await prisma.coupon.update({
        where: { id },
        data
      })
    } catch (error) {
      console.error('Error updating coupon:', error)
      throw error
    }
  }

  // Delete a coupon
  async deleteCoupon(id: string): Promise<void> {
    try {
      await prisma.coupon.delete({
        where: { id }
      })
    } catch (error) {
      console.error('Error deleting coupon:', error)
      throw error
    }
  }

  // Get coupon analytics
  async getCouponAnalytics(dateFrom?: Date, dateTo?: Date): Promise<CouponAnalytics> {
    try {
      const where: any = {}
      if (dateFrom || dateTo) {
        where.createdAt = {}
        if (dateFrom) where.createdAt.gte = dateFrom
        if (dateTo) where.createdAt.lte = dateTo
      }

      const [totalCoupons, activeCoupons, usageStats] = await Promise.all([
        prisma.coupon.count({ where }),
        prisma.coupon.count({ where: { ...where, isActive: true } }),
        prisma.couponUsage.groupBy({
          by: ['couponId'],
          _count: {
            couponId: true
          },
          _sum: {
            discount: true
          },
          where: dateFrom || dateTo ? {
            createdAt: {
              ...(dateFrom && { gte: dateFrom }),
              ...(dateTo && { lte: dateTo })
            }
          } : undefined
        })
      ])

      // Get top coupons with details
      const topCoupons = await Promise.all(
        usageStats
          .sort((a, b) => (b._sum.discount || 0) - (a._sum.discount || 0))
          .slice(0, 10)
          .map(async (stat) => {
            const coupon = await prisma.coupon.findUnique({
              where: { id: stat.couponId },
              select: { id: true, code: true }
            })
            return {
              id: stat.couponId,
              code: coupon?.code || 'Unknown',
              usageCount: stat._count.couponId,
              totalDiscount: stat._sum.discount || 0
            }
          })
      )

      const totalUsage = usageStats.reduce((sum, stat) => sum + stat._count.couponId, 0)
      const totalDiscount = usageStats.reduce((sum, stat) => sum + (stat._sum.discount || 0), 0)

      return {
        totalCoupons,
        activeCoupons,
        totalUsage,
        totalDiscount,
        topCoupons
      }
    } catch (error) {
      console.error('Error getting coupon analytics:', error)
      throw error
    }
  }

  // Get user's coupon usage history
  async getUserCouponHistory(userId: string, page: number = 1, limit: number = 10): Promise<{
    history: any[]
    total: number
  }> {
    const skip = (page - 1) * limit

    const [history, total] = await Promise.all([
      prisma.couponUsage.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          coupon: {
            select: {
              id: true,
              code: true,
              name: true,
              type: true
            }
          }
        }
      }),
      prisma.couponUsage.count({ where: { userId } })
    ])

    return { history, total }
  }

  // Deactivate expired coupons (cleanup job)
  async deactivateExpiredCoupons(): Promise<number> {
    try {
      const result = await prisma.coupon.updateMany({
        where: {
          isActive: true,
          endDate: {
            lt: new Date()
          }
        },
        data: {
          isActive: false
        }
      })

      return result.count
    } catch (error) {
      console.error('Error deactivating expired coupons:', error)
      throw error
    }
  }
}

// Export singleton instance
export const couponService = new CouponService()
