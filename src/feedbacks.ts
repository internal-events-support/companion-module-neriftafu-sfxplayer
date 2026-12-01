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
	/** The cue a feedback names: a number, a name, or "playhead" (the standby cue). */
	const find = (ref: unknown): CueInfo | undefined => {
		const r = (typeof ref === 'string' || typeof ref === 'number' ? String(ref) : '').trim()
		const cues = s()?.cues ?? []
		if (!r) return undefined
		if (r.toLowerCase() === 'playhead') return cues.find((c) => c.id === s()?.playhead?.id)
		return cues.find((c) => c.number === r) ?? cues.find((c) => c.name.toLowerCase() === r.toLowerCase())
	}
	/** How far a named cue has got, if it's playing. "active" means any cue. */
	const playing = (ref: unknown) => {
		const r = (typeof ref === 'string' || typeof ref === 'number' ? String(ref) : '').trim()
		const running = s()?.running ?? []
		if (!r) return undefined
		if (r.toLowerCase() === 'active') return running.find((c) => c.state !== 'paused') ?? running[0]
		const c = find(r)
		if (c) return running.find((x) => x.id === c.id) ?? c.run ?? undefined
		// A cue in a list that isn't shown: the playing list still has it.
		return running.find((x) => x.number === r) ?? running.find((x) => x.name.toLowerCase() === r.toLowerCase())
	}
	const cueOption = {
		type: 'textinput' as const,
		id: 'cue' as const,
		label: 'Cue number (or name)',
		default: '1',
		useVariables: true,
		description: 'Or “playhead” for the standby cue (and “active” for any cue, in the playing and paused feedbacks).',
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
			options: [
				{
					type: 'textinput',
					id: 'list',
					label: 'Name, or position (1 is the first)',
					default: '',
					useVariables: true,
				},
			],
			callback: (f) => {
				const want = (typeof f.options.list === 'string' ? f.options.list : '').trim().toLowerCase()
				const state = s()
				if (!want || !state?.list) return false
				if (state.list.name.toLowerCase() === want) return true
				// A position, as the "Show a cue list or cart" action takes, when no list has that name.
				const at = Number(want)
				const byName = state.lists.some((l) => l.name.toLowerCase() === want)
				return !byName && Number.isInteger(at) && state.lists[at - 1]?.id === state.list.id
			},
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
