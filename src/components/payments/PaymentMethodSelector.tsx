'use client';

import { useState } from 'react';
import { 
  CreditCard, 
  Building2, 
  Bitcoin, 
  Smartphone,
  CheckCircle,
  Clock,
  AlertTriangle,
  Shield,
  Globe,
  Zap
} from 'lucide-react';

interface PaymentMethod {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  icon: React.ComponentType<any>;
  processingTime: string;
  processingTimeAr: string;
  fees: string;
  feesAr: string;
  supported: boolean;
  popular?: boolean;
  secure?: boolean;
  instant?: boolean;
}

const paymentMethods: PaymentMethod[] = [
  {
    id: 'stripe',
    name: 'Credit/Debit Card',
    nameAr: 'بطاقة ائتمان/خصم',
    description: 'Pay securely with Visa, MasterCard, American Express',
    descriptionAr: 'ادفع بأمان باستخدام فيزا، ماستركارد، أمريكان إكسبرس',
    icon: CreditCard,
    processingTime: 'Instant',
    processingTimeAr: 'فوري',
    fees: '2.9% + $0.30',
    feesAr: '2.9% + 0.30$',
    supported: true,
    popular: true,
    secure: true,
    instant: true
  },
  {
    id: 'paypal',
    name: 'PayPal',
    nameAr: 'باي بال',
    description: 'Pay with your PayPal account or credit card',
    descriptionAr: 'ادفع باستخدام حساب باي بال أو البطاقة الائتمانية',
    icon: ({ className }: { className?: string }) => (
      <div className={`${className} bg-blue-600 text-white rounded px-2 py-1 text-xs font-bold`}>
        PayPal
      </div>
    ),
    processingTime: 'Instant',
    processingTimeAr: 'فوري',
    fees: '3.4% + $0.30',
    feesAr: '3.4% + 0.30$',
    supported: true,
    popular: true,
    secure: true,
    instant: true
  },
  {
    id: 'bank_transfer',
    name: 'Bank Transfer',
    nameAr: 'تحويل بنكي',
    description: 'Direct bank transfer with detailed instructions',
    descriptionAr: 'تحويل بنكي مباشر مع تعليمات مفصلة',
    icon: Building2,
    processingTime: '1-3 business days',
    processingTimeAr: '1-3 أيام عمل',
    fees: 'No fees',
    feesAr: 'بدون رسوم',
    supported: true,
    secure: true
  },
  {
    id: 'crypto',
    name: 'Cryptocurrency',
    nameAr: 'عملة مشفرة',
    description: 'Pay with Bitcoin, Ethereum, USDT, and more',
    descriptionAr: 'ادفع بالبتكوين، الإيثيريوم، USDT، وغيرها',
    icon: Bitcoin,
    processingTime: '10-60 minutes',
    processingTimeAr: '10-60 دقيقة',
    fees: '1% processing fee',
    feesAr: 'رسوم معالجة 1%',
    supported: true,
    secure: true
  },
  {
    id: 'apple_pay',
    name: 'Apple Pay',
    nameAr: 'أبل باي',
    description: 'Quick and secure payment with Touch ID or Face ID',
    descriptionAr: 'دفع سريع وآمن باستخدام Touch ID أو Face ID',
    icon: Smartphone,
    processingTime: 'Instant',
    processingTimeAr: 'فوري',
    fees: '2.9% + $0.30',
    feesAr: '2.9% + 0.30$',
    supported: false, // Will be enabled later
    instant: true,
    secure: true
  },
  {
    id: 'google_pay',
    name: 'Google Pay',
    nameAr: 'جوجل باي',
    description: 'Pay quickly with your Google account',
    descriptionAr: 'ادفع بسرعة باستخدام حساب جوجل',
    icon: Globe,
    processingTime: 'Instant',
    processingTimeAr: 'فوري',
    fees: '2.9% + $0.30',
    feesAr: '2.9% + 0.30$',
    supported: false, // Will be enabled later
    instant: true,
    secure: true
  }
];

interface PaymentMethodSelectorProps {
  selectedMethod: string | null;
  onMethodSelect: (method: PaymentMethod) => void;
  amount: number;
  currency: string;
  className?: string;
}

export default function PaymentMethodSelector({
  selectedMethod,
  onMethodSelect,
  amount,
  currency,
  className = ''
}: PaymentMethodSelectorProps) {
  const [showUnsupported, setShowUnsupported] = useState(false);

  const supportedMethods = paymentMethods.filter(method => method.supported);
  const unsupportedMethods = paymentMethods.filter(method => !method.supported);

  const calculateFee = (method: PaymentMethod) => {
    switch (method.id) {
      case 'stripe':
        return (amount * 0.029) + 0.30;
      case 'paypal':
        return (amount * 0.034) + 0.30;
      case 'crypto':
        return amount * 0.01;
      case 'bank_transfer':
        return 0;
      default:
        return (amount * 0.029) + 0.30;
    }
  };

  const formatFee = (fee: number) => {
    if (fee === 0) return 'Free';
    return `$${fee.toFixed(2)}`;
  };

  const formatFeeAr = (fee: number) => {
    if (fee === 0) return 'مجاني';
    return `${fee.toFixed(2)} دولار`;
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">اختر طريقة الدفع</h3>
        <div className="text-sm text-gray-500">
          المبلغ: ${amount.toFixed(2)} {currency}
        </div>
      </div>

      {/* Supported Payment Methods */}
      <div className="space-y-3">
        {supportedMethods.map((method) => {
          const Icon = method.icon;
          const fee = calculateFee(method);
          const isSelected = selectedMethod === method.id;

          return (
            <div
              key={method.id}
              onClick={() => onMethodSelect(method)}
              className={`relative p-4 border-2 rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md ${
                isSelected
                  ? 'border-blue-500 bg-blue-50 shadow-md'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {/* Popular Badge */}
              {method.popular && (
                <div className="absolute -top-2 right-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-2 py-1 rounded-full text-xs font-medium">
                  الأكثر شعبية
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 space-x-reverse">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-blue-100' : 'bg-gray-100'}`}>
                    <Icon className={`w-6 h-6 ${isSelected ? 'text-blue-600' : 'text-gray-600'}`} />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center space-x-2 space-x-reverse mb-1">
                      <h4 className={`font-medium ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}>
                        {method.nameAr}
                      </h4>
                      
                      {/* Features badges */}
                      <div className="flex items-center space-x-1 space-x-reverse">
                        {method.instant && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <Zap className="w-3 h-3 ml-1" />
                            فوري
                          </span>
                        )}
                        {method.secure && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <Shield className="w-3 h-3 ml-1" />
                            آمن
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <p className={`text-sm ${isSelected ? 'text-blue-700' : 'text-gray-600'}`}>
                      {method.descriptionAr}
                    </p>
                    
                    <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                      <div className="flex items-center space-x-4 space-x-reverse">
                        <span className="flex items-center">
                          <Clock className="w-3 h-3 ml-1" />
                          {method.processingTimeAr}
                        </span>
                        <span>رسوم: {formatFeeAr(fee)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Selection indicator */}
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  isSelected
                    ? 'border-blue-500 bg-blue-500'
                    : 'border-gray-300'
                }`}>
                  {isSelected && <CheckCircle className="w-4 h-4 text-white" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Coming Soon Methods */}
      {unsupportedMethods.length > 0 && (
        <div className="mt-6">
          <button
            onClick={() => setShowUnsupported(!showUnsupported)}
            className="flex items-center space-x-2 space-x-reverse text-sm text-gray-600 hover:text-gray-800"
          >
            <span>طرق دفع إضافية قريباً</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showUnsupported ? 'rotate-180' : ''}`} />
          </button>

          {showUnsupported && (
            <div className="mt-3 space-y-2">
              {unsupportedMethods.map((method) => {
                const Icon = method.icon;

                return (
                  <div
                    key={method.id}
                    className="p-3 border border-gray-200 rounded-lg bg-gray-50 opacity-60"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="p-2 rounded-lg bg-gray-200">
                          <Icon className="w-5 h-5 text-gray-500" />
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-700">{method.nameAr}</h4>
                          <p className="text-sm text-gray-500">{method.descriptionAr}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        <Clock className="w-3 h-3 ml-1" />
                        قريباً
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Security Notice */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-6">
        <div className="flex items-start space-x-3 space-x-reverse">
          <Shield className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-medium text-gray-900 mb-1">دفعات آمنة ومحمية</h4>
            <p className="text-xs text-gray-600">
              جميع المدفوعات محمية بتشفير SSL 256-bit ومعالجة آمنة. 
              لن نقوم بتخزين بيانات بطاقتك الائتمانية على خوادمنا.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper component for ChevronDown icon
const ChevronDown = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);
