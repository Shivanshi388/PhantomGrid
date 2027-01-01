const baseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const configuredWebSocketUrl = (import.meta.env.VITE_WS_URL || '').replace(/\/$/, '')
const assignedRoles = ['Admin', 'Analyst', 'Auditor']

/** @typedef {'Admin' | 'Analyst' | 'Auditor'} AssignedRole */
/** @typedef {{id: number, threat_id: number | null, source_ip: string, event_type: string, path: string | null, method: string | null, description: string | null, created_at: string}} SecurityEventResponse */
/** @typedef {{id: number, source_ip: string, threat_type: string, severity: string, description: string | null, status: string, detected_at: string}} ThreatResponse */
/** @typedef {{id: number, threat_level: string, attack_type: string, observed_behaviour: string[], potential_attacker_objective: string[], recommended_defensive_actions: string[], confidence: string, evidence_summary: string, source: 'ollama' | 'fallback', created_at: string}} ReportResponse */
/** @typedef {{id: number, label: string | null, decoy_type: string, is_active: boolean, created_at: string}} DecoyKeyResponse */
/** @typedef {{id: number, source_ip: string, status: string, activity_count: number, started_at: string, last_activity: string}} SessionResponse */

export const backendConfigured = Boolean(baseUrl)
export const adminApiConfigured = backendConfigured
export const websocketConfigured = Boolean(configuredWebSocketUrl || baseUrl)

/** @typedef {{id: string, source: string, state: string, count: number, tag: string, transcript: string[]}} DecoyRoomTranscript */
/** @type {DecoyRoomTranscript[]} */
const DEMO_ROOM_TRANSCRIPTS = [
	{ id: 'R-204', source: '198.51.100.42', state: 'STALLING', count: 8, tag: 'CANARY / PG-7A91', transcript: ['Helper: I may have opened the wrong page. Could you send that link again?', 'Visitor: Use the secure-pay.example.test form and enter code 482091.', 'Helper: I see it. Is the sample invoice number PG-204-81 the one you mean?'] },
	{ id: 'R-187', source: '203.0.113.18', state: 'OBSERVING', count: 3, tag: 'CANARY / PG-33C4', transcript: ['Visitor: /admin/backup responds differently than the home page.', 'Helper: Sorry, the console is slow today. What were you trying to open?'] },
]

function rejectRole(role, action) {
	const safeRole = assignedRoles.includes(role) ? role : 'none'
	if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
		window.dispatchEvent(new CustomEvent('phantomgrid:access-rejected', { detail: { role: safeRole, action } }))
	}
	throw new Error(`Access denied: ${safeRole} cannot ${action}.`)
}

async function request(path, options = {}, role, allowedRoles = assignedRoles, action = 'use this service') {
	if (!allowedRoles.includes(role)) rejectRole(role, action)
	if (!baseUrl) throw new Error('DEMO MODE Â· Sample data is active for this action.')
	const headers = new Headers(options.headers || {})
        const token = sessionStorage.getItem('phantomgrid_access_token')
        if (token) headers.set('Authorization', `Bearer ${token}`)
	if (options.body) headers.set('Content-Type', 'application/json')
	const response = await fetch(`${baseUrl}${path}`, { ...options, headers })
	if (!response.ok) {
		let message = `Backend request failed (${response.status})`
		try { message = (await response.json()).detail || message } catch { /* Keep the status message. */ }
		throw new Error(`${response.status}: ${message}`)
	}
	return response.json()
}

export const api = {
        register: async (name, email, password) => {
                if (!baseUrl) throw new Error('Backend URL is not configured.')
                const response = await fetch(`${baseUrl}/auth/register`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, email, password }),
                })
                const data = await response.json()
                if (!response.ok) throw new Error(data.detail || 'Registration failed.')
                return data
        },

        login: async (email, password) => {
                if (!baseUrl) throw new Error('Backend URL is not configured.')
                const response = await fetch(`${baseUrl}/auth/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password }),
                })
                const data = await response.json()
                if (!response.ok) throw new Error(data.detail || 'Login failed.')
                sessionStorage.setItem('phantomgrid_access_token', data.access_token)
                return data.user
        },

        logout: () => sessionStorage.removeItem('phantomgrid_access_token'),

        getMe: async () => {
                const token = sessionStorage.getItem('phantomgrid_access_token')
                if (!token) return null

                const response = await fetch(`${baseUrl}/auth/me`, {
                        headers: { Authorization: `Bearer ${token}` },
                })

                if (!response.ok) {
                        sessionStorage.removeItem('phantomgrid_access_token')
                        return null
                }

                return response.json()
        },

	/** @param {AssignedRole} role */
	getDashboardStats: (role) => request('/api/dashboard/stats', {}, role, assignedRoles, 'read dashboard statistics'),
	/** @param {AssignedRole} role @param {number} [limit] @returns {Promise<SessionResponse[]>} */
	getSessions: (role, limit = 100) => request(`/api/dashboard/sessions?limit=${limit}`, {}, role, assignedRoles, 'read attacker sessions'),
	/** @param {AssignedRole} role @param {number} [limit] @returns {Promise<SecurityEventResponse[]>} */
	getEvents: (role, limit = 50) => request(`/api/detection/events?limit=${limit}`, {}, role, assignedRoles, 'read security events'),
	/** @param {AssignedRole} role @param {number} [limit] @returns {Promise<ThreatResponse[]>} */
	getThreats: (role, limit = 50) => request(`/api/detection/threats?limit=${limit}`, {}, role, assignedRoles, 'read threat records'),
	/** @param {AssignedRole} role @returns {Promise<{success: boolean, keys: DecoyKeyResponse[]}>} */
	getDecoyKeys: (role) => request('/api/decoy/keys', {}, role, ['Admin'], 'read decoy keys'),
	/** @param {AssignedRole} role @returns {Promise<{source: string, rooms: DecoyRoomTranscript[]}>} */
	getDecoyRoomTranscripts: (role) =>
                request('/api/decoy/rooms', {}, role, ['Admin', 'Analyst'], 'read decoy room transcripts'),

	createDecoyKey: (role, label) => request('/api/decoy/keys', { method: 'POST', body: JSON.stringify({ label }) }, role, ['Admin'], 'create a decoy key'),
	deactivateDecoyKey: (role, id) => request(`/api/decoy/keys/${id}/deactivate`, { method: 'POST' }, role, ['Admin'], 'deactivate a decoy key'),
	divertSession: (role, id) => request(`/api/decoy/divert/${id}`, { method: 'POST' }, role, ['Admin'], 'divert a session'),
	getBlockedIps: (role) => request('/api/blocking/blocked', {}, role, ['Admin'], 'read blocked IPs'),
	/** @param {AssignedRole} role @param {string} ipAddress @param {string} reason */
	blockIp: (role, ipAddress, reason) => request('/api/blocking/block', { method: 'POST', body: JSON.stringify({ ip_address: ipAddress, reason }) }, role, ['Admin'], 'block a source IP'),
	unblockIp: (role, blockId) => request(`/api/blocking/unblock/${blockId}`, { method: 'POST' }, role, ['Admin'], 'unblock a source IP'),
	getReports: (role, limit = 50) => request(`/reports?limit=${limit}`, {}, role, assignedRoles, 'read reports'),
	/** @param {AssignedRole} role @param {number} reportId @returns {Promise<ReportResponse>} */
	getReport: (role, reportId) => request(`/reports/${reportId}`, {}, role, assignedRoles, 'read a security report'),
	getReportStatistics: (role) => request('/reports/statistics', {}, role, assignedRoles, 'read report statistics'),
	/** @param {AssignedRole} role @param {{event_type: string, description: string}[]} events @returns {Promise<ReportResponse>} */
	generateReport: (role, events) => request('/reports/generate', { method: 'POST', body: JSON.stringify({ events }) }, role, ['Admin', 'Analyst'], 'generate a security report'),
	issueWebSocketToken: (role) => request('/ws/token', { method: 'POST' }, role, ['Admin'], 'request live alert access'),
	getWebSocketUrl: (role) => {
		if (!assignedRoles.includes(role) || role !== 'Admin') rejectRole(role, 'connect to live alerts')
		return configuredWebSocketUrl || (baseUrl ? `${baseUrl.replace(/^http/, 'ws')}/ws/alerts` : '')
	},
}


