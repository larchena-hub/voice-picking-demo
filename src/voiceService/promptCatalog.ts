import { getAllOrders } from '../mockData'
import { createInitialMachineState, createInitialTaskStatuses, transition } from '../stateMachine/machine'
import { getPrompt } from '../stateMachine/prompts'
import type { PickAction, PickMachineState } from '../stateMachine/types'

/** Highest spoken quantity the intent matcher understands as a word ("twelve"). */
const MAX_RECORDED_QUANTITY = 12

/** Stable key for a prompt's text, shared by the recording script and the player (FNV-1a, 32-bit). */
export function promptKey(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * Every prompt the demo can speak, found by walking the real state machine through each practice order,
 * including every wrong quantity from 0 to 12 and every missing-item exception. Typed quantities above 12
 * are the only prompts not covered; those fall back to browser speech.
 */
export function collectAllPrompts(): string[] {
  const prompts = new Set<string>([
    getPrompt('READY', { orderId: '', currentTask: null, exceptionMessage: null, exceptionKind: null }),
    getPrompt('EXCEPTION', { orderId: '', currentTask: null, exceptionMessage: null, exceptionKind: null }),
  ])

  for (const order of getAllOrders()) {
    let machine: PickMachineState = createInitialMachineState(order.order_id)
    let statuses = createInitialTaskStatuses()
    const record = (m: PickMachineState) => prompts.add(getPrompt(m.state, m.context))
    const send = (action: PickAction) => {
      const result = transition(machine, action, statuses)
      machine = { state: result.state, context: result.context }
      statuses = result.taskStatuses
      record(machine)
    }
    const peek = (action: PickAction) => {
      const result = transition(machine, action, statuses)
      record({ state: result.state, context: result.context })
    }

    record(machine)
    for (let guard = 0; guard < 20 && machine.state !== 'ALL_TASKS_COMPLETE'; guard++) {
      const expected = machine.context.currentTask?.expected_quantity ?? 0
      send({ type: 'START_PICK' })
      send({ type: 'ARRIVED_AT_LOCATION' })
      send({ type: 'CONFIRM_LOCATION' })
      peek({ type: 'ITEM_NOT_FOUND' })
      send({ type: 'CONFIRM_PICK' })
      for (let q = 0; q <= MAX_RECORDED_QUANTITY; q++) {
        if (q !== expected) peek({ type: 'CONFIRM_QUANTITY', quantity: q })
      }
      send({ type: 'CONFIRM_QUANTITY', quantity: expected })
      send({ type: 'NEXT_TASK' })
    }
  }
  return [...prompts].filter((p) => p.trim()).sort()
}
