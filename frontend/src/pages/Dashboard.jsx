import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Database, Fingerprint, Radar, ShieldCheck, Signal, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ActivityLog from '../components/ActivityLog.jsx'
import StatusIndicator from '../components/StatusIndicator.jsx'
import ThreatCard from '../components/ThreatCard.jsx'
import { adminApiConfigured, api } from '../services/api.js'

const demoStats = { total_threats: 24, critical_threats: 2, high_threats: 7, total_security_events: 86, active_sessions: 4, diverted_sessions: 12, total_sessions: 16, active_decoy_keys: 8, total_decoy_keys: 11 }
const demoThreats = [
	{ id: 'd-1', event_id: 'PG-DEMO-0081', threat_type: 'DECOY_KEY_ACCESS', severity: 'CRITICAL', description: 'Canary key requested from isolated test client.', source_ip: '198.51.100.42', session_id: 'R-204', status: 'SIMULATED', canary_tag: 'PG-7A91', detected_at: new Date(Date.now() - 1000 * 60 * 8).toISOString() },
	{ id: 'd-2', event_id: 'PG-DEMO-0078', threat_type: 'ADMIN_ROUTE_PROBE', severity: 'HIGH', description: 'Repeated hidden admin-route probe in sample traffic.', source_ip: '203.0.113.18', session_id: 'R-187', status: 'SIMULATED', canary_tag: 'PG-33C4', detected_at: new Date(Date.now() - 1000 * 60 * 39).toISOString() },
	{ id: 'd-3', event_id: 'PG-DEMO-0074', threat_type: 'SUSPICIOUS_LOGIN', severity: 'MEDIUM', description: 'Credential reuse pattern spotted in demo room.', source_ip: '192.0.2.73', status: 'SIMULATED', detected_at: new Date(Date.now() - 1000 * 60 * 90).toISOString() },
]
const loop = ['Spot suspicious activity', 'Move into a fake room', 'Keep the sender talking', 'Plant unique tracking tags', 'Save and link evidence', 'Freeze with one stop button']

export default function Dashboard({ session, simulation, alerts = [], motionPaused = false }) {
	const navigate = useNavigate()
	const [stats, setStats] = useState(demoStats)
	const [threats, setThreats] = useState(demoThreats)
	const [source, setSource] = useState('DEMO MODE · LOCAL')
	useEffect(() => {
		let active = true
		if (adminApiConfigured && session.role === 'Admin') Promise.all([api.getDashboardStats(session.role), api.getThreats(session.role, 5)]).then(([result, threatResult]) => {
			if (!active) return
			setStats(result.stats)
			setThreats(threatResult)
			setSource('BACKEND DATA')
		}).catch(() => { if (active) setSource('DEMO MODE · LOCAL') })
		return () => { active = false }
	}, [])
	const activity = [...alerts.map((item, index) => ({ id: `ws-${index}`, title: item.type || 'Live alert', description: 'Authenticated backend alert received.', timestamp: new Date().toISOString() })), ...simulation.events].slice(0, 4)
	const openThreat = (threat) => navigate(`/threats/${encodeURIComponent(threat.id)}`, { state: { threat, dataSource: source } })

	return <div className="page-content dashboard-page">
		<div className="page-heading"><div><span className="eyebrow">OVERVIEW / {session.role.toUpperCase()}</span><h1>The grid is watching.</h1><p>Six steps turn risky messages into linked clues without exposing real records.</p></div><span className="data-source"><span className="live-dot" />{source}</span></div>
		<div className="metric-grid"><Metric icon={Signal} label="Signals" value={stats.total_threats ?? '—'} note="Flagged checks" paused={motionPaused} /><Metric icon={Users} label="Sessions" value={stats.active_sessions ?? '—'} note="Trapped sessions" paused={motionPaused} /><Metric icon={Fingerprint} label="Canaries" value={stats.active_decoy_keys ?? '—'} note="Decoy tags" paused={motionPaused} /><Metric icon={Database} label="Evidence" value={stats.total_security_events ?? '—'} note="Linked clues" paused={motionPaused} /></div>
		<section className="dashboard-panel loop-overview"><div className="panel-title"><div><span className="eyebrow">THE SIX-STEP SAFETY LOOP</span><h2>From signal to containment</h2></div><Link className="text-link" to="/safety">Open safety loop <ArrowRight size={14} /></Link></div><div className="loop-track">{loop.map((label, index) => <div className="loop-step" key={label}><span className={`step-number ${index === 3 ? 'canary' : ''}`}>0{index + 1}</span><strong>{label}</strong>{index < loop.length - 1 && <span className="step-connector" />}</div>)}</div></section>
		<div className="dashboard-lower">
			<section className="dashboard-panel"><div className="panel-title"><div><span className="eyebrow">RECENT SIGNALS</span><h2>Threat activity</h2></div><Link className="icon-link" to="/records" aria-label="Open records"><ArrowUpRight size={16} /></Link></div><div className="threat-list">{threats.slice(0, 3).map((threat) => <ThreatCard key={threat.id} threat={threat} onSelect={openThreat} />)}</div></section>
			<section className="dashboard-panel"><div className="panel-title"><div><span className="eyebrow">SYSTEM POSTURE</span><h2>Operational status</h2></div></div><div className="status-stack"><StatusIndicator label="Safety loop" value={simulation.killed ? 'Halted' : simulation.paused ? 'Paused' : 'Running'} tone={simulation.killed ? 'stopped' : 'active'} /><StatusIndicator label="Decoy rooms" value="Isolated sample data" /><StatusIndicator label="SQLite event store" value={source === 'BACKEND DATA' ? 'Backend connected' : 'Sample-only events'} tone="linked" /></div></section>
		</div>
		<section className="dashboard-panel activity-panel"><div className="panel-title"><div><span className="eyebrow">LIVE TRACE</span><h2>Recent activity</h2></div><span className="demo-tag">CLIENT-SIDE SAMPLE</span></div><ActivityLog items={activity} emptyMessage="New demo events appear here when you simulate an attack." /></section>
	</div>
}

function Metric({ icon: Icon, label, value, note, paused }) {
	return <article className="metric-tile" onPointerMove={updateSpotlight}><div className="metric-label"><Icon size={15} />{label}</div><strong><CountUp value={value} paused={paused} /></strong><span className="metric-meta-pill">{note}</span></article>
}

export function CountUp({ value, paused }) {
	const target = Number(value)
	const [shown, setShown] = useState(Number.isFinite(target) ? target : value)
	const shownRef = useRef(shown)
	useEffect(() => {
		if (!Number.isFinite(target)) {
			shownRef.current = value
			setShown(value)
			return undefined
		}
		const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		if (paused || reduceMotion) {
			shownRef.current = target
			setShown(target)
			return undefined
		}
		const startValue = Number(shownRef.current) || 0
		const startedAt = performance.now()
		let frame = 0
		const step = (now) => {
			const progress = Math.min((now - startedAt) / 220, 1)
			const eased = 1 - (1 - progress) ** 3
			const next = Math.round(startValue + (target - startValue) * eased)
			shownRef.current = next
			setShown(next)
			if (progress < 1) frame = requestAnimationFrame(step)
		}
		frame = requestAnimationFrame(step)
		return () => cancelAnimationFrame(frame)
	}, [target, value, paused])
	return shown
}

function updateSpotlight(event) {
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}
