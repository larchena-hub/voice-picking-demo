import { useEffect, useState } from 'react'
import { BROWSER_VOICE, cancelSpeaking, getVoiceProvider, speak, type VoiceChoice } from '../voiceService'

interface UseSpeakPromptOptions {
  prompt: string
  speakKey: string
  enabled?: boolean
  voice?: VoiceChoice
}

export function useSpeakPrompt({ prompt, speakKey, enabled = true, voice = BROWSER_VOICE }: UseSpeakPromptOptions) {
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [lastError, setLastError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled || !prompt.trim()) {
      return
    }

    let cancelled = false
    setIsSpeaking(true)
    setLastError(null)

    void speak(prompt, voice)
      .catch((error: unknown) => {
        if (cancelled) return
        const message =
          error instanceof Error ? error.message : 'Voice output failed'
        setLastError(message)
        console.error('TTS error:', error)
      })
      .finally(() => {
        if (!cancelled) {
          setIsSpeaking(false)
        }
      })

    return () => {
      cancelled = true
      cancelSpeaking()
      setIsSpeaking(false)
    }
  }, [speakKey, prompt, enabled, voice])

  useEffect(() => {
    if (!enabled) {
      cancelSpeaking()
      setIsSpeaking(false)
    }
  }, [enabled])

  return {
    isSpeaking,
    lastError,
    voiceProvider: getVoiceProvider(voice),
  }
}
