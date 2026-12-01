import type { CompanionActionDefinitions } from '@companion-module/base'
import type AudioPlayerInstance from './index.js'
import type { EmptyOptions } from './types.js'

type CueVerb =
	| 'start'
	| 'stop'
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
	{ id: 'stop', label: 'Stop' },
	{ id: 'panic', label: 'Fade out and stop' },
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

export function getActions(instance: AudioPlayerInstance): CompanionActionDefinitions<ActionsSchema> {
	const send = async (path: string, args: unknown[] = []): Promise<void> => {
		try {
			await instance.sendCommand(path, args)
		} catch (err) {
			instance.log('error', `${path}: ${err instanceof Error ? err.message : String(err)}`)
		}
	}
	const cueRef = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').trim()

	return {
		go: {
			name: 'GO',
			description: 'Play the standby cue (or its whole sequence) and move the playhead on',
			options: [],
			callback: async () => send('go'),
		},
		auditionGo: {
			name: 'Audition GO',
			description: 'GO through the audition output (set in the app’s Settings → Audition)',
			options: [],
			callback: async () => send('audition-go'),
		},
		goFromCue: {
			name: 'GO from cue',
			description: 'Put the playhead on a cue and GO',
			options: [cueOption],
			callback: async (a) => send(`go/${cueRef(a.options.cue)}`),
		},
		stopAll: {
			name: 'Stop everything',
			description: 'Stop every cue at once',
			options: [],
			callback: async () => send('stop'),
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
				const t = String(a.options.time ?? '').trim()
				await send('panic', t ? [Number(t)] : [])
			},
		},
		pauseAll: { name: 'Pause all', options: [], callback: async () => send('pause') },
		resumeAll: { name: 'Resume all', options: [], callback: async () => send('resume') },
		togglePauseAll: {
			name: 'Pause / resume all',
			description: 'Resumes if anything is paused, otherwise pauses everything',
			options: [],
			callback: async () => send(instance.state?.paused ? 'resume' : 'pause'),
		},
		reset: {
			name: 'Reset',
			description: 'Stop everything and put every cue list’s playhead back on its first cue',
			options: [],
			callback: async () => send('reset'),
		},
		playhead: {
			name: 'Move the playhead',
			options: [
				{
					type: 'dropdown',
					id: 'where',
					label: 'Move',
					default: 'next',
					choices: [
						{ id: 'next', label: 'Down one cue' },
						{ id: 'previous', label: 'Up one cue' },
						{ id: 'nextSequence', label: 'Down one sequence' },
						{ id: 'previousSequence', label: 'Up one sequence' },
					],
				},
			],
			callback: async (a) => send(`playhead/${a.options.where}`),
		},
		playheadToCue: {
			name: 'Put the playhead on a cue',
			options: [cueOption],
			callback: async (a) => send(`playhead/${cueRef(a.options.cue)}`),
		},
		cue: {
			name: 'Cue: start, stop, pause…',
			description: 'Control one cue without moving the playhead',
			options: [cueOption, { type: 'dropdown', id: 'verb', label: 'Do', default: 'start', choices: CUE_VERBS }],
			callback: async (a) => send(`cue/${cueRef(a.options.cue)}/${a.options.verb}`),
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
				},
			],
			callback: async (a) => {
				const raw = String(a.options.level ?? '').trim()
				await send(`cue/${cueRef(a.options.cue)}/level/0/0${a.options.live ? '/live' : ''}`, [
					raw.toLowerCase().includes('inf') ? '-inf' : Number(raw),
				])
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
			callback: async (a) => send(`list/${String(a.options.list ?? '').trim()}`),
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
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'On' },
						{ id: 'off', label: 'Off' },
					],
				},
			],
			callback: async (a) => send(`alwaysAudition/${a.options.mode}`),
		},
		save: { name: 'Save the show', options: [], callback: async () => send('save') },
	}
}
