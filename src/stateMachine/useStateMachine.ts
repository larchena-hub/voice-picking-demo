import { useCallback, useMemo, useReducer } from 'react'
import type { PickTaskStatus } from '../mockData/types'
import {
  createInitialMachineState,
  createInitialTaskStatuses,
  getPrimaryAction,
  transition,
} from './machine'
import { getPrompt, getPrimaryActionLabel, getStateMeta } from './prompts'
import type { PickAction, PickMachineState } from './types'

interface SessionState {
  orderId: string
  machine: PickMachineState
  taskStatuses: Record<string, PickTaskStatus>
}

type SessionAction =
  | PickAction
  | { type: 'SELECT_ORDER'; orderId: string }

function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  if (action.type === 'SELECT_ORDER') {
    return {
      orderId: action.orderId,
      machine: createInitialMachineState(action.orderId),
      taskStatuses: createInitialTaskStatuses(),
    }
  }

  const result = transition(state.machine, action, state.taskStatuses)
  return {
    ...state,
    machine: { state: result.state, context: result.context },
    taskStatuses: result.taskStatuses,
  }
}

export function useStateMachine(initialOrderId: string) {
  const [session, dispatch] = useReducer(sessionReducer, initialOrderId, (orderId) => ({
    orderId,
    machine: createInitialMachineState(orderId),
    taskStatuses: createInitialTaskStatuses(),
  }))

  const { orderId, machine, taskStatuses } = session

  const send = useCallback((action: PickAction) => {
    dispatch(action)
  }, [])

  const selectOrder = useCallback((nextOrderId: string) => {
    dispatch({ type: 'SELECT_ORDER', orderId: nextOrderId })
  }, [])

  const prompt = useMemo(
    () => getPrompt(machine.state, machine.context),
    [machine.state, machine.context],
  )

  const stateMeta = useMemo(() => getStateMeta(machine.state), [machine.state])

  const primaryActionLabel = useMemo(
    () => getPrimaryActionLabel(machine.state),
    [machine.state],
  )

  const dispatchPrimary = useCallback(() => {
    const action = getPrimaryAction(machine.state)
    if (action) dispatch(action)
  }, [machine.state])

  return {
    orderId,
    state: machine.state,
    context: machine.context,
    taskStatuses,
    prompt,
    stateMeta,
    primaryActionLabel,
    dispatch: send,
    dispatchPrimary,
    selectOrder,
  }
}
