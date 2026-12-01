import { createModuleLogger } from '@companion-module/base'

const log = createModuleLogger('API')

/** How far a cue has got. Times are seconds; null when it loops forever. */
export interface RunInfo {
	state: 'playing' | 'paused' | 'waiting'
	elapsed: number
	duration: number | null
	remaining: number | null
	audition: boolean
}

export interface CueInfo {
	id: string
	number: string
	name: string
	type: string
	depth: number
	color: string
	armed: boolean
	flagged: boolean
	hotkey: string | null
	/** Button position in a cart. */
	cell: number | null
	length: number | null
	run: RunInfo | null
	broken: string | null
}

export interface RunningCue extends RunInfo {
	id: string
	number: string
	name: string
	type: string
	label: string
	timeLeft: string | null
}

/** The state document the app publishes on /api/state and /api/events. */
export interface PlayerState {
	app: 'audio-player'
	show: string
	saved: boolean
	mode: 'edit' | 'show' | 'activity'
	alwaysAudition: boolean
	paused: boolean
	playing: boolean
	problems: number
	list: { id: string; name: string; kind: 'list' | 'cart' }
	lists: { id: string; name: string; kind: 'list' | 'cart'; cues: number }[]
	playhead: {
		id: string
		number: string
		name: string
		type: string
		label: string
		notes: string
		loadedAt: number | null
	} | null
	cues: CueInfo[]
	running: RunningCue[]
}

export interface ApiEvents {
	/** A new state arrived (also fired right after connecting). */
	state: (state: PlayerState) => void
	connected: () => void
	/** The live connection dropped or couldn't be made; it will retry on its own. */
	disconnected: (reason: string) => void
	/** The app refused the passcode. It doesn't retry until the connection settings change. */
	refused: () => void
}

/** The app sends something at least every 15 s; this long with nothing means the connection is dead. */
const SILENCE_MS = 40_000

class PasscodeRefused extends Error {}

/**
 * Talks to the app's HTTP API. State is followed live through the Server-Sent Events stream at /api/events,
 * which the app pushes to whenever anything changes (and a few times a second while cues play).
 */
export class PlayerApi {
	readonly #baseUrl: string
	readonly #passcode: string
	readonly #events: ApiEvents
	#abort: AbortController | null = null
	#retryTimer: ReturnType<typeof setTimeout> | null = null
	#retryDelay = 1000
	#stopped = false

	constructor(host: string, port: number, passcode: string, events: ApiEvents) {
		this.#baseUrl = `http://${host}:${port}`
		this.#passcode = passcode
		this.#events = events
	}

	#headers(extra: Record<string, string> = {}): Record<string, string> {
		// A header can only carry Latin-1; any other passcode goes in the address instead (see #url).
		return this.#passcode && LATIN1.test(this.#passcode) ? { ...extra, 'X-Passcode': this.#passcode } : extra
	}

	#url(path: string): string {
		const url = `${this.#baseUrl}/api/${path}`
		return this.#passcode && !LATIN1.test(this.#passcode) ? `${url}?code=${encodeURIComponent(this.#passcode)}` : url
	}

	start(): void {
		this.#stopped = false
		void this.#connect()
	}

	stop(): void {
		this.#stopped = true
		if (this.#retryTimer) clearTimeout(this.#retryTimer)
		this.#retryTimer = null
		this.#abort?.abort()
		this.#abort = null
	}

	/**
	 * Sends a command, given as path segments such as `['go']` or `['cue', '5', 'start']`. Each segment is encoded
	 * on its own, so a cue named `Act 1/Scene 2` stays one segment. Throws with the app's message if it can't be done.
	 */
	async command(path: string[], args: unknown[] = []): Promise<unknown> {
		const response = await fetch(this.#url(path.map(encodeURIComponent).join('/')), {
			method: 'POST',
			headers: this.#headers(args.length ? { 'Content-Type': 'application/json' } : {}),
			body: args.length ? JSON.stringify(args) : undefined,
			signal: AbortSignal.timeout(5_000),
		})
		let data: { ok?: boolean; value?: unknown; error?: string } = {}
		try {
			data = (await response.json()) as typeof data
		} catch {
			// no JSON body
		}
		if (!response.ok) throw new Error(data.error ?? `${response.status} ${response.statusText}`)
		return data.value
	}

	async #connect(): Promise<void> {
		if (this.#stopped) return
		const abort = new AbortController()
		this.#abort = abort
		// A connection that goes quiet without closing (a pulled cable, a sleeping laptop) is given up on.
		let silence: ReturnType<typeof setTimeout> | null = null
		const quiet = () => {
			if (silence) clearTimeout(silence)
			silence = setTimeout(() => abort.abort(new Silence()), SILENCE_MS)
		}
		try {
			const response = await fetch(this.#url('events'), {
				headers: this.#headers({ Accept: 'text/event-stream' }),
				signal: abort.signal,
			})
			if (response.status === 401) throw new PasscodeRefused()
			if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)

			this.#retryDelay = 1000
			this.#events.connected()
			quiet()

			const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
			let buffer = ''
			for (;;) {
				const { value, done } = await reader.read()
				if (done) break
				quiet()
				buffer += value.replace(/\r\n/g, '\n')
				let end: number
				while ((end = buffer.indexOf('\n\n')) >= 0) {
					const block = buffer.slice(0, end)
					buffer = buffer.slice(end + 2)
					const data = block
						.split('\n')
						.filter((line) => line.startsWith('data:'))
						.map((line) => line.slice(5).trimStart())
						.join('\n')
					if (data) this.#handleData(data)
				}
			}
			throw new Error('The app closed the connection')
		} catch (err) {
			if (silence) clearTimeout(silence)
			const silent = abort.signal.reason instanceof Silence
			// Always close this connection before another one is made.
			if (!abort.signal.aborted) abort.abort()
			if (this.#stopped) return
			if (err instanceof PasscodeRefused) {
				this.#events.refused()
				return
			}
			const reason = silent ? abort.signal.reason.message : describeError(err)
			log.debug(`Event stream ended: ${reason}`)
			this.#events.disconnected(reason)
			this.#retryTimer = setTimeout(() => void this.#connect(), this.#retryDelay)
			this.#retryDelay = Math.min(this.#retryDelay * 2, 5_000)
		}
	}

	#handleData(data: string): void {
		let state: PlayerState
		try {
			state = JSON.parse(data) as PlayerState
		} catch (err) {
			log.warn(`Ignoring malformed state from the app: ${describeError(err)}`)
			return
		}
		// The app sends an empty state while it's still starting up.
		if (!state || state.app !== 'audio-player' || !state.list) return
		try {
			this.#events.state(state)
		} catch (err) {
			log.warn(`Couldn't use the app's state: ${describeError(err)}`)
		}
	}
}

/** Whether an HTTP header can carry this text (Latin-1 only). */
const LATIN1 = { test: (text: string): boolean => [...text].every((ch) => ch.charCodeAt(0) < 256) }

/** The reason a connection that went quiet is closed. */
class Silence extends Error {
	constructor() {
		super('The app stopped answering')
	}
}

function describeError(err: unknown): string {
	if (err instanceof Error) {
		const cause = (err as Error & { cause?: { code?: string } }).cause
		if (cause?.code === 'ECONNREFUSED')
			return 'Connection refused (is the app running, with remote control on, and is the port right?)'
		if (cause?.code === 'ECONNRESET') return 'The app closed the connection'
		if (cause?.code === 'EHOSTUNREACH' || cause?.code === 'ENOTFOUND') return 'Host not found'
		if (cause?.code) return `${err.message} (${cause.code})`
		return err.message
	}
	return String(err)
}

/** Seconds as m:ss (or h:mm:ss). */
export function clock(sec: number | null | undefined): string {
	if (sec === null || sec === undefined || !Number.isFinite(sec)) return ''
	const s = Math.max(0, Math.floor(sec))
	const h = Math.floor(s / 3600)
	const m = Math.floor((s % 3600) / 60)
	const ss = String(s % 60).padStart(2, '0')
	return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
