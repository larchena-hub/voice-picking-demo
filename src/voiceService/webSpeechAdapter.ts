import {
  cancelSpeakSession,
  isActiveSpeakSession,
  nextSpeakSession,
} from './speakSession'

function cleanupUtterance(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel()
  }
}

export function cancelWebSpeech(): void {
  cancelSpeakSession()
  cleanupUtterance()
}

export function speakWebSpeech(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      reject(new Error('Web Speech API is not available in this browser'))
      return
    }

    const sessionId = nextSpeakSession()
    cleanupUtterance()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.95
    utterance.pitch = 1

    utterance.onstart = () => {
      if (!isActiveSpeakSession(sessionId)) {
        window.speechSynthesis.cancel()
      }
    }

    utterance.onend = () => {
      if (!isActiveSpeakSession(sessionId)) {
        return
      }
      resolve()
    }

    utterance.onerror = (event) => {
      if (!isActiveSpeakSession(sessionId)) {
        return
      }
      reject(new Error(event.error ?? 'Speech synthesis failed'))
    }

    window.speechSynthesis.speak(utterance)
  })
}
