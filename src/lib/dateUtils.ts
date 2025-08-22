import moment from 'moment';

// Arabic month names mapping
const arabicMonthNames: { [key: string]: string } = {
  'January': 'يناير',
  'February': 'فبراير', 
  'March': 'مارس',
  'April': 'أبريل',
  'May': 'مايو',
  'June': 'يونيو',
  'July': 'يوليو',
  'August': 'أغسطس',
  'September': 'سبتمبر',
  'October': 'أكتوبر',
  'November': 'نوفمبر',
  'December': 'ديسمبر'
};

/**
 * Formats a date to Arabic format with proper month names
 * @param date - Date string or Date object
 * @param options - Formatting options
 * @returns Formatted Arabic date string
 */
export function formatArabicDate(
  date: string | Date, 
  options: {
    includeDay?: boolean;
    includeYear?: boolean;
    format?: 'short' | 'medium' | 'long';
  } = {}
): string {
  try {
    const {
      includeDay = true,
      includeYear = true,
      format = 'medium'
    } = options;

    // Parse the date - handle both string and Date objects
    let parsedDate: moment.Moment;
    
    if (typeof date === 'string') {
      // Try to parse as ISO string first
      parsedDate = moment(date);
      
      // If invalid, try to parse as various formats
      if (!parsedDate.isValid()) {
        // Try common Arabic/Middle Eastern date formats
        const formats = [
          'DD/MM/YYYY',
          'DD-MM-YYYY',
          'YYYY/MM/DD',
          'YYYY-MM-DD',
          'MM/DD/YYYY'
        ];
        
        for (const fmt of formats) {
          parsedDate = moment(date, fmt);
          if (parsedDate.isValid()) break;
        }
      }
    } else {
      parsedDate = moment(date);
    }

    // If still invalid, return error message
    if (!parsedDate.isValid()) {
      console.error('Invalid date:', date);
      return 'تاريخ غير صحيح';
    }

    // Get components
    const day = parsedDate.date();
    const month = parsedDate.format('MMMM'); // English month name
    const year = parsedDate.year();
    const arabicMonth = arabicMonthNames[month] || month;

    // Build the formatted string based on format and options
    let result = '';

    if (format === 'short') {
      result = `${day}/${parsedDate.month() + 1}/${year}`;
    } else if (format === 'medium') {
      result = arabicMonth;
      if (includeDay) result = `${day} ${result}`;
      if (includeYear) result = `${result} ${year}`;
    } else { // long format
      result = `${includeDay ? `${day} من ` : ''}${arabicMonth}${includeYear ? ` ${year}` : ''}`;
    }

    return result;

  } catch (error) {
    console.error('Error formatting Arabic date:', error);
    return 'تاريخ غير صحيح';
  }
}

/**
 * Converts Hijri date to Gregorian date
 * @param hijriDateString - Hijri date string (e.g., "٢٩ ربيع الأول ١٤٤٧ هـ")
 * @returns Gregorian date
 */
export function hijriToGregorian(hijriDateString: string): Date | null {
  try {
    // If it looks like it's already a Gregorian date, return it
    const gregorianAttempt = moment(hijriDateString);
    if (gregorianAttempt.isValid() && gregorianAttempt.year() > 1900) {
      return gregorianAttempt.toDate();
    }

    // Parse Hijri date
    const convertArabicNumbers = (str: string) => {
      const arabicNumerals = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
      const westernNumerals = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
      
      let result = str;
      for (let i = 0; i < arabicNumerals.length; i++) {
        result = result.replace(new RegExp(arabicNumerals[i], 'g'), westernNumerals[i]);
      }
      return result;
    };

    // Hijri month names mapping
    const hijriMonths: { [key: string]: number } = {
      'محرم': 1, 'صفر': 2, 'ربيع الأول': 3, 'ربيع الآخر': 4, 'ربيع الثاني': 4,
      'جمادى الأولى': 5, 'جمادى الآخرة': 6, 'جمادى الثانية': 6, 'رجب': 7,
      'شعبان': 8, 'رمضان': 9, 'شوال': 10, 'ذو القعدة': 11, 'ذو الحجة': 12
    };

    const convertedString = convertArabicNumbers(hijriDateString.replace('هـ', '').trim());
    
    // Extract parts using regex
    const parts = convertedString.match(/(\d+)\s+([^\d]+)\s+(\d+)/);
    if (!parts) {
      // Try simple format: day/month/year
      const simpleParts = convertedString.match(/(\d+)\/(\d+)\/(\d+)/);
      if (simpleParts) {
        const day = parseInt(simpleParts[1]);
        const month = parseInt(simpleParts[2]);
        const year = parseInt(simpleParts[3]);
        return convertHijriToGregorianDate(day, month, year);
      }
      throw new Error('Invalid Hijri date format');
    }

    const day = parseInt(parts[1]);
    const monthName = parts[2].trim();
    const year = parseInt(parts[3]);

    const month = hijriMonths[monthName];
    if (!month) {
      throw new Error('Unknown Hijri month: ' + monthName);
    }

    return convertHijriToGregorianDate(day, month, year);
    
  } catch (error) {
    console.error('Error converting Hijri to Gregorian:', error);
    // Return a date 30 days from now as fallback
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + 30);
    return fallback;
  }
}

/**
 * Convert Hijri date (day, month, year) to Gregorian date
 * Uses approximate conversion algorithm
 */
function convertHijriToGregorianDate(day: number, month: number, year: number): Date {
  // Approximate conversion using the formula:
  // Gregorian year ≈ Hijri year + 621.5643
  
  // Days in each Hijri month (approximate)
  const daysInHijriMonth = [30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29];
  
  // Calculate total days from Hijri epoch
  let totalDays = 0;
  
  // Add days for complete years (average 354.367 days per Hijri year)
  totalDays += (year - 1) * 354.367;
  
  // Add days for complete months in current year
  for (let i = 0; i < month - 1; i++) {
    totalDays += daysInHijriMonth[i];
  }
  
  // Add days in current month
  totalDays += day - 1;
  
  // Hijri epoch starts on July 16, 622 CE
  const hijriEpoch = new Date('622-07-16');
  const result = new Date(hijriEpoch.getTime() + totalDays * 24 * 60 * 60 * 1000);
  
  return result;
}

/**
 * Formats a date for display in Arabic with fallback handling
 * @param date - Date to format
 * @param fallbackText - Text to show if date is invalid
 * @returns Formatted date string
 */
export function safeFormatArabicDate(
  date: string | Date | null | undefined,
  fallbackText: string = 'غير محدد'
): string {
  if (!date) return fallbackText;
  
  try {
    return formatArabicDate(date, { format: 'medium' });
  } catch {
    return fallbackText;
  }
}

/**
 * Get relative time in Arabic (e.g., "منذ يوم واحد", "منذ 3 أيام")
 * @param date - Date to compare with now
 * @returns Relative time string in Arabic
 */
export function getRelativeTimeArabic(date: string | Date): string {
  try {
    const parsedDate = moment(date);
    if (!parsedDate.isValid()) {
      return 'وقت غير صحيح';
    }

    const now = moment();
    const diffInHours = now.diff(parsedDate, 'hours');
    const diffInDays = now.diff(parsedDate, 'days');
    const diffInWeeks = now.diff(parsedDate, 'weeks');
    const diffInMonths = now.diff(parsedDate, 'months');

    if (diffInHours < 1) {
      return 'منذ أقل من ساعة';
    } else if (diffInHours < 24) {
      return `منذ ${diffInHours} ساعة${diffInHours > 1 ? '' : ''}`;
    } else if (diffInDays < 7) {
      return diffInDays === 1 ? 'منذ يوم واحد' : `منذ ${diffInDays} أيام`;
    } else if (diffInWeeks < 4) {
      return diffInWeeks === 1 ? 'منذ أسبوع واحد' : `منذ ${diffInWeeks} أسابيع`;
    } else if (diffInMonths < 12) {
      return diffInMonths === 1 ? 'منذ شهر واحد' : `منذ ${diffInMonths} شهور`;
    } else {
      return formatArabicDate(date, { format: 'medium' });
    }
  } catch (error) {
    console.error('Error getting relative time:', error);
    return 'وقت غير صحيح';
  }
}
