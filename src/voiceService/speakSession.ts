let currentSessionId = 0

export function nextSpeakSession(): number {
  currentSessionId += 1
  return currentSessionId
}

export function cancelSpeakSession(): void {
  currentSessionId += 1
}

export function isActiveSpeakSession(sessionId: number): boolean {
  return sessionId === currentSessionId
}
