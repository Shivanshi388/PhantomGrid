import { api } from './services/api.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Fingerprint, LockKeyhole, Radar, Shield, ShieldAlert, Waves } from 'lucide-react'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import AlertBanner from './components/AlertBanner.jsx'
import SpatialRouteShell from './components/SpatialRouteShell.jsx'
import Dashboard from './pages/Dashboard.jsx'
import LiveMonitoring from './pages/LiveMonitoring.jsx'
import SecurityReports from './pages/SecurityReports.jsx'
import Settings, { EnvironmentSettings } from './pages/Settings.jsx'
import ThreatDetails, { ThreatDetailView } from './pages/ThreatDetails.jsx'
import useThreatAlerts from './hooks/useThreatAlerts.js'
import './styles/dashboard.css'

const STORE_KEY = 'phantom-grid-state-v1'
const ROLE_NAMES = ['Admin', 'Analyst', 'Auditor']
const ROLE_HOME = { Admin: '/overview', Analyst: '/decoys', Auditor: '/statistics' }
const ROLE_COPY = {
	none: 'No access level is selected. Continue unassigned to open a read-only access request.',
	Admin: 'Full demo access: loop controls, the local stop action, clue links and exports.',
	Analyst: 'Watch decoys, inspect clue records and review statistics. Mutations and stop controls are unavailable.',
	Auditor: 'Review statistics, audit activity and records or exports. Operational controls are unavailable.',
}
const PERMISSIONS = {
	none: [],
	Admin: ['/overview', '/safety', '/console', '/decoys', '/clues', '/records', '/statistics', '/settings', '/audit'],
	Analyst: ['/decoys', '/records', '/statistics', '/settings'],
	Auditor: ['/records', '/statistics', '/settings', '/audit'],
}
const EMPTY_SIMULATION = { paused: false, speed: 1, trails: true, running: true, killed: false, events: [] }
const DEFAULT_PREFERENCES = { liveAlerts: true, actionToasts: true, syncWaveWithTelemetry: true, reduceMotion: false, defaultStatsWindow: '24 HOURS' }

function loadSavedState() {
	try {
		const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}')
		const storedRole = saved.session?.role
		const hasAssignedRole = ROLE_NAMES.includes(storedRole) && saved.session?.roleAssigned === true
		const alreadyUnassigned = storedRole === 'none'
		const auditEntries = Array.isArray(saved.auditEntries) ? saved.auditEntries : []
		if (saved.session?.signedIn && !hasAssignedRole && !alreadyUnassigned) {
			const reason = ROLE_NAMES.includes(storedRole) ? 'unverified' : 'unrecognized'
			auditEntries.unshift({
				id: `role-fallback-${Date.now()}`,
				label: `Rejected session with an ${reason} role; moved to pending access`,
				createdAt: new Date().toISOString(),
				source: 'Local demo',
			})
		}
		const role = hasAssignedRole ? storedRole : 'none'
		const session = saved.session ? {
			...saved.session,
			role,
			roleAssigned: role !== 'none',
			...(role === 'none' ? {
				accessRequestId: saved.session.accessRequestId || `PG-ACCESS-${Date.now().toString(36).toUpperCase()}`,
				requestedAt: saved.session.requestedAt || saved.session.signedInAt || new Date().toISOString(),
				requestState: saved.session.requestState || 'PENDING',
			} : {}),
		} : null
		return {
                        session: null,
                        activeView: saved.activeView || '/overview',
			simulation: { ...EMPTY_SIMULATION, ...(saved.simulation || {}) },
			preferences: { ...DEFAULT_PREFERENCES, ...(saved.preferences || {}) },
			auditEntries,
		}
	} catch {
		return { session: null, activeView: '/overview', simulation: EMPTY_SIMULATION, preferences: DEFAULT_PREFERENCES, auditEntries: [] }
	}
}

export default function App() {
	const [saved, setSaved] = useState(loadSavedState)

        useEffect(() => {
                let active = true

                const verifySession = async () => {
                        try {
                                const user = await api.getMe()
                                if (!active) return

                                if (user && (ROLE_NAMES.includes(user.role) || user.role === 'none')) {
                                        setSaved((current) => ({
                                                ...current,
                                                session: {
                                                        name: user.name,
                                                        email: user.email,
                                                        role: user.role,
                                                        roleAssigned: user.role !== 'none',
                                                        signedIn: true,
                                                        signedInAt: new Date().toISOString(),
                                                },
                                                activeView: ROLE_HOME[user.role] || '/pending-access',
                                        }))
                                } else {
                                        api.logout()
                                        setSaved((current) => ({
                                                ...current,
                                                session: null,
                                                activeView: '/overview',
                                        }))
                                }
                        } catch {
                                if (!active) return
                                api.logout()
                                setSaved((current) => ({
                                        ...current,
                                        session: null,
                                        activeView: '/overview',
                                }))
                        }
                }

                verifySession()
                return () => { active = false }
        }, [])

	const [notice, setNotice] = useState(null)
	const systemReducedMotion = useReducedMotionPreference()
	const reducedMotion = systemReducedMotion || saved.preferences.reduceMotion
	const telemetryPaused = saved.simulation.paused || !saved.simulation.running || saved.simulation.killed
	const wavePaused = saved.preferences.syncWaveWithTelemetry && telemetryPaused
	const update = useCallback((patch) => setSaved((current) => ({ ...current, ...patch })), [])
	const updateSimulation = useCallback((patch) => setSaved((current) => ({ ...current, simulation: { ...current.simulation, ...patch } })), [])
	const updatePreferences = useCallback((patch) => setSaved((current) => ({ ...current, preferences: { ...DEFAULT_PREFERENCES, ...current.preferences, ...patch } })), [])
	const recordAudit = useCallback((label) => {
		const entry = { id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, label, createdAt: new Date().toISOString(), source: 'Local demo' }
		setSaved((current) => ({ ...current, auditEntries: [entry, ...current.auditEntries].slice(0, 80) }))
	}, [])
	useEffect(() => {
		const recordRejectedServiceAction = (event) => {
			const role = ROLE_NAMES.includes(event.detail?.role) ? event.detail.role : 'none'
			const action = typeof event.detail?.action === 'string' ? event.detail.action : 'service action'
			recordAudit(`Rejected ${action} for ${role} role`)
		}
		window.addEventListener('phantomgrid:access-rejected', recordRejectedServiceAction)
		return () => window.removeEventListener('phantomgrid:access-rejected', recordRejectedServiceAction)
	}, [recordAudit])

	useEffect(() => {
		localStorage.setItem(STORE_KEY, JSON.stringify(saved))
	}, [saved])
	useEffect(() => {
		const root = document.documentElement
		root.classList.toggle('grid-motion-paused', reducedMotion || wavePaused)
		root.classList.toggle('reduced-motion-enabled', reducedMotion)
		return () => {
			root.classList.remove('grid-motion-paused')
			root.classList.remove('reduced-motion-enabled')
		}
	}, [reducedMotion, wavePaused])

	useEffect(() => {
		const root = document.documentElement
		const coarsePointer = window.matchMedia('(pointer: coarse)').matches
		const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
		let frame = 0
		let nextX = 50
		let nextY = 50

		const applyCursor = () => {
			frame = 0
			root.style.setProperty('--cursor-x', `${nextX.toFixed(2)}px`)
			root.style.setProperty('--cursor-y', `${nextY.toFixed(2)}px`)
		}
		const onPointerMove = (event) => {
			if (coarsePointer || reducedMotion || reducedMotionQuery.matches) return
			nextX = Math.max(0, Math.min(window.innerWidth, event.clientX))
			nextY = Math.max(0, Math.min(window.innerHeight, event.clientY))
			if (!frame) frame = window.requestAnimationFrame(applyCursor)
		}
		const onMotionChange = () => {
			if (reducedMotion || reducedMotionQuery.matches) {
				root.style.setProperty('--cursor-x', '50%')
				root.style.setProperty('--cursor-y', '50%')
				root.dataset.motionMode = 'reduced'
			} else {
				root.dataset.motionMode = coarsePointer ? 'touch' : 'pointer'
			}
		}

		onMotionChange()
		window.addEventListener('pointermove', onPointerMove, { passive: true })
		reducedMotionQuery.addEventListener?.('change', onMotionChange)
		return () => {
			window.removeEventListener('pointermove', onPointerMove)
			reducedMotionQuery.removeEventListener?.('change', onMotionChange)
			if (frame) window.cancelAnimationFrame(frame)
			root.style.removeProperty('--cursor-x')
			root.style.removeProperty('--cursor-y')
			delete root.dataset.motionMode
		}
	}, [reducedMotion])

	const signIn = async ({ email, password }) => {
        const user = await api.login(email.trim(), password)
        const role = user?.role

        if (!ROLE_NAMES.includes(role) && role !== 'none') {
                api.logout()
                throw new Error('Your account does not have a valid assigned role. Contact an administrator.')
        }

        const signedInAt = new Date().toISOString()
        update({
                session: { name: user.name, email: user.email, role, roleAssigned: role !== 'none', signedIn: true, signedInAt },
                activeView: ROLE_HOME[role] || '/pending-access',
        })
        recordAudit(`Signed in as ${role}`)
        return role
}

const signOut = () => {
        api.logout()
        recordAudit('Signed out')
        update({ session: null, activeView: '/overview' })
}

const switchAccount = () => {
        api.logout()
        recordAudit('Switched account')
        update({ session: null, activeView: '/signin' })
}

const rejectedSignIn = () => recordAudit('Rejected sign-in attempt')
	const setToast = useCallback((nextNotice) => {
		if (nextNotice === null || saved.preferences.actionToasts) setNotice(nextNotice)
	}, [saved.preferences.actionToasts])
	const session = saved.session?.signedIn ? saved.session : null

	return (
		<BrowserRouter>
			<WireframeTerrain paused={wavePaused} reducedMotion={reducedMotion} speed={saved.simulation.speed} />
			<div className="earth-grid-layer" aria-hidden="true" />
			<div className="earth-cursor-light" aria-hidden="true" />
			<div className="terrain-horizon" aria-hidden="true" />
			<WaveMeshStatus paused={wavePaused} reducedMotion={reducedMotion} />
			<SpatialRouteShell>
				<Routes>
					<Route path="/signin" element={!session ? <SignInGateway onSignIn={signIn} onRejectedAttempt={rejectedSignIn} /> : session.role === 'none' ? <Navigate to="/pending-access" replace /> : <Navigate to={ROLE_HOME[session.role] || '/overview'} replace />} />
					<Route path="/register" element={!session ? <RegistrationGateway /> : session.role === 'none' ? <Navigate to="/pending-access" replace /> : <Navigate to={ROLE_HOME[session.role] || '/overview'} replace />} />
					<Route path="/pending-access" element={session?.role === 'none' ? <PendingAccess session={session} onSwitchAccount={switchAccount} onSignOut={signOut} /> : session ? <Navigate to={ROLE_HOME[session.role] || '/overview'} replace /> : <PublicOverview />} />
					<Route path="*" element={!session ? <PublicOverview /> : session.role === 'none' ? <Navigate to="/pending-access" replace /> : (
						<Workspace
							session={session}
							activeView={saved.activeView}
							simulation={saved.simulation}
							preferences={saved.preferences}
							updatePreferences={updatePreferences}
							reducedMotion={reducedMotion}
							motionPaused={wavePaused || reducedMotion}
							auditEntries={saved.auditEntries}
							notice={notice}
							setNotice={setToast}
							update={update}
							updateSimulation={updateSimulation}
							recordAudit={recordAudit}
							onSignOut={signOut}
							onSwitchAccount={switchAccount}
						/>
					)} />
				</Routes>
			</SpatialRouteShell>
		</BrowserRouter>
	)
}

function PublicOverview() {
	const location = useLocation()
	const pageRef = useRef(null)

	useEffect(() => {
		if (location.pathname !== '/') return undefined
		const page = pageRef.current
		if (!page) return undefined

		let frame = 0
		let dragging = false
		let pointerStartY = 0
		let dragDepth = 0
		let scrollDepth = 0

		const applyDepth = () => {
			frame = 0
			if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
				page.style.setProperty('--home-scale', '1')
				page.style.setProperty('--home-translate-y', '0px')
				document.documentElement.style.setProperty('--grid-tx', '0px')
				document.documentElement.style.setProperty('--grid-ty', '0px')
				document.documentElement.style.setProperty('--grid-scale', '1')
				return
			}
			const combined = Math.max(-32, Math.min(32, scrollDepth + dragDepth))
			const scale = Math.max(1, Math.min(1.025, 1 + combined / 1800))
			const translateY = Math.max(-12, Math.min(12, combined * -0.12))
			page.style.setProperty('--home-scale', scale.toFixed(4))
			page.style.setProperty('--home-translate-y', `${translateY.toFixed(2)}px`)
			document.documentElement.style.setProperty('--grid-tx', `${(combined * 0.18).toFixed(2)}px`)
			document.documentElement.style.setProperty('--grid-ty', `${(combined * -0.14).toFixed(2)}px`)
			document.documentElement.style.setProperty('--grid-scale', (1 + combined * 0.00018).toFixed(4))
		}
		const schedule = () => {
			if (!frame) frame = window.requestAnimationFrame(applyDepth)
		}
		const onScroll = () => {
			scrollDepth = Math.max(-24, Math.min(24, page.scrollTop * 0.08))
			schedule()
		}
		const onPointerDown = (event) => {
			if (event.pointerType === 'mouse' && event.button !== 0) return
			dragging = true
			pointerStartY = event.clientY
		}
		const onPointerMove = (event) => {
			if (!dragging) return
			dragDepth = Math.max(-28, Math.min(28, (pointerStartY - event.clientY) * 0.08))
			schedule()
		}
		const onPointerEnd = () => {
			dragging = false
			dragDepth = 0
			schedule()
		}
		let touchStartY = 0
		const onTouchStart = (event) => {
			touchStartY = event.touches[0]?.clientY || 0
		}
		const onTouchMove = (event) => {
			const touchY = event.touches[0]?.clientY
			if (typeof touchY !== 'number') return
			dragDepth = Math.max(-28, Math.min(28, (touchStartY - touchY) * 0.08))
			schedule()
		}

		page.addEventListener('scroll', onScroll, { passive: true })
		window.addEventListener('pointerdown', onPointerDown, { passive: true })
		window.addEventListener('pointermove', onPointerMove, { passive: true })
		window.addEventListener('pointerup', onPointerEnd, { passive: true })
		window.addEventListener('pointercancel', onPointerEnd, { passive: true })
		page.addEventListener('touchstart', onTouchStart, { passive: true })
		page.addEventListener('touchmove', onTouchMove, { passive: true })

		onScroll()
		return () => {
			page.removeEventListener('scroll', onScroll)
			window.removeEventListener('pointerdown', onPointerDown)
			window.removeEventListener('pointermove', onPointerMove)
			window.removeEventListener('pointerup', onPointerEnd)
			window.removeEventListener('pointercancel', onPointerEnd)
			page.removeEventListener('touchstart', onTouchStart)
			page.removeEventListener('touchmove', onTouchMove)
			if (frame) window.cancelAnimationFrame(frame)
			document.documentElement.style.setProperty('--grid-tx', '0px')
			document.documentElement.style.setProperty('--grid-ty', '0px')
			document.documentElement.style.setProperty('--grid-scale', '1')
		}
	}, [location.pathname])

	return (
		<main ref={pageRef} className="public-page" id="overview">
			<header className="public-nav">
				<Link className="wordmark" to="/" aria-label="Phantom Grid overview"><span className="brand-mark"><Waves size={15} /></span> PHANTOM GRID</Link>
				<span className="version-label">v4 · LIVE</span>
				<nav aria-label="Main navigation">
					<a href="#overview">Overview</a><a href="#safety">Safety loop</a><a href="#console">Console</a><a href="#statistics">Statistics</a>
				</nav>
				<Link className="nav-signin" to="/signin">Sign in</Link>
				<Link className="button button-primary nav-register" to="/register">Get Started <ArrowRight size={13} /></Link>
			</header>
			<section className="hero-section">
				<div className="hero-copy-column">
					<div className="hero-kicker"><span className="live-dot" /> AUTONOMOUS DECOY DEFENCE</div>
					<h1>Trap the signal.<br />Protect the core</h1>
					<p className="hero-copy">Suspicious messages and bot probes are quietly moved into a safe copy, stalled for clues, tagged, and frozen in one click.</p>
					<Link className="button button-primary hero-cta" to="/register">Get Started <ArrowRight size={16} /></Link>
					<div className="hero-footnote"><span><Radar size={14} /> SIX-STAGE SAFETY LOOP</span><span><Shield size={14} /> SAMPLE DATA ONLY</span></div>
				</div>
				<div className="hero-system" aria-label="PhantomGrid containment overview">
					<div className="hero-system-top">
						<div><span>YOUR REAL SYSTEM</span><strong>Suspicious input isolated</strong></div>
						<span className="hero-system-status"><i /> MONITORING</span>
					</div>
					<div className="hero-system-flow">
						<div className="hero-room-card">
							<span className="room-icon"><Waves size={19} /></span>
							<strong>Decoy room R-204</strong>
							<small>Session copy · no real records</small>
						</div>
						<div className="hero-flow-line"><span /><small>12s ago</small></div>
						<div className="hero-clue-card">
							<span className="clue-orbit"><Fingerprint size={18} /></span>
							<strong>Canary tag</strong>
							<small>PG-7A91</small>
						</div>
					</div>
					<div className="hero-system-bottom">
						<div><span>ROOM</span><strong>R-204</strong></div>
						<div><span>STATE</span><strong>Isolated</strong></div>
						<div><span>CLUES</span><strong>Linked</strong></div>
					</div>
				</div>
			</section>
			<section className="public-process" id="safety">
				<div className="section-heading"><span className="eyebrow">THE SAFETY LOOP</span><h2>Containment by design.</h2></div>
				<div className="public-step-grid">{['Spot suspicious activity', 'Move into a fake room', 'Keep the sender talking', 'Plant unique tracking tags', 'Save and link evidence', 'Freeze with one stop button'].map((step, index) => <div className="public-step" key={step}><span>0{index + 1}</span><strong>{step}</strong></div>)}</div>
			</section>
			<section className="public-bottom" id="console">
				<div><span className="eyebrow">COMMAND CONSOLE</span><h2>One isolated loop.<br />A clear review trail.</h2></div>
				<p>Explore a client-side demonstration of decoy rooms, clue records and operational controls. Sample activity never represents real detections.</p>
				<Link className="text-link" to="/register">Get started <ArrowRight size={15} /></Link>
			</section>
			<div className="public-stat-anchor" id="statistics"><span>STATISTICS</span><span>Clear snapshots of signals, sessions, and linked clues.</span></div>
		</main>
	)
}

function SignInGateway({ onSignIn, onRejectedAttempt }) {
        const location = useLocation()
        const [email, setEmail] = useState(() => location.state?.registeredEmail || '')
        const [password, setPassword] = useState('')
        const [showPassword, setShowPassword] = useState(false)
        const [error, setError] = useState('')
        const [loading, setLoading] = useState(false)
        const navigate = useNavigate()

        const submit = async (event) => {
                event.preventDefault()
                if (!email.trim() || !email.includes('@') || password.length < 6) {
                        setError('Enter a work email and a password with at least 6 characters.')
                        onRejectedAttempt()
                        return
                }

                setLoading(true)
                setError('')
                try {
                        const role = await onSignIn({ email: email.trim(), password })
                        navigate(role === 'none' ? '/pending-access' : ROLE_HOME[role], { replace: true })
                } catch (err) {
                        setError(err?.message || 'Sign-in failed. Check your credentials and try again.')
                        onRejectedAttempt()
                } finally {
                        setLoading(false)
                }
        }

        return (
                <main className="signin-page">
                        <div className="signin-story">
                                <Link className="wordmark" to="/"><span className="brand-mark"><Waves size={15} /></span> PHANTOM GRID</Link>
                                <div className="signin-story-copy">
                                        <div className="hero-kicker"><span className="live-dot" /> SECURE SIGN IN</div>
                                        <h1>Sign in to the grid</h1>
                                        <p>One console, three access levels. Your assigned access level determines which areas you can use.</p>
                                        <div className="gateway-note"><LockKeyhole size={15} /><span>Sign in with your registered account. Your access level is assigned by the administrator.</span></div>
                                </div>
                                <span className="signin-index">PHANTOM GRID / ACCESS PORTAL / 04.12</span>
                        </div>
                        <form className="signin-card" onSubmit={submit}>
                                <span className="eyebrow">SIGN IN</span>
                                <h2>Welcome back</h2>
                                <label className="field-label" htmlFor="email">Work email</label>
                                <input id="email" autoComplete="email" type="email" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)} />
                                <label className="field-label" htmlFor="password">Password</label>
                                <div className="password-field"><input id="password" autoComplete="current-password" type={showPassword ? 'text' : 'password'} minLength={6} placeholder="Your password" value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" className="inline-action" onClick={() => setShowPassword((value) => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div>
                                <p className="role-description">Your account's assigned access level will be loaded securely after sign-in.</p>
                                {location.state?.registrationComplete && <p className="form-success" role="status">Account created. Sign in to continue to pending access.</p>}
                                {error && <p className="form-error" role="alert">{error}</p>}
                                <button className="button button-primary signin-submit" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'} <ArrowRight size={15} /></button>
                                <p className="auth-switch">New to PhantomGrid? <Link to="/register">Create an account</Link></p>
                        </form>
                </main>
        )
}

function RegistrationGateway() {
        const [name, setName] = useState('')
        const [email, setEmail] = useState('')
        const [password, setPassword] = useState('')
        const [confirmPassword, setConfirmPassword] = useState('')
        const [error, setError] = useState('')
        const [loading, setLoading] = useState(false)
        const navigate = useNavigate()

        const submit = async (event) => {
                event.preventDefault()
                if (password !== confirmPassword) {
                        setError('Passwords do not match.')
                        return
                }

                setLoading(true)
                setError('')
                try {
                        await api.register(name.trim(), email.trim(), password)
                        navigate('/signin', {
                                replace: true,
                                state: { registrationComplete: true, registeredEmail: email.trim() },
                        })
                } catch (err) {
                        setError(err?.message || 'Registration failed. Check your details and try again.')
                } finally {
                        setLoading(false)
                }
        }

        return (
                <main className="signin-page">
                        <div className="signin-story">
                                <Link className="wordmark" to="/"><span className="brand-mark"><Waves size={15} /></span> PHANTOM GRID</Link>
                                <div className="signin-story-copy">
                                        <div className="hero-kicker"><span className="live-dot" /> REQUEST ACCESS</div>
                                        <h1>Get started with PhantomGrid</h1>
                                        <p>Create an account to request access. An administrator assigns your role before you can enter the workspace.</p>
                                        <div className="gateway-note"><LockKeyhole size={15} /><span>New accounts remain unassigned and read-only until approved.</span></div>
                                </div>
                                <span className="signin-index">PHANTOM GRID / ACCESS PORTAL / REGISTER</span>
                        </div>
                        <form className="signin-card" onSubmit={submit}>
                                <span className="eyebrow">REGISTER</span>
                                <h2>Create your account</h2>
                                <label className="field-label" htmlFor="register-name">Name</label>
                                <input id="register-name" autoComplete="name" type="text" maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} />
                                <label className="field-label" htmlFor="register-email">Email</label>
                                <input id="register-email" autoComplete="email" type="email" placeholder="you@company.com" required value={email} onChange={(event) => setEmail(event.target.value)} />
                                <label className="field-label" htmlFor="register-password">Password</label>
                                <input id="register-password" autoComplete="new-password" type="password" minLength={12} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
                                <p className="role-description">Use at least 12 characters with uppercase, lowercase, a number, and a special character.</p>
                                <label className="field-label" htmlFor="register-confirm-password">Confirm password</label>
                                <input id="register-confirm-password" autoComplete="new-password" type="password" required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
                                {error && <p className="form-error" role="alert">{error}</p>}
                                <button className="button button-primary signin-submit" type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Create account'} <ArrowRight size={15} /></button>
                                <p className="auth-switch">Already have an account? <Link to="/signin">Sign in</Link></p>
                        </form>
                </main>
        )
}

function PendingAccess({ session, onSwitchAccount, onSignOut }) {
	const navigate = useNavigate()
	return <main className="pending-access"><section className="pending-panel"><span className="eyebrow"><ShieldAlert size={13} /> ACCESS PORTAL / REQUEST</span><h1>Access is not assigned yet.</h1><p className="pending-copy">This session is read-only. No application views, mock actions or API services are available until an access level is assigned.</p><div className="pending-state"><span className="live-dot is-pending" />AWAITING ROLE ASSIGNMENT</div><dl className="pending-details"><div><dt>ACCOUNT</dt><dd>{session.email || 'Email unavailable'}</dd></div><div><dt>SESSION</dt><dd>ACTIVE · READ ONLY</dd></div><div><dt>ACCESS REQUEST</dt><dd>{session.accessRequestId || 'UNASSIGNED SESSION'}</dd></div><div><dt>REQUEST STATE</dt><dd>{session.requestState || 'PENDING'}</dd></div><div><dt>REQUESTED</dt><dd>{session.requestedAt ? new Date(session.requestedAt).toLocaleString() : 'Not recorded'}</dd></div></dl><div className="pending-actions"><button className="button button-primary" onClick={() => { onSwitchAccount(); navigate('/signin') }}>Switch account <ArrowRight size={14} /></button><button className="button button-quiet" onClick={() => { onSignOut(); navigate('/') }}>Sign out</button></div></section></main>
}

function Workspace({ session, activeView, simulation, preferences, updatePreferences, reducedMotion, motionPaused, auditEntries, notice, setNotice, update, updateSimulation, recordAudit, onSignOut, onSwitchAccount }) {
	const location = useLocation()
	const path = location.pathname === '/' ? ROLE_HOME[session.role] || '/overview' : location.pathname
	const navigate = useNavigate()
	const [alerts, setAlerts] = useState([])
	const telemetryPaused = simulation.paused || !simulation.running || simulation.killed
	const { connectionHealth, lastSynced } = useThreatAlerts((alert) => setAlerts((items) => [alert, ...items].slice(0, 4)), session.role, preferences.liveAlerts && !telemetryPaused)

	useEffect(() => {
		if (path !== activeView) update({ activeView: path })
	}, [path, activeView, update])

	const allowed = PERMISSIONS[session.role] || []
	const permitted = allowed.includes(path) || (path.startsWith('/threats/') && ROLE_NAMES.includes(session.role))
	const shared = { session, simulation, updateSimulation, recordAudit, setNotice }
	const routeElement = !permitted ? <RoleGate role={session.role} attempted={path} /> : (
		<Routes>
			<Route path="/" element={<Navigate to={ROLE_HOME[session.role] || '/overview'} replace />} />
			<Route path="/overview" element={<Dashboard {...shared} alerts={alerts} motionPaused={motionPaused} />} />
			<Route path="/safety" element={<LiveMonitoring {...shared} mode="safety" />} />
			<Route path="/console" element={<LiveMonitoring {...shared} mode="console" />} />
			<Route path="/decoys" element={<LiveMonitoring {...shared} mode="decoys" />} />
			<Route path="/clues" element={<ThreatDetails {...shared} />} />
			<Route path="/threats/:threatId" element={<ThreatDetailView {...shared} />} />
			<Route path="/records" element={<SecurityReports {...shared} mode="records" auditEntries={auditEntries} />} />
			<Route path="/statistics" element={<Settings {...shared} defaultStatsWindow={preferences.defaultStatsWindow} motionPaused={motionPaused} />} />
			<Route path="/settings" element={<EnvironmentSettings session={session} preferences={preferences} onUpdatePreferences={updatePreferences} reducedMotion={reducedMotion} />} />
			<Route path="/audit" element={<SecurityReports {...shared} mode="audit" auditEntries={auditEntries} />} />
			<Route path="*" element={<Navigate to={ROLE_HOME[session.role] || '/overview'} replace />} />
		</Routes>
	)

	return (
		<div className="workspace">
			<Navbar role={session.role} email={session.email} onSignOut={() => { onSignOut(); navigate('/') }} onSwitchRole={() => { onSwitchAccount(); navigate('/signin') }} connectionHealth={connectionHealth} lastSynced={lastSynced} />
			<div className="workspace-layout">
				<Sidebar role={session.role} activePath={path} />
				<main className="workspace-main">
					{preferences.actionToasts && notice && <AlertBanner message={notice.message} tone={notice.tone} onDismiss={() => setNotice(null)} />}
					{routeElement}
					<footer className="workspace-footer"><span>PHANTOM GRID / CLIENT-SIDE DEMO</span><span>{session.role.toUpperCase()} ACCESS · SAMPLE DATA</span></footer>
				</main>
			</div>
		</div>
	)
}

function RoleGate({ role, attempted }) {
	const navigate = useNavigate()
	return <section className="role-gate"><div className="role-gate-icon"><ShieldAlert size={22} /></div><span className="eyebrow">ROLE RESTRICTION</span><h1>That control is outside your access level.</h1><p>{role} access cannot open <code>{attempted}</code>. Choose a permitted view or switch roles at the gateway.</p><div className="role-gate-actions"><button className="button button-primary" onClick={() => navigate('/statistics')}>Open statistics <ArrowRight size={14} /></button><button className="button button-quiet" onClick={() => navigate('/signin')}>Switch role</button></div></section>
}

function useReducedMotionPreference() {
	const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
	useEffect(() => {
		const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
		const updatePreference = (event) => setReducedMotion(event.matches)
		preference.addEventListener?.('change', updatePreference)
		return () => preference.removeEventListener?.('change', updatePreference)
	}, [])
	return reducedMotion
}

function WaveMeshStatus({ paused, reducedMotion }) {
	const label = reducedMotion ? 'STATIC · REDUCED MOTION' : paused ? 'WAVE MESH · PAUSED' : 'WAVE MESH · 60FPS'
	return <div className={`wave-status${reducedMotion ? ' is-static' : paused ? ' is-paused' : ''}`} aria-live="polite"><span className="wave-status-dot" />{label}</div>
}

function WireframeTerrain({ paused, reducedMotion, speed }) {
	const canvasRef = useRef(null)
	const phaseRef = useRef(0)
	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return undefined
		const context = canvas.getContext('2d', { alpha: true })
		if (!context) return undefined
		let visible = true
		let frameId = 0
		let previousFrame = 0
		let width = 0
		let height = 0
		const columns = 34
		const rows = 18

		const resize = () => {
			const bounds = canvas.getBoundingClientRect()
			const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
			width = bounds.width
			height = bounds.height
			canvas.width = Math.max(1, Math.round(width * ratio))
			canvas.height = Math.max(1, Math.round(height * ratio))
			context.setTransform(ratio, 0, 0, ratio, 0, 0)
		}
		const elevation = (x, y, phase) => (
			Math.sin(x * 0.72 + y * 0.18 + phase * 0.7) * 8
			+ Math.sin(x * 1.63 - y * 0.51 + phase * 0.42) * 4
			+ Math.pow(Math.max(0, Math.sin(x * 0.93 + y * 0.37 - phase * 0.31)), 2) * 11
		)
		const point = (column, row, phase) => {
			const u = column / columns
			const v = row / rows
			const depth = Math.pow(v, 1.45)
			const x = width * (0.5 + (u - 0.5) * (0.56 + depth * 0.64))
			const horizon = height * (0.37 + Math.sin(u * Math.PI) * 0.025)
			const y = horizon + depth * height * 0.78 + elevation(u * 8, v * 8, phase)
			return [x, y]
		}
		const draw = (phase) => {
			context.clearRect(0, 0, width, height)
			const fade = context.createRadialGradient(width * 0.5, height * 0.54, height * 0.08, width * 0.5, height * 0.54, Math.max(width, height) * 0.75)
			fade.addColorStop(0, 'rgba(0, 240, 255, 0.98)')
			fade.addColorStop(0.58, 'rgba(93, 163, 196, 0.72)')
			fade.addColorStop(1, 'rgba(40, 69, 99, 0.34)')
			context.strokeStyle = fade
			context.lineWidth = 0.8
			for (let row = 0; row <= rows; row += 1) {
				const depth = row / rows
				context.globalAlpha = 0.34 + Math.sin(depth * Math.PI) * 0.52
				context.beginPath()
				for (let column = 0; column <= columns; column += 1) {
					const [x, y] = point(column, row, phase)
					if (column === 0) context.moveTo(x, y)
					else context.lineTo(x, y)
				}
				context.stroke()
			}
			for (let column = 0; column <= columns; column += 1) {
				context.globalAlpha = 0.32 + Math.sin((column / columns) * Math.PI) * 0.44
				context.beginPath()
				for (let row = 0; row <= rows; row += 1) {
					const [x, y] = point(column, row, phase)
					if (row === 0) context.moveTo(x, y)
					else context.lineTo(x, y)
				}
				context.stroke()
			}
			context.globalAlpha = 1
		}
		const animate = (now) => {
			if (document.hidden || !visible) {
				frameId = 0
				return
			}
			if (now - previousFrame >= 16) {
				const delta = previousFrame ? Math.min((now - previousFrame) / 1000, 0.08) : 0
				previousFrame = now
				if (!paused && !reducedMotion) phaseRef.current += delta * speed
				draw(phaseRef.current)
			}
			if (!paused && !reducedMotion) frameId = requestAnimationFrame(animate)
			else frameId = 0
		}
		const start = () => {
			if (frameId) cancelAnimationFrame(frameId)
			frameId = 0
			resize()
			draw(phaseRef.current)
			previousFrame = 0
			if (!paused && !reducedMotion && !document.hidden && visible) frameId = requestAnimationFrame(animate)
		}
		const onVisibility = () => start()
		const observer = new ResizeObserver(start)
		const visibilityObserver = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start() })
		observer.observe(canvas)
		visibilityObserver.observe(canvas)
		document.addEventListener('visibilitychange', onVisibility)
		start()
		return () => {
			if (frameId) cancelAnimationFrame(frameId)
			observer.disconnect()
			visibilityObserver.disconnect()
			document.removeEventListener('visibilitychange', onVisibility)
		}
	}, [paused, reducedMotion, speed])
	return <canvas ref={canvasRef} className="terrain-canvas" aria-hidden="true" />
}
