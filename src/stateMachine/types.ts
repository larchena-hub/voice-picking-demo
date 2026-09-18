import type { PickTaskWithDetails } from '../mockData/types'

export type PickState =
  | 'READY'
  | 'GO_TO_LOCATION'
  | 'CONFIRM_LOCATION'
  | 'PICK_ITEM'
  | 'CONFIRM_QUANTITY'
  | 'TASK_COMPLETE'
  | 'ALL_TASKS_COMPLETE'
  | 'EXCEPTION'

export type PickAction =
  | { type: 'START_PICK' }
  | { type: 'ARRIVED_AT_LOCATION' }
  | { type: 'CONFIRM_LOCATION' }
  | { type: 'CONFIRM_PICK' }
  | { type: 'CONFIRM_QUANTITY'; quantity: number }
  | { type: 'NEXT_TASK' }
  | { type: 'ITEM_NOT_FOUND' }
  | { type: 'RESUME_FROM_EXCEPTION' }
  | { type: 'RESET_ORDER' }
  | { type: 'SKIP_TASK' }

export interface PickContext {
  orderId: string
  currentTask: PickTaskWithDetails | null
  exceptionMessage: string | null
  exceptionKind: 'missing' | 'quantity' | null
}

export interface PickMachineState {
  state: PickState
  context: PickContext
}

export interface StateMeta {
  label: string
  expectedInput: string
}
