import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Activity, ArrowRight, Ban, Check, CirclePause, CirclePlay, Download, KeyRound, LoaderCircle, Pause, Play, Plus, Radio, RotateCcw, ShieldAlert, Sparkles, TimerReset, Waves } from 'lucide-react'
import ActivityLog from '../components/ActivityLog.jsx'
import AlertBanner from '../components/AlertBanner.jsx'
import StatusIndicator from '../components/StatusIndicator.jsx'
import { adminApiConfigured, api } from '../services/api.js'

const safetySteps = [
	['Spot suspicious activity', 'Scam text, bad link or hidden admin-route probe.', 'SIGNAL CHECK'],
	['Move into a fake room', 'Isolated sample-data copy; zero real records.', 'ROOM COPY'],
	['Keep the sender talking', 'A slow, confused helper extracts numbers, links and sample payment IDs.', 'SIMULATED HELPER'],
	['Plant unique tracking tags', 'Session-scoped canary tags on sample files and test keys.', 'SESSION CANARY'],
	['Save and link the clues', 'Record and review linked evidence in the event store.', 'SQLITE EVENT STORE'],
	['Freeze with one stop button', 'SERIALIZABLE halt across helpers with a downloadable review report.', 'SERIALIZABLE HALT'],
]
export default function LiveMonitoring({ mode = 'console', session, simulation, updateSimulation, recordAudit, setNotice }) {
	if (mode === 'safety') return <SafetyLoop />
	if (mode === 'decoys') return <DecoyRooms role={session.role} setNotice={setNotice} recordAudit={recordAudit} />
	return <CommandConsole role={session.role} simulation={simulation} updateSimulation={updateSimulation} recordAudit={recordAudit} setNotice={setNotice} />
}

function SafetyLoop() {
	const stepTargets = ['/records?severity=HIGH', '/decoys?room=R-204', '/decoys?room=R-204', '/decoys?room=R-204#canary-inventory', '/clues', '/console']
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">OPERATIONS / SAFETY LOOP</span><h1>Six steps. One isolated path.</h1><p>Follow a signal from first check through containment and review.</p></div><span className="demo-tag">DEMO MODE · LOCAL</span></div><div className="safety-timeline">{safetySteps.map(([title, detail, tag], index) => <Link className="safety-step safety-step-link" to={stepTargets[index]} key={title} aria-label={`Step ${index + 1}: ${title}. Open related view.`}><span className={`step-number ${index === 3 ? 'canary' : ''}`}>0{index + 1}</span><div><span className="step-tech">{tag}</span><h2>{title}</h2><p>{detail}</p></div><ArrowRight className="safety-arrow" size={17} /></Link>)}</div><div className="safety-note"><ShieldAlert size={17} /><span>Review signal records, sample rooms, canary tags, linked clues and stop controls across these six steps.</span></div></div>
}

function CommandConsole({ role, simulation, updateSimulation, recordAudit, setNotice }) {
	const [attackKind, setAttackKind] = useState('Scam text with bad link')
	const [reportReady, setReportReady] = useState(false)
	const [killOpen, setKillOpen] = useState(false)
	const [killLoading, setKillLoading] = useState(false)
	const progress = simulation.killed ? 100 : simulation.running ? 67 : 42
	const rejectMutation = (action) => {
		recordAudit(`Rejected ${action} for ${role || 'none'} role`)
		setNotice({ message: 'This control requires Admin access.', tone: 'warning' })
	}
	const simulateAttack = () => {
		if (role !== 'Admin') return rejectMutation('sample simulation')
		const event = { id: `event-${Date.now()}`, title: attackKind, description: 'Signal moved into isolated room R-204; sample canary tag PG-7A91 planted.', timestamp: new Date().toISOString(), marker: 'canary' }
		updateSimulation({ events: [event, ...simulation.events].slice(0, 20), running: true, paused: false })
		recordAudit(`Simulated signal: ${attackKind}`)
		setNotice({ message: 'Sample signal moved through the local six-step loop.', tone: 'success' })
	}
	const pause = () => {
		if (role !== 'Admin') return rejectMutation('telemetry pause')
		const next = !simulation.paused
		updateSimulation({ paused: next })
		recordAudit(next ? 'Paused demo telemetry' : 'Resumed demo telemetry')
	}
	const requestStop = () => {
		if (role !== 'Admin') return rejectMutation('SERIALIZABLE stop')
		setKillOpen(true)
	}
	const engageStop = async () => {
		if (role !== 'Admin') return rejectMutation('SERIALIZABLE stop')
		if (killLoading) return
		setKillLoading(true)
		await new Promise((resolve) => window.setTimeout(resolve, 220))
		updateSimulation({ killed: true, paused: true, running: false })
		recordAudit('Activated local SERIALIZABLE halt')
		setReportReady(true)
		setKillLoading(false)
		setKillOpen(false)
	}
	const exportSummary = () => {
		if (role !== 'Admin') return rejectMutation('stop summary export')
		const payload = { product: 'Phantom Grid', type: 'LOCAL DEMO REVIEW', created_at: new Date().toISOString(), mode: 'SERIALIZABLE halt', steps: safetySteps.map(([title]) => title), sample_events: simulation.events }
		download('phantom-grid-review.json', JSON.stringify(payload, null, 2), 'application/json')
		recordAudit('Exported local stop summary')
	}
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">OPERATIONS / COMMAND CONSOLE</span><h1>Contain the signal.</h1><p>Review signal status, helper responses and containment controls.</p></div><span className={`status-chip ${simulation.killed ? 'is-stopped' : ''}`}><span className="live-dot" />{simulation.killed ? 'SERIALIZABLE HALT' : 'LOCAL LOOP ACTIVE'}</span></div>
		{simulation.killed && <AlertBanner tone="warning" message="Demo stop active. Simulated helpers are frozen; the review summary is ready." onDismiss={() => setReportReady(false)} />}
		<div className="console-grid"><section className="dashboard-panel console-main"><div className="panel-title"><div><span className="eyebrow">SIX-STEP LOOP</span><h2>Safety pipeline</h2></div><span className="demo-tag">DEMO MODE · LOCAL</span></div><div className="console-progress"><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><strong>{simulation.killed ? 'HALTED' : simulation.paused ? 'PAUSED' : 'RUNNING'}</strong></div><div className="console-steps">{safetySteps.map(([title, , tag], index) => <div className={`console-step ${simulation.killed ? 'halted' : index < 4 ? 'complete' : ''}`} key={title}><span>{simulation.killed ? <Ban size={13} /> : index < 4 ? <Check size={13} /> : `0${index + 1}`}</span><div className="console-step-copy"><strong>{title}</strong><small>{tag}</small></div></div>)}</div><div className="console-controls"><label className="control-label" htmlFor="loop-speed">Telemetry speed <strong>{simulation.speed.toFixed(1)}×</strong></label><input id="loop-speed" type="range" min="0.2" max="4" step="0.1" value={simulation.speed} onChange={(event) => updateSimulation({ speed: Number(event.target.value) })} /><div className="control-actions"><button className="button button-secondary" onClick={pause} disabled={simulation.killed}>{simulation.paused ? <Play size={15} /> : <Pause size={15} />}{simulation.paused ? 'Resume telemetry' : 'Pause telemetry'}</button><label className="toggle-control"><input type="checkbox" checked={simulation.trails} onChange={(event) => updateSimulation({ trails: event.target.checked })} /><span className="toggle-visual" /><span>Show trails</span></label><button className="button button-danger" onClick={requestStop} disabled={simulation.killed || killLoading}><Ban size={15} />SERIALIZABLE stop</button></div></div></section>
		<section className="dashboard-panel simulate-panel"><div className="panel-title"><div><span className="eyebrow">SAFE TEST INPUT</span><h2>Simulate a signal</h2></div><Sparkles size={17} /></div><p>Inject a harmless sample event to preview room diversion, canary placement and the review trail.</p><label className="field-label" htmlFor="attack-kind">Signal pattern</label><select id="attack-kind" value={attackKind} onChange={(event) => setAttackKind(event.target.value)}><option>Scam text with bad link</option><option>Hidden admin-route probe</option><option>Sample decoy-key access</option><option>Credential stuffing pattern</option></select><button className="button button-primary full-button" onClick={simulateAttack} disabled={simulation.killed}><Radio size={15} />Run sample signal</button><div className="simulation-status"><StatusIndicator label="Helper pool" value={simulation.killed ? 'Frozen' : simulation.paused ? 'Paused' : 'Ready'} /><StatusIndicator label="Canary tags" value="Session scoped" tone="linked" /></div></section></div>
		<section className="dashboard-panel activity-panel"><div className="panel-title"><div><span className="eyebrow">EVENT TRAIL</span><h2>Loop activity</h2></div><span className="demo-tag">LOCAL DEMO</span></div><ActivityLog items={simulation.events} emptyMessage="No sample signals yet. Run a test input to create one." /></section>
		{reportReady && <div className="report-ready"><div><Check size={16} /><span><strong>Review summary ready</strong><small>Local demo report includes loop state and sample signals.</small></span></div><button className="button button-secondary" onClick={exportSummary}><Download size={14} />Export summary</button><button className="icon-button" aria-label="Dismiss report ready message" onClick={() => setReportReady(false)}>×</button></div>}
		{killOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !killLoading) setKillOpen(false) }}><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="kill-title" aria-busy={killLoading}><span className="eyebrow">LOCAL DEMO CONTROL</span><h2 id="kill-title">Freeze the sample loop?</h2><p>This SERIALIZABLE action pauses the active demo helpers and prepares a review summary.</p><div className="modal-actions"><button className="button button-quiet" onClick={() => setKillOpen(false)} disabled={killLoading}>Cancel</button><button className="button button-danger" onClick={engageStop} disabled={killLoading}>{killLoading ? <><LoaderCircle className="modal-spinner" size={14} />Stopping demo…</> : <><Ban size={14} />Confirm stop</>}</button></div></section></div>}
	</div>
}
								
function DecoyRooms({ role, setNotice, recordAudit }) {
	const [rooms, setRooms] = useState([])
	const [roomsSource, setRoomsSource] = useState('DEMO MODE · LOCAL')
	const [roomsLoading, setRoomsLoading] = useState(true)
	const [keys, setKeys] = useState([])
	const [searchParams] = useSearchParams()
	const [selected, setSelected] = useState(() => searchParams.get('room') || 'R-204')
	const [filter, setFilter] = useState('ALL ROOMS')
	const [label, setLabel] = useState('Review sample')
	const [loading, setLoading] = useState(false)
	const selectedRoom = rooms.find((room) => room.id === selected) || rooms[0]
	useEffect(() => {
		let active = true
		api.getDecoyRoomTranscripts(role).then((result) => {
			if (!active) return
			setRooms(result.rooms)
			setRoomsSource(result.source)
		}).catch((error) => setNotice({ message: error.message, tone: 'warning' })).finally(() => { if (active) setRoomsLoading(false) })
		return () => { active = false }
	}, [role, setNotice])
	useEffect(() => {
		if (!adminApiConfigured || role !== 'Admin') return
		api.getDecoyKeys(role).then((result) => setKeys(result.keys || [])).catch((error) => setNotice({ message: `Could not load decoy keys: ${error.message}`, tone: 'warning' }))
	}, [role, setNotice])
	const createKey = async () => {
		if (role !== 'Admin') {
			recordAudit('Rejected decoy key creation for non-Admin role')
			setNotice({ message: 'Creating decoy keys requires Admin access.', tone: 'warning' })
			return
		}
		setLoading(true)
		try {
			if (adminApiConfigured) {
				const result = await api.createDecoyKey(role, label)
				setKeys((items) => [{ ...result.key, justCreated: true }, ...items])
				setNotice({ message: 'Backend decoy key created. The token is visible once in this list.', tone: 'success' })
			} else {
				const result = { id: `demo-${Date.now()}`, label, decoy_type: 'API_TOKEN', is_active: true, created_at: new Date().toISOString(), token: `pg_demo_${Math.random().toString(36).slice(2, 12)}`, justCreated: true, local: true }
				setKeys((items) => [result, ...items])
				setNotice({ message: 'Demo-mode canary key created for this session.', tone: 'success' })
			}
			recordAudit(`Created ${adminApiConfigured ? 'backend' : 'local demo'} decoy key`)
		} catch (error) { setNotice({ message: error.message, tone: 'warning' }) }
		finally { setLoading(false) }
	}
	const deactivate = async (key) => {
		if (role !== 'Admin') {
			recordAudit('Rejected decoy key deactivation for non-Admin role')
			setNotice({ message: 'Deactivating decoy keys requires Admin access.', tone: 'warning' })
			return
		}
		if (!key.local && adminApiConfigured) {
			try { await api.deactivateDecoyKey(role, key.id) } catch (error) { setNotice({ message: error.message, tone: 'warning' }); return }
		}
		setKeys((items) => items.map((item) => item.id === key.id ? { ...item, is_active: false } : item))
		recordAudit('Deactivated a decoy key')
		setNotice({ message: 'Decoy key deactivated.', tone: 'success' })
	}
	const shownRooms = filter === 'ACTIVE ONLY' ? rooms.filter((room) => room.state === 'OBSERVING') : rooms
	if (roomsLoading) return <div className="page-content"><div className="empty-state">Loading sample decoy transcripts…</div></div>
	if (!selectedRoom) return <div className="page-content"><div className="empty-state">No decoy transcript is available.</div></div>
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">OPERATIONS / DECOY ROOMS</span><h1>Keep the conversation contained.</h1><p>Read-only transcripts and highlighted canary tags from isolated sample rooms.</p></div><span className="demo-tag">TRANSCRIPTS ARE SAMPLE DATA</span></div>
		<div className="decoy-toolbar"><div className="segmented-control" role="group" aria-label="Filter rooms">{['ALL ROOMS', 'ACTIVE ONLY'].map((item) => <button type="button" key={item} className={filter === item ? 'selected' : ''} aria-pressed={filter === item} onPointerMove={updateSpotlight} onClick={() => setFilter(item)}>{item}</button>)}</div><span className="readonly-pill">{role === 'Admin' ? 'ADMIN CONTROLS' : 'READ ONLY'}</span></div>
		<div className="decoy-layout"><section className="dashboard-panel room-list-panel"><div className="panel-title"><div><span className="eyebrow">ISOLATED ENVIRONMENTS</span><h2>{shownRooms.length} active rooms</h2></div><span className="demo-tag">DEMO MODE · LOCAL</span></div>{shownRooms.map((room) => <button type="button" className={`room-select ${selected === room.id ? 'selected' : ''}`} key={room.id} aria-pressed={selected === room.id} onPointerMove={updateSpotlight} onClick={() => setSelected(room.id)}><span className="room-signal"><Activity size={15} /></span><span><strong>{room.id}</strong><small>{room.source} · {room.count} exchanges</small></span><span className="room-state">{room.state}</span></button>)}<div className="sample-warning"><ShieldAlert size={15} />All room content is fabricated for the local demo.</div></section>
		<section className="dashboard-panel transcript-panel"><div className="panel-title"><div><span className="eyebrow">SAMPLE TRANSCRIPT / {selectedRoom.id}</span><h2>Room conversation</h2></div><span className="room-state">{selectedRoom.state}</span></div><div className="room-metadata"><span>SOURCE <strong>{selectedRoom.source}</strong></span><span>ACTIVITY <strong>{selectedRoom.count} exchanges</strong></span></div><div className="transcript">{selectedRoom.transcript.map((line, index) => { const isVisitor = line.startsWith('Visitor:'); return <p className={`${isVisitor ? 'visitor-line' : 'helper-line'} transcript-line-enter`} style={{ '--message-index': index }} key={line}><span>{isVisitor ? 'Flagged sender' : 'Automated decoy reply'}</span>{line.replace(/^[^:]+:\s*/, '')}{index === selectedRoom.transcript.length - 1 && <em className="canary-highlight" title="Session-only tracking mark" aria-label="Canary. Session-only tracking mark.">{selectedRoom.tag}</em>}</p> })}</div><div className="canary-strip"><KeyRound size={15} /><span className="canary-tag-group"><span className="canary-pill" title="Session-only tracking mark">CANARY</span><strong>{selectedRoom.tag.replace('CANARY / ', '')}</strong></span><span className="canary-live">TAGGED</span></div></section></div>
		<section className="dashboard-panel keys-panel" id="canary-inventory"><div className="panel-title"><div><span className="eyebrow">CANARY INVENTORY</span><h2>Decoy keys</h2></div><span className="demo-tag">{adminApiConfigured ? 'LIVE BACKEND' : 'DEMO MODE · LOCAL'}</span></div>{role === 'Admin' && <div className="key-create"><input aria-label="Decoy key label" value={label} onChange={(event) => setLabel(event.target.value)} maxLength={100} placeholder="Key label" /><button type="button" className="button button-secondary" onClick={createKey} disabled={loading || !label.trim()}><Plus size={15} />{loading ? 'Creating…' : 'Create canary key'}</button></div>}{keys.length ? <div className="key-list">{keys.map((key) => <div className="key-row" key={key.id}><KeyRound size={15} /><span><strong>{key.label || key.decoy_type}</strong><small>{key.justCreated ? `Token shown once: ${key.token}` : key.local ? 'Local demonstration key' : `Created ${new Date(key.created_at).toLocaleDateString()}`}</small></span><span className={key.is_active ? 'key-active' : 'key-inactive'}>{key.is_active ? 'ACTIVE' : 'INACTIVE'}</span>{role === 'Admin' && key.is_active && <button type="button" className="icon-button" title="Deactivate key" aria-label="Deactivate key" onClick={() => deactivate(key)}><Ban size={14} /></button>}</div>)}</div> : <p className="empty-inline">{adminApiConfigured ? 'No keys in this workspace yet.' : 'No local keys yet. Admins can create a sample key here.'}</p>}</section>
	</div>
}

function updateSpotlight(event) {
	if (event.pointerType === 'touch') return
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}

function download(name, content, type) {
	const url = URL.createObjectURL(new Blob([content], { type }))
	const anchor = document.createElement('a')
	anchor.href = url
	anchor.download = name
	anchor.click()
	URL.revokeObjectURL(url)
}
