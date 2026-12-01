import type { ActionsSchema } from './actions.js'
import type { Config } from './config.js'
import type { FeedbacksSchema } from './feedbacks.js'
import type { VariablesSchema } from './variables.js'

export interface PlayerTypes {
	config: Config
	secrets: undefined
	actions: ActionsSchema
	feedbacks: FeedbacksSchema
	variables: VariablesSchema
}

export type EmptyOptions = { options: Record<string, never> }
