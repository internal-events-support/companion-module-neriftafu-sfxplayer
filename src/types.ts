import type { ActionsSchema } from './actions.js'
import type { Config, Secrets } from './config.js'
import type { FeedbacksSchema } from './feedbacks.js'
import type { VariablesSchema } from './variables.js'

export type PlayerTypes = {
	config: Config
	secrets: Secrets
	actions: ActionsSchema
	feedbacks: FeedbacksSchema
	variables: VariablesSchema
}

export type EmptyOptions = { options: Record<string, never> }
