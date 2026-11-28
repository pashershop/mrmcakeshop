import { useEffect } from 'react';

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  ogType?: 'website' | 'product';
  image?: string;
  noIndex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function upsertMetaTag(
  selectorAttr: 'name' | 'property',
  attrValue: string,
  content: string
) {
  let tag = document.head.querySelector(
    `meta[${selectorAttr}="${attrValue}"]`
  ) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(selectorAttr, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string) {
  let link = document.head.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Dynamic document head manager for page titles, meta descriptions, canonical URLs,
 * OpenGraph/Twitter cards, robots directives, and structured Schema.org JSON-LD.
 */
export function SeoHead({
  title,
  description,
  canonicalPath,
  ogType = 'website',
  image,
  noIndex = false,
  jsonLd,
}: SeoHeadProps) {
  const serializedJsonLd = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    document.title = title;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : '';
    const pathname =
      canonicalPath ??
      (typeof window !== 'undefined' ? window.location.pathname : '/');
    const canonicalUrl = origin ? `${origin}${pathname}` : pathname;
    const absoluteImage = image
      ? image.startsWith('http://') || image.startsWith('https://')
        ? image
        : origin
          ? `${origin}${image.startsWith('/') ? image : `/${image}`}`
          : image
      : origin
        ? `${origin}/src/assets/images/hero_strawberry_cake_1795869957479.jpg`
        : '';

    upsertMetaTag('name', 'description', description);
    upsertMetaTag(
      'name',
      'robots',
      noIndex ? 'noindex, nofollow' : 'index, follow'
    );
    upsertLinkTag('canonical', canonicalUrl);

    upsertMetaTag('property', 'og:title', title);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:type', ogType);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:site_name', 'Maison Cake');
    if (absoluteImage) {
      upsertMetaTag('property', 'og:image', absoluteImage);
      upsertMetaTag('name', 'twitter:image', absoluteImage);
    }

    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', title);
    upsertMetaTag('name', 'twitter:description', description);

    const scriptId = 'maison-cake-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (serializedJsonLd) {
      let scriptEl = existingScript as HTMLScriptElement | null;
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = scriptId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = serializedJsonLd;
    } else if (existingScript) {
      existingScript.remove();
    }

    return () => {
      const stale = document.getElementById(scriptId);
      if (stale) {
        stale.remove();
      }
    };
  }, [title, description, canonicalPath, ogType, image, noIndex, serializedJsonLd]);

  return null;
}
