/**
 * Local in-memory implementation of IUserRepository.
 * 
 * This class provides a simple abstraction for managing users and their
 * measurement data locally, without persistence. Useful for testing or prototyping.
 * 
 * Author: Adrien Maillard
 */

import type { InsertionFeedback, IUserRepository, Measure, SignalRow, User } from "./IUserRepository"
import { format, parseISO } from 'date-fns'

export class LocalUserRepository implements IUserRepository {
    private users = new Map<string, User>()
    private userMeasures = new Map<string, Map<number, SignalRow>>()

    async getUsers(): Promise<User[]> {
        return Array.from(this.users.values())
    }

    async addUsers(users: User[]): Promise<InsertionFeedback> {
        let success = 0
        let skipped = 0

        for (const user of users) {
            if (this.users.has(user.id)) {
                skipped++
                continue
            }
            this.users.set(user.id, user)
            success++
        }

        return { success, skipped }
    }

    async addMeasures(userId: string, measures: Measure[]): Promise<InsertionFeedback> {
        if (!this.users.has(userId)) {
            throw new Error(`User with ID ${userId} not found.`)
        }

        let success = 0
        let skipped = 0

        let measureMap = this.userMeasures.get(userId)
        if (!measureMap) {
            measureMap = new Map<number, SignalRow>()
            this.userMeasures.set(userId, measureMap)
        }

        for (const { timestamp, values } of measures) {
            if (measureMap.has(timestamp)) {
                skipped++
                continue
            }
            measureMap.set(timestamp, values)
            success++
        }
        return { success, skipped }
    }

    async getMeasures(userId: string, start: Date, end: Date): Promise<Measure[]> {
        const measureMap = this.userMeasures.get(userId)
        if (!measureMap) return []


        const result: Measure[] = []
        let b = true
        for (const [ts, values] of measureMap.entries()) {
            const timestamp = new Date(ts)
            if (timestamp >= start && timestamp <= end) {
                result.push({ timestamp: ts, values })
            }
        }

        result.sort((a, b) => a.timestamp - b.timestamp)
        return result
    }


    async getAvailableMeasureDates(userId: string): Promise<Date[]> {
        const measureMap = this.userMeasures.get(userId)
        if (!measureMap) return []

        const seen = new Set<string>()
        const dates: Date[] = []

        for (const ts of measureMap.keys()) {
            const date = new Date(ts)
            const dayString = format(date, 'yyyy-MM-dd')

            if (!seen.has(dayString)) {
                seen.add(dayString)
                dates.push(parseISO(dayString))
            }
        }

        dates.sort((a, b) => a.getTime() - b.getTime())
        return dates
    }
}
