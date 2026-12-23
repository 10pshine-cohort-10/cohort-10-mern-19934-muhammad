import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { Guard } from "./components/RouteGuards";
import { AuthPage } from "./pages/AuthPage";
import { DashboardPage } from "./pages/DashboardPage";

export default function App() {
  useEffect(() => {
    document.documentElement.dataset.theme = localStorage.getItem("notesmesh-theme") === "light" ? "light" : "dark";
  }, []);
  return <AuthProvider><Routes>
    <Route path="/login" element={<Guard publicOnly><AuthPage mode="login" /></Guard>} />
    <Route path="/register" element={<Guard publicOnly><AuthPage mode="register" /></Guard>} />
    <Route path="/app" element={<Guard><DashboardPage /></Guard>} />
    <Route path="*" element={<Navigate to="/app" replace />} />
  </Routes></AuthProvider>;
}