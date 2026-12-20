// Awake4Wellness — versión limpia y profesional
// Solo: acceso Médico / Paciente · Pacientes · Agenda · enlace de portal
// Sin demo, sin pacientes falsos, sin módulos de relleno.
import { useState, useEffect } from "react";

const SUPABASE_URL = "https://paizrpynckjgedbvjyqy.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBhaXpycHluY2tqZ2VkYnZqeXF5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxNDUyNzEsImV4cCI6MjA5NTcyMTI3MX0.CkSRdZt93-LN9EbFqT3PXeZjGaxgWVlalV5hecPJwOY"; // clave pública (anon), la misma del bundle actual

const C = {
  bg: "#0B1220", panel: "#111A2E", panel2: "#16223C", border: "#22314F",
  text: "#EDF2F7", muted: "#94A3B8", teal: "#2DD4BF", tealDark: "#04201C",
  danger: "#F87171", warning: "#FBBF24",
};
const input = { width: "100%", boxSizing: "border-box", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, color: C.text, padding: "12px 14px", fontSize: 15, marginBottom: 12, outline: "none" };
const btn = { background: C.teal, border: "none", color: C.tealDark, borderRadius: 10, padding: "12px 18px", fontSize: 15, fontWeight: 800, cursor: "pointer" };
const btnGhost = { background: "transparent", border: `1px solid ${C.border}`, color: C.text, borderRadius: 10, padding: "10px 14px", fontSize: 14, fontWeight: 700, cursor: "pointer" };
const card = { background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 20 };

function token() { return localStorage.getItem("a4w_token") || ""; }
async function api(path, opts = {}) {
  const r = await fetch(`${SUPABASE_URL}${path}`, {
    ...opts,
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${token() || SUPABASE_KEY}`, ...(opts.headers || {}) },
  });
  const d = await r.json().catch(() => null);
  const raw = d?.msg || d?.message || d?.error_description || d?.error || "";
  const error = r.ok ? null : (/invalid login credentials/i.test(raw) ? "Correo o contraseña incorrectos" : /email not confirmed/i.test(raw) ? "Confirma tu correo primero" : raw || "Error de conexión");
  return { ok: r.ok, data: d, error };
}
const rest = {
  list: (t, q = "select=*") => api(`/rest/v1/${t}?${q}`),
  insert: (t, body) => api(`/rest/v1/${t}`, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }),
  update: (t, id, body) => api(`/rest/v1/${t}?id=eq.${id}`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) }),
};
function fmtFecha(f) {
  if (!f) return "—";
  return new Date(f).toLocaleString("es", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
function Volver({ onClick, label = "← Volver al menú" }) {
  return <button onClick={onClick} style={{ ...btnGhost, marginBottom: 16 }}>← Volver al menú</button>;
}
function Brand({ sub }) {
  return (
    <div style={{ textAlign: "center", marginBottom: 24 }}>
      <div style={{ fontSize: 13, letterSpacing: 3, color: C.teal, fontWeight: 800 }}>AWAKE4WELLNESS</div>
      <div style={{ fontSize: 26, fontWeight: 900, color: C.text, marginTop: 6 }}>{sub}</div>
      <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Medir · Tratar · Volver a medir — <span style={{ color: C.teal, fontWeight: 700 }}>awake4.app</span></div>
    </div>
  );
}

// ── Portal del paciente: awake4.app/p/<token> ──────────────────
function Portal({ tok }) {
  const [d, setD] = useState(undefined);
  const [fecha, setFecha] = useState("");
  const [nota, setNota] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function cargar() {
    const { data } = await api("/rest/v1/rpc/portal_paciente", { method: "POST", body: JSON.stringify({ p_token: tok }) });
    setD(data || null);
  }
  useEffect(() => { cargar(); }, [tok]);
  async function agendar() {
    if (!fecha) { setErr("Elige fecha y hora."); return; }
    if (new Date(fecha) <= new Date()) { setErr("Elige una fecha futura."); return; }
    setBusy(true); setErr(""); setMsg("");
    const { ok, error } = await api("/rest/v1/rpc/portal_solicitar_cita", { method: "POST", body: JSON.stringify({ p_token: tok, p_fecha: new Date(fecha).toISOString(), p_nota: nota.trim() || "El paciente eligió este horario desde el portal" }) });
    setBusy(false);
    if (!ok) { setErr(error || "No se pudo agendar. Inténtalo otra vez."); return; }
    setFecha(""); setNota(""); setMsg("Cita solicitada. Awake4Wellness te la confirma.");
    cargar();
  }
  async function cancelar(c) {
    if (!window.confirm("¿Cancelar esta cita?")) return;
    setBusy(true); setErr(""); setMsg("");
    const { ok, error } = await api("/rest/v1/rpc/portal_cancelar_cita", { method: "POST", body: JSON.stringify({ p_token: tok, p_cita_id: c.id }) });
    setBusy(false);
    if (!ok) { setErr(error || "No se pudo cancelar. Escríbenos por WhatsApp."); return; }
    setMsg("Cita cancelada."); cargar();
  }
  async function confirmar(c) {
    setBusy(true); setErr("");
    const { ok, error } = await api("/rest/v1/rpc/portal_confirmar_cita", { method: "POST", body: JSON.stringify({ p_token: tok, p_cita_id: c.id }) });
    setBusy(false);
    if (!ok) { setErr(error || "No se pudo confirmar."); return; }
    cargar();
  }
  const activas = (d?.citas || []).filter(c => c.estado !== "cancelada" && new Date(c.fecha) >= new Date(Date.now() - 86400000));
  return (
    <Shell>
      <Volver onClick={() => { window.location.href = "/"; }} />
      <Brand sub="Portal del paciente" />
      {d === undefined && <p style={{ color: C.muted, textAlign: "center" }}>Cargando…</p>}
      {d === null && <div style={{ ...card, textAlign: "center", color: C.muted }}>Este enlace no es válido. Pide uno nuevo a Awake4Wellness.</div>}
      {d && (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={card}>
            <div style={{ fontSize: 20, fontWeight: 800, color: C.text }}>Hola, {d.paciente?.nombre} {d.paciente?.apellido}</div>
            {d.paciente?.condicion_principal && <div style={{ color: C.muted, marginTop: 4 }}>{d.paciente.condicion_principal}</div>}
          </div>
          <div style={card}>
            <h3 style={{ margin: "0 0 12px", color: C.text }}>Agendar mi cita</h3>
            <input style={{ ...input, colorScheme: "dark" }} type="datetime-local" value={fecha} onChange={e => setFecha(e.target.value)} />
            <input style={input} placeholder="Nota (opcional)" value={nota} onChange={e => setNota(e.target.value)} />
            {err && <p style={{ color: C.danger, fontSize: 14 }}>{err}</p>}
            {msg && <p style={{ color: C.teal, fontSize: 14 }}>{msg}</p>}
            <button style={{ ...btn, width: "100%" }} onClick={agendar} disabled={busy}>{busy ? "Un momento…" : "Cuadrar mi cita"}</button>
          </div>
          <div style={card}>
            <h3 style={{ margin: "0 0 12px", color: C.text }}>Mis citas</h3>
            {activas.length === 0
              ? <p style={{ color: C.muted, margin: 0 }}>No tienes citas programadas. Cuadra la tuya arriba.</p>
              : activas.map(c => (
                <div key={c.id} style={{ padding: "12px 0", borderTop: `1px solid ${C.border}`, color: C.text }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                    <span>{fmtFecha(c.fecha)}</span><span style={{ color: C.teal, fontWeight: 700 }}>{c.estado}</span>
                  </div>
                  <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
                    {c.estado !== "confirmada" && <button style={{ background: "none", border: "none", color: C.teal, cursor: "pointer", fontWeight: 700, padding: 0 }} onClick={() => confirmar(c)} disabled={busy}>Confirmar</button>}
                    <button style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", fontWeight: 700, padding: 0 }} onClick={() => cancelar(c)} disabled={busy}>Cancelar cita</button>
                  </div>
                </div>))}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children, wide }) {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", padding: "28px 16px 48px" }}>
      <div style={{ maxWidth: wide ? 880 : 460, margin: "0 auto" }}>{children}</div>
      <div style={{ textAlign: "center", color: C.muted, fontSize: 12, marginTop: 36 }}>Awake4Wellness · Miami · <span style={{ color: C.teal }}>awake4.app</span></div>
    </div>
  );
}

// ── Acceso ─────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [rol, setRol] = useState("medico");
  const [email, setEmail] = useState("javiercuartasjaller@gmail.com");
  const [pass, setPass] = useState("");
  const [codigo, setCodigo] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function pedirContrasena() {
    if (!email.trim()) { setErr("Escribe tu correo primero."); return; }
    setBusy(true); setErr(""); setMsg("");
    const { ok, error } = await api("/auth/v1/recover?redirect_to=https://awake4.app", {
      method: "POST", body: JSON.stringify({ email: email.trim() }),
    });
    setBusy(false);
    if (!ok) { setErr(error && /rate/i.test(error) ? "Límite de correos alcanzado. Espera una hora e inténtalo otra vez." : (error || "No se pudo enviar el correo.")); return; }
    setMsg("Te enviamos un correo a " + email.trim() + ". Ábrelo y toca el enlace para crear tu contraseña.");
  }
  async function entrarMedico() {
    setBusy(true); setErr("");
    const { data, error } = await api("/auth/v1/token?grant_type=password", {
      method: "POST", body: JSON.stringify({ email: email.trim(), password: pass }),
    });
    setBusy(false);
    if (!data?.access_token) { setErr(error || "Correo o contraseña incorrectos."); return; }
    localStorage.setItem("a4w_token", data.access_token); localStorage.setItem("a4w_refresh", data.refresh_token||"");
    localStorage.setItem("a4w_user", JSON.stringify(data.user));
    onLogin(data.user);
  }
  function entrarPaciente() {
    const t = codigo.trim().split("/p/").pop();
    if (t) window.location.href = `/p/${t}`;
  }
  const tab = (id, label) => (
    <button onClick={() => { setRol(id); setErr(""); }} style={{ flex: 1, padding: "11px 0", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 15, background: rol === id ? C.teal : C.panel2, color: rol === id ? C.tealDark : C.muted }}>{label}</button>
  );
  return (
    <Shell>
      <Brand sub="Acceso clínico" />
      <div style={card}>
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>{tab("medico", "Médico")}{tab("paciente", "Paciente")}</div>
        {rol === "medico" ? (
          <>
            <input style={input} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Correo" autoComplete="username" />
            <input style={input} type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Contraseña" autoComplete="current-password" onKeyDown={e => e.key === "Enter" && entrarMedico()} />
            {err && <p style={{ color: C.danger, fontSize: 14 }}>{err}</p>}
            {msg && <p style={{ color: C.teal, fontSize: 14 }}>{msg}</p>}
            <button style={{ ...btn, width: "100%" }} onClick={entrarMedico} disabled={busy}>{busy ? "Un momento…" : "Entrar"}</button>
            <button style={{ background: "none", border: "none", color: C.teal, cursor: "pointer", fontWeight: 700, fontSize: 14, marginTop: 14, width: "100%" }} onClick={pedirContrasena} disabled={busy}>Olvidé / crear mi contraseña</button>
          </>
        ) : (
          <>
            <p style={{ color: C.muted, fontSize: 14, marginTop: 0 }}>Pega el enlace o código de acceso que te enviamos.</p>
            <input style={input} value={codigo} onChange={e => setCodigo(e.target.value)} placeholder="awake4.app/p/…" />
            <button style={{ ...btn, width: "100%" }} onClick={entrarPaciente}>Ver mis citas</button>
          </>
        )}
      </div>
    </Shell>
  );
}

// ── Panel médico: Pacientes + Agenda ───────────────────────────
function Panel({ user, onSignOut }) {
  const [tab, setTab] = useState("pacientes");
  const [patients, setPatients] = useState([]);
  const [citas, setCitas] = useState([]);
  const [err, setErr] = useState("");
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ nombre: "", apellido: "", telefono: "", email: "", condicion_principal: "" });
  const [citaFecha, setCitaFecha] = useState("");
  const [acceso, setAcceso] = useState("");
  const [buscar, setBuscar] = useState("");
  const [envioId, setEnvioId] = useState(null);
  const [telDraft, setTelDraft] = useState("");
  const [emailDraft, setEmailDraft] = useState("");
  const [aviso, setAviso] = useState("");
  const [histDraft, setHistDraft] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [claveNueva, setClaveNueva] = useState("");
  const [claveNueva2, setClaveNueva2] = useState("");
  const [claveBusy, setClaveBusy] = useState(false);

  const [cargando, setCargando] = useState(true);
  async function cargar() {
    setCargando(true);
    let [p, c] = await Promise.all([
      rest.list("patients", "select=*&order=created_at.desc"),
      rest.list("citas", "select=*&order=fecha.asc"),
    ]);
    if (p.error || (Array.isArray(p.data) && p.data.length === 0)) {
      const rt = localStorage.getItem("a4w_refresh");
      if (rt) {
        const r = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: rt }) });
        if (r.data?.access_token) {
          localStorage.setItem("a4w_token", r.data.access_token);
          localStorage.setItem("a4w_refresh", r.data.refresh_token || rt);
          [p, c] = await Promise.all([rest.list("patients", "select=*&order=created_at.desc"), rest.list("citas", "select=*&order=fecha.asc")]);
        }
      }
    }
    setCargando(false);
    if (p.error) setErr("Sesión vencida. Sal y entra otra vez como Médico."); else setPatients(Array.isArray(p.data) ? p.data : []);
    if (!c.error) setCitas(Array.isArray(c.data) ? c.data : []);
  }
  useEffect(() => { cargar(); }, []);

  async function agregarPaciente() {
    if (!form.nombre.trim()) { setErr("Escribe el nombre del paciente."); return; }
    const { data, error } = await rest.insert("patients", { ...form, nombre: form.nombre.trim(), apellido: form.apellido.trim() });
    if (error) { setErr("No se pudo guardar: " + error); return; }
    setErr(""); setForm({ nombre: "", apellido: "", telefono: "", email: "", condicion_principal: "" });
    if (data?.[0]) { setPatients(prev => [data[0], ...prev]); setSel(data[0]); }
  }
  async function asegurarAcceso(p) {
    let t = p.portal_token;
    if (!t) {
      t = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, "");
      const { error } = await rest.update("patients", p.id, { portal_token: t });
      if (error) { setErr("No se pudo generar el acceso: " + error); return ""; }
      p.portal_token = t;
      setPatients(prev => prev.map(x => x.id === p.id ? { ...x, portal_token: t } : x));
    }
    const link = `${window.location.origin}/p/${t}`;
    setAcceso(link);
    return link;
  }
  async function darAcceso(p) { await asegurarAcceso(p); }
  async function abrirEnvio(p) {
    setEnvioId(envioId === p.id ? null : p.id);
    setSel(p); setAviso(""); setErr("");
    setTelDraft(p.telefono || ""); setEmailDraft(p.email || ""); setHistDraft(p.caso || "");
    await asegurarAcceso(p);
  }
  async function guardarContacto(p) {
    const cambios = {};
    if (telDraft.trim() && telDraft.trim() !== (p.telefono || "")) cambios.telefono = telDraft.trim();
    if (emailDraft.trim() && emailDraft.trim() !== (p.email || "")) cambios.email = emailDraft.trim();
    if (!Object.keys(cambios).length) return p;
    const { error } = await rest.update("patients", p.id, cambios);
    if (error) { setErr("No se pudo guardar el contacto: " + error); return null; }
    const actualizado = { ...p, ...cambios };
    setPatients(prev => prev.map(x => x.id === p.id ? actualizado : x));
    setSel(actualizado); setAviso("Contacto guardado.");
    return actualizado;
  }
  async function guardarHistoria(p) {
    const { error } = await rest.update("patients", p.id, { caso: histDraft });
    if (error) { setErr("No se pudo guardar la historia: " + error); return; }
    const actualizado = { ...p, caso: histDraft };
    setPatients(prev => prev.map(x => x.id === p.id ? actualizado : x)); setSel(actualizado); setAviso("Historia clínica guardada.");
  }
  async function cambiarClave() {
    if (claveNueva.length < 8) { setErr("La contraseña debe tener al menos 8 caracteres."); return; }
    if (claveNueva !== claveNueva2) { setErr("Las contraseñas no coinciden."); return; }
    if (/^(.)\1+$/.test(claveNueva) || claveNueva === "12345678") { setErr("Elige una contraseña menos fácil de adivinar."); return; }
    setClaveBusy(true); setErr(""); setAviso("");
    const { error } = await api("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password: claveNueva }) });
    setClaveBusy(false);
    if (error) { setErr("No se pudo cambiar la contraseña: " + error + ". Sal y entra otra vez e inténtalo."); return; }
    setClaveNueva(""); setClaveNueva2(""); setVerClave(false);
    setAviso("Contraseña cambiada. Úsala la próxima vez que entres.");
  }
  const mensajeAcceso = (p, link) => `Hola ${p.nombre}, este es tu acceso a Awake4Wellness: ${link} — entra y cuadra tu cita.`;
  async function agendar(p) {
    if (!citaFecha) { setErr("Elige fecha y hora de la cita."); return; }
    const { data, error } = await rest.insert("citas", { paciente_id: p.id, fecha: new Date(citaFecha).toISOString(), tipo: "sesion", estado: "confirmada", origen: "interno" });
    if (error) { setErr("No se pudo agendar: " + error); return; }
    setErr(""); setCitaFecha("");
    if (data?.[0]) setCitas(prev => [...prev, data[0]].sort((a, b) => new Date(a.fecha) - new Date(b.fecha)));
  }
  async function cancelar(c) {
    if (!window.confirm("¿Cancelar esta cita?")) return;
    const { error } = await rest.update("citas", c.id, { estado: "cancelada" });
    if (!error) setCitas(prev => prev.map(x => x.id === c.id ? { ...x, estado: "cancelada" } : x));
  }
  const nombreDe = id => { const p = patients.find(x => x.id === id); return p ? `${p.nombre} ${p.apellido || ""}`.trim() : "Paciente"; };
  const filtrados = patients.filter(p => `${p.nombre} ${p.apellido || ""}`.toLowerCase().includes(buscar.toLowerCase()));
  const proximas = citas.filter(c => c.estado !== "cancelada" && new Date(c.fecha) >= new Date(Date.now() - 86400000));
  const wa = (p, tel, link) => `https://wa.me/${(tel || p.telefono || "").replace(/\D/g, "")}?text=${encodeURIComponent(mensajeAcceso(p, link || acceso))}`;
  const sms = (p, tel, link) => `sms:${(tel || p.telefono || "").replace(/[^+\d]/g, "")}?&body=${encodeURIComponent(mensajeAcceso(p, link || acceso))}`;
  const correo = (p, mail, link) => `mailto:${mail || p.email || ""}?subject=${encodeURIComponent("Tu acceso a Awake4Wellness")}&body=${encodeURIComponent(mensajeAcceso(p, link || acceso))}`;

  return (
    <Shell wide>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontSize: 12, letterSpacing: 3, color: C.teal, fontWeight: 800 }}>AWAKE4WELLNESS</div>
          <div style={{ fontSize: 22, fontWeight: 900, color: C.text }}>Panel clínico</div>
          <div style={{ fontSize: 13, color: C.muted }}>{user?.email} · awake4.app</div>
        </div>
        <div style={{display:"flex",gap:8}}><button style={btnGhost} onClick={() => { setTab("pacientes"); setSel(null); setEnvioId(null); setAcceso(""); window.scrollTo({top:0,behavior:"smooth"}); }}>← Volver al menú</button><button style={btnGhost} onClick={() => { setVerClave(!verClave); setErr(""); }}>Cambiar mi contraseña</button><button style={btnGhost} onClick={onSignOut}>Salir</button></div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[["pacientes", `Pacientes (${patients.length})`], ["agenda", `Agenda (${proximas.length})`]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ padding: "11px 20px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 15, background: tab === id ? C.teal : C.panel2, color: tab === id ? C.tealDark : C.muted }}>{label}</button>
        ))}
      </div>
      {verClave && (
        <div style={{ ...card, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 6px", color: C.text }}>Cambiar mi contraseña</h3>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 14 }}>Escribe tu contraseña nueva. Mínimo 8 caracteres, que no sea fácil de adivinar.</div>
          <input style={input} type="password" value={claveNueva} onChange={e => setClaveNueva(e.target.value)} placeholder="Nueva contraseña (mínimo 8)" autoComplete="new-password" />
          <input style={input} type="password" value={claveNueva2} onChange={e => setClaveNueva2(e.target.value)} placeholder="Repite la contraseña" autoComplete="new-password" onKeyDown={e => e.key === "Enter" && cambiarClave()} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button style={btn} onClick={cambiarClave} disabled={claveBusy}>{claveBusy ? "Guardando…" : "Guardar contraseña nueva"}</button>
            <button style={btnGhost} onClick={() => { setVerClave(false); setClaveNueva(""); setClaveNueva2(""); }}>Cancelar</button>
          </div>
        </div>
      )}
      {err && <div style={{ ...card, color: C.danger, marginBottom: 16, padding: 14 }}>{err}</div>}
      {aviso && <div style={{ ...card, color: C.teal, marginBottom: 16, padding: 14 }}>{aviso}</div>}

      {tab === "pacientes" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={card}>
            <h3 style={{ margin: "0 0 14px", color: C.text }}>Nuevo paciente</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <input style={input} placeholder="Nombre *" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} />
              <input style={input} placeholder="Apellido" value={form.apellido} onChange={e => setForm({ ...form, apellido: e.target.value })} />
              <input style={input} placeholder="Teléfono (WhatsApp)" value={form.telefono} onChange={e => setForm({ ...form, telefono: e.target.value })} />
              <input style={input} placeholder="Correo" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <input style={input} placeholder="Motivo / condición" value={form.condicion_principal} onChange={e => setForm({ ...form, condicion_principal: e.target.value })} />
            <button style={btn} onClick={agregarPaciente}>Agregar paciente</button>
          </div>

          <input style={input} placeholder="Buscar paciente…" value={buscar} onChange={e => setBuscar(e.target.value)} />
          {cargando && <div style={{ ...card, color: C.muted, textAlign: "center" }}>Cargando pacientes…</div>}
          {!cargando && filtrados.length === 0 && <div style={{ ...card, color: C.muted, textAlign: "center" }}>No se cargaron pacientes. <button style={btnGhost} onClick={cargar}>Reintentar</button></div>}
          {filtrados.map(p => (
            <div key={p.id} style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: C.text }}>{p.nombre} {p.apellido}</div>
                  <div style={{ color: C.muted, fontSize: 14 }}>{[p.telefono, p.email, p.condicion_principal].filter(Boolean).join(" · ")}</div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button style={btn} onClick={() => abrirEnvio(p)}>Enviar acceso al paciente</button>
                  <button style={btnGhost} onClick={() => { setSel(sel?.id === p.id ? null : p); setAcceso(""); setHistDraft(p.caso || ""); }}>Ver historia / Acceso y cita</button>
                </div>
              </div>
              {sel?.id === p.id && (
                <div style={{ marginTop: 16, borderTop: `1px solid ${C.border}`, paddingTop: 16, display: "grid", gap: 12 }}>
                  {envioId === p.id && (
                    <div style={{ display: "grid", gap: 10, background: C.panel2, border: `1px solid ${C.border}`, borderRadius: 12, padding: 14 }}>
                      <div style={{ color: C.text, fontWeight: 800 }}>Enviar acceso directo a {p.nombre}</div>
                      {!p.telefono && <div style={{ color: C.warning, fontSize: 14 }}>Falta el teléfono: escríbelo aquí y se guarda en su ficha.</div>}
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                        <input style={{ ...input, marginBottom: 0 }} placeholder="Teléfono (WhatsApp / SMS)" value={telDraft} onChange={e => setTelDraft(e.target.value)} />
                        <input style={{ ...input, marginBottom: 0 }} placeholder="Correo" value={emailDraft} onChange={e => setEmailDraft(e.target.value)} />
                      </div>
                      <button style={btnGhost} onClick={() => guardarContacto(p)}>Guardar teléfono / correo</button>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <a href={acceso && (telDraft || p.telefono) ? wa(p, telDraft, acceso) : undefined} target="_blank" rel="noreferrer" onClick={async e => { if (!acceso) { e.preventDefault(); await asegurarAcceso(p); } else await guardarContacto(p); }} style={{ ...btn, textDecoration: "none", opacity: (telDraft || p.telefono) ? 1 : .5, pointerEvents: (telDraft || p.telefono) ? "auto" : "none" }}>WhatsApp</a>
                        <a href={acceso && (telDraft || p.telefono) ? sms(p, telDraft, acceso) : undefined} onClick={async () => { await guardarContacto(p); }} style={{ ...btnGhost, textDecoration: "none", opacity: (telDraft || p.telefono) ? 1 : .5, pointerEvents: (telDraft || p.telefono) ? "auto" : "none" }}>SMS</a>
                        <a href={acceso && (emailDraft || p.email) ? correo(p, emailDraft, acceso) : undefined} onClick={async () => { await guardarContacto(p); }} style={{ ...btnGhost, textDecoration: "none", opacity: (emailDraft || p.email) ? 1 : .5, pointerEvents: (emailDraft || p.email) ? "auto" : "none" }}>Correo</a>
                        <button style={btnGhost} onClick={async () => { const link = acceso || await asegurarAcceso(p); if (link) { await navigator.clipboard.writeText(link); setAviso("Enlace copiado."); } }}>Copiar enlace</button>
                        {navigator.share && <button style={btnGhost} onClick={async () => { const link = acceso || await asegurarAcceso(p); if (link) navigator.share({ title: "Awake4Wellness", text: mensajeAcceso(p, link), url: link }).catch(() => {}); }}>Compartir</button>}
                      </div>
                    </div>
                  )}
                  <button style={btnGhost} onClick={() => { setSel(null); setEnvioId(null); setAcceso(""); }}>← Volver al menú</button>
                  <div style={{ display: "grid", gap: 10, background: C.panel2, border: `1px solid ${C.border}`, borderRadius: 12, padding: 14 }}>
                    <div style={{ color: C.text, fontWeight: 800, fontSize: 16 }}>Historia clínica completa{p.caso ? ` (${p.caso.length.toLocaleString("es")} caracteres)` : ""}</div>
                    {p.caso ? <div style={{ color: C.text, fontSize: 14, lineHeight: 1.65, whiteSpace: "pre-wrap", overflowWrap: "anywhere", wordBreak: "break-word", maxHeight: "72vh", overflowY: "auto", overflowX: "hidden", background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: 14, WebkitOverflowScrolling: "touch" }}>{p.caso}</div> : <div style={{ color: C.muted, fontSize: 14 }}>Sin historia registrada todavía. Escríbela abajo y guarda.</div>}
                    <div style={{ color: C.muted, fontSize: 13 }}>Desliza dentro del cuadro para leerla completa, hasta el final.</div>
                    <details>
                      <summary style={{ color: C.teal, fontWeight: 800, cursor: "pointer", padding: "8px 0" }}>Editar historia clínica</summary>
                      <div style={{ display: "grid", gap: 10, marginTop: 8 }}>
                        <textarea style={{ ...input, marginBottom: 0, minHeight: 220, resize: "vertical" }} placeholder="Escribe o edita la historia clínica…" value={histDraft} onChange={e => setHistDraft(e.target.value)} />
                        <button style={btn} onClick={() => guardarHistoria(p)}>Guardar historia clínica</button>
                      </div>
                    </details>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button style={btn} onClick={() => darAcceso(p)}>Dar acceso al portal</button>
                    {acceso && <button style={btnGhost} onClick={() => navigator.clipboard.writeText(acceso)}>Copiar enlace</button>}
                    {acceso && p.telefono && <a href={wa(p)} target="_blank" rel="noreferrer" style={{ ...btnGhost, textDecoration: "none" }}>Enviar por WhatsApp</a>}
                  </div>
                  {acceso && <div style={{ color: C.teal, fontSize: 14, wordBreak: "break-all" }}>{acceso}</div>}
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <input style={{ ...input, width: "auto", marginBottom: 0 }} type="datetime-local" value={citaFecha} onChange={e => setCitaFecha(e.target.value)} />
                    <button style={btn} onClick={() => agendar(p)}>Agendar cita</button>
                  </div>
                  {citas.filter(c => c.paciente_id === p.id && c.estado !== "cancelada").map(c => (
                    <div key={c.id} style={{ display: "flex", justifyContent: "space-between", color: C.text, fontSize: 14 }}>
                      <span>{fmtFecha(c.fecha)}</span>
                      <button style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", fontWeight: 700 }} onClick={() => cancelar(c)}>Cancelar</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "agenda" && (
        <div style={card}>
          <Volver onClick={() => setTab("pacientes")} />
          <h3 style={{ margin: "0 0 8px", color: C.text }}>Próximas citas</h3>
          {proximas.length === 0 && <p style={{ color: C.muted }}>No hay citas programadas. Agenda desde la ficha del paciente.</p>}
          {proximas.map(c => (
            <div key={c.id} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: `1px solid ${C.border}`, color: C.text, flexWrap: "wrap", gap: 8 }}>
              <span><strong>{nombreDe(c.paciente_id)}</strong> · {fmtFecha(c.fecha)}</span>
              <button style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", fontWeight: 700 }} onClick={() => cancelar(c)}>Cancelar</button>
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}


// ── Fijar nueva contraseña (enlace del correo, type=recovery) ──
function NuevaContrasena({ accessToken, onDone }) {
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function guardar() {
    if (pass.length < 8) { setErr("La contraseña debe tener al menos 8 caracteres."); return; }
    if (pass !== pass2) { setErr("Las contraseñas no coinciden."); return; }
    setBusy(true); setErr("");
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ password: pass }),
    });
    const d = await r.json().catch(() => null);
    setBusy(false);
    if (!r.ok) { setErr(d?.message || d?.msg || "El enlace venció. Pide uno nuevo en «Olvidé / crear mi contraseña»."); return; }
    localStorage.setItem("a4w_token", accessToken);
    localStorage.setItem("a4w_user", JSON.stringify(d));
    window.history.replaceState(null, "", "/");
    onDone(d);
  }
  return (
    <Shell>
      <Brand sub="Crea tu contraseña" />
      <div style={card}>
        <input style={input} type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Nueva contraseña (mínimo 8)" autoComplete="new-password" />
        <input style={input} type="password" value={pass2} onChange={e => setPass2(e.target.value)} placeholder="Repite la contraseña" autoComplete="new-password" onKeyDown={e => e.key === "Enter" && guardar()} />
        {err && <p style={{ color: C.danger, fontSize: 14 }}>{err}</p>}
        <button style={{ ...btn, width: "100%" }} onClick={guardar} disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña y entrar"}</button>
      </div>
    </Shell>
  );
}

export default function App() {
  const tok = (window.location.pathname.match(/^\/p\/([^/?#]+)/) || [])[1];
  const [user, setUser] = useState(() => { try { return token() ? JSON.parse(localStorage.getItem("a4w_user")) : null; } catch { return null; } });
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const [recoveryToken, setRecoveryToken] = useState(hash.get("type") === "recovery" ? hash.get("access_token") : null);
  if (tok) return <Portal tok={tok} />;
  if (recoveryToken) return <NuevaContrasena accessToken={recoveryToken} onDone={u => { setRecoveryToken(null); setUser(u); }} />;
  if (!user) return <Login onLogin={setUser} />;
  return <Panel user={user} onSignOut={() => { localStorage.removeItem("a4w_token"); localStorage.removeItem("a4w_user"); setUser(null); }} />;
}
