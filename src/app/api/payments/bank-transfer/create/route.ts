import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createErrorResponse, ErrorType, businessErrors } from '@/lib/errorHandler';
import { z } from 'zod';
import { checkRateLimit, sanitizePlainText, securityHeaders } from '@/lib/security';

const createBankTransferSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').default(1),
  currency: z.enum(['USD', 'EUR', 'SAR']).default('USD'),
});

// Bank account details (these should be stored in environment variables)
const BANK_ACCOUNTS = {
  USD: {
    bankName: 'DMO Bank',
    accountName: 'DMO Store LLC',
    accountNumber: process.env.USD_BANK_ACCOUNT || 'USD-ACCOUNT-NUMBER',
    iban: process.env.USD_BANK_IBAN || 'USD-IBAN',
    swiftCode: process.env.USD_BANK_SWIFT || 'SWIFT-CODE',
    routingNumber: process.env.USD_ROUTING_NUMBER || 'ROUTING-NUMBER'
  },
  EUR: {
    bankName: 'European Bank',
    accountName: 'DMO Store Europe',
    accountNumber: process.env.EUR_BANK_ACCOUNT || 'EUR-ACCOUNT-NUMBER',
    iban: process.env.EUR_BANK_IBAN || 'EUR-IBAN',
    swiftCode: process.env.EUR_BANK_SWIFT || 'SWIFT-CODE'
  },
  SAR: {
    bankName: 'الراجحي',
    accountName: 'متجر دي إم أو',
    accountNumber: process.env.SAR_BANK_ACCOUNT || 'SAR-ACCOUNT-NUMBER',
    iban: process.env.SAR_BANK_IBAN || 'SAR-IBAN'
  }
};

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 60 * 1000,
    maxRequests: 5,
  });
  
  if (!rateLimitResult.allowed) {
    return createErrorResponse(
      ErrorType.RATE_LIMIT_ERROR, 
      429, 
      'تم تجاوز عدد المحاولات. حاول مرة أخرى لاحقاً'
    );
  }

  try {
    // Check user authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return createErrorResponse(ErrorType.AUTHENTICATION_ERROR, 401, 'المصادقة مطلوبة');
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        phone: true
      }
    });

    if (!user || user.status !== 'ACTIVE') {
      return businessErrors.userNotFound();
    }

    // Parse and validate request body
    const body = await request.json();
    const { productId, quantity, currency } = createBankTransferSchema.parse({
      productId: sanitizePlainText(body.productId),
      quantity: body.quantity,
      currency: body.currency?.toUpperCase()
    });

    // Get product details
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: productId },
      include: {
        category: {
          select: { name: true, nameAr: true }
        }
      }
    });

    if (!product || !product.isActive) {
      return businessErrors.productNotFound();
    }

    // Check stock availability
    if (product.stockCount !== null && product.stockCount < quantity) {
      return businessErrors.productOutOfStock();
    }

    // Calculate total amount
    const unitPrice = product.price;
    const totalAmount = unitPrice * quantity;

    // Generate unique reference number
    const referenceNumber = `BT-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;

    // Create pending order in database
    const order = await prisma.marketplaceOrder.create({
      data: {
        userId: user.id,
        productId: product.id,
        quantity,
        price: unitPrice,
        totalAmount,
        currency: currency,
        status: 'PENDING',
        paymentMethod: 'bank_transfer',
        paymentId: referenceNumber, // Use reference number as payment ID
      },
      include: {
        product: {
          select: {
            name: true,
            nameAr: true,
            image: true,
          }
        }
      }
    });

    // Get bank account details for the currency
    const bankDetails = BANK_ACCOUNTS[currency as keyof typeof BANK_ACCOUNTS];

    // Create bank transfer instruction record
    await prisma.bankTransferInstruction.create({
      data: {
        orderId: order.id,
        accountName: bankDetails.accountName,
        accountNumber: bankDetails.accountNumber,
        bankName: bankDetails.bankName,
        routingNumber: 'routingNumber' in bankDetails ? bankDetails.routingNumber : null,
        swiftCode: 'swiftCode' in bankDetails ? bankDetails.swiftCode : null,
        referenceNumber,
        amount: totalAmount,
        currency,
        instructions: currency === 'SAR' 
          ? 'يرجى إجراء التحويل البنكي إلى الحساب المذكور أدناه وإرفاق إيصال التحويل'
          : 'Please make a bank transfer to the account details below and attach the transfer receipt',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days expiry
      }
    });

    // Log the bank transfer request
    await prisma.adminLog.create({
      data: {
        adminId: user.id,
        action: 'BANK_TRANSFER_INITIATED',
        details: JSON.stringify({
          orderId: order.id,
          referenceNumber,
          amount: totalAmount,
          currency,
          productId: product.id
        }),
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    const response = NextResponse.json({
      success: true,
      data: {
        order: {
          id: order.id,
          referenceNumber,
          amount: totalAmount,
          currency,
          product: order.product,
          quantity,
        },
        bankDetails,
        instructions: {
          ar: 'يرجى إجراء التحويل البنكي باستخدام المعلومات أدناه وإرسال إيصال التحويل عبر الدعم الفني',
          en: 'Please make the bank transfer using the details below and send the transfer receipt via customer support',
          steps: currency === 'SAR' ? [
            'قم بتسجيل الدخول إلى تطبيق البنك الخاص بك',
            'اختر تحويل إلى حساب آخر',
            'أدخل رقم الآيبان المذكور أدناه',
            'أدخل المبلغ المطلوب',
            'أدخل رقم المرجع في خانة البيان',
            'أكمل التحويل وخذ لقطة شاشة للإيصال',
            'أرسل الإيصال عبر الدعم الفني'
          ] : [
            'Log in to your bank account or visit your bank',
            'Initiate an international wire transfer',
            'Use the account details and SWIFT code below',
            'Enter the exact amount shown',
            'Use the reference number in the transfer description',
            'Complete the transfer and get a receipt',
            'Send the receipt to our customer support'
          ]
        },
        supportInfo: {
          email: process.env.SUPPORT_EMAIL || 'support@dmostore.com',
          whatsapp: process.env.SUPPORT_WHATSAPP || '+966501234567',
          telegram: process.env.SUPPORT_TELEGRAM || '@dmosupport'
        },
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
      message: 'تم إنشاء طلب التحويل البنكي بنجاح'
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;

  } catch (error) {
    console.error('Bank transfer creation error:', error);

    if (error instanceof z.ZodError) {
      return createErrorResponse(
        ErrorType.VALIDATION_ERROR,
        400,
        error.issues.map(issue => issue.message).join(', ')
      );
    }

    return createErrorResponse(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'خطأ في إنشاء طلب التحويل البنكي'
    );
  }
}
