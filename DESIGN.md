---
name: "SinduHub Editorial System"
description: "A calm, book-like editorial design system for Sinhala song lyrics, built around warm paper surfaces, Kandyan maroon and saffron gold accents, and generous reading rhythm."
---

## Overview

SinduHub is a mobile-first, reading-focused Sinhala song lyrics archive designed to feel like a well-typeset literary anthology. The interface steps back so the poetry and Sinhala script take center stage—no visual clutter, no heavy gradients, and no distracting chrome. Every surface uses warm paper or deep charcoal tones paired with crisp, legible typography, thin hairline borders, and soft 12px corners.

## Colors

The palette pairs warm parchment (`#FAF7F2`) and deep ink (`#1F1B16`) in light mode with Kandyan maroon (`#8C2232`) used sparingly for interactive links, active tabs, and primary actions. Dark mode shifts to warm charcoal (`#141413`) and cream text (`#EDE6DA`) with saffron gold (`#E8B055`) accents that glow gently without harsh contrast.

```yaml
colors:
  kandyan-maroon: "#8C2232"
  saffron-gold: "#E8B055"
  # The footer's bottom bar, the same in both themes.
  footer-bar: "#36101A"
  on-footer-bar: "#F6EEE4"
  on-footer-bar-variant: "#DCCBC2"
  light:
    primary: "#8C2232"
    on-primary: "#FFFFFF"
    primary-container: "#FFEDEC"
    on-primary-container: "#40000C"
    surface: "#FAF7F2"
    surface-container-low: "#F9EFE4"
    surface-container: "#F4EBE0"
    surface-container-high: "#EBE1D6"
    on-surface: "#1F1B16"
    on-surface-variant: "#645D55"
    outline: "#979086"
    outline-variant: "#E4DBD0"
  dark:
    primary: "#E8B055"
    on-primary: "#281800"
    primary-container: "#432C00"
    on-primary-container: "#FFDDAF"
    surface: "#141413"
    surface-container-low: "#1C1B19"
    surface-container: "#24221F"
    surface-container-high: "#2E2B27"
    on-surface: "#EDE6DA"
    on-surface-variant: "#B2AAA0"
    outline: "#7D766D"
    outline-variant: "#353028"
```

## Typography

**Abhaya Libre** Bold (`700`) is reserved exclusively for Sinhala song titles (`display-lg` and `display-lg-mobile`) to give each song the presence of a chapter heading. Other page headings use the same sizes in Noto Sans Bold (Noto Sans Sinhala Bold for Sinhala names), and the SinduHub wordmark uses Noto Sans Bold. **Noto Sans Sinhala** handles all Sinhala text: lyrics, titles, names and other Sinhala data. **Noto Sans** handles the English interface (navigation, labels, UI controls) and every Latin character (English titles and names, numbers and the spaces between words), because Noto Sans Sinhala's own Latin set spaces words too widely; the two share the same design. Never apply italic styling (`italic`) to Sinhala script, as Sinhala letterforms lose clarity when slanted, and never add letter-spacing to Sinhala text.

Sizes are larger than a typical Latin UI because Sinhala vowel signs become hard to read at small sizes: body text is **17px**, credits and secondary text **15px**, and nothing a reader needs is smaller than **13px**. Lyrics use `lyrics-body` (18px on 34px lines) by default, and the reader can step them to **16, 18 or 21px** with A− / A+. The choice is remembered.

**Interface language.** Every static part of the site is English: labels, headings, buttons, menus, footer links, messages, page titles, descriptions and URLs. Song data from the dataset stays exactly as it is: Sinhala titles, names, lyrics and collection names stay Sinhala, and English titles and names stay English. Pages are `lang="en"`, and every piece of Sinhala data is marked `lang="si"` (`dataLang()` in `site/src/lib/lang.ts` decides). The build check fails on Sinhala text that is not inside `lang="si"`.

```yaml
typography:
  display-lg:
    fontFamily: "Abhaya Libre"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: 0px
  display-lg-mobile:
    fontFamily: "Abhaya Libre"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  lyrics-body:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Noto Sans Sinhala"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.2px
```

## Layout & Spacing

Mobile layouts use a single-column reading flow with `20px` horizontal page margins and generous vertical breathing room between sections. On desktop (`1024px+`), the song page expands into a `1120px` max-width two-column layout: a `620px` reading column on the left and a `320px` sidebar on the right for related songs and secondary discovery, separated by `48px` of open space. A strict `4px` / `8px` spacing scale keeps verses, credits, and cards aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface steps** and **thin hairline borders** (`1px solid outline-variant`) rather than drop shadows or blurs. Cards sit on `surface-container-low` against the base `surface`. Only the floating text-size and share pill pinned near the lyrics uses a subtle, soft shadow so it remains legible while scrolling without feeling heavy.

## Shapes

All cards, note boxes, and interactive containers use soft `12px` rounded corners (`rounded-md`). Chips, tabs, and the floating reading toolbar use pill (`9999px`) or `8px` (`rounded`) radii.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are quiet and immediate—just enough to confirm a tab switch, theme toggle, or text-size step without calling attention to themselves. Honor `prefers-reduced-motion` and animate only color, opacity, or transform.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is calm, direct, and respectful of the music and its creators. Use sentence case for UI labels ("Report a mistake", "Related songs", "More by…"). The one exception is the Home page headline, "Your Home for Sinhala Song Lyrics", which is in title case. All UI labels are English; only the song data itself is Sinhala. Never display placeholder text like "Unknown" or empty dashes when composer or writer metadata is missing—omit those fields cleanly so the credits row always feels intentional and complete.

## Accessibility & Touch

- **Tap targets are at least 44 × 44px**, including header icon buttons, the A− / A+ / share pill, singer chips, tabs, breadcrumb links and footer links. Small text can sit inside a larger hit area.
- Every interactive element has a visible focus ring (`2px` in `primary`, `2px` offset) for keyboard users.
- All text pairs listed under Colors meet WCAG AA in both themes. Do not introduce new text colours without checking contrast.
- Icons are inline SVG with an accessible label on the button; no icon fonts.
- Honour `prefers-reduced-motion` and `prefers-color-scheme`.

## Theme

The theme follows the phone or computer setting by default. The header toggle overrides it and the choice is remembered. A small inline script sets the theme before first paint so there is never a flash of the wrong theme.

## Song Credits

Credits use English labels with linked names, shown as the dataset has them:

| Label      | Field       |
| ---------- | ----------- |
| Singer     | singers     |
| Lyrics     | lyricist    |
| Music      | composer    |
| Album      | album       |
| Collection | collections |

Each row appears only when its field exists. Singers-only songs show a single-line credits strip. Never render "Unknown", "N/A", an empty label or a dash in place of missing data.

## Components

The site is built from a small set of components, all styled from the tokens above:

- **Header**: the SinduHub logo (linked home, 40px tall), the main menu (Singers, Composers, Lyricists, Collections), a search bar and the theme toggle. Below 1024px the menu moves behind a hamburger button that opens a full-screen menu panel; below 768px the search bar becomes a search icon. The current section's menu link is marked with `aria-current="page"`.
- **Search panel**: the header search opens a full-screen search panel at every width, with the box focused and results shown as you type. Esc, the Close button or the phone's back gesture closes it. Without JavaScript the header search links to the `/search/` page, and the menu button jumps to the footer links. The search page itself leaves the header search out.
- **Breadcrumb**: Home › Singers › {singer} › {song}. Links meet the 44px tap target.
- **Title block**: Sinhala H1 in `display-lg` / `display-lg-mobile`, English title on its own line below in `on-surface-variant`.
- **Credit chips**: pill-shaped, `surface-container` background, linked to the artist or album page.
- **Tabs**: Sinhala / Singlish pill tabs, shown only when a song has Singlish.
- **Lyrics column**: 620px max width, stanza gaps of `gutter-lg`.
- **Reading pill**: floating A− / A+ / share, the only element with a shadow.
- **Song row**: Sinhala title over English title, singer in `body-sm`, hairline separator.
- **Card**: `surface-container-low`, `1px outline-variant` border, `12px` corners. Used for related songs, artist cards and the image download card.
- **YouTube box**: reserved 16:9 area that loads the player only when tapped.
- **Footer**: the logo, the tagline "Sing along to every word." (`body-md`, medium, `on-surface`) with a short `body-sm` description under it, and the social media icons (Facebook, Instagram, LinkedIn; each shows only when its URL is set in `site/src/config.ts`), then two link columns: Browse (the main menu and the A–Z lists) and SinduHub (About, Contact, Takedown requests, Privacy policy, Disclaimer). Below them a `footer-bar` strip carries the source and ODbL credit and "© {year} SinduHub". There is no Data page; the song list downloads (CSV and JSON, under the ODbL) are linked from a small line at the end of the About page.

## Implementation Rules

- Fonts are self-hosted WOFF2 (Noto Sans Sinhala and Abhaya Libre), never loaded from Google Fonts at runtime.
- Tailwind is compiled at build time; the Tailwind CDN script is never used.
- No fixed page heights (`min-h-[884px]` and similar from design prototypes). Pages use normal flow with the footer at the bottom.
- Layouts are checked at 390, 768 and 1440px wide.
