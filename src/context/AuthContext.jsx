import { createContext, useContext, useState, useEffect } from 'react'
import api from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        try {
            const stored = localStorage.getItem('cinebook_user')
            return stored ? JSON.parse(stored) : null
        } catch {
            return null
        }
    })
    const [token, setToken] = useState(() => localStorage.getItem('cinebook_token') || null)

    useEffect(() => {
        if (user) localStorage.setItem('cinebook_user', JSON.stringify(user))
        else localStorage.removeItem('cinebook_user')
    }, [user])

    useEffect(() => {
        if (token) localStorage.setItem('cinebook_token', token)
        else localStorage.removeItem('cinebook_token')
    }, [token])

    const login = (userData, userToken) => {
        setUser(userData)
        setToken(userToken)
    }

    const logout = () => {
        setUser(null)
        setToken(null)
    }

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isLoggedIn: !!user }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    return useContext(AuthContext)
}
