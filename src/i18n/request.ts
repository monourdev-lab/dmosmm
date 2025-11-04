import { getRequestConfig } from 'next-intl/server';

// Ensure a locale is always returned to satisfy next-intl requirements
export default getRequestConfig(async ({ locale }) => {
  const defaultLocale = 'ar';
  const resolvedLocale = locale ?? defaultLocale;

  return {
    locale: resolvedLocale,
    messages: (await import(`../messages/${resolvedLocale}.json`)).default,
  };
});
