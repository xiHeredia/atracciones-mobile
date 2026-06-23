import { normalizeAdminBody, normalizeRows } from "./adminConfig";
import { request, unwrap } from "./api";

export async function adminList(resource, token) {
  const payload = await request(`/api/v1/${resource}`, { token });
  return normalizeRows(resource, asArray(unwrap(payload)));
}

export async function adminCreate(resource, body, token) {
  const payload = await request(`/api/v1/${resource}`, {
    method: "POST",
    body: normalizeAdminBody(resource, body),
    token
  });
  return unwrap(payload) || payload;
}

export async function adminUpdate(resource, id, body, token) {
  const payload = await request(`/api/v1/${resource}/${id}`, {
    method: "PUT",
    body: normalizeAdminBody(resource, body),
    token
  });
  return unwrap(payload) || payload;
}

export async function adminRemove(resource, id, token) {
  const payload = await request(`/api/v1/${resource}/${id}`, {
    method: "DELETE",
    token
  });
  return unwrap(payload) || payload;
}

export async function adminPatch(resource, id, action, body, token) {
  const payload = await request(`/api/v1/${resource}/${id}/${action}`, {
    method: "PATCH",
    body,
    token
  });
  return unwrap(payload) || payload;
}

export async function adminListUsuarioRoles(usuarioId, token) {
  const payload = await request(`/api/v1/usuarios-roles/usuario/${usuarioId}`, { token });
  return normalizeRows("usuarios-roles", asArray(unwrap(payload)));
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}
