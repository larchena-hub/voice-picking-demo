import { speakWebSpeech, cancelWebSpeech } from './webSpeechAdapter'
import { listenWebSpeech, cancelWebSpeechListen } from './webSpeechListenAdapter'
import { cancelRecorded, hasRecording, speakRecorded } from './recordedVoiceAdapter'

export { loadRecordedVoices } from './recordedVoiceAdapter'
export type { RecordedVoice } from './recordedVoiceAdapter'

/** 'browser' uses Web Speech; any other value is a pre-recorded voice slug (falls back to browser speech). */
export type VoiceChoice = string
export const BROWSER_VOICE: VoiceChoice = 'browser'

export async function speak(text: string, voice: VoiceChoice = BROWSER_VOICE): Promise<void> {
  if (voice !== BROWSER_VOICE && (await hasRecording(text))) return speakRecorded(text, voice)
  return speakWebSpeech(text)
}
export const listen = listenWebSpeech
export function cancelSpeaking(): void {
  cancelRecorded()
  cancelWebSpeech()
}
export const cancelListening = cancelWebSpeechListen
export function getVoiceProvider(voice: VoiceChoice = BROWSER_VOICE): string {
  return voice === BROWSER_VOICE ? 'browser speech' : 'pre-recorded voice'
}
