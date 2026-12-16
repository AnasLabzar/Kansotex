import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const locales = ['fr', 'en'];
const defaultLocale = 'fr';

// One address per page: https://kansotex.com/<locale>/...
// Google Search Console showed the same pages indexed under http://, www. and locale-less URLs.
const CANONICAL_ORIGIN = 'https://kansotex.com';
const CANONICAL_HOST = 'kansotex.com';
const PRODUCTION_HOSTS = new Set([CANONICAL_HOST, `www.${CANONICAL_HOST}`]);

function firstHeaderValue(value: string | null): string {
  return (value || '').split(',')[0].trim().toLowerCase();
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Behind cPanel/Apache the public host may arrive in x-forwarded-host.
  // http -> https is NOT handled here: a wrong x-forwarded-proto from the host server would cause
  // a redirect loop. Force HTTPS at server level (.htaccess / cPanel "Force HTTPS Redirect") instead;
  // that redirect should go straight to https://kansotex.com.
  const host = (firstHeaderValue(request.headers.get('x-forwarded-host')) || firstHeaderValue(request.headers.get('host'))).replace(/:\d+$/, '');
  const isProductionHost = PRODUCTION_HOSTS.has(host);
  const wrongHost = isProductionHost && host !== CANONICAL_HOST;

  const isFile = /\.[a-z0-9]+$/i.test(pathname);
  const pathnameHasLocale = locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );
  const missingLocale = !isFile && !pathnameHasLocale;

  if (wrongHost || missingLocale) {
    // Everything is fixed in a single 308 hop, so no redirect chains (www -> apex -> /fr).
    const targetPath = missingLocale
      ? pathname === '/' ? `/${defaultLocale}` : `/${defaultLocale}${pathname}`
      : pathname;
    const target = isProductionHost
      ? new URL(`${targetPath}${search}`, CANONICAL_ORIGIN)
      : new URL(`${targetPath}${search}`, request.url);
    const response = NextResponse.redirect(target, 308);
    response.headers.set('x-next-intl-locale', defaultLocale);
    return response;
  }

  const locale = isFile ? defaultLocale : pathname.split('/')[1];
  const response = NextResponse.next();
  response.headers.set('x-next-intl-locale', locale);
  return response;
}

export const config = {
  // All pages and public files (so www/http versions of sitemap.xml and images also redirect),
  // but never API routes or Next.js build assets.
  matcher: ['/((?!api|_next/static|_next/image|_vercel).*)'],
};
