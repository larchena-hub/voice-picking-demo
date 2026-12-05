/**
 * On-device speech recognition (Vosk, compiled to WebAssembly) for browsers without a working Web Speech
 * service, such as Firefox, Opera and Brave. Audio never leaves the browser. The recognizer is limited to the
 * demo's command vocabulary, which keeps a small model accurate. The ~40 MB model downloads only the first
 * time someone turns on voice commands in one of those browsers.
 */
import type { KaldiRecognizer, Model } from 'vosk-browser'
import { cancelListenSession, isActiveListenSession, nextListenSession } from './listenSession'

const MODEL_URL = `${import.meta.env.BASE_URL}vosk/vosk-model-small-en-us-0.15.tar.gz`

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
/** Every phrase the intent matcher accepts; anything else is reported as "[unk]" and ignored. */
const GRAMMAR = [
  'begin', 'start', 'arrived', 'here', 'i am here', 'confirmed', 'confirm', 'picked', 'not found', 'missing',
  'next', 'retry', 'resume', 'try again', 'skip', 'reset', 'okay', 'please',
  ...NUMBER_WORDS, ...NUMBER_WORDS.map((n) => `picked ${n}`), '[unk]',
]

interface Engine {
  model: Model
  recognizer: KaldiRecognizer
  context: AudioContext
  stream: MediaStream
}

let enginePromise: Promise<Engine> | null = null
let pending: { sessionId: number; resolve: (text: string) => void; reject: (err: Error) => void } | null = null
let onStatus: ((status: string | null) => void) | null = null

/** Lets the UI show download progress for the first use. */
export function setLocalListenStatusListener(listener: ((status: string | null) => void) | null): void {
  onStatus = listener
}

async function startEngine(): Promise<Engine> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('audio-capture')
  const stream = await navigator.mediaDevices
    .getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } })
    .catch((err: unknown) => {
      throw new Error(err instanceof DOMException && err.name === 'NotAllowedError' ? 'not-allowed' : 'audio-capture')
    })
  onStatus?.('Loading on-device speech model (about 40 MB, first time only)…')
  const { createModel } = await import('vosk-browser')
  // The model loads inside a blob: worker, so it needs an absolute URL (a relative one resolves to the site root).
  const model = await createModel(new URL(MODEL_URL, document.baseURI).href, -1)
  onStatus?.(null)

  const context = new AudioContext()
  const recognizer = new model.KaldiRecognizer(context.sampleRate, JSON.stringify(GRAMMAR))
  recognizer.on('result', (message) => {
    const text = 'result' in message ? (message.result as { text?: string }).text?.replace(/\[unk\]/g, '').trim() : ''
    if (!text || !pending || !isActiveListenSession(pending.sessionId)) return
    const { resolve } = pending
    pending = null
    resolve(text)
  })

  const source = context.createMediaStreamSource(stream)
  // ScriptProcessor is deprecated but is what vosk-browser accepts and works in every target browser.
  const processor = context.createScriptProcessor(4096, 1, 1)
  processor.onaudioprocess = (event) => {
    // Only feed audio while a listen() call is waiting, so the demo's own spoken prompts are never heard.
    if (pending && isActiveListenSession(pending.sessionId)) recognizer.acceptWaveform(event.inputBuffer)
  }
  source.connect(processor)
  processor.connect(context.destination)
  return { model, recognizer, context, stream }
}

export function cancelLocalListen(): void {
  cancelListenSession()
  const waiting = pending
  pending = null
  waiting?.reject(new Error('Listening cancelled'))
}

export async function listenLocal(): Promise<string> {
  enginePromise ??= startEngine().catch((err: unknown) => {
    enginePromise = null
    onStatus?.(null)
    throw err
  })
  const sessionId = nextListenSession()
  const engine = await enginePromise
  if (engine.context.state === 'suspended') await engine.context.resume()
  if (!isActiveListenSession(sessionId)) throw new Error('Listening cancelled')
  return new Promise((resolve, reject) => {
    pending = { sessionId, resolve, reject }
  })
}

/** Releases the microphone when voice commands are switched off. */
export function stopLocalEngine(): void {
  cancelLocalListen()
  const current = enginePromise
  enginePromise = null
  void current?.then((engine) => {
    engine.stream.getTracks().forEach((t) => t.stop())
    void engine.context.close()
    engine.recognizer.remove()
    engine.model.terminate()
  }).catch(() => {})
}
