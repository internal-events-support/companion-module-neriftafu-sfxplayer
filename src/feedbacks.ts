import type { CompanionFeedbackDefinitions } from '@companion-module/base'
import type { CueInfo } from './api.js'
import type AudioPlayerInstance from './index.js'

type Bool<T extends Record<string, unknown> = Record<string, never>> = { type: 'boolean'; options: T }

export type FeedbacksSchema = {
	anyPlaying: Bool
	anyPaused: Bool
	cuePlaying: Bool<{ cue: string }>
	cuePaused: Bool<{ cue: string }>
	cueStandby: Bool<{ cue: string }>
	alwaysAudition: Bool
	listShown: Bool<{ list: string }>
	problems: Bool
	unsaved: Bool
	endOfList: Bool
}

const WHITE = 0xffffff
const BLACK = 0x000000
const GREEN = 0x009933
const AMBER = 0xb36b00
const BLUE = 0x2f6fd0
const RED = 0xcc0000

export function getFeedbacks(instance: AudioPlayerInstance): CompanionFeedbackDefinitions<FeedbacksSchema> {
	const s = () => instance.state
	const find = (ref: unknown): CueInfo | undefined => {
		const r = (typeof ref === 'string' || typeof ref === 'number' ? String(ref) : '').trim()
		const cues = s()?.cues ?? []
		return cues.find((c) => c.number === r) ?? cues.find((c) => c.name.toLowerCase() === r.toLowerCase())
	}
	const playing = (ref: unknown) => {
		const r = (typeof ref === 'string' || typeof ref === 'number' ? String(ref) : '').trim()
		return (
			(s()?.running ?? []).find((c) => c.number === r || c.name.toLowerCase() === r.toLowerCase()) ?? find(ref)?.run
		)
	}
	const cueOption = {
		type: 'textinput' as const,
		id: 'cue' as const,
		label: 'Cue number (or name)',
		default: '1',
		useVariables: true,
	}

	return {
		anyPlaying: {
			type: 'boolean',
			name: 'Something is playing',
			defaultStyle: { bgcolor: GREEN, color: WHITE },
			options: [],
			callback: () => !!s()?.playing,
		},
		anyPaused: {
			type: 'boolean',
			name: 'Something is paused',
			defaultStyle: { bgcolor: AMBER, color: WHITE },
			options: [],
			callback: () => !!s()?.paused,
		},
		cuePlaying: {
			type: 'boolean',
			name: 'Cue is playing',
			description: 'Also while it waits out its pre-wait',
			defaultStyle: { bgcolor: GREEN, color: WHITE },
			options: [cueOption],
			callback: (f) => {
				const r = playing(f.options.cue)
				return !!r && r.state !== 'paused'
			},
		},
		cuePaused: {
			type: 'boolean',
			name: 'Cue is paused',
			defaultStyle: { bgcolor: AMBER, color: WHITE },
			options: [cueOption],
			callback: (f) => playing(f.options.cue)?.state === 'paused',
		},
		cueStandby: {
			type: 'boolean',
			name: 'Cue is on standby',
			description: 'The playhead is on this cue, so GO plays it next',
			defaultStyle: { bgcolor: BLUE, color: WHITE },
			options: [cueOption],
			callback: (f) => {
				const c = find(f.options.cue)
				return !!c && s()?.playhead?.id === c.id
			},
		},
		alwaysAudition: {
			type: 'boolean',
			name: 'Always audition is on',
			defaultStyle: { bgcolor: BLUE, color: WHITE },
			options: [],
			callback: () => !!s()?.alwaysAudition,
		},
		listShown: {
			type: 'boolean',
			name: 'Cue list or cart is shown',
			defaultStyle: { bgcolor: BLUE, color: WHITE },
			options: [{ type: 'textinput', id: 'list', label: 'Name', default: '', useVariables: true }],
			callback: (f) =>
				(s()?.list.name ?? '').toLowerCase() ===
				String(f.options.list ?? '')
					.trim()
					.toLowerCase(),
		},
		problems: {
			type: 'boolean',
			name: 'The show has problems',
			description: 'Missing files, cues without targets, disconnected devices…',
			defaultStyle: { bgcolor: RED, color: WHITE },
			options: [],
			callback: () => (s()?.problems ?? 0) > 0,
		},
		unsaved: {
			type: 'boolean',
			name: 'The show has unsaved changes',
			defaultStyle: { bgcolor: AMBER, color: BLACK },
			options: [],
			callback: () => !!s() && !s()!.saved,
		},
		endOfList: {
			type: 'boolean',
			name: 'Playhead is at the end of the list',
			defaultStyle: { bgcolor: 0x333333, color: 0x888888 },
			options: [],
			callback: () => !!s() && s()!.list.kind !== 'cart' && !s()!.playhead,
		},
	}
}
