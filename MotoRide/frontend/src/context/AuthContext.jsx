
import { useState } from "react";

import { login as loginService } from "../services/authService";
import AuthContext from "./auth-context-value";

export function AuthProvider({ children }) {

  // Récupérer la session sauvegardée
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("motoride_user");

    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("motoride_token");
  });

  // Connexion
  const login = async (email, password) => {
    const result = await loginService(email, password);

    if (!result.user || !result.token) {
      throw new Error("Réponse d'authentification invalide");
    }

    setUser(result.user);
    setToken(result.token);

    localStorage.setItem(
      "motoride_user",
      JSON.stringify(result.user)
    );

    localStorage.setItem(
      "motoride_token",
      result.token
    );

    return result.user;
  };

  // Actualiser les informations de l'utilisateur connecté
  const updateUser = (updatedUser) => {
    setUser((previousUser) => {
      const mergedUser = {
        ...previousUser,
        ...updatedUser
      };

      localStorage.setItem(
        "motoride_user",
        JSON.stringify(mergedUser)
      );

      return mergedUser;
    });
  };

  // Déconnexion
  const logout = () => {
    setUser(null);
    setToken(null);

    localStorage.removeItem("motoride_user");
    localStorage.removeItem("motoride_token");
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    login,
    logout,
    updateUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
