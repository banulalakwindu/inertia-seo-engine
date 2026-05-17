import { Head, usePage } from '@inertiajs/react';
import { createElement, type ReactNode } from 'react';
import type { InertiaSeoPayload } from './types';

export type InertiaSeoHeadPageProps = {
    name?: string;
    appUrl?: string;
    seo?: InertiaSeoPayload | null;
};

/** `Node.ELEMENT_NODE` without relying on DOM `Node` in SSR. */
const ELEMENT_NODE = 1;

/** Void HTML elements — no closing tag / no children in React. */
const VOID_HTML = new Set([
    'area',
    'base',
    'br',
    'col',
    'embed',
    'hr',
    'img',
    'input',
    'link',
    'meta',
    'param',
    'source',
    'track',
    'wbr',
]);

function jsonLdGraphs(jsonLd: unknown): unknown[] {
    if (jsonLd == null) {
        return [];
    }
    if (Array.isArray(jsonLd)) {
        return jsonLd.filter(
            (item) => item !== null && typeof item === 'object',
        );
    }
    if (typeof jsonLd === 'object') {
        return [jsonLd];
    }
    return [];
}

function toAbsoluteUrl(appUrl: string | undefined, path: string): string {
    if (!path) {
        return appUrl ?? '';
    }

    if (path.startsWith('http')) {
        return path;
    }

    const base = (
        appUrl ?? (typeof window !== 'undefined' ? window.location.origin : '')
    ).replace(/\/$/, '');
    const p = path.startsWith('/') ? path : `/${path}`;

    return `${base}${p}`;
}

/**
 * Map DOM attribute names to React DOM prop names where they differ.
 */
function htmlAttributesToProps(el: Element): Record<string, string | boolean> {
    const props: Record<string, string | boolean> = {};
    for (const { name, value } of Array.from(el.attributes)) {
        switch (name) {
            case 'class':
                props.className = value;
                break;
            case 'for':
                props.htmlFor = value;
                break;
            case 'charset':
                props.charSet = value;
                break;
            case 'http-equiv':
                props.httpEquiv = value;
                break;
            case 'crossorigin':
                props.crossOrigin = value;
                break;
            case 'autoplay':
            case 'defer':
            case 'disabled':
            case 'hidden':
            case 'loop':
            case 'multiple':
            case 'muted':
            case 'readonly':
            case 'required':
            case 'selected':
                props[name] = value === '' || value === name;
                break;
            default:
                props[name] = value;
        }
    }
    return props;
}

/**
 * Convert one trusted `<head>` element to a React node (no filtering by tag type).
 */
function headElementToReact(el: Element, index: number): ReactNode | null {
    const tag = el.tagName.toLowerCase();
    const baseProps = htmlAttributesToProps(el) as Record<string, unknown>;
    baseProps.key = `seo-snippet-${tag}-${index}`;

    if (VOID_HTML.has(tag)) {
        return createElement(tag, baseProps);
    }

    if (tag === 'script') {
        const src = el.getAttribute('src');
        if (src != null && src !== '') {
            return createElement('script', baseProps);
        }
        const inner = el.textContent ?? '';
        return createElement('script', {
            ...baseProps,
            dangerouslySetInnerHTML: { __html: inner },
        });
    }

    if (tag === 'style') {
        const inner = el.textContent ?? '';
        return createElement('style', {
            ...baseProps,
            dangerouslySetInnerHTML: { __html: inner },
        });
    }

    if (tag === 'noscript') {
        return createElement('noscript', {
            ...baseProps,
            dangerouslySetInnerHTML: { __html: el.innerHTML },
        });
    }

    if (tag === 'title') {
        return createElement('title', baseProps, el.textContent ?? '');
    }

    const childEls = Array.from(el.children);
    if (childEls.length > 0) {
        const nested = childEls
            .map((child, j) => headElementToReact(child, index * 100 + j + 1))
            .filter((n): n is ReactNode => n != null);
        if (nested.length > 0) {
            return createElement(tag, baseProps, ...nested);
        }
    }

    const text = el.textContent ?? '';
    if (text.trim() !== '') {
        return createElement(tag, baseProps, text);
    }

    return createElement(tag, baseProps);
}

function headChildNodesToReact(childNodes: ArrayLike<ChildNode>): ReactNode[] {
    const out: ReactNode[] = [];
    let i = 0;
    Array.from(childNodes).forEach((node) => {
        if (node.nodeType !== ELEMENT_NODE) {
            return;
        }
        const el = node as Element;
        const n = headElementToReact(el, i);
        if (n != null) {
            out.push(n);
            i += 1;
        }
    });
    return out;
}

function parseAttrsFromAttrString(attrString: string): Record<string, string> {
    const props: Record<string, string> = {};
    const attrRe =
        /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([\w.-]+))/g;
    let am;
    while ((am = attrRe.exec(attrString)) !== null) {
        const name = am[1];
        const value = am[2] ?? am[3] ?? am[4] ?? '';
        if (name === 'class') {
            props.className = value;
        } else if (name === 'http-equiv') {
            props.httpEquiv = value;
        } else if (name === 'charset') {
            props.charSet = value;
        } else if (name === 'crossorigin') {
            props.crossOrigin = value;
        } else {
            props[name] = value;
        }
    }
    return props;
}

/**
 * Fallback when `DOMParser` is missing (typical Node SSR): extract common head tags without filtering content.
 */
function headHtmlSnippetsRegexFallback(html: string): ReactNode[] {
    const out: ReactNode[] = [];
    let i = 0;
    const consumed: [number, number][] = [];

    const markConsumed = (start: number, end: number) => {
        consumed.push([start, end]);
    };

    const isInsideConsumed = (pos: number) =>
        consumed.some(([a, b]) => pos >= a && pos < b);

    const scriptRe = /<\s*script\b([^>]*)>([\s\S]*?)<\/\s*script\s*>/gi;
    let sm: RegExpExecArray | null;
    while ((sm = scriptRe.exec(html)) !== null) {
        const full = sm[0];
        const attrString = sm[1] ?? '';
        const inner = sm[2] ?? '';
        const start = sm.index;
        markConsumed(start, start + full.length);
        const base = parseAttrsFromAttrString(attrString);
        base.key = `seo-snippet-fb-script-${i}`;
        i += 1;
        const src = base.src as string | undefined;
        if (src != null && src !== '') {
            out.push(createElement('script', base));
        } else {
            out.push(
                createElement('script', {
                    ...base,
                    dangerouslySetInnerHTML: { __html: inner },
                }),
            );
        }
    }

    const styleRe = /<\s*style\b([^>]*)>([\s\S]*?)<\/\s*style\s*>/gi;
    while ((sm = styleRe.exec(html)) !== null) {
        const full = sm[0];
        const attrString = sm[1] ?? '';
        const inner = sm[2] ?? '';
        const start = sm.index;
        markConsumed(start, start + full.length);
        const base = parseAttrsFromAttrString(attrString);
        base.key = `seo-snippet-fb-style-${i}`;
        i += 1;
        out.push(
            createElement('style', {
                ...base,
                dangerouslySetInnerHTML: { __html: inner },
            }),
        );
    }

    const titleRe = /<\s*title\b([^>]*)>([\s\S]*?)<\/\s*title\s*>/gi;
    while ((sm = titleRe.exec(html)) !== null) {
        const full = sm[0];
        const inner = (sm[2] ?? '').trim();
        const start = sm.index;
        markConsumed(start, start + full.length);
        const base = parseAttrsFromAttrString(sm[1] ?? '');
        base.key = `seo-snippet-fb-title-${i}`;
        i += 1;
        out.push(createElement('title', base, inner));
    }

    const noscriptRe = /<\s*noscript\b([^>]*)>([\s\S]*?)<\/\s*noscript\s*>/gi;
    while ((sm = noscriptRe.exec(html)) !== null) {
        const full = sm[0];
        const inner = sm[2] ?? '';
        const start = sm.index;
        markConsumed(start, start + full.length);
        const base = parseAttrsFromAttrString(sm[1] ?? '');
        base.key = `seo-snippet-fb-noscript-${i}`;
        i += 1;
        out.push(
            createElement('noscript', {
                ...base,
                dangerouslySetInnerHTML: { __html: inner },
            }),
        );
    }

    const voidRe = /<\s*(meta|link|base)\s+([^>]+)>/gi;
    let vm: RegExpExecArray | null;
    while ((vm = voidRe.exec(html)) !== null) {
        const start = vm.index;
        if (isInsideConsumed(start)) {
            continue;
        }
        const tag = vm[1].toLowerCase();
        const attrString = vm[2] ?? '';
        const base = parseAttrsFromAttrString(attrString);
        base.key = `seo-snippet-fb-${tag}-${i}`;
        i += 1;
        out.push(createElement(tag, base));
    }

    return out;
}

/**
 * Renders trusted admin HTML snippets as React head nodes (all supported tags; no tag-type filtering).
 * Content is trusted (Filament admins only).
 */
function headHtmlSnippetsToReact(html: string | null | undefined): ReactNode[] {
    if (html == null || html.trim() === '') {
        return [];
    }
    const source = html.trim();
    if (typeof DOMParser !== 'undefined') {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(
                `<!DOCTYPE html><html><head>${source}</head><body></body></html>`,
                'text/html',
            );
            return headChildNodesToReact(doc.head.childNodes);
        } catch {
            return headHtmlSnippetsRegexFallback(source);
        }
    }
    return headHtmlSnippetsRegexFallback(source);
}

/** Renders `<Head>` meta tags from Inertia shared/page `seo` props (laravel-seo-engine + PHP helpers). */
export function InertiaSeoHead() {
    const { props, url } = usePage<InertiaSeoHeadPageProps>();
    const seo = props.seo;
    const appUrl = props.appUrl;

    const derivedCanonical = appUrl
        ? `${appUrl.replace(/\/$/, '')}${url}`
        : typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : '';

    const canonicalHref =
        seo?.canonical_url?.trim() || derivedCanonical || '';

    const ogImagePath = seo?.og_image_path ?? seo?.image_path;
    const ogImageUrl = ogImagePath ? toAbsoluteUrl(appUrl, ogImagePath) : '';

    const twitterImagePath =
        seo?.twitter_image_path ?? seo?.og_image_path ?? seo?.image_path;
    const twitterImageUrl = twitterImagePath
        ? toAbsoluteUrl(appUrl, twitterImagePath)
        : '';

    const robotsContent = seo
        ? [
              seo.is_index ? 'index' : 'noindex',
              seo.is_follow ? 'follow' : 'nofollow',
          ].join(', ')
        : 'index, follow';

    const keywordsString =
        seo?.keywords && Array.isArray(seo.keywords)
            ? seo.keywords.join(', ')
            : typeof seo?.keywords === 'string'
              ? seo.keywords
              : '';

    const ogTitle = seo?.og_title ?? seo?.title;
    const ogDescription = seo?.og_description ?? seo?.description;
    const twitterTitle = seo?.twitter_title ?? seo?.title;
    const twitterDescription =
        seo?.twitter_description ?? seo?.description;

    if (!seo) {
        return <Head />;
    }

    return (
        <Head>
            {/* Head Starts — site-wide snippets from metadata (parsed to real tags) */}
            {headHtmlSnippetsToReact(seo.global_head_html)}
            {seo.title && <title>{seo.title}</title>}
            {seo.description && (
                <meta name="description" content={seo.description} />
            )}
            {keywordsString && (
                <meta name="keywords" content={keywordsString} />
            )}
            <meta name="robots" content={robotsContent} />
            {seo.author && <meta name="author" content={seo.author} />}
            {canonicalHref && <link rel="canonical" href={canonicalHref} />}

            {seo.og_type && <meta property="og:type" content={seo.og_type} />}
            {ogTitle && <meta property="og:title" content={ogTitle} />}
            {ogDescription && (
                <meta property="og:description" content={ogDescription} />
            )}
            {ogImageUrl && <meta property="og:image" content={ogImageUrl} />}
            {canonicalHref && (
                <meta property="og:url" content={canonicalHref} />
            )}
            {appUrl && (
                <meta
                    property="og:site_name"
                    content={props.name ?? undefined}
                />
            )}

            {seo.twitter_card && (
                <meta name="twitter:card" content={seo.twitter_card} />
            )}
            {twitterTitle && (
                <meta name="twitter:title" content={twitterTitle} />
            )}
            {twitterDescription && (
                <meta
                    name="twitter:description"
                    content={twitterDescription}
                />
            )}
            {twitterImageUrl && (
                <meta name="twitter:image" content={twitterImageUrl} />
            )}
            {seo.twitter_site && (
                <meta name="twitter:site" content={seo.twitter_site} />
            )}
            {seo.twitter_creator && (
                <meta name="twitter:creator" content={seo.twitter_creator} />
            )}

            {seo.description && (
                <meta name="abstract" content={seo.description} />
            )}
            {headHtmlSnippetsToReact(seo.page_head_html)}
            {jsonLdGraphs(seo.json_ld).map((graph, i) => (
                <script
                    key={`seo-jsonld-${i}`}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify(graph),
                    }}
                />
            ))}
            {/* Head Ends */}
        </Head>
    );
}
