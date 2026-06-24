const f = (name, label, type = "text", required = true, extra = {}) => ({
  name,
  label,
  type,
  required,
  ...extra
});

const rs = (name, label, lookupKey, required = true, extra = {}) => ({
  name,
  label,
  type: "relselect",
  lookupKey,
  required,
  ...extra
});

export const ADMIN_MODULES = [
  {
    key: "atracciones",
    label: "Atracciones",
    single: "atraccion",
    resource: "atracciones",
    help: "Crea, edita y elimina atracciones turisticas.",
    table: ["id", "nombre", "destinoId", "destinoNombre", "precioReferencia"],
    form: [
      rs("destinoId", "Destino", "destinos"),
      f("nombre", "Nombre"),
      f("descripcion", "Descripcion", "textarea", false),
      f("precioReferencia", "Precio referencia", "number", false, { step: "0.01" })
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "destinos",
    label: "Destinos",
    single: "destino",
    resource: "destinos",
    help: "Administra destinos y pais asociado.",
    table: ["id", "nombre", "pais", "imagenUrl"],
    form: [
      f("nombre", "Nombre"),
      f("pais", "Pais"),
      f("imagenUrl", "URL de imagen", "url", false, { helper: "Debe iniciar con https://" })
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "tickets",
    label: "Tickets",
    single: "ticket",
    resource: "tickets",
    help: "Administra tickets, precios, cupos y participantes.",
    table: ["id", "atraccionId", "atraccionNombre", "titulo", "precio", "tipoParticipante", "cuposDisponibles"],
    form: [
      rs("atraccionId", "Atraccion", "atracciones"),
      f("titulo", "Titulo"),
      f("precio", "Precio", "number", true, { step: "0.01" }),
      f("tipoParticipante", "Tipo participante", "text", true, { helper: "Ej: Adulto, Nino, Estudiante" }),
      f("capacidadMaxima", "Capacidad maxima", "number"),
      f("cuposDisponibles", "Cupos disponibles", "number")
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "horarios",
    label: "Horarios",
    single: "horario",
    resource: "horarios",
    help: "Gestiona fechas, horas y cupos de cada ticket.",
    table: ["id", "ticketId", "fecha", "horaInicio", "horaFin", "cuposDisponibles"],
    form: [
      rs("ticketId", "Ticket", "tickets"),
      f("fecha", "Fecha", "date", true, { helper: "Ej: 30/06/2026" }),
      f("horaInicio", "Hora inicio", "time"),
      f("horaFin", "Hora fin", "time", true, { helper: "Debe ser posterior a la hora de inicio" }),
      f("cuposDisponibles", "Cupos disponibles", "number")
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "reservas",
    label: "Reservas",
    single: "reserva",
    resource: "reservas",
    help: "Consulta, edita o cancela reservas.",
    table: ["id", "codigo", "clienteId", "horarioId", "estado", "subtotal", "valorIva", "total"],
    form: [
      rs("clienteId", "Cliente", "clientes"),
      rs("horarioId", "Horario", "horarios"),
      f("subtotal", "Subtotal", "number", true, { step: "0.01" }),
      f("valorIva", "IVA", "number", true, { step: "0.01", readonly: true }),
      f("total", "Total", "number", true, { step: "0.01", readonly: true }),
      f("origenCanal", "Origen canal", "select", true, { options: ["WEB", "ADMIN", "APP", "APP_MOVIL"] })
    ],
    canCreate: true,
    canEdit: true,
    cancel: true
  },
  {
    key: "clientes",
    label: "Clientes",
    single: "cliente",
    resource: "clientes",
    help: "Administra datos principales de clientes.",
    table: ["id", "usuarioId", "nombres", "apellidos", "correo", "telefono"],
    form: [
      rs("usuarioId", "Usuario del sistema", "usuarios"),
      f("tipoIdentificacion", "Tipo identificacion", "select", true, { options: ["CEDULA", "RUC", "PASAPORTE"] }),
      f("numeroIdentificacion", "Numero de identificacion", "tel"),
      f("nombres", "Nombres"),
      f("apellidos", "Apellidos"),
      f("razonSocial", "Razon social", "text", false),
      f("correo", "Correo electronico", "email"),
      f("telefono", "Telefono", "tel", false),
      f("direccion", "Direccion", "text", false)
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "usuarios",
    label: "Usuarios",
    single: "usuario",
    resource: "usuarios",
    help: "Crea usuarios de acceso al sistema.",
    table: ["id", "login", "roles"],
    form: [
      f("login", "Login"),
      f("password", "Contrasena", "password")
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "roles",
    label: "Roles",
    single: "rol",
    resource: "roles",
    help: "Gestiona roles ADMIN y CLIENTE.",
    table: ["id", "descripcion"],
    form: [f("descripcion", "Descripcion")],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "usuarioRoles",
    label: "Usuario-Rol",
    single: "usuario-rol",
    resource: "usuarios-roles",
    help: "Asigna roles a usuarios.",
    table: ["usuarioRolId", "usuarioId", "rolId", "rolDescripcion"],
    form: [
      rs("usuarioId", "Usuario", "usuarios"),
      rs("rolId", "Rol", "roles")
    ],
    canCreate: true,
    specialLoad: "byUsuario"
  },
  {
    key: "categorias",
    label: "Categorias",
    single: "categoria",
    resource: "categorias",
    help: "Administra categorias de atracciones.",
    table: ["id", "parentId", "nombre"],
    form: [
      rs("parentId", "Categoria padre", "categorias", false),
      f("nombre", "Nombre")
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "incluyes",
    label: "Incluye",
    single: "incluido",
    resource: "incluyes",
    help: "Catalogo de elementos incluidos en una atraccion.",
    table: ["id", "descripcion"],
    form: [f("descripcion", "Descripcion", "textarea")],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "idiomas",
    label: "Idiomas",
    single: "idioma",
    resource: "idiomas",
    help: "Catalogo de idiomas disponibles.",
    table: ["id", "nombre"],
    form: [f("nombre", "Nombre")],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "imagenes",
    label: "Imagenes",
    single: "imagen",
    resource: "imagenes",
    help: "Catalogo de imagenes reutilizables.",
    table: ["id", "url", "descripcion"],
    form: [
      f("url", "URL de imagen", "url"),
      f("descripcion", "Descripcion", "text", false)
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "resenias",
    label: "Resenas",
    single: "resena",
    resource: "resenias",
    help: "Administra opiniones de clientes.",
    table: ["id", "atraccionId", "reservaId", "rating", "comentario"],
    form: [
      rs("atraccionId", "Atraccion", "atracciones"),
      rs("reservaId", "Reserva", "reservas"),
      f("rating", "Calificacion", "number"),
      f("comentario", "Comentario", "textarea")
    ],
    canCreate: true,
    canEdit: true,
    canDelete: true
  },
  {
    key: "facturas",
    label: "Facturas",
    single: "factura",
    resource: "facturas",
    help: "Administra facturas y anulaciones logicas.",
    table: ["id", "reservaId", "numero", "total", "origenCanal", "facturacionNombre", "facturacionCorreo"],
    form: [
      rs("reservaId", "Reserva", "reservas"),
      f("numero", "Numero de factura", "text", false),
      f("total", "Total", "number", true, { step: "0.01" }),
      f("observacion", "Observacion", "textarea", false),
      f("origenCanal", "Origen canal", "select", true, { options: ["WEB", "ADMIN", "APP", "APP_MOVIL"] }),
      f("facturacionNombre", "Nombre facturacion"),
      f("facturacionApellido", "Apellido facturacion", "text", false),
      f("facturacionCorreo", "Correo facturacion", "email"),
      f("facturacionTelefono", "Telefono facturacion", "tel", false)
    ],
    canCreate: true,
    canEdit: false,
    inhabilitar: true
  },
  {
    key: "datosFacturacion",
    label: "Datos facturacion",
    single: "dato de facturacion",
    resource: "datos-facturacion",
    help: "Datos fiscales vinculados a facturas.",
    table: ["id", "facturaId", "nombre", "apellido", "correo", "telefono"],
    form: [
      rs("facturaId", "Factura", "facturas"),
      f("nombre", "Nombre"),
      f("apellido", "Apellido"),
      f("correo", "Correo electronico", "email"),
      f("telefono", "Telefono", "text", false)
    ],
    canCreate: false,
    canEdit: false
  }
];

export const LOOKUP_CONFIG = {
  destinos: { resource: "destinos", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.nombre || ""} (${r.pais || ""})` },
  atracciones: { resource: "atracciones", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.nombre || ""}` },
  tickets: { resource: "tickets", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.titulo || ""} (${r.tipoParticipante || ""})` },
  horarios: { resource: "horarios", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.fecha || ""} ${r.horaInicio || ""}-${r.horaFin || ""} cupos ${r.cuposDisponibles ?? ""}` },
  clientes: { resource: "clientes", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.nombres || ""} ${r.apellidos || ""}` },
  usuarios: { resource: "usuarios", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.login || ""}` },
  roles: { resource: "roles", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.descripcion || ""}` },
  categorias: { resource: "categorias", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.nombre || ""}` },
  reservas: { resource: "reservas", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.codigo || r.rev_codigo || ""} (${r.estado || ""})` },
  facturas: { resource: "facturas", valueField: "id", labelFn: (r) => `#${short(r.id)} - ${r.numero || "S/N"} $${r.total || 0}` }
};

const guidResources = new Set([
  "atracciones",
  "destinos",
  "categorias",
  "incluye",
  "incluyes",
  "idiomas",
  "imagenes",
  "tickets",
  "horarios",
  "reservas",
  "resenias",
  "facturas",
  "datos-facturacion"
]);

export function rowId(row) {
  return row?.id ?? row?.Id ?? row?.guid ?? row?.Guid;
}

export function rowGuid(row) {
  return row?.guid ?? row?.Guid ?? row?.id ?? row?.Id;
}

export function rowKey(row) {
  return row?.id ?? row?.guid ?? row?.usuarioRolId ?? `${row?.usuarioId || ""}/${row?.rolId || ""}`;
}

export function normalizeRows(resource, rows) {
  const list = Array.isArray(rows) ? rows : [];
  return list.map((row) => {
    const guid = rowGuid(row);
    const normalized = { ...row, id: rowId(row), guid };
    if (guidResources.has(resource) && guid && typeof guid === "string") normalized.id = guid;

    switch (resource) {
      case "atracciones":
        return {
          ...normalized,
          destinoId: row.destinoGuid ?? row.DestinoGuid ?? row.destinoId,
          destinoNombre: row.destinoNombre ?? row.DestinoNombre,
          precioReferencia: row.precioReferencia ?? row.PrecioReferencia
        };
      case "destinos":
        return { ...normalized, pais: row.pais ?? row.Pais ?? row.extra ?? row.Extra, imagenUrl: row.imagenUrl ?? row.ImagenUrl };
      case "categorias":
        return { ...normalized, parentId: row.parentId ?? row.ParentId ?? row.parentGuid ?? row.ParentGuid };
      case "incluye":
      case "incluyes":
        return { ...normalized, descripcion: row.descripcion ?? row.Descripcion ?? row.nombre ?? row.Nombre };
      case "idiomas":
        return { ...normalized, nombre: row.nombre ?? row.Nombre ?? row.descripcion ?? row.Descripcion };
      case "imagenes":
        return { ...normalized, url: row.url ?? row.Url, descripcion: row.descripcion ?? row.Descripcion };
      case "tickets":
        return { ...normalized, atraccionId: row.atraccionGuid ?? row.AtraccionGuid, atraccionNombre: row.atraccionNombre ?? row.AtraccionNombre };
      case "horarios":
        return { ...normalized, ticketId: row.ticketGuid ?? row.TicketGuid, ticketTitulo: row.ticketTitulo ?? row.TicketTitulo };
      case "reservas":
        return { ...normalized, clienteId: row.clienteGuid ?? row.ClienteGuid, horarioId: row.horarioGuid ?? row.HorarioGuid };
      case "resenias":
        return { ...normalized, atraccionId: row.atraccionGuid ?? row.AtraccionGuid, reservaId: row.reservaGuid ?? row.ReservaGuid };
      case "facturas": {
        const datos = row.datosFacturacion ?? row.DatosFacturacion ?? {};
        return {
          ...normalized,
          reservaId: row.reservaGuid ?? row.ReservaGuid,
          facturacionNombre: datos.nombre ?? datos.Nombre,
          facturacionCorreo: datos.correo ?? datos.Correo
        };
      }
      case "datos-facturacion":
        return { ...normalized, facturaId: row.facturaGuid ?? row.FacturaGuid };
      default:
        return normalized;
    }
  });
}

export function normalizeAdminBody(resource, body) {
  const value = (name) => {
    const item = body[name];
    return item === "" ? null : item;
  };

  switch (resource) {
    case "atracciones":
      return {
        destinoGuid: value("destinoId") ?? value("destinoGuid"),
        nombre: value("nombre"),
        descripcion: value("descripcion"),
        precioReferencia: value("precioReferencia"),
        direccion: value("direccion"),
        duracionMinutos: value("duracionMinutos"),
        puntoEncuentro: value("puntoEncuentro"),
        incluyeAcompaniante: Boolean(body.incluyeAcompaniante),
        incluyeTransporte: Boolean(body.incluyeTransporte),
        disponible: body.disponible ?? true
      };
    case "tickets":
      return {
        atraccionGuid: value("atraccionId") ?? value("atraccionGuid"),
        titulo: value("titulo"),
        precio: value("precio"),
        tipoParticipante: value("tipoParticipante"),
        capacidadMaxima: value("capacidadMaxima"),
        cuposDisponibles: value("cuposDisponibles")
      };
    case "horarios":
      return {
        ticketGuid: value("ticketId") ?? value("ticketGuid"),
        fecha: normalizeDateOnly(value("fecha")),
        horaInicio: withSeconds(value("horaInicio")),
        horaFin: withSeconds(value("horaFin")),
        cuposDisponibles: value("cuposDisponibles")
      };
    case "resenias":
      return {
        atraccionGuid: value("atraccionId") ?? value("atraccionGuid"),
        reservaGuid: value("reservaId") ?? value("reservaGuid"),
        rating: value("rating"),
        comentario: value("comentario")
      };
    case "facturas":
      return {
        reservaGuid: value("reservaId") ?? value("reservaGuid"),
        numero: value("numero"),
        total: value("total"),
        observacion: value("observacion"),
        origenCanal: value("origenCanal"),
        datosFacturacion: {
          nombre: value("facturacionNombre"),
          apellido: value("facturacionApellido"),
          correo: value("facturacionCorreo"),
          telefono: value("facturacionTelefono")
        }
      };
    default:
      return body;
  }
}

export function normalizeFormValues(module, form, editing) {
  const body = {};
  module.form.forEach((field) => {
    let val = form[field.name];
    if (val === "" && !field.required) val = null;
    if (field.type === "number" && val !== null && val !== "") val = Number(val);
    if (field.type === "time" && val && typeof val === "string") val = withSeconds(val);
    if (field.type === "date" && val && typeof val === "string") val = normalizeDateOnly(val);
    body[field.name] = val;
  });
  if (editing?.id) body.id = editing.id;
  return body;
}

export function formatValue(value) {
  if (Array.isArray(value)) return value.join(", ");
  if (value == null || value === "") return "-";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : Number(value).toFixed(2);
  const text = String(value);
  return text.length > 92 ? `${text.slice(0, 92)}...` : text;
}

export function labelOf(name) {
  const custom = {
    destinoId: "Destino ID",
    destinoNombre: "Destino",
    atraccionId: "Atraccion ID",
    atraccionNombre: "Atraccion",
    ticketId: "Ticket ID",
    clienteId: "Cliente ID",
    horarioId: "Horario ID",
    usuarioId: "Usuario ID",
    rolId: "Rol ID",
    rolDescripcion: "Rol",
    facturaId: "Factura ID",
    reservaId: "Reserva ID",
    valorIva: "IVA"
  };
  if (custom[name]) return custom[name];
  return String(name).replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()).replace("Id", "ID");
}

export function short(value) {
  const text = String(value ?? "");
  return text.length > 10 ? `${text.slice(0, 8)}...` : text;
}

function withSeconds(value) {
  if (!value) return value;
  return /^\d{2}:\d{2}$/.test(value) ? `${value}:00` : value;
}

function normalizeDateOnly(value) {
  if (!value) return value;
  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;

  const slash = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const [, day, month, year] = slash;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const dash = text.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dash) {
    const [, day, month, year] = dash;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  return text;
}
