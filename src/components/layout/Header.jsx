import { BrainCircuit, ChevronDown, ClipboardList, LogOut, User } from 'lucide-react'
import { startTransition, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { MOCK_PATH } from '../../seo/routes.js'
import BubbleFloat from '../BubbleFloat'

const siteLinks = [
  { to: '/leaderboard', label: 'Leaderboard', dot: 'green' },
  { to: '/projects', label: 'Projects' },
  { to: '/about', label: 'About Us' },
]

const quizLinks = [
  { to: '/quiz/setup', label: 'AI Quiz', icon: BrainCircuit },
  { to: '/live-quiz', label: 'Live Quiz', dot: 'red' },
  { to: MOCK_PATH, label: 'Full Mock Test', icon: ClipboardList },
]

const loginLinks = [
  { to: '/teacher/login', label: 'Log in as Teacher' },
  { to: '/login', label: 'Log in as Student' },
  { to: '/admin', label: 'Log in as Admin' },
]

const signupLinks = [
  { to: '/teacher/request', label: 'Sign up as Teacher' },
  { to: '/register', label: 'Sign up as Student' },
]

const studentLinks = [
  { to: '/dashboard', label: 'Student Dashboard' },
  loginLinks[0],
  loginLinks[2],
]

const navControlClass = 'bubble-float-trigger flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ulm-purple lg:w-auto'
const menuItemClass = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-ulm-dark transition-colors duration-100 motion-reduce:transition-none hover:bg-ulm-lavender/60 hover:text-ulm-purple focus-visible:outline-2 focus-visible:outline-ulm-purple'

function navLinkClass({ isActive }) {
  return navControlClass + (isActive
    ? ' bg-ulm-lavender text-ulm-purple'
    : ' text-ulm-dark hover:bg-ulm-lavender/55 hover:text-ulm-purple')
}

function StatusDot({ color }) {
  const isRed = color === 'red'
  return (
    <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
      <span className={`absolute inset-0 rounded-full opacity-75 motion-safe:animate-ping ${isRed ? 'bg-rose-400' : 'bg-emerald-400'}`} />
      <span className={`relative h-2 w-2 rounded-full ${isRed ? 'bg-rose-600' : 'bg-emerald-600'}`} />
    </span>
  )
}

function desktopHover(event) {
  return event.pointerType === 'mouse' && window.matchMedia('(min-width: 64rem) and (hover: hover)').matches
}

function HeaderNavLink({ to, label, dot, onNavigate }) {
  const [activeHoverCount, setActiveHoverCount] = useState(0)

  return (
    <NavLink
      to={to}
      end={to === '/'}
      onClick={onNavigate}
      className={navLinkClass}
      onPointerEnter={(event) => {
        if (event.currentTarget.hasAttribute('aria-current') && desktopHover(event)) {
          setActiveHoverCount((count) => count + 1)
        }
      }}
    >
      {({ isActive }) => (
        <>
          <BubbleFloat key={`${isActive}-${activeHoverCount}`} />
          <span className="inline-flex items-center gap-2">
            {dot && <StatusDot color={dot} />}
            {label}
          </span>
        </>
      )}
    </NavLink>
  )
}

function NavDropdown({ id, label, links, openMenu, setOpenMenu, onNavigate, active, primary, icon, children }) {
  const isOpen = openMenu?.id === id
  const triggerId = 'header-' + id + '-trigger'
  const panelId = 'header-' + id + '-panel'
  const tone = primary
    ? ' bg-ulm-purple text-white hover:bg-ulm-purple-dark'
    : active || isOpen
      ? ' bg-ulm-lavender text-ulm-purple'
      : ' text-ulm-dark hover:bg-ulm-lavender/55 hover:text-ulm-purple'

  function dismiss() {
    setOpenMenu((current) => current?.id === id ? null : current)
  }

  return (
    <div
      className="relative"
      data-header-dropdown
      onPointerEnter={(event) => {
        if (desktopHover(event)) {
          setOpenMenu((current) => current?.id === id ? current : { id, pinned: false })
        }
      }}
      onPointerLeave={(event) => {
        if (!desktopHover(event) || event.currentTarget.contains(document.activeElement)) return
        setOpenMenu((current) => current?.id === id && !current.pinned ? null : current)
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) dismiss()
      }}
    >
      <button
        id={triggerId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        className={`header-dropdown-trigger ${navControlClass}${tone}`}
        onClick={() => setOpenMenu((current) => current?.id === id && current.pinned ? null : { id, pinned: true })}
      >
        <BubbleFloat />
        <span className="flex min-w-0 items-center gap-1.5">
          {icon}
          <span className="max-w-32 truncate">{label}</span>
        </span>
        <ChevronDown className="header-menu-chevron h-4 w-4 shrink-0" aria-hidden="true" />
      </button>
      <div
        id={panelId}
        hidden={!isOpen}
        className="pt-1 lg:absolute lg:right-0 lg:top-full lg:z-10 lg:w-max lg:min-w-48 lg:pt-2"
      >
        <ul className={`space-y-0.5 rounded-xl border border-ulm-lavender bg-white p-1 lg:shadow-lg ${isOpen ? 'header-dropdown-enter' : ''}`} aria-labelledby={triggerId}>
          {links.map(({ to, label: itemLabel, dot, icon: Icon }) => (
            <li key={to}>
              <NavLink to={to} onClick={onNavigate} className={menuItemClass}>
                {(Icon || dot) && (
                  <span aria-hidden="true" className="flex h-4 w-4 shrink-0 items-center justify-center text-ulm-purple">
                    {Icon ? <Icon className="h-4 w-4" /> : <StatusDot color={dot} />}
                  </span>
                )}
                {itemLabel}
              </NavLink>
            </li>
          ))}
          {children}
        </ul>
      </div>
    </div>
  )
}

export default function Header() {
  const { isAuthenticated, student, logout } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState(null)
  const headerRef = useRef(null)
  const mobileButtonRef = useRef(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const onQuizPage = /^\/(?:quiz|practice|live-quiz|mock-test)(?:\/|$)/.test(pathname)

  function closeNavigation() {
    setOpenMenu(null)
    setDrawerOpen(false)
  }

  useEffect(() => {
    if (!drawerOpen && !openMenu) return

    function handleOutsideClick(event) {
      if (!headerRef.current?.contains(event.target)) {
        setOpenMenu(null)
        setDrawerOpen(false)
      } else if (!event.target.closest('[data-header-dropdown]')) {
        setOpenMenu(null)
      }
    }

    function handleEscape(event) {
      if (event.key !== 'Escape') return
      if (openMenu) {
        setOpenMenu(null)
        document.getElementById('header-' + openMenu.id + '-trigger')?.focus()
      } else {
        setDrawerOpen(false)
        mobileButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('pointerdown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [drawerOpen, openMenu])

  const dropdownProps = { openMenu, setOpenMenu, onNavigate: closeNavigation }

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-ulm-lavender bg-white">
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6">
        <Link to="/" onClick={closeNavigation} className="flex min-w-0 items-center gap-2">
          <img src="/header-logo.png" alt="" width="32" height="32" fetchPriority="low" className="h-8 w-8 shrink-0 object-contain" />
          <span className="truncate text-sm font-bold tracking-tight text-ulm-dark sm:text-base">CS Competency Portal</span>
        </Link>

        <button
          ref={mobileButtonRef}
          type="button"
          className="header-mobile-toggle bubble-float-trigger inline-flex shrink-0 rounded-lg p-2 text-ulm-dark hover:bg-ulm-lavender/55 focus-visible:outline-2 focus-visible:outline-ulm-purple lg:hidden"
          aria-expanded={drawerOpen}
          aria-controls="header-navigation"
          aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => {
            setOpenMenu(null)
            setDrawerOpen((current) => !current)
          }}
        >
          <BubbleFloat />
          <span className="header-menu-icon relative block h-5 w-5" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav
          id="header-navigation"
          aria-label="Main"
          className={(drawerOpen ? 'header-drawer-enter flex' : 'hidden') + ' absolute inset-x-0 top-full max-h-[calc(100dvh-3rem)] flex-col gap-2 overflow-y-auto border-b border-ulm-lavender bg-white px-3 py-3 shadow-lg lg:static lg:flex lg:max-h-none lg:flex-row lg:items-center lg:gap-3 lg:overflow-visible lg:border-0 lg:p-0 lg:shadow-none'}
        >
          <div className="flex flex-col gap-1 lg:flex-row lg:items-center">
            <HeaderNavLink to="/" label="Home" onNavigate={closeNavigation} />
            <NavDropdown {...dropdownProps} id="quizzes" label="Generate Quiz" links={quizLinks} active={onQuizPage} />
            {siteLinks.map((link) => (
              <HeaderNavLink key={link.to} {...link} onNavigate={closeNavigation} />
            ))}
          </div>
          <div className="flex flex-col gap-1 border-t border-ulm-lavender pt-2 lg:flex-row lg:items-center lg:border-t-0 lg:border-l lg:pt-0 lg:pl-3">
            {isAuthenticated ? (
              <NavDropdown
                {...dropdownProps}
                id="student-account"
                label={student?.fullName?.split(' ')[0] || 'Account'}
                links={studentLinks}
                active={pathname === '/dashboard'}
                icon={<User className="h-4 w-4 shrink-0" aria-hidden="true" />}
              >
                <li>
                  <button type="button" className={menuItemClass} onClick={() => {
                    closeNavigation()
                    startTransition(() => {
                      logout()
                      navigate('/', { replace: true })
                    })
                  }}>
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Log Out
                  </button>
                </li>
              </NavDropdown>
            ) : (
              <>
                <NavDropdown {...dropdownProps} id="login" label="Log In" links={loginLinks} />
                <NavDropdown {...dropdownProps} id="signup" label="Sign Up" links={signupLinks} primary>
                  <li className="border-t border-ulm-lavender px-3 py-2 text-sm text-gray-600">
                    <span className="block font-medium">Sign up as Admin</span>
                    <span className="block text-xs">Accounts set up by the site owner</span>
                  </li>
                </NavDropdown>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  )
}
