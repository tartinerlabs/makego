# Tinkroo

Tinkroo connects people who want a 3D print with nearby makers. A customer can share a model, request quotes and collect the finished object locally.

**Working tagline** — Made around the corner.

## Name and logo

Write **Tinkroo** in sentences, page titles, app listings and support messages. Use **tinkroo** in the wordmark. Keep it one word, with the “r” lowercase.

The primary logo pairs the orange bouncing arches and dot with **tink** in ink and **roo** in filament orange. The dot is part of the symbol. Use the supplied artwork to preserve the lettering, spacing and proportions.

## Choosing artwork

Artwork lives in [packages/brand/assets](packages/brand/assets/). Folder names and filenames use lowercase kebab-case. Use SVG for scalable artwork and PNG when a platform requires a fixed size. PNG filenames end with the width in pixels.

| Placement | Artwork |
| --- | --- |
| Website header on white or porcelain | [`logo/primary.svg`](packages/brand/assets/logo/primary.svg) |
| Header on ink | [`logo/reverse.svg`](packages/brand/assets/logo/reverse.svg) |
| Single-colour print | [`logo/ink.svg`](packages/brand/assets/logo/ink.svg) or [`logo/white.svg`](packages/brand/assets/logo/white.svg) |
| Narrow layout with room above the name | [`stacked/primary.svg`](packages/brand/assets/stacked/primary.svg) |
| Name beside an existing app icon | [`wordmark/primary.svg`](packages/brand/assets/wordmark/primary.svg) |
| Standalone mark on a light background | [`symbol/orange.svg`](packages/brand/assets/symbol/orange.svg) |
| Default app icon | [`app/orange-1024.png`](packages/brand/assets/app/orange-1024.png) |
| Dark app icon | [`app/ink-1024.png`](packages/brand/assets/app/ink-1024.png) |
| Maskable app icon | [`app/maskable-512.png`](packages/brand/assets/app/maskable-512.png) |
| Browser tab | [`favicon/orange.svg`](packages/brand/assets/favicon/orange.svg) or [`favicon/orange-32.png`](packages/brand/assets/favicon/orange-32.png) |
| Social profile | [`social/avatar-orange-1080.png`](packages/brand/assets/social/avatar-orange-1080.png) |
| Link preview | [`social/share-light-1200.png`](packages/brand/assets/social/share-light-1200.png) or [`social/share-dark-1200.png`](packages/brand/assets/social/share-dark-1200.png) |

Keep at least one symbol-dot diameter of clear space around the full logo. When the name becomes hard to read, switch to the symbol. Use the dedicated favicon artwork at tab sizes. Keep the arches upright and the colours flat. Avoid stretching, shadows, outlines and busy photographic backgrounds.

## Colour

| Colour | Hex | Use |
| --- | --- | --- |
| Filament orange | `#FF5700` | Symbol, “roo” and default app icon background |
| Ink | `#1C1917` | “tink”, headings, body text and primary buttons |
| White | `#FFFFFF` | Reversed lettering, surfaces and text on ink |
| Porcelain | `#FAFAF9` | Page background |
| Stone | `#57534E` | Secondary text on light surfaces |
| Deep orange | `#C2410C` | Text links and active navigation on light surfaces |
| Forest | `#166534` | Success messages on light surfaces |

Use deep orange for small text on white. Reserve the brighter filament orange for brand artwork and accents. Pair status colours with a label or icon.

## Type and imagery

Use Geist Sans on the web and the system typeface on mobile. Set pickup codes in Geist Mono with generous spacing. Keep headings bold and short. The wordmark uses custom outlines and should never be retyped.

Show the printed object clearly, with soft light and visible filament texture. Use the same image for a model from the saved list through collection. For actual listings, show the maker’s work and clearly identify illustrative renders.

## Voice

Write in plain, friendly English. Use **maker** for the person printing an object, **model** for the digital design and **print** for the finished object. In Singapore, use British spelling and name the neighbourhood when it helps someone decide.

| Moment | Example |
| --- | --- |
| Introducing the service | Get your model 3D printed by a maker near you. |
| Choosing makers | Request a quote from up to three makers. |
| Collection | Your print is ready in Tampines. Show your pickup code to the maker. |

## Platform exports

Both apps use static exports of the artwork in `packages/brand/assets/`. When the artwork changes, update the corresponding platform files alongside the masters.

- Next.js reads the icons, social previews and alt text in `apps/web/src/app/` by filename.
- Expo uses the paths in `apps/mobile/app.json` for the images and Icon Composer bundle in `apps/mobile/src/assets/`. Keep native icon corners square so each platform can apply its own mask.

Filament orange (`#FF5700`) is the approved brand accent. Keep the Android fallback colour in `app.json` consistent with the app icon background.
