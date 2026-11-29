import { useCallback, useEffect, useRef, useState } from "react";
import { FiBell, FiHome, FiNavigation, FiTool, FiUser } from "react-icons/fi";
import { FaQrcode } from "react-icons/fa";
import "./MobileShell.css";
import { Link, NavLink, Outlet } from "react-router-dom";
import { apiFetch } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";
import { activarPush } from "../utils/push";

const navItems = [
  { to: "/", label: "Inicio", icon: FiHome, end: true },
  { to: "/viajes", label: "Viajes", icon: FiNavigation },
  { to: "/escanear", label: "Escanear", icon: FaQrcode, primary: true },
  { to: "/fallas", label: "Fallas", icon: FiTool },
  { to: "/perfil", label: "Perfil", icon: FiUser },
];

export default function MobileShell() {
  const { usuario } = useAuth();
  const mecanico = usuario?.rol === "mecanico";
  const gestion = mecanico || usuario?.rol === "operador";
  const items = gestion ? [
    { to: "/", label: "Reportes", icon: FiTool, end: true },
    { to: "/notificaciones", label: "Avisos", icon: FiBell },
    { to: "/perfil", label: "Perfil", icon: FiUser },
  ] : navItems;
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const consultando = useRef(false);
  const cargar = useCallback(async () => {
    if (consultando.current) return;
    consultando.current = true;
    try {
      const resultado = await apiFetch("/api/notificaciones", { signal: AbortSignal.timeout(20000) });
      if (!resultado) return;
      if (!resultado.response.ok) throw new Error(resultado.data.mensaje || "No se pudieron cargar los avisos.");
      setNotificaciones(resultado.data.notificaciones || []);
      setError("");
    } catch {
      setError("No se pudieron actualizar los avisos. Revisá tu conexión y volvé a intentar.");
    } finally {
      consultando.current = false;
      setCargando(false);
    }
  }, []);
  useEffect(() => {
    const inicial = setTimeout(cargar, 0);
    const actualizar = () => { if (document.visibilityState === "visible") cargar(); };
    const intervalo = setInterval(actualizar, 30000);
    window.addEventListener("focus", actualizar);
    document.addEventListener("visibilitychange", actualizar);
    const mensajePush = (event) => { if (event.data?.tipo === "trukly-push") cargar(); };
    navigator.serviceWorker?.addEventListener("message", mensajePush);
    if (localStorage.getItem("trukly_push_token") && "Notification" in window && Notification.permission === "granted") {
      activarPush(false).catch(() => {});
    }
    return () => {
      clearTimeout(inicial);
      clearInterval(intervalo);
      window.removeEventListener("focus", actualizar);
      document.removeEventListener("visibilitychange", actualizar);
      navigator.serviceWorker?.removeEventListener("message", mensajePush);
    };
  }, [cargar]);
  const noLeidas = notificaciones.filter((aviso) => !aviso.leida).length;
  return (
    <div className="mobile-shell">
      <header className="mobile-topbar">
        <Link className="mobile-shell-brand" to="/" aria-label="Trukly, ir al inicio"><img src="/pwa-192.png" alt="" /><span><strong>Trukly</strong><small>{mecanico ? "Taller" : gestion ? "Operación" : "Choferes"}</small></span></Link>
        <ThemeToggle />
        <Link className="notification-bell icon-button" to="/notificaciones" title="Notificaciones" aria-label={`Notificaciones, ${noLeidas} sin leer`}>
          <FiBell aria-hidden="true" />{noLeidas > 0 && <b>{noLeidas > 99 ? "99+" : noLeidas}</b>}
        </Link>
      </header>
      <main className="mobile-content"><Outlet context={{ notificaciones, setNotificaciones, cargando, error, cargar }} /></main>
      <nav className="mobile-bottom-nav" style={gestion ? { gridTemplateColumns: "repeat(3, 1fr)" } : undefined} aria-label="Navegación principal">
        {items.map(({ to, label, icon: Icon, end, primary }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `${isActive ? "active" : ""} ${primary ? "primary" : ""}`}>
            <span className="mobile-nav-icon"><Icon aria-hidden="true" /></span><span className="mobile-nav-label">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
