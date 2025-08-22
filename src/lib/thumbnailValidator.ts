// Thumbnail validation and extraction utility

export async function validateAndGetThumbnail(possibleUrls: string[]): Promise<string | null> {
  for (const url of possibleUrls) {
    try {
      const response = await fetch(url, { 
        method: 'HEAD',
        signal: AbortSignal.timeout(3000) // Quick timeout for HEAD requests
      });
      
      if (response.ok) {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.startsWith('image/')) {
          return url; // Found a valid image
        }
      }
    } catch (error) {
      // Continue to next URL
      continue;
    }
  }
  
  return null; // No valid thumbnail found
}

export function generateShutterstockThumbnailUrls(url: string): string[] {
  const urls: string[] = [];
  
  try {
    // Extract ID and type from URL
    const idMatch = url.match(/-(\d+)$/);
    const id = idMatch?.[1];
    
    const typeMatch = url.match(/image-(photo|vector|illustration)/);
    const type = typeMatch?.[1] || 'photo';
    
    // Extract title from URL path
    const titleMatch = url.match(/\/([^/]+)-(\d+)$/);
    const urlSlug = titleMatch?.[1] || '';
    
    if (!id) return urls;
    
    // Convert slug for different thumbnail formats
    const slugForUrl = urlSlug.toLowerCase();
    
    // Pattern 1: Standard thumbnail (most common)
    urls.push(`https://image.shutterstock.com/image-${type}/${slugForUrl}-${id}-260nw.jpg`);
    
    // Pattern 2: Stock format
    urls.push(`https://image.shutterstock.com/z/stock-${type}-${slugForUrl}-${id}.jpg`);
    
    // Pattern 3: Display format
    urls.push(`https://image.shutterstock.com/display_pic_with_logo/${id}/${slugForUrl}-${id}.jpg`);
    
    // Pattern 4: Mosaic format
    urls.push(`https://image.shutterstock.com/mosaic_250/${id}/${slugForUrl}-${id}.jpg`);
    
    // Pattern 5: Direct CDN (newer format)
    urls.push(`https://www.shutterstock.com/image-${type}/${slugForUrl}-${id}`);
    
    // Pattern 6: Alternative thumbnail sizes
    urls.push(`https://image.shutterstock.com/image-${type}/${slugForUrl}-${id}-150nw.jpg`);
    urls.push(`https://image.shutterstock.com/image-${type}/${slugForUrl}-${id}-450w.jpg`);
    
    // Pattern 7: Simplified format (fallback)
    urls.push(`https://image.shutterstock.com/${id}.jpg`);
    
  } catch (error) {
    console.error('Error generating Shutterstock thumbnail URLs:', error);
  }
  
  return urls;
}

export async function getShutterstockThumbnail(url: string): Promise<string | null> {
  const possibleUrls = generateShutterstockThumbnailUrls(url);
  return await validateAndGetThumbnail(possibleUrls);
}
