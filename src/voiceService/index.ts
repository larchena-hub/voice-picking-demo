import { speakWebSpeech, cancelWebSpeech } from './webSpeechAdapter'
import { listenWebSpeech, cancelWebSpeechListen } from './webSpeechListenAdapter'

export const speak = speakWebSpeech
export const listen = listenWebSpeech
export const cancelSpeaking = cancelWebSpeech
export const cancelListening = cancelWebSpeechListen
export function getVoiceProvider(): string { return 'browser speech' }
