import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { matchIntent } from '../src/stateMachine/intentMatcher'

test('speech transcripts with punctuation, filler and near-misses still match', () => {
  assert.deepEqual(matchIntent('READY', 'Begin.'), { type: 'START_PICK' })
  assert.deepEqual(matchIntent('GO_TO_LOCATION', "Okay, I'm here."), { type: 'ARRIVED_AT_LOCATION' })
  assert.deepEqual(matchIntent('CONFIRM_LOCATION', 'Confirm'), { type: 'CONFIRM_LOCATION' })
  assert.deepEqual(matchIntent('TASK_COMPLETE', 'Next, please'), { type: 'NEXT_TASK' })
  assert.deepEqual(matchIntent('CONFIRM_QUANTITY', 'to'), { type: 'CONFIRM_QUANTITY', quantity: 2 })
  assert.deepEqual(matchIntent('CONFIRM_QUANTITY', 'For.'), { type: 'CONFIRM_QUANTITY', quantity: 4 })
})

test('vague answers still never confirm a quantity or skip a step', () => {
  for (const said of ['yes', 'yeah', 'okay', 'sure', 'done']) assert.equal(matchIntent('CONFIRM_QUANTITY', said), null)
  assert.equal(matchIntent('READY', 'to'), null)
  assert.equal(matchIntent('PICK_ITEM', 'yes'), null)
})
