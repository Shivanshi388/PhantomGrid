import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Ban, Database, FileText, Fingerprint, GitBranch, Link2, Network, ShieldAlert } from 'lucide-react'
import { adminApiConfigured, api, backendConfigured } from '../services/api.js'

const nodes = [
	{ id: 'session', label: 'Session R-204', type: 'SESSION', x: 120, y: 210, copy: 'Isolated sample session diverted from a suspicious signal.' },
	{ id: 'signal', label: 'Bad link', type: 'SIGNAL', x: 270, y: 92, copy: 'A fabricated payment link was included in the sample conversation.' },
	{ id: 'canary', label: 'Canary PG-7A91', type: 'CANARY', x: 290, y: 330, copy: 'Unique session-scoped marker placed in a sample file.' },
	{ id: 'record', label: 'Clue record 0081', type: 'RECORD', x: 500, y: 210, copy: 'Composite key deduplicates this sample clue across regions.' },
	{ id: 'region', label: 'Region B link', type: 'REGION', x: 670, y: 92, copy: 'Cross-region sample link for reviewing clue relationships.' },
]
const edges = [['session', 'signal'], ['session', 'canary'], ['signal', 'record'], ['canary', 'record'], ['record', 'region']]

export default function ThreatDetails() {
	const [selected, setSelected] = useState(nodes[0])
	const [filter, setFilter] = useState('ALL CLUES')
	const filteredNodes = filter === 'CANARY TAGS' ? nodes.filter((node) => node.type === 'CANARY') : filter === 'CROSS-REGION' ? nodes.filter((node) => node.type === 'REGION' || node.type === 'RECORD') : nodes
	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">INTELLIGENCE / CLUE GRAPH</span><h1>Follow the thread.</h1><p>Follow sample signals, session tags and linked records from one region to another.</p></div><span className="demo-tag">DEMO MODE · LOCAL</span></div>
		<div className="graph-toolbar"><div className="segmented-control" role="group" aria-label="Filter clue graph">{['ALL CLUES', 'CANARY TAGS', 'CROSS-REGION'].map((item) => <button type="button" key={item} className={filter === item ? 'selected' : ''} aria-pressed={filter === item} onPointerMove={updateSpotlight} onClick={() => setFilter(item)}>{item}</button>)}</div><div className="graph-legend" aria-label="Graph node types"><span className="graph-legend-item"><i className="legend-session" aria-hidden="true" />Session</span><span className="graph-legend-item"><i className="legend-signal" aria-hidden="true" />Signal</span><span className="graph-legend-item"><i className="legend-canary" aria-hidden="true" />Canary</span><span className="graph-legend-item"><i className="legend-record" aria-hidden="true" />Record</span><span className="graph-legend-item"><i className="legend-region" aria-hidden="true" />Region</span></div></div>
		<div className="graph-layout"><section className="dashboard-panel graph-panel"><div className="panel-title"><div><span className="eyebrow">SAMPLE CLUE LINKS</span><h2>How the clues connect</h2></div><Network size={17} /></div><div className="graph-canvas"><svg viewBox="0 0 750 420" role="img" aria-label="Illustrative sample clue graph"><defs><linearGradient id="edge-glow"><stop stopColor="#C65328" stopOpacity=".72" /><stop offset=".5" stopColor="#D99521" stopOpacity=".65" /><stop offset="1" stopColor="#447854" stopOpacity=".62" /></linearGradient></defs>{edges.map(([from, to]) => { const a = nodes.find((node) => node.id === from); const b = nodes.find((node) => node.id === to); return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="graph-edge" /> })}{nodes.map((node) => <g key={node.id} className={`graph-node graph-${node.type.toLowerCase()} ${filteredNodes.includes(node) ? '' : 'muted'} ${selected.id === node.id ? 'chosen' : ''}`} role="button" tabIndex="0" aria-label={`Select ${node.label}`} onClick={() => setSelected(node)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setSelected(node) }}><circle cx={node.x} cy={node.y} r={selected.id === node.id ? 24 : 18} /><text x={node.x} y={node.y + 44} textAnchor="middle">{node.label}</text></g>)}</svg><div className="graph-caption"><span><Database size={13} />Linked by source, clue and session</span><span><Link2 size={13} />Sample region-to-region match</span></div></div></section>
		<aside className="dashboard-panel clue-detail"><span className="eyebrow">SELECTED CLUE</span><span className={`clue-type clue-${selected.type.toLowerCase()}`}>{selected.type}</span><h2>{selected.label}</h2><p>{selected.copy}</p><div className="detail-divider" /><div className="clue-metadata"><span>STORAGE <strong>Local sample</strong></span><span>REGION <strong>Region A / B</strong></span><span>DEDUP <strong>Composite key</strong></span></div><button type="button" className="text-link" onClick={() => setSelected(nodes[(nodes.indexOf(selected) + 1) % nodes.length])}>Next linked clue <ArrowRight size={14} /></button></aside></div>
		<details className="api-drawer"><summary>Sample graph schema</summary><div className="api-drawer-content"><p>Review the relationships between signals, sessions, canary tags, event records and regions.</p></div></details>
		<div className="safety-note"><ShieldAlert size={16} /><span>Explore how sample signals, session tags and records connect through the review workflow.</span></div>
		<div className="graph-footnote"><Fingerprint size={14} />Unique canary tags are generated per sample session. No real attacker identifiers appear here.</div>
	</div>
}

function updateSpotlight(event) {
	if (event.pointerType === 'touch') return
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}

const DEMO_DETAIL_RECORDS = {
	'd-1': { id: 'd-1', event_id: 'PG-DEMO-0081', threat_type: 'DECOY_KEY_ACCESS', severity: 'CRITICAL', description: 'Sample canary key requested in an isolated test room.', source_ip: '198.51.100.42', session_id: 'R-204', status: 'SIMULATED', canary_tag: 'PG-7A91', detected_at: new Date(Date.now() - 1000 * 60 * 8).toISOString() },
	'd-2': { id: 'd-2', event_id: 'PG-DEMO-0078', threat_type: 'ADMIN_ROUTE_PROBE', severity: 'HIGH', description: 'Repeated hidden admin-route probe in sample traffic.', source_ip: '203.0.113.18', session_id: 'R-187', status: 'SIMULATED', canary_tag: 'PG-33C4', detected_at: new Date(Date.now() - 1000 * 60 * 39).toISOString() },
	'd-3': { id: 'd-3', event_id: 'PG-DEMO-0074', threat_type: 'SUSPICIOUS_LOGIN', severity: 'MEDIUM', description: 'Credential reuse pattern in a fabricated decoy room.', source_ip: '192.0.2.73', status: 'SIMULATED', detected_at: new Date(Date.now() - 1000 * 60 * 90).toISOString() },
	'PG-0081': { id: 'PG-0081', event_id: 'PG-0081', threat_type: 'DECOY_KEY_ACCESS', severity: 'CRITICAL', description: 'Sample canary key accessed inside isolated room R-204.', source_ip: '198.51.100.42', session_id: 'R-204', status: 'SIMULATED', canary_tag: 'PG-7A91', created_at: new Date(Date.now() - 1000 * 60 * 8).toISOString() },
	'PG-0078': { id: 'PG-0078', event_id: 'PG-0078', threat_type: 'ADMIN_ROUTE_PROBE', severity: 'HIGH', description: 'Hidden admin route probe reproduced in sample traffic.', source_ip: '203.0.113.18', session_id: 'R-187', status: 'SIMULATED', canary_tag: 'PG-33C4', created_at: new Date(Date.now() - 1000 * 60 * 39).toISOString() },
	'PG-0074': { id: 'PG-0074', event_id: 'PG-0074', threat_type: 'SUSPICIOUS_LOGIN', severity: 'MEDIUM', description: 'Repeated credential attempt pattern in fake room.', source_ip: '192.0.2.73', status: 'SIMULATED', created_at: new Date(Date.now() - 1000 * 60 * 90).toISOString() },
}

export function ThreatDetailView({ session, recordAudit, setNotice }) {
	const { threatId } = useParams()
	const location = useLocation()
	const navigate = useNavigate()
	const navigationThreat = location.state?.threat
	const [threat, setThreat] = useState(navigationThreat || DEMO_DETAIL_RECORDS[threatId] || null)
	const [dataSource, setDataSource] = useState(location.state?.dataSource || 'DEMO MODE · LOCAL')
	const [loading, setLoading] = useState(!navigationThreat && backendConfigured)
	const [loadError, setLoadError] = useState('')
	const [report, setReport] = useState(location.state?.report || null)
	const [reportSource, setReportSource] = useState(location.state?.report ? 'LIVE BACKEND' : '')
	const [reportMessage, setReportMessage] = useState('')
	const [reportLoading, setReportLoading] = useState(false)
	const [showBlockConfirmation, setShowBlockConfirmation] = useState(false)
	const [blockLoading, setBlockLoading] = useState(false)
	const [blockMessage, setBlockMessage] = useState('')
	const [blockError, setBlockError] = useState('')

	useEffect(() => {
		let active = true
		setReport(location.state?.report || null)
		setReportSource(location.state?.report ? 'LIVE BACKEND' : '')
		setReportMessage('')
		setLoadError('')
		if (navigationThreat) {
			setThreat(navigationThreat)
			setDataSource(location.state?.dataSource || 'DEMO MODE · LOCAL')
			setLoading(false)
			return () => { active = false }
		}
		const localRecord = DEMO_DETAIL_RECORDS[threatId] || null
		if (!backendConfigured) {
			setThreat(localRecord)
			setDataSource('DEMO MODE · LOCAL')
			setLoading(false)
			return () => { active = false }
		}
		setLoading(true)
		const requests = session.role === 'Admin'
			? Promise.all([api.getThreats(session.role, 100), api.getEvents(session.role, 100), api.getReports(session.role, 100)])
			: api.getReports(session.role, 100).then((reports) => [[], [], reports])
		requests.then(([threats, events, reports]) => {
			if (!active) return
			const records = [...threats, ...events, ...reports]
			const found = records.find((item) => [item.id, item.event_id, `EV-${item.id}`, `RP-${item.id}`].some((id) => String(id) === threatId))
			if (found) {
				setThreat(found)
				setDataSource('LIVE BACKEND')
			} else {
				setThreat(localRecord)
				setDataSource('DEMO MODE · LOCAL')
				if (!localRecord) setLoadError('No event or report record was found for this ID.')
			}
		}).catch((error) => {
			if (!active) return
			setThreat(localRecord)
			setDataSource('DEMO MODE · LOCAL')
			setLoadError(`${error.message} Showing sample data where available.`)
		}).finally(() => { if (active) setLoading(false) })
		return () => { active = false }
	}, [threatId, session.role, navigationThreat, location.state])

	const sourceIp = threat?.source_ip || threat?.sourceIp || ''
	const sessionId = threat?.session_id || threat?.sessionId || threat?.session?.id || threat?.details?.session_id || ''
	const eventId = threat?.event_id || threat?.id || threatId
	const eventType = threat?.threat_type || threat?.event_type || threat?.attack_type || 'Suspicious activity'
	const severity = String(threat?.severity || threat?.threat_level || 'LOW').toUpperCase()
	const status = getThreatStatus(threat?.status, dataSource)
	const canaryTag = threat?.canary_tag || threat?.details?.canary_tag || threat?.event_data?.canary_tag || (threat?.details?.decoy_key_id ? `Decoy key ${threat.details.decoy_key_id}` : 'No canary tag linked')
	const canBlockSource = session.role === 'Admin' && sourceIp && sourceIp !== 'Report' && sourceIp !== '—'
	const isLiveRecord = dataSource.includes('BACKEND')

	const generateReport = async () => {
		if (session.role !== 'Admin') {
			recordAudit?.('Rejected security report generation for non-Admin role')
			setReportMessage('Generating a security report requires Admin access.')
			return
		}
		setReportLoading(true)
		setReportMessage('')
		try {
			if (!backendConfigured || !isLiveRecord) {
				setReport(demoSecurityReport(threat, eventType, severity))
				setReportSource('DEMO MODE · LOCAL')
				setReportMessage('A sample security report is ready for review.')
				recordAudit?.('Prepared local sample security report')
				return
			}
			const result = await api.generateReport(session.role, [{ event_type: eventType, description: threat.description || eventType }])
			setReport(result)
			setReportSource(result.source === 'fallback' ? 'LIVE BACKEND · FALLBACK' : 'LIVE BACKEND · OLLAMA')
			setReportMessage(result.source === 'fallback' ? 'Ollama fallback report returned.' : 'Ollama report returned.')
			recordAudit?.('Generated backend security report')
		} catch (error) {
			if (/\b401\b|\b403\b/.test(error.message)) {
				setReportMessage(error.message)
			} else {
				setReport(demoSecurityReport(threat, eventType, severity))
				setReportSource('DEMO MODE · LOCAL FALLBACK')
				setReportMessage('Sample summary prepared for this event.')
			}
		} finally {
			setReportLoading(false)
		}
	}

	const confirmBlock = async () => {
		if (session.role !== 'Admin') {
			recordAudit?.('Rejected source-IP block for non-Admin role')
			setBlockError('Blocking a source IP requires Admin access.')
			return
		}
		setBlockLoading(true)
		setBlockError('')
		try {
			if (!backendConfigured || !isLiveRecord) {
				setThreat((current) => ({ ...current, status: 'BLOCKED' }))
				setBlockMessage('DEMO MODE · Source block simulation recorded for this session.')
				recordAudit?.('Simulated local source-IP block')
			} else {
				const result = await api.blockIp(session.role, sourceIp, `Threat ${eventId}: ${eventType}`)
				setThreat((current) => ({ ...current, status: 'BLOCKED' }))
				setBlockMessage(`${result.message || 'Source IP blocked'}${result.block?.id ? ` · Server block ${result.block.id}` : ''}`)
				recordAudit?.(`Blocked source IP for threat ${eventId}`)
			}
			setShowBlockConfirmation(false)
		} catch (error) {
			setBlockError(error.message)
		} finally {
			setBlockLoading(false)
		}
	}

	if (loading) return <div className="page-content"><div className="dashboard-panel threat-detail-empty">Loading threat details…</div></div>
	if (!threat) return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">THREAT DETAILS</span><h1>Record not found.</h1><p>{loadError || 'No record was supplied for this detail view.'}</p></div><span className="demo-tag">DEMO MODE · LOCAL</span></div><button className="button button-secondary" onClick={() => navigate('/records')}><ArrowLeft size={14} />Back to records</button></div>

	return <div className="page-content"><div className="page-heading"><div><span className="eyebrow">THREAT DETAILS / {String(eventId)}</span><h1>{eventType.replaceAll('_', ' ')}</h1><p>{threat.description || 'No additional description was recorded.'}</p></div><span className="demo-tag">{isLiveRecord ? 'LIVE BACKEND' : 'DEMO MODE · SAMPLE DATA'}</span></div>
		{loadError && <div className="alert-banner alert-warning" role="status"><ShieldAlert size={15} /><span>{loadError}</span></div>}
		{blockMessage && <div className="alert-banner alert-success" role="status">{blockMessage}</div>}
		<div className="threat-detail-layout"><section className="dashboard-panel threat-detail-main"><div className="panel-title"><div><span className="eyebrow">EVENT {eventId}</span><h2>Detection summary</h2></div><span className={`severity-text severity-${severity.toLowerCase()}`}>{severity}</span></div><div className="threat-detail-fields"><div><dt>DETECTION TYPE</dt><dd>{eventType}</dd></div><div><dt>STATUS</dt><dd><span className={`threat-status is-${status.toLowerCase()}`}>{status}</span></dd></div><div><dt>SOURCE IP</dt><dd>{sourceIp || 'Not recorded'}</dd></div><div><dt>SESSION</dt><dd>{sessionId || 'Not linked'}</dd></div><div><dt>TIMESTAMP</dt><dd>{formatThreatDate(threat.detected_at || threat.created_at || threat.timestamp)}</dd></div><div><dt>CANARY TAG</dt><dd>{canaryTag}</dd></div></div><div className="threat-detail-actions">{['Admin', 'Analyst'].includes(session.role) && <button className="button button-secondary" onClick={() => navigate(sessionId ? `/decoys?room=${encodeURIComponent(sessionId)}` : '/decoys')}><ArrowRight size={14} />{sessionId ? `Open decoy room ${sessionId}` : 'Open decoy rooms'}</button>}{session.role === 'Admin' ? <button className="button button-primary" onClick={generateReport} disabled={reportLoading}><FileText size={14} />{reportLoading ? 'Preparing report…' : report ? 'Refresh security report' : 'Generate AI Security Report'}</button> : <button className="button button-secondary" onClick={() => navigate('/records')}><FileText size={14} />View security reports</button>}{canBlockSource && <button className="button button-danger" onClick={() => { setBlockError(''); setShowBlockConfirmation(true) }} disabled={status === 'Blocked' || blockLoading}><Ban size={14} />{status === 'Blocked' ? 'Source blocked' : 'Block source IP'}</button>}</div>{blockError && <p className="threat-error" role="alert">{blockError}</p>}</section>
			<aside className="dashboard-panel"><div className="panel-title"><div><span className="eyebrow">SECURITY REPORT</span><h2>{report ? 'Report summary' : 'Report availability'}</h2></div><span className="demo-tag">{reportSource || 'NOT GENERATED'}</span></div>{report ? <div className="threat-report"><h3>{report.attack_type || eventType}</h3><p>{report.evidence_summary || report.description || 'No evidence summary was returned.'}</p>{Array.isArray(report.recommended_defensive_actions) && <ul>{report.recommended_defensive_actions.map((action) => <li key={action}>{action}</li>)}</ul>}</div> : <div className="empty-state">Generate or open the associated report to review its summary.</div>}{reportMessage && <p className="settings-note" role="status">{reportMessage}</p>}</aside></div>
		{showBlockConfirmation && <div className="modal-backdrop" role="presentation"><section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="block-threat-title"><span className="eyebrow">SESSION BLOCKING</span><h2 id="block-threat-title">Block this source IP?</h2><p>{sourceIp} will be submitted to the backend block endpoint. In Demo Mode this action is local only.</p>{blockError && <p className="threat-error" role="alert">{blockError}</p>}<div className="modal-actions"><button className="button button-quiet" onClick={() => setShowBlockConfirmation(false)} disabled={blockLoading}>Cancel</button><button className="button button-danger" onClick={confirmBlock} disabled={blockLoading}>{blockLoading ? 'Blocking…' : 'Confirm block'}</button></div></section></div>}
	</div>
}

function getThreatStatus(value, source) {
	const status = String(value || '').toUpperCase()
	if (status.includes('BLOCK')) return 'Blocked'
	if (status.includes('DIVERT')) return 'Diverted'
	if (status === 'SIMULATED' || source.includes('DEMO')) return 'Simulated'
	return 'Active'
}

function formatThreatDate(value) {
	if (!value) return 'Not recorded'
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleString()
}

function demoSecurityReport(threat, eventType, severity) {
	return {
		threat_level: severity,
		attack_type: eventType,
		observed_behaviour: [threat.description || 'Sample activity in an isolated demo room.'],
		potential_attacker_objective: ['Illustrative sample objective only.'],
		recommended_defensive_actions: ['Review the linked sample clues.', 'Keep real records isolated from the demo.'],
		confidence: 'LOW',
		evidence_summary: 'Local demonstration summary; no live security analysis was performed.',
		source: 'fallback',
	}
}
