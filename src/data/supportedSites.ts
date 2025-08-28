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
// Design & Stock Photo Sites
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
    status: 'limited',
    premium: false,
    description: 'Free vector art and graphics (download service in development)',
    descriptionAr: 'رسومات وفيكتور مجانية (خدمة التحميل قيد التطوير)',
    features: ['Free Vectors', 'Premium Content', 'Limited Support'],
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
    id: 'getty-images',
    name: 'Getty Images',
    domain: 'gettyimages.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Professional photography and creative imagery',
    descriptionAr: 'صور احترافية وتصاميم إبداعية',
    features: ['Editorial', 'Creative', 'Archival'],
    downloadSpeed: 'premium'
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
    id: 'adobe-stock',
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
    id: 'istock',
    name: 'iStock',
    domain: 'istockphoto.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Affordable stock photos and illustrations',
    descriptionAr: 'صور وتصاميم بأسعار معقولة',
    features: ['Essential', 'Signature', 'Video'],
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
    id: 'pexels',
    name: 'Pexels',
    domain: 'pexels.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free stock photos and videos',
    descriptionAr: 'صور وفيديوهات مجانية عالية الجودة',
    features: ['Free License', 'No Attribution Required'],
    downloadSpeed: 'fast'
  },
  {
    id: 'unsplash',
    name: 'Unsplash',
    domain: 'unsplash.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'High-resolution photos from professional photographers',
    descriptionAr: 'صور عالية الدقة من مصورين محترفين',
    features: ['Free License', 'High Resolution'],
    downloadSpeed: 'fast'
  },
  {
    id: 'pixabay',
    name: 'Pixabay',
    domain: 'pixabay.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free images, videos and music',
    descriptionAr: 'صور وفيديوهات وموسيقى مجانية',
    features: ['Photos', 'Videos', 'Music'],
    downloadSpeed: 'fast'
  },
  
  // File Hosting Sites (from debrid-link.com)
  {
    id: '1fichier',
    name: '1fichier',
    domain: '1fichier.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'File hosting service with premium features',
    descriptionAr: 'خدمة رفع الملفات مع ميزات مدفوعة',
    features: ['Large Files', 'Resume Downloads'],
    maxFileSize: '300GB',
    downloadSpeed: 'medium'
  },
  {
    id: 'mega',
    name: 'Mega',
    domain: 'mega.nz',
    category: 'cloud',
    status: 'online',
    premium: false,
    description: 'Secure cloud storage and file sharing',
    descriptionAr: 'تخزين سحابي آمن ومشاركة الملفات',
    features: ['End-to-End Encryption', 'Large Storage'],
    maxFileSize: '50GB',
    downloadSpeed: 'fast'
  },
  {
    id: 'katfile',
    name: 'Katfile',
    domain: 'katfile.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'File hosting with fast downloads',
    descriptionAr: 'رفع الملفات مع تحميل سريع',
    features: ['Fast Downloads', 'Resume Support'],
    downloadSpeed: 'medium'
  },
  {
    id: 'fikper',
    name: 'Fikper',
    domain: 'fikper.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Modern file hosting platform',
    descriptionAr: 'منصة رفع ملفات حديثة',
    features: ['Modern UI', 'Fast Servers'],
    downloadSpeed: 'medium'
  },
  {
    id: 'pixeldrain',
    name: 'Pixeldrain',
    domain: 'pixeldrain.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Simple and fast file sharing',
    descriptionAr: 'مشاركة ملفات بسيطة وسريعة',
    features: ['No Registration Required', 'API Access'],
    downloadSpeed: 'fast'
  },
  {
    id: 'turbobit',
    name: 'Turbobit',
    domain: 'turbobit.net',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'File hosting with premium speeds',
    descriptionAr: 'رفع الملفات مع سرعات مدفوعة',
    features: ['Premium Speeds', 'Large Storage'],
    downloadSpeed: 'medium'
  },
  {
    id: 'mediafire',
    name: 'MediaFire',
    domain: 'mediafire.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Popular file hosting and sharing service',
    descriptionAr: 'خدمة رفع ومشاركة ملفات شهيرة',
    features: ['Easy Sharing', 'Mobile Apps'],
    maxFileSize: '20GB',
    downloadSpeed: 'fast'
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    domain: 'dropbox.com',
    category: 'cloud',
    status: 'online',
    premium: true,
    description: 'Cloud storage and file synchronization',
    descriptionAr: 'تخزين سحابي ومزامنة الملفات',
    features: ['Sync', 'Collaboration', 'Version History'],
    downloadSpeed: 'premium'
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    domain: 'drive.google.com',
    category: 'cloud',
    status: 'online',
    premium: false,
    description: 'Google\'s cloud storage service',
    descriptionAr: 'خدمة التخزين السحابي من Google',
    features: ['15GB Free', 'Google Integration'],
    downloadSpeed: 'fast'
  },
  {
    id: 'filestore',
    name: 'Filestore',
    domain: 'filestore.to',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Simple file storage solution',
    descriptionAr: 'حل بسيط لتخزين الملفات',
    features: ['Simple Interface', 'Direct Links'],
    downloadSpeed: 'medium'
  },
  {
    id: 'rapidgator',
    name: 'RapidGator',
    domain: 'rapidgator.net',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'File hosting with premium benefits',
    descriptionAr: 'رفع الملفات مع مزايا مدفوعة',
    features: ['Premium Speeds', 'No Ads'],
    downloadSpeed: 'medium'
  },
  {
    id: 'uploaded',
    name: 'Uploaded',
    domain: 'uploaded.net',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Premium file hosting service',
    descriptionAr: 'خدمة رفع ملفات مدفوعة',
    features: ['Premium Only', 'High Speed'],
    downloadSpeed: 'premium'
  },
  {
    id: 'filefactory',
    name: 'FileFactory',
    domain: 'filefactory.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Established file hosting service',
    descriptionAr: 'خدمة رفع ملفات راسخة',
    features: ['Established', 'Reliable'],
    downloadSpeed: 'medium'
  },
  {
    id: 'nitroflare',
    name: 'NitroFlare',
    domain: 'nitroflare.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'High-speed file hosting',
    descriptionAr: 'رفع ملفات عالي السرعة',
    features: ['High Speed', 'Reliable'],
    downloadSpeed: 'fast'
  },
  {
    id: 'zippyshare',
    name: 'ZippyShare',
    domain: 'zippyshare.com',
    category: 'filehost',
    status: 'offline',
    premium: false,
    description: 'Former popular file sharing service (closed)',
    descriptionAr: 'خدمة مشاركة ملفات شهيرة سابقاً (مغلقة)',
    features: ['Free', 'No Registration'],
    downloadSpeed: 'fast'
  },
  {
    id: 'sendspace',
    name: 'SendSpace',
    domain: 'sendspace.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Easy file sending and storage',
    descriptionAr: 'إرسال وتخزين الملفات بسهولة',
    features: ['Easy Sending', 'Email Integration'],
    downloadSpeed: 'medium'
  },
  {
    id: 'wetransfer',
    name: 'WeTransfer',
    domain: 'wetransfer.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Simple way to send big files',
    descriptionAr: 'طريقة بسيطة لإرسال الملفات الكبيرة',
    features: ['Up to 2GB Free', 'No Registration'],
    maxFileSize: '2GB',
    downloadSpeed: 'fast'
  },
  
  // Additional popular file hosts
  {
    id: 'gofile',
    name: 'GoFile',
    domain: 'gofile.io',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'Free file sharing platform',
    descriptionAr: 'منصة مشاركة ملفات مجانية',
    features: ['No Registration', 'Unlimited Storage'],
    downloadSpeed: 'medium'
  },
  {
    id: 'anonfiles',
    name: 'AnonFiles',
    domain: 'anonfiles.com',
    category: 'filehost',
    status: 'offline',
    premium: false,
    description: 'Anonymous file sharing (discontinued)',
    descriptionAr: 'مشاركة ملفات مجهولة (متوقفة)',
    features: ['Anonymous', 'No Registration'],
    downloadSpeed: 'medium'
  },
  {
    id: 'workupload',
    name: 'WorkUpload',
    domain: 'workupload.com',
    category: 'filehost',
    status: 'online',
    premium: false,
    description: 'File hosting for work and personal use',
    descriptionAr: 'رفع الملفات للعمل والاستخدام الشخصي',
    features: ['Work Focused', 'Collaboration'],
    downloadSpeed: 'medium'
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
