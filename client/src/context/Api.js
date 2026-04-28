import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 10000,
});

// Intercepteur pour gérer les erreurs réseau
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === "ECONNREFUSED" || error.message === "Network Error" || error.message?.includes("Failed to fetch")) {
      error.message = "Impossible de se connecter au serveur. Vérifiez votre connexion.";
    }
    return Promise.reject(error);
  }
);
