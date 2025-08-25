'use client'

import React from 'react'
import { Sun, Moon, Monitor, Check } from 'lucide-react'
import { useTheme, Theme } from '@/contexts/ThemeContext'

interface ThemeSelectorProps {
  size?: 'sm' | 'md' | 'lg'
  showLabels?: boolean
  layout?: 'horizontal' | 'vertical'
  className?: string
}

export function ThemeSelector({ 
  size = 'md', 
  showLabels = true, 
  layout = 'horizontal',
  className = '' 
}: ThemeSelectorProps) {
  const { theme, setTheme, actualTheme } = useTheme()

  const themes: { value: Theme; label: string; labelEn: string; icon: React.ReactNode }[] = [
    {
      value: 'light',
      label: 'فاتح',
      labelEn: 'Light',
      icon: <Sun className={`${size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5'}`} />
    },
    {
      value: 'dark',
      label: 'داكن',
      labelEn: 'Dark',
      icon: <Moon className={`${size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5'}`} />
    },
    {
      value: 'system',
      label: 'النظام',
      labelEn: 'System',
      icon: <Monitor className={`${size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5'}`} />
    }
  ]

  const sizeClasses = {
    sm: 'p-2 text-sm',
    md: 'p-3 text-base',
    lg: 'p-4 text-lg'
  }

  const containerClasses = layout === 'vertical' 
    ? 'flex flex-col space-y-2' 
    : 'flex flex-row space-x-2 space-x-reverse'

  return (
    <div className={`${containerClasses} ${className}`}>
      {themes.map((themeOption) => {
        const isSelected = theme === themeOption.value
        const isActive = themeOption.value === 'system' 
          ? theme === 'system'
          : actualTheme === themeOption.value

        return (
          <button
            key={themeOption.value}
            onClick={() => setTheme(themeOption.value)}
            className={`
              ${sizeClasses[size]}
              relative flex items-center justify-center gap-3
              rounded-lg border-2 transition-all duration-200
              hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              ${isSelected
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-gray-500 dark:hover:bg-gray-700'
              }
              ${!showLabels && layout === 'horizontal' ? 'flex-1' : ''}
              ${layout === 'vertical' ? 'justify-start' : 'justify-center'}
            `}
            title={`${themeOption.label} (${themeOption.labelEn})`}
          >
            {/* Icon */}
            <div className="flex-shrink-0">
              {themeOption.icon}
            </div>

            {/* Label */}
            {showLabels && (
              <span className={`font-medium ${layout === 'vertical' ? 'mr-3' : ''}`}>
                {themeOption.label}
              </span>
            )}

            {/* Active indicator */}
            {isSelected && (
              <div className="absolute -top-1 -right-1">
                <div className="bg-blue-500 text-white rounded-full p-0.5">
                  <Check className="w-3 h-3" />
                </div>
              </div>
            )}

            {/* System theme indicator */}
            {themeOption.value === 'system' && theme === 'system' && (
              <div className="absolute -bottom-1 -left-1">
                <div className={`w-3 h-3 rounded-full ${actualTheme === 'dark' ? 'bg-gray-800' : 'bg-yellow-400'}`}>
                </div>
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}

// Compact theme toggle button (for navbar/header)
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { actualTheme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      className={`
        p-2 rounded-lg transition-colors duration-200
        hover:bg-gray-100 dark:hover:bg-gray-800
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        ${className}
      `}
      title={actualTheme === 'light' ? 'التبديل إلى الوضع الداكن' : 'التبديل إلى الوضع الفاتح'}
    >
      {actualTheme === 'light' ? (
        <Moon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
      ) : (
        <Sun className="w-5 h-5 text-gray-600 dark:text-gray-400" />
      )}
    </button>
  )
}

// Theme status indicator
export function ThemeStatus() {
  const { theme, actualTheme } = useTheme()

  const getStatusText = () => {
    if (theme === 'system') {
      return `النظام (${actualTheme === 'dark' ? 'داكن' : 'فاتح'})`
    }
    return theme === 'dark' ? 'داكن' : 'فاتح'
  }

  const getStatusColor = () => {
    if (actualTheme === 'dark') {
      return 'bg-gray-800 text-gray-200 border-gray-600'
    }
    return 'bg-yellow-50 text-yellow-800 border-yellow-200'
  }

  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor()}`}>
      {actualTheme === 'dark' ? (
        <Moon className="w-4 h-4" />
      ) : (
        <Sun className="w-4 h-4" />
      )}
      <span>المظهر: {getStatusText()}</span>
    </div>
  )
}
