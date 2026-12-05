import { useEffect, useState } from 'react'
import { getAllOrders, getTasksForOrder, enrichTask, formatLocationLabel } from './mockData'
import { useStateMachine, matchIntent, describeUnmatched } from './stateMachine'
import { useSpeakPrompt } from './hooks/useSpeakPrompt'
import { useVoiceInput } from './hooks/useVoiceInput'
import { BROWSER_VOICE, cancelListening, cancelSpeaking, getRecognitionEngine, loadRecordedVoices, setLocalListenStatusListener, stopLocalEngine, type RecordedVoice } from './voiceService'

function App() {
  const orders = getAllOrders()
  const machine = useStateMachine(orders[0].order_id)
  const [voiceOutput, setVoiceOutput] = useState(false)
  const [voiceInput, setVoiceInput] = useState(false)
  const [voices, setVoices] = useState<RecordedVoice[]>([])
  const [voice, setVoice] = useState(BROWSER_VOICE)
  const [engineStatus, setEngineStatus] = useState<string | null>(null)
  useEffect(() => {
    setLocalListenStatusListener(setEngineStatus)
    return () => setLocalListenStatusListener(null)
  }, [])
  useEffect(() => {
    if (!voiceInput) stopLocalEngine()
  }, [voiceInput])
  useEffect(() => {
    void loadRecordedVoices().then(m => {
      if (m?.voices.length) { setVoices(m.voices); setVoice(m.voices[0].slug) }
    })
  }, [])
  const [command, setCommand] = useState('')
  const [quantity, setQuantity] = useState('')
  const [feedback, setFeedback] = useState('')
  const task = machine.context.currentTask
  const tasks = getTasksForOrder(machine.orderId)
  const done = tasks.filter(t => machine.taskStatuses[t.task_id] === 'complete').length
  const skipped = tasks.filter(t => machine.taskStatuses[t.task_id] === 'exception').length
  const key = `${machine.orderId}:${machine.state}:${task?.task_id}:${machine.prompt}`
  const speech = useSpeakPrompt({ prompt: machine.prompt, speakKey: key, enabled: voiceOutput, voice })
  const recognition = useVoiceInput({
    enabled: voiceInput, isSpeaking: speech.isSpeaking, listenKey: key,
    state: machine.state, dispatch: machine.dispatch,
  })
  const applyCommand = (text: string) => {
    const action = matchIntent(machine.state, text)
    if (action) {
      setFeedback('')
      machine.dispatch(action)
    } else setFeedback(describeUnmatched(machine.state))
    setCommand('')
  }
  const selectOrder = (orderId: string) => {
    cancelListening()
    cancelSpeaking()
    machine.selectOrder(orderId)
    setQuantity('')
    setCommand('')
    setFeedback('')
  }
  const phase = machine.state === 'EXCEPTION' ? 'exception' : machine.state === 'ALL_TASKS_COMPLETE' ? 'complete' : 'active'

  return (
    <main>
      <header className="masthead">
        <div className="wordmark"><span className="mark" aria-hidden="true">◈</span> Voice picking <span className="edition">/ portfolio demo</span></div>
        <span className="tag">Fictional data only</span>
      </header>
      <section className="intro">
        <p className="eyebrow">SPEAK. CONFIRM. CONTINUE.</p>
        <h1>A small workflow,<br />a clear next step.</h1>
        <p>A hands-on demonstration of a typed state machine, speech commands, and recoverable picking exceptions.</p>
      </section>
      <div className="workspace">
        <aside>
          <p className="eyebrow">01 / CHOOSE A PRACTICE ORDER</p>
          <div className="orders">{orders.map((order, index) => (
            <button key={order.order_id} className={machine.orderId === order.order_id ? 'order selected' : 'order'} aria-pressed={machine.orderId === order.order_id} onClick={() => selectOrder(order.order_id)}>
              <span>Stationery set {index + 1}</span><small>{order.order_id} · 3 tasks</small>
            </button>
          ))}</div>
          <div className="voice-settings">
            <p className="eyebrow">VOICE CONTROLS</p>
            <label><input type="checkbox" checked={voiceOutput} onChange={e => setVoiceOutput(e.target.checked)} /> Read prompts aloud</label>
            {voices.length > 0 && (
              <label className="voice-select">Voice{' '}
                <select value={voice} onChange={e => setVoice(e.target.value)}>
                  {voices.map(v => <option key={v.slug} value={v.slug}>{v.label}</option>)}
                  <option value={BROWSER_VOICE}>Browser voice</option>
                </select>
              </label>
            )}
            <label><input type="checkbox" checked={voiceInput} onChange={e => setVoiceInput(e.target.checked)} /> Listen for commands</label>
            <p className="note">Voice is optional. Studio voices are clips recorded ahead of time with ElevenLabs, so no speech API is called while you use the demo. Voice commands use your browser’s speech service in Chrome, Edge and Safari (which may send audio to its provider), and an on-device model everywhere else. Buttons and typed commands work without a microphone.</p>
            <p className="voice-status" role="status">{speech.isSpeaking ? '● Speaking…' : recognition.isListening ? '● Listening…' : voiceInput ? 'Voice input enabled' : 'Microphone off'}</p>
            {speech.lastError && <p className="error" role="alert">{speech.lastError}</p>}
            {recognition.listenHint && <p className="note" role="status">{recognition.listenHint}</p>}
            {voiceInput && recognition.lastTranscript && <p className="note">Heard: “{recognition.lastTranscript}”</p>}
            {voiceInput && engineStatus && <p className="note" role="status">{engineStatus}</p>}
            {voiceInput && <p className="note">Voice input is experimental and may not always pick up what you say, depending on your browser and microphone. If nothing happens, check microphone access, say the single command word clearly, or use the buttons.</p>}
            {voiceInput && <p className="note">Recognition: {getRecognitionEngine() === 'on-device' ? 'on-device (audio stays in your browser)' : 'your browser’s speech service'}</p>}
          </div>
          <p className="note">Orders run in memory. Selecting an order or reloading starts fresh. No account, API key, or server is required.</p>
        </aside>
        <section className="work-card" aria-label="Picking workflow">
          <div className="card-heading"><p className="eyebrow">02 / FOLLOW THE PROMPT</p><span className={`status ${phase}`}>{machine.stateMeta.label}</span></div>
          <div className="progress-label"><span>{machine.orderId}</span><span>{done} completed · {skipped} skipped · {tasks.length} total</span></div>
          <progress max={tasks.length} value={done + skipped} aria-label="Resolved tasks" />
          <div className="prompt" aria-live="polite"><h2>{machine.prompt}</h2><p>Say or type <strong>{machine.stateMeta.expectedInput}</strong></p></div>
          {task && machine.state !== 'ALL_TASKS_COMPLETE' && <dl className="details">
            <div><dt>Location</dt><dd>{formatLocationLabel(task.location)}</dd></div>
            <div><dt>Item</dt><dd>{task.item.description}</dd></div>
            <div><dt>Requested</dt><dd>{task.expected_quantity} units</dd></div>
          </dl>}
          <div className="actions">
            {machine.state === 'CONFIRM_QUANTITY' ? <form onSubmit={e => {
              e.preventDefault()
              if (!/^\d+$/.test(quantity) || !Number.isSafeInteger(Number(quantity))) { setFeedback('Enter a whole number of units.'); return }
              machine.dispatch({ type: 'CONFIRM_QUANTITY', quantity: Number(quantity) }); setQuantity(''); setFeedback('')
            }}>
              <label htmlFor="quantity">Quantity picked</label>
              <div className="input-row"><input id="quantity" type="number" min="0" step="1" required value={quantity} onChange={e => setQuantity(e.target.value)} /><button className="primary" type="submit">Confirm quantity</button></div>
            </form> : <button className="primary" onClick={() => { setFeedback(''); machine.dispatchPrimary() }}>{machine.primaryActionLabel}</button>}
            {(machine.state === 'PICK_ITEM' || machine.state === 'CONFIRM_LOCATION') && <button className="secondary" onClick={() => { setFeedback(''); machine.dispatch({ type: 'ITEM_NOT_FOUND' }) }}>Item not found</button>}
            {machine.state === 'EXCEPTION' && <button className="secondary" onClick={() => { setFeedback(''); machine.dispatch({ type: 'SKIP_TASK' }) }}>Skip and mark unresolved</button>}
          </div>
          <form className="command" onSubmit={e => { e.preventDefault(); applyCommand(command) }}>
            <label htmlFor="command">Try a typed voice command</label>
            <div className="input-row"><input id="command" autoComplete="off" placeholder={machine.stateMeta.expectedInput} value={command} onChange={e => setCommand(e.target.value)} /><button type="submit" className="secondary">Send command</button></div>
          </form>
          {feedback && <p className="error" role="alert">{feedback}</p>}
          <div className="task-list"><p className="eyebrow">PRACTICE CHECKLIST</p><ol>{tasks.map(t => <li key={t.task_id}><span>{enrichTask(t)?.item.description}</span><span className="task-state">{machine.taskStatuses[t.task_id] === 'exception' ? 'skipped — unresolved' : machine.taskStatuses[t.task_id].replace('_', ' ')}</span></li>)}</ol></div>
        </section>
      </div>
      <footer><span>React + TypeScript · Finite state machine · Browser speech</span><span>Educational portfolio adaptation · No live operations</span></footer>
    </main>
  )
}

export default App
