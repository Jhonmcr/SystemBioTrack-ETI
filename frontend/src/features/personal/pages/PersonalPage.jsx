// SUMMARY: Gestiona empleados, cargos, horarios y sincronización ISAPI.

import { useEffect, useState } from 'react'
import {
  createCargo,
  createEmployee,
  createHorario,
  deleteBiometricPerson,
  getBiometricDeviceInfo,
  listCargos,
  listEmployees,
  listHorarios,
  syncEmployee,
  updateEmployee,
} from '../services/personalService'

const EMPTY_EMPLOYEE = {
  nombre: '',
  apellido: '',
  cedula: '',
  cargo_id: '',
  horario_id: '',
}

export default function PersonalPage() {
  const [section, setSection] = useState('empleados')
  const [employees, setEmployees] = useState([])
  const [cargos, setCargos] = useState([])
  const [horarios, setHorarios] = useState([])
  const [employeeForm, setEmployeeForm] = useState(EMPTY_EMPLOYEE)
  const [cargoName, setCargoName] = useState('')
  const [horarioForm, setHorarioForm] = useState({
    nombre_horario: '',
    hora_entrada_teorica: '07:00:00',
    hora_salida_teorica: '12:00:00',
    minutos_tolerancia: 15,
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState(null)

  useEffect(() => {
    let active = true

    Promise.all([listEmployees(false), listCargos(), listHorarios()])
      .then(([employeesData, cargosData, horariosData]) => {
        if (!active) return
        setEmployees(employeesData)
        setCargos(cargosData)
        setHorarios(horariosData)
        setLoading(false)
      })
      .catch((loadError) => {
        if (!active) return
        setError(loadError.message)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  function changeEmployee(field, value) {
    setEmployeeForm((current) => ({ ...current, [field]: value }))
  }

  async function submitEmployee(event) {
    event.preventEvent?.()
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const created = await createEmployee({
        ...employeeForm,
        cedula: employeeForm.cedula.trim(),
        cargo_id: Number(employeeForm.cargo_id),
        horario_id: Number(employeeForm.horario_id),
      })
      setEmployeeForm(EMPTY_EMPLOYEE)
      setMessage(`Empleado creado. ID biométrico: ${created.id_empleado_biometrico}`)
      await loadData()
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  async function toggleEmployee(employee) {
    setError('')
    setMessage('')
    try {
      await updateEmployee(employee.id, { activo: !employee.activo })
      setMessage(employee.activo ? 'Empleado dado de baja.' : 'Empleado reactivado.')
      await loadData()
    } catch (toggleError) {
      setError(toggleError.message)
    }
  }

  async function submitCargo(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await createCargo(cargoName)
      setCargoName('')
      setMessage('Cargo creado.')
      await loadData()
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  async function submitHorario(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await createHorario({
        ...horarioForm,
        minutos_tolerancia: Number(horarioForm.minutos_tolerancia),
      })
      setHorarioForm({
        nombre_horario: '',
        hora_entrada_teorica: '07:00:00',
        hora_salida_teorica: '12:00:00',
        minutos_tolerancia: 15,
      })
      setMessage('Horario creado.')
      await loadData()
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  async function sync(employee) {
    setError('')
    setMessage('')
    try {
      const result = await syncEmployee(employee.id)
      setMessage(`Sincronizado con HTTP ${result.http_status}.`)
    } catch (syncError) {
      setError(syncError.message)
    }
  }

  async function removeBiometric(employee) {
    if (!window.confirm(`¿Eliminar la persona ${employee.nombre} del biométrico?`)) return
    setError('')
    setMessage('')
    try {
      await deleteBiometricPerson(employee.id)
      setMessage('Persona eliminada del biométrico y marcada como inactiva.')
      await loadData()
    } catch (removeError) {
      setError(removeError.message)
    }
  }

  async function checkDevice() {
    setError('')
    setMessage('')
    try {
      const info = await getBiometricDeviceInfo()
      setDeviceInfo(info)
      setMessage('Diagnóstico biométrico completado.')
    } catch (deviceError) {
      setError(deviceError.message)
    }
  }

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [employeesData, cargosData, horariosData] = await Promise.all([
        listEmployees(false),
        listCargos(),
        listHorarios(),
      ])
      setEmployees(employeesData)
      setCargos(cargosData)
      setHorarios(horariosData)
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="personal-page">
      <header className="personal-header">
        <div>
          <h1>Personal y Horarios</h1>
          <p>Administración de empleados, cargos y turnos.</p>
        </div>
        <button type="button" onClick={checkDevice}>Diagnóstico biométrico</button>
      </header>

      {deviceInfo && (
        <section className="personal-device">
          <strong>Modelo:</strong> {deviceInfo.model || 'No disponible'} ·{' '}
          <strong>Serie:</strong> {deviceInfo.serial_number || 'No disponible'} ·{' '}
          <strong>Firmware:</strong> {deviceInfo.firmware_version || 'No disponible'}
        </section>
      )}

      {message && <p className="personal-message">{message}</p>}
      {error && <p className="personal-error">{error}</p>}

      <nav className="personal-tabs" aria-label="Secciones del módulo 2">
        <button type="button" className={section === 'empleados' ? 'active' : ''} onClick={() => setSection('empleados')}>Empleados</button>
        <button type="button" className={section === 'cargos' ? 'active' : ''} onClick={() => setSection('cargos')}>Cargos</button>
        <button type="button" className={section === 'horarios' ? 'active' : ''} onClick={() => setSection('horarios')}>Horarios</button>
      </nav>

      {loading && <p>Cargando datos...</p>}

      {section === 'empleados' && (
        <section className="personal-grid">
          <form className="personal-card" onSubmit={submitEmployee}>
            <h2>Nuevo empleado</h2>
            <label>Nombre<input value={employeeForm.nombre} onChange={(event) => changeEmployee('nombre', event.target.value)} required /></label>
            <label>Apellido<input value={employeeForm.apellido} onChange={(event) => changeEmployee('apellido', event.target.value)} required /></label>
            <label>Cédula<input inputMode="numeric" pattern="[0-9]+" value={employeeForm.cedula} onChange={(event) => changeEmployee('cedula', event.target.value)} required /></label>
            <label>Cargo<select value={employeeForm.cargo_id} onChange={(event) => changeEmployee('cargo_id', event.target.value)} required><option value="">Seleccione</option>{cargos.map((cargo) => <option key={cargo.id} value={cargo.id}>{cargo.nombre_cargo}</option>)}</select></label>
            <label>Horario<select value={employeeForm.horario_id} onChange={(event) => changeEmployee('horario_id', event.target.value)} required><option value="">Seleccione</option>{horarios.map((horario) => <option key={horario.id} value={horario.id}>{horario.nombre_horario}</option>)}</select></label>
            <button type="submit">Crear empleado</button>
          </form>

          <div className="personal-card personal-table-card">
            <h2>Empleados</h2>
            <div className="personal-table-wrapper">
              <table>
                <thead><tr><th>Empleado</th><th>Cédula</th><th>Cargo</th><th>Horario</th><th>ID biométrico</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {employees.map((employee) => (
                    <tr key={employee.id}>
                      <td>{employee.nombre} {employee.apellido}</td>
                      <td>{employee.cedula}</td>
                      <td>{employee.cargo.nombre_cargo}</td>
                      <td>{employee.horario.nombre_horario}</td>
                      <td>{employee.id_empleado_biometrico || '—'}</td>
                      <td>{employee.activo ? 'Activo' : 'Inactivo'}</td>
                      <td className="personal-actions"><button type="button" onClick={() => sync(employee)}>Sincronizar</button><button type="button" onClick={() => toggleEmployee(employee)}>{employee.activo ? 'Dar baja' : 'Reactivar'}</button><button type="button" className="danger" onClick={() => removeBiometric(employee)}>Eliminar terminal</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {section === 'cargos' && (
        <section className="personal-grid">
          <form className="personal-card" onSubmit={submitCargo}><h2>Nuevo cargo</h2><label>Nombre<select value={cargoName} onChange={(event) => setCargoName(event.target.value)} required><option value="">Seleccione</option><option>Administrativo</option><option>Docente</option></select></label><button type="submit">Crear cargo</button></form>
          <div className="personal-card"><h2>Cargos</h2><ul>{cargos.map((cargo) => <li key={cargo.id}>{cargo.nombre_cargo}</li>)}</ul></div>
        </section>
      )}

      {section === 'horarios' && (
        <section className="personal-grid">
          <form className="personal-card" onSubmit={submitHorario}>
            <h2>Nuevo horario</h2>
            <label>Nombre<input value={horarioForm.nombre_horario} onChange={(event) => setHorarioForm((current) => ({ ...current, nombre_horario: event.target.value }))} required /></label>
            <label>Entrada<input type="time" step="60" value={horarioForm.hora_entrada_teorica.slice(0, 5)} onChange={(event) => setHorarioForm((current) => ({ ...current, hora_entrada_teorica: `${event.target.value}:00` }))} required /></label>
            <label>Salida<input type="time" step="60" value={horarioForm.hora_salida_teorica.slice(0, 5)} onChange={(event) => setHorarioForm((current) => ({ ...current, hora_salida_teorica: `${event.target.value}:00` }))} required /></label>
            <label>Tolerancia (minutos)<input type="number" min="0" max="120" value={horarioForm.minutos_tolerancia} onChange={(event) => setHorarioForm((current) => ({ ...current, minutos_tolerancia: event.target.value }))} required /></label>
            <button type="submit">Crear horario</button>
          </form>
          <div className="personal-card"><h2>Horarios</h2><ul>{horarios.map((horario) => <li key={horario.id}>{horario.nombre_horario}: {horario.hora_entrada_teorica}–{horario.hora_salida_teorica}, tolerancia {horario.minutos_tolerancia} min</li>)}</ul></div>
        </section>
      )}
    </main>
  )
}
