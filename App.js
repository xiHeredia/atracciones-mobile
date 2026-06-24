import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import {
  confirmarPago,
  createReserva,
  getAtraccion,
  getStoredUser,
  hasRole,
  idOf,
  listAtracciones,
  listHorarios,
  listTickets,
  login,
  logout,
  normalizeAtraccion,
  normalizeHorario,
  normalizeTicket
} from "./src/api";
import {
  ADMIN_MODULES,
  LOOKUP_CONFIG,
  formatValue,
  labelOf,
  normalizeFormValues,
  rowKey,
  short
} from "./src/adminConfig";
import {
  adminCreate,
  adminList,
  adminListUsuarioRoles,
  adminPatch,
  adminRemove,
  adminUpdate
} from "./src/adminApi";
import { colors, shadow } from "./src/theme";

const DEFAULT_CUSTOMER = {
  tipo_identificacion: "CEDULA",
  numero_identificacion: "0990000009",
  nombres: "Cliente",
  apellidos: "Movil",
  correo: "cliente.app@example.com",
  telefono: "0990000009",
  direccion: "Quito"
};

const DEFAULT_PAYMENT = {
  cardName: "",
  cardNumber: "",
  expiry: "",
  cvv: ""
};

const money = (value) => Number(value || 0).toFixed(2);
const first = (items) => (Array.isArray(items) && items.length ? items[0] : null);

export default function App() {
  const [user, setUser] = useState(null);
  const [screen, setScreen] = useState("home");
  const [selectedGuid, setSelectedGuid] = useState(null);
  const [atracciones, setAtracciones] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isAdmin = hasRole(user, "ADMIN");

  useEffect(() => {
    (async () => {
      const stored = await getStoredUser();
      if (stored?.token) setUser(stored);
      await loadAtracciones();
    })();
  }, []);

  async function loadAtracciones() {
    setLoading(true);
    setError("");
    try {
      const rows = await listAtracciones();
      setAtracciones(rows.map(normalizeAtraccion));
    } catch (err) {
      setError(err.message || "No se pudo cargar el catalogo.");
    } finally {
      setLoading(false);
    }
  }

  function openDetail(guid) {
    setSelectedGuid(guid);
    setScreen("detail");
  }

  async function handleLogout() {
    await logout();
    setUser(null);
    setScreen("home");
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.sand} />
        <Header
          user={user}
          isAdmin={isAdmin}
          screen={screen}
          onHome={() => setScreen("home")}
          onAdmin={() => setScreen("admin")}
          onLogin={() => setScreen("login")}
          onLogout={handleLogout}
        />

        {screen === "home" && (
          <HomeScreen
            rows={atracciones}
            loading={loading}
            error={error}
            onRefresh={loadAtracciones}
            onOpen={openDetail}
          />
        )}

        {screen === "detail" && selectedGuid && (
          <DetailScreen
            guid={selectedGuid}
            user={user}
            onLogin={() => setScreen("login")}
            onBack={() => setScreen("home")}
            onCatalogRefresh={loadAtracciones}
          />
        )}

        {screen === "admin" && (
          <AdminScreen
            user={user}
            onLogin={() => setScreen("login")}
            onCreated={(guid) => {
              loadAtracciones();
              openDetail(guid);
            }}
          />
        )}

        {screen === "login" && (
          <LoginScreen
            onBack={() => setScreen("home")}
            onLogged={(nextUser) => {
              setUser(nextUser);
              setScreen(hasRole(nextUser, "ADMIN") ? "admin" : "home");
            }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Header({ user, isAdmin, screen, onHome, onAdmin, onLogin, onLogout }) {
  return (
    <View style={styles.header}>
      <Pressable style={styles.brand} onPress={onHome}>
        <View style={styles.logoMark} />
        <Text style={styles.brandText}>Atracciones</Text>
      </Pressable>

      <View style={styles.headerRight}>
        {user?.token ? (
          <>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{String(user.userName || "U").slice(0, 2).toUpperCase()}</Text>
            </View>
            <Text style={styles.userName} numberOfLines={1}>{user.userName}</Text>
            <Pressable style={styles.outlineButton} onPress={onLogout}>
              <Text style={styles.outlineText}>Salir</Text>
            </Pressable>
          </>
        ) : (
          <Pressable style={styles.outlineButton} onPress={onLogin}>
            <Text style={styles.outlineText}>Ingresar</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.tabs}>
        <Tab active={screen === "home" || screen === "detail"} label="Explorar" onPress={onHome} />
        {isAdmin && <Tab active={screen === "admin"} label="Admin" onPress={onAdmin} />}
      </View>
    </View>
  );
}

function Tab({ active, label, onPress }) {
  return (
    <Pressable style={[styles.tab, active && styles.tabActive]} onPress={onPress}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

function HomeScreen({ rows, loading, error, onRefresh, onOpen }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((item) =>
      [item.nombre, item.ciudad, item.descripcion].some((value) =>
        String(value || "").toLowerCase().includes(term)
      )
    );
  }, [rows, search]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} />}
    >
      <View style={styles.heroBand}>
        <Text style={styles.eyebrow}>Experiencias turisticas</Text>
        <Text style={styles.heroTitle}>Explora y reserva atracciones</Text>
        <Text style={styles.heroText}>Elige una experiencia, revisa horarios y asegura tus cupos al instante.</Text>
      </View>

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Buscar atraccion o destino"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />

      {error ? <Notice type="bad" text={error} /> : null}
      {loading && !rows.length ? <ActivityIndicator color={colors.terracotta} style={styles.loader} /> : null}

      {filtered.map((item) => (
        <Pressable key={item.id} style={styles.card} onPress={() => onOpen(item.id)}>
          <Image source={{ uri: item.imagen }} style={styles.cardImage} />
          <View style={styles.cardBody}>
            <View style={styles.pill}>
              <Text style={styles.pillText}>{item.ciudad || "Destino"}</Text>
            </View>
            <Text style={styles.cardTitle}>{item.nombre}</Text>
            <Text style={styles.cardText} numberOfLines={2}>{item.descripcion}</Text>
            <View style={styles.cardFooter}>
              <Text style={styles.price}>${money(item.precio)}</Text>
              <Text style={styles.smallMuted}>Cupos {item.cupos}</Text>
            </View>
          </View>
        </Pressable>
      ))}

      {!loading && filtered.length === 0 && <Text style={styles.emptyText}>No hay atracciones disponibles.</Text>}
    </ScrollView>
  );
}

function DetailScreen({ guid, user, onLogin, onBack, onCatalogRefresh }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [atraccion, setAtraccion] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [horarios, setHorarios] = useState([]);
  const [ticketId, setTicketId] = useState("");
  const [horarioId, setHorarioId] = useState("");
  const [cantidad, setCantidad] = useState("1");
  const [reserva, setReserva] = useState(null);
  const [factura, setFactura] = useState(null);
  const [paymentStarted, setPaymentStarted] = useState(false);
  const [customer, setCustomer] = useState(DEFAULT_CUSTOMER);
  const [payment, setPayment] = useState(DEFAULT_PAYMENT);
  const [paymentError, setPaymentError] = useState("");

  const selectedTicket = tickets.find((item) => item.id === ticketId) || first(tickets);
  const selectedHorario = horarios.find((item) => item.id === horarioId) || first(horarios);
  const maxCupos = Number(selectedHorario?.cupos || selectedTicket?.cupos || 0);
  const total = Number(cantidad || 0) * Number(selectedTicket?.precio || atraccion?.precio || 0);

  useEffect(() => {
    load();
  }, [guid]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [detail, ticketRows, horarioRows] = await Promise.all([
        getAtraccion(guid),
        listTickets(guid),
        listHorarios(guid)
      ]);
      const normalizedDetail = normalizeAtraccion(detail);
      const normalizedTickets = ticketRows.map(normalizeTicket);
      const normalizedHorarios = horarioRows.map(normalizeHorario).filter((item) => item.cupos > 0);
      setAtraccion(normalizedDetail);
      setTickets(normalizedTickets);
      setHorarios(normalizedHorarios);
      setTicketId(normalizedTickets[0]?.id || "");
      setHorarioId(normalizedHorarios[0]?.id || "");
    } catch (err) {
      setError(err.message || "No se pudo cargar la atraccion.");
    } finally {
      setLoading(false);
    }
  }

  async function reservar() {
    if (!user?.token) {
      onLogin();
      return;
    }
    const qty = Number(cantidad || 0);
    if (!selectedTicket?.id || !selectedHorario?.id) {
      setError("Selecciona ticket y horario disponibles.");
      return;
    }
    if (qty < 1) {
      setError("La cantidad debe ser mayor a cero.");
      return;
    }
    if (qty > maxCupos) {
      setError("No hay cupos suficientes para esa cantidad.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const payload = {
        origen_canal: "APP_MOVIL",
        at_guid: guid,
        hor_guid: selectedHorario.id,
        lineas: [
          {
            tck_guid: selectedTicket.id,
            cantidad: qty
          }
        ],
        cliente_invitado: customer
      };
      const created = await createReserva(payload, user.token);
      setReserva(created);
      setPaymentStarted(false);
      setPayment((prev) => ({
        ...prev,
        cardName: prev.cardName || `${customer.nombres} ${customer.apellidos}`.trim()
      }));
      setPaymentError("");
      await load();
      await onCatalogRefresh?.();
    } catch (err) {
      const message = reservationErrorMessage(err);
      try {
        await load();
        await onCatalogRefresh?.();
      } catch {
        // La disponibilidad se vuelve a consultar cuando el usuario actualice la pantalla.
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function pagar() {
    if (!reserva) return;
    const validation = validatePayment(payment, customer);
    if (validation) {
      setPaymentError(validation);
      return;
    }

    const reservaGuid = reserva.rev_guid || reserva.guid || reserva.reservaGuid;
    setPaying(true);
    setError("");
    setPaymentError("");
    try {
      const invoice = await confirmarPago(
        reservaGuid,
        {
          nombre_receptor: customer.nombres,
          apellido_receptor: customer.apellidos,
          correo_receptor: customer.correo,
          telefono_receptor: customer.telefono,
          observacion: "Pago confirmado desde la aplicacion movil"
        },
        user?.token
      );
      setFactura(invoice);
    } catch (err) {
      setPaymentError(readableError(err, "No se pudo confirmar el pago."));
    } finally {
      setPaying(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.terracotta} />
        <Text style={styles.smallMuted}>Cargando detalle...</Text>
      </View>
    );
  }

  if (!atraccion) {
    return (
      <View style={styles.content}>
        <Notice type="bad" text={error || "No se encontro la atraccion."} />
        <PrimaryButton label="Volver" onPress={onBack} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>Volver</Text>
        </Pressable>

        <Image source={{ uri: atraccion.imagen }} style={styles.detailImage} />
        <View style={styles.panel}>
          <Text style={styles.eyebrow}>{atraccion.ciudad || "Atraccion"}</Text>
          <Text style={styles.detailTitle}>{atraccion.nombre}</Text>
          <Text style={styles.detailText}>{atraccion.descripcion}</Text>

          <View style={styles.metaRow}>
            <View style={styles.pill}><Text style={styles.pillText}>Cupos {maxCupos}</Text></View>
            <View style={styles.pill}><Text style={styles.pillText}>Rating {atraccion.rating}</Text></View>
          </View>

          <Text style={styles.sectionTitle}>Crear reserva</Text>
          {!user?.token && (
            <View style={styles.inlineBox}>
              <Text style={styles.smallMuted}>Inicia sesion para continuar con tu reserva.</Text>
              <PrimaryButton label="Ingresar" onPress={onLogin} />
            </View>
          )}

          {user?.token && (
            <>
              {!reserva ? (
                <>
                  <Text style={styles.label}>Ticket</Text>
                  {tickets.map((ticket) => (
                    <OptionRow
                      key={ticket.id}
                      active={(selectedTicket?.id || ticketId) === ticket.id}
                      title={`${ticket.titulo} - $${money(ticket.precio)}`}
                      subtitle={`Cupos ticket ${ticket.cupos}`}
                      onPress={() => setTicketId(ticket.id)}
                    />
                  ))}

                  <Text style={styles.label}>Horario</Text>
                  {horarios.map((horario) => (
                    <OptionRow
                      key={horario.id}
                      active={(selectedHorario?.id || horarioId) === horario.id}
                      title={`${horario.fecha} ${horario.horaInicio || ""}`}
                      subtitle={`${horario.horaFin || "sin fin"} / cupos ${horario.cupos}`}
                      onPress={() => setHorarioId(horario.id)}
                    />
                  ))}

                  {horarios.length === 0 && <Notice type="bad" text="No hay horarios con cupos disponibles." />}

                  <Text style={styles.label}>Cantidad</Text>
                  <View style={styles.qtyRow}>
                    <Pressable style={styles.qtyButton} onPress={() => setCantidad(String(Math.max(1, Number(cantidad || 1) - 1)))}>
                      <Text style={styles.qtyText}>-</Text>
                    </Pressable>
                    <TextInput
                      value={cantidad}
                      onChangeText={(value) => setCantidad(value.replace(/\D/g, ""))}
                      keyboardType="number-pad"
                      style={[styles.input, styles.qtyInput]}
                    />
                    <Pressable style={styles.qtyButton} onPress={() => setCantidad(String(Number(cantidad || 0) + 1))}>
                      <Text style={styles.qtyText}>+</Text>
                    </Pressable>
                  </View>

                  <CustomerForm value={customer} onChange={setCustomer} />

                  <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>Total estimado</Text>
                    <Text style={styles.totalPrice}>${money(total)}</Text>
                  </View>

                  {error ? <Notice type="bad" text={error} /> : null}
                  <PrimaryButton label={saving ? "Reservando..." : "Confirmar reserva"} disabled={saving || !horarios.length} onPress={reservar} />
                </>
              ) : !factura && !paymentStarted ? (
                <ReservationCreatedPanel
                  reserva={reserva}
                  total={reservationTotal(reserva, total)}
                  onConfirm={() => setPaymentStarted(true)}
                />
              ) : !factura ? (
                <PaymentGateway
                  reserva={reserva}
                  total={reservationTotal(reserva, total)}
                  customer={customer}
                  onCustomerChange={setCustomer}
                  payment={payment}
                  onPaymentChange={setPayment}
                  error={paymentError || error}
                  paying={paying}
                  onPay={pagar}
                />
              ) : (
                <>
                  <Receipt factura={factura} reserva={reserva} />
                  <PrimaryButton
                    label="Crear otra reserva"
                    onPress={() => {
                      setReserva(null);
                      setFactura(null);
                      setPaymentStarted(false);
                      setPayment(DEFAULT_PAYMENT);
                      setPaymentError("");
                      load();
                    }}
                  />
                </>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ReservationCreatedPanel({ reserva, total, onConfirm }) {
  return (
    <View style={styles.reservationCreatedPanel}>
      <Notice type="good" text={`Reserva creada correctamente. Codigo: ${reservationCode(reserva)}`} />
      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Total estimado</Text>
        <Text style={styles.totalPrice}>${money(total)}</Text>
      </View>
      <PrimaryButton label="Confirmar pago" onPress={onConfirm} />
    </View>
  );
}

function CustomerForm({ value, onChange, title = "Datos del cliente", helper }) {
  const update = (key, next) => onChange({ ...value, [key]: next });
  return (
    <View style={styles.formBlock}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {helper ? <Text style={styles.smallMuted}>{helper}</Text> : null}
      <LabeledInput label="Nombres" value={value.nombres} onChangeText={(v) => update("nombres", v)} />
      <LabeledInput label="Apellidos" value={value.apellidos} onChangeText={(v) => update("apellidos", v)} />
      <LabeledInput label="Correo" value={value.correo} keyboardType="email-address" onChangeText={(v) => update("correo", v)} />
      <LabeledInput label="Telefono" value={value.telefono} keyboardType="phone-pad" onChangeText={(v) => update("telefono", v)} />
    </View>
  );
}

function PaymentGateway({
  reserva,
  total,
  customer,
  onCustomerChange,
  payment,
  onPaymentChange,
  error,
  paying,
  onPay
}) {
  const updatePayment = (key, value) => {
    let next = value;
    if (key === "cardNumber") next = formatCardNumber(value);
    if (key === "expiry") next = formatExpiry(value);
    if (key === "cvv") next = String(value || "").replace(/\D/g, "").slice(0, 4);
    onPaymentChange({ ...payment, [key]: next });
  };

  return (
    <View style={styles.paymentPanel}>
      <Text style={styles.eyebrow}>Pago seguro</Text>
      <Text style={styles.sectionTitle}>Confirma tu pago</Text>
      <Text style={styles.detailText}>
        Tu reserva ya fue creada. Al confirmar el pago se emitira y guardara la factura con tus datos.
      </Text>

      <View style={styles.paymentSummary}>
        <View style={styles.paymentSummaryCell}>
          <Text style={styles.invoiceLabel}>Reserva</Text>
          <Text style={styles.receiptValue}>{reservationCode(reserva)}</Text>
        </View>
        <View style={styles.paymentSummaryCell}>
          <Text style={styles.invoiceLabel}>Total</Text>
          <Text style={styles.receiptValue}>${money(total)}</Text>
        </View>
      </View>

      <View style={styles.cardPreview}>
        <Text style={styles.cardPreviewLabel}>Tarjeta</Text>
        <Text style={styles.cardNumber}>{maskCard(payment.cardNumber)}</Text>
        <View style={styles.cardPreviewFooter}>
          <Text style={styles.cardName}>{payment.cardName || "Nombre del titular"}</Text>
          <Text style={styles.cardName}>{payment.expiry || "MM/AA"}</Text>
        </View>
      </View>

      <LabeledInput
        label="Nombre en la tarjeta"
        value={payment.cardName}
        onChangeText={(value) => updatePayment("cardName", value)}
      />
      <LabeledInput
        label="Numero de tarjeta"
        value={payment.cardNumber}
        keyboardType="number-pad"
        onChangeText={(value) => updatePayment("cardNumber", value)}
      />
      <View style={styles.twoCols}>
        <LabeledInput
          label="Vencimiento"
          value={payment.expiry}
          keyboardType="number-pad"
          onChangeText={(value) => updatePayment("expiry", value)}
          helper="MM/AA"
          style={styles.flexField}
        />
        <LabeledInput
          label="CVV"
          value={payment.cvv}
          keyboardType="number-pad"
          secureTextEntry
          onChangeText={(value) => updatePayment("cvv", value)}
          style={styles.flexField}
        />
      </View>

      <CustomerForm
        title="Datos para facturacion"
        helper="Estos datos quedaran asociados a la factura emitida."
        value={customer}
        onChange={onCustomerChange}
      />

      {error ? <Notice type="bad" text={error} /> : null}
      <PrimaryButton label={paying ? "Procesando pago..." : "Pagar y emitir factura"} disabled={paying} onPress={onPay} />
    </View>
  );
}

function AdminScreen({ user, onLogin, onCreated }) {
  const [activeKey, setActiveKey] = useState("atracciones");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [lookupCache, setLookupCache] = useState({});
  const [lookupsLoading, setLookupsLoading] = useState(false);
  const [reasonModal, setReasonModal] = useState(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const isAdmin = hasRole(user, "ADMIN");
  const current = ADMIN_MODULES.find((item) => item.key === activeKey) || ADMIN_MODULES[0];
  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(term));
  }, [rows, search]);

  useEffect(() => {
    if (isAdmin) loadRows();
  }, [activeKey, isAdmin]);

  if (!user?.token || !isAdmin) {
    return (
      <View style={styles.content}>
        <View style={styles.panel}>
          <Text style={styles.detailTitle}>Panel administrativo</Text>
          <Text style={styles.detailText}>Ingresa con una cuenta autorizada para gestionar el catalogo.</Text>
          <PrimaryButton label="Ingresar como admin" onPress={onLogin} />
        </View>
      </View>
    );
  }

  async function loadRows() {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      if (current.specialLoad === "byUsuario") {
        const users = await adminList("usuarios", user.token);
        const settled = await Promise.allSettled(users.map((item) => adminListUsuarioRoles(item.id, user.token)));
        const combined = settled.flatMap((item) => (item.status === "fulfilled" ? item.value : []));
        setRows(combined);
        if (!combined.length) setError("No hay roles asignados.");
      } else {
        setRows(await adminList(current.resource, user.token));
      }
    } catch (err) {
      setRows([]);
      setError(readableError(err, "No se pudo cargar la informacion."));
    } finally {
      setLoading(false);
    }
  }

  function selectModule(key) {
    setActiveKey(key);
    setSearch("");
    setError("");
    setNotice("");
    closeModal();
  }

  async function loadLookups(module = current) {
    const needed = module.form
      .filter((field) => field.type === "relselect" && field.lookupKey)
      .map((field) => field.lookupKey);
    const missing = needed.filter((key) => !lookupCache[key]);
    if (!missing.length) return;

    setLookupsLoading(true);
    const next = { ...lookupCache };
    const settled = await Promise.allSettled(
      missing.map(async (key) => {
        const cfg = LOOKUP_CONFIG[key];
        if (!cfg) return { key, options: [] };
        const data = await adminList(cfg.resource, user.token);
        return {
          key,
          options: data.map((row) => ({
            value: row[cfg.valueField],
            label: cfg.labelFn(row)
          }))
        };
      })
    );
    settled.forEach((item) => {
      if (item.status === "fulfilled") next[item.value.key] = item.value.options;
    });
    setLookupCache(next);
    setLookupsLoading(false);
  }

  async function openCreate() {
    const nextForm = {};
    current.form.forEach((field) => {
      nextForm[field.name] = "";
    });
    if (current.key === "reservas") {
      nextForm.valorIva = "0.00";
      nextForm.total = "0.00";
    }
    setEditing(null);
    setForm(nextForm);
    setFormError("");
    setFieldErrors({});
    setModalVisible(true);
    await loadLookups();
  }

  async function openEdit(row) {
    const nextForm = {};
    current.form.forEach((field) => {
      nextForm[field.name] = row[field.name] == null ? "" : String(row[field.name]);
    });
    setEditing(row);
    setForm(nextForm);
    setFormError("");
    setFieldErrors({});
    setModalVisible(true);
    await loadLookups();
  }

  function closeModal() {
    setModalVisible(false);
    setEditing(null);
    setForm({});
    setFieldErrors({});
    setFormError("");
  }

  function updateField(name, value) {
    const next = { ...form, [name]: value };
    if (current.key === "reservas" && name === "subtotal") {
      const subtotal = Number(value || 0);
      const iva = Math.round(subtotal * 0.15 * 100) / 100;
      next.valorIva = iva.toFixed(2);
      next.total = (Math.round((subtotal + iva) * 100) / 100).toFixed(2);
    }
    if (name === "numeroIdentificacion" || name === "telefono") {
      next[name] = String(value || "").replace(/\D/g, "");
    }
    setForm(next);
    if (fieldErrors[name]) setFieldErrors({ ...fieldErrors, [name]: "" });
  }

  function validateForm() {
    const errors = {};
    current.form.forEach((field) => {
      const raw = form[field.name];
      const empty = raw === null || raw === undefined || String(raw).trim() === "";
      if (field.required && empty) {
        errors[field.name] = "Campo obligatorio.";
        return;
      }
      if (empty) return;
      if (field.type === "number" && Number.isNaN(Number(raw))) errors[field.name] = "Debe ser numerico.";
      if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(raw))) errors[field.name] = "Correo invalido.";
      if (field.type === "url" && !/^https?:\/\/.+/.test(String(raw))) errors[field.name] = "URL invalida.";
      if (field.type === "password" && String(raw).length < 6) errors[field.name] = "Minimo 6 caracteres.";
    });

    const start = normalizeTime(form.horaInicio);
    const end = normalizeTime(form.horaFin);
    if (start && end && start >= end) errors.horaFin = "La hora fin debe ser posterior.";

    if (current.key === "tickets") {
      const cap = Number(form.capacidadMaxima);
      const cupos = Number(form.cuposDisponibles);
      if (!Number.isNaN(cap) && !Number.isNaN(cupos) && cupos > cap) {
        errors.cuposDisponibles = "Los cupos no pueden superar la capacidad.";
      }
    }
    if (current.key === "resenias") {
      const rating = Number(form.rating);
      if (rating < 1 || rating > 5) errors.rating = "Debe estar entre 1 y 5.";
    }

    return errors;
  }

  async function saveRow() {
    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setFormError("Revisa los campos marcados.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const body = normalizeFormValues(current, form, editing);
      if (editing) {
        await adminUpdate(current.resource, rowKey(editing), body, user.token);
        setNotice(`${current.single} actualizado correctamente.`);
      } else {
        await adminCreate(current.resource, body, user.token);
        setNotice(`${current.single} creado correctamente.`);
      }
      setLookupCache({});
      closeModal();
      await loadRows();
    } catch (err) {
      setFormError(readableError(err, "No se pudo guardar."));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete(row) {
    Alert.alert(
      "Eliminar registro",
      "Esta accion eliminara o inactivara el registro seleccionado.",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Eliminar", style: "destructive", onPress: () => executeDelete(row) }
      ]
    );
  }

  async function executeDelete(row) {
    setLoading(true);
    setError("");
    try {
      const key = current.specialLoad === "byUsuario" ? `${row.usuarioId}/${row.rolId}` : rowKey(row);
      await adminRemove(current.resource, key, user.token);
      setNotice("Registro eliminado correctamente.");
      await loadRows();
    } catch (err) {
      setError(readableError(err, "No se pudo eliminar el registro."));
    } finally {
      setLoading(false);
    }
  }

  function openReason(row, type) {
    setReasonModal({ row, type });
    setReason("");
    setReasonError("");
    setFormError("");
  }

  async function sendReason() {
    if (!reason.trim()) {
      setReasonError("El motivo es obligatorio.");
      return;
    }
    if (reason.trim().length < 10) {
      setReasonError("Escribe al menos 10 caracteres.");
      return;
    }
    setSaving(true);
    try {
      const action = reasonModal.type === "cancel" ? "cancelar" : "inhabilitar";
      await adminPatch(current.resource, rowKey(reasonModal.row), action, { motivo: reason }, user.token);
      setReasonModal(null);
      setNotice("Accion realizada correctamente.");
      await loadRows();
    } catch (err) {
      setReasonError(readableError(err, "No se pudo completar la accion."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadRows} />}
      >
        <View style={styles.panel}>
          <Text style={styles.eyebrow}>Panel de administracion</Text>
          <Text style={styles.detailTitle}>{current.label}</Text>
          <Text style={styles.detailText}>{current.help}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.moduleScroller}>
          {ADMIN_MODULES.map((module) => (
            <Pressable
              key={module.key}
              style={[styles.moduleChip, activeKey === module.key && styles.moduleChipActive]}
              onPress={() => selectModule(module.key)}
            >
              <Text style={[styles.moduleText, activeKey === module.key && styles.moduleTextActive]}>{module.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <>
            <View style={styles.adminToolbar}>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Buscar en la tabla..."
                placeholderTextColor={colors.muted}
                style={[styles.input, styles.adminSearch]}
              />
              <Pressable style={styles.smallButton} onPress={loadRows}>
                <Text style={styles.smallButtonText}>Actualizar</Text>
              </Pressable>
            </View>

            <View style={styles.statsRow}>
              <AdminStat label="Registros" value={rows.length} />
              <AdminStat label="Filtrados" value={filteredRows.length} />
            </View>

            {error ? <Notice type="bad" text={error} /> : null}
            {notice ? <Notice type="good" text={notice} /> : null}

            {current.canCreate && (
              <PrimaryButton label={`Nuevo ${current.single}`} onPress={openCreate} />
            )}

            {loading && !rows.length ? <ActivityIndicator color={colors.terracotta} style={styles.loader} /> : null}

            {filteredRows.map((row) => (
              <AdminRowCard
                key={String(rowKey(row))}
                module={current}
                row={row}
                onEdit={current.canEdit ? () => openEdit(row) : null}
                onDelete={current.canDelete || current.specialLoad ? () => confirmDelete(row) : null}
                onCancel={current.cancel ? () => openReason(row, "cancel") : null}
                onDisable={current.inhabilitar ? () => openReason(row, "disable") : null}
              />
            ))}

            {!loading && !filteredRows.length ? <Text style={styles.emptyText}>No hay datos para mostrar.</Text> : null}
        </>
      </ScrollView>

      <AdminFormModal
        visible={modalVisible}
        module={current}
        editing={editing}
        form={form}
        fieldErrors={fieldErrors}
        formError={formError}
        lookupCache={lookupCache}
        lookupsLoading={lookupsLoading}
        saving={saving}
        onChange={updateField}
        onClose={closeModal}
        onSave={saveRow}
      />

      <ReasonModal
        visible={!!reasonModal}
        type={reasonModal?.type}
        value={reason}
        error={reasonError}
        saving={saving}
        onChange={setReason}
        onClose={() => setReasonModal(null)}
        onSave={sendReason}
      />
    </KeyboardAvoidingView>
  );
}

function AdminStat({ label, value }) {
  return (
    <View style={styles.adminStat}>
      <Text style={styles.adminStatValue}>{value}</Text>
      <Text style={styles.smallMuted}>{label}</Text>
    </View>
  );
}

function AdminRowCard({ module, row, onEdit, onDelete, onCancel, onDisable }) {
  return (
    <View style={styles.adminCard}>
      <View style={styles.adminCardHead}>
        <Text style={styles.adminCardTitle}>{formatValue(row.nombre || row.titulo || row.codigo || row.numero || row.login || row.descripcion || row.id)}</Text>
        <Text selectable style={styles.adminId}>#{short(rowKey(row))}</Text>
      </View>
      {module.table.map((field) => (
        <View style={styles.adminLine} key={field}>
          <Text style={styles.adminLineLabel}>{labelOf(field)}</Text>
          <Text selectable style={styles.adminLineValue}>{formatValue(row[field])}</Text>
        </View>
      ))}
      <View style={styles.adminActions}>
        {onEdit ? <ActionButton label="Editar" onPress={onEdit} /> : null}
        {onCancel ? <ActionButton label="Cancelar" tone="warn" onPress={onCancel} /> : null}
        {onDisable ? <ActionButton label="Inhabilitar" tone="warn" onPress={onDisable} /> : null}
        {onDelete ? <ActionButton label="Eliminar" tone="danger" onPress={onDelete} /> : null}
      </View>
    </View>
  );
}

function AdminFormModal({
  visible,
  module,
  editing,
  form,
  fieldErrors,
  formError,
  lookupCache,
  lookupsLoading,
  saving,
  onChange,
  onClose,
  onSave
}) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
            <View style={styles.modalHeader}>
              <Text style={styles.detailTitle}>{editing ? `Editar ${module.single}` : `Nuevo ${module.single}`}</Text>
              <Pressable style={styles.roundClose} onPress={onClose}>
                <Text style={styles.roundCloseText}>x</Text>
              </Pressable>
            </View>

            {lookupsLoading ? <ActivityIndicator color={colors.terracotta} /> : null}

            {module.form.map((field) => (
              <AdminField
                key={field.name}
                field={field}
                value={form[field.name]}
                error={fieldErrors[field.name]}
                options={lookupCache[field.lookupKey] || []}
                onChange={(value) => onChange(field.name, value)}
              />
            ))}

            {formError ? <Notice type="bad" text={formError} /> : null}
            <View style={styles.modalActions}>
              <ActionButton label="Cancelar" onPress={onClose} />
              <ActionButton label={saving ? "Guardando..." : "Guardar"} tone="primary" disabled={saving} onPress={onSave} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function AdminField({ field, value, error, options, onChange }) {
  if (field.type === "select") {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{field.label}{field.required ? " *" : ""}</Text>
        <View style={styles.optionWrap}>
          {(field.options || []).map((option) => (
            <Pressable
              key={option}
              style={[styles.choiceChip, value === option && styles.choiceChipActive]}
              onPress={() => onChange(option)}
            >
              <Text style={[styles.choiceText, value === option && styles.choiceTextActive]}>{option}</Text>
            </Pressable>
          ))}
        </View>
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      </View>
    );
  }

  if (field.type === "relselect") {
    return (
      <View style={styles.field}>
        <Text style={styles.label}>{field.label}{field.required ? " *" : ""}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.relScroller}>
          {options.map((option) => (
            <Pressable
              key={String(option.value)}
              style={[styles.choiceChip, String(value) === String(option.value) && styles.choiceChipActive]}
              onPress={() => onChange(option.value)}
            >
              <Text style={[styles.choiceText, String(value) === String(option.value) && styles.choiceTextActive]} numberOfLines={2}>
                {option.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        {!options.length ? <Text style={styles.helper}>No hay opciones cargadas.</Text> : null}
        {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      </View>
    );
  }

  const keyboardType =
    field.type === "number" ? "decimal-pad" :
    field.type === "email" ? "email-address" :
    field.type === "tel" ? "phone-pad" :
    "default";

  return (
    <LabeledInput
      label={`${field.label}${field.required ? " *" : ""}`}
      value={value == null ? "" : String(value)}
      onChangeText={onChange}
      helper={error || field.helper}
      secureTextEntry={field.type === "password"}
      keyboardType={keyboardType}
      multiline={field.type === "textarea"}
      editable={!field.readonly}
      style={field.type === "textarea" ? styles.textarea : null}
      helperStyle={error ? styles.fieldError : null}
    />
  );
}

function ReasonModal({ visible, type, value, error, saving, onChange, onClose, onSave }) {
  const title = type === "cancel" ? "Cancelar reserva" : "Inhabilitar factura";
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={styles.modalHeader}>
            <Text style={styles.detailTitle}>{title}</Text>
            <Pressable style={styles.roundClose} onPress={onClose}>
              <Text style={styles.roundCloseText}>x</Text>
            </Pressable>
          </View>
          <LabeledInput label="Motivo *" value={value} multiline onChangeText={onChange} style={styles.textarea} />
          {error ? <Notice type="bad" text={error} /> : null}
          <View style={styles.modalActions}>
            <ActionButton label="Cancelar" onPress={onClose} />
            <ActionButton label={saving ? "Procesando..." : "Confirmar"} tone="primary" disabled={saving} onPress={onSave} />
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function LoginScreen({ onBack, onLogged }) {
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const user = await login(userName.trim(), password);
      onLogged(user);
    } catch (err) {
      setError(err.message || "No se pudo iniciar sesion.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Text style={styles.backText}>Volver</Text>
        </Pressable>
        <View style={styles.panel}>
          <Text style={styles.eyebrow}>Atracciones</Text>
          <Text style={styles.detailTitle}>Ingresa para reservar</Text>
          <Text style={styles.detailText}>Accede a tu cuenta para administrar o reservar experiencias.</Text>

          <LabeledInput label="Usuario" value={userName} autoCapitalize="none" onChangeText={setUserName} />
          <LabeledInput label="Contrasena" value={password} secureTextEntry onChangeText={setPassword} />
          {error ? <Notice type="bad" text={error} /> : null}
          <PrimaryButton label={loading ? "Ingresando..." : "Ingresar"} disabled={loading} onPress={submit} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function OptionRow({ active, title, subtitle, onPress }) {
  return (
    <Pressable style={[styles.optionRow, active && styles.optionActive]} onPress={onPress}>
      <View>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.smallMuted}>{subtitle}</Text>
      </View>
      <View style={[styles.radio, active && styles.radioActive]} />
    </Pressable>
  );
}

function LabeledInput({ label, helper, helperStyle, style, ...props }) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, props.multiline && styles.textarea]}
        {...props}
      />
      {helper ? <Text style={[styles.helper, helperStyle]}>{helper}</Text> : null}
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled }) {
  return (
    <Pressable style={[styles.primaryButton, disabled && styles.disabled]} onPress={disabled ? undefined : onPress}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

function ActionButton({ label, onPress, tone, disabled }) {
  return (
    <Pressable
      style={[
        styles.actionButton,
        tone === "primary" && styles.actionPrimary,
        tone === "danger" && styles.actionDanger,
        tone === "warn" && styles.actionWarn,
        disabled && styles.disabled
      ]}
      onPress={disabled ? undefined : onPress}
    >
      <Text
        style={[
          styles.actionText,
          (tone === "primary" || tone === "danger" || tone === "warn") && styles.actionTextStrong
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Notice({ text, type }) {
  const good = type === "good";
  return (
    <View style={[styles.notice, good ? styles.noticeGood : styles.noticeBad]}>
      <Text style={[styles.noticeText, good ? styles.goodText : styles.badText]}>{text}</Text>
    </View>
  );
}

function Receipt({ factura, reserva }) {
  return (
    <View style={styles.receipt}>
      <Text style={styles.receiptTitle}>Pago confirmado</Text>
      <Text style={styles.smallMuted}>Factura emitida y guardada en facturacion.</Text>
      <View style={styles.invoiceNumber}>
        <Text style={styles.invoiceLabel}>Numero de factura</Text>
        <Text style={styles.invoiceValue}>{factura.fac_numero || factura.numero || "Generada"}</Text>
      </View>
      <View style={styles.receiptGrid}>
        <View style={styles.receiptCell}>
          <Text style={styles.invoiceLabel}>Reserva</Text>
          <Text style={styles.receiptValue}>{factura.rev_codigo || reserva?.rev_codigo || "OK"}</Text>
        </View>
        <View style={styles.receiptCell}>
          <Text style={styles.invoiceLabel}>Total</Text>
          <Text style={styles.receiptValue}>${money(factura.total || reserva?.rev_total)}</Text>
        </View>
      </View>
    </View>
  );
}

function readableError(error, fallback) {
  if (!error) return fallback;
  const message = String(error.message || "");
  if (message.toLowerCase().includes("dateonly") || message.includes("$.fecha")) {
    return "La fecha no tiene un formato valido. Usa dia/mes/anio, por ejemplo 30/06/2026.";
  }
  if (error.status === 400) {
    const validation = error.payload?.errors || error.payload?.validationErrors;
    if (validation) return Object.values(validation).flat().join(" ");
    return message || "Los datos no son validos.";
  }
  if (error.status === 401 || error.status === 403) return "No tienes permisos para esta accion.";
  if (error.status === 404) return "El registro ya no existe o la ruta no esta disponible.";
  if (error.status === 409) return "Ya existe un registro con esos datos o tiene informacion relacionada.";
  if (error.status >= 500) return "El servidor tuvo un problema. Intenta nuevamente.";
  return message || fallback;
}

function reservationErrorMessage(error) {
  const text = String(error?.message || "").toLowerCase();
  if (
    error?.status === 409 ||
    text.includes("cupo") ||
    text.includes("disponible") ||
    text.includes("agotado")
  ) {
    return "Lo sentimos, ya no hay cupos disponibles para esta experiencia. Elige otro horario o actualiza la disponibilidad.";
  }
  return error?.message || "No se pudo completar la reserva.";
}

function validatePayment(payment, customer) {
  const digits = String(payment.cardNumber || "").replace(/\D/g, "");
  if (!payment.cardName?.trim()) return "Escribe el nombre que aparece en la tarjeta.";
  if (digits.length < 12) return "Ingresa un numero de tarjeta valido.";
  if (!/^\d{2}\/\d{2}$/.test(String(payment.expiry || ""))) return "Ingresa el vencimiento en formato MM/AA.";
  if (String(payment.cvv || "").replace(/\D/g, "").length < 3) return "Ingresa el CVV de la tarjeta.";
  if (!customer.nombres?.trim() || !customer.apellidos?.trim()) return "Completa nombre y apellido para facturacion.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customer.correo || ""))) return "Ingresa un correo valido para la factura.";
  if (String(customer.telefono || "").replace(/\D/g, "").length < 7) return "Ingresa un telefono valido para facturacion.";
  return "";
}

function formatCardNumber(value) {
  return String(value || "")
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiry(value) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function maskCard(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "#### #### #### ####";
  const last = digits.slice(-4).padStart(4, "#");
  return `#### #### #### ${last}`;
}

function reservationCode(reserva) {
  return reserva?.rev_codigo || reserva?.codigo || reserva?.rev_guid || reserva?.guid || "Reserva";
}

function reservationTotal(reserva, fallback) {
  return Number(reserva?.rev_total ?? reserva?.total ?? reserva?.montoTotal ?? fallback ?? 0);
}

function normalizeTime(value) {
  if (!value) return "";
  return /^\d{2}:\d{2}$/.test(value) ? `${value}:00` : value;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.sand
  },
  flex: {
    flex: 1
  },
  header: {
    backgroundColor: colors.paper,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  logoMark: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 3,
    borderColor: colors.terracotta
  },
  brandText: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900"
  },
  headerRight: {
    position: "absolute",
    top: 8,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    maxWidth: "58%"
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.terracotta,
    alignItems: "center",
    justifyContent: "center"
  },
  avatarText: {
    color: "white",
    fontWeight: "900"
  },
  userName: {
    color: colors.ink,
    maxWidth: 90,
    fontWeight: "700"
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "white"
  },
  outlineText: {
    color: colors.ink,
    fontWeight: "800"
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14
  },
  tab: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "white"
  },
  tabActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  tabText: {
    color: colors.ink,
    fontWeight: "800"
  },
  tabTextActive: {
    color: "white"
  },
  screen: {
    flex: 1
  },
  content: {
    padding: 16,
    paddingBottom: 42
  },
  heroBand: {
    backgroundColor: colors.ink,
    borderRadius: 8,
    padding: 24,
    marginBottom: 16
  },
  eyebrow: {
    color: colors.terracotta,
    textTransform: "uppercase",
    letterSpacing: 1.6,
    fontSize: 11,
    fontWeight: "900"
  },
  heroTitle: {
    color: "white",
    fontSize: 34,
    fontWeight: "900",
    lineHeight: 38,
    marginTop: 8
  },
  heroText: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 15,
    marginTop: 8
  },
  input: {
    borderWidth: 1.4,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: "white",
    color: colors.ink,
    fontSize: 15
  },
  textarea: {
    minHeight: 86,
    textAlignVertical: "top"
  },
  loader: {
    padding: 24
  },
  card: {
    backgroundColor: "white",
    borderRadius: 8,
    marginTop: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow
  },
  cardImage: {
    height: 180,
    width: "100%",
    backgroundColor: colors.sandDark
  },
  cardBody: {
    padding: 16
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "#f7d8c2",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  pillText: {
    color: colors.terracottaDark,
    fontSize: 12,
    fontWeight: "900"
  },
  cardTitle: {
    color: colors.ink,
    fontSize: 23,
    fontWeight: "900",
    marginTop: 10
  },
  cardText: {
    color: colors.muted,
    lineHeight: 22,
    marginTop: 6
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14
  },
  price: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900"
  },
  smallMuted: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18
  },
  emptyText: {
    color: colors.muted,
    textAlign: "center",
    marginTop: 40
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10
  },
  backButton: {
    alignSelf: "flex-start",
    backgroundColor: "white",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 14
  },
  backText: {
    color: colors.ink,
    fontWeight: "800"
  },
  detailImage: {
    width: "100%",
    height: 330,
    borderRadius: 8,
    backgroundColor: colors.sandDark,
    marginBottom: 16
  },
  panel: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 18,
    ...shadow
  },
  detailTitle: {
    color: colors.ink,
    fontSize: 31,
    fontWeight: "900",
    lineHeight: 35,
    marginTop: 8
  },
  guidText: {
    color: colors.terracotta,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 18,
    marginTop: 8
  },
  detailText: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 8
  },
  metaRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    marginBottom: 18,
    flexWrap: "wrap"
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 19,
    fontWeight: "900",
    marginTop: 16,
    marginBottom: 10
  },
  label: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 10,
    marginBottom: 6
  },
  inlineBox: {
    backgroundColor: colors.sand,
    borderRadius: 8,
    padding: 14,
    gap: 12
  },
  optionRow: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 13,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.paper
  },
  optionActive: {
    borderColor: colors.terracotta,
    backgroundColor: "#fff6ef"
  },
  optionTitle: {
    color: colors.ink,
    fontWeight: "900"
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.border
  },
  radioActive: {
    borderColor: colors.terracotta,
    backgroundColor: colors.terracotta
  },
  qtyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  qtyButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center"
  },
  qtyText: {
    color: "white",
    fontSize: 24,
    fontWeight: "900"
  },
  qtyInput: {
    flex: 1,
    textAlign: "center",
    fontWeight: "900"
  },
  formBlock: {
    marginTop: 8
  },
  field: {
    marginBottom: 10
  },
  helper: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 4
  },
  totalBox: {
    marginTop: 12,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: colors.sand,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  totalLabel: {
    color: colors.ink,
    fontSize: 15
  },
  totalPrice: {
    color: colors.ink,
    fontWeight: "900",
    fontSize: 26
  },
  reservationCreatedPanel: {
    marginTop: 4
  },
  primaryButton: {
    backgroundColor: colors.ink,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 8
  },
  primaryText: {
    color: "white",
    fontWeight: "900",
    fontSize: 15
  },
  disabled: {
    opacity: 0.55
  },
  notice: {
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    marginBottom: 8,
    borderWidth: 1
  },
  noticeGood: {
    backgroundColor: "#e8f5ed",
    borderColor: "#c8e8d4"
  },
  noticeBad: {
    backgroundColor: "#fdebea",
    borderColor: "#f4c5c2"
  },
  noticeText: {
    fontWeight: "700",
    lineHeight: 20
  },
  goodText: {
    color: colors.good
  },
  badText: {
    color: colors.bad
  },
  paymentPanel: {
    backgroundColor: colors.paper,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 14
  },
  paymentSummary: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    marginBottom: 12
  },
  paymentSummaryCell: {
    flex: 1,
    backgroundColor: colors.sand,
    borderRadius: 8,
    padding: 12
  },
  cardPreview: {
    backgroundColor: colors.ink,
    borderRadius: 8,
    padding: 16,
    marginVertical: 12
  },
  cardPreviewLabel: {
    color: colors.sandDark,
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 12
  },
  cardNumber: {
    color: "white",
    fontSize: 20,
    fontWeight: "900",
    letterSpacing: 0
  },
  cardPreviewFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 18
  },
  cardName: {
    color: colors.sandDark,
    fontWeight: "800"
  },
  receipt: {
    backgroundColor: "#fff9dd",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dfcc8a",
    padding: 14,
    marginVertical: 12
  },
  receiptTitle: {
    color: colors.good,
    fontWeight: "900",
    fontSize: 22
  },
  invoiceNumber: {
    borderStyle: "dashed",
    borderWidth: 1,
    borderColor: "#cdbb86",
    borderRadius: 8,
    padding: 12,
    marginTop: 12
  },
  invoiceLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase",
    letterSpacing: 1
  },
  invoiceValue: {
    color: colors.terracottaDark,
    fontWeight: "900",
    marginTop: 4
  },
  receiptGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10
  },
  receiptCell: {
    flex: 1,
    backgroundColor: colors.paper,
    borderRadius: 8,
    padding: 10
  },
  receiptValue: {
    color: colors.ink,
    fontWeight: "900",
    marginTop: 4
  },
  optionWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12
  },
  choiceChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "white",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  choiceChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  choiceText: {
    color: colors.ink,
    fontWeight: "800"
  },
  choiceTextActive: {
    color: "white"
  },
  moduleScroller: {
    marginTop: 14,
    marginBottom: 12,
    paddingLeft: 16
  },
  moduleChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "white",
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: 8
  },
  moduleChipActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  moduleText: {
    color: colors.ink,
    fontWeight: "900"
  },
  moduleTextActive: {
    color: "white"
  },
  adminToolbar: {
    gap: 10,
    marginTop: 4
  },
  adminSearch: {
    marginBottom: 0
  },
  smallButton: {
    alignSelf: "flex-start",
    backgroundColor: colors.sandDark,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  smallButtonText: {
    color: colors.ink,
    fontWeight: "900"
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginVertical: 12
  },
  adminStat: {
    flex: 1,
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14
  },
  adminStatValue: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: "900"
  },
  adminCard: {
    backgroundColor: "white",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginTop: 12,
    ...shadow
  },
  adminCardHead: {
    marginBottom: 8
  },
  adminCardTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "900"
  },
  adminId: {
    color: colors.terracotta,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 3
  },
  adminLine: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 8
  },
  adminLineLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "900",
    textTransform: "uppercase"
  },
  adminLineValue: {
    color: colors.ink,
    fontWeight: "700",
    marginTop: 3
  },
  adminActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10
  },
  actionButton: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: "white",
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  actionPrimary: {
    backgroundColor: colors.ink,
    borderColor: colors.ink
  },
  actionDanger: {
    backgroundColor: colors.bad,
    borderColor: colors.bad
  },
  actionWarn: {
    backgroundColor: colors.terracotta,
    borderColor: colors.terracotta
  },
  actionText: {
    color: colors.ink,
    fontWeight: "900"
  },
  actionTextStrong: {
    color: "white"
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12
  },
  roundClose: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.sandDark,
    alignItems: "center",
    justifyContent: "center"
  },
  roundCloseText: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900"
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14
  },
  fieldError: {
    color: colors.bad,
    fontWeight: "800"
  },
  relScroller: {
    marginBottom: 2
  },
  twoCols: {
    flexDirection: "row",
    gap: 10
  },
  flexField: {
    flex: 1
  }
});
