import type { PickAction, PickState } from './types'

const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

// Speech recognition often hears a lone number word as a homophone; only used while asking for a quantity.
const SOUNDS_LIKE_NUMBER: Record<string, string> = { to: 'two', too: 'two', for: 'four', won: 'one', ate: 'eight' }
// Common ways speech recognition renders the expected command word.
const COMMAND_ALIASES: Record<string, string> = {
  confirm: 'confirmed', arrive: 'arrived', 'i have arrived': 'arrived', "i've arrived": 'arrived', "i'm here": 'here',
  'i am here': 'here', pick: 'picked', 'not here': 'not found', 'next task': 'next', 'try again': 'retry',
}

/** Lower-cases, drops punctuation and polite filler ("okay", "please") so "Okay, arrived." matches "arrived". */
function normalize(transcript: string): string {
  const text = transcript
    .toLowerCase()
    .replace(/[.,!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:ok|okay|um|uh)\s+/, '')
    .replace(/\s+please$/, '')
  return COMMAND_ALIASES[text] ?? text
}

/** Deliberately small vocabulary: an uncertain transcript never advances a task. */
export function matchIntent(state: PickState, transcript: string): PickAction | null {
  const text = normalize(transcript)
  const commands: Partial<Record<PickState, Record<string, PickAction>>> = {
    READY: { begin: { type: 'START_PICK' }, start: { type: 'START_PICK' } },
    GO_TO_LOCATION: { arrived: { type: 'ARRIVED_AT_LOCATION' }, here: { type: 'ARRIVED_AT_LOCATION' } },
    CONFIRM_LOCATION: { confirmed: { type: 'CONFIRM_LOCATION' }, 'not found': { type: 'ITEM_NOT_FOUND' } },
    PICK_ITEM: { picked: { type: 'CONFIRM_PICK' }, 'not found': { type: 'ITEM_NOT_FOUND' }, missing: { type: 'ITEM_NOT_FOUND' } },
    TASK_COMPLETE: { next: { type: 'NEXT_TASK' } },
    EXCEPTION: { retry: { type: 'RESUME_FROM_EXCEPTION' }, resume: { type: 'RESUME_FROM_EXCEPTION' }, skip: { type: 'SKIP_TASK' } },
    ALL_TASKS_COMPLETE: { reset: { type: 'RESET_ORDER' } },
  }
  if (state === 'CONFIRM_QUANTITY') {
    const raw = text.replace(/^(?:picked|quantity) /, '')
    const value = SOUNDS_LIKE_NUMBER[raw] ?? raw
    const quantity = /^\d+$/.test(value) ? Number(value) : NUMBERS.indexOf(value)
    return Number.isSafeInteger(quantity) && quantity >= 0 ? { type: 'CONFIRM_QUANTITY', quantity } : null
  }
  return commands[state]?.[text] ?? null
}

export function describeUnmatched(state: PickState): string {
  const hints: Record<PickState, string> = {
    READY: 'Say begin.', GO_TO_LOCATION: 'Say arrived.',
    CONFIRM_LOCATION: 'Say confirmed or not found.', PICK_ITEM: 'Say picked or not found.',
    CONFIRM_QUANTITY: 'Say a whole number, such as two. A yes/no answer does not confirm a quantity.',
    TASK_COMPLETE: 'Say next.', EXCEPTION: 'Say retry or skip.', ALL_TASKS_COMPLETE: 'Say reset.',
  }
  return hints[state]
}
