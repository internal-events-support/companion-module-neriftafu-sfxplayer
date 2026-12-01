import type { CompanionActionDefinitions } from '@companion-module/base'
import type SfxPlayerInstance from './main.js'
import type { EmptyOptions } from './types.js'

type CueVerb =
	| 'start'
	| 'stop'
	| 'hardStop'
	| 'panic'
	| 'pause'
	| 'resume'
	| 'togglePause'
	| 'preview'
	| 'audition'
	| 'load'
	| 'devamp'
	| 'next'
	| 'previous'
	| 'playhead'

export type ActionsSchema = {
	go: EmptyOptions
	auditionGo: EmptyOptions
	goFromCue: { options: { cue: string } }
	stopAll: EmptyOptions
	panic: { options: { time: string } }
	pauseAll: EmptyOptions
	resumeAll: EmptyOptions
	togglePauseAll: EmptyOptions
	reset: EmptyOptions
	playhead: { options: { where: 'next' | 'previous' | 'nextSequence' | 'previousSequence' } }
	playheadToCue: { options: { cue: string } }
	cue: { options: { cue: string; verb: CueVerb } }
	cueLevel: { options: { cue: string; level: string; live: boolean } }
	showList: { options: { list: string } }
	alwaysAudition: { options: { mode: 'toggle' | 'on' | 'off' } }
	save: EmptyOptions
}

const CUE_VERBS: { id: CueVerb; label: string }[] = [
	{ id: 'start', label: 'Start (or its second trigger, if it’s playing)' },
	{ id: 'stop', label: 'Stop (fades out over the stop fade time; again to stop at once)' },
	{ id: 'hardStop', label: 'Stop at once' },
	{ id: 'panic', label: 'Fade out over the panic time and stop' },
	{ id: 'togglePause', label: 'Pause / resume' },
	{ id: 'pause', label: 'Pause' },
	{ id: 'resume', label: 'Resume' },
	{ id: 'preview', label: 'Preview (on its own, no pre-wait)' },
	{ id: 'audition', label: 'Audition (through the audition output)' },
	{ id: 'load', label: 'Load' },
	{ id: 'devamp', label: 'Devamp (leave its loop)' },
	{ id: 'next', label: 'Playlist: next cue' },
	{ id: 'previous', label: 'Playlist: previous cue' },
	{ id: 'playhead', label: 'Put the playhead on it' },
]

const cueOption = {
	type: 'textinput' as const,
	id: 'cue' as const,
	label: 'Cue number',
	default: '1',
	useVariables: true,
	description: 'The cue’s number (or its name). “selected”, “playhead” and “active” work too. Variables are allowed.',
}

/** Text from an option, or '' if it isn't text or a number. */
const text = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').trim()

/** A number typed with or without its unit ("-6", "-6 dB", "3s"); null if it isn't one. */
export function parseNumber(v: unknown, unit: 'db' | 's'): number | null {
	const t = text(v)
		.toLowerCase()
		.replace(unit === 'db' ? /\s*db$/ : /\s*(s|sec|secs|seconds?)$/, '')
	if (t === '') return null
	const n = Number(t)
	return Number.isFinite(n) ? n : null
}

export function getActions(instance: SfxPlayerInstance): CompanionActionDefinitions<ActionsSchema> {
	const send = async (path: string[], args: unknown[] = []): Promise<void> => {
		try {
			await instance.sendCommand(path, args)
		} catch (err) {
			instance.log('error', `${path.join('/')}: ${err instanceof Error ? err.message : String(err)}`)
		}
	}
	/** The cue an action names, or nothing (logged) when the field is empty. */
	const cueRef = (v: unknown, action: string): string | null => {
		const ref = text(v)
		if (!ref) instance.log('warn', `${action}: no cue given, so nothing was sent`)
		return ref || null
	}

	return {
		go: {
			name: 'GO',
			description: 'Play the standby cue (or its whole sequence) and move the playhead on',
			options: [],
			callback: async () => send(['go']),
		},
		auditionGo: {
			name: 'Audition GO',
			description: 'GO through the audition output (set in the app’s Settings → Audition)',
			options: [],
			callback: async () => send(['audition-go']),
		},
		goFromCue: {
			name: 'GO from cue',
			description: 'Put the playhead on a cue and GO',
			options: [cueOption],
			callback: async (a) => {
				const ref = cueRef(a.options.cue, 'GO from cue')
				if (ref) await send(['go', ref])
			},
		},
		stopAll: {
			name: 'Stop everything',
			description: 'Stop every cue at once',
			options: [],
			callback: async () => send(['stop']),
		},
		panic: {
			name: 'Panic',
			description: 'Fade everything out and stop. Pressing it again while it fades stops at once.',
			options: [
				{
					type: 'textinput',
					id: 'time',
					label: 'Fade time in seconds (empty: the app’s panic time)',
					default: '',
					useVariables: true,
				},
			],
			callback: async (a) => {
				if (text(a.options.time) === '') return send(['panic'])
				const t = parseNumber(a.options.time, 's')
				if (t === null || t < 0) {
					instance.log(
						'warn',
						`Panic: "${text(a.options.time)}" isn’t a number of seconds, so the app’s panic time was used`,
					)
					return send(['panic'])
				}
				await send(['panic'], [t])
			},
		},
		pauseAll: { name: 'Pause all', options: [], callback: async () => send(['pause']) },
		resumeAll: { name: 'Resume all', options: [], callback: async () => send(['resume']) },
		togglePauseAll: {
			name: 'Pause / resume all',
			description: 'Resumes if anything is paused, otherwise pauses everything',
			options: [],
			callback: async () => send([instance.state?.paused ? 'resume' : 'pause']),
		},
		reset: {
			name: 'Reset',
			description: 'Stop everything and put every cue list’s playhead back on its first cue',
			options: [],
			callback: async () => send(['reset']),
		},
		playhead: {
			name: 'Move the playhead',
			options: [
				{
					type: 'dropdown',
					id: 'where',
					label: 'Move',
					default: 'next',
					disableAutoExpression: true,
					choices: [
						{ id: 'next', label: 'Down one cue' },
						{ id: 'previous', label: 'Up one cue' },
						{ id: 'nextSequence', label: 'Down one sequence' },
						{ id: 'previousSequence', label: 'Up one sequence' },
					],
				},
			],
			callback: async (a) => send(['playhead', a.options.where]),
		},
		playheadToCue: {
			name: 'Put the playhead on a cue',
			options: [cueOption],
			callback: async (a) => {
				const ref = cueRef(a.options.cue, 'Put the playhead on a cue')
				if (ref) await send(['cue', ref, 'playhead'])
			},
		},
		cue: {
			name: 'Cue: start, stop, pause…',
			description: 'Control one cue without moving the playhead',
			options: [
				cueOption,
				{
					type: 'dropdown',
					id: 'verb',
					label: 'Do',
					default: 'start',
					disableAutoExpression: true,
					choices: CUE_VERBS,
				},
			],
			callback: async (a) => {
				const ref = cueRef(a.options.cue, 'Cue')
				if (ref) await send(['cue', ref, a.options.verb])
			},
		},
		cueLevel: {
			name: 'Cue: set main level',
			options: [
				cueOption,
				{
					type: 'textinput',
					id: 'level',
					label: 'Level in dB (e.g. -6, 0, or -inf)',
					default: '0',
					useVariables: true,
				},
				{
					type: 'checkbox',
					id: 'live',
					label: 'Only while it plays (don’t change the saved level)',
					default: true,
					disableAutoExpression: true,
				},
			],
			callback: async (a) => {
				const ref = cueRef(a.options.cue, 'Cue level')
				if (!ref) return
				const raw = text(a.options.level).toLowerCase()
				const db = raw.includes('inf') ? '-inf' : parseNumber(raw, 'db')
				if (db === null) {
					instance.log('warn', `Cue level: "${text(a.options.level)}" isn’t a number of dB, so nothing was sent`)
					return
				}
				await send(['cue', ref, 'level', '0', '0', ...(a.options.live ? ['live'] : [])], [db])
			},
		},
		showList: {
			name: 'Show a cue list or cart',
			options: [
				{
					type: 'textinput',
					id: 'list',
					label: 'Name, or position (1 is the first)',
					default: '1',
					useVariables: true,
				},
			],
			callback: async (a) => {
				const list = text(a.options.list)
				if (!list) {
					instance.log('warn', 'Show a cue list or cart: no list given, so nothing was sent')
					return
				}
				await send(['list', list])
			},
		},
		alwaysAudition: {
			name: 'Always audition',
			description: 'While on, GO and Preview play through the audition output',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Set',
					default: 'toggle',
					disableAutoExpression: true,
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'On' },
						{ id: 'off', label: 'Off' },
					],
				},
			],
			callback: async (a) => send(['alwaysAudition', a.options.mode]),
		},
		save: { name: 'Save the show', options: [], callback: async () => send(['save']) },
	}
}
