'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Save, Upload, X } from 'lucide-react'
import ImageUpload from '@/components/ImageUpload'

interface Product {
  id: string
  name: string
  nameAr: string
  description: string
  descriptionAr: string
  categoryId: string
  price: number
  originalPrice?: number
  currency: string
  duration?: string
  durationAr?: string
  features?: string
  featuresAr?: string
  image?: string
  isActive: boolean
  isFeatured: boolean
  stockCount?: number
  deliveryTime?: string
  deliveryTimeAr?: string
  instructions?: string
  instructionsAr?: string
  sortOrder: number
  category: {
    id: string
    name: string
    nameAr: string
  }
}

interface Category {
  id: string
  name: string
  nameAr: string
}

export default function EditProductPage() {
  const router = useRouter()
  const params = useParams()
  const productId = params?.productId as string

  const [product, setProduct] = useState<Product | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    nameAr: '',
    description: '',
    descriptionAr: '',
    categoryId: '',
    price: '',
    originalPrice: '',
    currency: 'USD',
    duration: '',
    durationAr: '',
    features: '',
    featuresAr: '',
    image: '',
    isActive: true,
    isFeatured: false,
    stockCount: '',
    deliveryTime: '',
    deliveryTimeAr: '',
    instructions: '',
    instructionsAr: '',
    sortOrder: 1
  })

  useEffect(() => {
    Promise.all([fetchProduct(), fetchCategories()])
  }, [productId])

  const fetchProduct = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      if (!token) {
        router.push('/sys-adm-x7k9m2p3q8z5/login')
        return
      }

      const response = await fetch(`/api/sys-adm-x7k9m2p3q8z5/marketplace/products/${productId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (!response.ok) {
        throw new Error('Failed to fetch product')
      }

      const data = await response.json()
      const product = data.product
      setProduct(product)
      setFormData({
        name: product.name,
        nameAr: product.nameAr,
        description: product.description,
        descriptionAr: product.descriptionAr,
        categoryId: product.categoryId,
        price: product.price.toString(),
        originalPrice: product.originalPrice?.toString() || '',
        currency: product.currency,
        duration: product.duration || '',
        durationAr: product.durationAr || '',
        features: product.features || '',
        featuresAr: product.featuresAr || '',
        image: product.image || '',
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        stockCount: product.stockCount?.toString() || '',
        deliveryTime: product.deliveryTime || '',
        deliveryTimeAr: product.deliveryTimeAr || '',
        instructions: product.instructions || '',
        instructionsAr: product.instructionsAr || '',
        sortOrder: product.sortOrder
      })
    } catch (error) {
      console.error('Error fetching product:', error)
      setError('فشل في تحميل بيانات المنتج')
    }
  }

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem('adminToken')
      if (!token) return

      const response = await fetch('/api/sys-adm-x7k9m2p3q8z5/marketplace/categories?limit=100', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setCategories(data.categories)
      }
    } catch (error) {
      console.error('Error fetching categories:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.nameAr.trim() || !formData.description.trim() || !formData.descriptionAr.trim() || !formData.categoryId || !formData.price) {
      alert('يرجى إدخال جميع الحقول المطلوبة')
      return
    }

    setSaving(true)
    try {
      const token = localStorage.getItem('adminToken')
      
      const response = await fetch(`/api/sys-adm-x7k9m2p3q8z5/marketplace/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
          stockCount: formData.stockCount ? parseInt(formData.stockCount) : null,
          sortOrder: parseInt(formData.sortOrder.toString())
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to update product')
      }

      alert('تم تحديث المنتج بنجاح')
      router.push('/sys-adm-x7k9m2p3q8z5/marketplace')
    } catch (error) {
      console.error('Error updating product:', error)
      alert(`فشل في تحديث المنتج: ${(error as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 text-lg mb-4">{error}</div>
        <button 
          onClick={() => router.push('/sys-adm-x7k9m2p3q8z5/marketplace')}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          العودة إلى إدارة السوق
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push('/sys-adm-x7k9m2p3q8z5/marketplace')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5" />
          العودة
        </button>
        <h1 className="text-2xl font-bold text-gray-900">تعديل المنتج</h1>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {/* Basic Information */}
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">المعلومات الأساسية</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  اسم المنتج بالعربية *
                </label>
                <input
                  type="text"
                  name="nameAr"
                  value={formData.nameAr}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  اسم المنتج بالإنجليزية *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الفئة *
                </label>
                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">اختر الفئة</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.nameAr} ({category.name})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ترتيب العرض
                </label>
                <input
                  type="number"
                  name="sortOrder"
                  value={formData.sortOrder}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          {/* Descriptions */}
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">الوصف</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الوصف بالعربية *
                </label>
                <textarea
                  name="descriptionAr"
                  value={formData.descriptionAr}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الوصف بالإنجليزية *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
          </div>

          {/* Product Image */}
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">صورة المنتج</h2>
            <div className="max-w-md">
              <ImageUpload
                value={formData.image}
                onChange={(url) => setFormData(prev => ({ ...prev, image: url }))}
                type="product"
                aspectRatio="square"
                placeholder="اختر صورة المنتج أو اسحبها هنا"
                maxSize={5}
                className="mb-4"
              />
              <p className="text-sm text-gray-500">
                أفضل نتائج: 400×400 بكسل، PNG أو JPG، حتى 5MB
              </p>
            </div>
          </div>

          {/* Pricing */}
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">التسعير</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  السعر *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  السعر الأصلي (اختياري)
                </label>
                <input
                  type="number"
                  name="originalPrice"
                  value={formData.originalPrice}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  العملة
                </label>
                <select
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="USD">دولار أمريكي (USD)</option>
                  <option value="SAR">ريال سعودي (SAR)</option>
                  <option value="EUR">يورو (EUR)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الكمية المتوفرة
                </label>
                <input
                  type="number"
                  name="stockCount"
                  value={formData.stockCount}
                  onChange={handleChange}
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="غير محدود"
                />
              </div>
            </div>
          </div>

          {/* Settings */}
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">الإعدادات</h2>
            <div className="flex items-center gap-6">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="mr-2 text-sm text-gray-700">منتج نشط</span>
              </label>

              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                  className="rounded border-gray-300 text-yellow-600 focus:ring-yellow-500"
                />
                <span className="mr-2 text-sm text-gray-700">منتج مميز</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => router.push('/sys-adm-x7k9m2p3q8z5/marketplace')}
              className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
