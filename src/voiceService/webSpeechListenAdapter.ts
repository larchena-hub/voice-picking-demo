import {
  cancelListenSession,
  isActiveListenSession,
  nextListenSession,
} from './listenSession'

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEvent) => void) | null
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

let activeRecognition: BrowserSpeechRecognition | null = null

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

function cleanupRecognition(): void {
  if (activeRecognition) {
    activeRecognition.onresult = null
    activeRecognition.onerror = null
    activeRecognition.onend = null
    activeRecognition.abort()
    activeRecognition = null
  }
}

export function cancelWebSpeechListen(): void {
  cancelListenSession()
  cleanupRecognition()
}

export function listenWebSpeech(): Promise<string> {
  return new Promise((resolve, reject) => {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor()
    if (!SpeechRecognitionCtor) {
      reject(
        new Error(
          'Speech recognition is not available. Use Chrome or Edge with a microphone.',
        ),
      )
      return
    }

    const sessionId = nextListenSession()
    cleanupRecognition()


    const recognition = new SpeechRecognitionCtor()
    activeRecognition = recognition
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-US'
    recognition.maxAlternatives = 1

    let settled = false

    const finish = (callback: () => void) => {
      if (settled || !isActiveListenSession(sessionId)) return
      settled = true
      if (activeRecognition === recognition) {
        activeRecognition.onresult = null
        activeRecognition.onerror = null
        activeRecognition.onend = null
        activeRecognition = null
      }
      callback()
    }

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      finish(() => {
        if (transcript) {
          resolve(transcript)
        } else {
          reject(new Error('no-speech'))
        }
      })
    }

    recognition.onerror = (event) => {
      finish(() => {
        if (event.error === 'aborted') {
          reject(new Error('Listening cancelled'))
          return
        }
        reject(new Error(event.error || 'Speech recognition failed'))
      })
    }

    recognition.onend = () => {
      finish(() => {
        reject(new Error('no-speech'))
      })
    }

    try {
      recognition.start()
    } catch (error) {
      settled = true
      cleanupRecognition()
      reject(error instanceof Error ? error : new Error('Could not start listening'))
    }
  })
}

