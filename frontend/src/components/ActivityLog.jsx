import { Clock3 } from 'lucide-react'

export default function ActivityLog({ items = [], emptyMessage = 'No activity recorded yet.' }) {
	if (!items.length) return <div className="empty-state"><Clock3 size={17} /><span>{emptyMessage}</span></div>
	return <ol className="activity-list">{items.map((item, index) => <li key={item.id ?? `${item.timestamp ?? item.createdAt}-${index}`}><span className={`activity-marker ${item.marker || ''}`} /><div className="activity-content"><strong>{item.title || item.label || item.event_type || item.type || 'Loop activity'}</strong><span>{item.description || item.detail || item.path || 'Sample activity in the isolated demo environment.'}</span></div><time>{formatTime(item.timestamp || item.createdAt || item.created_at)}</time></li>)}</ol>
}

function formatTime(value) {
	if (!value) return 'NOW'
	const date = new Date(value)
	return Number.isNaN(date.getTime()) ? 'NOW' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
