'use client'

import React, { useState } from 'react'
import { Tag, Check, X, Loader2, AlertCircle } from 'lucide-react'
import { CouponApplication } from '@/lib/coupon-service'

interface CouponInputProps {
  orderAmount: number
  productIds?: string[]
  categoryIds?: string[]
  onCouponApplied: (application: CouponApplication) => void
  onCouponRemoved: () => void
  className?: string
  disabled?: boolean
}

export function CouponInput({
  orderAmount,
  productIds = [],
  categoryIds = [],
  onCouponApplied,
  onCouponRemoved,
  className = '',
  disabled = false
}: CouponInputProps) {
  const [couponCode, setCouponCode] = useState('')
  const [isValidating, setIsValidating] = useState(false)
  const [application, setApplication] = useState<CouponApplication | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isApplied, setIsApplied] = useState(false)

  const validateCoupon = async () => {
    if (!couponCode.trim()) {
      setError('Please enter a coupon code')
      return
    }

    setIsValidating(true)
    setError(null)

    try {
      const response = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: couponCode.toUpperCase(),
          orderAmount,
          productIds,
          categoryIds
        })
      })

      const result: CouponApplication = await response.json()

      if (response.ok) {
        setApplication(result)
        if (result.isValid) {
          setIsApplied(true)
          onCouponApplied(result)
        } else {
          setError(result.message)
        }
      } else {
        setError(result.message || 'Failed to validate coupon')
      }
    } catch (error) {
      console.error('Error validating coupon:', error)
      setError('Network error. Please try again.')
    } finally {
      setIsValidating(false)
    }
  }

  const removeCoupon = () => {
    setCouponCode('')
    setApplication(null)
    setError(null)
    setIsApplied(false)
    onCouponRemoved()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !disabled) {
      e.preventDefault()
      if (isApplied) {
        removeCoupon()
      } else {
        validateCoupon()
      }
    }
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Coupon Input Section */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
            <Tag className="w-4 h-4 text-gray-400" />
          </div>
          
          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            placeholder="Enter coupon code"
            disabled={disabled || isValidating}
            className={`w-full pl-10 pr-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 transition-colors ${
              isApplied
                ? 'border-green-300 bg-green-50 focus:ring-green-500'
                : error
                ? 'border-red-300 bg-red-50 focus:ring-red-500'
                : 'border-gray-300 focus:ring-blue-500'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
          
          {isApplied && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <Check className="w-4 h-4 text-green-600" />
            </div>
          )}
        </div>

        <button
          onClick={isApplied ? removeCoupon : validateCoupon}
          disabled={disabled || isValidating || (!couponCode.trim() && !isApplied)}
          className={`px-4 py-2.5 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
            isApplied
              ? 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
              : 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed'
          }`}
        >
          {isValidating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isApplied ? (
            'Remove'
          ) : (
            'Apply'
          )}
        </button>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {application?.isValid && isApplied && (
        <div className="flex items-start gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
          <Check className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-green-800 font-medium">
              {application.message}
            </p>
            <div className="mt-1 text-xs text-green-700">
              Discount: ${application.discount.toFixed(2)} • 
              Final amount: ${application.finalAmount.toFixed(2)}
            </div>
          </div>
        </div>
      )}

      {/* Coupon Code Display */}
      {isApplied && application && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-900">
                Coupon Applied: {couponCode}
              </span>
            </div>
            <button
              onClick={removeCoupon}
              className="text-xs text-red-600 hover:text-red-800 transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Helpful Text */}
      {!isApplied && !error && (
        <p className="text-xs text-gray-500">
          Have a coupon? Enter your code above to save on your order.
        </p>
      )}
    </div>
  )
}

export default CouponInput
