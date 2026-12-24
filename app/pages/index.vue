<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'

/**
 * TECHNICAL REQUIREMENTS & SAFETY
 */
definePageMeta({
  colorMode: 'light'
})

const { data: live } = await useFetch('/api/info.json', {
  default: () => null
})

// Normalization Helpers
const cleanString = (val: unknown): string => {
  if (typeof val !== 'string') return ''
  const result = val.trim().replace(/\s+/g, ' ')
  return (!result || result.toLowerCase() === 'n/a') ? '' : result
}

const safeArray = <T>(val: unknown): T[] => Array.isArray(val) ? val as T[] : []
const safeNumber = (val: unknown): number | null => {
  if (val === null || val === undefined || val === '') return null
  const num = Number(val)
  return Number.isFinite(num) ? num : null
}

const b = computed(() => live.value || null)

/**
 * SEO & STRUCTURED DATA
 */
const businessName = computed(() => cleanString(b.value?.title) || 'Dr Usman Haider')
const city = computed(() => cleanString(b.value?.complete_address?.city) || 'Islamabad')
const category = computed(() => cleanString(b.value?.category) || 'Dermatologist')

const seoTitle = computed(() => `${businessName.value} | Expert ${category.value} in ${city.value}`)
const seoDesc = computed(() => {
  const rating = b.value?.review_rating ? `Rated ${b.value.review_rating}/5 by ${b.value.review_count} patients.` : ''
  return `Dr. Usman Haider provides professional, compassionate dermatological care at CarePlus Hospital, Islamabad. ${rating} Precise diagnosis and personalized skin treatments.`
})

useSeoMeta({
  title: seoTitle.value,
  description: seoDesc.value,
  ogTitle: seoTitle.value,
  ogDescription: seoDesc.value,
  ogType: 'website',
  twitterCard: 'summary_large_image',
})

// Mandatory OG Declarations
defineOgImage(
  'BusinessInfo.takumi',
  {},
  {
    key: 'og',
    width: 1200,
    height: 630,
  }
)

defineOgImage(
  'BusinessInfoSquare.takumi',
  {},
  {
    key: 'whatsapp',
    width: 800,
    height: 800,
  }
)

useSchemaOrg([
  defineLocalBusiness({
    name: businessName.value,
    address: {
      streetAddress: b.value?.address,
      addressLocality: city.value,
      addressCountry: b.value?.complete_address?.country || 'PK'
    },
    geo: {
      latitude: b.value?.latitude,
      longitude: b.value?.longtitude || b.value?.longitude
    },
    telephone: b.value?.phone,
    rating: {
      ratingValue: b.value?.review_rating,
      reviewCount: b.value?.review_count
    },
    openingHours: [
      'Mo-Sa 17:00-21:00'
    ]
  })
])

/**
 * STATE & UI
 */
const isMenuOpen = ref(false)
const todayDay = ref<string | null>(null)
const todayHours = computed(() => {
  if (!todayDay.value || !b.value?.open_hours) return null
  return b.value.open_hours[todayDay.value as keyof typeof b.value.open_hours] || null
})

onMounted(() => {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  todayDay.value = days[new Date().getDay()]
})

// Contact Form State
const form = ref({
  name: '',
  email: '',
  phone: '',
  message: '',
  website: '' // Honeypot
})
const formStatus = ref<'idle' | 'sending' | 'success' | 'error'>('idle')
const formErrors = ref<Record<string, string>>({})

const validateForm = () => {
  const errors: Record<string, string> = {}
  if (!form.value.name.trim()) errors.name = 'Name is required'
  if (!form.value.email.trim() || !/^\S+@\S+\.\S+$/.test(form.value.email)) errors.email = 'Valid email is required'
  if (!form.value.message.trim()) errors.message = 'Message is required'
  formErrors.value = errors
  return Object.keys(errors).length === 0
}

const handleContactSubmit = () => {
  if (form.value.website) {
    formStatus.value = 'success'
    return
  }
  
  if (!validateForm()) return

  formStatus.value = 'sending'
  
  const recipient = 'drusmanhaider@gmail.com' // Fallback if not in JSON
  const subject = encodeURIComponent(`Enquiry from ${form.value.name} via Website`)
  const body = encodeURIComponent(
    `Name: ${form.value.name}\n` +
    `Email: ${form.value.email}\n` +
    `Phone: ${form.value.phone}\n\n` +
    `Message:\n${form.value.message}`
  )
  
  window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`
  formStatus.value = 'success'
}

// Navigation
const navLinks = [
  { name: 'About', href: '#about' },
  { name: 'Services', href: '#services' },
  { name: 'Reviews', href: '#reviews' },
  { name: 'Location', href: '#location' },
  { name: 'FAQ', href: '#faq' },
  { name: 'Contact', href: '#contact' }
]

const closeMenu = () => { isMenuOpen.value = false }

// Reviews logic
const allReviews = computed(() => {
  const base = safeArray(b.value?.user_reviews)
  const ext = safeArray(b.value?.user_reviews_extended)
  const merged = [...base, ...ext]
  const unique = Array.from(new Map(merged.map(item => [item.review_id, item])).values())
  return unique.filter(r => r.Description || r.text_original).slice(0, 6)
})

const getReviewText = (rev: any) => rev.text_original || rev.text_translated || rev.Description || ''

// Accessibility Features
const attributes = computed(() => {
  const list: string[] = []
  b.value?.about?.forEach((group: any) => {
    group.options?.forEach((opt: any) => {
      if (opt.enabled) list.push(opt.name)
    })
  })
  return list
})

const primaryAction = computed(() => {
  const res = b.value?.reservations?.[0] || b.value?.order_online?.[0]
  if (res?.link) return { label: 'Book Appointment', href: res.link }
  if (b.value?.phone) return { label: 'Call Clinic', href: `tel:${b.value.phone.replace(/\s/g, '')}` }
  return { label: 'Contact Us', href: '#contact' }
})

const mapUrl = computed(() => {
  const lat = safeNumber(b.value?.latitude)
  const lng = safeNumber(b.value?.longtitude || b.value?.longitude)
  if (lat && lng) return `https://www.google.com/maps?q=${lat},${lng}&output=embed`
  if (b.value?.address) return `https://www.google.com/maps?q=${encodeURIComponent(b.value.address)}&output=embed`
  return null
})

const handleImageError = (e: Event) => {
  (e.target as HTMLImageElement).style.display = 'none'
}
</script>

<template>
  <div class="min-h-dvh bg-white text-slate-900 font-sans selection:bg-(--brand-soft) selection:text-(--brand-ink)" 
       style="--brand: #0d9488; --brand-dark: #0f766e; --brand-soft: #f0fdfa; --brand-ink: #115e59;">
    
    <!-- Accessibility Skip Link -->
    <a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-100 bg-white p-4 shadow-xl rounded-lg border border-slate-200">
      Skip to content
    </a>

    <!-- Header -->
    <header class="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-xs">
      <div class="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
        <a href="#" class="flex items-center gap-2 group transition-colors">
          <div class="size-10 bg-(--brand) rounded-xl flex items-center justify-center text-white shadow-sm group-hover:bg-(--brand-dark)">
            <UIcon name="i-lucide-stethoscope" class="size-6" />
          </div>
          <span class="font-bold text-xl tracking-tight text-slate-800">{{ businessName }}</span>
        </a>

        <!-- Desktop Nav -->
        <nav class="hidden lg:flex items-center gap-8">
          <a v-for="link in navLinks" :key="link.href" :href="link.href" 
             class="text-sm font-medium text-slate-600 hover:text-(--brand-ink) transition-colors">
            {{ link.name }}
          </a>
          <UButton :to="primaryAction.href" color="primary" 
                   class="bg-(--brand) hover:bg-(--brand-dark) text-white font-semibold rounded-full px-6 shadow-md transition-all active:scale-95"
                   :external="primaryAction.href.startsWith('http')">
            {{ primaryAction.label }}
          </UButton>
        </nav>

        <!-- Mobile Menu Toggle -->
        <button @click="isMenuOpen = !isMenuOpen" 
                class="lg:hidden size-10 flex items-center justify-center rounded-lg hover:bg-slate-50 transition-colors"
                aria-label="Toggle menu" :aria-expanded="isMenuOpen">
          <UIcon :name="isMenuOpen ? 'i-lucide-x' : 'i-lucide-menu'" class="size-6 text-slate-700" />
        </button>
      </div>

      <!-- Mobile Nav Overlay -->
      <Transition enter-active-class="duration-200 ease-out" enter-from-class="opacity-0 -translate-y-4" enter-to-class="opacity-100 translate-y-0" leave-active-class="duration-150 ease-in" leave-from-class="opacity-100 translate-y-0" leave-to-class="opacity-0 -translate-y-4">
        <div v-if="isMenuOpen" class="lg:hidden absolute top-full left-0 w-full bg-white border-b border-slate-100 shadow-xl overflow-hidden">
          <nav class="flex flex-col p-4 gap-2">
            <a v-for="link in navLinks" :key="link.href" :href="link.href" @click="closeMenu"
               class="p-3 text-base font-medium text-slate-700 hover:bg-(--brand-soft) hover:text-(--brand-ink) rounded-lg transition-colors">
              {{ link.name }}
            </a>
            <hr class="my-2 border-slate-100" />
            <UButton :to="primaryAction.href" color="primary" block size="lg"
                     class="bg-(--brand) hover:bg-(--brand-dark) text-white font-bold"
                     @click="closeMenu">
              {{ primaryAction.label }}
            </UButton>
          </nav>
        </div>
      </Transition>
    </header>

    <main id="main-content">
      <!-- Hero Section -->
      <section class="relative pt-12 pb-24 lg:pt-24 lg:pb-32 overflow-hidden">
        <div class="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-12 items-center">
          <div class="max-w-2xl">
            <div class="inline-flex items-center gap-2 px-3 py-1 bg-(--brand-soft) text-(--brand-ink) rounded-full text-sm font-semibold mb-6">
              <UIcon name="i-lucide-sparkles" class="size-4" />
              <span>Certified {{ category }} in Islamabad</span>
            </div>
            <h1 class="text-5xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-6 text-balance">
              {{ businessName }}
            </h1>
            <p class="text-xl text-slate-600 leading-relaxed mb-10 text-pretty">
              Exceptional dermatological care with a human touch. Dr. Usman Haider combines clinical expertise with genuine compassion to help you achieve healthy, confident skin.
            </p>
            <div class="flex flex-col sm:flex-row gap-4">
              <UButton :to="primaryAction.href" size="xl" 
                       class="bg-(--brand) hover:bg-(--brand-dark) text-white font-bold px-10 rounded-2xl shadow-xl hover:shadow-2xl transition-all h-14">
                {{ primaryAction.label }}
              </UButton>
              <UButton to="#about" size="xl" variant="ghost"
                       class="text-slate-700 hover:bg-slate-100 font-bold px-10 rounded-2xl h-14">
                Learn More
              </UButton>
            </div>
            
            <div v-if="b?.review_rating" class="mt-12 flex items-center gap-4">
              <div class="flex items-center gap-1">
                <UIcon v-for="i in 5" :key="i" name="i-lucide-star" 
                       :class="['size-5', i <= Math.round(b.review_rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-200']" />
              </div>
              <p class="text-sm font-medium text-slate-500">
                <span class="text-slate-900 font-bold">{{ b.review_rating }} / 5</span> 
                based on {{ b.review_count }} verified patient reviews
              </p>
            </div>
          </div>

          <div class="relative group">
            <div class="absolute -inset-4 bg-linear-to-tr from-(--brand) to-teal-200 opacity-20 blur-3xl rounded-full"></div>
            <div class="relative bg-slate-100 rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white aspect-square lg:aspect-4/5">
              <img v-if="b?.thumbnail" :src="b.thumbnail" :alt="businessName"
                   class="w-full h-full object-cover" loading="eager" fetchpriority="high"
                   @error="handleImageError" referrerpolicy="no-referrer" />
              <!-- Placeholder if no image -->
              <div v-else class="w-full h-full flex flex-col items-center justify-center p-12 text-center">
                <UIcon name="i-lucide-user" class="size-32 text-slate-300 mb-6" />
                <span class="text-slate-400 font-medium">Expert Skin Care Services</span>
              </div>
            </div>
            <!-- Floating Achievement -->
            <div class="absolute -bottom-6 -left-6 bg-white p-6 rounded-2xl shadow-xl border border-slate-100 animate-bounce transition-all duration-1000">
              <div class="flex items-center gap-3">
                <div class="size-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center">
                  <UIcon name="i-lucide-award" class="size-6" />
                </div>
                <div>
                  <div class="font-bold text-slate-900">Highly Recommended</div>
                  <div class="text-xs text-slate-500 font-medium">Top-rated specialist</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Highlights Bar -->
      <section class="bg-slate-50 py-12 border-y border-slate-100">
        <div class="max-w-7xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div v-if="b?.review_count" class="text-center md:text-left">
            <div class="text-3xl font-extrabold text-slate-900">{{ b.review_count }}+</div>
            <div class="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">Happy Patients</div>
          </div>
          <div class="text-center md:text-left">
            <div class="text-3xl font-extrabold text-slate-900">CarePlus</div>
            <div class="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">Hospital G-8</div>
          </div>
          <div v-if="b?.review_rating" class="text-center md:text-left">
            <div class="text-3xl font-extrabold text-slate-900">{{ b.review_rating }}</div>
            <div class="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">Star Rating</div>
          </div>
          <div class="text-center md:text-left">
            <div class="text-3xl font-extrabold text-slate-900">100%</div>
            <div class="text-sm font-semibold text-slate-500 uppercase tracking-widest mt-1">Dedicated Care</div>
          </div>
        </div>
      </section>

      <!-- About Section -->
      <section id="about" class="py-24 scroll-mt-24">
        <div class="max-w-7xl mx-auto px-4">
          <div class="grid lg:grid-cols-2 gap-20 items-center">
            <div class="order-2 lg:order-1 relative">
              <div class="grid grid-cols-2 gap-4">
                <div class="space-y-4 pt-12">
                  <div class="bg-slate-100 rounded-2xl aspect-square overflow-hidden shadow-sm">
                    <img v-if="b?.thumbnail" :src="b.thumbnail" alt="Clinical Setting" class="w-full h-full object-cover" @error="handleImageError" />
                  </div>
                  <div class="bg-(--brand-soft) p-8 rounded-2xl text-center">
                    <UIcon name="i-lucide-heart-pulse" class="size-10 text-(--brand-ink) mb-4 mx-auto" />
                    <div class="text-sm font-bold text-slate-800">Patient Centric</div>
                  </div>
                </div>
                <div class="space-y-4">
                  <div class="bg-slate-900 p-8 rounded-2xl text-white">
                    <div class="text-3xl font-bold mb-2">Modern</div>
                    <p class="text-slate-400 text-sm">Treatments & diagnosis</p>
                  </div>
                  <div class="bg-slate-100 rounded-2xl aspect-square overflow-hidden shadow-sm">
                    <img src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=800" alt="Dermatology Equipment" class="w-full h-full object-cover" />
                  </div>
                </div>
              </div>
            </div>
            
            <div class="order-1 lg:order-2">
              <h2 class="text-4xl font-bold text-slate-900 mb-8 tracking-tight">Compassionate & Expert Dermatological Care</h2>
              <div class="space-y-6 text-lg text-slate-600 leading-relaxed">
                <p>
                  Dr. Usman Haider is recognized as one of the most dedicated skin specialists in Islamabad. Practicing at the prestigious <strong>CarePlus Hospital</strong> in G-8 Markaz, he has built a reputation for treating every patient like family.
                </p>
                <p>
                  Unlike typical high-pressure environments, Dr. Usman takes his time to listen, ensuring a thorough evaluation before recommending only what is absolutely necessary. His humility and professionalism have made him a trusted name for patients seeking effective results without unnecessary prescriptions.
                </p>
              </div>

              <div class="mt-12 grid sm:grid-cols-2 gap-6">
                <div v-for="attr in attributes.slice(0, 4)" :key="attr" class="flex items-center gap-3">
                  <div class="size-6 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <UIcon name="i-lucide-check" class="size-4 text-green-600" />
                  </div>
                  <span class="text-slate-700 font-medium">{{ attr }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Services Section -->
      <section id="services" class="py-24 bg-slate-900 text-white scroll-mt-24">
        <div class="max-w-7xl mx-auto px-4">
          <div class="max-w-3xl mb-20">
            <h2 class="text-sm font-bold text-(--brand) uppercase tracking-widest mb-4">Clinical Offerings</h2>
            <p class="text-4xl lg:text-5xl font-bold tracking-tight mb-8">Specialized Treatment for All Your Skin Concerns</p>
            <p class="text-xl text-slate-400 leading-relaxed">
              From chronic skin conditions to preventative care, Dr. Usman Haider provides a comprehensive range of clinical dermatological services tailored to your unique needs.
            </p>
          </div>

          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div v-for="service in [
              { icon: 'i-lucide-search', title: 'Clinical Diagnosis', desc: 'Precise evaluation of skin conditions including acne, eczema, and psoriasis.' },
              { icon: 'i-lucide-microscope', title: 'Specialized Treatments', desc: 'Evidence-based treatment plans customized for long-term skin health.' },
              { icon: 'i-lucide-user-check', title: 'Patient Consultations', desc: 'Thorough, unhurried sessions focused on listening and understanding your history.' },
              { icon: 'i-lucide-shield-check', title: 'Skin Health Maintenance', desc: 'Preventative care and advice for maintaining radiant, healthy skin year-round.' },
              { icon: 'i-lucide-smile', title: 'Pediatric Care', desc: 'Gentle dermatological care specifically designed for infants and children.' },
              { icon: 'i-lucide-stethoscope', title: 'Expert Consultations', desc: 'Professional advice on a wide spectrum of dermatological and medical issues.' }
            ]" :key="service.title" class="group bg-white/5 p-8 rounded-3xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300">
              <div class="size-14 bg-(--brand) rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <UIcon :name="service.icon" class="size-7" />
              </div>
              <h3 class="text-xl font-bold mb-4">{{ service.title }}</h3>
              <p class="text-slate-400 leading-relaxed">{{ service.desc }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Reviews Section -->
      <section id="reviews" class="py-24 scroll-mt-24 bg-slate-50 overflow-hidden">
        <div class="max-w-7xl mx-auto px-4">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-16">
            <div>
              <h2 class="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">Patient Experiences</h2>
              <p class="text-lg text-slate-600 max-w-2xl leading-relaxed">
                Hear directly from those who have visited Dr. Usman Haider. We pride ourselves on the compassionate care and professional service we provide every patient.
              </p>
            </div>
            <div class="shrink-0 bg-white p-6 rounded-3xl shadow-sm border border-slate-100 text-center">
              <div class="text-4xl font-black text-slate-900 mb-1">{{ b?.review_rating }}</div>
              <div class="flex items-center justify-center gap-1 mb-2">
                <UIcon v-for="i in 5" :key="i" name="i-lucide-star" class="size-4 text-amber-400 fill-amber-400" />
              </div>
              <div class="text-xs font-bold text-slate-500 uppercase tracking-widest">Across {{ b?.review_count }} Reviews</div>
            </div>
          </div>

          <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div v-for="review in allReviews" :key="review.review_id" class="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow relative">
              <div class="flex items-center gap-4 mb-6">
                <UAvatar :src="review.ProfilePicture" :alt="review.Name" size="lg" 
                          class="rounded-full ring-2 ring-slate-50" />
                <div>
                  <div class="font-bold text-slate-900">{{ review.Name || 'Anonymous' }}</div>
                  <div class="text-xs text-slate-400 font-medium">{{ review.When }}</div>
                </div>
                <div class="ml-auto text-amber-400 flex">
                   <UIcon v-for="i in 5" :key="i" name="i-lucide-star" :class="['size-3', i <= review.Rating ? 'fill-current' : 'text-slate-200']" />
                </div>
              </div>
              <blockquote class="text-slate-600 leading-relaxed italic line-clamp-6">
                "{{ getReviewText(review) }}"
              </blockquote>
            </div>
          </div>
          
          <div v-if="b?.link" class="mt-16 text-center">
            <UButton :to="b.link" variant="outline" size="lg" color="neutral" external
                     class="rounded-2xl px-12 py-4 font-bold border-2 border-slate-200 hover:bg-slate-100 transition-colors">
              Read All Google Reviews
            </UButton>
          </div>
        </div>
      </section>

      <!-- Mid CTA -->
      <section class="py-20">
        <div class="max-w-5xl mx-auto px-4">
          <div class="bg-(--brand) rounded-[3rem] p-12 lg:p-20 text-white text-center relative overflow-hidden shadow-2xl">
            <div class="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.1),transparent)] pointer-events-none"></div>
            <h2 class="text-4xl lg:text-5xl font-black mb-8 leading-tight">Ready for a Healthier Skin Journey?</h2>
            <p class="text-xl text-teal-50 mb-12 max-w-2xl mx-auto">
              Book your consultation at CarePlus Hospital today and experience the difference of thorough, personalized dermatological care.
            </p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
              <UButton :to="primaryAction.href" size="xl" color="white" 
                       class="bg-white text-(--brand) hover:bg-slate-50 font-black px-12 rounded-2xl h-14 shadow-lg shadow-black/10">
                {{ primaryAction.label }}
              </UButton>
              <UButton v-if="b?.phone" :to="`tel:${b.phone}`" size="xl" variant="outline"
                       class="text-white border-white/30 hover:bg-white/10 font-black px-12 rounded-2xl h-14">
                {{ b.phone }}
              </UButton>
            </div>
          </div>
        </div>
      </section>

      <!-- Opening Hours & Location -->
      <section id="location" class="py-24 scroll-mt-24 bg-white">
        <div class="max-w-7xl mx-auto px-4">
          <div class="grid lg:grid-cols-2 gap-16 items-start">
            <div>
              <h2 class="text-4xl font-bold text-slate-900 mb-12 tracking-tight">Clinic Information</h2>
              
              <div class="grid sm:grid-cols-2 gap-12">
                <div>
                  <div class="flex items-center gap-3 mb-6">
                    <div class="size-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                      <UIcon name="i-lucide-clock" class="size-5" />
                    </div>
                    <h3 class="font-bold text-slate-900 text-lg">Opening Hours</h3>
                  </div>
                  <div class="space-y-3">
                    <div v-for="(hours, day) in b?.open_hours" :key="day" 
                         :class="['flex justify-between text-sm py-2 px-3 rounded-lg transition-colors', todayDay === day ? 'bg-(--brand-soft) text-(--brand-ink) font-bold' : 'text-slate-600']">
                      <span>{{ day }}</span>
                      <span>{{ hours?.[0] === 'Closed' ? 'Closed' : hours?.[0] }}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div class="flex items-center gap-3 mb-6">
                    <div class="size-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                      <UIcon name="i-lucide-map-pin" class="size-5" />
                    </div>
                    <h3 class="font-bold text-slate-900 text-lg">Our Location</h3>
                  </div>
                  <div class="text-slate-600 leading-relaxed mb-8">
                    <p class="font-bold text-slate-900 mb-2">CarePlus Hospital</p>
                    <p>{{ b?.address }}</p>
                  </div>
                  
                  <UButton v-if="b?.address" :to="`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.address)}`" 
                           variant="link" color="primary" class="p-0 font-bold text-(--brand-ink) hover:underline" external>
                    Get Driving Directions
                    <UIcon name="i-lucide-external-link" class="size-4 ml-1" />
                  </UButton>
                </div>
              </div>

              <div class="mt-12 p-8 bg-slate-50 rounded-3xl border border-slate-100">
                <div class="flex items-center gap-4 mb-4">
                  <div class="size-12 bg-white rounded-2xl flex items-center justify-center shadow-sm text-(--brand-ink)">
                    <UIcon name="i-lucide-phone" class="size-6" />
                  </div>
                  <div>
                    <div class="text-xs font-bold text-slate-400 uppercase tracking-widest">Call for Emergency</div>
                    <div class="text-xl font-bold text-slate-900">{{ b?.phone || '+92 333 4575012' }}</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="relative bg-slate-100 rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-white aspect-square lg:aspect-auto lg:h-[600px]">
              <iframe v-if="mapUrl" :src="mapUrl" class="w-full h-full border-0 grayscale hover:grayscale-0 transition-all duration-700" 
                      loading="lazy" referrerpolicy="no-referrer" aria-label="Google Maps Clinic Location"></iframe>
              <div v-else class="w-full h-full flex flex-col items-center justify-center p-12 text-center">
                <UIcon name="i-lucide-map" class="size-20 text-slate-300 mb-4" />
                <span class="text-slate-400">Map unavailable. Please see address details.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- FAQ Section -->
      <section id="faq" class="py-24 bg-slate-50 scroll-mt-24">
        <div class="max-w-4xl mx-auto px-4">
          <div class="text-center mb-16">
            <h2 class="text-4xl font-extrabold text-slate-900 mb-4 tracking-tight">Frequently Asked Questions</h2>
            <p class="text-lg text-slate-600">Find quick answers to common questions about our dermatological practice.</p>
          </div>

          <div class="space-y-4">
            <UAccordion :items="[
              { label: 'Do I need an appointment?', content: 'Yes, appointments are highly recommended to ensure Dr. Usman can provide you with sufficient time and thorough care. You can book via the button above.' },
              { label: 'Where is the clinic located?', content: `Dr. Usman Haider practices at CarePlus Hospital, located in G-8 Markaz, Islamabad. The clinic is on the 2nd floor.` },
              { label: 'What are the consultation hours?', content: 'The clinic is open Monday through Saturday, from 5:00 PM to 9:00 PM. We are closed on Sundays.' },
              { label: 'Is the clinic wheelchair accessible?', content: 'Yes, CarePlus Hospital features wheelchair accessible entrances, parking, restrooms, and seating areas for your convenience.' },
              { label: 'How can I contact the doctor for an urgent skin issue?', content: `You can reach out to us at ${b?.phone || '+92 333 4575012'} or use the contact form below to send an enquiry.` }
            ]" variant="ghost" class="bg-white border border-slate-200 rounded-2xl shadow-sm p-4"
            :ui="{ container: 'space-y-4', trigger: 'text-slate-900 font-bold hover:text-(--brand-ink) py-4' }" />
          </div>
        </div>
      </section>

      <!-- Contact Section -->
      <section id="contact" class="py-24 scroll-mt-24">
        <div class="max-w-7xl mx-auto px-4">
          <div class="grid lg:grid-cols-2 gap-20 items-center">
            <div>
              <h2 class="text-5xl font-black text-slate-900 mb-8 tracking-tighter leading-tight">Get in Touch with Our Clinic</h2>
              <p class="text-xl text-slate-600 mb-12 leading-relaxed">
                Whether you have a question about a treatment or want to schedule a visit, we're here to help. Send us a message and our team will get back to you shortly.
              </p>
              
              <div class="space-y-8">
                <div class="flex items-start gap-6 group">
                  <div class="size-14 rounded-2xl bg-(--brand-soft) text-(--brand-ink) flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <UIcon name="i-lucide-mail" class="size-7" />
                  </div>
                  <div>
                    <div class="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Email us at</div>
                    <div class="text-xl font-bold text-slate-900">careplus@islamabad.com</div>
                  </div>
                </div>

                <div class="flex items-start gap-6 group">
                  <div class="size-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <UIcon name="i-lucide-calendar-check" class="size-7" />
                  </div>
                  <div>
                    <div class="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Appointments</div>
                    <a :href="primaryAction.href" class="text-xl font-bold text-slate-900 hover:text-(--brand) transition-colors">Book Online via Oladoc</a>
                  </div>
                </div>
              </div>
            </div>

            <div class="bg-white p-8 lg:p-12 rounded-[2.5rem] shadow-2xl border border-slate-100">
              <form @submit.prevent="handleContactSubmit" class="space-y-6">
                <!-- Honeypot -->
                <div class="hidden" aria-hidden="true">
                  <input v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
                </div>

                <div class="grid sm:grid-cols-2 gap-6">
                  <div class="space-y-2">
                    <label for="name" class="text-sm font-bold text-slate-700 ml-1">Full Name</label>
                    <input id="name" v-model="form.name" type="text" required maxlength="100" autocomplete="name"
                           class="w-full h-14 px-5 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-(--brand) focus:outline-hidden transition-all placeholder:text-slate-400"
                           placeholder="John Doe" :aria-invalid="!!formErrors.name" />
                    <p v-if="formErrors.name" class="text-xs text-red-500 font-medium ml-1">{{ formErrors.name }}</p>
                  </div>
                  <div class="space-y-2">
                    <label for="email" class="text-sm font-bold text-slate-700 ml-1">Email Address</label>
                    <input id="email" v-model="form.email" type="email" required maxlength="254" autocomplete="email"
                           class="w-full h-14 px-5 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-(--brand) focus:outline-hidden transition-all placeholder:text-slate-400"
                           placeholder="name@email.com" :aria-invalid="!!formErrors.email" />
                    <p v-if="formErrors.email" class="text-xs text-red-500 font-medium ml-1">{{ formErrors.email }}</p>
                  </div>
                </div>

                <div class="space-y-2">
                  <label for="phone" class="text-sm font-bold text-slate-700 ml-1">Phone Number (Optional)</label>
                  <input id="phone" v-model="form.phone" type="tel" maxlength="30" autocomplete="tel"
                         class="w-full h-14 px-5 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-(--brand) focus:outline-hidden transition-all placeholder:text-slate-400"
                         placeholder="+92 XXX XXXXXXX" />
                </div>

                <div class="space-y-2">
                  <label for="message" class="text-sm font-bold text-slate-700 ml-1">Your Message</label>
                  <textarea id="message" v-model="form.message" required rows="4" maxlength="2000"
                            class="w-full p-5 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-(--brand) focus:outline-hidden transition-all placeholder:text-slate-400 resize-none"
                            placeholder="How can Dr. Usman help you today?" :aria-invalid="!!formErrors.message"></textarea>
                  <p v-if="formErrors.message" class="text-xs text-red-500 font-medium ml-1">{{ formErrors.message }}</p>
                </div>

                <UButton type="submit" size="xl" block 
                         :loading="formStatus === 'sending'" :disabled="formStatus === 'success'"
                         class="bg-(--brand) hover:bg-(--brand-dark) text-white font-black py-4 rounded-2xl shadow-xl shadow-teal-900/10 h-16">
                  {{ formStatus === 'success' ? 'Request Prepared' : 'Send Enquiry' }}
                </UButton>

                <div v-if="formStatus === 'success'" class="p-4 bg-green-50 border border-green-100 rounded-xl text-green-800 text-sm font-medium animate-pulse">
                  Your email application should have opened with your message ready. If it didn't, please email us directly.
                </div>
                
                <p class="text-center text-xs text-slate-400 font-medium">
                  This form opens your default email application.
                </p>
              </form>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="bg-slate-900 text-white pt-24 pb-12 overflow-hidden relative">
      <div class="absolute bottom-0 right-0 size-96 bg-(--brand) opacity-5 blur-[120px] pointer-events-none translate-x-1/2 translate-y-1/2"></div>
      
      <div class="max-w-7xl mx-auto px-4">
        <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-20">
          <div class="lg:col-span-2">
            <div class="flex items-center gap-2 mb-8">
              <div class="size-10 bg-(--brand) rounded-xl flex items-center justify-center text-white">
                <UIcon name="i-lucide-stethoscope" class="size-6" />
              </div>
              <span class="font-black text-2xl tracking-tighter">{{ businessName }}</span>
            </div>
            <p class="text-slate-400 text-lg leading-relaxed max-w-md mb-8">
              Providing expert dermatological diagnosis and treatment in Islamabad. Focused on precision, compassion, and long-term skin health.
            </p>
            <div class="flex gap-4">
              <UButton v-for="icon in ['i-lucide-instagram', 'i-lucide-facebook', 'i-lucide-twitter']" :key="icon"
                       variant="ghost" color="neutral" class="size-12 rounded-xl bg-white/5 hover:bg-white/10 hover:scale-110 transition-all">
                <UIcon :name="icon" class="size-6" />
              </UButton>
            </div>
          </div>

          <div>
            <h4 class="font-black uppercase text-xs tracking-widest text-slate-500 mb-8">Quick Links</h4>
            <ul class="space-y-4">
              <li v-for="link in navLinks" :key="link.href">
                <a :href="link.href" class="text-slate-400 hover:text-white transition-colors font-medium">{{ link.name }}</a>
              </li>
            </ul>
          </div>

          <div>
            <h4 class="font-black uppercase text-xs tracking-widest text-slate-500 mb-8">Contact Us</h4>
            <div class="space-y-6">
              <div class="flex gap-3">
                <UIcon name="i-lucide-phone" class="size-5 text-(--brand) shrink-0" />
                <span class="text-slate-400 text-sm">{{ b?.phone }}</span>
              </div>
              <div class="flex gap-3">
                <UIcon name="i-lucide-map-pin" class="size-5 text-(--brand) shrink-0" />
                <span class="text-slate-400 text-sm leading-relaxed">{{ b?.address }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
          <p class="text-slate-500 text-sm font-medium">
            &copy; {{ new Date().getFullYear() }} {{ businessName }}. All rights reserved.
          </p>
          <div class="flex gap-8 text-xs font-bold text-slate-500 uppercase tracking-widest">
            <a href="#" class="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" class="hover:text-white transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>

    <!-- Mobile Sticky Action Bar -->
    <div class="md:hidden fixed bottom-6 left-6 right-6 z-50 pointer-events-none">
      <div class="bg-white/80 backdrop-blur-xl border border-white/20 shadow-2xl rounded-2xl p-2 flex gap-2 pointer-events-auto">
        <UButton v-if="b?.phone" :to="`tel:${b.phone}`" color="primary" 
                 class="grow bg-(--brand) hover:bg-(--brand-dark) text-white font-bold h-14 rounded-xl flex items-center justify-center gap-2">
          <UIcon name="i-lucide-phone-call" class="size-5" />
          Call
        </UButton>
        <UButton :to="primaryAction.href" color="primary" variant="soft"
                 class="grow bg-(--brand-soft) text-(--brand-ink) font-bold h-14 rounded-xl flex items-center justify-center gap-2">
          <UIcon name="i-lucide-calendar" class="size-5" />
          Book
        </UButton>
      </div>
    </div>
  </div>
</template>

<style>
/* Custom Brand Interaction */
@keyframes entrance {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-entrance {
  animation: entrance 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

html {
  scroll-behavior: smooth;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  margin: 0;
  padding: 0;
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  .animate-bounce, .animate-pulse, .animate-entrance, .transition-all {
    animation: none !important;
    transition: none !important;
  }
}
</style>
</template>
