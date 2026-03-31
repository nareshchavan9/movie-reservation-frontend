import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getMovies } from '../api/axios'
import './Home.css'

export default function Home() {
    const [movies, setMovies] = useState([])
    const [search, setSearch] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [debouncedSearch, setDebouncedSearch] = useState('')

    // Debounce search input
    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search), 400)
        return () => clearTimeout(t)
    }, [search])

    useEffect(() => {
        const fetchMovies = async () => {
            setLoading(true)
            setError('')
            try {
                const res = await getMovies(debouncedSearch)
                setMovies(res.data.data || [])
            } catch (err) {
                setError('Failed to load movies. Make sure the backend is running.')
            } finally {
                setLoading(false)
            }
        }
        fetchMovies()
    }, [debouncedSearch])

    return (
        <div className="page-wrapper">
            {/* Hero */}
            <section className={`hero ${search ? 'hero-searching' : ''}`}>
                <div className="hero-bg-overlay" />
                <div className="container hero-content">
                    <div className="hero-search-wrapper">
                        <div className="hero-search">
                            <span className="search-icon">🔍</span>
                            <input
                                type="text"
                                className="hero-search-input"
                                placeholder="Search for a movie..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                autoFocus={!!search}
                            />
                            {search && (
                                <button className="search-clear" onClick={() => setSearch('')}>✕</button>
                            )}
                        </div>
                    </div>

                    {!search && (
                        <div className="hero-text-content">
                            <div className="hero-badge">🎬 Now Showing</div>
                            <h1 className="hero-title">Your Cinema,<br /><span className="hero-title-gold">Your Stage</span></h1>
                            <p className="hero-subtitle">Book the best seats for the latest blockbusters. Easy, fast, and seamless.</p>
                        </div>
                    )}
                </div>
            </section>

            {/* Movies Grid */}
            <section className="movies-section">
                <div className="container">
                    <div className="section-header">
                        <h2 className="section-title">
                            {debouncedSearch ? `Results for "${debouncedSearch}"` : 'All Movies'}
                        </h2>
                        {!loading && (
                            <p className="section-subtitle">{movies.length} movie{movies.length !== 1 ? 's' : ''} available</p>
                        )}
                    </div>

                    {loading && (
                        <div className="spinner-wrapper">
                            <div className="spinner" />
                        </div>
                    )}

                    {error && <div className="alert alert-error">{error}</div>}

                    {!loading && !error && movies.length === 0 && (
                        <div className="empty-state">
                            <div className="empty-state-icon">🎭</div>
                            <h3>No movies found</h3>
                            <p>Try a different search term</p>
                        </div>
                    )}

                    {!loading && !error && movies.length > 0 && (
                        <div className="movies-grid">
                            {movies.map(movie => (
                                <MovieCard key={movie._id} movie={movie} />
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    )
}

function MovieCard({ movie }) {
    const [imgErr, setImgErr] = useState(false)

    return (
        <Link to={`/movies/${movie._id}`} className="movie-card">
            <div className="movie-poster-wrap">
                {!imgErr ? (
                    <img
                        src={movie.poster_url}
                        alt={movie.title}
                        className="movie-poster"
                        onError={() => setImgErr(true)}
                    />
                ) : (
                    <div className="movie-poster-fallback">🎬</div>
                )}
                <div className="movie-poster-gradient" />
                {movie.genre_id?.name && (
                    <span className="movie-genre-badge">{movie.genre_id.name}</span>
                )}
            </div>
            <div className="movie-info">
                <h3 className="movie-title">{movie.title}</h3>
                <p className="movie-desc">{movie.desc}</p>
                <div className="movie-meta">
                    {movie.duration_min && (
                        <span className="movie-duration">⏱ {movie.duration_min} min</span>
                    )}
                    <span className="movie-cta">Book Now →</span>
                </div>
            </div>
        </Link>
    )
}
