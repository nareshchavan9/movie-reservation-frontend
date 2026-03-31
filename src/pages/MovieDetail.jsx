import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getMovieById, getShowtimes } from '../api/axios'
import './MovieDetail.css'

export default function MovieDetail() {
    const { id } = useParams()
    const [movie, setMovie] = useState(null)
    const [showtimes, setShowtimes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [imgErr, setImgErr] = useState(false)

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true)
            try {
                const [movieRes, showtimeRes] = await Promise.all([
                    getMovieById(id),
                    getShowtimes({ movieId: id }),
                ])
                setMovie(movieRes.data.movie)
                setShowtimes(showtimeRes.data.data || [])
            } catch (err) {
                setError('Failed to load movie details.')
            } finally {
                setLoading(false)
            }
        }
        fetchData()
    }, [id])

    if (loading) return <div className="page-wrapper"><div className="spinner-wrapper"><div className="spinner" /></div></div>
    if (error) return <div className="page-wrapper container"><div className="alert alert-error" style={{ marginTop: 40 }}>{error}</div></div>
    if (!movie) return null

    const upcoming = showtimes.filter(s => s.status === 'scheduled' && new Date(s.startTime) > new Date())
    const past = showtimes.filter(s => s.status !== 'scheduled' || new Date(s.startTime) <= new Date())

    return (
        <div className="page-wrapper">
            {/* Movie Hero */}
            <div className="movie-detail-hero">
                <div className="movie-detail-backdrop">
                    {!imgErr && <img src={movie.poster_url} alt="" className="backdrop-img" onError={() => setImgErr(true)} />}
                    <div className="backdrop-overlay" />
                </div>

                <div className="container movie-detail-content">
                    <div className="movie-detail-poster-wrap">
                        {!imgErr ? (
                            <img src={movie.poster_url} alt={movie.title} className="movie-detail-poster" onError={() => setImgErr(true)} />
                        ) : (
                            <div className="movie-detail-poster-fallback">🎬</div>
                        )}
                    </div>

                    <div className="movie-detail-info">
                        {movie.genre_id?.name && <span className="badge badge-gold">{movie.genre_id.name}</span>}
                        <h1 className="movie-detail-title">{movie.title}</h1>
                        <div className="movie-detail-meta">
                            {movie.duration_min && <span className="meta-chip">⏱ {movie.duration_min} min</span>}
                        </div>
                        <p className="movie-detail-desc">{movie.desc}</p>
                    </div>
                </div>
            </div>

            {/* Showtimes */}
            <div className="container" style={{ paddingBottom: 80 }}>
                <section className="showtimes-section">
                    <h2 className="section-title">Upcoming Showtimes</h2>

                    {upcoming.length === 0 && (
                        <div className="empty-state">
                            <div className="empty-state-icon">🎭</div>
                            <h3>No upcoming showtimes</h3>
                            <p>Check back later for new scheduled screenings.</p>
                        </div>
                    )}

                    <div className="showtimes-grid">
                        {upcoming.map(st => (
                            <ShowtimeCard key={st._id} showtime={st} />
                        ))}
                    </div>

                    {past.length > 0 && (
                        <>
                            <h3 className="showtimes-past-label">Past Showtimes</h3>
                            <div className="showtimes-grid showtimes-past">
                                {past.map(st => (
                                    <ShowtimeCard key={st._id} showtime={st} past />
                                ))}
                            </div>
                        </>
                    )}
                </section>
            </div>
        </div>
    )
}

function ShowtimeCard({ showtime, past }) {
    const date = new Date(showtime.startTime)
    const dateStr = date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
    const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })

    const statusColor = {
        scheduled: 'badge-green',
        cancelled: 'badge-red',
        completed: 'badge-purple',
    }[showtime.status] || 'badge-gold'

    return (
        <div className={`showtime-card ${past ? 'showtime-past' : ''}`}>
            <div className="showtime-header">
                <div>
                    <div className="showtime-date">{dateStr}</div>
                    <div className="showtime-time">{timeStr}</div>
                </div>
                <span className={`badge ${statusColor}`}>{showtime.status}</span>
            </div>
            <div className="showtime-theater">
                🏛 {showtime.theater?.name || 'Unknown Theater'}
            </div>
            {!past && showtime.status === 'scheduled' && (
                <Link to={`/showtimes/${showtime._id}/seats`} className="btn btn-primary showtime-book-btn">
                    Select Seats
                </Link>
            )}
        </div>
    )
}
