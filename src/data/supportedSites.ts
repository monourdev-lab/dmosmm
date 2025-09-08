export interface SupportedSite {
  id: string;
  name: string;
  domain: string;
  category: 'design' | 'filehost' | 'cloud' | 'torrent';
  status: 'online' | 'offline' | 'maintenance' | 'limited';
  premium: boolean;
  description: string;
  descriptionAr: string;
  features: string[];
  maxFileSize?: string;
  downloadSpeed: 'slow' | 'medium' | 'fast' | 'premium';
  icon?: string; // Path to the icon in /icons folder
}

export const supportedSites: SupportedSite[] = [
// ONLY the 40 legitimate design sites that NoHat API supports
  {
    id: 'shutterstock',
    name: 'Shutterstock',
    domain: 'shutterstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium stock photos, vectors, and illustrations',
    descriptionAr: 'صور وفيكتور وتصاميم احترافية',
    features: ['High Quality', '4K Images', 'Commercial License'],
    downloadSpeed: 'premium',
    icon: '/icons/shutterstock.png'
  },
  {
    id: 'vecteezy',
    name: 'Vecteezy',
    domain: 'vecteezy.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Vector graphics and design resources',
    descriptionAr: 'رسومات فيكتورية وموارد التصميم',
    features: ['Vectors', 'Graphics', 'Design Resources'],
    downloadSpeed: 'fast',
    icon: '/icons/vecteezy.png'
  },
  {
    id: 'vectorstock',
    name: 'VectorStock',
    domain: 'vectorstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Royalty-free vector images',
    descriptionAr: 'صور فيكتور خالية من الحقوق',
    features: ['Vector Images', 'Commercial License'],
    downloadSpeed: 'fast',
    icon: '/icons/vectorstock.png'
  },
  {
    id: 'flaticon',
    name: 'Flaticon',
    domain: 'flaticon.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Vector icons and stickers',
    descriptionAr: 'أيقونات فيكتور وملصقات',
    features: ['Icons', 'Stickers', 'Collections'],
    downloadSpeed: 'fast',
    icon: '/icons/flaticon.png'
  },
  {
    id: 'iconscout',
    name: 'IconScout',
    domain: 'iconscout.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Icons, illustrations, and stock photos',
    descriptionAr: 'أيقونات ورسوم توضيحية وصور',
    features: ['Icons', 'Illustrations', 'Photos'],
    downloadSpeed: 'fast',
    icon: '/icons/iconscout.png'
  },
  {
    id: 'envato',
    name: 'Envato Elements',
    domain: 'elements.envato.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Unlimited creative assets',
    descriptionAr: 'أصول إبداعية غير محدودة',
    features: ['Templates', 'Graphics', 'Audio'],
    downloadSpeed: 'premium',
    icon: '/icons/envato.png'
  },
  {
    id: 'ui8',
    name: 'UI8',
    domain: 'ui8.net',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium design resources and UI kits',
    descriptionAr: 'موارد تصميم وحزم واجهات مستخدم مدفوعة',
    features: ['UI Kits', 'Templates', 'Design Systems'],
    downloadSpeed: 'premium',
    icon: '/icons/ui8.png'
  },
  {
    id: 'creativefabrica',
    name: 'Creative Fabrica',
    domain: 'creativefabrica.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Fonts, graphics, and crafting resources',
    descriptionAr: 'خطوط ورسومات وموارد الحرف اليدوية',
    features: ['Fonts', 'Graphics', 'Crafts'],
    downloadSpeed: 'premium',
    icon: '/icons/creativefabrica.png'
  },
  {
    id: 'yellowimages',
    name: 'Yellow Images',
    domain: 'yellowimages.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium mockups and creative objects',
    descriptionAr: 'نماذج أولية وكائنات إبداعية مدفوعة',
    features: ['Mockups', 'Objects', 'Scenes'],
    downloadSpeed: 'premium',
    icon: '/icons/yellowimages.png'
  },
  {
    id: 'rawpixel',
    name: 'Rawpixel',
    domain: 'rawpixel.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Design resources and stock photos',
    descriptionAr: 'موارد التصميم والصور المخزنة',
    features: ['Free Resources', 'Premium Content'],
    downloadSpeed: 'fast',
    icon: '/icons/rawpixel.png'
  },
  {
    id: 'dreamstime',
    name: 'Dreamstime',
    domain: 'dreamstime.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Stock photography and royalty-free images',
    descriptionAr: 'صور مخزنة وصور خالية من الحقوق',
    features: ['Photos', 'Illustrations', 'Vectors'],
    downloadSpeed: 'fast',
    icon: '/icons/dreamstime.png'
  },
  {
    id: 'freepik',
    name: 'Freepik',
    domain: 'freepik.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free and premium vectors, photos, and PSD files',
    descriptionAr: 'فيكتور وصور وملفات PSD مجانية ومدفوعة',
    features: ['Vectors', 'Photos', 'PSD Templates'],
    downloadSpeed: 'fast',
    icon: '/icons/freepik.png'
  },
  {
    id: 'freepik-video',
    name: 'Freepik Video',
    domain: 'freepik.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free and premium video resources from Freepik',
    descriptionAr: 'موارد فيديو مجانية ومدفوعة من Freepik',
    features: ['Stock Videos', 'Motion Graphics'],
    downloadSpeed: 'fast',
    icon: '/icons/freepik.png'
  },
  {
    id: 'adobestock',
    name: 'Adobe Stock',
    domain: 'stock.adobe.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Creative assets integrated with Adobe CC',
    descriptionAr: 'أصول إبداعية متكاملة مع Adobe CC',
    features: ['CC Integration', '4K Videos', '3D Assets'],
    downloadSpeed: 'premium',
    icon: '/icons/adobestock.png'
  },
  {
    id: 'adobestock-video',
    name: 'Adobe Stock Video',
    domain: 'stock.adobe.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Professional video content from Adobe Stock',
    descriptionAr: 'محتوى فيديو احترافي من Adobe Stock',
    features: ['4K Videos', 'HD Quality', 'CC Integration'],
    downloadSpeed: 'premium',
    icon: '/icons/adobestock.png'
  },
  {
    id: 'istockphoto',
    name: 'iStock',
    domain: 'istockphoto.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Affordable stock photos and illustrations',
    descriptionAr: 'صور وتصاميم بأسعار معقولة',
    features: ['Essential', 'Signature', 'Photos'],
    downloadSpeed: 'fast',
    icon: '/icons/istockphoto.png'
  },
  {
    id: 'istock-video-hd',
    name: 'iStock Video HD',
    domain: 'istockphoto.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'HD video content from iStock',
    descriptionAr: 'محتوى فيديو عالي الدقة من iStock',
    features: ['HD Video', 'Stock Footage'],
    downloadSpeed: 'fast',
    icon: '/icons/istockphoto.png'
  },
  {
    id: 'depositphotos',
    name: 'Depositphotos',
    domain: 'depositphotos.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Quality stock content for creative projects',
    descriptionAr: 'محتوى عالي الجودة للمشاريع الإبداعية',
    features: ['Photos', 'Vectors', 'Videos'],
    downloadSpeed: 'fast',
    icon: '/icons/depositphotos.png'
  },
  {
    id: 'storyblocks',
    name: 'Storyblocks',
    domain: 'storyblocks.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Stock video, audio and images',
    descriptionAr: 'فيديو وصوت وصور مخزنة',
    features: ['Video', 'Audio', 'Images'],
    downloadSpeed: 'premium',
    icon: '/icons/storyblocks.png'
  },
  {
    id: '123rf',
    name: '123RF',
    domain: '123rf.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Affordable royalty-free stock photos and graphics',
    descriptionAr: 'صور ورسوم خالية من الحقوق بأسعار معقولة',
    features: ['Photos', 'Vectors', 'Illustrations'],
    downloadSpeed: 'fast'
  },
  {
    id: 'alamy',
    name: 'Alamy',
    domain: 'alamy.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Diverse collection of stock photos',
    descriptionAr: 'مجموعة متنوعة من الصور المخزنة',
    features: ['Editorial', 'Creative', 'Historical'],
    downloadSpeed: 'fast',
    icon: '/icons/alamy.png'
  },
  {
    id: 'pixeden',
    name: 'Pixeden',
    domain: 'pixeden.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium design resources and graphics',
    descriptionAr: 'موارد تصميم ورسوم مدفوعة',
    features: ['Graphics', 'Templates', 'Icons'],
    downloadSpeed: 'premium',
    icon: '/icons/pixeden.png'
  },
  {
    id: 'pixelbuddha',
    name: 'Pixel Buddha',
    domain: 'pixelbuddha.net',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'High-quality design freebies and resources',
    descriptionAr: 'موارد تصميم عالية الجودة',
    features: ['Freebies', 'Premium Resources', 'UI Kits'],
    downloadSpeed: 'premium',
    icon: '/icons/pixelbuddha.png'
  },
  {
    id: 'mockupcloud',
    name: 'Mockup Cloud',
    domain: 'mockupcloud.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium mockups for designers',
    descriptionAr: 'نماذج أولية مدفوعة للمصممين',
    features: ['Mockups', 'Templates', 'Branding'],
    downloadSpeed: 'premium',
    icon: '/icons/mockupcloud.png'
  },
  {
    id: 'designi',
    name: 'Designi',
    domain: 'designi.me',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Creative design resources and templates',
    descriptionAr: 'موارد وقوالب تصميم إبداعية',
    features: ['Templates', 'Graphics', 'Resources'],
    downloadSpeed: 'premium',
    icon: '/icons/designi.png'
  },
  {
    id: 'uihut',
    name: 'UI Hut',
    domain: 'uihut.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free and premium UI resources',
    descriptionAr: 'موارد واجهة المستخدم المجانية والمدفوعة',
    features: ['UI Kits', 'Templates', 'Icons'],
    downloadSpeed: 'fast',
    icon: '/icons/uihut.png'
  },
  {
    id: 'craftwork',
    name: 'Craftwork',
    domain: 'craftwork.design',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium design assets and resources',
    descriptionAr: 'أصول وموارد تصميم مدفوعة',
    features: ['Icons', 'Illustrations', 'UI Kits'],
    downloadSpeed: 'premium',
    icon: '/icons/craftwork.png'
  },
  {
    id: 'deeezy',
    name: 'Deeezy',
    domain: 'deeezy.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Creative marketplace for design resources',
    descriptionAr: 'سوق إبداعي لموارد التصميم',
    features: ['Graphics', 'Templates', 'Fonts'],
    downloadSpeed: 'premium',
    icon: '/icons/deeezy.png'
  },
  {
    id: 'pixelsquid',
    name: 'PixelSquid',
    domain: 'pixelsquid.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: '360° product images and objects',
    descriptionAr: 'صور منتجات وكائنات 360 درجة',
    features: ['360° Images', '3D Objects', 'Transparent'],
    downloadSpeed: 'premium',
    icon: '/icons/pixelsquid.png'
  },
  // Video Content Sites
  {
    id: 'ss-video-4k',
    name: 'Shutterstock Video 4K',
    domain: 'shutterstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: '4K video content from Shutterstock',
    descriptionAr: 'محتوى فيديو 4K من Shutterstock',
    features: ['4K Video', 'Professional Quality'],
    downloadSpeed: 'premium',
    icon: '/icons/shutterstock.png'
  },
  {
    id: 'ss-video-hd',
    name: 'Shutterstock Video HD',
    domain: 'shutterstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'HD video content from Shutterstock',
    descriptionAr: 'محتوى فيديو عالي الدقة من Shutterstock',
    features: ['HD Video', 'Stock Footage'],
    downloadSpeed: 'premium',
    icon: '/icons/shutterstock.png'
  },
  {
    id: 'motionarray',
    name: 'Motion Array',
    domain: 'motionarray.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Video templates, stock footage, and music',
    descriptionAr: 'قوالب فيديو ولقطات وموسيقى',
    features: ['After Effects Templates', 'Stock Footage', 'Music'],
    downloadSpeed: 'premium',
    icon: '/icons/motionarray.png'
  },
  {
    id: 'motionelements',
    name: 'Motion Elements',
    domain: 'motionelements.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Video templates and motion graphics',
    descriptionAr: 'قوالب فيديو ورسوم متحركة',
    features: ['Video Templates', 'Motion Graphics', 'Music'],
    downloadSpeed: 'premium',
    icon: '/icons/motionelements.png'
  },
  {
    id: 'footagecrate',
    name: 'Footage Crate',
    domain: 'footagecrate.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free video effects and stock footage',
    descriptionAr: 'تأثيرات فيديو ولقطات مجانية',
    features: ['Free Footage', 'VFX', 'Transitions'],
    downloadSpeed: 'fast',
    icon: '/icons/footagecrate.png'
  },
  {
    id: 'artgrid-hd',
    name: 'Artgrid HD',
    domain: 'artgrid.io',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Professional HD stock footage for filmmakers',
    descriptionAr: 'لقطات فيديو عالية الدقة احترافية لصانعي الأفلام',
    features: ['HD Video', 'Cinematic Quality', 'Unlimited Downloads'],
    downloadSpeed: 'premium',
    icon: '/icons/artgrid_HD.png'
  },
  {
    id: 'artlist-video-template',
    name: 'Artlist Video/Template',
    domain: 'artlist.io',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Video templates and motion graphics from Artlist',
    descriptionAr: 'قوالب فيديو ورسوم متحركة من Artlist',
    features: ['Video Templates', 'Motion Graphics'],
    downloadSpeed: 'premium',
    icon: '/icons/artlist_footage.png'
  },
  // Audio/Music Sites
  {
    id: 'ss-music',
    name: 'Shutterstock Music',
    domain: 'shutterstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Royalty-free music from Shutterstock',
    descriptionAr: 'موسيقى خالية من الحقوق من Shutterstock',
    features: ['Music', 'Sound Effects', 'Loops'],
    downloadSpeed: 'premium',
    icon: '/icons/shutterstock.png'
  },
  {
    id: 'artlist-music-sfx',
    name: 'Artlist Music/SFX',
    domain: 'artlist.io',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Royalty-free music and sound effects',
    descriptionAr: 'موسيقى وتأثيرات صوتية خالية من الحقوق',
    features: ['Music Licensing', 'Sound Effects', 'Stems'],
    downloadSpeed: 'premium',
    icon: '/icons/artlist_footage.png'
  },
  {
    id: 'epidemicsound',
    name: 'Epidemic Sound',
    domain: 'epidemicsound.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Royalty-free music and sound effects',
    descriptionAr: 'موسيقى وتأثيرات صوتية خالية من الحقوق',
    features: ['Music Library', 'Sound Effects', 'Content Creator License'],
    downloadSpeed: 'premium',
    icon: '/icons/epidemicsound.png'
  },
  {
    id: 'soundstripe',
    name: 'Soundstripe',
    domain: 'soundstripe.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Music and sound effects for content creators',
    descriptionAr: 'موسيقى وتأثيرات صوتية لمنتجي المحتوى',
    features: ['Music', 'SFX', 'Unlimited Downloads'],
    downloadSpeed: 'premium',
    icon: '/icons/soundstripe.png'
  }
];

export const getSitesByCategory = (category: SupportedSite['category']) => {
  return supportedSites.filter(site => site.category === category);
};

export const getOnlineSites = () => {
  return supportedSites.filter(site => site.status === 'online');
};

export const getSiteByDomain = (domain: string) => {
  return supportedSites.find(site => site.domain === domain);
};

export const getTotalSitesCount = () => {
  return supportedSites.length;
};

export const getOnlineSitesCount = () => {
  return supportedSites.filter(site => site.status === 'online').length;
};
