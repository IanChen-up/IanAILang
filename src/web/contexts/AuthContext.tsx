import React, { createContext, useContext, useState } from 'react';

export interface User {
  id: number;
  email: string;
  is_admin?: boolean;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Hardcoded local user for local portfolio mode
  const [user] = useState<User>({ id: 1, email: 'local@portfolio', is_admin: true });

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: true,
        isGuest: false,
        isAdmin: true
      }}
    >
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
