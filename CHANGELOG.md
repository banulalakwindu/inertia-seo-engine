# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-05-18

### Changed

- `peerDependencies`: `@inertiajs/react` now `^2.0.0 || ^3.0.0` (aligns with Inertia v3 apps; removes v1)

## [1.0.0] - 2026-05-18

### Added

- Initial release
- `InertiaSeoHead` component - zero-prop React component that reads SEO data from Inertia's page context
- `InertiaSeoHeadPageProps` type for Inertia page props (`name`, `appUrl`, `seo`)
- `InertiaSeoPayload` type for SEO data payload from Laravel `banulakwin/laravel-seo-engine`
- Full meta tag support: title, description, keywords, robots, author, canonical URL
- Open Graph meta tags: og:type, og:title, og:description, og:image, og:url, og:site_name
- Twitter Card meta tags: twitter:card, twitter:title, twitter:description, twitter:image, twitter:site, twitter:creator
- JSON-LD structured data rendering via `<script type="application/ld+json">`
- Custom HTML snippet support (`global_head_html`, `page_head_html`) with DOMParser parsing and regex fallback for SSR
- Relative URL resolution against `appUrl` for images and canonical URLs
