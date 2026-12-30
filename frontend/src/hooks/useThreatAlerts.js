import { useEffect, useRef, useState } from 'react'
import { connectThreatAlerts } from '../services/websocket.js'
import { adminApiConfigured } from '../services/api.js'

export default function useThreatAlerts(onAlert, role, enabled = true) {
	const onAlertRef = useRef(onAlert)
	onAlertRef.current = onAlert
	const [connectionHealth, setConnectionHealth] = useState('DEMO')
	const [lastSynced, setLastSynced] = useState(null)
	useEffect(() => {
		if (!enabled) {
			setConnectionHealth('PAUSED')
			return undefined
		}
		if (role !== 'Admin' || !adminApiConfigured) {
			setConnectionHealth('DEMO')
			return undefined
		}
		let active = true
		const disconnect = connectThreatAlerts((alert) => {
			if (!active) return
			onAlertRef.current(alert)
			setLastSynced(new Date().toISOString())
		}, (health) => {
			if (!active) return
			setConnectionHealth(health)
			if (health === 'LIVE') setLastSynced(new Date().toISOString())
		}, role)
		return () => { active = false; disconnect() }
	}, [role, enabled])
	return { connectionHealth, lastSynced }
}
