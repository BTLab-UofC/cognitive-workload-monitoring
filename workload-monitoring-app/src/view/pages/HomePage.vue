<!--
  Home page component for managing users.

  Features:
  - User search and filtering
  - CSV import of users with import report dialog
  - Display of user list with UserMenuItem components

  Author: Adrien Maillard
-->

<template>
  <v-dialog v-model="dialogVisible" max-width="500" >
    <v-card class="rounded-lg pa-4">
      <v-card-title class="text-h6 font-weight-bold d-flex align-center">
        <v-icon color="primary" class="mr-2">mdi-file-check</v-icon>
        Import Report
      </v-card-title>

      <v-divider class="my-2" />

      <v-card-text class="pt-2">
        <v-row class="mb-2" dense>
          <v-col cols="12">
            <v-alert type="success" density="compact" variant="tonal" border="start" border-color="success">
              <strong>{{ userImportReport.successCount }}</strong> user<span
                v-if="userImportReport.successCount !== 1">s</span> imported successfully.
            </v-alert>
          </v-col>
          <v-col cols="12" v-if="userImportReport.errorCount > 0">
            <v-alert type="error" density="compact" variant="tonal" border="start" border-color="error">
              <strong>{{ userImportReport.errorCount }}</strong> error<span
                v-if="userImportReport.errorCount !== 1">s</span> encountered during import.
            </v-alert>
          </v-col>
        </v-row>
      </v-card-text>

      <v-card-actions class="justify-end pt-0">
        <v-btn color="primary" variant="flat" @click="dialogVisible = false">Close</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <DefaultLayout>
    <v-container class="d-flex justify-center">
      <v-card class="pa-6" flat width="100%">
        <v-row align="center" justify="space-between" no-gutters>
          <v-col cols="12" md="6" class="d-flex align-center">
            <v-text-field v-model="search" label="Search users" prepend-inner-icon="mdi-magnify" density="comfortable"
              variant="outlined" hide-details clearable class="flex-grow-1" />
          </v-col>
          <v-col class="d-flex align-center pl-4">
            <div class="text-grey">
              {{ filteredUsers.length }} Teammate<span v-if="filteredUsers.length > 1">s</span>
            </div>
          </v-col>
          <v-col class="d-flex justify-end">
            <CSVPicker label="Import Users" @file-selected="selectUserCsvFile" />
          </v-col>
        </v-row>
      </v-card>
    </v-container>

    <v-container>
      <UserMenuItem v-for="user in filteredUsers" :key="user.id" :userId="user.id" />
      <div v-if="store.users.length === 0" class="text-center mt-8 text-grey">
        No users imported yet.
      </div>
    </v-container>
  </DefaultLayout>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import DefaultLayout from '@/view/layouts/DefaultLayout.vue'
import CSVPicker from '@/view/components/CSVPicker.vue'
import UserMenuItem from '@/view/components/UserMenuItem.vue'

import { parseUsersFromCsv } from '@/utils/csv-parser'
import { useMainStore } from '@/data/stores/main-store'
import type { User } from '@/data/repositories/IUserRepository'

const store = useMainStore()
store.fetchUsers()

const search = ref('')

// Filter users by name based on search input
const filteredUsers = computed(() => {
  if (!search.value) return store.users
  return store.users.filter((user: User) =>
    user.name?.toLowerCase().includes(search.value.toLowerCase())
  )
})

// Dialog handling
const dialogVisible = ref(false)
const userImportReport = ref({
  successCount: 0,
  errorCount: 0,
})

// Import users from a selected CSV file and show report
async function selectUserCsvFile(file: File) {
  const parsingResult = await parseUsersFromCsv(file)
  const importFeedback = await store.importUsers(parsingResult.users)

  userImportReport.value = {
    successCount: importFeedback.success,
    errorCount: parsingResult.errorCount + importFeedback.skipped,
  }
  dialogVisible.value = true
}
</script>
