import { Link } from 'react-router-dom'
import { ArrowRight, CircleUserRound, Waves } from 'lucide-react'

export default function Navbar({ role, email, onSignOut, onSwitchRole, connectionHealth = 'DEMO', lastSynced }) {
	const health = ['LIVE', 'RECONNECTING', 'PAUSED', 'DEMO'].includes(connectionHealth) ? connectionHealth : 'DEMO'
	return <header className="app-navbar">
		<Link className="wordmark" to="/overview"><span className="brand-mark"><Waves size={15} /></span> PHANTOM GRID</Link>
		<div className={`nav-live nav-health is-${health.toLowerCase()}`} title={lastSynced ? `Last synced ${new Date(lastSynced).toLocaleString()}` : 'No live alert sync yet'}><span className="live-dot" />{health}{lastSynced ? <time dateTime={lastSynced}>{new Date(lastSynced).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time> : <time className="never-synced">NOT SYNCED</time>}</div>
		<div className="navbar-account"><span className="role-pill"><CircleUserRound size={14} />{role}</span><span className="account-email">{email}</span><button className="nav-text-button" onPointerMove={updateActionSpotlight} onClick={onSwitchRole}>Switch role</button><button className="nav-signout" onPointerMove={updateActionSpotlight} onClick={onSignOut}>Sign out <ArrowRight size={13} /></button></div>
	</header>
}

function updateActionSpotlight(event) {
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.matchMedia('(pointer: coarse)').matches) return
	const bounds = event.currentTarget.getBoundingClientRect()
	event.currentTarget.style.setProperty('--spot-x', `${event.clientX - bounds.left}px`)
	event.currentTarget.style.setProperty('--spot-y', `${event.clientY - bounds.top}px`)
}
