import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { createInitialMachineState, createInitialTaskStatuses, transition } from '../src/stateMachine/machine'
import { matchIntent } from '../src/stateMachine/intentMatcher'
import { getAllOrders, getTasksForOrder, enrichTask } from '../src/mockData'
import type { PickAction } from '../src/stateMachine/types'

function session(orderId = 'PRACTICE-1') {
  let machine = createInitialMachineState(orderId)
  let statuses = createInitialTaskStatuses()
  return {
    get state() { return machine }, get statuses() { return statuses },
    send(action: PickAction) {
      const result = transition(machine, action, statuses)
      machine = { state: result.state, context: result.context }; statuses = result.taskStatuses
    },
    say(text: string) {
      const action = matchIntent(machine.state, text)
      if (action) this.send(action)
    },
  }
}
function toQuantity(s: ReturnType<typeof session>) {
  for (const text of ['begin', 'arrived', 'confirmed', 'picked']) s.say(text)
  assert.equal(s.state.state, 'CONFIRM_QUANTITY')
}
for (const order of getAllOrders()) test(`${order.order_id}: every fixture resolves and every task completes`, () => {
  const s = session(order.order_id)
  for (const task of getTasksForOrder(order.order_id)) {
    assert.ok(enrichTask(task)); toQuantity(s)
    s.say(String(task.expected_quantity)); assert.equal(s.state.state, 'TASK_COMPLETE'); s.say('next')
  }
  assert.equal(s.state.state, 'ALL_TASKS_COMPLETE')
  for (const task of getTasksForOrder(order.order_id)) assert.equal(s.statuses[task.task_id], 'complete')
})
test('wrong quantity retries the same task, without falsely completing or jumping ahead', () => {
  const s = session(); toQuantity(s); const id = s.state.context.currentTask!.task_id
  s.say('nine'); assert.equal(s.state.state, 'EXCEPTION'); assert.equal(s.statuses[id], 'in_progress')
  s.say('retry'); assert.equal(s.state.state, 'CONFIRM_QUANTITY'); assert.equal(s.state.context.currentTask!.task_id, id)
  s.say('two'); assert.equal(s.statuses[id], 'complete')
})
test('missing item can retry or be explicitly skipped as unresolved', () => {
  const s = session(); s.say('begin'); s.say('arrived'); s.say('confirmed'); const id = s.state.context.currentTask!.task_id
  s.say('not found'); s.say('retry'); assert.equal(s.state.state, 'PICK_ITEM'); assert.equal(s.state.context.currentTask!.task_id, id)
  s.say('not found'); s.say('skip'); assert.equal(s.statuses[id], 'exception'); assert.equal(s.state.state, 'READY'); assert.notEqual(s.state.context.currentTask!.task_id,id)
})
test('skipping the last task finishes with an unresolved status', () => {
  const s = session()
  for (let i=0;i<3;i++) { s.say('begin'); s.say('arrived'); s.say('not found'); s.say('skip') }
  assert.equal(s.state.state,'ALL_TASKS_COMPLETE')
  assert.equal(getTasksForOrder('PRACTICE-1').filter(t=>s.statuses[t.task_id]==='exception').length,3)
})
test('invalid state transitions do nothing and do not mutate inputs', () => {
  const machine = createInitialMachineState('PRACTICE-1'); const statuses = createInitialTaskStatuses()
  const before = JSON.stringify({machine,statuses})
  const result = transition(machine,{type:'CONFIRM_QUANTITY',quantity:2},statuses)
  assert.equal(result.state,'READY'); assert.equal(JSON.stringify({machine,statuses}),before)
  transition(machine,{type:'START_PICK'},statuses); assert.equal(JSON.stringify({machine,statuses}),before)
})
test('speech parser rejects negated commands, partial matches, missing numbers, fractions and negatives', () => {
  for(const text of ['not picked','unpicked','not done','no']) assert.equal(matchIntent('PICK_ITEM',text),null)
  for(const text of ['yes','two three','-2','2.5','none','9007199254740992']) assert.equal(matchIntent('CONFIRM_QUANTITY',text),null)
  assert.deepEqual(matchIntent('CONFIRM_QUANTITY','picked two.'),{type:'CONFIRM_QUANTITY',quantity:2})
  assert.deepEqual(matchIntent('CONFIRM_QUANTITY','zero'),{type:'CONFIRM_QUANTITY',quantity:0})
})
test('reset restores the practice order without carrying prior completion', () => {
  const s=session();toQuantity(s);s.say('two');s.send({type:'RESET_ORDER'})
  assert.equal(s.state.state,'READY');assert.equal(s.statuses[s.state.context.currentTask!.task_id],'pending')
})
