import { useEffect, useMemo, useState } from 'react'
import { Archive, Download, FileText, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import ActivityLog from '../components/ActivityLog.jsx'
import { backendConfigured, api } from '../services/api.js'

const sampleRecords = [
	{ id: 'PG-0081', event_type: 'DECOY_KEY_ACCESS', severity: 'CRITICAL', description: 'Sample canary key accessed inside isolated room R-204.', source_ip: '198.51.100.42', created_at: new Date(Date.now() - 1000 * 60 * 8).toISOString(), kind: 'DETECTION' },
	{ id: 'PG-0078', event_type: 'ADMIN_ROUTE_PROBE', severity: 'HIGH', description: 'Hidden admin route probe reproduced in sample traffic.', source_ip: '203.0.113.18', created_at: new Date(Date.now() - 1000 * 60 * 39).toISOString(), kind: 'DETECTION' },
	{ id: 'PG-0074', event_type: 'SUSPICIOUS_LOGIN', severity: 'MEDIUM', description: 'Repeated credential attempt pattern in fake room.', source_ip: '192.0.2.73', created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString(), kind: 'DETECTION' },
]

export default function SecurityReports({ mode = 'records', auditEntries = [], recordAudit, setNotice, session }) {
	if (mode === 'audit') return <AuditLogs entries={auditEntries} recordAudit={recordAudit} />
	return <Records session={session} setNotice={setNotice} recordAudit={recordAudit} />
}

function Records({ session, setNotice, recordAudit }) {
	const navigate = useNavigate()
	const [searchParams, setSearchParams] = useSearchParams()
	const [records, setRecords] = useState(sampleRecords)
	const [query, setQuery] = useState('')
	const [severity, setSeverity] = useState(() => ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].includes(searchParams.get('severity')) ? searchParams.get('severity') : 'ALL SEVERITIES')
	const [source, setSource] = useState('DEMO MODE · LOCAL')
	const filtered = useMemo(() => records.filter((record) => {
		const text = `${record.id} ${record.event_type} ${record.description} ${record.source_ip}`.toLowerCase()
		return text.includes(query.toLowerCase()) && (severity === 'ALL SEVERITIES' || record.severity === severity)
	}), [records, query, severity])
	useEffect(() => {
		if (!backendConfigured) return
		const requests = session.role === 'Admin'
			? Promise.all([api.getEvents(session.role, 100), api.getReports(session.role, 50)])
			: api.getReports(session.role, 50).then((reports) => [[], reports])
		requests.then(([events, reports]) => {
			setRecords([...events.map((event) => ({ ...event, id: `EV-${event.id}`, severity: event.threat_id ? 'HIGH' : 'LOW', kind: 'DETECTION' })), ...reports.map((report) => ({ ...report, id: `RP-${report.id}`, event_type: report.attack_type, description: report.evidence_summary, source_ip: 'Report', kind: 'REPORT' }))])
			setSource('LIVE BACKEND')
		}).catch(() => setSource('DEMO MODE · LOCAL'))
	}, [setNotice])
	const exportRecords = () => {
		const content = [Object.keys(filtered[0] || { id: '', event_type: '', severity: '', description: '', source_ip: '', created_at: '' }).join(','), ...filtered.map((row) => Object.values(row).map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))].join('\n')
		exportFile('phantom-grid-records.csv', content, 'text/csv')
		recordAudit?.('Exported filtered clue records')
		setNotice?.({ message: `${filtered.length} filtered records exported.`, tone: 'success' })
	}
	const openRecord = (record) => {
		const threat = {
			...record,
			event_id: record.event_id || record.id,
			threat_type: record.event_type || record.attack_type,
			severity: record.severity || record.threat_level || 'LOW',
			detected_at: record.detected_at || record.created_at,
			status: record.status || (source.includes('DEMO') ? 'SIMULATED' : 'ACTIVE'),
		}
		navigate(`/threats/${encodeURIComponent(record.id)}`, { state: { threat, dataSource: source, report: record.kind === 'REPORT' ? record : null } })
	}
	const handleRecordKey = (event, record) => {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault()
			openRecord(record)
		}
	}
	const updateSeverity = (value) => {
		setSeverity(value)
		const next = new URLSearchParams(searchParams)
		if (value === 'ALL SEVERITIES') next.delete('severity')
		else next.set('severity', value)
		setSearchParams(next, { replace: true })
	}
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">INTELLIGENCE / RECORDS</span><h1>Live threat monitoring.</h1><p>Search the sample records, narrow the list and export them for review.</p></div><span className="data-source"><span className="live-dot" />{source}</span></div>
		<section className="dashboard-panel records-panel"><div className="records-toolbar"><label className="search-field"><Search size={15} /><input aria-label="Search records" placeholder="Search clues, IDs, descriptions…" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="filter-select"><SlidersHorizontal size={14} /><select aria-label="Filter by severity" value={severity} onChange={(event) => updateSeverity(event.target.value)}><option>ALL SEVERITIES</option><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option></select></label><button className="button button-secondary" onClick={exportRecords}><Download size={14} />Export CSV</button></div><div className="table-scroll"><table className="data-table"><thead><tr><th>RECORD</th><th>EVENT / REPORT</th><th>SEVERITY</th><th>DESCRIPTION</th><th>SOURCE</th><th>RECORDED</th></tr></thead><tbody>{filtered.map((record) => <tr key={record.id} className="clickable-record" tabIndex={0} onPointerMove={updateRecordSpotlight} onClick={() => openRecord(record)} onKeyDown={(event) => handleRecordKey(event, record)}><td className="mono-cell">{record.id}</td><td><span className="record-kind">{record.kind || 'EVENT'}</span><strong>{record.event_type || record.attack_type}</strong></td><td><span className={`severity-text severity-${String(record.severity || record.threat_level || 'LOW').toLowerCase()}`}>{record.severity || record.threat_level || 'LOW'}</span></td><td>{record.description || record.evidence_summary}</td><td className="mono-cell">{record.source_ip || '—'}</td><td>{record.created_at ? new Date(record.created_at).toLocaleString() : '—'}</td></tr>)}</tbody></table>{!filtered.length && <div className="empty-state"><Archive size={17} />No records match the current search and filters.</div>}</div><div className="table-foot"><span>{filtered.length} records shown</span><span>Demo values are labeled; backend fields follow verified response schemas.</span></div></section>
		<section className="dashboard-panel report-summary"><div><span className="eyebrow">REPORT EXPORT</span><h2>Structured review summaries</h2><p>Export the filtered sample records or review the report format.</p></div><FileText size={21} /></section>
		<details className="api-drawer"><summary>API and report response schema</summary><div className="api-drawer-content"><p><code>POST /reports/generate</code> accepts an <code>events</code> array with <code>event_type</code> and <code>description</code>.</p><p>The response includes threat level, attack type, observed behaviour, attacker objectives, defensive actions, confidence, evidence summary, source and creation time.</p></div></details>
	</div>
}

function updateRecordSpotlight(event) {
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}

function AuditLogs({ entries, recordAudit }) {
	const exportAudit = () => {
		const content = JSON.stringify({ source: 'Local demo audit log', exported_at: new Date().toISOString(), entries }, null, 2)
		exportFile('phantom-grid-audit-demo.json', content, 'application/json')
		recordAudit?.('Exported local audit log')
	}
	const demoItems = entries.length ? entries : [{ id: 'audit-default', label: 'Demo audit log initialized', description: 'Role and demo actions are recorded locally in this browser.', createdAt: new Date().toISOString() }]
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">GOVERNANCE / AUDIT LOGS</span><h1>Review recent actions.</h1><p>Role changes, local simulation controls and exports are saved in this browser.</p></div><button className="button button-secondary" onClick={exportAudit}><Download size={14} />Export audit JSON</button></div><section className="dashboard-panel audit-panel"><div className="panel-title"><div><span className="eyebrow">BROWSER-PERSISTED ACTIVITY</span><h2>{entries.length} recorded actions</h2></div><span className="demo-tag">DEMO MODE · LOCAL</span></div><ActivityLog items={demoItems} emptyMessage="No local actions have been recorded." /><div className="audit-foot"><ShieldCheck size={15} />Recent role and demo activity for this browser session.</div></section><details className="api-drawer"><summary>Audit data details</summary><div className="api-drawer-content"><p>Each entry contains a label, time and local-demo source for this browser session.</p></div></details></div>
}

function exportFile(filename, content, type) {
	const url = URL.createObjectURL(new Blob([content], { type }))
	const anchor = document.createElement('a')
	anchor.href = url
	anchor.download = filename
	anchor.click()
	URL.revokeObjectURL(url)
}
