export default function StatusIndicator({ label, value = 'Operational', tone = 'active' }) {
	return <div className={`status-indicator status-${tone}`}><span className="status-light" /><span className="status-label">{label}</span><strong>{value}</strong></div>
}
