import type {
	CompanionPresetDefinitions,
	CompanionPresetSection,
	CompanionButtonStyleProps,
} from '@companion-module/base'
import { PLAYING_SLOTS } from './variables.js'
import type { PlayerTypes } from './types.js'

const WHITE = 0xffffff
const BLACK = 0x000000
const DARK = 0x1c1c22
const GREEN = 0x009933
const DARK_GREEN = 0x0b3d1f
const RED = 0xcc0000
const AMBER = 0xb36b00
const BLUE = 0x2f6fd0

/** How many "Cue N" buttons to offer. */
const CUE_BUTTONS = 24

const style = (text: string, extra: Partial<CompanionButtonStyleProps> = {}): CompanionButtonStyleProps => ({
	text,
	size: '14',
	color: WHITE,
	bgcolor: BLACK,
	...extra,
})

/**
 * @param label the connection label, used to reference this connection's variables in button text
 */
export function getPresetDefinitions(label: string): CompanionPresetDefinitions<PlayerTypes> {
	const v = (name: string): string => `$(${label}:${name})`
	const presets: CompanionPresetDefinitions<PlayerTypes> = {
		// ---- Show control ----
		go: {
			type: 'simple',
			name: 'GO',
			style: style(`GO\n${v('standby_label')}`, { size: '14', bgcolor: DARK_GREEN }),
			steps: [{ down: [{ actionId: 'go', options: {} }], up: [] }],
			feedbacks: [
				{
					feedbackId: 'alwaysAudition',
					options: {},
					style: { bgcolor: BLUE, color: WHITE, text: `AUDITION\n${v('standby_label')}` },
				},
				{
					feedbackId: 'endOfList',
					options: {},
					style: { bgcolor: 0x333333, color: 0x888888, text: 'GO\nend of list' },
				},
			],
		},
		panic: {
			type: 'simple',
			name: 'Panic',
			style: style('PANIC', { size: '18', bgcolor: RED }),
			steps: [{ down: [{ actionId: 'panic', options: { time: '' } }], up: [] }],
			feedbacks: [],
		},
		pauseResume: {
			type: 'simple',
			name: 'Pause / resume all',
			style: style('PAUSE\nALL', { size: '14', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'togglePauseAll', options: {} }], up: [] }],
			feedbacks: [
				{ feedbackId: 'anyPaused', options: {}, style: { bgcolor: AMBER, color: WHITE, text: 'RESUME\nALL' } },
			],
		},
		stopAll: {
			type: 'simple',
			name: 'Stop everything',
			style: style('STOP\nALL', { size: '14', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'stopAll', options: {} }], up: [] }],
			feedbacks: [{ feedbackId: 'anyPlaying', options: {}, style: { bgcolor: 0x660000, color: WHITE } }],
		},
		playheadUp: {
			type: 'simple',
			name: 'Playhead up',
			style: style('▲\nPREV', { size: '14', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'playhead', options: { where: 'previous' } }], up: [] }],
			feedbacks: [],
		},
		playheadDown: {
			type: 'simple',
			name: 'Playhead down',
			style: style('NEXT\n▼', { size: '14', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'playhead', options: { where: 'next' } }], up: [] }],
			feedbacks: [],
		},
		auditionGo: {
			type: 'simple',
			name: 'Audition GO',
			style: style('AUDITION\nGO', { size: '14', bgcolor: DARK, color: 0x8fb8ff }),
			steps: [{ down: [{ actionId: 'auditionGo', options: {} }], up: [] }],
			feedbacks: [],
		},
		alwaysAudition: {
			type: 'simple',
			name: 'Always audition',
			style: style('ALWAYS\nAUDITION', { size: '14', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'alwaysAudition', options: { mode: 'toggle' } }], up: [] }],
			feedbacks: [{ feedbackId: 'alwaysAudition', options: {}, style: { bgcolor: BLUE, color: WHITE } }],
		},
		reset: {
			type: 'simple',
			name: 'Reset',
			style: style('RESET', { size: '14', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'reset', options: {} }], up: [] }],
			feedbacks: [],
		},
		// ---- Displays ----
		standby: {
			type: 'simple',
			name: 'Standby cue',
			style: style(`STANDBY\n${v('standby_label')}`, { size: '14', bgcolor: DARK }),
			steps: [{ down: [], up: [] }],
			feedbacks: [],
		},
		latest: {
			type: 'simple',
			name: 'Last cue started, and its time left',
			style: style(`${v('latest_name')}\n${v('latest_remaining')}`, { size: '14', bgcolor: DARK }),
			steps: [{ down: [], up: [] }],
			feedbacks: [{ feedbackId: 'anyPlaying', options: {}, style: { bgcolor: GREEN, color: WHITE } }],
		},
		problems: {
			type: 'simple',
			name: 'Problems in the show',
			style: style(`PROBLEMS\n${v('problems')}`, { size: '14', bgcolor: DARK }),
			steps: [{ down: [], up: [] }],
			feedbacks: [{ feedbackId: 'problems', options: {}, style: { bgcolor: RED, color: WHITE } }],
		},
	}

	for (let n = 1; n <= PLAYING_SLOTS; n++) {
		presets[`playing_${n}`] = {
			type: 'simple',
			name: `Playing cue ${n}`,
			style: style(`${v(`playing_${n}_name`)}\n${v(`playing_${n}_remaining`)}`, { size: '14', bgcolor: DARK }),
			steps: [{ down: [], up: [] }],
			feedbacks: [],
		}
	}

	// ---- Cue N: start it; green while it plays, amber while paused, blue on standby ----
	for (let n = 1; n <= CUE_BUTTONS; n++) {
		presets[`cue_${n}`] = {
			type: 'simple',
			name: `Cue ${n}`,
			style: style(`CUE\n${n}`, { size: '18', bgcolor: DARK }),
			steps: [{ down: [{ actionId: 'cue', options: { cue: String(n), verb: 'start' } }], up: [] }],
			feedbacks: [
				{ feedbackId: 'cueStandby', options: { cue: String(n) }, style: { bgcolor: BLUE, color: WHITE } },
				{ feedbackId: 'cuePlaying', options: { cue: String(n) }, style: { bgcolor: GREEN, color: WHITE } },
				{ feedbackId: 'cuePaused', options: { cue: String(n) }, style: { bgcolor: AMBER, color: WHITE } },
			],
		}
	}

	return presets
}

export const presetStructure: CompanionPresetSection<PlayerTypes>[] = [
	{
		id: 'show',
		name: 'Show control',
		description: 'GO shows the standby cue, and turns blue while always audition is on.',
		definitions: [
			'go',
			'panic',
			'pauseResume',
			'stopAll',
			'playheadUp',
			'playheadDown',
			'auditionGo',
			'alwaysAudition',
			'reset',
		],
	},
	{
		id: 'displays',
		name: 'Displays',
		definitions: [
			'standby',
			'latest',
			'problems',
			...Array.from({ length: PLAYING_SLOTS }, (_, i) => `playing_${i + 1}`),
		],
	},
	{
		id: 'cues',
		name: 'Cues',
		description:
			'Start a cue by number without moving the playhead. Green while it plays, amber when paused, blue on standby.',
		definitions: Array.from({ length: CUE_BUTTONS }, (_, i) => `cue_${i + 1}`),
	},
]
