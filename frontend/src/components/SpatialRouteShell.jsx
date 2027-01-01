import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

const ROUTE_DEPTH = {
	'/': { depth: 0, origin: '50% 50%', label: 'Overview' },
	'/overview': { depth: 0, origin: '50% 50%', label: 'Overview' },
	'/decoys': { depth: 1, origin: '68% 38%', label: 'Decoy rooms' },
	'/clues': { depth: 2, origin: '62% 44%', label: 'Clue graph' },
	'/safety': { depth: 1, origin: '72% 38%', label: 'Safety loop' },
	'/console': { depth: 1, origin: '72% 38%', label: 'Command console' },
	'/statistics': { depth: 1, origin: '64% 42%', label: 'Statistics' },
	'/records': { depth: 1, origin: '64% 42%', label: 'Records' },
	'/settings': { depth: 1, origin: '64% 42%', label: 'Settings' },
	'/audit': { depth: 1, origin: '64% 42%', label: 'Audit logs' },
}

function routeMeta(pathname) {
	if (pathname.startsWith('/threats/')) {
		return { depth: 2, origin: '58% 42%', label: 'Room R-204' }
	}
	return ROUTE_DEPTH[pathname] || { depth: 1, origin: '50% 50%', label: 'Workspace' }
}

export default function SpatialRouteShell({ children }) {
	const location = useLocation()
	const shellRef = useRef(null)
	const previousDepthRef = useRef(routeMeta(location.pathname).depth)

	useLayoutEffect(() => {
		const shell = shellRef.current
		if (!shell) return undefined
		const meta = routeMeta(location.pathname)
		const direction = meta.depth >= previousDepthRef.current ? 1 : -1
		const root = document.documentElement
		shell.dataset.depth = String(meta.depth)
		shell.dataset.direction = direction > 0 ? 'forward' : 'back'
		shell.dataset.routeLabel = meta.label
		shell.style.transformOrigin = meta.origin
		root.dataset.routePhase = 'transitioning'
		root.dataset.routeDepth = String(meta.depth)
		root.style.setProperty('--grid-tx', direction > 0 ? '3px' : '-3px')
		root.style.setProperty('--grid-ty', direction > 0 ? '-2px' : '2px')
		root.style.setProperty('--grid-scale', meta.depth >= 2 ? '1.012' : '1.006')
		shell.classList.add('is-route-transitioning')
		shell.style.willChange = 'transform, opacity'

		let frame = 0
		let animation
		if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof shell.animate === 'function') {
			const distance = direction > 0 ? 8 : -6
			const scale = meta.depth >= previousDepthRef.current ? 0.988 : 1.012
			animation = shell.animate(
				[
					{ opacity: 0.76, transform: `translate3d(0, ${distance}px, 0) scale(${scale})` },
					{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
				],
				{ duration: 220, easing: 'ease-out', fill: 'both' },
			)
		}

		const clearTransition = () => {
			frame = window.requestAnimationFrame(() => {
				animation?.cancel()
				shell.classList.remove('is-route-transitioning')
				shell.style.willChange = ''
				root.dataset.routePhase = 'settled'
				root.style.setProperty('--grid-tx', '0px')
				root.style.setProperty('--grid-ty', '0px')
				root.style.setProperty('--grid-scale', '1')
			})
		}

		if (animation) animation.finished.then(clearTransition).catch(() => {})
		else clearTransition()
		previousDepthRef.current = meta.depth

		return () => {
			if (frame) window.cancelAnimationFrame(frame)
			animation?.cancel()
			shell.classList.remove('is-route-transitioning')
			shell.style.willChange = ''
		}
	}, [location.key, location.pathname])

	useEffect(() => {
		if (!shellRef.current) return undefined
		const onPageHide = () => {
			shellRef.current?.style.setProperty('will-change', '')
		}
		window.addEventListener('pagehide', onPageHide)
		return () => window.removeEventListener('pagehide', onPageHide)
	}, [])

	return (
		<div ref={shellRef} className="spatial-route-shell" data-route-label={routeMeta(location.pathname).label}>
			{children}
		</div>
	)
}
