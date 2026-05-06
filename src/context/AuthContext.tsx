import React, { createContext, useContext, useState } from 'react';

interface AuthState {
  token: string | null;
  email: string | null;
  tier: string | null;
}

interface AuthContextType extends AuthState {
  login: (token: string, email: string, tier: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    token: sessionStorage.getItem('jwt_token'),
    email: sessionStorage.getItem('user_email'),
    tier: sessionStorage.getItem('user_tier'),
  });

  const login = (token: string, email: string, tier: string) => {
    sessionStorage.setItem('jwt_token', token);
    sessionStorage.setItem('user_email', email);
    sessionStorage.setItem('user_tier', tier);
    setAuthState({ token, email, tier });
  };

  const logout = () => {
    sessionStorage.removeItem('jwt_token');
    sessionStorage.removeItem('user_email');
    sessionStorage.removeItem('user_tier');
    setAuthState({ token: null, email: null, tier: null });
  };

  const isAuthenticated = !!authState.token;

  return (
    <AuthContext.Provider value={{ ...authState, login, logout, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
