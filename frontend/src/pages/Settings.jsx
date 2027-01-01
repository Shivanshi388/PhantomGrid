import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowDownToLine, BarChart3, Bell, Database, Globe2, MonitorCog, ShieldCheck, UserRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CountUp } from './Dashboard.jsx'
import StatusIndicator from '../components/StatusIndicator.jsx'
import { adminApiConfigured, api, backendConfigured } from '../services/api.js'

const demoReportStats = { total_reports: 12, threat_distribution: { LOW: 3, MEDIUM: 4, HIGH: 4, CRITICAL: 1 }, ai_generated: 8, fallback_generated: 4 }

export default function Settings({ session, defaultStatsWindow = '24 HOURS', motionPaused = false }) {
	const navigate = useNavigate()
	const [stats, setStats] = useState({ total_threats: 24, critical_threats: 2, high_threats: 7, total_security_events: 86, active_sessions: 4, diverted_sessions: 12, active_decoy_keys: 8 })
	const [reportStats, setReportStats] = useState(demoReportStats)
	const [source, setSource] = useState('DEMO MODE · LOCAL')
	const [period, setPeriod] = useState(defaultStatsWindow)
	useEffect(() => setPeriod(defaultStatsWindow), [defaultStatsWindow])
	useEffect(() => {
		let active = true
		if (!backendConfigured) return undefined
		const requests = [api.getReportStatistics(session.role)]
		if (adminApiConfigured && session.role === 'Admin') requests.push(api.getDashboardStats(session.role))
		Promise.all(requests).then(([reports, dashboard]) => {
			if (!active) return
			setReportStats(reports)
			if (dashboard?.stats) setStats(dashboard.stats)
			setSource(adminApiConfigured ? 'LIVE BACKEND' : 'REPORT API · LIMITED')
		}).catch(() => { if (active) setSource('DEMO MODE · LOCAL') })
		return () => { active = false }
	}, [session.role])
	const severityItems = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((level) => [level, reportStats.threat_distribution?.[level] || 0])
	const severityTotal = severityItems.reduce((total, [, value]) => total + value, 0)
	const trendValues = useMemo(() => buildDemoTrend(reportStats.total_reports, period), [reportStats.total_reports, period])
	const trendMaximum = Math.max(...trendValues, 1)
	const trendPoints = trendValues.map((value, index) => `${(index / (trendValues.length - 1)) * 320},${62 - (value / trendMaximum) * 48}`).join(' ')
	const trendArea = `M 0 72 L ${trendPoints} L 320 72 Z`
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
		<div className="metric-grid stats-metrics"><Metric label="Total threats" value={stats.total_threats} note={`${stats.critical_threats} critical · ${stats.high_threats} high`} icon={ShieldCheck} paused={motionPaused} /><Metric label="Security events" value={stats.total_security_events} note="Recorded event records" icon={Activity} paused={motionPaused} /><Metric label="Diverted sessions" value={stats.diverted_sessions} note={`${stats.active_sessions} currently active`} icon={Globe2} paused={motionPaused} /><Metric label="Reports generated" value={reportStats.total_reports} note={`${reportStats.ai_generated} Ollama · ${reportStats.fallback_generated} fallback`} icon={Database} paused={motionPaused} /></div>
		<div className="dashboard-lower stats-lower">
			<section className="dashboard-panel chart-panel">
				<div className="panel-title"><div><span className="eyebrow">THREAT DISTRIBUTION</span><h2>Severity breakdown</h2></div><span className="demo-tag">{source}</span></div>
				<div className="severity-stack" role="group" aria-label="Threat distribution by severity">{severityItems.map(([level, value]) => { const percentage = severityTotal ? Math.round((value / severityTotal) * 100) : 0; return <button type="button" key={level} className={`severity-segment chart-${level.toLowerCase()}`} style={{ width: `${percentage}%` }} title={`${level}: ${value} (${percentage}%)`} aria-label={`View ${value} ${level.toLowerCase()} records, ${percentage} percent`} disabled={!value} onClick={() => navigate(`/records?severity=${level}`)} /> })}</div>
				<div className="severity-legend">{severityItems.map(([level, value]) => { const percentage = severityTotal ? Math.round((value / severityTotal) * 100) : 0; return <button type="button" className="severity-legend-item" key={level} title={`Show ${level.toLowerCase()} records`} disabled={!value} onClick={() => navigate(`/records?severity=${level}`)}><i className={`severity-swatch chart-${level.toLowerCase()}`} /><span>{level}</span><strong>{value}</strong><small>{percentage}%</small></button> })}</div>
				<div className="stats-trend-heading"><span>ACTIVITY / {period}</span><span>SAMPLE ACTIVITY PATTERN</span></div>
				<svg className="stats-sparkline" viewBox="0 0 320 76" role="img" aria-label={`Illustrative sample activity trend for ${period.toLowerCase()}`}><defs><linearGradient id="stats-area" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#C65328" stopOpacity=".18" /><stop offset="1" stopColor="#D99521" stopOpacity=".14" /></linearGradient><linearGradient id="stats-line" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#C65328" stopOpacity=".9" /><stop offset="1" stopColor="#D99521" stopOpacity=".85" /></linearGradient></defs><path d={trendArea} fill="url(#stats-area)" /><polyline points={trendPoints} fill="none" stroke="url(#stats-line)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /><line x1="0" y1="72" x2="320" y2="72" className="sparkline-baseline" /></svg>
				<div className="chart-foot"><span>{severityTotal} reports by severity</span><span>Selected window: {period.toLowerCase()}</span></div>
			</section>
			<section className="dashboard-panel posture-panel"><div className="panel-title"><div><span className="eyebrow">DATA POSTURE</span><h2>Collection status</h2></div></div><div className="collection-pills"><span className={`source-pill ${source === 'LIVE BACKEND' ? 'is-live' : ''}`}>{source === 'LIVE BACKEND' ? 'Live API' : 'Sample data'}</span><span className="source-pill">Local mock</span><span className="source-pill">SQLite event store</span></div><div className="data-source-note">{session.role === 'Auditor' ? 'Auditor access is read-only. Statistics are available without operational controls.' : 'Values are clearly labeled by source.'}</div></section>
		</div>
		<div className="stats-source"><span className="live-dot" />{source}<span> · Demo figures are clearly labeled</span></div>
		<details className="api-drawer"><summary>API and access details</summary><div className="api-drawer-content"><p><code>GET /api/dashboard/stats</code> returns threat, event, session and decoy-key counts. The dashboard route requires the <code>X-Admin-Key</code> header.</p><p><code>GET /reports/statistics</code> returns report totals, threat distribution and Ollama/fallback source counts.</p></div></details>
	</div>
}

function Metric({ label, value, note, icon: Icon, paused }) {
	return <article className="metric-tile" onPointerMove={updateSpotlight}><div className="metric-label"><Icon size={15} />{label}</div><strong><CountUp value={value ?? '—'} paused={paused} /></strong><span className="metric-meta-pill">{note}</span></article>
}

function updateSpotlight(event) {
	if (event.pointerType === 'touch') return
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}

function buildDemoTrend(total, period) {
	const profile = [0.28, 0.33, 0.26, 0.39, 0.34, 0.48, 0.42, 0.36, 0.53, 0.45, 0.61, 0.51, 0.72, 0.57, 0.68, 0.55, 0.83, 0.7, 0.9, 0.76]
	const periodScale = period === '24 HOURS' ? 1 : period === '7 DAYS' ? 1.25 : 1.5
	return profile.map((factor) => Math.max(1, Math.round((Number(total) || 1) * factor * periodScale)))
}

export function EnvironmentSettings({ session, preferences, onUpdatePreferences, reducedMotion }) {
	const apiUrl = import.meta.env.VITE_API_BASE_URL || ''
	const explicitSocketUrl = import.meta.env.VITE_WS_URL || ''
	const socketUrl = explicitSocketUrl || (apiUrl ? `${apiUrl.replace(/^http/, 'ws').replace(/\/$/, '')}/ws/alerts` : '')
	const mode = backendConfigured ? 'LIVE BACKEND' : 'DEMO MODE'
	return <div className="page-content settings-page">
		<div className="page-heading"><div><span className="eyebrow">WORKSPACE / SETTINGS</span><h1>Environment and preferences.</h1><p>Review connection settings and tune this browser’s alert and display behavior.</p></div><span className="demo-tag">{mode}</span></div>
		<div className="settings-grid">
			<section className="dashboard-panel settings-panel"><div className="panel-title"><div><span className="eyebrow">ENVIRONMENT</span><h2>API & WebSocket configuration</h2></div><MonitorCog size={17} /></div><p className="settings-intro">Read-only values supplied by the Vite environment. No keys or credentials are displayed.</p><ConfigValue label="API base URL" value={safeUrl(apiUrl)} /><ConfigValue label="WebSocket URL" value={safeUrl(socketUrl)} /><ConfigValue label="Current mode" value={mode} /><span className="settings-note">WebSocket URL is derived from the API URL when <code>VITE_WS_URL</code> is not set.</span></section>
			<section className="dashboard-panel settings-panel"><div className="panel-title"><div><span className="eyebrow">ALERTS & DISPLAY</span><h2>Browser preferences</h2></div><Bell size={17} /></div><PreferenceToggle label="Live alert feed" description="Connect to the alert stream when Admin access and a backend are available." checked={preferences.liveAlerts} onChange={(value) => onUpdatePreferences({ liveAlerts: value })} /><PreferenceToggle label="Action banners" description="Show success and error messages from dashboard actions." checked={preferences.actionToasts} onChange={(value) => onUpdatePreferences({ actionToasts: value })} /><PreferenceToggle label="Pause wave with telemetry" description="Keep the mesh moving when telemetry is paused if this is turned off." checked={preferences.syncWaveWithTelemetry} onChange={(value) => onUpdatePreferences({ syncWaveWithTelemetry: value })} /><PreferenceToggle label="Reduced motion" description={reducedMotion && !preferences.reduceMotion ? 'The operating system is enforcing reduced motion.' : 'Reduce decorative motion in this app. The operating system preference always takes priority.'} checked={Boolean(preferences.reduceMotion)} onChange={(value) => onUpdatePreferences({ reduceMotion: value })} /><label className="settings-control-row stats-default"><span><strong>Statistics default window</strong><small>Applied whenever Statistics opens.</small></span><select aria-label="Default Statistics time window" value={preferences.defaultStatsWindow} onChange={(event) => onUpdatePreferences({ defaultStatsWindow: event.target.value })}><option>24 HOURS</option><option>7 DAYS</option><option>30 DAYS</option></select></label></section>
			<section className="dashboard-panel settings-panel"><div className="panel-title"><div><span className="eyebrow">CURRENT SESSION</span><h2>Role and session</h2></div><UserRound size={17} /></div><ConfigValue label="Signed-in account" value={session.email || 'Email unavailable'} /><ConfigValue label="Assigned role" value={session.role} /><ConfigValue label="Session state" value={session.roleAssigned ? 'ACTIVE · ROLE ASSIGNED' : 'PENDING · UNASSIGNED'} /><div className="settings-note backend-role-note">Production role assignment must be checked by the backend. This demo’s selected role is not proof of server authorization.</div></section>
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
