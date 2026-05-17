/**
 * Resolved SEO payload for `<Head>` from `inertia_seo()`, `inertia_seo_page()`, or
 * `inertia_head_from_seo_engine_array()` (banulakwin/laravel-seo-engine).
 */
export type InertiaSeoPayload = {
    title?: string | null;
    description?: string | null;
    keywords?: string | string[] | null;
    /** Resolved OG/social image (absolute URL or app-root path). */
    image_path?: string | null;
    /** Explicit canonical from `seo_meta` / admin; when absent, the client may derive from `appUrl` + path. */
    canonical_url?: string | null;
    is_index?: boolean;
    is_follow?: boolean;
    og_type?: string | null;
    /** When null, use {@link InertiaSeoPayload.title}. */
    og_title?: string | null;
    /** When null, use {@link InertiaSeoPayload.description}. */
    og_description?: string | null;
    /** When null, use {@link InertiaSeoPayload.image_path}. */
    og_image_path?: string | null;
    author?: string | null;
    twitter_card?: string | null;
    twitter_site?: string | null;
    twitter_creator?: string | null;
    /** When null, use {@link InertiaSeoPayload.title}. */
    twitter_title?: string | null;
    /** When null, use {@link InertiaSeoPayload.description}. */
    twitter_description?: string | null;
    /** When null, use {@link InertiaSeoPayload.og_image_path} or {@link InertiaSeoPayload.image_path}. */
    twitter_image_path?: string | null;
    /** Site-wide snippets (HTML string); rendered as `<meta>` / `<link>` inside Inertia `<Head>`. */
    global_head_html?: string | null;
    /** Per-page snippets from `seo_meta.custom_head_html` (injected after global). */
    page_head_html?: string | null;
    /**
     * Resolved JSON-LD graph(s) from `seo_meta.json_ld_template` (PHP) or merged in manually.
     * Single object or list of objects; rendered as `<script type="application/ld+json">`.
     */
    json_ld?: unknown | unknown[] | null;
};
