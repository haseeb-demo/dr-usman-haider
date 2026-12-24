<script setup lang="ts">
import type { OgImageVariant } from '../../app.config'

const appConfig = useAppConfig()

const overrides: Record<string, Record<string, unknown>> = {}

const defaults = (appConfig.ogImageDefaults ?? {}) as Record<string, unknown>

const variants = ((appConfig.ogImages ?? []) as unknown as OgImageVariant[])
  .filter(v => v.enabled !== false)

const previews = variants.flatMap((v) => {
  const props = {
    ...defaults,
    ...(v.props ?? {}),
    ...(overrides[v.key] ?? {}),
    width: v.width,
    height: v.height
  }

  const urls = defineOgImage(v.component, props, {
    key: v.key,
    width: v.width,
    height: v.height
  })

  return urls.map((url, index) => ({
    id: `${v.key}-${index}`,
    key: v.key,
    width: v.width,
    height: v.height,
    url
  }))
})
</script>

<template>
  <main class="mx-auto max-w-7xl space-y-8 p-6">
    <h1 class="text-3xl font-bold">
      OG Image Previews
    </h1>

    <ClientOnly>
      <div class="grid gap-8 md:grid-cols-2">
        <section
          v-for="image in previews"
          :key="image.id"
          class="space-y-3"
        >
          <div class="flex justify-between">
            <h2 class="font-semibold">
              {{ image.key }}
            </h2>
            <span class="text-sm text-gray-500">
              {{ image.width }} × {{ image.height }}
            </span>
          </div>

          <a
            :href="image.url"
            target="_blank"
          >
            <img
              :src="image.url"
              :alt="`${image.key} OG Image`"
              class="w-full rounded-lg border"
              :style="{
                aspectRatio: `${image.width} / ${image.height}`
              }"
            >
          </a>
        </section>
      </div>

      <template #fallback>
        <p class="text-sm text-gray-500">
          Loading OG image previews...
        </p>
      </template>
    </ClientOnly>
  </main>
</template>
