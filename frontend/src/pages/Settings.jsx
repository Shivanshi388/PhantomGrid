import { useEffect, useState } from 'react'
import { Activity, ArrowDownToLine, BarChart3, Bell, Database, Globe2, MonitorCog, ShieldCheck, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CountUp } from './Dashboard.jsx'
import StatusIndicator from '../components/StatusIndicator.jsx'
import { api, backendConfigured } from '../services/api.js'

export default function Settings({ session, defaultStatsWindow = '24 HOURS', motionPaused = false }) {
	const navigate = useNavigate()
	const [stats, setStats] = useState({})
	const [reportStats, setReportStats] = useState(null)
	const [source, setSource] = useState('DEMO MODE Â· LOCAL')
	const [period, setPeriod] = useState(defaultStatsWindow)
	useEffect(() => setPeriod(defaultStatsWindow), [defaultStatsWindow])
	useEffect(() => {
		let active = true
		if (!backendConfigured) return undefined
		const requests = [api.getReportStatistics(session.role)]
		requests.push(api.getDashboardStats(session.role))
		Promise.all(requests).then(([reports, dashboard]) => {
			if (!active) return
			setReportStats(reports)
			if (dashboard?.stats) setStats(dashboard.stats)
			setSource('LIVE BACKEND')
		}).catch(() => { if (active) setReportStats(null); setSource('BACKEND UNAVAILABLE') })
		return () => { active = false }
	}, [session.role])
	const severityItems = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((level) => [level, reportStats?.threat_distribution?.[level] || 0])
	const severityTotal = severityItems.reduce((total, [, value]) => total + value, 0)
		const summary = { product: 'Phantom Grid', source, period, generated_at: new Date().toISOString(), statistics: stats, reports: reportStats }
	const download = () => {
		const url = URL.createObjectURL(new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' }))
		const anchor = document.createElement('a')
		anchor.href = url
		anchor.download = 'phantom-grid-statistics.json'
		anchor.click()
		URL.revokeObjectURL(url)
	}
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">INTELLIGENCE / STATISTICS</span><h1>The whole picture.</h1><p>Review signal counts, diverted sessions and report coverage for a chosen period.</p></div><div className="heading-actions"><label className="filter-select"><BarChart3 size={14} /><select aria-label="Statistics period" value={period} onChange={(event) => setPeriod(event.target.value)}><option>24 HOURS</option><option>7 DAYS</option><option>30 DAYS</option></select></label><button className="button button-secondary" onClick={download}><ArrowDownToLine size={14} />Export JSON</button></div></div>
		<div className="metric-grid stats-metrics"><Metric label="Total threats" value={stats.total_threats ?? 0} note={`${stats.critical_threats ?? 0} critical Â· ${stats.high_threats ?? 0} high`} icon={ShieldCheck} paused={motionPaused} /><Metric label="Security events" value={stats.total_security_events ?? 0} note="Recorded event records" icon={Activity} paused={motionPaused} /><Metric label="Diverted sessions" value={stats.diverted_sessions ?? 0} note={`${stats.active_sessions ?? 0} currently active`} icon={Globe2} paused={motionPaused} /><Metric label="Reports generated" value={reportStats?.total_reports ?? 0} note={`${reportStats?.ai_generated ?? 0} Ollama Â· ${reportStats?.fallback_generated ?? 0} fallback`} icon={Database} paused={motionPaused} /></div>
		<div className="dashboard-lower stats-lower">
			<section className="dashboard-panel chart-panel">
				<div className="panel-title"><div><span className="eyebrow">THREAT DISTRIBUTION</span><h2>Severity breakdown</h2></div><span className="demo-tag">{source}</span></div>
				<div className="severity-stack" role="group" aria-label="Threat distribution by severity">{severityItems.map(([level, value]) => { const percentage = severityTotal ? Math.round((value / severityTotal) * 100) : 0; return <button type="button" key={level} className={`severity-segment chart-${level.toLowerCase()}`} style={{ width: `${percentage}%` }} title={`${level}: ${value} (${percentage}%)`} aria-label={`View ${value} ${level.toLowerCase()} records, ${percentage} percent`} disabled={!value} onClick={() => navigate(`/records?severity=${level}`)} /> })}</div>
				<div className="severity-legend">{severityItems.map(([level, value]) => { const percentage = severityTotal ? Math.round((value / severityTotal) * 100) : 0; return <button type="button" className="severity-legend-item" key={level} title={`Show ${level.toLowerCase()} records`} disabled={!value} onClick={() => navigate(`/records?severity=${level}`)}><i className={`severity-swatch chart-${level.toLowerCase()}`} /><span>{level}</span><strong>{value}</strong><small>{percentage}%</small></button> })}</div>
				<div className="stats-trend-heading"><span>ACTIVITY / {period}</span><span>HISTORICAL SERIES NOT PROVIDED BY API</span></div><div className="empty-state">A time-series chart will appear when the backend provides historical data for this period.</div>
				<div className="chart-foot"><span>{severityTotal} reports by severity</span><span>Selected window: {period.toLowerCase()}</span></div>
			</section>
			<section className="dashboard-panel posture-panel"><div className="panel-title"><div><span className="eyebrow">DATA POSTURE</span><h2>Collection status</h2></div></div><div className="collection-pills"><span className={`source-pill ${source === 'LIVE BACKEND' ? 'is-live' : ''}`}>{source === 'LIVE BACKEND' ? 'Live API' : source}</span><span className="source-pill">SQLite event store</span></div><div className="data-source-note">{session.role === 'Auditor' ? 'Auditor access is read-only. Statistics are available without operational controls.' : 'Values are clearly labeled by source.'}</div></section>
		</div>
		<div className="stats-source"><span className="live-dot" />{source}<span> Â· Values are sourced from backend APIs</span></div>
		<details className="api-drawer"><summary>API and access details</summary><div className="api-drawer-content"><p><code>GET /api/dashboard/stats</code> returns threat, event, session and decoy-key counts. The dashboard route requires the <code>JWT Bearer token</code> header.</p><p><code>GET /reports/statistics</code> returns report totals, threat distribution and Ollama/fallback source counts.</p></div></details>
	</div>
}

function Metric({ label, value, note, icon: Icon, paused }) {
	return <article className="metric-tile" onPointerMove={updateSpotlight}><div className="metric-label"><Icon size={15} />{label}</div><strong><CountUp value={value ?? 'â€”'} paused={paused} /></strong><span className="metric-meta-pill">{note}</span></article>
}

function updateSpotlight(event) {
	if (event.pointerType === 'touch') return
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}

export function EnvironmentSettings({ session, preferences, onUpdatePreferences, reducedMotion }) {
	const apiUrl = import.meta.env.VITE_API_BASE_URL || ''
	const explicitSocketUrl = import.meta.env.VITE_WS_URL || ''
	const socketUrl = explicitSocketUrl || (apiUrl ? `${apiUrl.replace(/^http/, 'ws').replace(/\/$/, '')}/ws/alerts` : '')
	const mode = backendConfigured ? 'LIVE BACKEND' : 'DEMO MODE'
	return <div className="page-content settings-page">
		<div className="page-heading"><div><span className="eyebrow">WORKSPACE / SETTINGS</span><h1>Environment and preferences.</h1><p>Review connection settings and tune this browserâ€™s alert and display behavior.</p></div><span className="demo-tag">{mode}</span></div>
		<div className="settings-grid">
			<section className="dashboard-panel settings-panel"><div className="panel-title"><div><span className="eyebrow">ENVIRONMENT</span><h2>API & WebSocket configuration</h2></div><MonitorCog size={17} /></div><p className="settings-intro">Read-only values supplied by the Vite environment. No keys or credentials are displayed.</p><ConfigValue label="API base URL" value={safeUrl(apiUrl)} /><ConfigValue label="WebSocket URL" value={safeUrl(socketUrl)} /><ConfigValue label="Current mode" value={mode} /><span className="settings-note">WebSocket URL is derived from the API URL when <code>VITE_WS_URL</code> is not set.</span></section>
			<section className="dashboard-panel settings-panel"><div className="panel-title"><div><span className="eyebrow">ALERTS & DISPLAY</span><h2>Browser preferences</h2></div><Bell size={17} /></div><PreferenceToggle label="Live alert feed" description="Connect to the alert stream when Admin access and a backend are available." checked={preferences.liveAlerts} onChange={(value) => onUpdatePreferences({ liveAlerts: value })} /><PreferenceToggle label="Action banners" description="Show success and error messages from dashboard actions." checked={preferences.actionToasts} onChange={(value) => onUpdatePreferences({ actionToasts: value })} /><PreferenceToggle label="Pause wave with telemetry" description="Keep the mesh moving when telemetry is paused if this is turned off." checked={preferences.syncWaveWithTelemetry} onChange={(value) => onUpdatePreferences({ syncWaveWithTelemetry: value })} /><PreferenceToggle label="Reduced motion" description={reducedMotion && !preferences.reduceMotion ? 'The operating system is enforcing reduced motion.' : 'Reduce decorative motion in this app. The operating system preference always takes priority.'} checked={Boolean(preferences.reduceMotion)} onChange={(value) => onUpdatePreferences({ reduceMotion: value })} /><label className="settings-control-row stats-default"><span><strong>Statistics default window</strong><small>Applied whenever Statistics opens.</small></span><select aria-label="Default Statistics time window" value={preferences.defaultStatsWindow} onChange={(event) => onUpdatePreferences({ defaultStatsWindow: event.target.value })}><option>24 HOURS</option><option>7 DAYS</option><option>30 DAYS</option></select></label></section>
			<section className="dashboard-panel settings-panel"><div className="panel-title"><div><span className="eyebrow">CURRENT SESSION</span><h2>Role and session</h2></div><UserRound size={17} /></div><ConfigValue label="Signed-in account" value={session.email || 'Email unavailable'} /><ConfigValue label="Assigned role" value={session.role} /><ConfigValue label="Session state" value={session.roleAssigned ? 'ACTIVE Â· ROLE ASSIGNED' : 'PENDING Â· UNASSIGNED'} /><div className="settings-note backend-role-note">Production role assignment must be checked by the backend. This demoâ€™s selected role is not proof of server authorization.</div></section>
		</div>
	</div>
}

function ConfigValue({ label, value }) {
	return <div className="config-value"><span>{label}</span><code title={value}>{value || 'Not configured'}</code></div>
}

function PreferenceToggle({ label, description, checked, onChange }) {
	return <label className="toggle-control settings-toggle" onPointerMove={updateSpotlight}><span className="preference-copy"><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span className="toggle-visual" /></label>
}

function safeUrl(value) {
	if (!value) return 'Deployment managed'
	try {
		const parsed = new URL(value)
		parsed.username = ''
		parsed.password = ''
		for (const key of [...parsed.searchParams.keys()]) {
			if (/(token|secret|password|auth|api[-_]?key)/i.test(key)) parsed.searchParams.set(key, '[REDACTED]')
		}
		parsed.hash = ''
		return parsed.toString().replace(/\/$/, '')
	} catch {
		return value
	}
}



