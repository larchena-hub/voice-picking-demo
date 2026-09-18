import { enrichTask } from '../mockData'
import type { PickTask, PickTaskStatus } from '../mockData/types'
import pickTasksData from '../mockData/pickTasks.json'
import type { PickAction, PickContext, PickMachineState, PickState } from './types'

const allTasks = pickTasksData as PickTask[]

export function createInitialTaskStatuses(): Record<string, PickTaskStatus> {
  return Object.fromEntries(allTasks.map((task) => [task.task_id, task.status]))
}

export function findNextPendingTask(
  orderId: string,
  taskStatuses: Record<string, PickTaskStatus>,
): PickTask | undefined {
  return allTasks.find(
    (task) => task.order_id === orderId && taskStatuses[task.task_id] === 'pending',
  )
}

export function createInitialContext(
  orderId: string,
  taskStatuses: Record<string, PickTaskStatus>,
): PickContext {
  const nextTask = findNextPendingTask(orderId, taskStatuses)
  return {
    orderId,
    currentTask: nextTask ? enrichTask(nextTask) ?? null : null,
    exceptionMessage: null,
    exceptionKind: null,
  }
}

export function createInitialMachineState(orderId: string): PickMachineState {
  const taskStatuses = createInitialTaskStatuses()
  const context = createInitialContext(orderId, taskStatuses)
  const state: PickState = context.currentTask ? 'READY' : 'ALL_TASKS_COMPLETE'

  return { state, context }
}

interface TransitionResult {
  state: PickState
  context: PickContext
  taskStatuses: Record<string, PickTaskStatus>
}

export function transition(
  machine: PickMachineState,
  action: PickAction,
  taskStatuses: Record<string, PickTaskStatus>,
): TransitionResult {
  const { state, context } = machine
  const task = context.currentTask

  switch (action.type) {
    case 'RESET_ORDER': {
      const resetStatuses = createInitialTaskStatuses()
      const resetContext = createInitialContext(context.orderId, resetStatuses)
      return {
        state: resetContext.currentTask ? 'READY' : 'ALL_TASKS_COMPLETE',
        context: resetContext,
        taskStatuses: resetStatuses,
      }
    }

    case 'START_PICK': {
      if (state !== 'READY') return { state, context, taskStatuses }
      if (!task) {
        return { state: 'ALL_TASKS_COMPLETE', context, taskStatuses }
      }
      return {
        state: 'GO_TO_LOCATION',
        context,
        taskStatuses: { ...taskStatuses, [task.task_id]: 'in_progress' },
      }
    }

    case 'ARRIVED_AT_LOCATION':
      if (state !== 'GO_TO_LOCATION') return { state, context, taskStatuses }
      return { state: 'CONFIRM_LOCATION', context, taskStatuses }

    case 'CONFIRM_LOCATION':
      if (state !== 'CONFIRM_LOCATION') return { state, context, taskStatuses }
      return { state: 'PICK_ITEM', context, taskStatuses }

    case 'CONFIRM_PICK':
      if (state !== 'PICK_ITEM') return { state, context, taskStatuses }
      return { state: 'CONFIRM_QUANTITY', context, taskStatuses }

    case 'ITEM_NOT_FOUND':
      if (state !== 'PICK_ITEM' && state !== 'CONFIRM_LOCATION') {
        return { state, context, taskStatuses }
      }
      if (!task) return { state, context, taskStatuses }
      return {
        state: 'EXCEPTION',
        context: {
          ...context,
          exceptionKind: 'missing',
          exceptionMessage: `Item not found at ${task.location.aisle}-${task.location.bin}. Say retry to try again, or skip to leave this demo task unresolved.`,
        },
        taskStatuses,
      }

    case 'CONFIRM_QUANTITY': {
      if (state !== 'CONFIRM_QUANTITY' || !task) {
        return { state, context, taskStatuses }
      }
      if (action.quantity !== task.expected_quantity) {
        return {
          state: 'EXCEPTION',
          context: {
            ...context,
            exceptionKind: 'quantity',
            exceptionMessage: `Quantity mismatch. Expected ${task.expected_quantity}, heard ${action.quantity}. Say retry to enter the quantity again.`,
          },
          taskStatuses,
        }
      }
      return {
        state: 'TASK_COMPLETE',
        context,
        taskStatuses: { ...taskStatuses, [task.task_id]: 'complete' },
      }
    }

    case 'NEXT_TASK': {
      if (state !== 'TASK_COMPLETE') return { state, context, taskStatuses }
      const nextTask = findNextPendingTask(context.orderId, taskStatuses)
      const nextContext: PickContext = {
        orderId: context.orderId,
        currentTask: nextTask ? enrichTask(nextTask) ?? null : null,
        exceptionMessage: null,
    exceptionKind: null,
      }
      return {
        state: nextContext.currentTask ? 'READY' : 'ALL_TASKS_COMPLETE',
        context: nextContext,
        taskStatuses,
      }
    }

    case 'RESUME_FROM_EXCEPTION': {
      if (state !== 'EXCEPTION' || !task) return { state, context, taskStatuses }
      return {
        state: context.exceptionKind === 'quantity' ? 'CONFIRM_QUANTITY' : 'PICK_ITEM',
        context: { ...context, exceptionMessage: null, exceptionKind: null },
        taskStatuses: { ...taskStatuses, [task.task_id]: 'in_progress' },
      }
    }

    case 'SKIP_TASK': {
      if (state !== 'EXCEPTION' || !task) return { state, context, taskStatuses }
      const statuses = { ...taskStatuses, [task.task_id]: 'exception' as const }
      const nextTask = findNextPendingTask(context.orderId, statuses)
      return {
        state: nextTask ? 'READY' : 'ALL_TASKS_COMPLETE',
        context: {
          orderId: context.orderId,
          currentTask: nextTask ? enrichTask(nextTask) ?? null : null,
          exceptionMessage: null,
          exceptionKind: null,
        },
        taskStatuses: statuses,
      }
    }

    default:
      return { state, context, taskStatuses }
  }
}

export function getPrimaryAction(state: PickState): PickAction | null {
  switch (state) {
    case 'READY':
      return { type: 'START_PICK' }
    case 'GO_TO_LOCATION':
      return { type: 'ARRIVED_AT_LOCATION' }
    case 'CONFIRM_LOCATION':
      return { type: 'CONFIRM_LOCATION' }
    case 'PICK_ITEM':
      return { type: 'CONFIRM_PICK' }
    case 'TASK_COMPLETE':
      return { type: 'NEXT_TASK' }
    case 'ALL_TASKS_COMPLETE':
      return { type: 'RESET_ORDER' }
    case 'EXCEPTION':
      return { type: 'RESUME_FROM_EXCEPTION' }
    case 'CONFIRM_QUANTITY':
      return null
  }
}
