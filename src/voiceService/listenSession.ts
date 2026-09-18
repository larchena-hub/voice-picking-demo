let currentListenSessionId = 0

export function nextListenSession(): number {
  currentListenSessionId += 1
  return currentListenSessionId
}

export function cancelListenSession(): void {
  currentListenSessionId += 1
}

export function isActiveListenSession(sessionId: number): boolean {
  return sessionId === currentListenSessionId
}
