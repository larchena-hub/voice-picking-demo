import { formatLocationLabel } from '../mockData'
import type { PickContext, PickState, StateMeta } from './types'

export function getPrompt(state: PickState, context: PickContext): string {
  const task = context.currentTask
  if (state === 'ALL_TASKS_COMPLETE') return 'Practice order finished. Review completed and skipped tasks below, or select another order.'
  if (state === 'EXCEPTION') return context.exceptionMessage ?? 'Say retry or skip.'
  if (!task) return 'Select a practice order.'
  switch (state) {
    case 'READY': return 'Ready for the next pick. Say begin to start.'
    case 'GO_TO_LOCATION': return `Go to ${formatLocationLabel(task.location)}. Say arrived when you are there.`
    case 'CONFIRM_LOCATION': return `Confirm ${formatLocationLabel(task.location)}. Say confirmed.`
    case 'PICK_ITEM': return `Pick ${task.expected_quantity} of the ${task.item.description}. Say picked, or not found.`
    case 'CONFIRM_QUANTITY': return `How many did you pick? Say the number. The requested quantity is ${task.expected_quantity}.`
    case 'TASK_COMPLETE': return `${task.item.description} complete. Say next for the next task.`
  }
}

export function getStateMeta(state: PickState): StateMeta {
  const meta: Record<PickState, StateMeta> = {
    READY: { label: 'Ready', expectedInput: 'begin' },
    GO_TO_LOCATION: { label: 'Go to location', expectedInput: 'arrived' },
    CONFIRM_LOCATION: { label: 'Confirm location', expectedInput: 'confirmed' },
    PICK_ITEM: { label: 'Pick item', expectedInput: 'picked / not found' },
    CONFIRM_QUANTITY: { label: 'Confirm quantity', expectedInput: 'a whole number, e.g. two' },
    TASK_COMPLETE: { label: 'Task complete', expectedInput: 'next' },
    EXCEPTION: { label: 'Needs attention', expectedInput: 'retry / skip' },
    ALL_TASKS_COMPLETE: { label: 'Practice complete', expectedInput: 'reset' },
  }
  return meta[state]
}

export function getPrimaryActionLabel(state: PickState): string {
  const labels: Record<PickState, string> = {
    READY: 'Begin next pick', GO_TO_LOCATION: 'Arrived at location', CONFIRM_LOCATION: 'Confirm location',
    PICK_ITEM: 'Item picked', CONFIRM_QUANTITY: 'Confirm quantity', TASK_COMPLETE: 'Next task',
    EXCEPTION: 'Retry this task', ALL_TASKS_COMPLETE: 'Restart practice',
  }
  return labels[state]
}
