// app.config.ts
// One entry per OG image you want to generate. Each entry says which component to
// use, at what size, and which props to pass. Order matters: the first enabled entry
// is emitted first, which is the one most scrapers pick up.

export interface OgImageVariant {
  /** Unique key per image. Required so multiple og:image tags don't overwrite each other */
  key: string
  /** Name of the component in components/OgImage (without the .takumi.vue suffix) */
  component:
    | 'MediaKitBanner1s'
    | 'MediaKitBanner3s'
    | (string & {})
  width: number
  height: number
  /** Set false to skip without deleting the entry */
  enabled?: boolean
  /** Props passed to the component (copy, colors, image, showReview, ...) */
  props?: Record<string, unknown>
}

// shared palette, spread into each entry
const brand = {
  inkColor: '#0B1020',
  accentColor: '#FF5A36'
}

export default defineAppConfig({
  ui: {
    colors: {
      primary: 'green',
      neutral: 'slate'
    }
  },
  // props merged into EVERY variant (variant props win on conflict)
  ogImageDefaults: {
    endpoint: `${import.meta.env.NUXT_PUBLIC_IS_DEMO === 'true' ? '' : '/'}api/info.json`
  } as Record<string, unknown>,

  ogImages: [
    {
      key: 'landscape2s',
      component: 'MediaKitBanner3s',
      width: 1200,
      height: 628,
      props: {
        ...brand,
        ctaText: 'Book now'
      }
    },
    {
      key: 'landscape',
      component: 'MediaKitBanner1s',
      width: 1200,
      height: 628,
      props: {
        ...brand,
        ctaText: 'Book now'
      }
    },
    {
      key: 'landscape-bright',
      component: 'MediaKitBanner1s',
      width: 1200,
      height: 628,
      props: {
        bgColor: '#FFD23F',
        inkColor: '#14110F',
        accentColor: '#FF4D2E',
        ctaText: 'Visit us today'
      }
    },
    {
      key: 'square',
      component: 'MediaKitBanner1s',
      width: 1200,
      height: 1200,
      props: {
        bgColor: '#FFD23F',
        inkColor: '#14110F',
        accentColor: '#FF4D2E',
        headline: 'Where {city} goes for great {category}',
        ctaText: 'Order now'
      }
    },
    {
      key: 'portrait',
      component: 'MediaKitBanner1s',
      width: 1080,
      height: 1350,
      props: {
        ...brand,
        ctaText: 'Book your table'
      }
    },
    {
      key: 'story',
      component: 'MediaKitBanner1s',
      width: 1080,
      height: 1920,
      props: {
        ...brand,
        showReview: false,
        ctaText: 'Tap to book'
      }
    },
    {
      // BusinessAdBold has a fixed 1200x1200 layout, so keep its size at 1200x1200
      key: 'square-poster',
      component: 'MediaKitBanner1s',
      width: 1200,
      height: 1200,
      enabled: false,
      props: {
        bgColor: '#FFF4E6',
        primaryColor: '#111827',
        accentColor: '#FF5A36'
      }
    }
  ] satisfies OgImageVariant[]
})

declare module '@nuxt/schema' {
  interface AppConfigInput {
    ogImageDefaults?: Record<string, unknown>
    ogImages?: OgImageVariant[]
  }
}
