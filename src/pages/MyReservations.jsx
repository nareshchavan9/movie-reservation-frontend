import { useState, useEffect } from 'react'
import { getMyReservations, cancelReservation } from '../api/axios'
import './MyReservations.css'

export default function MyReservations() {
    const [reservations, setReservations] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const fetchReservations = async () => {
        try {
            const res = await getMyReservations()
            setReservations(res.data.data || [])
        } catch {
            setError('Failed to load reservations.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchReservations() }, [])

    const handleCancel = async (id) => {
        if (!confirm('Cancel this reservation?')) return
        try {
            await cancelReservation(id)
            setReservations(prev => prev.map(r => r._id === id ? { ...r, status: 'cancelled' } : r))
        } catch (err) {
            alert(err.response?.data?.message || 'Cannot cancel this reservation.')
        }
    }

    return (
        <div className="page-wrapper">
            <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
                <div className="section-header">
                    <h1 className="section-title">My Tickets</h1>
                    <p className="section-subtitle">Your movie bookings and reservation history</p>
                </div>

                {loading && <div className="spinner-wrapper"><div className="spinner" /></div>}
                {error && <div className="alert alert-error">{error}</div>}

                {!loading && reservations.length === 0 && (
                    <div className="empty-state">
                        <div className="empty-state-icon">🎟</div>
                        <h3>No reservations yet</h3>
                        <p>Browse movies and book your first seats!</p>
                    </div>
                )}

                <div className="reservations-list">
                    {reservations.map(r => (
                        <ReservationCard key={r._id} reservation={r} onCancel={handleCancel} />
                    ))}
                </div>
            </div>
        </div>
    )
}

function ReservationCard({ reservation, onCancel }) {
    const { showTime, seats, total_amount, status, createdAt } = reservation
    const movie = showTime?.movie
    const theater = showTime?.theater

    const showDate = showTime?.startTime
        ? new Date(showTime.startTime).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
        : '—'

    const bookingDate = new Date(createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })

    const statusClass = { confirmed: 'badge-green', cancelled: 'badge-red' }[status] || 'badge-gold'

    const canCancel = status === 'confirmed' && showTime?.startTime && new Date(showTime.startTime) > new Date()

    return (
        <div className={`reservation-card ${status === 'cancelled' ? 'res-cancelled' : ''}`}>
            <div className="res-left">
                {movie?.poster_url && (
                    <img src={movie.poster_url} alt={movie.title} className="res-poster" />
                )}
                {!movie?.poster_url && <div className="res-poster-fallback">🎬</div>}
            </div>

            <div className="res-details">
                <div className="res-top">
                    <div>
                        <h3 className="res-movie-title">{movie?.title || 'Unknown Movie'}</h3>
                        <p className="res-theater">🏛 {theater?.name || 'Unknown Theater'}</p>
                    </div>
                    <span className={`badge ${statusClass}`}>{status}</span>
                </div>

                <div className="res-info-row">
                    <span>📅 {showDate}</span>
                    <span>🎟 Booked: {bookingDate}</span>
                </div>

                <div className="res-seats">
                    {seats.map(s => (
                        <span key={s.seatNumber} className="selected-seat-chip">{s.seatNumber}</span>
                    ))}
                </div>

                <div className="res-footer">
                    <div className="res-amount">
                        <span className="res-amount-label">Total Paid</span>
                        <span className="res-amount-value">₹{total_amount}</span>
                    </div>
                    {canCancel && (
                        <button className="btn btn-danger" onClick={() => onCancel(reservation._id)}>
                            Cancel Booking
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
