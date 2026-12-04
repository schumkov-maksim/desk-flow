// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@pinia/nuxt'],

  css: ['~/assets/scss/main.scss'],

  app: {
    head: {
      htmlAttrs: { lang: 'de' },
      title: 'Kanban Desk',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#16162a' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap' },
      ],
    },
  },

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          // Tokens & Mixins in jeder SCSS-Datei / jedem <style lang="scss"> verfügbar
          additionalData: '@use "~/assets/scss/abstracts" as *;\n',
        },
      },
    },
  },

  nitro: {
    storage: {
      // Board-Daten als JSON-Dateien unter .data/db (in .gitignore)
      db: { driver: 'fs', base: './.data/db' },
    },
  },

  runtimeConfig: {
    public: {
      // Bis es einen Login gibt: aktueller Benutzer (Member-ID), per NUXT_PUBLIC_CURRENT_USER_ID änderbar
      currentUserId: 'ms',
    },
  },

  typescript: {
    strict: true,
  },
})
