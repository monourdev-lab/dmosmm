import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createErrorResponse, ErrorType, businessErrors } from '@/lib/errorHandler';
import { z } from 'zod';
import { checkRateLimit, sanitizePlainText, securityHeaders } from '@/lib/security';

const createCryptoPaymentSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').default(1),
  cryptocurrency: z.enum(['BTC', 'ETH', 'USDT', 'LTC', 'BCH']).default('BTC'),
});

// Supported cryptocurrencies with their networks
const SUPPORTED_CRYPTO = {
  BTC: { name: 'Bitcoin', symbol: 'BTC', network: 'Bitcoin' },
  ETH: { name: 'Ethereum', symbol: 'ETH', network: 'Ethereum' },
  USDT: { name: 'Tether', symbol: 'USDT', network: 'Ethereum' },
  LTC: { name: 'Litecoin', symbol: 'LTC', network: 'Litecoin' },
  BCH: { name: 'Bitcoin Cash', symbol: 'BCH', network: 'Bitcoin Cash' }
};

// Mock crypto wallet addresses (in production, use proper wallet management)
const CRYPTO_WALLETS = {
  BTC: process.env.BTC_WALLET_ADDRESS || '1DMO1234567890BtcWalletAddress',
  ETH: process.env.ETH_WALLET_ADDRESS || '0x1234567890123456789012345678901234567890',
  USDT: process.env.USDT_WALLET_ADDRESS || '0x1234567890123456789012345678901234567890',
  LTC: process.env.LTC_WALLET_ADDRESS || 'LTC1DMO1234567890LtcWalletAddress',
  BCH: process.env.BCH_WALLET_ADDRESS || '1DMO1234567890BchWalletAddress'
};

// Function to get crypto exchange rate (mock implementation)
async function getCryptoExchangeRate(crypto: string, amount: number): Promise<{ rate: number; cryptoAmount: number; fees: number }> {
  // In production, integrate with a real crypto exchange API like CoinGecko, CoinMarketCap, or your payment processor
  const mockRates = {
    BTC: 45000, // 1 BTC = $45,000
    ETH: 2500,  // 1 ETH = $2,500
    USDT: 1,    // 1 USDT = $1
    LTC: 70,    // 1 LTC = $70
    BCH: 250    // 1 BCH = $250
  };

  const rate = mockRates[crypto as keyof typeof mockRates];
  const cryptoAmount = amount / rate;
  const fees = cryptoAmount * 0.01; // 1% processing fee

  return { rate, cryptoAmount: cryptoAmount + fees, fees };
}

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
      }
    });

    if (!user || user.status !== 'ACTIVE') {
      return businessErrors.userNotFound();
    }

    // Parse and validate request body
    const body = await request.json();
    const { productId, quantity, cryptocurrency } = createCryptoPaymentSchema.parse({
      productId: sanitizePlainText(body.productId),
      quantity: body.quantity,
      cryptocurrency: body.cryptocurrency?.toUpperCase()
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

    // Calculate total amount in USD
    const unitPrice = product.price;
    const totalAmountUSD = unitPrice * quantity;

    // Get crypto exchange rate and calculate crypto amount
    const { rate, cryptoAmount, fees } = await getCryptoExchangeRate(cryptocurrency, totalAmountUSD);

    // Generate unique payment reference
    const paymentReference = `CRYPTO-${cryptocurrency}-${Date.now()}-${Math.random().toString(36).substring(7).toUpperCase()}`;

    // Create pending order in database
    const order = await prisma.marketplaceOrder.create({
      data: {
        userId: user.id,
        productId: product.id,
        quantity,
        price: unitPrice,
        totalAmount: totalAmountUSD,
        currency: 'USD',
        status: 'PENDING',
        paymentMethod: 'crypto',
        paymentId: paymentReference,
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

    // Create crypto payment instruction record
    await prisma.cryptoPaymentInstruction.create({
      data: {
        orderId: order.id,
        cryptoCurrency: cryptocurrency,
        walletAddress: CRYPTO_WALLETS[cryptocurrency as keyof typeof CRYPTO_WALLETS],
        amount: cryptoAmount.toFixed(8),
        usdAmount: totalAmountUSD,
        referenceNumber: paymentReference,
        instructions: `Send exactly ${cryptoAmount.toFixed(8)} ${cryptocurrency} to the address above. Network: ${SUPPORTED_CRYPTO[cryptocurrency as keyof typeof SUPPORTED_CRYPTO].network}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours expiry
      }
    });

    // Log the crypto payment request
    await prisma.adminLog.create({
      data: {
        adminId: user.id,
        action: 'CRYPTO_PAYMENT_INITIATED',
        details: JSON.stringify({
          orderId: order.id,
          paymentReference,
          cryptocurrency,
          cryptoAmount,
          usdAmount: totalAmountUSD,
          productId: product.id
        }),
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    const cryptoInfo = SUPPORTED_CRYPTO[cryptocurrency as keyof typeof SUPPORTED_CRYPTO];

    const response = NextResponse.json({
      success: true,
      data: {
        order: {
          id: order.id,
          paymentReference,
          usdAmount: totalAmountUSD,
          product: order.product,
          quantity,
        },
        payment: {
          cryptocurrency: cryptoInfo,
          cryptoAmount: cryptoAmount.toFixed(8),
          walletAddress: CRYPTO_WALLETS[cryptocurrency as keyof typeof CRYPTO_WALLETS],
          network: cryptoInfo.network,
          exchangeRate: rate,
          fees: fees.toFixed(8),
          qrCode: `${cryptocurrency.toLowerCase()}:${CRYPTO_WALLETS[cryptocurrency as keyof typeof CRYPTO_WALLETS]}?amount=${cryptoAmount.toFixed(8)}`
        },
        instructions: {
          ar: 'قم بإرسال المبلغ المطلوب بالضبط إلى عنوان المحفظة أدناه',
          en: 'Send the exact amount to the wallet address below',
          steps: [
            {
              ar: 'انسخ عنوان المحفظة أو امسح رمز الاستجابة السريعة',
              en: 'Copy the wallet address or scan the QR code'
            },
            {
              ar: `أرسل ${cryptoAmount.toFixed(8)} ${cryptocurrency} بالضبط`,
              en: `Send exactly ${cryptoAmount.toFixed(8)} ${cryptocurrency}`
            },
            {
              ar: 'تأكد من اختيار الشبكة الصحيحة',
              en: 'Make sure to select the correct network'
            },
            {
              ar: 'احتفظ بمعرف المعاملة للمتابعة',
              en: 'Keep the transaction ID for tracking'
            },
            {
              ar: 'سيتم تأكيد الدفع خلال 10-60 دقيقة',
              en: 'Payment will be confirmed within 10-60 minutes'
            }
          ],
          warnings: [
            {
              ar: 'لا ترسل مبلغاً أقل أو أكثر من المطلوب',
              en: 'Do not send less or more than the required amount'
            },
            {
              ar: 'تأكد من الشبكة الصحيحة لتجنب فقدان الأموال',
              en: 'Ensure correct network to avoid loss of funds'
            },
            {
              ar: 'هذا العنوان صالح لهذا الطلب فقط',
              en: 'This address is valid for this order only'
            }
          ]
        },
        supportInfo: {
          email: process.env.SUPPORT_EMAIL || 'support@dmostore.com',
          whatsapp: process.env.SUPPORT_WHATSAPP || '+966501234567',
          telegram: process.env.SUPPORT_TELEGRAM || '@dmosupport'
        },
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        explorerUrls: {
          BTC: 'https://blockchair.com/bitcoin',
          ETH: 'https://etherscan.io',
          USDT: 'https://etherscan.io',
          LTC: 'https://blockchair.com/litecoin',
          BCH: 'https://blockchair.com/bitcoin-cash'
        }
      },
      message: 'تم إنشاء طلب الدفع بالعملة المشفرة بنجاح'
    });

    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;

  } catch (error) {
    console.error('Crypto payment creation error:', error);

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
      'خطأ في إنشاء طلب الدفع بالعملة المشفرة'
    );
  }
}
