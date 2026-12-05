import { speakWebSpeech, cancelWebSpeech } from './webSpeechAdapter'
import { listenWebSpeech, cancelWebSpeechListen } from './webSpeechListenAdapter'
import { cancelRecorded, hasRecording, speakRecorded } from './recordedVoiceAdapter'
import { cancelLocalListen, listenLocal } from './localListenAdapter'

export { loadRecordedVoices } from './recordedVoiceAdapter'
export type { RecordedVoice } from './recordedVoiceAdapter'

/** 'browser' uses Web Speech; any other value is a pre-recorded voice slug (falls back to browser speech). */
export type VoiceChoice = string
export const BROWSER_VOICE: VoiceChoice = 'browser'

export async function speak(text: string, voice: VoiceChoice = BROWSER_VOICE): Promise<void> {
  if (voice !== BROWSER_VOICE && (await hasRecording(text))) return speakRecorded(text, voice)
  return speakWebSpeech(text)
}
// Browsers whose built-in recognition has no working speech service behind it.
function nativeRecognitionUsable(): boolean {
  if (typeof window === 'undefined') return false
  if (!(window.SpeechRecognition ?? window.webkitSpeechRecognition)) return false
  const nav = navigator as Navigator & { brave?: unknown }
  return !(/\bOPR\/|Opera|Vivaldi|YaBrowser/.test(nav.userAgent) || nav.brave)
}
const SERVICE_FAILURES = new Set(['network', 'service-not-allowed', 'language-not-supported'])
let useLocalRecognition: boolean | null = null

/** Browser speech service where it works (Chrome, Edge, Safari); on-device recognition everywhere else. */
export async function listen(): Promise<string> {
  useLocalRecognition ??= !nativeRecognitionUsable()
  if (useLocalRecognition) return listenLocal()
  try {
    return await listenWebSpeech()
  } catch (err) {
    if (err instanceof Error && SERVICE_FAILURES.has(err.message)) {
      useLocalRecognition = true
      return listenLocal()
    }
    throw err
  }
}
export function getRecognitionEngine(): 'browser' | 'on-device' {
  useLocalRecognition ??= !nativeRecognitionUsable()
  return useLocalRecognition ? 'on-device' : 'browser'
}
export { setLocalListenStatusListener, stopLocalEngine } from './localListenAdapter'
export function cancelSpeaking(): void {
  cancelRecorded()
  cancelWebSpeech()
}
export function cancelListening(): void {
  cancelWebSpeechListen()
  cancelLocalListen()
}
export function getVoiceProvider(voice: VoiceChoice = BROWSER_VOICE): string {
  return voice === BROWSER_VOICE ? 'browser speech' : 'pre-recorded voice'
}
