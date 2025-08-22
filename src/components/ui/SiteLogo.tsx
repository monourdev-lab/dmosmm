import React from 'react'
import Image from 'next/image'

interface SiteLogoProps {
  siteKey: string
  siteName: string
  size?: number
  className?: string
}

const SiteLogo: React.FC<SiteLogoProps> = ({ siteKey, siteName, size = 32, className = '' }) => {
  // Logo URL mappings - prioritizing local icons over external sources
  const logoUrls: { [key: string]: string | string[] } = {
    // Stock Photo Sites - using local icons first
    shutterstock: [
      '/icons/shutterstock.png',
      'https://logo.clearbit.com/shutterstock.com'
    ],
    adobestock: [
      'https://logo.clearbit.com/adobe.com',
      'https://cdn.worldvectorlogo.com/logos/adobe-2.svg'
    ],
    freepik: [
      'https://logo.clearbit.com/freepik.com'
    ],
    istockphoto: [
      'https://logo.clearbit.com/istockphoto.com'
    ],
    depositphotos: [
      'https://logo.clearbit.com/depositphotos.com'
    ],
    dreamstime: [
      'https://logo.clearbit.com/dreamstime.com'
    ],
    '123rf': [
      'https://logo.clearbit.com/123rf.com'
    ],
    vectorstock: [
      'https://logo.clearbit.com/vectorstock.com'
    ],
    gettyimages: [
      'https://logo.clearbit.com/gettyimages.com'
    ],
    
    // Video/Motion Sites
    pond5: 'https://logo.clearbit.com/pond5.com',
    storyblocks: 'https://logo.clearbit.com/storyblocks.com',
    motionarray: 'https://logo.clearbit.com/motionarray.com',
    motionelements: 'https://logo.clearbit.com/motionelements.com',
    artgrid_4K: 'https://logo.clearbit.com/artgrid.io',
    artgrid_HD: 'https://logo.clearbit.com/artgrid.io',
    artgrid_LOG: 'https://logo.clearbit.com/artgrid.io',
    artlist_footage: 'https://logo.clearbit.com/artlist.io',
    artlist_sound: 'https://logo.clearbit.com/artlist.io',
    vshutter4k: '/icons/shutterstock.png', // Fallback to local
    vshutter: '/icons/shutterstock.png',
    vshutterSelect4K: '/icons/shutterstock.png',
    vshutterSelectHD: '/icons/shutterstock.png',
    adobestock_v4k: 'https://logo.clearbit.com/adobe.com',
    adobestock_vhd: 'https://logo.clearbit.com/adobe.com',
    istockphoto_video_fullhd: 'https://logo.clearbit.com/istockphoto.com',
    istockphoto_video_4k: 'https://logo.clearbit.com/istockphoto.com',
    istockphoto_video_hdweb_essentials: 'https://logo.clearbit.com/istockphoto.com',
    depositphotos_video: 'https://logo.clearbit.com/depositphotos.com',
    footagecrate: 'https://logo.clearbit.com/footagecrate.com',
    
    // Audio Sites
    epidemicsound: 'https://logo.clearbit.com/epidemicsound.com',
    soundstripe: 'https://logo.clearbit.com/soundstripe.com',
    
    // Design & Graphics Sites
    pngtree: 'https://logo.clearbit.com/pngtree.com',
    flaticon: 'https://logo.clearbit.com/flaticon.com',
    flaticonpack: 'https://logo.clearbit.com/flaticon.com',
    vecteezy: 'https://logo.clearbit.com/vecteezy.com',
    rawpixel: 'https://logo.clearbit.com/rawpixel.com',
    envato: 'https://logo.clearbit.com/envato.com',
    iconscout: 'https://logo.clearbit.com/iconscout.com',
    pixelsquid: 'https://logo.clearbit.com/pixelsquid.com',
    ui8: 'https://logo.clearbit.com/ui8.net',
    craftwork: 'https://logo.clearbit.com/craftwork.design',
    yellowimages: 'https://logo.clearbit.com/yellowimages.com',
    alamy: 'https://logo.clearbit.com/alamy.com',
    mockupcloud: 'https://logo.clearbit.com/mockupcloud.com',
    designi: 'https://logo.clearbit.com/designi.com.br',
    pixelbuddha: 'https://logo.clearbit.com/pixelbuddha.net',
    designbr: 'https://logo.clearbit.com/designbr.com.br',
    creativefabrica: 'https://logo.clearbit.com/creativefabrica.com',
    uihut: 'https://logo.clearbit.com/uihut.com',
    vfreepik: 'https://logo.clearbit.com/freepik.com',
    mshutter: '/icons/shutterstock.png',
    baixardesign: 'https://logo.clearbit.com/baixardesign.com.br',
    pixeden: 'https://logo.clearbit.com/pixeden.com',
    mrmockup: 'https://logo.clearbit.com/mrmockup.com',
    lovepik: 'https://logo.clearbit.com/lovepik.com',
    deeezy: 'https://logo.clearbit.com/deeezy.com',
  }

  // Fallback emoji icons
  const fallbackIcons: { [key: string]: string } = {
    shutterstock: '🎨',
    adobestock: '🎭', 
    freepik: '🖼️',
    istockphoto: '📸',
    depositphotos: '📷',
    dreamstime: '🌟',
    '123rf': '🎯',
    vectorstock: '📐',
    gettyimages: '🖼️',
    pond5: '🎬',
    storyblocks: '📹',
    pngtree: '🌳',
    flaticon: '⚡',
    vecteezy: '🎨',
    rawpixel: '📱',
    envato: '💼',
    motionarray: '🎬',
    iconscout: '🎯',
    pixelsquid: '🔷',
    ui8: '💻',
    craftwork: '🔨',
    yellowimages: '💛',
    alamy: '🖼️',
    footagecrate: '📦',
    artgrid_4K: '🎬',
    artgrid_HD: '🎬',
    artlist_footage: '🎬',
    epidemicsound: '🎵',
    artlist_sound: '🎵',
    soundstripe: '🎵',
    motionelements: '🎞️',
    mockupcloud: '☁️',
    vshutter4k: '🎥',
    vshutter: '📹',
    istockphoto_video_fullhd: '📺',
    designi: '✨',
    pixelbuddha: '🧘',
    designbr: '🇧🇷',
    creativefabrica: '🏭',
    uihut: '🏠',
    vfreepik: '🎨',
    mshutter: '📷',
    vshutterSelect4K: '🎥',
    vshutterSelectHD: '📹',
    baixardesign: '📱',
    adobestock_v4k: '🎥',
    adobestock_vhd: '📹',
    pixeden: '⭐',
    istockphoto_video_hdweb_essentials: '📺',
    mrmockup: '🎭',
    lovepik: '💕',
    artgrid_LOG: '📊',
    deeezy: '😎',
    depositphotos_video: '🎬',
    flaticonpack: '📦',
    istockphoto_video_4k: '🎥'
  }

  const logoUrlsForSite = logoUrls[siteKey]
  const fallbackIcon = fallbackIcons[siteKey] || '📁'

  const [imageError, setImageError] = React.useState(false)
  const [currentUrlIndex, setCurrentUrlIndex] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(true)

  const currentLogoUrl = Array.isArray(logoUrlsForSite) ? logoUrlsForSite[currentUrlIndex] : logoUrlsForSite

  const handleImageLoad = () => {
    setIsLoading(false)
  }

  const handleImageError = () => {
    // If we have multiple URLs, try the next one
    if (Array.isArray(logoUrlsForSite) && currentUrlIndex < logoUrlsForSite.length - 1) {
      setCurrentUrlIndex(currentUrlIndex + 1)
      setIsLoading(true)
    } else {
      setImageError(true)
      setIsLoading(false)
    }
  }

  // If no logo URL or image failed to load, show fallback emoji
  if (!currentLogoUrl || imageError) {
    return (
      <div 
        className={`flex items-center justify-center bg-gray-100 rounded ${className}`}
        style={{ width: size, height: size }}
      >
        <span style={{ fontSize: Math.max(16, size * 0.5) }}>{fallbackIcon}</span>
      </div>
    )
  }

  return (
    <div 
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Loading placeholder */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded">
          <span className="text-sm">{fallbackIcon}</span>
        </div>
      )}
      
      {/* Logo image */}
      <Image
        key={currentUrlIndex} // Force re-render when URL changes
        src={currentLogoUrl}
        alt={`${siteName} logo`}
        width={size}
        height={size}
        className={`rounded object-contain bg-white p-1 ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity`}
        onLoad={handleImageLoad}
        onError={handleImageError}
        style={{
          maxWidth: size,
          maxHeight: size,
        }}
      />
    </div>
  )
}

export default SiteLogo
