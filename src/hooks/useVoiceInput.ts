import { useEffect, useRef, useState } from 'react'
import { describeUnmatched, matchIntent } from '../stateMachine/intentMatcher'
import type { PickAction, PickState } from '../stateMachine/types'
import { cancelListening, listen } from '../voiceService'

const POST_SPEAK_DELAY_MS = 600
const RETRY_DELAY_MS = 2000
const NO_MATCH_DELAY_MS = 400

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function isPermissionError(message: string): boolean {
  return message.includes('not-allowed') || message.includes('service-not-allowed') || message.includes('not available')
}

function formatListenError(message: string): string {
  switch (message) {
    case 'network':
      return 'Speech recognition is not available here. Some browsers (Opera, Brave, Firefox, Safari) do not provide it, or you may be offline. Try Chrome or Edge, or use the buttons.'
    case 'no-speech':
      return 'No speech detected. Retrying…'
    case 'audio-capture':
      return 'Could not access microphone. Check that a mic is connected. Retrying…'
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Allow mic access for this site in your browser.'
    default:
      return message.includes('not available') ? message : `${message}. Retrying…`
  }
}

interface UseVoiceInputOptions {
  enabled: boolean
  isSpeaking: boolean
  listenKey: string
  state: PickState
  dispatch: (action: PickAction) => void
}

export function useVoiceInput({
  enabled,
  isSpeaking,
  listenKey,
  state,
  dispatch,
}: UseVoiceInputOptions) {
  const [isListening, setIsListening] = useState(false)
  const [isRetrying, setIsRetrying] = useState(false)
  const [lastTranscript, setLastTranscript] = useState<string | null>(null)
  const [listenHint, setListenHint] = useState<string | null>(null)
  const dispatchRef = useRef(dispatch)
  dispatchRef.current = dispatch

  useEffect(() => {
    if (!enabled || isSpeaking) {
      cancelListening()
      setIsListening(false)
      setIsRetrying(false)
      return
    }

    let cancelled = false

    async function runListenCycle() {
      await delay(POST_SPEAK_DELAY_MS)
      if (cancelled) return

      while (!cancelled) {
        setListenHint(null)
        setIsRetrying(false)
        setIsListening(true)

        try {
          const transcript = await listen()
          if (cancelled) return

          setLastTranscript(transcript)
          const action = matchIntent(state, transcript)

          if (action) {
            setIsListening(false)
            dispatchRef.current(action)
            return
          }

          setListenHint(`Heard "${transcript}". ${describeUnmatched(state)}`)
          setIsListening(false)
          await delay(NO_MATCH_DELAY_MS)
          if (cancelled) return
          continue
        } catch (error) {
          if (cancelled) return

          const message =
            error instanceof Error ? error.message : 'Could not listen'

          if (message === 'Listening cancelled') {
            return
          }

          setIsListening(false)

          if (isPermissionError(message) || message === 'network' || message === 'audio-capture') {
            setListenHint(formatListenError(message))
            return
          }

          setIsRetrying(true)
          setListenHint(formatListenError(message))
          await delay(RETRY_DELAY_MS)
          if (cancelled) return
          continue
        }
      }
    }

    void runListenCycle()

    return () => {
      cancelled = true
      cancelListening()
      setIsListening(false)
      setIsRetrying(false)
    }
  }, [enabled, isSpeaking, listenKey, state])

  return {
    isListening,
    isRetrying,
    lastTranscript,
    listenHint,
  }
}
