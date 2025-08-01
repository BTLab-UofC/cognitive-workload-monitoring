/**
 * Abstraction layer for the data source.
 * 
 * Provides methods to add and retrieve users and their measurements.
 * 
 * Author: Adrien Maillard
 */

/**
 * Represents a set of signal values for a single timestamp.
 * Each signal name maps to a numeric value or null if absent.
 */
export interface SignalRow {
  [signalName: string]: number | null
}

/**
 * Represents a measurement entry with a timestamp and associated signal values.
 */
export interface Measure {
  timestamp: number
  values: SignalRow
}

/**
 * Represents a user with an identifier, name, and numeric characteristics.
 */
export interface User {
  id: string
  name: string
  characteristics: Record<string, number>
}

/**
 * Feedback returned after attempting to insert users or measures.
 */
export interface InsertionFeedback {
  success: number
  skipped: number
}

/**
 * Interface defining methods for user and measurement data management.
 */
export interface IUserRepository {
  /**
   * Retrieves all users.
   * @returns Promise resolving to an array of users.
   */
  getUsers(): Promise<User[]>

  /**
   * Adds multiple users to the repository.
   * @param users Array of users to add.
   * @returns Promise resolving to insertion feedback.
   */
  addUsers(users: User[]): Promise<InsertionFeedback>

  /**
   * Adds multiple measurement records for a specific user.
   * @param userId ID of the user.
   * @param measures Array of measures to add.
   * @returns Promise resolving to insertion feedback.
   */
  addMeasures(userId: string, measures: Measure[]): Promise<InsertionFeedback>

  /**
   * Retrieves measurement records for a user within a time range.
   * @param userId ID of the user.
   * @param start Start date of the range (inclusive).
   * @param end End date of the range (inclusive).
   * @returns Promise resolving to an array of measures.
   */
  getMeasures(userId: string, start: Date, end: Date): Promise<Measure[]>

  /**
   * Retrieves all dates where measures are available for a user.
   * @param userId ID of the user.
   * @returns Promise resolving to an array of dates.
   */
  getAvailableMeasureDates(userId: string): Promise<Date[]>
}
