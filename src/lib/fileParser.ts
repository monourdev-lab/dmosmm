import { FilePreview } from '@/types';
import { generateId, extractDomain, formatFileSize } from './utils';
import { scrapeMetadata, scrapeShutterstockData } from './webScraper';

export interface ParsedFileData {
  title: string;
  description?: string;
  thumbnailUrl?: string;
  fileType: 'image' | 'vector' | 'video' | 'audio' | 'document' | 'other';
  fileSize?: string;
  dimensions?: string;
  provider: string;
  tags?: string[];
  isAvailable: boolean;
}

// Provider-specific URL patterns and parsers
const providerParsers = {
  'shutterstock.com': parseShutterstockUrl,
  'gettyimages.com': parseGettyImagesUrl,
  'freepik.com': parseFreepikUrl,
  'pexels.com': parsePexelsUrl,
  'unsplash.com': parseUnsplashUrl,
  'pixabay.com': parsePixabayUrl,
  'depositphotos.com': parseDepositphotosUrl,
  'dreamstime.com': parseDreamstimeUrl,
  'istockphoto.com': parseIstockUrl,
  'stock.adobe.com': parseAdobeStockUrl,
  'vecteezy.com': parseVecteezyUrl,
  'elements.envato.com': parseEnvatoUrl,
  '123rf.com': parse123rfUrl,
};

export async function parseFileUrl(url: string): Promise<FilePreview | null> {
  try {
    const domain = extractDomain(url);
    const parser = providerParsers[domain as keyof typeof providerParsers];
    
    if (!parser) {
      // Generic fallback parser
      const parsedData = await parseGenericUrl(url);
      return {
        id: generateId(),
        url,
        ...parsedData,
        createdAt: new Date(),
      };
    }

    const parsedData = await parser(url);
    
    return {
      id: generateId(),
      url,
      ...parsedData,
      createdAt: new Date(),
    };
  } catch (error) {
    console.error('Error parsing file URL:', error);
    return null;
  }
}

// Shutterstock parser
async function parseShutterstockUrl(url: string): Promise<ParsedFileData> {
  try {
    // Try to scrape real data first
    const scrapedData = await scrapeShutterstockData(url);
    
    // Extract ID from URL patterns like:
    // https://www.shutterstock.com/image-vector/set-ramadan-kareem-labels-eid-offer-1385292311
    // https://www.shutterstock.com/image-photo/example-123456789
    
    const idMatch = url.match(/-(\d+)$/);
    const id = idMatch?.[1];
    
    const typeMatch = url.match(/image-(photo|vector|illustration)/);
    const type = typeMatch?.[1];
    
    let fileType: ParsedFileData['fileType'] = 'image';
    let fileTypeName = 'صورة';
    
    // Use scraped type if available, otherwise determine from URL
    if (scrapedData?.type === 'vector') {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    } else if (type === 'vector' || type === 'illustration') {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    } else if (type === 'photo') {
      fileType = 'image';
      fileTypeName = 'صورة';
    }

    // Extract title from URL if possible
    const titleMatch = url.match(/\/([^/]+)-(\d+)$/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    // Use real scraped data if available, otherwise fallback to generated data
    const title = scrapedData?.title || `ملف Shutterstock ${fileTypeName} ${id ? `#${id}` : ''}`;
    const description = scrapedData?.description || `${fileTypeName} عالية الجودة من Shutterstock مناسبة للاستخدام التجاري${urlTitle ? ` - ${urlTitle}` : ''}`;
    const thumbnailUrl = scrapedData?.image || 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&h=300&fit=crop';
    
    // Generate tags from scraped keywords or use defaults
    const tags = (scrapedData as any)?.keywords || ['تصميم', 'تجاري', 'احترافي', fileTypeName];
    
    return {
      title,
      description,
      thumbnailUrl,
      fileType,
      fileSize: fileType === 'vector' ? '1.8 MB' : '2.5 MB',
      dimensions: (scrapedData as any)?.dimensions || (fileType === 'vector' ? 'قابل للتحجيم' : '4000 × 3000 px'),
      provider: 'Shutterstock',
      tags: tags.slice(0, 4), // Limit to 4 tags
      isAvailable: true,
    };
  } catch (error) {
    console.error('Error parsing Shutterstock URL:', error);
    
    // Fallback to static data if scraping fails
    const idMatch = url.match(/-(\d+)$/);
    const id = idMatch?.[1];
    const typeMatch = url.match(/image-(photo|vector|illustration)/);
    const type = typeMatch?.[1];
    
    let fileType: ParsedFileData['fileType'] = 'image';
    let fileTypeName = 'صورة';
    
    if (type === 'vector' || type === 'illustration') {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    }
    
    return {
      title: `ملف Shutterstock ${fileTypeName} ${id ? `#${id}` : ''}`,
      description: `${fileTypeName} عالية الجودة من Shutterstock مناسبة للاستخدام التجاري`,
      thumbnailUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&h=300&fit=crop',
      fileType,
      fileSize: fileType === 'vector' ? '1.8 MB' : '2.5 MB',
      dimensions: fileType === 'vector' ? 'قابل للتحجيم' : '4000 × 3000 px',
      provider: 'Shutterstock',
      tags: ['تصميم', 'تجاري', 'احترافي', fileTypeName],
      isAvailable: true,
    };
  }
}

// Getty Images parser
async function parseGettyImagesUrl(url: string): Promise<ParsedFileData> {
  const idMatch = url.match(/\/(\d+)(?:\?|$)/);
  const id = idMatch?.[1];

  return {
    title: `صورة Getty Images ${id ? `#${id}` : ''}`,
    description: 'صورة احترافية من Getty Images بجودة عالية',
    thumbnailUrl: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400&h=300&fit=crop',
    fileType: 'image',
    fileSize: '3.2 MB',
    dimensions: '5000 × 3333 px',
    provider: 'Getty Images',
    tags: ['احترافي', 'عالي الجودة', 'تجاري'],
    isAvailable: true,
  };
}

// Freepik parser
async function parseFreepikUrl(url: string): Promise<ParsedFileData> {
  let fileType: ParsedFileData['fileType'] = 'vector';
  
  if (url.includes('/photo/')) {
    fileType = 'image';
  } else if (url.includes('/psd/')) {
    fileType = 'document';
  }

  return {
    title: 'ملف تصميمي من Freepik',
    description: 'ملف تصميمي عالي الجودة من Freepik',
    thumbnailUrl: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop',
    fileType,
    fileSize: '1.8 MB',
    dimensions: 'متغيرة',
    provider: 'Freepik',
    tags: ['فيكتور', 'تصميم', 'مجاني'],
    isAvailable: true,
  };
}

// Pexels parser
async function parsePexelsUrl(url: string): Promise<ParsedFileData> {
  const idMatch = url.match(/\/(\d+)\//);
  const id = idMatch?.[1];

  let fileType: ParsedFileData['fileType'] = 'image';
  if (url.includes('/video/')) {
    fileType = 'video';
  }

  return {
    title: `${fileType === 'video' ? 'فيديو' : 'صورة'} Pexels ${id ? `#${id}` : ''}`,
    description: `${fileType === 'video' ? 'فيديو' : 'صورة'} مجانية عالية الجودة من Pexels`,
    thumbnailUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=300&fit=crop',
    fileType,
    fileSize: fileType === 'video' ? '25.6 MB' : '2.1 MB',
    dimensions: fileType === 'video' ? '1920 × 1080 px' : '4000 × 2667 px',
    provider: 'Pexels',
    tags: ['مجاني', 'عالي الجودة', 'احترافي'],
    isAvailable: true,
  };
}

// Unsplash parser
async function parseUnsplashUrl(url: string): Promise<ParsedFileData> {
  const idMatch = url.match(/\/photo\/[^\/]*-([a-zA-Z0-9_-]+)/);
  const id = idMatch?.[1];

  return {
    title: `صورة Unsplash ${id ? `#${id}` : ''}`,
    description: 'صورة مجانية عالية الدقة من Unsplash',
    thumbnailUrl: 'https://images.unsplash.com/photo-1542831371-29b0f74f9713?w=400&h=300&fit=crop',
    fileType: 'image',
    fileSize: '3.4 MB',
    dimensions: '6000 × 4000 px',
    provider: 'Unsplash',
    tags: ['مجاني', 'فوتوغرافيا', 'طبيعي'],
    isAvailable: true,
  };
}

// Pixabay parser
async function parsePixabayUrl(url: string): Promise<ParsedFileData> {
  let fileType: ParsedFileData['fileType'] = 'image';
  
  if (url.includes('/videos/')) {
    fileType = 'video';
  } else if (url.includes('/vectors/')) {
    fileType = 'vector';
  } else if (url.includes('/music/')) {
    fileType = 'audio';
  }

  return {
    title: `ملف Pixabay`,
    description: `${getFileTypeNameAr(fileType)} مجاني من Pixabay`,
    thumbnailUrl: 'https://images.unsplash.com/photo-1499951360447-b19be8fe80f5?w=400&h=300&fit=crop',
    fileType,
    fileSize: getFileSizeByType(fileType),
    dimensions: getDimensionsByType(fileType),
    provider: 'Pixabay',
    tags: ['مجاني', 'متنوع', 'جودة عالية'],
    isAvailable: true,
  };
}

// Depositphotos parser
async function parseDepositphotosUrl(url: string): Promise<ParsedFileData> {
  const idMatch = url.match(/\/(\d+)/);
  const id = idMatch?.[1];

  return {
    title: `ملف Depositphotos ${id ? `#${id}` : ''}`,
    description: 'ملف تجاري عالي الجودة من Depositphotos',
    thumbnailUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=300&fit=crop',
    fileType: 'image',
    fileSize: '2.8 MB',
    dimensions: '4500 × 3000 px',
    provider: 'Depositphotos',
    tags: ['تجاري', 'احترافي', 'متنوع'],
    isAvailable: true,
  };
}

// Dreamstime parser
async function parseDreamstimeUrl(url: string): Promise<ParsedFileData> {
  return {
    title: 'ملف Dreamstime',
    description: 'صورة تجارية من Dreamstime',
    thumbnailUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=300&fit=crop',
    fileType: 'image',
    fileSize: '2.3 MB',
    dimensions: '3500 × 2300 px',
    provider: 'Dreamstime',
    tags: ['تجاري', 'متوسط الجودة'],
    isAvailable: true,
  };
}

// iStock parser
async function parseIstockUrl(url: string): Promise<ParsedFileData> {
  const idMatch = url.match(/\/gm(\d+)/);
  const id = idMatch?.[1];

  return {
    title: `ملف iStock ${id ? `#${id}` : ''}`,
    description: 'ملف احترافي من iStock by Getty Images',
    thumbnailUrl: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=300&fit=crop',
    fileType: 'image',
    fileSize: '2.9 MB',
    dimensions: '4200 × 2800 px',
    provider: 'iStock',
    tags: ['احترافي', 'getty images', 'تجاري'],
    isAvailable: true,
  };
}

// Adobe Stock parser
async function parseAdobeStockUrl(url: string): Promise<ParsedFileData> {
  try {
    // Enhanced Adobe Stock URL parsing with comprehensive pattern matching
    // Patterns we support:
    // https://stock.adobe.com/images/beautiful-landscape/123456789
    // https://stock.adobe.com/uk/images/grey-plane-map-of-the-world-on-white-background/499605625
    // https://stock.adobe.com/fr/images/some-title/123456
    // https://stock.adobe.com/photo/mountain-landscape/123456789
    // https://stock.adobe.com/vectors/business-icons/345678
    
    const idMatch = url.match(/stock\.adobe\.com\/(?:[a-z]{2}\/)?(?:photo|image|video|images|illustrations|vectors)\/[^\/]*?\/?([0-9]+)(?:\/|\?|$)/) ||
                   url.match(/stock\.adobe\.com\/.*?\/([0-9]{6,})/) ||
                   url.match(/\/(\d{6,})/);
    const id = idMatch?.[1];
    
    // Extract title from URL path
    const titleMatch = url.match(/\/(?:photo|image|video|images|illustrations|vectors)\/([^\/]+?)\/(\d+)/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    // Determine file type based on URL path
    let fileType: ParsedFileData['fileType'] = 'image';
    let fileTypeName = 'صورة';
    
    if (url.includes('/vector') || url.includes('/illustrations')) {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    } else if (url.includes('/video')) {
      fileType = 'video';
      fileTypeName = 'فيديو';
    } else if (url.includes('/photo') || url.includes('/images')) {
      fileType = 'image';
      fileTypeName = 'صورة';
    }
    
    // Enhanced title generation
    const title = urlTitle 
      ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)} - Adobe Stock`
      : `${fileTypeName} Adobe Stock ${id ? `#${id}` : ''}`;
    
    const description = urlTitle
      ? `${fileTypeName} احترافي من Adobe Stock - ${urlTitle}`
      : `${fileTypeName} عالي الجودة من Adobe Stock مناسب للاستخدام التجاري`;
    
    // Generate better thumbnail URL based on ID
    let thumbnailUrl = 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=400&h=300&fit=crop';
    if (id && id.length >= 6) {
      // Try Adobe Stock thumbnail format
      thumbnailUrl = `https://t4.ftcdn.net/jpg/00/${id.substring(0, 2)}/${id.substring(2, 4)}/${id}_240_F_${id}_placeholder.jpg`;
    }
    
    // Generate contextual tags
    const defaultTags = ['adobe stock', 'احترافي', 'تجاري'];
    if (urlTitle) {
      const titleWords = urlTitle.split(' ').slice(0, 2);
      defaultTags.unshift(...titleWords);
    }
    defaultTags.push(fileTypeName);
    
    return {
      title,
      description,
      thumbnailUrl,
      fileType,
      fileSize: fileType === 'vector' ? '2.8 MB' : fileType === 'image' ? '3.1 MB' : '25.5 MB',
      dimensions: fileType === 'vector' ? 'قابل للتحجيم' : fileType === 'image' ? '5000 × 3333 px' : '1920 × 1080 px',
      provider: 'Adobe Stock',
      tags: defaultTags.slice(0, 4), // Limit to 4 tags
      isAvailable: true,
    };
  } catch (error) {
    console.error('Error parsing Adobe Stock URL:', error);
    
    // Fallback to basic parsing
    const idMatch = url.match(/\/(\d+)/);
    const id = idMatch?.[1];
    
    return {
      title: `ملف Adobe Stock ${id ? `#${id}` : ''}`,
      description: 'ملف احترافي من Adobe Stock',
      thumbnailUrl: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=400&h=300&fit=crop',
      fileType: 'image',
      fileSize: '3.1 MB',
      dimensions: '5000 × 3333 px',
      provider: 'Adobe Stock',
      tags: ['adobe', 'احترافي', 'متكامل'],
      isAvailable: true,
    };
  }
}

// Vecteezy parser
async function parseVecteezyUrl(url: string): Promise<ParsedFileData> {
  try {
    // Try to scrape real data first
    const scrapedData = await scrapeMetadata(url);
    
    // Extract ID and title from Vecteezy URL patterns:
    // https://www.vecteezy.com/vector-art/364882-muslim-reading-al-quran-vector
    // https://www.vecteezy.com/photo/123456-some-photo-title
    
    const idMatch = url.match(/\/(vector-art|photo|video)\/(\d+)-/);
    const id = idMatch?.[2];
    const contentType = idMatch?.[1];
    
    // Extract title from URL
    const titleMatch = url.match(/\/(?:vector-art|photo|video)\/\d+-(.*?)$/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    // Determine file type based on URL pattern
    let fileType: ParsedFileData['fileType'] = 'vector';
    let fileTypeName = 'فيكتور';
    
    if (contentType === 'photo') {
      fileType = 'image';
      fileTypeName = 'صورة';
    } else if (contentType === 'video') {
      fileType = 'video';
      fileTypeName = 'فيديو';
    }
    
    // Use scraped data if available, otherwise generate from URL
    const title = scrapedData?.title || 
      (urlTitle ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}` : `${fileTypeName} Vecteezy ${id ? `#${id}` : ''}`);
    
    const description = scrapedData?.description || 
      `${fileTypeName} عالية الجودة من Vecteezy ${urlTitle ? `- ${urlTitle}` : ''}`;
    
    const thumbnailUrl = scrapedData?.image || 
      'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop';
    
    // Generate appropriate tags
    const defaultTags = fileType === 'vector' 
      ? ['فيكتور', 'تصميم', 'رسم', 'احترافي']
      : fileType === 'image'
      ? ['صورة', 'تصوير', 'احترافي', 'جودة عالية']
      : ['فيديو', 'محتوى مرئي', 'احترافي'];
    
    return {
      title,
      description,
      thumbnailUrl,
      fileType,
      fileSize: fileType === 'vector' ? '1.5 MB' : fileType === 'image' ? '2.8 MB' : '15.2 MB',
      dimensions: fileType === 'vector' ? 'قابل للتحجيم' : fileType === 'image' ? '4000 × 3000 px' : '1920 × 1080 px',
      provider: 'Vecteezy',
      tags: defaultTags,
      isAvailable: true,
    };
  } catch (error) {
    console.error('Error parsing Vecteezy URL:', error);
    
    // Fallback to basic parsing if scraping fails
    const idMatch = url.match(/\/(vector-art|photo|video)\/(\d+)-/);
    const id = idMatch?.[2];
    const contentType = idMatch?.[1] || 'vector-art';
    
    const titleMatch = url.match(/\/(?:vector-art|photo|video)\/\d+-(.*?)$/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    let fileType: ParsedFileData['fileType'] = 'vector';
    let fileTypeName = 'فيكتور';
    
    if (contentType === 'photo') {
      fileType = 'image';
      fileTypeName = 'صورة';
    } else if (contentType === 'video') {
      fileType = 'video';
      fileTypeName = 'فيديو';
    }
    
    return {
      title: urlTitle ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}` : `${fileTypeName} Vecteezy ${id ? `#${id}` : ''}`,
      description: `${fileTypeName} عالية الجودة من Vecteezy ${urlTitle ? `- ${urlTitle}` : ''}`,
      thumbnailUrl: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop',
      fileType,
      fileSize: fileType === 'vector' ? '1.5 MB' : fileType === 'image' ? '2.8 MB' : '15.2 MB',
      dimensions: fileType === 'vector' ? 'قابل للتحجيم' : fileType === 'image' ? '4000 × 3000 px' : '1920 × 1080 px',
      provider: 'Vecteezy',
      tags: fileType === 'vector' ? ['فيكتور', 'تصميم', 'رسم'] : fileType === 'image' ? ['صورة', 'تصوير'] : ['فيديو'],
      isAvailable: true,
    };
  }
}

// 123rf parser
async function parse123rfUrl(url: string): Promise<ParsedFileData> {
  try {
    // Try to scrape real data first
    const scrapedData = await scrapeMetadata(url);
    
    // Extract ID from 123rf URL patterns:
    // https://www.123rf.com/photo_238933622_destruction-city-with-fires-explosion.html
    // https://www.123rf.com/clipart-vector/business-design_123456789_abstract-design.html
    
    const idMatch = url.match(/123rf\.com\/.*?_(\d+)_/);
    const id = idMatch?.[1];
    
    // Extract title from URL - everything after the ID
    const titleMatch = url.match(/123rf\.com\/.*?_\d+_([^.]+)(?:\.html?)?$/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    // Determine file type based on URL pattern
    let fileType: ParsedFileData['fileType'] = 'image';
    let fileTypeName = 'صورة';
    
    if (url.includes('clipart-vector') || url.includes('vector')) {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    } else if (url.includes('photo')) {
      fileType = 'image';
      fileTypeName = 'صورة';
    } else if (url.includes('video')) {
      fileType = 'video';
      fileTypeName = 'فيديو';
    }
    
    // Use scraped data if available, otherwise generate from URL
    const title = scrapedData?.title || 
      (urlTitle ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}` : `${fileTypeName} 123RF ${id ? `#${id}` : ''}`);
    
    const description = scrapedData?.description || 
      `${fileTypeName} عالية الجودة من 123RF ${urlTitle ? `- ${urlTitle}` : ''}`;
    
    const thumbnailUrl = scrapedData?.image || 
      'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop';
    
    // Generate appropriate tags based on file type
    const defaultTags = fileType === 'vector' 
      ? ['فيكتور', 'تصميم', '123RF', 'احترافي']
      : fileType === 'image'
      ? ['صورة', 'تصوير', '123RF', 'احترافي']
      : fileType === 'video'
      ? ['فيديو', 'محتوى مرئي', '123RF', 'احترافي']
      : ['123RF', 'احترافي', fileTypeName];
    
    return {
      title,
      description,
      thumbnailUrl,
      fileType,
      fileSize: fileType === 'vector' ? '1.3 MB' : fileType === 'image' ? '2.6 MB' : '18.5 MB',
      dimensions: fileType === 'vector' ? 'قابل للتحجيم' : fileType === 'image' ? '4500 × 3000 px' : '1920 × 1080 px',
      provider: '123RF',
      tags: defaultTags,
      isAvailable: true,
    };
  } catch (error) {
    console.error('Error parsing 123RF URL:', error);
    
    // Fallback to basic parsing if scraping fails
    const idMatch = url.match(/123rf\.com\/.*?_(\d+)_/);
    const id = idMatch?.[1];
    
    const titleMatch = url.match(/123rf\.com\/.*?_\d+_([^.]+)(?:\.html?)?$/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    let fileType: ParsedFileData['fileType'] = 'image';
    let fileTypeName = 'صورة';
    
    if (url.includes('clipart-vector') || url.includes('vector')) {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    } else if (url.includes('video')) {
      fileType = 'video';
      fileTypeName = 'فيديو';
    }
    
    return {
      title: urlTitle ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}` : `${fileTypeName} 123RF ${id ? `#${id}` : ''}`,
      description: `${fileTypeName} عالية الجودة من 123RF ${urlTitle ? `- ${urlTitle}` : ''}`,
      thumbnailUrl: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop',
      fileType,
      fileSize: fileType === 'vector' ? '1.3 MB' : fileType === 'image' ? '2.6 MB' : '18.5 MB',
      dimensions: fileType === 'vector' ? 'قابل للتحجيم' : fileType === 'image' ? '4500 × 3000 px' : '1920 × 1080 px',
      provider: '123RF',
      tags: [fileTypeName, '123RF', 'احترافي'],
      isAvailable: true,
    };
  }
}

// Envato Elements parser
async function parseEnvatoUrl(url: string): Promise<ParsedFileData> {
  try {
    // Try to scrape real data first
    const scrapedData = await scrapeMetadata(url);
    
    // Extract ID and title from Envato Elements URL patterns:
    // https://elements.envato.com/some-title-ABCDEF
    // https://elements.envato.com/item/123456
    // https://elements.envato.com/category/some-title-ABCDEF
    
    const idMatch = url.match(/elements\.envato\.com\/.*?-([A-Z0-9]{6,})(?:\/|$)/) ||
                   url.match(/elements\.envato\.com\/item\/([0-9]+)/) ||
                   url.match(/-([A-Z0-9]{6,})(?:\/|$)/);
    const id = idMatch?.[1];
    
    // Extract title from URL path
    const titleMatch = url.match(/elements\.envato\.com\/(?:[^/]+\/)?([^/]+?)(?:-[A-Z0-9]{6,})?(?:\/|$)/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    // Determine file type based on URL or scraped content
    let fileType: ParsedFileData['fileType'] = 'other';
    let fileTypeName = 'ملف';
    
    // Try to detect file type from URL path or scraped content
    if (url.includes('/graphics/') || url.includes('/illustration')) {
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    } else if (url.includes('/photos/') || url.includes('/stock-')) {
      fileType = 'image';
      fileTypeName = 'صورة';
    } else if (url.includes('/video/') || url.includes('/motion-graphics')) {
      fileType = 'video';
      fileTypeName = 'فيديو';
    } else if (url.includes('/audio/') || url.includes('/music')) {
      fileType = 'audio';
      fileTypeName = 'ملف صوتي';
    } else if (url.includes('/templates/') || url.includes('/web-templates')) {
      fileType = 'document';
      fileTypeName = 'قالب';
    } else {
      // Default to vector for general graphics content
      fileType = 'vector';
      fileTypeName = 'فيكتور';
    }
    
    // Use scraped data if available, otherwise generate from URL
    const title = scrapedData?.title || 
      (urlTitle ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}` : `${fileTypeName} Envato Elements ${id ? `#${id}` : ''}`);
    
    const description = scrapedData?.description || 
      `${fileTypeName} احترافي من Envato Elements ${urlTitle ? `- ${urlTitle}` : ''}`;
    
    const thumbnailUrl = scrapedData?.image || 
      'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop';
    
    // Generate appropriate tags based on file type
    const defaultTags = fileType === 'vector' 
      ? ['فيكتور', 'تصميم', 'إنفاتو', 'احترافي']
      : fileType === 'image'
      ? ['صورة', 'تصوير', 'إنفاتو', 'احترافي']
      : fileType === 'video'
      ? ['فيديو', 'موشن جرافيك', 'إنفاتو', 'احترافي']
      : fileType === 'audio'
      ? ['صوت', 'موسيقى', 'إنفاتو', 'احترافي']
      : ['قالب', 'تصميم', 'إنفاتو', 'احترافي'];
    
    return {
      title,
      description,
      thumbnailUrl,
      fileType,
      fileSize: getFileSizeByType(fileType),
      dimensions: getDimensionsByType(fileType),
      provider: 'Envato Elements',
      tags: defaultTags,
      isAvailable: true,
    };
  } catch (error) {
    console.error('Error parsing Envato Elements URL:', error);
    
    // Fallback to basic parsing if scraping fails
    const idMatch = url.match(/elements\.envato\.com\/.*?-([A-Z0-9]{6,})(?:\/|$)/) ||
                   url.match(/elements\.envato\.com\/item\/([0-9]+)/) ||
                   url.match(/-([A-Z0-9]{6,})(?:\/|$)/);
    const id = idMatch?.[1];
    
    const titleMatch = url.match(/elements\.envato\.com\/(?:[^/]+\/)?([^/]+?)(?:-[A-Z0-9]{6,})?(?:\/|$)/);
    const urlTitle = titleMatch?.[1]?.replace(/-/g, ' ');
    
    // Default to vector type
    let fileType: ParsedFileData['fileType'] = 'vector';
    let fileTypeName = 'فيكتور';
    
    if (url.includes('/photos/') || url.includes('/stock-')) {
      fileType = 'image';
      fileTypeName = 'صورة';
    } else if (url.includes('/video/') || url.includes('/motion-graphics')) {
      fileType = 'video';
      fileTypeName = 'فيديو';
    } else if (url.includes('/audio/') || url.includes('/music')) {
      fileType = 'audio';
      fileTypeName = 'ملف صوتي';
    }
    
    return {
      title: urlTitle ? `${urlTitle.charAt(0).toUpperCase() + urlTitle.slice(1)}` : `${fileTypeName} Envato Elements ${id ? `#${id}` : ''}`,
      description: `${fileTypeName} احترافي من Envato Elements ${urlTitle ? `- ${urlTitle}` : ''}`,
      thumbnailUrl: 'https://images.unsplash.com/photo-1558655146-d09347e92766?w=400&h=300&fit=crop',
      fileType,
      fileSize: getFileSizeByType(fileType),
      dimensions: getDimensionsByType(fileType),
      provider: 'Envato Elements',
      tags: ['إنفاتو', 'احترافي', fileTypeName],
      isAvailable: true,
    };
  }
}

// Generic fallback parser
async function parseGenericUrl(url: string): Promise<ParsedFileData> {
  const domain = extractDomain(url);
  
  try {
    // Try to scrape metadata from any URL
    const scrapedData = await scrapeMetadata(url);
    
    if (scrapedData) {
      // Use scraped data if available
      const title = scrapedData.title || `ملف من ${domain}`;
      const description = scrapedData.description || `ملف تصميمي من ${domain}`;
      const thumbnailUrl = scrapedData.image || 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=300&fit=crop';
      
      return {
        title,
        description,
        thumbnailUrl,
        fileType: 'other',
        fileSize: '2.0 MB',
        dimensions: 'غير محدد',
        provider: scrapedData.siteName || domain,
        tags: ['عام', 'مخصص'],
        isAvailable: true,
      };
    }
  } catch (error) {
    console.error('Error scraping generic URL:', error);
  }
  
  // Fallback to static data if scraping fails
  return {
    title: `ملف من ${domain}`,
    description: `ملف تصميمي من ${domain}`,
    thumbnailUrl: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=300&fit=crop',
    fileType: 'other',
    fileSize: '2.0 MB',
    dimensions: 'غير محدد',
    provider: domain,
    tags: ['عام'],
    isAvailable: false,
  };
}

// Helper functions
function getFileTypeNameAr(type: ParsedFileData['fileType']): string {
  const names = {
    image: 'صورة',
    vector: 'فيكتور',
    video: 'فيديو',
    audio: 'ملف صوتي',
    document: 'مستند',
    other: 'ملف',
  };
  return names[type];
}

function getFileSizeByType(type: ParsedFileData['fileType']): string {
  const sizes = {
    image: '2.5 MB',
    vector: '1.2 MB',
    video: '45.8 MB',
    audio: '8.3 MB',
    document: '5.1 MB',
    other: '1.5 MB',
  };
  return sizes[type];
}

function getDimensionsByType(type: ParsedFileData['fileType']): string {
  const dimensions = {
    image: '4000 × 3000 px',
    vector: 'قابل للتغيير',
    video: '1920 × 1080 px',
    audio: '320 kbps',
    document: 'A4',
    other: 'غير محدد',
  };
  return dimensions[type];
}
