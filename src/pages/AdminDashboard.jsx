import { useState, useEffect, useCallback } from 'react'
import {
    getAllUsers, getAllReservations, getRevenueReport,
    getOccupancyReport, getPopularMovies,
    createTheater, getAllTheaters, deleteTheater,
    createGenre, getAllGenres,
    getMovies, createMovie, deleteMovie,
    getShowtimes, createShowtime, deleteShowtime,
} from '../api/axios'
import './AdminDashboard.css'

const TABS = ['Overview', 'Movies', 'Showtimes', 'Theaters', 'Users', 'Reservations', 'Reports']

export default function AdminDashboard() {
    const [activeTab, setActiveTab] = useState('Overview')

    return (
        <div className="page-wrapper">
            <div className="container admin-page">
                <div className="admin-header">
                    <h1 className="section-title">Admin Dashboard</h1>
                    <p className="section-subtitle">Full control over your cinema platform</p>
                </div>

                {/* Tabs */}
                <div className="admin-tabs">
                    {TABS.map(tab => (
                        <button
                            key={tab}
                            className={`admin-tab ${activeTab === tab ? 'active' : ''}`}
                            onClick={() => setActiveTab(tab)}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                <div className="admin-tab-content">
                    {activeTab === 'Overview' && <OverviewTab />}
                    {activeTab === 'Movies' && <MoviesTab />}
                    {activeTab === 'Showtimes' && <ShowtimesTab />}
                    {activeTab === 'Theaters' && <TheatersTab />}
                    {activeTab === 'Users' && <UsersTab />}
                    {activeTab === 'Reservations' && <ReservationsTab />}
                    {activeTab === 'Reports' && <ReportsTab />}
                </div>
            </div>
        </div>
    )
}

/* ─── Overview ─────────────────────────────────────────── */
function OverviewTab() {
    const [stats, setStats] = useState({ users: 0, bookings: 0, revenue: 0, popular: 0 })
    const [popular, setPopular] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetch = async () => {
            const [usersRes, reservationsRes, revenueRes, popularRes] = await Promise.allSettled([
                getAllUsers(), getAllReservations(), getRevenueReport(), getPopularMovies(),
            ])
            const users = usersRes.status === 'fulfilled' ? (usersRes.value.data.allUsers || []).length : 0
            const reservations = reservationsRes.status === 'fulfilled' ? reservationsRes.value.data.data || [] : []
            const revenue = revenueRes.status === 'fulfilled' ? revenueRes.value.data.data?.totalRevenue || 0 : 0
            const pop = popularRes.status === 'fulfilled' ? popularRes.value.data.data || [] : []
            setStats({ users, bookings: reservations.filter(r => r.status === 'confirmed').length, revenue, popular: pop.length })
            setPopular(pop)
            setLoading(false)
        }
        fetch()
    }, [])

    if (loading) return <Spinner />

    return (
        <>
            <div className="admin-stats">
                <StatCard icon="👥" label="Total Users" value={stats.users} color="purple" />
                <StatCard icon="🎟" label="Confirmed Bookings" value={stats.bookings} color="gold" />
                <StatCard icon="💰" label="Total Revenue" value={`₹${stats.revenue.toLocaleString()}`} color="green" />
                <StatCard icon="🎬" label="Popular Movies" value={stats.popular} color="blue" />
            </div>

            {popular.length > 0 && (
                <div className="admin-widget" style={{ marginTop: 24 }}>
                    <h3 className="widget-title">🔥 Most Popular Movies</h3>
                    <div className="popular-list">
                        {popular.slice(0, 5).map((m, i) => (
                            <div key={m.movieId} className="popular-item">
                                <span className="popular-rank">#{i + 1}</span>
                                <span className="popular-title">{m.title}</span>
                                <span className="popular-tickets">{m.ticketsSold} tickets</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </>
    )
}

/* ─── Movies ───────────────────────────────────────────── */
function MoviesTab() {
    const [movies, setMovies] = useState([])
    const [genres, setGenres] = useState([])
    const [loading, setLoading] = useState(true)
    const [formOpen, setFormOpen] = useState(false)
    const [msg, setMsg] = useState('')
    const [err, setErr] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [form, setForm] = useState({ title: '', desc: '', duration_min: '', genre_id: '', poster: null })

    const load = useCallback(async () => {
        setLoading(true)
        const [moviesRes, genresRes] = await Promise.allSettled([getMovies(), getAllGenres()])
        if (moviesRes.status === 'fulfilled') setMovies(moviesRes.value.data.data || [])
        if (genresRes.status === 'fulfilled') setGenres(genresRes.value.data.getAll || [])
        setLoading(false)
    }, [])

    useEffect(() => { load() }, [load])

    const handleSubmit = async e => {
        e.preventDefault()
        setMsg(''); setErr(''); setSubmitting(true)
        try {
            const fd = new FormData()
            fd.append('title', form.title)
            fd.append('desc', form.desc)
            fd.append('duration_min', form.duration_min)
            fd.append('genre_id', form.genre_id)
            if (form.poster) fd.append('poster', form.poster)
            await createMovie(fd)
            setMsg('✓ Movie created successfully!')
            setForm({ title: '', desc: '', duration_min: '', genre_id: '', poster: null })
            setFormOpen(false)
            load()
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to create movie.')
        } finally { setSubmitting(false) }
    }

    const handleDelete = async (id, title) => {
        if (!confirm(`Delete "${title}"?`)) return
        try {
            await deleteMovie(id)
            setMovies(prev => prev.filter(m => m._id !== id))
            setMsg('✓ Movie deleted.')
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to delete movie.')
        }
    }

    return (
        <div>
            <div className="crud-header">
                <h2 className="crud-title">Movies</h2>
                <button className="btn btn-primary" onClick={() => setFormOpen(v => !v)}>
                    {formOpen ? '✕ Cancel' : '+ Add Movie'}
                </button>
            </div>

            {msg && <div className="alert alert-success">{msg}</div>}
            {err && <div className="alert alert-error">{err}</div>}

            {formOpen && (
                <div className="admin-widget crud-form-widget">
                    <h3 className="widget-title">New Movie</h3>
                    <form onSubmit={handleSubmit} className="widget-form">
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Title *</label>
                                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required placeholder="Movie title" />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Duration (min) *</label>
                                <input className="form-input" type="number" value={form.duration_min} onChange={e => setForm({ ...form, duration_min: e.target.value })} required placeholder="120" />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Description *</label>
                            <textarea className="form-input" rows={3} value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} required placeholder="Movie description..." style={{ resize: 'vertical' }} />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Genre *</label>
                                <select className="form-input" value={form.genre_id} onChange={e => setForm({ ...form, genre_id: e.target.value })} required>
                                    <option value="">Select genre</option>
                                    {genres.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Poster Image *</label>
                                <input className="form-input" type="file" accept="image/*" onChange={e => setForm({ ...form, poster: e.target.files[0] })} required />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Creating...' : 'Create Movie'}
                        </button>
                    </form>
                </div>
            )}

            {loading ? <Spinner /> : (
                <div className="crud-grid">
                    {movies.length === 0 && <EmptyState icon="🎬" text="No movies yet. Add one above." />}
                    {movies.map(movie => (
                        <div key={movie._id} className="crud-card">
                            <div className="crud-card-poster">
                                <img src={movie.poster_url} alt={movie.title} onError={e => e.target.style.display = 'none'} />
                                <div className="crud-card-overlay">
                                    <button className="btn btn-danger crud-del-btn" onClick={() => handleDelete(movie._id, movie.title)}>🗑 Delete</button>
                                </div>
                            </div>
                            <div className="crud-card-body">
                                <h4 className="crud-card-title">{movie.title}</h4>
                                <div className="crud-card-meta">
                                    {movie.genre_id?.name && <span className="badge badge-gold">{movie.genre_id.name}</span>}
                                    {movie.duration_min && <span className="meta-chip">⏱ {movie.duration_min}m</span>}
                                </div>
                                <p className="crud-card-desc">{movie.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}

/* ─── Showtimes ────────────────────────────────────────── */
function ShowtimesTab() {
    const [showtimes, setShowtimes] = useState([])
    const [movies, setMovies] = useState([])
    const [theaters, setTheaters] = useState([])
    const [loading, setLoading] = useState(true)
    const [formOpen, setFormOpen] = useState(false)
    const [msg, setMsg] = useState('')
    const [err, setErr] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [form, setForm] = useState({ movieId: '', theaterId: '', startTime: '', endTime: '' })

    const load = useCallback(async () => {
        setLoading(true)
        const [stRes, mvRes, thRes] = await Promise.allSettled([getShowtimes(), getMovies(), getAllTheaters()])
        if (stRes.status === 'fulfilled') setShowtimes(stRes.value.data.data || [])
        if (mvRes.status === 'fulfilled') setMovies(mvRes.value.data.data || [])
        if (thRes.status === 'fulfilled') setTheaters(thRes.value.data.data || [])
        setLoading(false)
    }, [])

    useEffect(() => { load() }, [load])

    const handleSubmit = async e => {
        e.preventDefault()
        setMsg(''); setErr(''); setSubmitting(true)
        try {
            await createShowtime(form)
            setMsg('✓ Showtime created!')
            setForm({ movieId: '', theaterId: '', startTime: '', endTime: '' })
            setFormOpen(false)
            load()
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to create showtime.')
        } finally { setSubmitting(false) }
    }

    const handleDelete = async (id) => {
        if (!confirm('Delete this showtime?')) return
        try {
            await deleteShowtime(id)
            setShowtimes(prev => prev.filter(s => s._id !== id))
            setMsg('✓ Showtime deleted.')
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to delete showtime.')
        }
    }

    const statusClass = { scheduled: 'badge-green', cancelled: 'badge-red', completed: 'badge-purple' }

    return (
        <div>
            <div className="crud-header">
                <h2 className="crud-title">Showtimes</h2>
                <button className="btn btn-primary" onClick={() => setFormOpen(v => !v)}>
                    {formOpen ? '✕ Cancel' : '+ Add Showtime'}
                </button>
            </div>

            {msg && <div className="alert alert-success">{msg}</div>}
            {err && <div className="alert alert-error">{err}</div>}

            {formOpen && (
                <div className="admin-widget crud-form-widget">
                    <h3 className="widget-title">New Showtime</h3>
                    <form onSubmit={handleSubmit} className="widget-form">
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Movie *</label>
                                <select className="form-input" value={form.movieId} onChange={e => setForm({ ...form, movieId: e.target.value })} required>
                                    <option value="">Select movie</option>
                                    {movies.map(m => <option key={m._id} value={m._id}>{m.title}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Theater *</label>
                                <select className="form-input" value={form.theaterId} onChange={e => setForm({ ...form, theaterId: e.target.value })} required>
                                    <option value="">Select theater</option>
                                    {theaters.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Start Time *</label>
                                <input className="form-input" type="datetime-local" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">End Time</label>
                                <input className="form-input" type="datetime-local" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} />
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary" disabled={submitting}>
                            {submitting ? 'Creating...' : 'Create Showtime'}
                        </button>
                    </form>
                </div>
            )}

            {loading ? <Spinner /> : (
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Movie</th>
                                <th>Theater</th>
                                <th>Start Time</th>
                                <th>End Time</th>
                                <th>Status</th>
                                <th>Booked Seats</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {showtimes.length === 0 && (
                                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No showtimes yet. Add one above.</td></tr>
                            )}
                            {showtimes.map(st => (
                                <tr key={st._id}>
                                    <td><strong>{st.movie?.title || '—'}</strong></td>
                                    <td>{st.theater?.name || '—'}</td>
                                    <td>{new Date(st.startTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                                    <td>{st.endTime ? new Date(st.endTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</td>
                                    <td><span className={`badge ${statusClass[st.status] || 'badge-gold'}`}>{st.status}</span></td>
                                    <td>{st.bookedSeats?.length ?? 0}</td>
                                    <td>
                                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(st._id)}>🗑 Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

/* ─── Theaters ─────────────────────────────────────────── */
function TheatersTab() {
    const [theaters, setTheaters] = useState([])
    const [genres, setGenres] = useState([])
    const [loading, setLoading] = useState(true)
    const [formOpen, setFormOpen] = useState(false)
    const [msg, setMsg] = useState('')
    const [err, setErr] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [theaterForm, setTheaterForm] = useState({ name: '', total_rows: '', total_cols: '' })
    const [genreForm, setGenreForm] = useState({ name: '' })

    const load = useCallback(async () => {
        setLoading(true)
        const [thRes, gnRes] = await Promise.allSettled([getAllTheaters(), getAllGenres()])
        if (thRes.status === 'fulfilled') setTheaters(thRes.value.data.data || [])
        if (gnRes.status === 'fulfilled') setGenres(gnRes.value.data.getAll || [])
        setLoading(false)
    }, [])

    useEffect(() => { load() }, [load])

    const handleCreateTheater = async e => {
        e.preventDefault()
        setMsg(''); setErr(''); setSubmitting(true)
        try {
            await createTheater({ ...theaterForm, total_rows: Number(theaterForm.total_rows), total_cols: Number(theaterForm.total_cols) })
            setMsg('✓ Theater created!')
            setTheaterForm({ name: '', total_rows: '', total_cols: '' })
            setFormOpen(false)
            load()
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to create theater.')
        } finally { setSubmitting(false) }
    }

    const handleCreateGenre = async e => {
        e.preventDefault()
        setMsg(''); setErr('')
        try {
            await createGenre(genreForm)
            setMsg(`✓ Genre "${genreForm.name}" added!`)
            setGenreForm({ name: '' })
            load()
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to create genre.')
        }
    }

    const handleDeleteTheater = async (id, name) => {
        if (!confirm(`Delete theater "${name}"?`)) return
        try {
            await deleteTheater(id)
            setTheaters(prev => prev.filter(t => t._id !== id))
            setMsg('✓ Theater deleted.')
        } catch (error) {
            setErr(error.response?.data?.message || 'Failed to delete theater.')
        }
    }

    return (
        <div>
            <div className="crud-header">
                <h2 className="crud-title">Theaters & Genres</h2>
                <button className="btn btn-primary" onClick={() => setFormOpen(v => !v)}>
                    {formOpen ? '✕ Cancel' : '+ Add Theater'}
                </button>
            </div>

            {msg && <div className="alert alert-success">{msg}</div>}
            {err && <div className="alert alert-error">{err}</div>}

            {formOpen && (
                <div className="admin-grid" style={{ marginBottom: 24 }}>
                    <div className="admin-widget crud-form-widget">
                        <h3 className="widget-title">🏛 Create Theater</h3>
                        <form onSubmit={handleCreateTheater} className="widget-form">
                            <div className="form-group">
                                <label className="form-label">Theater Name *</label>
                                <input className="form-input" placeholder="IMAX Hall 1" value={theaterForm.name}
                                    onChange={e => setTheaterForm({ ...theaterForm, name: e.target.value })} required />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Rows (max 26)</label>
                                    <input className="form-input" type="number" min="1" max="26" placeholder="10"
                                        value={theaterForm.total_rows} onChange={e => setTheaterForm({ ...theaterForm, total_rows: e.target.value })} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Columns</label>
                                    <input className="form-input" type="number" min="1" placeholder="15"
                                        value={theaterForm.total_cols} onChange={e => setTheaterForm({ ...theaterForm, total_cols: e.target.value })} required />
                                </div>
                            </div>
                            <button type="submit" className="btn btn-primary" disabled={submitting}>
                                {submitting ? 'Creating...' : 'Create Theater'}
                            </button>
                        </form>
                    </div>

                    <div className="admin-widget crud-form-widget">
                        <h3 className="widget-title">🎭 Add Genre</h3>
                        <form onSubmit={handleCreateGenre} className="widget-form">
                            <div className="form-group">
                                <label className="form-label">Genre Name *</label>
                                <input className="form-input" placeholder="Action, Comedy, Thriller..."
                                    value={genreForm.name} onChange={e => setGenreForm({ name: e.target.value })} required />
                            </div>
                            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                                Add Genre
                            </button>
                        </form>

                        {genres.length > 0 && (
                            <div style={{ marginTop: 16 }}>
                                <p className="form-label" style={{ marginBottom: 10 }}>Existing genres</p>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                    {genres.map(g => <span key={g._id} className="badge badge-gold">{g.name}</span>)}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {loading ? <Spinner /> : (
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Theater Name</th>
                                <th>Rows</th>
                                <th>Columns</th>
                                <th>Total Seats</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {theaters.length === 0 && (
                                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No theaters yet. Add one above.</td></tr>
                            )}
                            {theaters.map(t => (
                                <tr key={t._id}>
                                    <td><strong>{t.name}</strong></td>
                                    <td>{t.total_rows}</td>
                                    <td>{t.total_cols}</td>
                                    <td>{t.total_rows * t.total_cols}</td>
                                    <td>{new Date(t.createdAt).toLocaleDateString('en-IN')}</td>
                                    <td>
                                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTheater(t._id, t.name)}>🗑 Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

/* ─── Users ────────────────────────────────────────────── */
function UsersTab() {
    const [users, setUsers] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getAllUsers()
            .then(r => setUsers(r.data.allUsers || []))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <Spinner />
    return (
        <div>
            <div className="crud-header"><h2 className="crud-title">Users ({users.length})</h2></div>
            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
                    <tbody>
                        {users.length === 0 && <tr><td colSpan={4} className="empty-td">No users found.</td></tr>}
                        {users.map(u => (
                            <tr key={u._id}>
                                <td><strong>{u.name}</strong></td>
                                <td>{u.email}</td>
                                <td><span className={`badge ${u.role === 'admin' ? 'badge-purple' : 'badge-gold'}`}>{u.role}</span></td>
                                <td>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

/* ─── Reservations ─────────────────────────────────────── */
function ReservationsTab() {
    const [reservations, setReservations] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        getAllReservations()
            .then(r => setReservations(r.data.data || []))
            .finally(() => setLoading(false))
    }, [])

    if (loading) return <Spinner />
    return (
        <div>
            <div className="crud-header"><h2 className="crud-title">All Reservations ({reservations.length})</h2></div>
            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead><tr><th>User</th><th>Movie</th><th>Theater</th><th>Seats</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
                    <tbody>
                        {reservations.length === 0 && <tr><td colSpan={7} className="empty-td">No reservations found.</td></tr>}
                        {reservations.map(r => (
                            <tr key={r._id}>
                                <td>{r.user?.name || '—'}</td>
                                <td><strong>{r.showTime?.movie?.title || '—'}</strong></td>
                                <td>{r.showTime?.theater?.name || '—'}</td>
                                <td>{r.seats.map(s => s.seatNumber).join(', ')}</td>
                                <td>₹{r.total_amount}</td>
                                <td><span className={`badge ${r.status === 'confirmed' ? 'badge-green' : 'badge-red'}`}>{r.status}</span></td>
                                <td>{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

/* ─── Reports ──────────────────────────────────────────── */
function ReportsTab() {
    const [revenue, setRevenue] = useState(null)
    const [occupancy, setOccupancy] = useState([])
    const [popular, setPopular] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.allSettled([getRevenueReport(), getOccupancyReport(), getPopularMovies()]).then(([rv, oc, po]) => {
            if (rv.status === 'fulfilled') setRevenue(rv.value.data.data)
            if (oc.status === 'fulfilled') setOccupancy(oc.value.data.data || [])
            if (po.status === 'fulfilled') setPopular(po.value.data.data || [])
            setLoading(false)
        })
    }, [])

    const totalRevenue = revenue?.totalRevenue || 0
    if (loading) return <Spinner />

    return (
        <div>
            <div className="crud-header"><h2 className="crud-title">Reports & Analytics</h2></div>
            <div className="admin-grid">
                <div className="admin-widget">
                    <h3 className="widget-title">💰 Revenue Breakdown</h3>
                    <div className="revenue-total">₹{totalRevenue.toLocaleString()}<span className="revenue-total-label"> total</span></div>
                    <div className="revenue-list">
                        {(revenue?.breakdown || []).map(day => (
                            <div key={day._id} className="revenue-row">
                                <span className="revenue-date">{day._id}</span>
                                <div className="revenue-bar-wrap">
                                    <div className="revenue-bar" style={{ width: `${Math.min(100, (day.totalRevenue / (totalRevenue || 1)) * 100)}%` }} />
                                </div>
                                <span className="revenue-amount">₹{day.totalRevenue.toLocaleString()}</span>
                            </div>
                        ))}
                        {(!revenue?.breakdown?.length) && <p className="empty-text">No revenue data yet.</p>}
                    </div>
                </div>
                <div className="admin-widget">
                    <h3 className="widget-title">📊 Theater Occupancy</h3>
                    {occupancy.slice(0, 10).map(row => (
                        <div key={row.showtimeId} className="occupancy-row">
                            <div className="occupancy-info">
                                <span className="occupancy-movie">{row.movie}</span>
                                <span className="occupancy-theater">{row.theater}</span>
                            </div>
                            <div className="occupancy-bar-wrap">
                                <div className="occupancy-bar" style={{ width: `${row.occupancy}%` }} />
                            </div>
                            <span className="occupancy-percent">{row.occupancy}%</span>
                        </div>
                    ))}
                    {occupancy.length === 0 && <p className="empty-text">No occupancy data yet.</p>}
                </div>
            </div>
        </div>
    )
}

/* ─── Helpers ──────────────────────────────────────────── */
function Spinner() {
    return <div className="spinner-wrapper"><div className="spinner" /></div>
}
function StatCard({ icon, label, value, color }) {
    return (
        <div className={`stat-card stat-${color}`}>
            <div className="stat-icon">{icon}</div>
            <div>
                <div className="stat-value">{value}</div>
                <div className="stat-label">{label}</div>
            </div>
        </div>
    )
}
function EmptyState({ icon, text }) {
    return (
        <div className="empty-state" style={{ gridColumn: '1/-1' }}>
            <div className="empty-state-icon">{icon}</div>
            <h3>{text}</h3>
        </div>
    )
}
