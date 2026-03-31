import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import MovieDetail from './pages/MovieDetail'
import SeatSelection from './pages/SeatSelection'
import MyReservations from './pages/MyReservations'
import AdminDashboard from './pages/AdminDashboard'
import ProtectedRoute from './components/ProtectedRoute'

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/movies/:id" element={<MovieDetail />} />
                    <Route
                        path="/showtimes/:id/seats"
                        element={
                            <ProtectedRoute>
                                <SeatSelection />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/reservations"
                        element={
                            <ProtectedRoute>
                                <MyReservations />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute adminOnly>
                                <AdminDashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}
