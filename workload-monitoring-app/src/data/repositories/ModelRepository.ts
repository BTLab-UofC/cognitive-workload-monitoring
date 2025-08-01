/**
 * ModelRepository for computing assessments using a hopping window of measurements.
 * 
 * Builds API requests based on user profile and configuration, and retrieves assessments
 * from a remote model endpoint using the ModelApiClient.
 * 
 * Author: Adrien Maillard
 */

import { getConfig } from "@/utils/config"
import type { Measure, User } from "./IUserRepository"
import { ModelApiClient } from "./ModelApiClient"

/**
 * Represents a computed assessment at a specific timestamp.
 */
export interface Assessment {
  timestamp: number
  assessment: number
}

/**
 * Handles the preparation and execution of model assessments.
 */
export class ModelRepository {

  /**
   * Computes assessment values from input measurements and user data.
   * Uses a hopping  window to format data as expected by the model API.
   * 
   * @param measures Array of measurements sorted over time
   * @param user User profile associated with the measurements
   * @param modelID Identifier of the model to use (from config)
   * @returns Promise resolving to an array of timestamped assessments
   * @throws Error if any of the assessment computations fail
   */
  async computeAssessment(
    measures: Measure[],
    user: User,
    modelID: number
  ): Promise<Array<Assessment>> {
    const config = getConfig().models[modelID]
    const windowSize = config.inputs.measurements.window_size
    const measureFields = config.inputs.measurements.fields
    const userFields = config.inputs.user_profile.fields

    const client = new ModelApiClient(config.endpoint)

    const user_profile: Record<string, number> = {}
    for (const field of userFields) {
      user_profile[field.name] = user.characteristics[field.source]
    }

    const sorted = [...measures].sort((a, b) => a.timestamp - b.timestamp)
    if (sorted.length < windowSize) return []

    const results: Array<Assessment> = []
    const errors: string[] = []

    const tasks = []

    for (let i = 0; i + windowSize <= sorted.length; i += windowSize) {
      const window = sorted.slice(i, i + windowSize)
      const measurements: Record<string, number[]> = {}

      for (const field of measureFields) {
        measurements[field.name] = window.map(m => m.values[field.source] ?? 0)
      }

      const payload = { measurements, user_profile }

      const task = client.computeAssessment(payload)
        .then(response => {
          if (response) {
            for (let j = 0; j < window.length; j++) {
              results.push({
                timestamp: window[j].timestamp,
                assessment: response.load_assessment
              })
            }
          }
        })
        .catch(err => {
          errors.push(err.message)
        })

      tasks.push(task)
    }

    await Promise.all(tasks)

    if (errors.length > 0) {
      throw new Error(errors[0])
    }

    return results
  }
}
