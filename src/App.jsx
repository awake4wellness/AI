// Awake4Wellness — versión limpia y profesional
// Solo: acceso Médico / Paciente · Pacientes · Agenda · enlace de portal
// Sin demo, sin pacientes falsos, sin módulos de relleno.
import React, { useState, useEffect } from "react";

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
            {[d.paciente?.telefono, d.paciente?.email].filter(Boolean).length > 0 && <div style={{ color: C.muted, marginTop: 4, fontSize: 14 }}>{[d.paciente?.telefono, d.paciente?.email].filter(Boolean).join(" · ")}</div>}
            {activas[0] && <div style={{ marginTop: 12, background: C.panel2, border: `1px solid ${C.border}`, borderRadius: 10, padding: 12, color: C.text }}><strong>Tu próxima cita:</strong> {fmtFecha(activas[0].fecha)} · {activas[0].estado}</div>}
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



// ── Grabar consulta: voz → campos revisables → historia completa ──
const CAMPOS_CONSULTA = [
  ["nombre", "Nombre completo"], ["fecha_nacimiento", "Fecha de nacimiento"], ["sexo", "Sexo"],
  ["email", "Email"], ["telefono", "Teléfono"],
  ["ant_oncologicos", "Antecedentes oncológicos"], ["ant_quirurgicos", "Antecedentes quirúrgicos"],
  ["ant_fracturas", "Antecedentes de fracturas"], ["alergias", "Alergias medicamentosas"],
  ["medicamentos", "Medicamentos y suplementos actuales"], ["actividad_fisica", "Actividad física"],
  ["motivo", "Motivo de consulta"], ["dolor_eva", "Nivel del dolor (EVA 0-10)"],
  ["diagnostico", "Diagnóstico (dx)"], ["evolucion", "Tiempo de evolución"],
  ["limitaciones", "Limitaciones funcionales"], ["tratamientos_previos", "Tratamientos previos"],
  ["examen_fisico", "Examen físico"], ["termografia", "Evaluación termográfica"],
  ["observacion", "Observación clínica"],
];
const MESES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
function edadDe(f) {
  const m = String(f || "").match(/(\d{4})-(\d{2})-(\d{2})/) || String(f || "").match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (!m) return "";
  const [y, mo, d] = m[1].length === 4 ? [+m[1], +m[2], +m[3]] : [+m[3], +m[2], +m[1]];
  const hoy = new Date(); let e = hoy.getFullYear() - y;
  if (hoy.getMonth() + 1 < mo || (hoy.getMonth() + 1 === mo && hoy.getDate() < d)) e--;
  return e >= 0 && e < 130 ? String(e) : "";
}
function parseConsulta(texto) {
  const t = " " + (texto || "").replace(/\s+/g, " ").trim() + " ";
  const out = {};
  const busca = (re) => { const m = t.match(re); return m ? m[1].trim().replace(/[.;]+$/, "") : ""; };
  out.email = busca(/([\w.+-]+@[\w-]+\.[\w.]+)/i);
  out.telefono = busca(/(?:tel[eé]fono|celular|whatsapp|n[uú]mero)\D{0,12}(\+?[\d][\d\s-]{6,}\d)/i);
  const fn = t.match(/(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)\s+de\s+(\d{4})/i);
  if (fn) out.fecha_nacimiento = `${fn[3]}-${String(MESES[fn[2].toLowerCase()]).padStart(2, "0")}-${String(+fn[1]).padStart(2, "0")}`;
  else out.fecha_nacimiento = busca(/(?:fecha de nacimiento|naci[oó](?:\s+el)?|cumplea[nñ]os)\D{0,10}(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{2}-\d{2})/i);
  if (/femenino|sexo\s*:\s*f\b|es mujer/i.test(t)) out.sexo = "Femenino";
  else if (/masculino|sexo\s*:\s*m\b|es hombre/i.test(t)) out.sexo = "Masculino";
  out.nombre = busca(/(?:paciente|nombre|se llama)\s*[:\-]?\s*([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+(?:de\s+la|de\s+los|de|del|la|los|las|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)){1,5})/i);
  const pesoLb = busca(/(\d+(?:[.,]\d+)?)\s*(?:libras|lb)\b/i), pesoKg = busca(/(\d+(?:[.,]\d+)?)\s*(?:kilos|kilogramos|kg)\b/i);
  if (pesoLb) { out.peso_lb = pesoLb.replace(",", "."); out.peso_kg = (parseFloat(out.peso_lb) * 0.453592).toFixed(1); }
  else if (pesoKg) { out.peso_kg = pesoKg.replace(",", "."); out.peso_lb = (parseFloat(out.peso_kg) / 0.453592).toFixed(1); }
  const cm = busca(/(\d{2,3}(?:[.,]\d+)?)\s*(?:cent[ií]metros|cm)\b/i);
  const metros = busca(/(\d)[.,](\d{1,2})\s*(?:metros|m)\b/i);
  const pies = t.match(/(\d)\s*(?:pies|pie|ft|')\s*(?:y\s*)?(\d{1,2})?\s*(?:pulgadas|in|")?/i);
  if (cm) out.estatura_cm = cm.replace(",", ".");
  else if (metros) out.estatura_cm = String(Math.round(parseFloat(metros.replace(",", ".")) * 100));
  else if (pies) out.estatura_cm = String(Math.round(((+pies[1]) * 12 + (+(pies[2] || 0))) * 2.54));
  if (out.estatura_cm) { const tot = parseFloat(out.estatura_cm) / 2.54; out.estatura_pies = String(Math.floor(tot / 12)); out.estatura_pulgadas = String(Math.round(tot % 12)); }
  out.dolor_eva = busca(/(?:dolor|eva)[^0-9]{0,24}(\d{1,2})\s*(?:\/|de|sobre)?\s*(?:10)?\b/i);
  if (out.dolor_eva && +out.dolor_eva > 10) out.dolor_eva = "";
  const frases = t.split(/(?<=[.;])\s+/).map(s => s.trim()).filter(Boolean);
  const asigna = (campo, claves) => {
    const f = frases.find(s => claves.some(k => k.test(s)));
    if (f) out[campo] = f.replace(/^[^:]{0,60}:\s*/, "").trim();
  };
  asigna("ant_oncologicos", [/oncol[oó]gic/i, /c[aá]ncer/i]);
  asigna("ant_quirurgicos", [/quir[uú]rgic/i, /cirug[ií]a/i, /operad/i]);
  asigna("ant_fracturas", [/fractura/i]);
  asigna("alergias", [/alergi/i]);
  asigna("medicamentos", [/medicamento/i, /suplemento/i, /toma\s/i]);
  asigna("actividad_fisica", [/actividad f[ií]sica/i, /yoga/i, /caminata/i, /ejercicio/i, /deporte/i, /pickleball/i, /tenis/i]);
  asigna("motivo", [/motivo de consulta/i, /viene por/i, /consulta por/i]);
  asigna("diagnostico", [/diagn[oó]stico/i, /\bdx\b/i]);
  asigna("evolucion", [/evoluci[oó]n/i, /desde hace/i, /hace\s+\w+\s+(d[ií]as|semanas|meses|a[nñ]os)/i]);
  asigna("limitaciones", [/limitaci/i, /no puede/i, /dificultad para/i]);
  asigna("tratamientos_previos", [/quimioterapia/i, /radioterapia/i, /tratamiento hormonal/i, /tratamientos previos/i, /infiltraci/i, /fisioterapia/i]);
  asigna("examen_fisico", [/examen f[ií]sico/i, /a la palpaci[oó]n/i, /rango de movimiento/i]);
  asigna("termografia", [/termograf/i]);
  asigna("observacion", [/observaci[oó]n cl[ií]nica/i]);
  return out;
}
function GrabarConsulta({ p = {}, onGuardar, autoOpen = false }) {
  const [abierto, setAbierto] = useState(autoOpen);
  const [grabando, setGrabando] = useState(false);
  const [transcripcion, setTranscripcion] = useState("");
  const [campos, setCampos] = useState({});
  const [fotos, setFotos] = useState([]);
  const [audioUrl, setAudioUrl] = useState("");
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);
  const refs = React.useRef({});
  useEffect(() => { if (autoOpen) abrir(); }, []);
  const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  function abrir() {
    setCampos({ nombre: `${p.nombre || ""} ${p.apellido || ""}`.trim(), email: p.email || "", telefono: p.telefono || "", diagnostico: p.condicion_principal || "" });
    setAbierto(true); setAviso("");
  }
  function llenar(texto) {
    const parsed = parseConsulta(texto);
    setCampos(prev => { const n = { ...prev }; Object.entries(parsed).forEach(([k, v]) => { if (v) n[k] = v; }); return n; });
    setAviso("Campos llenados desde la transcripción. Revisa y corrige antes de guardar.");
  }
  async function grabar() {
    if (grabando) { refs.current.rec?.stop(); refs.current.mr?.state === "recording" && refs.current.mr.stop(); setGrabando(false); return; }
    setAviso("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream); const chunks = [];
      mr.ondataavailable = e => chunks.push(e.data);
      mr.onstop = () => { setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: mr.mimeType || "audio/webm" }))); stream.getTracks().forEach(x => x.stop()); };
      mr.start(); refs.current.mr = mr;
    } catch { setAviso("No se pudo abrir el micrófono. Revisa el permiso o escribe la transcripción abajo."); }
    if (SR) {
      const rec = new SR(); rec.lang = "es-US"; rec.continuous = true; rec.interimResults = true;
      let base = transcripcion ? transcripcion + " " : "";
      rec.onresult = e => {
        let final = "", interim = "";
        for (const r of e.results) (r.isFinal ? final += r[0].transcript + " " : interim += r[0].transcript);
        setTranscripcion(base + final + interim);
        if (final) llenar(base + final);
      };
      rec.onerror = () => setAviso("La transcripción automática falló. El audio quedó grabado y puedes escribir/editar el texto abajo.");
      rec.onend = () => setGrabando(false);
      refs.current.rec = rec; try { rec.start(); } catch {}
    } else {
      setAviso("Este navegador no transcribe solo (usa Chrome). El audio se graba y puedes escribir la transcripción abajo; luego toca «Llenar campos».");
    }
    setGrabando(true);
  }
  function setCampo(k, v) {
    setCampos(prev => {
      const n = { ...prev, [k]: v };
      if (k === "peso_lb" && v) n.peso_kg = (parseFloat(v) * 0.453592).toFixed(1);
      if (k === "peso_kg" && v) n.peso_lb = (parseFloat(v) / 0.453592).toFixed(1);
      if (k === "estatura_cm" && v) { const tot = parseFloat(v) / 2.54; n.estatura_pies = String(Math.floor(tot / 12)); n.estatura_pulgadas = String(Math.round(tot % 12)); }
      if ((k === "estatura_pies" || k === "estatura_pulgadas")) n.estatura_cm = String(Math.round(((+n.estatura_pies || 0) * 12 + (+n.estatura_pulgadas || 0)) * 2.54));
      return n;
    });
  }
  function agregarFotos(e) {
    [...(e.target.files || [])].forEach(file => {
      const img = new Image(); const url = URL.createObjectURL(file);
      img.onload = () => {
        const escala = Math.min(1, 900 / Math.max(img.width, img.height));
        const cv = document.createElement("canvas"); cv.width = Math.round(img.width * escala); cv.height = Math.round(img.height * escala);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        setFotos(prev => [...prev, { nombre: file.name, data: cv.toDataURL("image/jpeg", 0.72), descripcion: "" }]);
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
    e.target.value = "";
  }
  function dictarDescripcion(i) {
    if (!SR) { setAviso("Este navegador no transcribe solo: escribe la descripción de la foto."); return; }
    const rec = new SR(); rec.lang = "es-US"; rec.interimResults = false;
    rec.onresult = e => { const txt = e.results[0][0].transcript; setFotos(prev => prev.map((f, j) => j === i ? { ...f, descripcion: (f.descripcion + " " + txt).trim() } : f)); };
    try { rec.start(); } catch {}
  }
  async function guardar() {
    const edad = edadDe(campos.fecha_nacimiento);
    const linea = (label, v) => `* ${label}: ${v && String(v).trim() ? String(v).trim() : "Pendiente."}`;
    const bloque = [
      `\n\n---\nConsulta grabada — ${new Date().toLocaleString("es")} — Awake4Wellness`,
      `\n1. Datos de identificación`,
      linea("Paciente", campos.nombre), linea("Fecha de nacimiento", campos.fecha_nacimiento),
      linea("Edad", edad ? edad + " años" : ""), linea("Sexo", campos.sexo),
      linea("Email", campos.email), linea("Teléfono", campos.telefono),
      linea("Peso", campos.peso_lb || campos.peso_kg ? `${campos.peso_lb || "—"} lb / ${campos.peso_kg || "—"} kg` : ""),
      linea("Estatura", campos.estatura_cm ? `${campos.estatura_cm} cm (${campos.estatura_pies || 0} pies ${campos.estatura_pulgadas || 0} pulgadas)` : ""),
      `\n2. Antecedentes personales`,
      linea("Antecedentes oncológicos", campos.ant_oncologicos), linea("Antecedentes quirúrgicos", campos.ant_quirurgicos),
      linea("Antecedentes de fracturas", campos.ant_fracturas), linea("Alergias medicamentosas", campos.alergias),
      linea("Medicamentos y suplementos actuales", campos.medicamentos),
      `\n3. Actividad física`, linea("Actividad física", campos.actividad_fisica),
      `\n4. Consulta actual`,
      linea("Motivo de consulta", campos.motivo), linea("Nivel del dolor (EVA)", campos.dolor_eva ? campos.dolor_eva + " / 10" : ""),
      linea("Diagnóstico (dx)", campos.diagnostico), linea("Tiempo de evolución", campos.evolucion),
      linea("Limitaciones funcionales", campos.limitaciones), linea("Tratamientos previos", campos.tratamientos_previos),
      linea("Examen físico", campos.examen_fisico), linea("Evaluación termográfica", campos.termografia),
      `\nObservación clínica: ${campos.observacion?.trim() || "Pendiente."}`,
      transcripcion.trim() ? `\nTranscripción completa de la consulta:\n${transcripcion.trim()}` : "",
      ...fotos.map((f, i) => `\nFoto ${i + 1} (${f.nombre}): ${f.descripcion.trim() || "Sin descripción."}\n![Foto ${i + 1}](${f.data})`),
    ].join("\n");
    setGuardando(true);
    const ok = await onGuardar(bloque, campos);
    setGuardando(false);
    if (ok) { setAbierto(false); setTranscripcion(""); setFotos([]); setAudioUrl(""); }
  }
  if (!abierto) return <button style={{ ...btn, width: "100%", padding: 18, fontSize: 18 }} onClick={abrir}>🎙 Agregar / Grabar consulta</button>;
  const edad = edadDe(campos.fecha_nacimiento);
  const inp = { ...input, marginBottom: 0 };
  return (
    <div style={{ display: "grid", gap: 12, background: C.panel2, border: `1px solid ${C.teal}`, borderRadius: 12, padding: 14 }}>
      <div style={{ color: C.text, fontWeight: 900, fontSize: 17 }}>🎙 Grabar consulta{p.nombre ? " — " + p.nombre + " " + (p.apellido || "") : " — paciente nuevo"}</div>
      <div style={{ color: C.muted, fontSize: 13 }}>1) Graba lo que escuchaste. 2) Revisa los campos llenos. 3) Guarda. Habla con el paciente; los campos se llenan solos; lo no dicho queda «Pendiente». Nada se guarda hasta que revises y toques Guardar.</div>
      <button style={{ ...btn, width: "100%", padding: 16, fontSize: 16, background: grabando ? C.danger : C.teal, color: grabando ? "#fff" : C.tealDark }} onClick={grabar}>{grabando ? "■ Detener grabación" : "🎙 Grabar lo que escuché"}</button>
      {audioUrl && <audio controls src={audioUrl} style={{ width: "100%" }} />}
      {aviso && <div style={{ color: C.warning, fontSize: 14 }}>{aviso}</div>}
      <label style={{ color: C.muted, fontSize: 13 }}>Transcripción (editable)
        <textarea style={{ ...inp, minHeight: 120, marginTop: 6 }} value={transcripcion} onChange={e => setTranscripcion(e.target.value)} placeholder="Aquí aparece lo que hablas. También puedes escribir o pegar el texto." /></label>
      <button style={btnGhost} onClick={() => llenar(transcripcion)}>Llenar campos desde el texto</button>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {CAMPOS_CONSULTA.map(([k, label]) => (
          <label key={k} style={{ color: C.muted, fontSize: 13 }}>{label}
            {k === "sexo"
              ? <select style={{ ...inp, marginTop: 6 }} value={campos[k] || ""} onChange={e => setCampo(k, e.target.value)}><option value="">Pendiente</option><option>Femenino</option><option>Masculino</option></select>
              : k === "fecha_nacimiento"
                ? <input style={{ ...inp, marginTop: 6, colorScheme: "dark" }} type="date" value={/^\d{4}-\d{2}-\d{2}$/.test(campos[k] || "") ? campos[k] : ""} onChange={e => setCampo(k, e.target.value)} />
                : <input style={{ ...inp, marginTop: 6 }} value={campos[k] || ""} placeholder="Pendiente" onChange={e => setCampo(k, e.target.value)} />}
          </label>
        ))}
        <label style={{ color: C.muted, fontSize: 13 }}>Edad (calculada)<input style={{ ...inp, marginTop: 6 }} value={edad ? edad + " años" : "Pendiente"} readOnly /></label>
        <label style={{ color: C.muted, fontSize: 13 }}>Peso (lb)<input style={{ ...inp, marginTop: 6 }} inputMode="decimal" value={campos.peso_lb || ""} placeholder="Pendiente" onChange={e => setCampo("peso_lb", e.target.value)} /></label>
        <label style={{ color: C.muted, fontSize: 13 }}>Peso (kg)<input style={{ ...inp, marginTop: 6 }} inputMode="decimal" value={campos.peso_kg || ""} placeholder="Pendiente" onChange={e => setCampo("peso_kg", e.target.value)} /></label>
        <label style={{ color: C.muted, fontSize: 13 }}>Estatura (cm)<input style={{ ...inp, marginTop: 6 }} inputMode="decimal" value={campos.estatura_cm || ""} placeholder="Pendiente" onChange={e => setCampo("estatura_cm", e.target.value)} /></label>
        <label style={{ color: C.muted, fontSize: 13 }}>Estatura (pies / pulgadas)
          <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <input style={inp} inputMode="numeric" placeholder="pies" value={campos.estatura_pies || ""} onChange={e => setCampo("estatura_pies", e.target.value)} />
            <input style={inp} inputMode="numeric" placeholder="pulg." value={campos.estatura_pulgadas || ""} onChange={e => setCampo("estatura_pulgadas", e.target.value)} />
          </span></label>
      </div>
      <div style={{ display: "grid", gap: 10 }}>
        <div style={{ color: C.text, fontWeight: 800 }}>Fotos para la historia</div>
        <input style={inp} type="file" accept="image/*" multiple onChange={agregarFotos} />
        {fotos.map((f, i) => (
          <div key={i} style={{ display: "grid", gap: 8, background: C.bg, border: `1px solid ${C.border}`, borderRadius: 10, padding: 10 }}>
            <img src={f.data} alt={f.nombre} style={{ maxWidth: "100%", borderRadius: 8 }} />
            <input style={inp} placeholder="Descripción de la foto (editable)" value={f.descripcion} onChange={e => setFotos(prev => prev.map((x, j) => j === i ? { ...x, descripcion: e.target.value } : x))} />
            <div style={{ display: "flex", gap: 8 }}>
              <button style={btnGhost} onClick={() => dictarDescripcion(i)}>🎙 Dictar descripción</button>
              <button style={btnGhost} onClick={() => setFotos(prev => prev.filter((_, j) => j !== i))}>Quitar foto</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button style={{ ...btn, flex: 1, padding: 16 }} onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : "Guardar en historia"}</button>
        <button style={btnGhost} onClick={() => { if (grabando) grabar(); setAbierto(false); }}>Descartar</button>
      </div>
    </div>
  );
}

// ── Funciones restauradas (sin demo): ayudantes, videos y módulos ──
async function askAlex(messages, system) {
  const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, system }) });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error || "La IA no respondió");
  return d?.text || "";
}
function Ayudantes({ patients }) {
  const [msgs, setMsgs] = useState([{ role: "assistant", content: "Soy ALEX, tu ayudante clínico. Pregúntame por un caso, un estudio o cómo montar el contenido de hoy." }]);
  const [texto, setTexto] = useState(""); const [busy, setBusy] = useState(false); const [pacId, setPacId] = useState("");
  const [orden, setOrden] = useState(""); const [ordenes, setOrdenes] = useState([]); const [aviso, setAviso] = useState("");
  async function cargarOrdenes() { const { data, error } = await rest.list("adri", "select=*&order=created_at.desc&limit=20"); if (!error && Array.isArray(data)) setOrdenes(data); }
  useEffect(() => { cargarOrdenes(); }, []);
  async function enviar() {
    if (!texto.trim() || busy) return;
    const pac = patients.find(p => p.id === pacId);
    const ctx = pac ? ` Contexto del paciente seleccionado: ${pac.nombre} ${pac.apellido || ""}, motivo: ${pac.condicion_principal || "sin registrar"}.` : "";
    const next = [...msgs, { role: "user", content: texto.trim() }];
    setMsgs(next); setTexto(""); setBusy(true);
    try {
      const ans = await askAlex(next, "Eres ALEX, asistente clínico de Awake4Wellness (Javier Cuartas, Miami). Responde en español, directo y técnico, como pregunta cuando ayude. Di láser terapéutico sin especificar tipo, sin protocolo ni dosis. Regeneración: se está estudiando y se mide. Respuesta al láser 5-6 horas, termografía ~24 horas. Cierra con Medir, tratar, volver a medir y awake4.app cuando aplique." + ctx);
      setMsgs([...next, { role: "assistant", content: ans }]);
    } catch (e) { setMsgs([...next, { role: "assistant", content: "No pude responder: " + e.message }]); }
    setBusy(false);
  }
  function dictar() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setAviso("Este navegador no soporta dictado. Usa Chrome."); return; }
    const rec = new SR(); rec.lang = "es-CO"; rec.onresult = e => setTexto(Array.from(e.results).map(r => r[0].transcript).join(" ")); rec.start();
  }
  function hablar(t) { try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "es-US"; window.speechSynthesis.speak(u); } catch {} }
  async function enviarOrden() {
    if (!orden.trim()) return;
    const { data, error } = await rest.insert("adri", { orden: orden.trim(), estado: "pendiente" });
    if (error) { setAviso("No se pudo guardar la orden para Adri: " + error); return; }
    setOrden(""); setAviso("Orden guardada para Adri."); if (data?.[0]) setOrdenes(prev => [data[0], ...prev]); else cargarOrdenes();
  }
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: "0 0 4px", color: C.text }}>🧠 ALEX — Ayudante clínico</h3>
        <div style={{ color: C.muted, fontSize: 13, marginBottom: 12 }}>Pregunta por casos, estudios o contenido. awake4.app</div>
        <select style={input} value={pacId} onChange={e => setPacId(e.target.value)}>
          <option value="">Sin paciente (pregunta general)</option>
          {patients.map(p => <option key={p.id} value={p.id}>{p.nombre} {p.apellido || ""}</option>)}
        </select>
        <div style={{ display: "grid", gap: 10, maxHeight: "50vh", overflowY: "auto", marginBottom: 12 }}>
          {msgs.map((m, i) => (
            <div key={i} style={{ background: m.role === "user" ? C.panel2 : C.bg, border: `1px solid ${C.border}`, borderRadius: 12, padding: 12, color: C.text, fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              <strong style={{ color: C.teal }}>{m.role === "user" ? "Javier" : "ALEX"}: </strong>{m.content}
              {m.role === "assistant" && <div><button style={{ background: "none", border: "none", color: C.teal, cursor: "pointer", fontWeight: 700, padding: "6px 0 0" }} onClick={() => hablar(m.content)}>🔊 Escuchar</button></div>}
            </div>
          ))}
          {busy && <div style={{ color: C.muted }}>ALEX está pensando…</div>}
        </div>
        <textarea style={{ ...input, minHeight: 80 }} placeholder="Escribe o dicta tu pregunta…" value={texto} onChange={e => setTexto(e.target.value)} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button style={btn} onClick={enviar} disabled={busy}>Preguntar a ALEX</button>
          <button style={btnGhost} onClick={dictar}>🎤 Dictar</button>
        </div>
      </div>
      <div style={card}>
        <h3 style={{ margin: "0 0 4px", color: C.text }}>🤖 Adri — Órdenes</h3>
        <div style={{ color: C.muted, fontSize: 13, marginBottom: 12 }}>Deja la orden guardada en la app.</div>
        <textarea style={{ ...input, minHeight: 70 }} placeholder="Orden para Adri…" value={orden} onChange={e => setOrden(e.target.value)} />
        <button style={btn} onClick={enviarOrden}>Guardar orden</button>
        {aviso && <p style={{ color: C.teal, fontSize: 14 }}>{aviso}</p>}
        {ordenes.map((o, i) => <div key={o.id || i} style={{ color: C.text, fontSize: 14, padding: "10px 0", borderTop: `1px solid ${C.border}` }}>{o.orden || o.texto || JSON.stringify(o)} <span style={{ color: C.muted }}>· {o.estado || ""}</span></div>)}
      </div>
    </div>
  );
}
function Videos() {
  const [videos, setVideos] = useState(() => { try { return JSON.parse(localStorage.getItem("a4w_videos") || "[]"); } catch { return []; } });
  const [titulo, setTitulo] = useState(""); const [url, setUrl] = useState(""); const [aviso, setAviso] = useState("");
  function guardar(list) { setVideos(list); localStorage.setItem("a4w_videos", JSON.stringify(list)); }
  function agregar() {
    if (!url.trim()) { setAviso("Pega el enlace del video (YouTube, Instagram o MP4)."); return; }
    guardar([{ id: Date.now(), titulo: titulo.trim() || "Video Awake4Wellness", url: url.trim(), fecha: new Date().toISOString() }, ...videos]);
    setTitulo(""); setUrl(""); setAviso("Video montado en tu biblioteca.");
  }
  function subir(e) {
    const f = e.target.files?.[0]; if (!f) return;
    guardar([{ id: Date.now(), titulo: titulo.trim() || f.name, url: URL.createObjectURL(f), local: true, fecha: new Date().toISOString() }, ...videos]);
    setAviso("Video cargado para verlo aquí. Para publicarlo, súbelo a Instagram/YouTube y pega aquí el enlace.");
  }
  const yt = u => { const m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/); return m ? `https://www.youtube.com/embed/${m[1]}` : null; };
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={card}>
        <h3 style={{ margin: "0 0 4px", color: C.text }}>🎬 Montar videos</h3>
        <div style={{ color: C.muted, fontSize: 13, marginBottom: 12 }}>Pega el enlace o sube el archivo. Recuerda: awake4.app visible siempre, audio en el idioma del video y subtítulos cruzados.</div>
        <input style={input} placeholder="Título del video" value={titulo} onChange={e => setTitulo(e.target.value)} />
        <input style={input} placeholder="Enlace YouTube / Instagram / MP4" value={url} onChange={e => setUrl(e.target.value)} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button style={btn} onClick={agregar}>Montar video</button>
          <label style={{ ...btnGhost, display: "inline-block" }}>📤 Subir archivo<input type="file" accept="video/*" onChange={subir} style={{ display: "none" }} /></label>
        </div>
        {aviso && <p style={{ color: C.teal, fontSize: 14 }}>{aviso}</p>}
      </div>
      {videos.length === 0 && <div style={{ ...card, color: C.muted, textAlign: "center" }}>Todavía no hay videos montados. Pega el primero arriba.</div>}
      {videos.map(v => (
        <div key={v.id} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <strong style={{ color: C.text }}>{v.titulo}</strong>
            <button style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", fontWeight: 700 }} onClick={() => guardar(videos.filter(x => x.id !== v.id))}>Quitar</button>
          </div>
          <div style={{ marginTop: 12 }}>
            {yt(v.url) ? <iframe src={yt(v.url)} title={v.titulo} style={{ width: "100%", aspectRatio: "16/9", border: "none", borderRadius: 12 }} allowFullScreen />
              : /\.mp4($|\?)/i.test(v.url) || v.local ? <video src={v.url} controls playsInline style={{ width: "100%", borderRadius: 12, background: "#000" }} />
              : <a href={v.url} target="_blank" rel="noreferrer" style={{ color: C.teal, fontWeight: 800 }}>▶ Abrir video</a>}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
            <button style={btnGhost} onClick={() => navigator.clipboard.writeText(v.url)}>Copiar enlace</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(v.titulo + " — Awake4Wellness awake4.app " + v.url)}`} target="_blank" rel="noreferrer" style={{ ...btnGhost, textDecoration: "none" }}>Compartir por WhatsApp</a>
          </div>
        </div>
      ))}
    </div>
  );
}
const MODULOS = [
  ["dashboard", "📊 Dashboard", "Vista general real"], ["flir", "🌡️ Termografía FLIR", "Subir imagen y guardar nota"],
  ["copilot", "🧠 ALEX", "Ayudante clínico"], ["nutricion", "🧬 Nutrición", "Reportes y orientación"],
  ["devices", "🔌 Dispositivos", "Hub de integraciones"], ["inbody", "⚖️ InBody", "Composición corporal"],
  ["vald", "💪 VALD", "Fuerza y rendimiento"], ["bodygee", "🔵 Bodygee", "Escaneo 3D corporal"],
  ["wearables", "⌚ Wearables", "Garmin / Polar / Fitbit"], ["analytics", "📈 Analytics", "Métricas reales"],
  ["telemedicina", "📱 Telemedicina", "Video y WhatsApp con el paciente"], ["pagos", "💳 Planes y Pagos", "Cotizar y cobrar"],
  ["prescripciones", "💊 Prescripciones", "Indicaciones para el paciente"], ["conocimiento", "📚 Base de Conocimiento", "Preguntar a ALEX"],
  ["educacion", "🎓 Educación", "Videos y formación"], ["anillo", "💍 Anillo Inteligente", "Datos del anillo"],
  ["facturacion", "💵 Facturación", "Cotizaciones"], ["adri", "🤖 Adri", "Órdenes"], ["reporte", "📄 Reporte", "PDF e historia"],
  ["fuerza", "💪 Fuerza Muscular", "Evaluación de fuerza"],
];
function Modulos({ patients, citas, setTab }) {
  const [mod, setMod] = useState(null); const [pacId, setPacId] = useState(""); const [nota, setNota] = useState("");
  const [aviso, setAviso] = useState(""); const [img, setImg] = useState(""); const [items, setItems] = useState({});
  const pac = patients.find(p => p.id === pacId);
  const catalogo = [["Consulta / Evaluación", 300], ["Láser terapéutico (sesión)", 120], ["Crioterapia (sesión)", 60], ["Termografía", 150], ["Rehabilitación", 80], ["Evaluación de fuerza", 90]];
  const total = catalogo.reduce((a, [n, p]) => a + (items[n] || 0) * p, 0);
  async function guardarEnHistoria() {
    if (!pac) { setAviso("Elige el paciente primero."); return; }
    if (!nota.trim()) { setAviso("Escribe la nota primero."); return; }
    const nombre = MODULOS.find(m => m[0] === mod)?.[1] || mod;
    const texto = (pac.caso || "") + `\n\n[${nombre} · ${new Date().toLocaleString("es")}]\n` + nota.trim();
    const { error } = await rest.update("patients", pac.id, { caso: texto });
    if (error) { setAviso("No se pudo guardar: " + error); return; }
    pac.caso = texto; setNota(""); setAviso("Guardado en la historia de " + pac.nombre + ".");
  }
  if (!mod) return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: 12 }}>
      {MODULOS.map(([id, nombre, desc]) => (
        <button key={id} onClick={() => { if (id === "copilot" || id === "adri") setTab("ayudantes"); else if (id === "educacion") setTab("videos"); else if (id === "dashboard") setTab("inicio"); else { setMod(id); setAviso(""); } }} style={{ ...card, textAlign: "left", cursor: "pointer" }}>
          <div style={{ color: C.text, fontWeight: 800, fontSize: 15 }}>{nombre}</div>
          <div style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{desc}</div>
        </button>
      ))}
    </div>
  );
  const nombre = MODULOS.find(m => m[0] === mod)?.[1];
  return (
    <div style={card}>
      <Volver onClick={() => setMod(null)} />
      <h3 style={{ margin: "0 0 12px", color: C.text }}>{nombre}</h3>
      {mod === "analytics" ? (
        <div style={{ color: C.text, fontSize: 15, lineHeight: 2 }}>
          Pacientes: <strong>{patients.length}</strong><br />Citas próximas: <strong>{citas.filter(c => c.estado !== "cancelada" && new Date(c.fecha) >= new Date()).length}</strong><br />
          Con historia registrada: <strong>{patients.filter(p => p.caso).length}</strong><br />Con acceso al portal: <strong>{patients.filter(p => p.portal_token).length}</strong>
        </div>
      ) : mod === "devices" ? (
        <div style={{ color: C.muted, fontSize: 14, lineHeight: 2 }}>🌡️ FLIR — sube la imagen en Termografía<br />⚖️ InBody · 💪 VALD · 🔵 Bodygee · ⌚ Garmin — por conectar; mientras tanto guarda la nota en la historia del paciente desde su módulo.</div>
      ) : (mod === "facturacion" || mod === "pagos") ? (
        <div style={{ display: "grid", gap: 10 }}>
          {catalogo.map(([n, p]) => (
            <div key={n} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: C.text, fontSize: 14 }}>
              <span>{n} — ${p}</span>
              <span><button style={btnGhost} onClick={() => setItems({ ...items, [n]: Math.max(0, (items[n] || 0) - 1) })}>−</button> <strong>{items[n] || 0}</strong> <button style={btnGhost} onClick={() => setItems({ ...items, [n]: (items[n] || 0) + 1 })}>+</button></span>
            </div>
          ))}
          <div style={{ color: C.text, fontSize: 18, fontWeight: 900 }}>Total: ${total}</div>
          <a href={`https://wa.me/?text=${encodeURIComponent("Awake4Wellness — cotización: " + catalogo.filter(([n]) => items[n]).map(([n, p]) => `${n} x${items[n]} $${p * items[n]}`).join(", ") + ". Total $" + total + ". Agenda: awake4.app")}`} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: "none", textAlign: "center" }}>Enviar cotización por WhatsApp</a>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          <select style={{ ...input, marginBottom: 0 }} value={pacId} onChange={e => setPacId(e.target.value)}>
            <option value="">Elige el paciente…</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.nombre} {p.apellido || ""}</option>)}
          </select>
          {mod === "flir" && <label style={{ ...btnGhost, textAlign: "center" }}>📤 Subir imagen termográfica<input type="file" accept="image/*" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) setImg(URL.createObjectURL(f)); }} /></label>}
          {img && <img src={img} alt="Termografía" style={{ width: "100%", borderRadius: 12 }} />}
          {mod === "telemedicina" && pac?.telefono && <a href={`https://wa.me/${pac.telefono.replace(/\D/g, "")}?text=${encodeURIComponent("Hola " + pac.nombre + ", soy de Awake4Wellness. ¿Hacemos la teleconsulta por aquí? awake4.app")}`} target="_blank" rel="noreferrer" style={{ ...btn, textDecoration: "none", textAlign: "center" }}>📱 Teleconsulta por WhatsApp con {pac.nombre}</a>}
          <textarea style={{ ...input, marginBottom: 0, minHeight: 110 }} placeholder={mod === "prescripciones" ? "Indicaciones para el paciente…" : mod === "conocimiento" ? "Tema a consultar (se guarda la nota; pregunta en Ayudantes)…" : "Nota / resultado de este módulo…"} value={nota} onChange={e => setNota(e.target.value)} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button style={btn} onClick={guardarEnHistoria}>Guardar en la historia</button>
            {nota && <button style={btnGhost} onClick={() => navigator.clipboard.writeText(nota)}>Copiar</button>}
            {nota && pac?.telefono && <a href={`https://wa.me/${pac.telefono.replace(/\D/g, "")}?text=${encodeURIComponent(nota)}`} target="_blank" rel="noreferrer" style={{ ...btnGhost, textDecoration: "none" }}>Enviar al paciente</a>}
          </div>
        </div>
      )}
      {aviso && <p style={{ color: C.teal, fontSize: 14 }}>{aviso}</p>}
    </div>
  );
}

// ── Panel médico ───────────────────────────
function Panel({ user, onSignOut }) {
  const [tab, setTab] = useState("inicio");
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
  const [grabarNuevo, setGrabarNuevo] = useState(false);
  const [grabarId, setGrabarId] = useState(null);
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
  async function guardarConsulta(p, bloque, campos) {
    const cambios = { caso: (p.caso || "") + bloque };
    if (campos.telefono?.trim()) cambios.telefono = campos.telefono.trim();
    if (campos.email?.trim()) cambios.email = campos.email.trim();
    if (campos.diagnostico?.trim()) cambios.condicion_principal = campos.diagnostico.trim();
    const { error } = await rest.update("patients", p.id, cambios);
    if (error) { setErr("No se pudo guardar la consulta: " + error); return false; }
    const actualizado = { ...p, ...cambios };
    setPatients(prev => prev.map(x => x.id === p.id ? actualizado : x)); setSel(actualizado);
    setHistDraft(actualizado.caso); setAviso("Consulta guardada en la historia completa de " + p.nombre + ".");
    return true;
  }
  async function crearDesdeGrabacion(bloque, campos) {
    const partes = (campos.nombre || form.nombre || "").trim().split(/\s+/).filter(Boolean);
    if (!partes.length) { setErr("Falta el nombre del paciente: escríbelo en el campo Nombre antes de guardar."); return false; }
    const nuevo = { nombre: partes[0], apellido: partes.slice(1).join(" "), telefono: (campos.telefono || form.telefono || "").trim(), email: (campos.email || form.email || "").trim(), condicion_principal: (campos.diagnostico || campos.motivo || form.condicion_principal || "").trim(), caso: bloque.replace(/^\n+/, "") };
    const { data, error } = await rest.insert("patients", nuevo);
    if (error) { setErr("No se pudo crear el paciente: " + error); return false; }
    setErr(""); setGrabarNuevo(false); setForm({ nombre: "", apellido: "", telefono: "", email: "", condicion_principal: "" });
    if (data?.[0]) { setPatients(prev => [data[0], ...prev]); setSel(data[0]); setHistDraft(data[0].caso || ""); }
    setAviso("Paciente creado con su historia grabada: " + nuevo.nombre + ".");
    return true;
  }
  function abrirGrabacion(p) {
    setSel(p); setGrabarId(p.id); setAcceso(""); setHistDraft(p.caso || "");
    setTimeout(() => document.getElementById("grabar-" + p.id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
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
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {[["inicio", "Inicio"], ["pacientes", `Pacientes (${patients.length})`], ["agenda", `Agenda (${proximas.length})`], ["ayudantes", "Ayudantes"], ["videos", "Videos"], ["modulos", "Módulos"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ padding: "11px 14px", borderRadius: 10, border: "none", cursor: "pointer", fontWeight: 800, fontSize: 15, background: tab === id ? C.teal : C.panel2, color: tab === id ? C.tealDark : C.muted }}>{label}</button>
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


      {tab === "inicio" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
            {[["👥 Pacientes", patients.length], ["📅 Citas próximas", proximas.length], ["📋 Con historia", patients.filter(p => p.caso).length], ["🔗 Con portal", patients.filter(p => p.portal_token).length]].map(([l, v]) => (
              <div key={l} style={card}><div style={{ color: C.muted, fontSize: 13 }}>{l}</div><div style={{ color: C.text, fontSize: 30, fontWeight: 900 }}>{v}</div></div>
            ))}
          </div>
          <div style={card}>
            <h3 style={{ margin: "0 0 12px", color: C.text }}>Acceso rápido</h3>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button style={{ ...btn, padding: "14px 18px", fontSize: 16 }} onClick={() => { setTab("pacientes"); setGrabarNuevo(true); }}>🎙 Grabar paciente</button>
              <button style={btnGhost} onClick={() => setTab("pacientes")}>Pacientes</button>
              <button style={btnGhost} onClick={() => setTab("agenda")}>Agenda</button>
              <button style={btnGhost} onClick={() => setTab("ayudantes")}>🧠 Ayudantes</button>
              <button style={btnGhost} onClick={() => setTab("videos")}>🎬 Montar videos</button>
              <button style={btnGhost} onClick={() => setTab("modulos")}>Módulos</button>
            </div>
            <div style={{ color: C.muted, fontSize: 13, marginTop: 12 }}>Medir · Tratar · Volver a medir — awake4.app</div>
          </div>
          <div style={card}>
            <h3 style={{ margin: "0 0 8px", color: C.text }}>Próximas citas</h3>
            {proximas.length === 0 && <p style={{ color: C.muted }}>No hay citas programadas.</p>}
            {proximas.slice(0, 5).map(c => <div key={c.id} style={{ color: C.text, fontSize: 14, padding: "8px 0", borderTop: `1px solid ${C.border}` }}><strong>{nombreDe(c.paciente_id)}</strong> · {fmtFecha(c.fecha)}</div>)}
          </div>
        </div>
      )}
      {tab === "ayudantes" && <Ayudantes patients={patients} />}
      {tab === "videos" && <Videos />}
      {tab === "modulos" && <Modulos patients={patients} citas={citas} setTab={setTab} />}

      {tab === "pacientes" && (
        <div style={{ display: "grid", gap: 16 }}>
          <div style={{ ...card, border: `2px solid ${C.teal}` }}>
            <button style={{ ...btn, width: "100%", padding: 20, fontSize: 20 }} onClick={() => setGrabarNuevo(!grabarNuevo)}>🎙 Grabar paciente nuevo</button>
            <div style={{ color: C.muted, fontSize: 14, marginTop: 10, textAlign: "center" }}>Toca, graba lo que escuchaste, revisa los campos llenos y guarda. Nada se crea hasta que toques Guardar.</div>
            {grabarNuevo && <div style={{ marginTop: 14 }}><GrabarConsulta key="nuevo" p={{ nombre: form.nombre, apellido: form.apellido, telefono: form.telefono, email: form.email, condicion_principal: form.condicion_principal }} autoOpen onGuardar={crearDesdeGrabacion} /></div>}
          </div>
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
                  <button style={{ ...btn, padding: "13px 16px", fontSize: 16 }} onClick={() => abrirGrabacion(p)}>🎙 Agregar / Grabar</button>
                  <button style={btnGhost} onClick={() => abrirEnvio(p)}>Enviar acceso al paciente</button>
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
                  <div id={"grabar-" + p.id}><GrabarConsulta key={p.id + "-" + (grabarId === p.id ? "abierto" : "cerrado")} p={p} autoOpen={grabarId === p.id} onGuardar={(bloque, campos) => guardarConsulta(p, bloque, campos)} /></div>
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
