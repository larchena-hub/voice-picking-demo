import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { collectAllPrompts, promptKey } from '../src/voiceService/promptCatalog'

test('prompt catalog covers every spoken step, exception and finish', () => {
  const prompts = collectAllPrompts()
  for (const expected of [
    'Ready for the next pick. Say begin to start.',
    'Go to Aisle Coral, Bin 1. Say arrived when you are there.',
    'Pick 3 of the lilac eraser. Say picked, or not found.',
    'Quantity mismatch. Expected 2, heard 12. Say retry to enter the quantity again.',
    'Item not found at Teal-2. Say retry to try again, or skip to leave this demo task unresolved.',
    'Practice order finished. Review completed and skipped tasks below, or select another order.',
  ]) assert.ok(prompts.includes(expected), expected)
  assert.equal(new Set(prompts.map(promptKey)).size, prompts.length, 'prompt keys are unique')
})
