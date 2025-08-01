/**
 * plugins/index.ts
 *
 * Automatically included in `./src/main.ts`
 */

// Plugins
import vuetify from './vuetify'
import router from '../view/router'
import { createPinia } from 'pinia'

// Types
import type { App } from 'vue'

export function registerPlugins(app: App) {
  const pinia = createPinia()

  app.use(vuetify)
  app.use(router)
  app.use(pinia)
}
