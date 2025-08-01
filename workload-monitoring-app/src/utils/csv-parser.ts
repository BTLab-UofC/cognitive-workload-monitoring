/**
 * CSV parsing utilities for importing users and measurements.
 * 
 * Uses configuration to validate field presence and structure input data accordingly.
 * Parses files asynchronously with error tracking.
 * 
 * Author: Adrien Maillard
 */

import Papa from 'papaparse'
import { getConfig } from '@/utils/config'
import type { Measure, SignalRow, User } from '@/data/repositories/IUserRepository'

/** Result of parsing users from CSV */
export interface ParseUserFeedback {
  users: User[]
  errorCount: number
}

/** Result of parsing measures from CSV */
export interface ParseMeasureFeedback {
  signals: Measure[]
  errorCount: number
}

/**
 * Parses a CSV file into a list of users based on config-defined fields.
 * @param file The CSV file to parse
 * @returns Promise resolving to parsed users and error count
 */
export function parseUsersFromCsv(file: File): Promise<ParseUserFeedback> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (result) => {
        const userConfig = getConfig().data.user_profile
        const idField = userConfig.id_field
        const nameField = userConfig.name_field
        const characteristicFields = userConfig.fields.map((f: any) => f.name)

        const requiredFields = [idField, nameField, ...characteristicFields]
        const csvFields: string[] = result.meta.fields || []
        const missingFields = requiredFields.filter(f => !csvFields.includes(f))

        if (missingFields.length > 0) {
          return resolve({
            users: [],
            errorCount: result.data.length
          })
        }

        const users: User[] = []
        let errorCount = 0

        result.data.forEach((row: any) => {
          const id = row[idField]
          const name = row[nameField]

          // Check for empty id, name, or any missing/empty characteristic field
          const allFields = [id, name, ...characteristicFields.map(f => row[f])]
          const isRowValid = allFields.every(val => val !== null && val !== undefined && val !== '')

          if (!isRowValid) {
            errorCount++
            return
          }

          const characteristics: Record<string, any> = {}
          for (const field of characteristicFields) {
            characteristics[field] = row[field]
          }

          users.push({
            id: String(id),
            name: String(name),
            characteristics
          })
        })

        resolve({ users, errorCount })
      },
      error: reject
    })
  })
}

/**
 * Parses a CSV file into a list of timestamped measurements using config-defined fields.
 * @param file The CSV file to parse
 * @returns Promise resolving to parsed signals and error count
 */
export async function parseMeasuresFromCsv(
  file: File
): Promise<ParseMeasureFeedback> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (result) => {
        const measurementConfig = getConfig().data.measurements
        const timestampField = measurementConfig.timestamp_field
        const signalFields = measurementConfig.fields.map((f: any) => f.name)

        const rows: Measure[] = []
        let errorCount = 0

        result.data.forEach((rawRow: any) => {
          const rawTimestamp = rawRow[timestampField]
          if (
            rawTimestamp === null ||
            rawTimestamp === undefined ||
            rawTimestamp === ''
          ) {
            errorCount++
            return
          }

          const timestamp = Number(rawTimestamp)
          if (isNaN(timestamp)) {
            errorCount++
            return
          }

          const values: SignalRow = {}
          let invalidSignal = false

          for (const field of signalFields) {
            const rawValue = rawRow[field]

            if (
              rawValue === null ||
              rawValue === undefined ||
              rawValue === ''
            ) {
              invalidSignal = true
              break
            }

            const value = typeof rawValue === 'number' ? rawValue : Number(rawValue)
            if (isNaN(value)) {
              invalidSignal = true
              break
            }

            values[field] = value
          }

          if (invalidSignal) {
            errorCount++
            return
          }

          rows.push({ timestamp, values })
        })

        resolve({ signals: rows, errorCount })
      },
      error: reject
    })
  })
}
