import { promptKey } from './promptCatalog'
import { cancelSpeakSession, isActiveSpeakSession, nextSpeakSession } from './speakSession'

export interface RecordedVoice {
  slug: string
  label: string
}

interface Manifest {
  voices: RecordedVoice[]
  prompts: Record<string, string>
}

const BASE = `${import.meta.env.BASE_URL}voice/`
let manifestPromise: Promise<Manifest | null> | null = null
let currentAudio: HTMLAudioElement | null = null

/** Loads the list of pre-recorded voices; resolves to null when the demo ships without recordings. */
export function loadRecordedVoices(): Promise<Manifest | null> {
  manifestPromise ??= fetch(`${BASE}manifest.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : null))
    .catch(() => null)
  return manifestPromise
}

export async function hasRecording(text: string): Promise<boolean> {
  const manifest = await loadRecordedVoices()
  return Boolean(manifest?.prompts[promptKey(text)])
}

function stopAudio(): void {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.src = ''
    currentAudio = null
  }
}

export function cancelRecorded(): void {
  cancelSpeakSession()
  stopAudio()
}

/** Plays the pre-recorded clip for this exact prompt. No network calls to any speech API. */
export function speakRecorded(text: string, voiceSlug: string): Promise<void> {
  const sessionId = nextSpeakSession()
  stopAudio()
  return new Promise((resolve, reject) => {
    const audio = new Audio(`${BASE}${voiceSlug}/${promptKey(text)}.mp3`)
    currentAudio = audio
    audio.onended = () => {
      if (isActiveSpeakSession(sessionId)) resolve()
    }
    audio.onerror = () => {
      if (isActiveSpeakSession(sessionId)) reject(new Error('Recorded prompt could not be played'))
    }
    audio.play().catch((err: unknown) => {
      if (isActiveSpeakSession(sessionId)) reject(err instanceof Error ? err : new Error('Playback blocked'))
    })
  })
}
