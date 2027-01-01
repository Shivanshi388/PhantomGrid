import { ArrowUpRight, ShieldAlert } from 'lucide-react'

export default function ThreatCard({ threat, onSelect }) {
	const severity = (threat.severity || threat.threat_level || 'MEDIUM').toLowerCase()
	return <button className={`threat-row severity-row-${severity}`} onPointerMove={updateSpotlight} onClick={() => onSelect?.(threat)}><span className={`severity-mark severity-${severity}`}><ShieldAlert size={15} /></span><span className="threat-copy"><strong>{threat.threat_type || threat.attack_type || threat.event_type || 'Suspicious activity'}</strong><small>{threat.description || threat.evidence_summary || threat.source_ip || 'Sample event'}</small></span><span className={`severity-text severity-${severity}`}>{severity.toUpperCase()}</span><ArrowUpRight size={14} /></button>
}

function updateSpotlight(event) {
	const rect = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`)
}
