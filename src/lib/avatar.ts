/**
 * Avatar Generation Utility
 * Generates unique avatars for users based on their name and email
 */

export interface AvatarConfig {
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  fontSize?: number;
  fontFamily?: string;
  borderRadius?: number;
  style?: 'initials' | 'geometric' | 'gradient';
}

/**
 * Generates a deterministic color based on a string
 */
function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  // Generate a nice color with good contrast
  const hue = Math.abs(hash) % 360;
  const saturation = 65 + (Math.abs(hash) % 35); // 65-100%
  const lightness = 45 + (Math.abs(hash) % 20); // 45-65%
  
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Gets user initials from their name
 */
function getInitials(name: string): string {
  if (!name || name.trim().length === 0) {
    return 'U'; // Default for unnamed users
  }
  
  // Handle Arabic names
  const words = name.trim().split(' ').filter(word => word.length > 0);
  
  if (words.length === 1) {
    // Single name - take first two characters
    const cleanName = words[0].replace(/[^\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFFa-zA-Z]/g, '');
    return cleanName.slice(0, 2).toUpperCase();
  } else {
    // Multiple words - take first character of first two words
    return words.slice(0, 2)
      .map(word => {
        const cleanWord = word.replace(/[^\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFFa-zA-Z]/g, '');
        return cleanWord.charAt(0);
      })
      .join('')
      .toUpperCase();
  }
}

/**
 * Generates an SVG avatar with initials
 */
export function generateInitialsAvatar(
  name: string, 
  email?: string, 
  config: AvatarConfig = {}
): string {
  const {
    size = 100,
    fontSize = Math.round(size * 0.4),
    fontFamily = 'system-ui, -apple-system, sans-serif',
    borderRadius = size / 2,
    style = 'initials'
  } = config;

  const initials = getInitials(name);
  const seed = email || name || 'default';
  const backgroundColor = config.backgroundColor || stringToColor(seed);
  const textColor = config.textColor || '#ffffff';
  
  // Create gradient for more attractive avatars
  const gradientId = `gradient-${Math.abs(seed.split('').reduce((a, b) => a + b.charCodeAt(0), 0))}`;
  const secondaryColor = stringToColor(seed + '_secondary');
  
  if (style === 'gradient') {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${backgroundColor};stop-opacity:1" />
            <stop offset="100%" style="stop-color:${secondaryColor};stop-opacity:1" />
          </linearGradient>
        </defs>
        <rect width="${size}" height="${size}" rx="${borderRadius}" fill="url(#${gradientId})" />
        <text 
          x="50%" 
          y="50%" 
          font-family="${fontFamily}" 
          font-size="${fontSize}" 
          font-weight="600"
          fill="${textColor}" 
          text-anchor="middle" 
          dominant-baseline="central"
          style="user-select: none;"
        >
          ${initials}
        </text>
      </svg>
    `.replace(/\s+/g, ' ').trim();
  } else if (style === 'geometric') {
    // Generate geometric pattern
    const hash = Math.abs(seed.split('').reduce((a, b) => a + b.charCodeAt(0), 0));
    const patterns = [];
    
    for (let i = 0; i < 4; i++) {
      const x = (hash * (i + 1)) % (size * 0.8);
      const y = (hash * (i + 2)) % (size * 0.8);
      const radius = 5 + (hash * (i + 3)) % 15;
      const opacity = 0.1 + ((hash * (i + 4)) % 30) / 100;
      
      patterns.push(`<circle cx="${x}" cy="${y}" r="${radius}" fill="${textColor}" opacity="${opacity}" />`);
    }
    
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${size}" height="${size}" rx="${borderRadius}" fill="${backgroundColor}" />
        ${patterns.join('')}
        <text 
          x="50%" 
          y="50%" 
          font-family="${fontFamily}" 
          font-size="${fontSize}" 
          font-weight="600"
          fill="${textColor}" 
          text-anchor="middle" 
          dominant-baseline="central"
          style="user-select: none;"
        >
          ${initials}
        </text>
      </svg>
    `.replace(/\s+/g, ' ').trim();
  }
  
  // Default initials style
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" rx="${borderRadius}" fill="${backgroundColor}" />
      <text 
        x="50%" 
        y="50%" 
        font-family="${fontFamily}" 
        font-size="${fontSize}" 
        font-weight="600"
        fill="${textColor}" 
        text-anchor="middle" 
        dominant-baseline="central"
        style="user-select: none;"
      >
        ${initials}
      </text>
    </svg>
  `.replace(/\s+/g, ' ').trim();
}

/**
 * Converts SVG to base64 data URL
 */
export function svgToDataUrl(svg: string): string {
  const base64 = btoa(unescape(encodeURIComponent(svg)));
  return `data:image/svg+xml;base64,${base64}`;
}

/**
 * Generates a complete avatar data URL for a user
 */
export function generateUserAvatar(
  name: string, 
  email?: string, 
  config: AvatarConfig = {}
): string {
  const svg = generateInitialsAvatar(name, email, config);
  return svgToDataUrl(svg);
}

/**
 * Avatar styles presets
 */
export const AVATAR_STYLES = {
  default: { style: 'initials' as const },
  initials: { style: 'initials' as const },
  gradient: { style: 'gradient' as const },
  geometric: { style: 'geometric' as const },
  small: { size: 40, fontSize: 16 },
  medium: { size: 80, fontSize: 32 },
  large: { size: 120, fontSize: 48 },
  rounded: { borderRadius: 8 },
  circular: { borderRadius: 50 }
} as const;

/**
 * Generates multiple avatar variations for user to choose from
 */
export function generateAvatarVariations(name: string, email?: string): Array<{
  id: string;
  name: string;
  dataUrl: string;
  config: AvatarConfig;
}> {
  const variations = [
    { id: 'gradient', name: 'Gradient', config: { ...AVATAR_STYLES.gradient } },
    { id: 'geometric', name: 'Geometric', config: { ...AVATAR_STYLES.geometric } },
    { id: 'default', name: 'Simple', config: { ...AVATAR_STYLES.default } },
  ];
  
  return variations.map(variation => ({
    ...variation,
    dataUrl: generateUserAvatar(name, email, variation.config)
  }));
}
