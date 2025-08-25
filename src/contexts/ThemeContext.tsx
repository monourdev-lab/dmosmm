'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark' | 'system'

interface ThemeContextType {
  theme: Theme
  actualTheme: 'light' | 'dark' // The actual theme being applied (resolved from system)
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system')
  const [actualTheme, setActualTheme] = useState<'light' | 'dark'>('light')

  // Get system preference
  const getSystemTheme = (): 'light' | 'dark' => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  }

  // Resolve the actual theme based on current theme setting
  const resolveActualTheme = (currentTheme: Theme): 'light' | 'dark' => {
    if (currentTheme === 'system') {
      return getSystemTheme()
    }
    return currentTheme
  }

  // Apply theme to document
  const applyTheme = (resolvedTheme: 'light' | 'dark') => {
    if (typeof window !== 'undefined') {
      const root = document.documentElement
      
      if (resolvedTheme === 'dark') {
        root.classList.add('dark')
      } else {
        root.classList.remove('dark')
      }
      
      // Update meta theme-color for mobile browsers
      const metaThemeColor = document.querySelector('meta[name="theme-color"]')
      if (metaThemeColor) {
        metaThemeColor.setAttribute('content', resolvedTheme === 'dark' ? '#1f2937' : '#ffffff')
      }
    }
  }

  // Set theme and persist to localStorage
  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('theme-preference', newTheme)
    }
    
    const resolved = resolveActualTheme(newTheme)
    setActualTheme(resolved)
    applyTheme(resolved)
  }

  // Toggle between light and dark (skip system for manual toggle)
  const toggleTheme = () => {
    const newTheme = actualTheme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
  }

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme-preference') as Theme | null
      const initialTheme = savedTheme || 'system'
      
      setThemeState(initialTheme)
      const resolved = resolveActualTheme(initialTheme)
      setActualTheme(resolved)
      applyTheme(resolved)
      
      // Listen for system theme changes
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      const handleChange = () => {
        if (theme === 'system') {
          const newResolved = getSystemTheme()
          setActualTheme(newResolved)
          applyTheme(newResolved)
        }
      }
      
      mediaQuery.addEventListener('change', handleChange)
      return () => mediaQuery.removeEventListener('change', handleChange)
    }
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, actualTheme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

// Hook to get theme-aware classes
export function useThemeClasses() {
  const { actualTheme } = useTheme()
  
  return {
    isDark: actualTheme === 'dark',
    bg: actualTheme === 'dark' ? 'bg-gray-900' : 'bg-white',
    bgSecondary: actualTheme === 'dark' ? 'bg-gray-800' : 'bg-gray-50',
    text: actualTheme === 'dark' ? 'text-white' : 'text-gray-900',
    textSecondary: actualTheme === 'dark' ? 'text-gray-300' : 'text-gray-600',
    textMuted: actualTheme === 'dark' ? 'text-gray-400' : 'text-gray-500',
    border: actualTheme === 'dark' ? 'border-gray-700' : 'border-gray-200',
    borderLight: actualTheme === 'dark' ? 'border-gray-600' : 'border-gray-300',
    hover: actualTheme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-50',
    active: actualTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100',
    input: actualTheme === 'dark' ? 'bg-gray-800 border-gray-600 text-white' : 'bg-white border-gray-300 text-gray-900',
    card: actualTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200',
  }
}
