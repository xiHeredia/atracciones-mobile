import AsyncStorage from "@react-native-async-storage/async-storage";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || "https://api-gateway-tbt8.onrender.com";

const SESSION_KEY = "atracciones.mobile.user";

export async function getStoredUser() {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setStoredUser(user) {
  if (!user) {
    await AsyncStorage.removeItem(SESSION_KEY);
    return null;
  }
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

export function hasRole(user, role) {
  const roles = (user?.roles || user?.Roles || []).map((item) => String(item).toUpperCase());
  return roles.includes(String(role).toUpperCase());
}

function cleanBase(baseUrl) {
  return String(baseUrl || "").replace(/\/+$/, "");
}

export function unwrap(payload) {
  if (payload?.data !== undefined) return payload.data;
  if (payload?.items !== undefined) return payload.items;
  return payload;
}

export async function request(path, options = {}) {
  const baseUrl = cleanBase(options.baseUrl || API_BASE_URL);
  const url = path.startsWith("http") ? path : `${baseUrl}${path}`;
  const headers = {
    Accept: "application/json",
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers || {})
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(url, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = { message: text };
  }

  if (!response.ok) {
    const message =
      payload?.message ||
      payload?.title ||
      payload?.error ||
      `Error HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

export async function login(userName, password) {
  const payload = await request("/api/v1/auth/login", {
    method: "POST",
    body: { userName, password }
  });
  const raw = unwrap(payload) || {};
  const user = {
    ...raw,
    token: raw.token || raw.accessToken || raw.jwt,
    roles: raw.roles || raw.Roles || [],
    usuarioGuid: raw.usuarioGuid || raw.UsuarioGuid,
    userName: raw.userName || raw.UserName || userName
  };
  await setStoredUser(user);
  return user;
}

export async function logout() {
  await setStoredUser(null);
}

export async function listAtracciones(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      query.set(key, value);
    }
  });
  const suffix = query.toString() ? `?${query}` : "";
  const payload = await request(`/api/v2/atracciones${suffix}`);
  return Array.isArray(unwrap(payload)) ? unwrap(payload) : [];
}

export async function getAtraccion(guid) {
  const payload = await request(`/api/v2/atracciones/${guid}`);
  return unwrap(payload) || {};
}

export async function listTickets(atraccionGuid) {
  const payload = await request(`/api/v2/atracciones/${atraccionGuid}/tickets`);
  return Array.isArray(unwrap(payload)) ? unwrap(payload) : [];
}

export async function listHorarios(atraccionGuid) {
  const payload = await request(`/api/v2/atracciones/${atraccionGuid}/horarios`);
  return Array.isArray(unwrap(payload)) ? unwrap(payload) : [];
}

export async function createReserva(body, token) {
  const payload = await request("/api/v2/reservas", {
    method: "POST",
    body,
    token
  });
  return unwrap(payload) || {};
}

export async function confirmarPago(reservaGuid, body, token) {
  const payload = await request(`/api/v2/reservas/${reservaGuid}/pagos/confirmacion`, {
    method: "POST",
    body,
    token
  });
  return unwrap(payload) || {};
}

export async function listDestinos(token) {
  const payload = await request("/api/v1/destinos", { token });
  return Array.isArray(unwrap(payload)) ? unwrap(payload) : [];
}

export async function adminCreateProductExperience(form, token) {
  const atraccionBody = {
    destinoGuid: form.destinoGuid,
    nombre: form.nombre.trim(),
    descripcion: form.descripcion.trim(),
    direccion: form.direccion.trim(),
    duracionMinutos: Number(form.duracionMinutos || 90),
    puntoEncuentro: form.puntoEncuentro.trim(),
    precioReferencia: Number(form.precio || 0),
    incluyeAcompaniante: false,
    incluyeTransporte: false
  };

  await request("/api/v1/atracciones", {
    method: "POST",
    body: atraccionBody,
    token
  });

  const created = await findAtraccionByName(form.nombre.trim());
  const atraccionGuid = idOf(created);
  if (!atraccionGuid) throw new Error("La atraccion se creo, pero no se pudo recuperar su identificador.");

  const ticketBody = {
    atraccionGuid,
    titulo: form.ticketTitulo.trim(),
    precio: Number(form.precio || 0),
    tipoParticipante: "Adulto",
    capacidadMaxima: Number(form.cupos || 1),
    cuposDisponibles: Number(form.cupos || 1)
  };

  await request("/api/v1/tickets", {
    method: "POST",
    body: ticketBody,
    token
  });

  const ticketsPayload = await request(`/api/v1/atracciones/${atraccionGuid}/tickets`, { token });
  const tickets = Array.isArray(unwrap(ticketsPayload)) ? unwrap(ticketsPayload) : [];
  const ticket =
    tickets.find((item) => String(item.titulo || "").trim() === ticketBody.titulo) ||
    tickets[tickets.length - 1];
  const ticketGuid = idOf(ticket);
  if (!ticketGuid) throw new Error("La atraccion se creo, pero no se pudo recuperar el ticket.");

  const horarioBody = {
    ticketGuid,
    fecha: form.fecha,
    horaInicio: toTimeWithSeconds(form.horaInicio),
    horaFin: toTimeWithSeconds(form.horaFin),
    cuposDisponibles: Number(form.cupos || 1)
  };

  await request("/api/v1/horarios", {
    method: "POST",
    body: horarioBody,
    token
  });

  return {
    atraccionGuid,
    ticketGuid,
    nombre: form.nombre.trim(),
    cupos: Number(form.cupos || 1),
    fecha: form.fecha,
    horaInicio: form.horaInicio,
    horaFin: form.horaFin
  };
}

async function findAtraccionByName(nombre) {
  const payload = await request(`/api/v1/atracciones?nombre=${encodeURIComponent(nombre)}`);
  const rows = Array.isArray(unwrap(payload)) ? unwrap(payload) : [];
  return rows.find((item) => sameText(item.nombre, nombre)) || rows[0];
}

function sameText(a, b) {
  return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
}

export function idOf(row) {
  return row?.guid || row?.Guid || row?.id || row?.Id || row?.atr_guid || row?.at_guid;
}

export function normalizeAtraccion(row) {
  const id = idOf(row);
  return {
    id,
    nombre: row?.nombre || row?.Nombre || "Atraccion",
    ciudad: row?.ciudad || row?.destinoNombre || row?.destino_nombre || row?.DestinoNombre || "",
    pais: row?.pais || row?.destinoPais || row?.DestinoPais || "",
    precio: Number(row?.precio_desde ?? row?.precioReferencia ?? row?.precio_referencia ?? 0),
    descripcion:
      row?.descripcion_corta ||
      row?.descripcion ||
      row?.Descripcion ||
      "Experiencia disponible para reserva.",
    imagen:
      row?.imagen_principal ||
      row?.imagenUrl ||
      row?.urlImagen ||
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
    cupos: Number(row?.cupos_disponibles ?? row?.cuposDisponibles ?? 0),
    rating: row?.calificacion || row?.rating || 4.5
  };
}

export function normalizeTicket(row) {
  return {
    id: row?.tck_guid || row?.guid || row?.Guid,
    titulo: row?.titulo || row?.tipo || row?.tipoParticipante || "Adulto",
    precio: Number(row?.precio || 0),
    moneda: row?.moneda || "USD",
    cupos: Number(row?.cupos_disponibles ?? row?.cuposDisponibles ?? 0)
  };
}

export function normalizeHorario(row) {
  return {
    id: row?.hor_guid || row?.guid || row?.Guid,
    fecha: row?.fecha,
    horaInicio: row?.hora_inicio || row?.horaInicio,
    horaFin: row?.hora_fin || row?.horaFin,
    cupos: Number(row?.cupos ?? row?.cuposDisponibles ?? 0)
  };
}

function toTimeWithSeconds(value) {
  if (!value) return "09:00:00";
  return /^\d{2}:\d{2}$/.test(value) ? `${value}:00` : value;
}
