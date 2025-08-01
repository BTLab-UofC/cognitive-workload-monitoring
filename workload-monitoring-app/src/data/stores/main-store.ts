/**
 * Main application store using Pinia.
 * 
 * Manages users, measurements, available dates, and model assessments.
 * Provides actions to interact with repositories and handle state updates.
 * 
 * Author: Adrien Maillard
 */

import { defineStore } from 'pinia'
import { LocalUserRepository } from '@/data/repositories/LocalUserRepository'
import type {
  InsertionFeedback,
  IUserRepository,
  Measure,
  User
} from '@/data/repositories/IUserRepository'

import { format } from 'date-fns'
import { ModelRepository, type Assessment } from '../repositories/ModelRepository'

const userRepository: IUserRepository = new LocalUserRepository()
const modelRepository: ModelRepository = new ModelRepository()

export const useMainStore = defineStore('mainStore', {
  state: () => ({
    users: [] as User[],
    measures: [] as Measure[],
    availableDatesByUser: new Map<string, Set<string>>(), // UserID -> [dates]
    assessments: new Map<string, Map<number, Array<Assessment>>>(), // UserID -> ModelID -> {timestamp, assessment}
    isComputingAssessment: new Map<string, Map<number, boolean>>(), // UserID -> ModelID -> isComputing
    errorMessage: '' as string,
  }),

  actions: {
    // Load all users and their available measurement dates
    async fetchUsers() {
      this.users = await userRepository.getUsers()
      await this.fetchAvailableDatesForAllUsers()
    },

    // Import new users and refresh the list
    async importUsers(users: User[]): Promise<InsertionFeedback> {
      const feedback = await userRepository.addUsers(users)
      await this.fetchUsers()
      return feedback
    },

    // Import measurements and update available dates
    async importMeasures(userId: string, measures: Measure[]): Promise<InsertionFeedback> {
      const feedback = await userRepository.addMeasures(userId, measures)
      await this.fetchAvailableDatesForAllUsers()
      return feedback
    },

    // Fetch measures within a time range for a given user
    async fetchMeasures(userId: string, start: Date, end: Date): Promise<void> {
      this.measures = await userRepository.getMeasures(userId, start, end)
    },

    // Retrieve and format available dates per user
    async fetchAvailableDatesForAllUsers(): Promise<void> {
      const map = new Map<string, Set<string>>()
      for (const user of this.users) {
        const dates = await userRepository.getAvailableMeasureDates(user.id)
        const formattedDates = dates.map(d => format(d, 'yyyy-MM-dd'))
        map.set(user.id, new Set(formattedDates))
      }
      this.availableDatesByUser = map
    },

    // Run assessment computation for a user and model
    async computeAssessments(userId: string, modelId: number): Promise<void> {
      const user = this.users.find(u => u.id === userId)
      if (!user) return

      if (!this.isComputingAssessment.has(userId)) {
        this.isComputingAssessment.set(userId, new Map())
      }

      this.isComputingAssessment.get(userId)!.set(modelId, true)
      this.clearError()

      try {
        const assessmentsArray = await modelRepository.computeAssessment(this.measures, user, modelId)

        if (!this.assessments.has(userId)) {
          this.assessments.set(userId, new Map())
        }
        this.assessments.get(userId)!.set(modelId, assessmentsArray)
      } catch (e : any) {
        this.setError(e.message)
      } finally {
        this.isComputingAssessment.get(userId)!.set(modelId, false)
      }
    },

    // Utility: check if a model is computing assessments for a user and for a specific model
    isModelComputing(userId: string, modelId: number): boolean {
      return this.isComputingAssessment.get(userId)?.get(modelId) ?? false
    },

    setError(message: string) {
      this.errorMessage = message
    },

    clearError() {
      this.errorMessage = ''
    },
  }
})
