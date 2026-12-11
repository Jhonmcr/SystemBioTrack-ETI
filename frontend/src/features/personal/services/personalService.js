// SUMMARY: Centraliza las operaciones HTTP del módulo de personal.

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
const API_V1_URL = `${API_BASE_URL}/api/v1`

async function getHttpError(response) {
  const text = await response.text()
  try {
    const body = JSON.parse(text)
    return new Error(typeof body.detail === 'string' ? body.detail : response.statusText)
  } catch {
    return new Error(text || response.statusText)
  }
}

async function request(path, options = {}) {
  const token = localStorage.getItem('sbt_token')
  const response = await fetch(`${API_V1_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  })
  if (!response.ok) throw await getHttpError(response)
  if (response.status === 204) return null
  return response.json()
}

export function listEmployees(soloActivos = false) {
  return request(`/empleados?solo_activos=${soloActivos}`)
}

export function createEmployee(payload) {
  return request('/empleados', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateEmployee(id, payload) {
  return request(`/empleados/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function listCargos() {
  return request('/cargos')
}

export function createCargo(nombre_cargo) {
  return request('/cargos', { method: 'POST', body: JSON.stringify({ nombre_cargo }) })
}

export function updateCargo(id, nombre_cargo) {
  return request(`/cargos/${id}`, { method: 'PATCH', body: JSON.stringify({ nombre_cargo }) })
}

export function listHorarios() {
  return request('/horarios')
}

export function createHorario(payload) {
  return request('/horarios', { method: 'POST', body: JSON.stringify(payload) })
}

export function updateHorario(id, payload) {
  return request(`/horarios/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export function syncEmployee(id) {
  return request(`/empleados/${id}/biometric-sync`, { method: 'POST' })
}

export function deleteBiometricPerson(id) {
  return request(`/empleados/${id}/biometric-person`, { method: 'DELETE' })
}

export function getBiometricDeviceInfo() {
  return request('/biometric/device-info')
}

export function listUsers() {
  return request('/users')
}

export function listRoles() {
  return request('/roles')
}

export function createUser(payload) {
  return request('/users', { method: 'POST', body: JSON.stringify(payload) })
}
