import { Regex, type JsonValue, type SomeCompanionConfigField } from '@companion-module/base'

export interface Config {
	host: string
	port: number
	passcode: string
	[key: string]: JsonValue
}

export const defaultConfig = (): Config => ({
	host: '127.0.0.1',
	port: 8140,
	passcode: '',
})

export const getConfigFields = (): SomeCompanionConfigField[] => [
	{
		type: 'static-text',
		id: 'info',
		width: 12,
		label: 'Connection',
		value:
			'Enter the address of the PC running Audio Player and its HTTP port (8140 unless you changed it in the app’s Settings → Remote control). ' +
			'If Companion runs on another machine, turn on “Allow other devices on the network” there, and give the passcode if one is set.',
	},
	{
		type: 'textinput',
		id: 'host',
		label: 'Host',
		width: 6,
		default: '127.0.0.1',
		regex: Regex.HOSTNAME,
	},
	{
		type: 'number',
		id: 'port',
		label: 'Port',
		width: 3,
		default: 8140,
		min: 1,
		max: 65535,
	},
	{
		type: 'textinput',
		id: 'passcode',
		label: 'Passcode (if set)',
		width: 3,
		default: '',
	},
]
