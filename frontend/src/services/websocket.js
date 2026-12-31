import { api, adminApiConfigured, websocketConfigured } from './api.js'

export function connectThreatAlerts(onMessage, onStatus = () => {}, role) {
	if (role !== 'Admin' || !adminApiConfigured || !websocketConfigured) {
		onStatus('DEMO')
		return () => {}
	}
	let stopped = false
	let socket = null
	let retryTimer = null
	let retryCount = 0

	const scheduleReconnect = () => {
		if (stopped || retryTimer) return
		onStatus('RECONNECTING')
		const delay = Math.min(1000 * (2 ** retryCount), 30000)
		retryCount = Math.min(retryCount + 1, 5)
		retryTimer = window.setTimeout(() => {
			retryTimer = null
			connect()
		}, delay)
	}
	const connect = async () => {
		if (stopped) return
		onStatus('RECONNECTING')
		try {
			const { token } = await api.issueWebSocketToken(role)
			if (stopped) return
			socket = new WebSocket(api.getWebSocketUrl(role), ['phantomgrid', `pg-auth.${token}`])
			socket.addEventListener('open', () => {
				retryCount = 0
				onStatus('LIVE')
			})
			socket.addEventListener('message', (event) => {
				try { onMessage(JSON.parse(event.data)) } catch { /* Ignore malformed alert frames. */ }
			})
			socket.addEventListener('close', scheduleReconnect)
			socket.addEventListener('error', () => socket?.close())
		} catch {
			scheduleReconnect()
		}
	}

	connect()
	return () => {
		stopped = true
		if (retryTimer) window.clearTimeout(retryTimer)
		socket?.close()
	}
}
