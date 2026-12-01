import { InstanceBase, InstanceStatus, createModuleLogger, type SomeCompanionConfigField } from '@companion-module/base'
import { getActions } from './actions.js'
import { PlayerApi, type PlayerState } from './api.js'
import { type Config, defaultConfig, getConfigFields, type Secrets } from './config.js'
import { getFeedbacks } from './feedbacks.js'
import { getPresetDefinitions, presetStructure } from './presets.js'
import type { PlayerTypes } from './types.js'
import { upgradeScripts } from './upgrades.js'
import { variableDefinitions, variableValues } from './variables.js'

const log = createModuleLogger('Main')

/**
 * Companion connection for Audio Player.
 * Follows the app's state live over its event stream and sends commands to its HTTP API.
 */
export default class AudioPlayerInstance extends InstanceBase<PlayerTypes> {
	config: Config = defaultConfig()
	#secrets: Secrets = { passcode: '' }
	/** The latest state from the app, or null while disconnected. */
	state: PlayerState | null = null
	#api: PlayerApi | null = null
	#connected = false

	async init(config: Config, _isFirstInit: boolean, secrets: Secrets): Promise<void> {
		this.config = config
		this.#secrets = secrets ?? { passcode: '' }
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		this.setVariableDefinitions(variableDefinitions)
		this.#updatePresets()
		this.#publish()
		this.#connect()
	}

	async configUpdated(config: Config, secrets: Secrets): Promise<void> {
		this.config = config
		this.#secrets = secrets ?? { passcode: '' }
		this.#updatePresets()
		this.#connect()
	}

	async destroy(): Promise<void> {
		this.#api?.stop()
		this.#api = null
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return getConfigFields()
	}

	/** Sends a command to the app, as path segments, e.g. `['go']` or `['cue', '5', 'start']`. */
	async sendCommand(path: string[], args: unknown[] = []): Promise<void> {
		if (!this.#api) throw new Error('Not configured')
		await this.#api.command(path, args)
	}

	#connect(): void {
		this.#api?.stop()
		this.#api = null
		this.#setDisconnected()

		const host = (this.config.host ?? '').trim()
		const port = Number(this.config.port)
		if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
			this.updateStatus(InstanceStatus.BadConfig, 'Set the host and port of the PC running the app')
			return
		}

		this.updateStatus(InstanceStatus.Connecting)
		this.#api = new PlayerApi(host, port, String(this.#secrets.passcode ?? '').trim(), {
			connected: () => {
				log.info(`Connected to ${host}:${port}`)
				this.#connected = true
				this.updateStatus(InstanceStatus.Ok)
			},
			disconnected: (reason) => {
				if (this.#connected) log.warn(`Lost connection to the app: ${reason}`)
				this.#setDisconnected()
				this.updateStatus(InstanceStatus.ConnectionFailure, reason)
			},
			refused: () => {
				this.#setDisconnected()
				this.updateStatus(
					InstanceStatus.AuthenticationFailure,
					'Wrong or missing passcode: set it in this connection’s settings',
				)
			},
			state: (state) => {
				const hadProblems = !!this.state?.problems
				this.state = state
				this.#publish()
				if (state.problems)
					this.updateStatus(
						InstanceStatus.UnknownWarning,
						`The show has ${state.problems} problem${state.problems === 1 ? '' : 's'} (see Activity in the app)`,
					)
				else if (hadProblems) this.updateStatus(InstanceStatus.Ok)
			},
		})
		this.#api.start()
	}

	#setDisconnected(): void {
		const changed = this.#connected || this.state !== null
		this.#connected = false
		this.state = null
		if (changed) this.#publish()
	}

	/** Pushes the current state to variables and feedbacks. */
	#publish(): void {
		this.setVariableValues(variableValues(this.state, this.#connected))
		this.checkAllFeedbacks()
	}

	#updatePresets(): void {
		this.setPresetDefinitions(presetStructure, getPresetDefinitions(this.label))
	}
}

export const UpgradeScripts = upgradeScripts
