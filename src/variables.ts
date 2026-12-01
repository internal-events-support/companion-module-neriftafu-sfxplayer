import type { CompanionVariableDefinitions } from '@companion-module/base'
import { clock, type PlayerState } from './api.js'

/** How many of the playing cues get their own variables. */
export const PLAYING_SLOTS = 4

type Slot<N extends number> = {
	[K in `playing_${N}_name` | `playing_${N}_number` | `playing_${N}_remaining` | `playing_${N}_elapsed`]: string
}

export type VariablesSchema = {
	connected: boolean
	show: string
	list: string
	standby_number: string
	standby_name: string
	standby_label: string
	standby_notes: string
	playing_count: number
	paused: boolean
	always_audition: boolean
	problems: number
	latest_name: string
	latest_remaining: string
} & Slot<1> &
	Slot<2> &
	Slot<3> &
	Slot<4>

const slotDefs = Object.fromEntries(
	Array.from({ length: PLAYING_SLOTS }, (_, i) => i + 1).flatMap((n) => [
		[`playing_${n}_name`, { name: `Playing cue ${n}: name (oldest first)` }],
		[`playing_${n}_number`, { name: `Playing cue ${n}: number` }],
		[`playing_${n}_remaining`, { name: `Playing cue ${n}: time left (m:ss, empty if it loops forever)` }],
		[`playing_${n}_elapsed`, { name: `Playing cue ${n}: time played (m:ss)` }],
	]),
)

export const variableDefinitions = {
	connected: { name: 'Connected to the app' },
	show: { name: 'Show name' },
	list: { name: 'Cue list or cart shown' },
	standby_number: { name: 'Standby cue: number' },
	standby_name: { name: 'Standby cue: name' },
	standby_label: { name: 'Standby cue: number and name' },
	standby_notes: { name: 'Standby cue: notes' },
	playing_count: { name: 'Number of cues playing' },
	paused: { name: 'Something is paused' },
	always_audition: { name: 'Always audition is on' },
	problems: { name: 'Number of problems in the show' },
	latest_name: { name: 'Most recently started cue: name' },
	latest_remaining: { name: 'Most recently started cue: time left' },
	...slotDefs,
} as CompanionVariableDefinitions<VariablesSchema>

export function variableValues(state: PlayerState | null, connected: boolean): VariablesSchema {
	const running = state?.running ?? []
	const latest = running[running.length - 1]
	const values: Record<string, string | number | boolean> = {
		connected,
		show: state?.show ?? '',
		list: state?.list?.name ?? '',
		standby_number: state?.playhead?.number ?? '',
		standby_name: state?.playhead?.name ?? '',
		standby_label: state?.playhead?.label ?? (state && state.list.kind !== 'cart' ? 'End of list' : ''),
		standby_notes: state?.playhead?.notes ?? '',
		playing_count: running.length,
		paused: !!state?.paused,
		always_audition: !!state?.alwaysAudition,
		problems: state?.problems ?? 0,
		latest_name: latest?.name ?? '',
		latest_remaining: latest ? clock(latest.remaining) : '',
	}
	for (let n = 1; n <= PLAYING_SLOTS; n++) {
		const r = running[n - 1]
		values[`playing_${n}_name`] = r?.name ?? ''
		values[`playing_${n}_number`] = r?.number ?? ''
		values[`playing_${n}_remaining`] = r ? clock(r.remaining) : ''
		values[`playing_${n}_elapsed`] = r ? clock(r.elapsed) : ''
	}
	return values as VariablesSchema
}
