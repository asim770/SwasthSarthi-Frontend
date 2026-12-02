import { createContext, useContext, useState, useEffect, useCallback, } from "react";
import { fetchCurrentUser, logoutUser, setCsrfToken } from "../api/client";
const AuthContext = createContext(undefined);
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const checkSession = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await fetchCurrentUser();
            setUser(data.user);
            setIsAuthenticated(true);
            if (data.csrfToken) {
                setCsrfToken(data.csrfToken);
            }
        }
        catch {
            // Unauthenticated is expected on initial visit
            setUser(null);
            setIsAuthenticated(false);
            setCsrfToken(null);
        }
        finally {
            setIsLoading(false);
        }
    }, []);
    useEffect(() => {
        let mounted = true;
        const initializeAuth = async () => {
            try {
                const data = await fetchCurrentUser();
                if (mounted) {
                    setUser(data.user);
                    setIsAuthenticated(true);
                    if (data.csrfToken) {
                        setCsrfToken(data.csrfToken);
                    }
                }
            }
            catch {
                if (mounted) {
                    setUser(null);
                    setIsAuthenticated(false);
                    setCsrfToken(null);
                }
            }
            finally {
                if (mounted) {
                    setIsLoading(false);
                }
            }
        };
        initializeAuth();
        return () => {
            mounted = false;
        };
    }, []);
    const loginSuccess = useCallback((authedUser, csrfToken) => {
        setUser(authedUser);
        setIsAuthenticated(true);
        setError(null);
        if (csrfToken) {
            setCsrfToken(csrfToken);
        }
    }, []);
    const logout = useCallback(async () => {
        setIsLoading(true);
        try {
            await logoutUser();
        }
        catch (err) {
            console.warn("Logout error:", err);
        }
        finally {
            setUser(null);
            setIsAuthenticated(false);
            setCsrfToken(null);
            setIsLoading(false);
        }
    }, []);
    return (<AuthContext.Provider value={{
            user,
            isAuthenticated,
            isLoading,
            error,
            loginSuccess,
            logout,
            checkSession,
        }}>
      {children}
    </AuthContext.Provider>);
}
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
