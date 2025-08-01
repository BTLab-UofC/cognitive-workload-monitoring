<!--
  Application layout component.

  Defines the global navigation structure with an app bar, navigation drawer,
  and main content slot. Used as a wrapper for all pages.

  Author: Adrien Maillard
-->

<template>
  <v-app>
    <v-navigation-drawer v-model="drawer" app temporary>
      <v-list>
        <v-list-item to="/" title="Home" />
      </v-list>
    </v-navigation-drawer>

    <v-app-bar app color="primary" dark>
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-toolbar-title>Cognitive Workload Monitoring</v-toolbar-title>
    </v-app-bar>

    <v-main>
      <v-container class="pa-4">
        <slot />
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup lang="ts">
import { ref } from 'vue'
const drawer = ref(false)
</script>
