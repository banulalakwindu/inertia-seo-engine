# Agent guide: `@banulakwin/inertia-seo-engine`

## Contract

Your Laravel app should pass an **`seo`** prop matching **`InertiaSeoPayload`**, typically from **`inertia_seo($model)`**, **`inertia_seo_page('slug')`**, or **`inertia_head_from_seo_engine_array()`** in **banulakwin/laravel-seo-engine**.

Fields include: **`title`**, **`description`**, **`keywords`**, **`image_path`**, **`canonical_url`** (optional override from admin), robots flags, **`og_type`**, optional **`og_title`** / **`og_description`** / **`og_image_path`**, optional **`twitter_*`** overrides, plus **`twitter_site`** / **`twitter_creator`** from app config when mapped in PHP.

Also pass **`appUrl`** (string base URL) and optionally **`name`** (site name for `og:site_name`) via Inertia shared props.

## Usage

```tsx
import { InertiaSeoHead } from '@banulakwin/inertia-seo-engine';

// In root layout:
<InertiaSeoHead />;
```

`InertiaSeoHead` uses **`usePage()`**; it does not accept props for SEO data (keep data in Inertia props from controllers).

## Image URLs

`seo.image_path` should be either an absolute URL or a path your app’s public/storage pipeline can resolve. If you only have storage-relative paths, resolve them **in PHP** before sending props, or extend your layout with a thin wrapper that post-processes props (not required in the base package).

## Types

Export **`InertiaSeoPayload`** from this package and reuse in your app’s `SharedProps` if desired.
