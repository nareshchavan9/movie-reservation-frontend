import axios from 'axios'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1'

const api = axios.create({
    baseURL: apiBaseUrl,
    withCredentials: true,
})

// Attach token from localStorage to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('cinebook_token')
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

// Auth
export const signup = (data) => api.post('/signup', data)
export const login = (data) => api.post('/login', data)
export const getMe = () => api.get('/me')

// Movies
export const getMovies = (search = '') => api.get(`/getMovies${search ? `?search=${search}` : ''}`)
export const getMovieById = (id) => api.get(`/getMovie/${id}`)
export const createMovie = (formData) => api.post('/create', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
export const updateMovie = (id, data) => api.put(`/update/${id}`, data)
export const deleteMovie = (id) => api.delete(`/delete/${id}`)

// Genres
export const getAllGenres = () => api.get('/getAllGenre')
export const createGenre = (data) => api.post('/createGenre', data)

// Showtimes
export const getShowtimes = (params = {}) => api.get('/showtimes', { params })
export const getShowtimeSeats = (id) => api.get(`/showtimes/${id}/seats`)
export const createShowtime = (data) => api.post('/showtimes', data)
export const updateShowtime = (id, data) => api.put(`/showtimes/${id}`, data)
export const deleteShowtime = (id) => api.delete(`/showtimes/${id}`)

// Reservations
export const bookSeats = (data) => api.post('/reservations', data)
export const createRazorpayOrder = (data) => api.post('/create-razorpay-order', data)
export const getMyReservations = () => api.get('/reservations/my')
export const cancelReservation = (id) => api.delete(`/reservations/${id}`)
export const getAllReservations = () => api.get('/reservations')

// Reports
export const getRevenueReport = (params) => api.get('/reports/revenue', { params })
export const getOccupancyReport = () => api.get('/reports/occupancy')
export const getPopularMovies = () => api.get('/reports/popular-movies')

// Users
export const getAllUsers = () => api.get('/getAllUsers')

// Theaters
export const createTheater = (data) => api.post('/createTheater', data)
export const getAllTheaters = () => api.get('/theaters')
export const deleteTheater = (id) => api.delete(`/theaters/${id}`)

export default api
