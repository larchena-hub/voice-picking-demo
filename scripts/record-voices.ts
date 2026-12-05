/**
 * One-time recording of every demo prompt with ElevenLabs, so the live demo never calls the API.
 *
 *   ELEVENLABS_API_KEY=... npx tsx scripts/record-voices.ts
 *
 * Writes public/voice/<voice>/<promptKey>.mp3 and public/voice/manifest.json. Existing clips are kept,
 * so re-running only records prompts that changed or are new.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { collectAllPrompts, promptKey } from '../src/voiceService/promptCatalog'

const VOICES = [
  { slug: 'voice-a', label: 'Studio voice: Sarah', voiceId: process.env.VOICE_A_ID ?? 'EXAVITQu4vr4xnSDxMaL' },
  { slug: 'voice-b', label: 'Studio voice: Brian', voiceId: process.env.VOICE_B_ID ?? 'nPczCjzI2devNBz1zQrb' },
]
const MODEL_ID = 'eleven_flash_v2_5'
const OUT_DIR = join(import.meta.dirname, '..', 'public', 'voice')

const apiKey = process.env.ELEVENLABS_API_KEY
if (!apiKey) throw new Error('Set ELEVENLABS_API_KEY')
for (const v of VOICES) if (!v.voiceId) throw new Error(`Set the voice id for ${v.slug}`)

const prompts = collectAllPrompts()
let recorded = 0

for (const voice of VOICES) {
  const dir = join(OUT_DIR, voice.slug)
  mkdirSync(dir, { recursive: true })
  for (const text of prompts) {
    const file = join(dir, `${promptKey(text)}.mp3`)
    if (existsSync(file)) continue
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice.voiceId}?output_format=mp3_44100_64`,
      {
        method: 'POST',
        headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: MODEL_ID }),
      },
    )
    if (!res.ok) throw new Error(`${voice.slug}: ${res.status} ${await res.text()}`)
    writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    recorded++
    console.log(`${voice.slug}  ${promptKey(text)}  ${text}`)
  }
}

writeFileSync(
  join(OUT_DIR, 'manifest.json'),
  JSON.stringify(
    {
      model: MODEL_ID,
      voices: VOICES.map(({ slug, label }) => ({ slug, label })),
      prompts: Object.fromEntries(prompts.map((p) => [promptKey(p), p])),
    },
    null,
    2,
  ) + '\n',
)
console.log(`Recorded ${recorded} new clip(s); ${prompts.length} prompts x ${VOICES.length} voices in manifest.`)
