/**
 * main.ts
 *
 * Bootstraps Vuetify and other plugins then mounts the App`
 */

import { registerPlugins } from '@/plugins'
import App from './App.vue'
import { createApp } from 'vue'
import 'unfonts.css'
import { setConfig } from '@/utils/config'

const app = createApp(App)
registerPlugins(app)


fetch("/config.json")
  .then((response) => response.json())
  .then((config) => {
    setConfig(config)
    app.mount("#app")
  })
