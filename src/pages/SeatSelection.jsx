import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getShowtimeSeats, bookSeats, createRazorpayOrder } from '../api/axios'
import './SeatSelection.css'

export default function SeatSelection() {
    const { id } = useParams()
    const navigate = useNavigate()
    const [data, setData] = useState(null)
    const [selected, setSelected] = useState([])
    const [loading, setLoading] = useState(true)
    const [booking, setBooking] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        const fetch = async () => {
            try {
                const res = await getShowtimeSeats(id)
                setData(res.data.data)
            } catch {
                setError('Failed to load seat map.')
            } finally {
                setLoading(false)
            }
        }
        fetch()
    }, [id])

    const toggleSeat = (seat) => {
        setSelected(prev => {
            const exists = prev.find(s => s.seat_number === seat.seat_number)
            if (exists) return prev.filter(s => s.seat_number !== seat.seat_number)
            return [...prev, seat]
        })
    }

    const totalAmount = selected.reduce((sum, s) => sum + s.price, 0)

    const ensureRazorpayLoaded = () => {
        if (typeof window === 'undefined') return false
        return typeof window.Razorpay === 'function'
    }

    const handleBook = async () => {
        if (!selected.length) return
        setBooking(true)
        setError('')
        try {
            const payload = {
                showtimeId: id,
                seats: selected.map(s => s.seat_number),
            }
            try {
                const res = await createRazorpayOrder(payload)
                const { order_id, amount, currency, key_id, movieTitle } = res.data;

                if (!ensureRazorpayLoaded()) {
                    throw new Error('Payment gateway is unavailable right now. Please refresh and try again.')
                }

                const options = {
                    key: key_id,
                    amount: amount,
                    currency: currency,
                    name: "Cinebook",
                    description: movieTitle,
                    order_id: order_id,
                    handler: async function (response) {
                        try {
                            setBooking(true);
                            await bookSeats({
                                ...payload,
                                razorpay_payment_id: response.razorpay_payment_id,
                                razorpay_order_id: response.razorpay_order_id,
                                razorpay_signature: response.razorpay_signature
                            });
                            setSuccess(true);
                            setTimeout(() => navigate('/reservations'), 2000);
                        } catch (err) {
                            setError(err.response?.data?.message || 'Payment verification failed.');
                            setBooking(false);
                        }
                    },
                    theme: { color: "#f5a623" },
                    modal: {
                        ondismiss: function () {
                            setBooking(false);
                        }
                    }
                };

                const rzp = new window.Razorpay(options);
                rzp.on('payment.failed', function (response) {
                    setError("Payment Failed.");
                    setBooking(false);
                });
                rzp.open();
            } catch (err) {
                // Fallback if Razorpay is not configured in the backend
                if (err.response?.status === 500 && err.response?.data?.message?.includes('Razorpay keys')) {
                    await bookSeats(payload)
                    setSuccess(true)
                    setTimeout(() => navigate('/reservations'), 2000)
                    return
                }
                throw err
            }
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Booking failed. Please try again.')
            setBooking(false)
        }
    }

    if (loading) return <div className="page-wrapper"><div className="spinner-wrapper"><div className="spinner" /></div></div>

    if (!data) return (
        <div className="page-wrapper container">
            <div className="alert alert-error" style={{ marginTop: 40 }}>{error || 'Showtime not found.'}</div>
        </div>
    )

    const { movie, theater, availableSeats, bookedSeats } = data

    // Group available seats by row
    const rowMap = {}
    availableSeats.forEach(seat => {
        if (!rowMap[seat.row_label]) rowMap[seat.row_label] = []
        rowMap[seat.row_label].push(seat)
    })
    bookedSeats.forEach(seat => {
        if (!rowMap[seat.row_label]) rowMap[seat.row_label] = []
        rowMap[seat.row_label].push({ ...seat, booked: true })
    })
    const rows = Object.keys(rowMap).sort()

    return (
        <div className="page-wrapper">
            <div className="seat-page">
                <div className="container">
                    <div className="seat-header">
                        <div>
                            <h1 className="section-title">{movie?.title}</h1>
                            <p className="seat-theater">🏛 {theater?.name}</p>
                        </div>
                    </div>

                    {error && <div className="alert alert-error">{error}</div>}
                    {success && <div className="alert alert-success">✓ Booking confirmed! Redirecting...</div>}

                    {/* Screen */}
                    <div className="screen-wrap">
                        <div className="screen">SCREEN</div>
                        <div className="screen-glow" />
                    </div>

                    {/* Seat Legend */}
                    <div className="seat-legend">
                        <span className="legend-item"><span className="seat-demo available"></span> Available</span>
                        <span className="legend-item"><span className="seat-demo selected"></span> Selected</span>
                        <span className="legend-item"><span className="seat-demo booked"></span> Booked</span>
                    </div>

                    {/* Seat Map */}
                    <div className="seat-map">
                        {rows.map(rowLabel => (
                            <div key={rowLabel} className="seat-row">
                                <span className="row-label">{rowLabel}</span>
                                <div className="seats-in-row">
                                    {rowMap[rowLabel]
                                        .sort((a, b) => a.col_number - b.col_number)
                                        .map(seat => {
                                            const isBooked = seat.booked
                                            const isSelected = selected.find(s => s.seat_number === seat.seat_number)
                                            return (
                                                <button
                                                    key={seat.seat_number}
                                                    className={`seat ${isBooked ? 'booked' : isSelected ? 'selected' : 'available'}`}
                                                    onClick={() => !isBooked && toggleSeat(seat)}
                                                    title={`${seat.seat_number} — ₹${seat.price}`}
                                                    disabled={isBooked}
                                                >
                                                    {seat.col_number}
                                                </button>
                                            )
                                        })}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Booking Summary */}
                    {selected.length > 0 && (
                        <div className="booking-summary">
                            <div className="summary-info">
                                <div className="summary-seats">
                                    {selected.map(s => (
                                        <span key={s.seat_number} className="selected-seat-chip">{s.seat_number}</span>
                                    ))}
                                </div>
                                <div className="summary-total">
                                    <span className="total-label">Total</span>
                                    <span className="total-amount">₹{totalAmount}</span>
                                </div>
                            </div>
                            <button className="btn btn-primary" onClick={handleBook} disabled={booking || success}>
                                {booking ? 'Processing...' : `Pay & Book (${selected.length} seat${selected.length > 1 ? 's' : ''})`}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
