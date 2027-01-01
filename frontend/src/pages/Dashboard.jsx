import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Database, Fingerprint, Radar, ShieldCheck, Signal, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import ActivityLog from '../components/ActivityLog.jsx'
import StatusIndicator from '../components/StatusIndicator.jsx'
import ThreatCard from '../components/ThreatCard.jsx'
import { backendConfigured, api } from '../services/api.js'

const demoStats = { total_threats: 24, critical_threats: 2, high_threats: 7, total_security_events: 86, active_sessions: 4, diverted_sessions: 12, total_sessions: 16, active_decoy_keys: 8, total_decoy_keys: 11 }
const demoThreats = [
	{ id: 'd-1', event_id: 'PG-DEMO-0081', threat_type: 'DECOY_KEY_ACCESS', severity: 'CRITICAL', description: 'Canary key requested from isolated test client.', source_ip: '198.51.100.42', session_id: 'R-204', status: 'SIMULATED', canary_tag: 'PG-7A91', detected_at: new Date(Date.now() - 1000 * 60 * 8).toISOString() },
	{ id: 'd-2', event_id: 'PG-DEMO-0078', threat_type: 'ADMIN_ROUTE_PROBE', severity: 'HIGH', description: 'Repeated hidden admin-route probe in sample traffic.', source_ip: '203.0.113.18', session_id: 'R-187', status: 'SIMULATED', canary_tag: 'PG-33C4', detected_at: new Date(Date.now() - 1000 * 60 * 39).toISOString() },
	{ id: 'd-3', event_id: 'PG-DEMO-0074', threat_type: 'SUSPICIOUS_LOGIN', severity: 'MEDIUM', description: 'Credential reuse pattern spotted in demo room.', source_ip: '192.0.2.73', status: 'SIMULATED', detected_at: new Date(Date.now() - 1000 * 60 * 90).toISOString() },
]
const loop = ['Spot suspicious activity', 'Move into a fake room', 'Keep the sender talking', 'Plant unique tracking tags', 'Save and link evidence', 'Freeze with one stop button']

export default function Dashboard({ session, simulation, alerts = [], motionPaused = false }) {
	const navigate = useNavigate()
	const [stats, setStats] = useState(null)
	const [threats, setThreats] = useState([])
	const [source, setSource] = useState('BACKEND UNAVAILABLE')
	useEffect(() => {
		let active = true
		if (backendConfigured && ['Admin', 'Analyst', 'Auditor'].includes(session.role)) Promise.all([api.getDashboardStats(session.role), api.getThreats(session.role, 5)]).then(([result, threatResult]) => {
			if (!active) return
			setStats(result.stats)
			setThreats(threatResult)
			setSource('LIVE BACKEND')
		}).catch(() => { if (active) { setStats(null); setThreats([]); setSource('BACKEND UNAVAILABLE') } })
		return () => { active = false }
	}, [session.role])
	const activity = [...alerts.map((item, index) => ({ id: `ws-${index}`, title: item.type || 'Live alert', description: 'Authenticated backend alert received.', timestamp: new Date().toISOString() })), ...simulation.events].slice(0, 4)
	const openThreat = (threat) => navigate(`/threats/${encodeURIComponent(threat.id)}`, { state: { threat, dataSource: source } })

	return <div className="page-content dashboard-page">
		<div className="page-heading"><div><span className="eyebrow">OVERVIEW / {session.role.toUpperCase()}</span><h1>The grid is watching.</h1><p>Six steps turn risky messages into linked clues without exposing real records.</p></div><span className="data-source"><span className="live-dot" />{source}</span></div>
		<div className="metric-grid"><Metric icon={Signal} label="Signals" value={stats?.total_threats ?? 'â€”'} note={`latest: ${threats[0]?.event_id || 'â€”'}`} paused={motionPaused} /><Metric icon={Users} label="Sessions" value={stats?.active_sessions ?? 'â€”'} note={`${stats?.diverted_sessions ?? 'â€”'} diverted`} paused={motionPaused} /><Metric icon={Fingerprint} label="Canaries" value={stats?.active_decoy_keys ?? 'â€”'} note={`${stats?.total_decoy_keys ?? 'â€”'} provisioned`} paused={motionPaused} /><Metric icon={Database} label="Evidence" value={stats?.total_security_events ?? 'â€”'} note="linked records" paused={motionPaused} /></div>
		<section className="dashboard-panel loop-overview"><div className="panel-title"><div><span className="eyebrow">THE SIX-STEP SAFETY LOOP</span><h2>From signal to containment</h2></div><Link className="text-link" to="/safety">Open safety loop <ArrowRight size={14} /></Link></div><div className="loop-track">{loop.map((label, index) => <div className={`loop-step ${index < 3 ? 'step-early' : index === 3 ? 'step-canary' : 'step-muted'}`} key={label}><span className={`step-number ${index < 3 ? 'early' : index === 3 ? 'canary' : 'muted'}`}>0{index + 1}</span><strong>{label}</strong>{index < loop.length - 1 && <span className="step-connector" />}</div>)}</div></section>
		<div className="dashboard-lower">
			<section className="dashboard-panel"><div className="panel-title"><div><span className="eyebrow">RECENT SIGNALS</span><h2>Threat activity</h2></div><Link className="icon-link" to="/records" aria-label="Open records"><ArrowUpRight size={16} /></Link></div><div className="threat-list">{threats.slice(0, 3).map((threat) => <ThreatCard key={threat.id} threat={threat} onSelect={openThreat} />)}</div></section>
			<section className="dashboard-panel"><div className="panel-title"><div><span className="eyebrow">SYSTEM POSTURE</span><h2>Operational status</h2></div></div><div className="status-stack"><StatusIndicator label="Safety loop" value={simulation.killed ? 'Halted' : simulation.paused ? 'Paused' : 'Running'} tone={simulation.killed ? 'stopped' : 'active'} /><StatusIndicator label="Decoy rooms" value="Isolated sample data" /><StatusIndicator label="SQLite event store" value={source === 'BACKEND DATA' ? 'Backend connected' : 'Sample-only events'} tone="linked" /></div></section>
		</div>
		<section className="dashboard-panel activity-panel"><div className="panel-title"><div><span className="eyebrow">LIVE TRACE</span><h2>Recent activity</h2></div><span className="demo-tag">LOCAL SIMULATION ACTIVITY</span></div><ActivityLog items={activity} emptyMessage="New demo events appear here when you simulate an attack." /></section>
	</div>
}

function Metric({ icon: Icon, label, value, note, paused }) {
	const orbitMaskId = useId().replace(/:/g, '')
	const orbitBodyPath = 'M25.3 14.8 C28.2 12.1 31.3 9.3 34.3 6.7 A46 46 0 1 1 12.3 76.4 L17.2 73 A40 40 0 1 0 19.4 24.3 C20.9 20.6 23.1 17.4 25.3 14.8 Z'
	const orbitHeadPath = 'M12.3 76.4 L5.8 81 L7.9 64.9 L23.8 68.4 L17.2 73 Z'
	return <article className="metric-tile" onPointerMove={updateSpotlight}><div className="metric-label"><Icon size={15} />{label}</div><div className="metric-value-orbit"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs><mask id={orbitMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" style={{ maskType: 'alpha' }}><rect width="100" height="100" fill="#150F0C" opacity="0" /><path className="metric-orbit-reveal" d="M25.3 14.8 A43 43 0 1 1 14.8 74.7" /></mask></defs><circle className="metric-orbit-track" cx="50" cy="50" r="43" /><path className="metric-orbit-fallback" d="M25.3 14.8 A43 43 0 1 1 14.8 74.7" /><g className="metric-orbit-body-group" mask={`url(#${orbitMaskId})`}><path className="metric-orbit-shadow" d={orbitBodyPath} transform="translate(0 2)" /><path className="metric-orbit-body" d={orbitBodyPath} /><path className="metric-orbit-highlight" d={orbitBodyPath} transform="translate(0 -0.6)" /></g><g className="metric-orbit-head-group"><path className="metric-orbit-head-shadow" d={orbitHeadPath} transform="translate(0 2)" /><path className="metric-orbit-head" d={orbitHeadPath} /></g></svg><strong><CountUp value={value} paused={paused} /></strong></div><small className="metric-detail">{note}</small></article>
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

