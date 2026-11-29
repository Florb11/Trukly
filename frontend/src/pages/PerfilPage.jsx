import DashboardAction from "../components/DashboardAction";
import StatusBadge from "../components/StatusBadge";
import { useCallback, useEffect, useRef, useState } from "react";
import { FiArrowRight, FiCamera, FiClock, FiEdit2, FiFileText, FiLock, FiMail, FiSave, FiShield, FiUser, FiX } from "react-icons/fi";
import FotoPerfil from "../components/FotoPerfil";
import FormInput from "../components/FormInput";
import FormMessage from "../components/FormMessage";
import MetodosAcceso from "../components/MetodosAcceso";
import HorasViajeResumen from "../components/HorasViajeResumen";
import { useAuth } from "../context/AuthContext";
import { fetchConToken } from "../utils/fetchConToken";
import { showFormValidation } from "../utils/formValidation";
import "./PerfilPage.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const solicitarPerfil = (ruta, opciones) => fetchConToken(`${API}${ruta}`, opciones);
const roles = { admin: "Administrador", operador: "Operador logístico", mecanico: "Mecánico", chofer: "Chofer" };
const personal = (perfil) => ({ nombre: perfil.nombre || "", apellido: perfil.apellido || "", email: perfil.email || "" });
const licencia = (perfil) => ({ licencia: perfil.licencia || "", vencimientoLicencia: perfil.vencimientoLicencia || "", legajo: perfil.legajo || "" });
const fecha = (valor) => valor ? valor.split("T")[0].split("-").reverse().join("/") : "Sin completar";
const mensajeError = (error) => ["TypeError", "TimeoutError"].includes(error.name)
  ? "No pudimos conectar con tu perfil. Revisá tu conexión y volvé a intentarlo." : error.message;

async function enviarFoto(archivo) {
  const datos = new FormData();
  datos.append("foto", archivo);
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  const respuesta = await fetch(`${API}/api/perfil/foto`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: datos });
  const data = await respuesta.json();
  if (!respuesta.ok) throw new Error(data.mensaje || "No se pudo actualizar la foto.");
  return data;
}

function Dato({ nombre, children }) {
  return <div className="profile-data"><dt>{nombre}</dt><dd>{children || "Sin completar"}</dd></div>;
}

function PerfilPage({ solicitar = solicitarPerfil, subirImagen = enviarFoto }) {
  const { actualizarUsuario } = useAuth();
  const actualizarUsuarioRef = useRef(actualizarUsuario);
  useEffect(() => { actualizarUsuarioRef.current = actualizarUsuario; }, [actualizarUsuario]);
  const [perfil, setPerfil] = useState(null);
  const [formDatos, setFormDatos] = useState({ nombre: "", apellido: "", email: "" });
  const [formLicencia, setFormLicencia] = useState({ licencia: "", vencimientoLicencia: "", legajo: "" });
  const [tab, setTab] = useState("datos");
  const [editandoDatos, setEditandoDatos] = useState(false);
  const [editandoLicencia, setEditandoLicencia] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState("");
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [aviso, setAviso] = useState({ tipo: "", texto: "" });
  const fotoRef = useRef(null), peticion = useRef(null), bloqueo = useRef(false), tabsRef = useRef({}), formRef = useRef(null);

  useEffect(() => {
    if ((tab === "datos" && editandoDatos) || (tab === "licencia" && editandoLicencia)) {
      formRef.current?.querySelector("input")?.focus();
    }
  }, [tab, editandoDatos, editandoLicencia]);

  const sincronizarSesion = useCallback((datos) => {
    const storage = localStorage.getItem("usuario") ? localStorage : sessionStorage;
    const guardado = storage.getItem("usuario");
    if (!guardado) return;
    try {
      const usuario = { ...JSON.parse(guardado), ...datos };
      storage.setItem("usuario", JSON.stringify(usuario));
      actualizarUsuarioRef.current?.(usuario);
    } catch { /* El perfil sigue disponible si el almacenamiento no lo está. */ }
  }, []);

  const cargarPerfil = useCallback(async () => {
    peticion.current?.abort();
    const controller = new AbortController();
    peticion.current = controller;
    setCargando(true);
    setAviso({ tipo: "", texto: "" });
    try {
      const resultado = await solicitar("/api/perfil", { method: "GET", signal: controller.signal });
      if (!resultado || controller.signal.aborted) return;
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No se pudo cargar el perfil.");
      const datos = resultado.data.perfil;
      setPerfil(datos);
      setFormDatos(personal(datos));
      setFormLicencia(licencia(datos));
      sincronizarSesion(datos);
    } catch (error) {
      if (!controller.signal.aborted) setAviso({ tipo: "error", texto: mensajeError(error) });
    } finally {
      if (!controller.signal.aborted) setCargando(false);
    }
  }, [solicitar, sincronizarSesion]);

  useEffect(() => {
    const inicio = setTimeout(cargarPerfil, 0);
    return () => { clearTimeout(inicio); peticion.current?.abort(); };
  }, [cargarPerfil]);

  const guardar = async (event, seccion) => {
    event.preventDefault();
    if (bloqueo.current || subiendoFoto) return;
    bloqueo.current = true;
    setGuardando(seccion);
    setAviso({ tipo: "", texto: "" });
    const datos = seccion === "licencia" ? formLicencia : {
      nombre: formDatos.nombre, apellido: formDatos.apellido,
      ...(!perfil.firebase_uid ? { email: formDatos.email } : {}),
    };
    try {
      const resultado = await solicitar("/api/perfil", { method: "PUT", body: JSON.stringify(datos) });
      if (!resultado) return;
      if (!resultado.respuesta.ok) throw new Error(resultado.data.mensaje || "No se pudieron guardar los cambios.");
      const actualizado = resultado.data.perfil;
      setPerfil(actualizado);
      sincronizarSesion(actualizado);
      if (seccion === "licencia") { setFormLicencia(licencia(actualizado)); setEditandoLicencia(false); }
      else { setFormDatos(personal(actualizado)); setEditandoDatos(false); }
      tabsRef.current[seccion]?.focus();
      setAviso({ tipo: "success", texto: seccion === "licencia" ? "Datos de conducción actualizados." : "Datos personales actualizados." });
    } catch (error) { setAviso({ tipo: "error", texto: mensajeError(error) }); }
    finally { bloqueo.current = false; setGuardando(""); }
  };

  const subirFoto = async (event) => {
    const archivo = event.target.files?.[0];
    event.target.value = "";
    if (!archivo || subiendoFoto || bloqueo.current) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(archivo.type)) {
      setAviso({ tipo: "error", texto: "Elegí una imagen JPG, PNG o WebP." }); return;
    }
    if (archivo.size > 3 * 1024 * 1024) {
      setAviso({ tipo: "error", texto: "La imagen debe pesar como máximo 3 MB." }); return;
    }
    setSubiendoFoto(true);
    setAviso({ tipo: "", texto: "" });
    try {
      const data = await subirImagen(archivo);
      setPerfil((actual) => ({ ...actual, foto_perfil: data.foto_perfil }));
      sincronizarSesion({ foto_perfil: data.foto_perfil });
      setAviso({ tipo: "success", texto: data.mensaje || "Foto de perfil actualizada." });
    } catch (error) { setAviso({ tipo: "error", texto: mensajeError(error) }); }
    finally { setSubiendoFoto(false); }
  };

  const cambiarTab = (value) => { setTab(value); setAviso({ tipo: "", texto: "" }); };
  const esChofer = perfil?.rol === "chofer";
  const incompleto = esChofer && perfil.perfil_completo === false;
  const tabs = [
    { id: "datos", nombre: "Datos personales", icono: FiUser },
    ...(esChofer ? [{ id: "licencia", nombre: "Licencia", icono: FiFileText }] : []),
    { id: "acceso", nombre: "Métodos de acceso", icono: FiShield },
    ...(esChofer ? [{ id: "actividad", nombre: "Actividad", icono: FiClock }] : []),
  ];
  const navegarTabs = (event, index) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault(); cambiarTab(tabs[next].id); tabsRef.current[tabs[next].id]?.focus();
  };
  const invalidar = (event) => showFormValidation(event, (texto) => setAviso({ tipo: "error", texto }));
  const accionesFormulario = (seccion) => <div className="profile-form__footer"><span>Los cambios se aplican a tu cuenta.</span><div>
    <DashboardAction variant="secondary" type="button" className="profile-button profile-button--secondary" disabled={!!guardando || subiendoFoto} onClick={() => {
      if (seccion === "datos") { setFormDatos(personal(perfil)); setEditandoDatos(false); }
      else { setFormLicencia(licencia(perfil)); setEditandoLicencia(false); }
      setAviso({ tipo: "", texto: "" });
      tabsRef.current[seccion]?.focus();
    }}><FiX aria-hidden="true" />Cancelar</DashboardAction>
    <DashboardAction variant="primary" type="submit" className="profile-button profile-button--primary" disabled={!!guardando || subiendoFoto}><FiSave aria-hidden="true" />{guardando === seccion ? "Guardando…" : "Guardar cambios"}</DashboardAction>
  </div></div>;

  if (cargando) return <section className="profile-page"><div className="profile-loading" role="status"><span /><div /><p>Cargando tu perfil…</p></div></section>;
  if (!perfil) return <section className="profile-page"><div className="profile-empty"><FiUser aria-hidden="true" /><h1>No pudimos cargar tu perfil</h1><FormMessage variant="error">{aviso.texto || "Volvé a intentarlo en unos instantes."}</FormMessage><DashboardAction variant="secondary" type="button" className="profile-button profile-button--primary" onClick={cargarPerfil}>Volver a intentar</DashboardAction></div></section>;

  return <section className="profile-page" aria-label="Mi perfil">
    <div className="profile-shell">
      <header className="profile-cover"><span className="profile-cover__eyebrow">Tu cuenta · Trukly</span><h1>Mi perfil</h1><p>Tu información, tus accesos y todo listo para seguir en movimiento.</p><FiShield className="profile-cover__decoration" aria-hidden="true" /></header>
      <div className="profile-identity">
        <div className="profile-avatar"><FotoPerfil src={perfil.foto_perfil ? new URL(perfil.foto_perfil, API).href : null} alt={`Foto de ${perfil.nombre}`} /></div>
        <div className="profile-identity__info"><h2>{perfil.nombre} {perfil.apellido}</h2><p>{roles[perfil.rol] || perfil.rol}<span aria-hidden="true">·</span>@{perfil.username}</p><StatusBadge state={perfil.estado}>{perfil.estado === "activo" ? "Cuenta activa" : perfil.estado === "pendiente" ? "Cuenta pendiente" : "Cuenta inactiva"}</StatusBadge></div>
        <DashboardAction variant="secondary" type="button" className="profile-button profile-button--secondary profile-photo-button" onClick={() => fotoRef.current?.click()} disabled={subiendoFoto || !!guardando}><FiCamera aria-hidden="true" />{subiendoFoto ? "Subiendo…" : "Cambiar foto"}</DashboardAction>
        <input ref={fotoRef} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Elegir foto de perfil" onChange={subirFoto} hidden />
      </div>
      <div className="profile-tabs" role="tablist" aria-label="Secciones de tu perfil">{tabs.map((item, index) => { const Icon = item.icono; return <button type="button" key={item.id} id={`profile-tab-${item.id}`} role="tab" ref={(element) => { tabsRef.current[item.id] = element; }} aria-selected={tab === item.id} aria-controls={`profile-panel-${item.id}`} tabIndex={tab === item.id ? 0 : -1} onClick={() => cambiarTab(item.id)} onKeyDown={(event) => navegarTabs(event, index)}><Icon aria-hidden="true" />{item.nombre}{item.id === "licencia" && incompleto && <span className="profile-tab-dot" aria-label="Datos pendientes" />}</button>; })}</div>
    </div>

    {aviso.texto && <FormMessage variant={aviso.tipo}>{aviso.texto}</FormMessage>}
    {incompleto && <div className="profile-completion"><FormMessage variant="warning">Completá tu licencia y legajo para poder operar en Trukly.</FormMessage>{tab !== "licencia" && <button type="button" className="profile-link" onClick={() => { cambiarTab("licencia"); setEditandoLicencia(true); }}>Completar datos de conducción <FiArrowRight aria-hidden="true" /></button>}</div>}

    <div className="profile-panel" role="tabpanel" id={`profile-panel-${tab}`} aria-labelledby={`profile-tab-${tab}`} tabIndex={0}>
      {tab === "datos" && <>
        <header className="profile-section-heading"><div><span className="profile-section-icon"><FiUser aria-hidden="true" /></span><div><h2>Información personal</h2><p>Los datos que te identifican dentro de tu equipo.</p></div></div>{!editandoDatos && <DashboardAction variant="secondary" type="button" className="profile-button profile-button--secondary" onClick={() => setEditandoDatos(true)}><FiEdit2 aria-hidden="true" />Editar datos</DashboardAction>}</header>
        {editandoDatos ? <form ref={formRef} className="profile-form" aria-label="Editar datos personales" aria-busy={guardando === "datos"} onSubmit={(event) => guardar(event, "datos")} onInvalid={invalidar}>
          <fieldset disabled={!!guardando}><div className="profile-form__grid">{[["nombre", "Nombre", "given-name"], ["apellido", "Apellido", "family-name"]].map(([name, label, autocomplete]) => <label key={name}><span>{label}</span><FormInput name={name} value={formDatos[name]} onChange={(event) => setFormDatos({ ...formDatos, [name]: event.target.value })} autoComplete={autocomplete} maxLength={100} pattern="[\p{L} ]+" title="Solo letras y espacios, incluidas tildes y ñ. Sin números ni símbolos." required /></label>)}</div>
            {!perfil.firebase_uid && <label><span>Correo electrónico</span><FormInput type="email" name="email" value={formDatos.email} maxLength={150} onChange={(event) => setFormDatos({ ...formDatos, email: event.target.value })} autoComplete="email" required /></label>}
          </fieldset>
          {perfil.firebase_uid && <div className="profile-email-note"><FiLock aria-hidden="true" /><span>{perfil.email}<small>Para actualizar este correo, usá Métodos de acceso.</small></span><button type="button" className="profile-link" onClick={() => cambiarTab("acceso")}>Ver accesos <FiArrowRight aria-hidden="true" /></button></div>}
          {accionesFormulario("datos")}
        </form> : <dl className="profile-data-grid"><Dato nombre="Nombre">{perfil.nombre}</Dato><Dato nombre="Apellido">{perfil.apellido}</Dato><Dato nombre="Correo electrónico"><span className="profile-data__icon"><FiMail aria-hidden="true" />{perfil.email || "Sin completar"}</span></Dato><Dato nombre="Usuario">@{perfil.username}</Dato><Dato nombre="Legajo">{perfil.legajo}</Dato><Dato nombre="Rol">{roles[perfil.rol] || perfil.rol}</Dato>{perfil.rol === "mecanico" && <Dato nombre="Especialidad">{perfil.especialidad}</Dato>}{perfil.rol === "operador" && <Dato nombre="Sector">{perfil.sector}</Dato>}</dl>}
      </>}

      {tab === "licencia" && esChofer && <>
        <header className="profile-section-heading"><div><span className="profile-section-icon"><FiFileText aria-hidden="true" /></span><div><h2>Datos de conducción</h2><p>Tu licencia y la información que acompaña cada viaje.</p></div></div>{!editandoLicencia && <DashboardAction variant="secondary" type="button" className="profile-button profile-button--secondary" onClick={() => setEditandoLicencia(true)}><FiEdit2 aria-hidden="true" />{incompleto ? "Completar datos" : "Editar licencia"}</DashboardAction>}</header>
        {editandoLicencia ? <form ref={formRef} className="profile-form" aria-label="Editar licencia" aria-busy={guardando === "licencia"} onSubmit={(event) => guardar(event, "licencia")} onInvalid={invalidar}>
          <fieldset disabled={!!guardando}><div className="profile-form__grid"><label><span>Número de licencia</span><FormInput name="licencia" value={formLicencia.licencia} onChange={(event) => setFormLicencia({ ...formLicencia, licencia: event.target.value })} maxLength={50} pattern={"[A-Za-z0-9 \\-]+"} title="La licencia solo puede contener letras, números, espacios o guiones." required /></label><label><span>Vencimiento de licencia</span><FormInput type="date" name="vencimientoLicencia" value={formLicencia.vencimientoLicencia} onChange={(event) => setFormLicencia({ ...formLicencia, vencimientoLicencia: event.target.value })} required /></label></div><label><span>Legajo</span><FormInput name="legajo" value={formLicencia.legajo} onChange={(event) => setFormLicencia({ ...formLicencia, legajo: event.target.value })} maxLength={50} required /></label></fieldset>
          {accionesFormulario("licencia")}
        </form> : <><div className="profile-license-card"><div className="profile-license-card__symbol"><FiFileText aria-hidden="true" /></div><div><span>Licencia de conducir</span><strong>{perfil.licencia || "Pendiente de completar"}</strong><small>Datos de tu cuenta de chofer</small></div><FiShield className="profile-license-card__watermark" aria-hidden="true" /></div><dl className="profile-data-grid"><Dato nombre="Vencimiento">{fecha(perfil.vencimientoLicencia)}</Dato><Dato nombre="Legajo">{perfil.legajo}</Dato></dl></>}
      </>}

      <div hidden={tab !== "acceso"}><MetodosAcceso perfil={perfil} solicitar={solicitar} onActualizado={(actualizado) => { setPerfil(actualizado); setFormDatos((anterior) => ({ ...anterior, email: actualizado.email || "" })); sincronizarSesion(actualizado); }} /></div>
      {tab === "actividad" && esChofer && <><header className="profile-section-heading"><div><span className="profile-section-icon"><FiClock aria-hidden="true" /></span><div><h2>Tu actividad en viaje</h2><p>Consultá el resumen de horas de tu cuenta.</p></div></div></header><div className="profile-activity"><HorasViajeResumen horas={perfil.horas_viaje} compacto /></div></>}
    </div>
  </section>;
}

export default PerfilPage;
