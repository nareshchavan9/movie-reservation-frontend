import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

export default function Navbar() {
    const { user, isLoggedIn, logout } = useAuth()
    const navigate = useNavigate()
    const [menuOpen, setMenuOpen] = useState(false)

    const handleLogout = () => {
        logout()
        setMenuOpen(false)
        navigate('/')
    }

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-brand" onClick={() => setMenuOpen(false)}>
                <span className="brand-icon">🎬</span>
                <span>CineBook</span>
            </Link>

            <button className="hamburger" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
                <span className={`ham-line ${menuOpen ? 'open' : ''}`}></span>
                <span className={`ham-line ${menuOpen ? 'open' : ''}`}></span>
                <span className={`ham-line ${menuOpen ? 'open' : ''}`}></span>
            </button>

            <div className={`nav-links ${menuOpen ? 'mobile-open' : ''}`}>
                <Link to="/" className="nav-link" onClick={() => setMenuOpen(false)}>Movies</Link>

                {isLoggedIn ? (
                    <>
                        <Link to="/reservations" className="nav-link" onClick={() => setMenuOpen(false)}>My Tickets</Link>
                        {user?.role === 'admin' && (
                            <Link to="/admin" className="nav-link nav-link-admin" onClick={() => setMenuOpen(false)}>Admin</Link>
                        )}
                        <div className="nav-user">
                            <span className="nav-avatar">{user?.name?.charAt(0).toUpperCase()}</span>
                            <span className="nav-username">{user?.name}</span>
                        </div>
                        <button className="btn-logout" onClick={handleLogout}>Logout</button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="nav-link" onClick={() => setMenuOpen(false)}>Login</Link>
                        <Link to="/signup" className="btn-signup" onClick={() => setMenuOpen(false)}>Sign Up</Link>
                    </>
                )}
            </div>
        </nav>
    )
}
