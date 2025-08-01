/**
 * Configuration types and access methods for application setup.
 * 
 * Defines the structure of user profiles, measurements, and model definitions.
 * Provides utilities to set and retrieve a global configuration object.
 * 
 * Author: Adrien Maillard
 */

/** Field definition in the user profile */
export interface UserProfileField {
  name: string
  display_name: string
  value_meaning?: string[]
  hidden: boolean
}

/** Structure of the user profile section in the config */
export interface UserProfile {
  id_field: string
  name_field: string
  fields: UserProfileField[]
}

/** Definition of a single measurement field */
export interface MeasurementField {
  name: string
  display_name: string
  description: string
  unit: string
  threshold_low: number
  threshold_high: number
  min: number
  max: number
}

/** Structure of the measurement section in the config */
export interface Measurements {
  timestamp_field: string
  fields: MeasurementField[]
}

/** Mapping of a model input to a source field */
export interface ModelInputField {
  source: string
  name: string
}

/** Structure of model inputs: user profile and measurement fields */
export interface ModelInputs {
  user_profile: {
    fields: ModelInputField[]
  }
  measurements: {
    window_size: number
    fields: ModelInputField[]
  }
}

/** Definition of a model, including endpoint and input mapping */
export interface Model {
  name: string
  endpoint: string
  default?: boolean
  inputs: ModelInputs
  outputs: string[]
}

/** Combined data configuration */
export interface ConfigData {
  user_profile: UserProfile
  measurements: Measurements
}

/** Full application configuration */
export interface Config {
  data: ConfigData
  models: Model[]
}

// Internal storage for global config
let config: Config | null = null

/** Sets the global configuration */
export function setConfig(cfg: Config) {
  config = cfg
}

/** Retrieves the global configuration, or throws if not initialized */
export function getConfig(): Config {
  if (!config) throw new Error('Config has not been initialized yet')
  return config
}
