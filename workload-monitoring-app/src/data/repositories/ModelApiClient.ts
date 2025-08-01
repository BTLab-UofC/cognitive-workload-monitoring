/**
 * Client for stress assessment request.
 *  
 * Author: Adrien Maillard
 */

import axios from 'axios'

/**
 * Payload format for model API request.
 * Contains user profile characteristics and signal measurements.
 */
export interface MeasurementPayload {
    measurements: Record<string, number[]>
    user_profile: Record<string, number>
}

/**
 * Expected response format from the model API.
 */
export interface AssessmentResponse {
    load_assessment: number
}

/**
 * Client to interact with a remote model API.
 */
export class ModelApiClient {
    private readonly endPoint: string

    constructor(endPoint: string) {
        this.endPoint = endPoint
    }

    /**
     * Sends measurement data to the model API and retrieves the assessment result.
     * @param payload Measurement and profile data.
     * @returns Assessment response or throws an error if the request fails.
     */
    async computeAssessment(payload: MeasurementPayload): Promise<void | AssessmentResponse> {
        try {
            const response = await axios.post(this.endPoint, payload, {
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            const data = response.data
            if (typeof data !== 'object' || data === null ||
                typeof data.load_assessment !== 'number'
            ) {
                throw new Error('Invalid response format from Stress Assessment API')
            }
            return data
        } catch (error: any) {
            const message =
                error.response?.data?.detail ||
                error.response?.data?.message ||
                error.message ||
                'Failed to compute assessment'

            throw new Error(`Stress Assessment API error: ${message}`)
        }
    }
}
