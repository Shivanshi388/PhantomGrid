import { AlertTriangle, Check, Info, X } from 'lucide-react'

export default function AlertBanner({ message, tone = 'info', onDismiss }) {
	const Icon = tone === 'success' ? Check : tone === 'warning' ? AlertTriangle : Info
	return <div className={`alert-banner alert-${tone}`} role="status"><Icon size={16} /><span>{message}</span>{onDismiss && <button aria-label="Dismiss message" onClick={onDismiss}><X size={15} /></button>}</div>
}
