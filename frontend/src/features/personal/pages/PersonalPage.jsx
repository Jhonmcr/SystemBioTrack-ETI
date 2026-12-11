// SUMMARY: Gestiona empleados, cargos, horarios y sincronización ISAPI.

import { useEffect, useState } from 'react'
import {
  createCargo,
  createEmployee,
  createHorario,
  createUser,
  deleteBiometricPerson,
  getBiometricDeviceInfo,
  listCargos,
  listEmployees,
  listHorarios,
  listRoles,
  listUsers,
  syncEmployee,
  updateCargo,
  updateEmployee,
  updateHorario,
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
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [userForm, setUserForm] = useState({ cedula: '', contrasena: '', rol_id: '' })

  useEffect(() => {
    let active = true

    Promise.all([listEmployees(false), listCargos(), listHorarios(), listUsers(), listRoles()])
      .then(([employeesData, cargosData, horariosData, usersData, rolesData]) => {
        if (!active) return
        setEmployees(employeesData)
        setCargos(cargosData)
        setHorarios(horariosData)
        setUsers(usersData)
        setRoles(rolesData)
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
      const [employeesData, cargosData, horariosData, usersData, rolesData] = await Promise.all([
        listEmployees(false),
        listCargos(),
        listHorarios(),
        listUsers(),
        listRoles(),
      ])
      setEmployees(employeesData)
      setCargos(cargosData)
      setHorarios(horariosData)
      setUsers(usersData)
      setRoles(rolesData)
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  async function submitUser(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      await createUser({
        cedula: userForm.cedula.trim(),
        contrasena: userForm.contrasena,
        rol_id: Number(userForm.rol_id),
      })
      setUserForm({ cedula: '', contrasena: '', rol_id: '' })
      setMessage('Usuario creado con la cédula indicada.')
      await loadData()
    } catch (submitError) {
      setError(submitError.message)
    }
  }

  async function editEmployee(employee) {
    const nombre = window.prompt('Nombre', employee.nombre)
    if (nombre === null) return
    const apellido = window.prompt('Apellido', employee.apellido)
    if (apellido === null) return
    const cargoId = window.prompt('ID del cargo', String(employee.cargo_id))
    if (cargoId === null) return
    const horarioId = window.prompt('ID del horario', String(employee.horario_id))
    if (horarioId === null) return

    setError('')
    setMessage('')
    try {
      await updateEmployee(employee.id, {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        cargo_id: Number(cargoId),
        horario_id: Number(horarioId),
      })
      setMessage('Empleado actualizado.')
      await loadData()
    } catch (editError) {
      setError(editError.message)
    }
  }

  async function editCargo(cargo) {
    const nombre = window.prompt('Nombre del cargo', cargo.nombre_cargo)
    if (nombre === null) return
    setError('')
    setMessage('')
    try {
      await updateCargo(cargo.id, nombre.trim())
      setMessage('Cargo actualizado.')
      await loadData()
    } catch (editError) {
      setError(editError.message)
    }
  }

  async function editHorario(horario) {
    const nombre = window.prompt('Nombre del horario', horario.nombre_horario)
    if (nombre === null) return
    const entrada = window.prompt('Hora de entrada (HH:MM)', horario.hora_entrada_teorica.slice(0, 5))
    if (entrada === null) return
    const salida = window.prompt('Hora de salida (HH:MM)', horario.hora_salida_teorica.slice(0, 5))
    if (salida === null) return
    const tolerancia = window.prompt('Tolerancia en minutos', String(horario.minutos_tolerancia))
    if (tolerancia === null) return

    setError('')
    setMessage('')
    try {
      await updateHorario(horario.id, {
        nombre_horario: nombre.trim(),
        hora_entrada_teorica: `${entrada}:00`,
        hora_salida_teorica: `${salida}:00`,
        minutos_tolerancia: Number(tolerancia),
      })
      setMessage('Horario actualizado.')
      await loadData()
    } catch (editError) {
      setError(editError.message)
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
        <button type="button" className={section === 'usuarios' ? 'active' : ''} onClick={() => setSection('usuarios')}>Usuarios</button>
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
                      <td className="personal-actions"><button type="button" onClick={() => sync(employee)}>Sincronizar</button><button type="button" onClick={() => toggleEmployee(employee)}>{employee.activo ? 'Dar baja' : 'Reactivar'}</button><button type="button" className="danger" onClick={() => removeBiometric(employee)}>Eliminar terminal</button><button type="button" onClick={() => editEmployee(employee)}>Editar</button></td>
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
          <div className="personal-card"><h2>Cargos</h2><ul>{cargos.map((cargo) => <li key={cargo.id}>{cargo.nombre_cargo} <button type="button" onClick={() => editCargo(cargo)}>Editar</button></li>)}</ul></div>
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
          <div className="personal-card"><h2>Horarios</h2><ul>{horarios.map((horario) => <li key={horario.id}>{horario.nombre_horario}: {horario.hora_entrada_teorica}–{horario.hora_salida_teorica}, tolerancia {horario.minutos_tolerancia} min <button type="button" onClick={() => editHorario(horario)}>Editar</button></li>)}</ul></div>
        </section>
      )}

      {section === 'usuarios' && (
        <section className="personal-grid">
          <form className="personal-card" onSubmit={submitUser}>
            <h2>Nuevo usuario</h2>
            <label>Cédula<input inputMode="numeric" pattern="[0-9]+" value={userForm.cedula} onChange={(event) => setUserForm((current) => ({ ...current, cedula: event.target.value }))} required /></label>
            <label>Contraseña<input type="password" minLength="4" value={userForm.contrasena} onChange={(event) => setUserForm((current) => ({ ...current, contrasena: event.target.value }))} required /></label>
            <label>Rol<select value={userForm.rol_id} onChange={(event) => setUserForm((current) => ({ ...current, rol_id: event.target.value }))} required><option value="">Seleccione</option>{roles.map((rol) => <option key={rol.id} value={rol.id}>{rol.nombre_rol}</option>)}</select></label>
            <button type="submit">Crear usuario</button>
          </form>

          <div className="personal-card personal-table-card">
            <h2>Usuarios</h2>
            <div className="personal-table-wrapper">
              <table>
                <thead><tr><th>Nombre</th><th>Cédula</th><th>Rol</th><th>Estado</th></tr></thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}><td>{user.nombre} {user.apellido}</td><td>{user.cedula}</td><td>{user.nombre_rol}</td><td>{user.activo ? 'Activo' : 'Inactivo'}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
