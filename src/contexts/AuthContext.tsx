import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface User {
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => boolean;
  signup: (email: string, password: string, name: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const currentUser = localStorage.getItem("wakatime-current-user");
    if (currentUser) {
      setUser(JSON.parse(currentUser));
    }
  }, []);

  const signup = (email: string, password: string, name: string) => {
    const users = JSON.parse(localStorage.getItem("wakatime-users") || "[]");
    
    if (users.find((u: any) => u.email === email)) {
      return false;
    }

    const newUser = { email, password, name };
    users.push(newUser);
    localStorage.setItem("wakatime-users", JSON.stringify(users));
    
    const userData = { email, name };
    setUser(userData);
    localStorage.setItem("wakatime-current-user", JSON.stringify(userData));
    return true;
  };

  const login = (email: string, password: string) => {
    const users = JSON.parse(localStorage.getItem("wakatime-users") || "[]");
    const user = users.find((u: any) => u.email === email && u.password === password);
    
    if (user) {
      const userData = { email: user.email, name: user.name };
      setUser(userData);
      localStorage.setItem("wakatime-current-user", JSON.stringify(userData));
      return true;
    }
    return false;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("wakatime-current-user");
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
