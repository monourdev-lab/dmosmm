'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Plus } from 'lucide-react'

export default function NewCategoryPage() {
  const router = useRouter()

  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    nameAr: '',
    description: '',
    icon: '🛍️',
    isActive: true,
    sortOrder: 1
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.name.trim() || !formData.nameAr.trim()) {
      alert('يرجى إدخال اسم الفئة باللغتين العربية والإنجليزية')
      return
    }

    setSaving(true)
    try {
      const token = localStorage.getItem('adminToken')
      if (!token) {
        router.push('/sys-adm-x7k9m2p3q8z5/login')
        return
      }
      
      const response = await fetch('/api/sys-adm-x7k9m2p3q8z5/marketplace/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create category')
      }

      alert('تم إنشاء الفئة بنجاح')
      router.push('/sys-adm-x7k9m2p3q8z5/marketplace')
    } catch (error) {
      console.error('Error creating category:', error)
      alert(`فشل في إنشاء الفئة: ${(error as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : 
              type === 'number' ? parseInt(value) : value
    }))
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => router.push('/sys-adm-x7k9m2p3q8z5/marketplace')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5" />
          العودة
        </button>
        <h1 className="text-2xl font-bold text-gray-900">إضافة فئة جديدة</h1>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الاسم بالعربية *
              </label>
              <input
                type="text"
                name="nameAr"
                value={formData.nameAr}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="مثال: الخدمات الرقمية"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الاسم بالإنجليزية *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Example: Digital Services"
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الوصف
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="وصف مختصر للفئة..."
            />
          </div>

          {/* Icon and Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                الأيقونة (Emoji)
              </label>
              <input
                type="text"
                name="icon"
                value={formData.icon}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl"
                placeholder="🛍️"
                maxLength={2}
              />
              <p className="text-xs text-gray-500 mt-1">
                يمكنك استخدام رموز Emoji مثل: 🛒 🎨 💻 📱 🎬 🎵
              </p>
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
              <p className="text-xs text-gray-500 mt-1">
                الرقم الأصغر يظهر أولاً
              </p>
            </div>

            <div className="flex items-center mt-8">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="mr-2 text-sm text-gray-700">فئة نشطة</span>
              </label>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-sm font-medium text-gray-700 mb-3">معاينة الفئة:</h3>
            <div className="flex items-center gap-3 p-3 bg-white rounded border">
              <div className="text-2xl">{formData.icon}</div>
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {formData.nameAr || 'اسم الفئة'}
                </div>
                <div className="text-sm text-gray-500">
                  {formData.name || 'Category Name'}
                </div>
                {formData.description && (
                  <div className="text-xs text-gray-400 mt-1">
                    {formData.description}
                  </div>
                )}
              </div>
              <div className="mr-auto">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  formData.isActive 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {formData.isActive ? 'نشطة' : 'غير نشطة'}
                </span>
              </div>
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
              className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'جاري الإنشاء...' : 'إنشاء الفئة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
