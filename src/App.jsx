import { useState, useEffect, useRef } from 'react'
import { supabase } from './supabase'
import { compressImage } from './utils/imageCompress'

const LOGO_URL = import.meta.env.VITE_LOGO_URL || ''

export default function App() {
  const [view, setView] = useState('home')
  const [adminUser, setAdminUser] = useState(null)
  const [confirmData, setConfirmData] = useState(null)
  const [formState, setFormState] = useState({
    customer_name: '', customer_email: '', customer_phone: '',
    customer_address: '', pueblo_id: '', customer_zip: '',
    model_id: '', serial_number: '', store_id: '', receipt: null, termsAccepted: true
  })
  useEffect(() => { if (window.location.search.includes('registro')) setView('register') }, [])
  const nav = (v, d) => { if (d) setConfirmData(d); setView(v); window.scrollTo(0, 0) }
  const onSuccess = (d) => {
    setConfirmData(d)
    setFormState({ customer_name: '', customer_email: '', customer_phone: '', customer_address: '', pueblo_id: '', customer_zip: '', model_id: '', serial_number: '', store_id: '', receipt: null, termsAccepted: true })
    setView('success'); window.scrollTo(0, 0)
  }
  return (
    <div>
      <Header view={view} adminUser={adminUser} onBack={() => nav('home')} onLogout={() => { setAdminUser(null); nav('home') }} />
      {view === 'home' && <HomeView onNav={nav} />}
      {view === 'register' && <RegisterView fs={formState} setFs={setFormState} onNav={nav} />}
      {view === 'confirm' && <ConfirmView data={confirmData} onNav={nav} onSuccess={onSuccess} />}
      {view === 'success' && <SuccessView data={confirmData} onNav={nav} />}
      {view === 'lookup' && <LookupView />}
      {view === 'admin-login' && <AdminLogin onLogin={(u) => { setAdminUser(u); nav('admin') }} />}
      {view === 'admin' && adminUser && <AdminDashboard user={adminUser} />}
    </div>
  )
}

function Header({ view, adminUser, onBack, onLogout }) {
  const showBack = ['register', 'confirm', 'lookup', 'admin-login'].includes(view)
  return (
    <header className="header">
      <img src={LOGO_URL} alt="Marey" style={{ height: 28 }} />
      {showBack && <button className="back-btn" onClick={onBack}>{'←'} Inicio</button>}
      {view === 'admin' && adminUser && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#888', fontSize: 12 }}>{adminUser.role === 'admin' ? 'Admin' : 'Manager'}: {adminUser.name}</span>
          <button className="back-btn" onClick={onLogout}>Salir</button>
        </div>
      )}
    </header>
  )
}

function HomeView({ onNav }) {
  return (
    <div className="container">
      <h1 className="title">Garantía de producto</h1>
      <p className="subtitle">Registra o consulta la garantía de tu calentador Marey. Es rápido y sencillo.</p>
      <div className="opt-card" onClick={() => onNav('register')}>
        <div className="opt-icon" style={{ background: '#e8f0fe' }}>R</div>
        <div><div className="opt-title">Registrar garantía</div><div className="opt-desc">Toma menos de 2 minutos</div></div>
        <span className="opt-arrow">{'›'}</span>
      </div>
      <div className="opt-card" onClick={() => onNav('lookup')}>
        <div className="opt-icon" style={{ background: '#e8f5e9' }}>V</div>
        <div><div className="opt-title">Verifica tu Garantía</div><div className="opt-desc">Consulta el status de tu registro</div></div>
        <span className="opt-arrow">{'›'}</span>
      </div>
      <div style={{ textAlign: 'center', marginTop: 36 }}>
        <button onClick={() => onNav('admin-login')} style={{ background: 'none', border: 'none', color: '#bbb', fontSize: 11, cursor: 'pointer' }}>Acceso administrativo</button>
      </div>
      <div className="watermark">Marey {'·'} desde 1955</div>
    </div>
  )
}

function PuebloAutocomplete({ pueblos, value, onChange, hasError }) {
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [filtered, setFiltered] = useState([])
  const ref = useRef(null)
  useEffect(() => { if (value) { const p = pueblos.find(x => x.id === value); if (p) setText(p.name) } }, [value, pueblos])
  useEffect(() => { const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [])
  const onInput = (e) => { const v = e.target.value; setText(v); onChange(''); if (v.length > 0) { setFiltered(pueblos.filter(p => p.name.toLowerCase().includes(v.toLowerCase())).slice(0, 10)); setOpen(true) } else setOpen(false) }
  return (
    <div className="pueblo-wrap" ref={ref}>
      <input className={'field-input' + (hasError ? ' field-error' : '')} value={text} onChange={onInput} onFocus={() => { if (text && !value) setOpen(true) }} placeholder="Escribe tu pueblo" />
      {open && filtered.length > 0 && <div className="pueblo-list">{filtered.map(p => <div key={p.id} className="pueblo-item" onClick={() => { setText(p.name); onChange(p.id); setOpen(false) }}>{p.name}</div>)}</div>}
    </div>
  )
}

function RegisterView({ fs, setFs, onNav }) {
  const [models, setModels] = useState([])
  const [stores, setStores] = useState([])
  const [pueblos, setPueblos] = useState([])
  const [errors, setErrors] = useState({})
  const [serialError, setSerialError] = useState('')
  const [loading, setLoading] = useState(true)
  const form = fs
  const setForm = (u) => setFs(prev => ({ ...prev, ...u }))

  useEffect(() => {
    Promise.all([
      supabase.from('models').select('id, name, category, warranty_years, sort_order').order('sort_order'),
      supabase.from('stores').select('id, name').order('name'),
      supabase.from('pueblos').select('id, name').order('name'),
    ]).then(([m, s, p]) => { setModels(m.data || []); setStores(s.data || []); setPueblos(p.data || []); setLoading(false) })
  }, [])

  const set = (f) => (e) => {
    let v = e.target.value
    if (f === 'serial_number') { v = v.replace(/\D/g, '').slice(0, 11); setSerialError('') }
    if (f === 'customer_phone') v = v.replace(/\D/g, '').slice(0, 10)
    setForm({ [f]: v }); setErrors(p => ({ ...p, [f]: '' }))
  }

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)

  const checkSerial = async () => {
    if (!form.serial_number) return false
    if (form.serial_number.length !== 11) { setSerialError('Debe tener exactamente 11 dígitos.'); return true }
    const { data } = await supabase.from('warranty_registrations').select('id').eq('serial_number', form.serial_number)
    if (data && data.length > 0) { setSerialError('Este número de serie ya tiene una garantía registrada.'); return true }
    return false
  }

  const validate = async () => {
    const e = {}
    if (!form.customer_name.trim()) e.customer_name = 'Nombre es obligatorio'
    if (!form.customer_phone) e.customer_phone = 'Teléfono es obligatorio'
    else if (form.customer_phone.length !== 10) e.customer_phone = 'Debe tener 10 dígitos'
    if (!form.customer_email) e.customer_email = 'Email es obligatorio'
    else if (!isValidEmail(form.customer_email)) e.customer_email = 'Ingresa un email válido'
    if (!form.customer_address.trim()) e.customer_address = 'Dirección es obligatoria'
    if (!form.pueblo_id) e.pueblo_id = 'Pueblo es obligatorio'
    if (!form.customer_zip.trim()) e.customer_zip = 'Zip es obligatorio'
    if (!form.model_id) e.model_id = 'Modelo es obligatorio'
    if (!form.serial_number) e.serial_number = 'Número de serie es obligatorio'
    else if (form.serial_number.length !== 11) e.serial_number = 'Debe tener 11 dígitos'
    if (!form.store_id) e.store_id = 'Tienda es obligatoria'
    if (!form.receipt) e.receipt = 'El recibo de compra es obligatorio'
    if (!form.termsAccepted) e.terms = 'Debes aceptar los términos para continuar'
    setErrors(e)
    if (Object.keys(e).length > 0) {
      const firstErr = document.querySelector('.field-error, .disclaimer-wrap.error')
      if (firstErr) firstErr.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return false
    }
    const exists = await checkSerial()
    return !exists
  }

  const handleSubmit = async () => {
    const valid = await validate()
    if (!valid) return
    const model = models.find(m => m.id === form.model_id)
    const store = stores.find(s => s.id === form.store_id)
    const pueblo = pueblos.find(p => p.id === form.pueblo_id)
    onNav('confirm', { ...form, model_name: model?.name, model_category: model?.category, warranty_years: model?.warranty_years, store_name: store?.name || '—', pueblo_name: pueblo?.name })
  }

  const cats = ['Ducha', 'Eléctrico', 'Gas']
  const grouped = cats.map(c => ({ category: c, items: models.filter(m => m.category === c) })).filter(g => g.items.length > 0)

  if (loading) return <div className="container"><div className="loading"><div className="spinner"></div><br />Cargando...</div></div>

  return (
    <div className="container">
      <h1 className="title">Registrar garantía</h1>
      <p className="subtitle">Completa la información para activar la garantía de tu calentador.</p>

      <div className="section">
        <div className="section-title"><span className="section-num">1</span> Información personal</div>
        <p className="section-desc">Ingresa tus datos de contacto. Esta información se usará para comunicarnos contigo sobre tu garantía.</p>
        <div className="field">
          <label className="field-label">Nombre completo <span className="field-required">*</span></label>
          <input className={'field-input' + (errors.customer_name ? ' field-error' : '')} value={form.customer_name} onChange={set('customer_name')} placeholder="Nombre y apellido" />
          {errors.customer_name && <div className="field-error-text">{errors.customer_name}</div>}
        </div>
        <div className="field">
          <label className="field-label">Teléfono <span className="field-required">*</span></label>
          <input className={'field-input' + (errors.customer_phone ? ' field-error' : '')} type="tel" inputMode="numeric" maxLength={10} value={form.customer_phone} onChange={set('customer_phone')} placeholder="7875551234" />
          {errors.customer_phone ? <div className="field-error-text">{errors.customer_phone}</div> : <div className="field-hint">{form.customer_phone.length}/10 dígitos</div>}
        </div>
        <div className="field">
          <label className="field-label">Email <span className="field-required">*</span></label>
          <input className={'field-input' + (errors.customer_email ? ' field-error' : '')} type="email" value={form.customer_email} onChange={set('customer_email')} placeholder="tu@email.com" />
          {errors.customer_email && <div className="field-error-text">{errors.customer_email}</div>}
        </div>
        <div className="field">
          <label className="field-label">Dirección <span className="field-required">*</span></label>
          <input className={'field-input' + (errors.customer_address ? ' field-error' : '')} value={form.customer_address} onChange={set('customer_address')} placeholder="Calle, número, urbanización" />
          {errors.customer_address && <div className="field-error-text">{errors.customer_address}</div>}
        </div>
        <div className="row-2">
          <div className="field">
            <label className="field-label">Pueblo <span className="field-required">*</span></label>
            <PuebloAutocomplete pueblos={pueblos} value={form.pueblo_id} hasError={!!errors.pueblo_id} onChange={(id) => { setForm({ pueblo_id: id }); setErrors(p => ({ ...p, pueblo_id: '' })) }} />
            {errors.pueblo_id && <div className="field-error-text">{errors.pueblo_id}</div>}
          </div>
          <div className="field">
            <label className="field-label">Zip <span className="field-required">*</span></label>
            <input className={'field-input' + (errors.customer_zip ? ' field-error' : '')} value={form.customer_zip} onChange={set('customer_zip')} placeholder="00961" />
            {errors.customer_zip && <div className="field-error-text">{errors.customer_zip}</div>}
          </div>
        </div>
      </div>

      <div className="section">
        <div className="section-title"><span className="section-num">2</span> Información del producto</div>
        <p className="section-desc">Selecciona el modelo de tu calentador e ingresa el número de serie de 11 dígitos. Lo encuentras en un sticker gris en el lado derecho de la unidad.</p>
        <div className="field">
          <label className="field-label">Modelo <span className="field-required">*</span></label>
          <select className={'field-select' + (errors.model_id ? ' field-error' : '')} value={form.model_id} onChange={set('model_id')}>
            <option value="">Seleccionar modelo</option>
            {grouped.map(g => <optgroup key={g.category} label={g.category}>{g.items.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>)}
          </select>
          {errors.model_id && <div className="field-error-text">{errors.model_id}</div>}
        </div>
        <div className="field">
          <label className="field-label">Número de serie <span className="field-required">*</span></label>
          <input className={'field-input' + (errors.serial_number || serialError ? ' field-error' : '')} value={form.serial_number} onChange={set('serial_number')} onBlur={checkSerial} placeholder="11 dígitos" inputMode="numeric" maxLength={11} />
          {serialError && <div className="field-error-text">{serialError}</div>}
          {errors.serial_number && !serialError && <div className="field-error-text">{errors.serial_number}</div>}
          {!serialError && !errors.serial_number && <div className="field-hint">Sticker gris, lado derecho de la unidad. ({form.serial_number.length}/11)</div>}
        </div>
        <div className="field">
          <label className="field-label">Tienda donde se compró <span className="field-required">*</span></label>
          <select className={'field-select' + (errors.store_id ? ' field-error' : '')} value={form.store_id} onChange={set('store_id')}>
            <option value="">Seleccionar tienda</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {errors.store_id && <div className="field-error-text">{errors.store_id}</div>}
        </div>
      </div>

      <div className="section">
        <div className="section-title"><span className="section-num">3</span> Comprobante de compra</div>
        <p className="section-desc">Sube una foto clara del recibo de compra de tu calentador. Es importante registrar tu garantía dentro de los primeros <strong>30 días</strong> después de la compra para que sea válida.</p>
        <label className="field-label">Recibo de compra <span className="field-required">*</span></label>
        {form.receipt ? (
          <div className="upload-area has-file" style={{ position: 'relative' }}>
            <div style={{ fontSize: 14, color: '#1a8d4f', fontWeight: 700 }}>Archivo adjunto</div>
            <div style={{ fontSize: 13, color: '#1a8d4f', marginTop: 4, fontWeight: 600 }}>{form.receipt.name}</div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 10 }}>
              <label style={{ fontSize: 12, color: '#0047AB', fontWeight: 600, cursor: 'pointer', padding: '6px 14px', border: '1px solid #0047AB', borderRadius: 8 }}>
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) setForm({ receipt: e.target.files[0] }); setErrors(p => ({ ...p, receipt: '' })) }} />
                Cambiar
              </label>
              <button type="button" onClick={(e) => { e.preventDefault(); setForm({ receipt: null }) }} style={{ fontSize: 12, color: '#c62828', fontWeight: 600, cursor: 'pointer', padding: '6px 14px', border: '1px solid #c62828', borderRadius: 8, background: '#fff' }}>
                Eliminar
              </button>
            </div>
          </div>
        ) : (
          <label className={'upload-area' + (errors.receipt ? ' field-error' : '')} style={{ borderColor: errors.receipt ? '#dc2626' : undefined }}>
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { if (e.target.files[0]) { setForm({ receipt: e.target.files[0] }); setErrors(p => ({ ...p, receipt: '' })) } }} />
            <div style={{ fontSize: 14, color: '#555', fontWeight: 600 }}>Toca para subir foto del recibo</div>
            <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>JPG, PNG - máx 5MB</div>
          </label>
        )}
        {errors.receipt && <div className="field-error-text">{errors.receipt}</div>}
        <div className="info-box info-pending" style={{ marginTop: 0, marginBottom: 16 }}>
          <span>El recibo es tu comprobante de compra. Para hacer válida tu garantía, evidencia de compra es compulsoria. Sube tu recibo para agilizar el proceso de aprobación.</span>
        </div>
      </div>

      <div className={'disclaimer-wrap' + (form.termsAccepted ? ' accepted' : '') + (errors.terms ? ' error' : '')} onClick={() => { setForm({ termsAccepted: !form.termsAccepted }); setErrors(p => ({ ...p, terms: '' })) }}>
        <div className={'disclaimer-check' + (form.termsAccepted ? ' on' : '') + (errors.terms && !form.termsAccepted ? ' err' : '')}>{form.termsAccepted ? '✓' : ''}</div>
        <div>
          <div className="disclaimer-text">
            Al someter este formulario, acepto que Marey recopile y utilice mi información personal para el registro y administración de mi garantía. Autorizo el envío de comunicaciones por correo electrónico relacionadas al status de mi garantía. Entiendo que para hacer válida mi garantía, es compulsorio presentar evidencia de compra (recibo). Mis datos serán tratados de forma confidencial y no serán compartidos con terceros sin mi consentimiento.
          </div>
          {errors.terms && <div className="field-error-text" style={{ marginTop: 6 }}>{errors.terms}</div>}
        </div>
      </div>

      <button className="btn-main" onClick={handleSubmit}>Continuar</button>
      <div className="watermark">Marey {'·'} desde 1955</div>
    </div>
  )
}

function ConfirmView({ data, onNav, onSuccess }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const handleSubmit = async () => {
    setLoading(true); setError('')
    try {
      const { data: ex } = await supabase.from('warranty_registrations').select('id').eq('serial_number', data.serial_number)
      if (ex && ex.length > 0) { setError('Este número de serie ya fue registrado.'); setLoading(false); return }
      const { data: ec } = await supabase.from('customers').select('id').eq('phone', data.customer_phone.trim())
      let cid
      if (ec && ec.length > 0) {
        cid = ec[0].id
        await supabase.from('customers').update({ name: data.customer_name, email: data.customer_email || null, address: data.customer_address, pueblo_id: data.pueblo_id || null, zip: data.customer_zip }).eq('id', cid)
      } else {
        const { data: nc, error: ce } = await supabase.from('customers').insert({ name: data.customer_name, email: data.customer_email || null, phone: data.customer_phone.trim(), address: data.customer_address, pueblo_id: data.pueblo_id || null, zip: data.customer_zip }).select('id').single()
        if (ce) throw ce; cid = nc.id
      }
      let rUrl = null
      if (data.receipt) {
        try {
          const c = await compressImage(data.receipt)
          const fn = Date.now() + '_' + data.serial_number + '.jpg'
          const { error: ue } = await supabase.storage.from('receipts').upload(fn, c)
          if (!ue) { const { data: ud } = supabase.storage.from('receipts').getPublicUrl(fn); rUrl = ud.publicUrl }
        } catch (e) { console.log('Upload failed') }
      }
      const ins = { customer_id: cid, model_id: data.model_id, serial_number: data.serial_number, receipt_url: rUrl, registration_source: 'qr', terms_accepted: true, terms_accepted_at: new Date().toISOString() }
      if (data.store_id) ins.store_id = data.store_id
      const { error: we } = await supabase.from('warranty_registrations').insert(ins)
      if (we) throw we
      if (data.customer_email) {
        try { await fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: data.customer_email, type: 'submitted', data: { customer_name: data.customer_name, model_name: data.model_name, serial_number: data.serial_number, store_name: data.store_name, receipt_url: rUrl } }) }) } catch (e) { console.log('Email failed') }
      }
      try { await fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'admin_notify', data: { customer_name: data.customer_name, customer_email: data.customer_email || 'No proporcionado', customer_phone: data.phone, model_name: data.model_name, serial_number: data.serial_number, store_name: data.store_name, pueblo_name: data.pueblo_name } }) }) } catch (e) { console.log('Admin notify failed') }
      onSuccess(data)
    } catch (err) { console.error(err); setError('Error al registrar: ' + (err.message || err)); setLoading(false) }
  }
  if (!data) return null
  return (
    <div className="container">
      <h1 className="title">Confirmar datos</h1>
      <p className="subtitle">Revisa que todo esté correcto antes de someter.</p>
      <div className="confirm-box"><div className="confirm-text">Una vez sometida, no se podrán hacer cambios a la información.</div></div>
      {error && <div className="alert-error">{error}</div>}
      <div className="card">
        <div className="section-title" style={{ marginBottom: 10 }}><span className="section-num">1</span> Información personal</div>
        <div className="detail-row"><span className="detail-label">Nombre</span><span className="detail-value">{data.customer_name}</span></div>
        <div className="detail-row"><span className="detail-label">Teléfono</span><span className="detail-value">{data.customer_phone}</span></div>
        <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{data.customer_email || '—'}</span></div>
        <div className="detail-row"><span className="detail-label">Dirección</span><span className="detail-value">{data.customer_address}</span></div>
        <div className="detail-row"><span className="detail-label">Pueblo</span><span className="detail-value">{data.pueblo_name}, {data.customer_zip}</span></div>
        <div className="divider" style={{ margin: '12px 0' }}></div>
        <div className="section-title" style={{ marginBottom: 10 }}><span className="section-num">2</span> Producto</div>
        <div className="detail-row"><span className="detail-label">Modelo</span><span className="detail-value">{data.model_name}</span></div>
        <div className="detail-row"><span className="detail-label">Número de serie</span><span className="detail-value">{data.serial_number}</span></div>
        <div className="detail-row"><span className="detail-label">Garantía</span><span className="detail-value">{data.warranty_years || 5} años</span></div>
        <div className="detail-row"><span className="detail-label">Tienda</span><span className="detail-value">{data.store_name}</span></div>
        <div className="divider" style={{ margin: '12px 0' }}></div>
        <div className="section-title" style={{ marginBottom: 10 }}><span className="section-num">3</span> Comprobante</div>
        <div className="detail-row"><span className="detail-label">Recibo</span><span className="detail-value" style={{ color: data.receipt ? '#1a8d4f' : '#999' }}>{data.receipt ? 'Adjunto' : 'No adjunto'}</span></div>
      </div>
      <button className="btn-main" onClick={handleSubmit} disabled={loading}>{loading ? 'Sometiendo...' : 'Someter garantía'}</button>
      <button className="btn-sec" onClick={() => onNav('register')} disabled={loading}>{'←'} Volver a editar</button>
      <div className="watermark">Marey {'·'} desde 1955</div>
    </div>
  )
}

function SuccessView({ data, onNav }) {
  return (
    <div className="container"><div className="success-box">
      <div className="success-ring">OK</div>
      <div className="success-title">Listo</div>
      <div className="success-desc">Tu garantía fue sometida y está pendiente de aprobación.{data?.customer_email && <> Te enviaremos un email a <strong>{data.customer_email}</strong> cuando sea aprobada.</>}<br /><br />Puedes verificar el status en cualquier momento con tu número de serie.</div>
      <button className="btn-main" style={{ width: 'auto', padding: '14px 36px', display: 'inline-block' }} onClick={() => onNav('home')}>Volver al inicio</button>
    </div></div>
  )
}

function LookupView() {
  const [st, setSt] = useState('serial')
  const [q, setQ] = useState('')
  const [res, setRes] = useState(null)
  const [ld, setLd] = useState(false)
  const [err, setErr] = useState('')
  const search = async () => {
    if (!q.trim()) return; setLd(true); setErr('')
    try {
      const f = st === 'serial' ? 'serial_number' : 'customer_phone'
      const { data, error } = await supabase.from('warranty_details').select('*').eq(f, q.trim())
      if (error) throw error; setRes(data || [])
    } catch { setErr('Error al buscar.') }
    setLd(false)
  }
  const onInput = (e) => { if (st === 'serial') setQ(e.target.value.replace(/\D/g, '').slice(0, 11)); else setQ(e.target.value.replace(/\D/g, '').slice(0, 10)) }
  return (
    <div className="container">
      <h1 className="title">Verifica tu Garantía</h1>
      <p className="subtitle">Busca por número de serie o teléfono.</p>
      <div className="search-box">
        <div className="search-tabs">
          <button className={'search-tab' + (st === 'serial' ? ' active' : '')} onClick={() => { setSt('serial'); setRes(null); setQ('') }}>Por número de serie</button>
          <button className={'search-tab' + (st === 'phone' ? ' active' : '')} onClick={() => { setSt('phone'); setRes(null); setQ('') }}>Por teléfono</button>
        </div>
        <input className="field-input" value={q} onChange={onInput} onKeyDown={(e) => e.key === 'Enter' && search()} placeholder={st === 'serial' ? '11 dígitos del número de serie' : '10 dígitos del teléfono'} inputMode="numeric" maxLength={st === 'serial' ? 11 : 10} style={{ marginBottom: 10 }} />
        <button className="btn-blue" onClick={search} disabled={ld}>{ld ? 'Buscando...' : 'Buscar'}</button>
      </div>
      {err && <div className="alert-error">{err}</div>}
      {res && res.length === 0 && <div style={{ textAlign: 'center', padding: '40px 20px' }}><div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>Sin resultados</div><div style={{ fontSize: 13, color: '#888', lineHeight: 1.6 }}>No se encontró ninguna garantía. Verifica que el número sea correcto.</div></div>}
      {res && res.length > 0 && (<>{res.length > 1 && <><h2 className="title" style={{ fontSize: 18 }}>Tus garantías</h2><div className="results-count">{res.length} garantías encontradas</div></>}{res.map(r => <WCard key={r.id} d={r} />)}</>)}
      <div className="watermark">Marey {'·'} desde 1955</div>
    </div>
  )
}

function WCard({ d }) {
  const sc = d.status === 'aprobada' ? 'badge-approved' : d.status === 'rechazada' ? 'badge-rejected' : 'badge-pending'
  const sl = d.status === 'aprobada' ? 'Aprobada' : d.status === 'rechazada' ? 'Rechazada' : 'Pendiente'
  const gP = () => { if (!d.warranty_expiration || !d.reviewed_at) return 0; const s = new Date(d.reviewed_at).getTime(), e = new Date(d.warranty_expiration).getTime(); return Math.min(100, Math.max(0, ((Date.now() - s) / (e - s)) * 100)) }
  const gT = () => { if (!d.warranty_expiration) return ''; const df = new Date(d.warranty_expiration) - new Date(); if (df <= 0) return 'Expirada'; const y = Math.floor(df / (365.25*24*60*60*1000)), mo = Math.floor((df % (365.25*24*60*60*1000)) / (30.44*24*60*60*1000)); if (y > 0) return y + ' año' + (y>1?'s':'') + ', ' + mo + ' mes' + (mo!==1?'es':'') + ' restantes'; return mo + ' mes' + (mo!==1?'es':'') + ' restantes' }
  const p = gP(), pc = p > 75 ? '#dc2626' : p > 50 ? '#d97706' : '#1a8d4f'
  const fmt = (x) => x ? new Date(x).toLocaleDateString('es-PR') : '—'
  return (
    <div className="card">
      <div className="card-head"><div><div className="card-model">{d.model_name}</div>{d.customer_name && <div className="card-sub">{d.customer_name}</div>}</div><span className={'badge ' + sc}>{sl}</span></div>
      <div className="divider"></div>
      <div className="detail-row"><span className="detail-label">Número de serie</span><span className="detail-value">{d.serial_number}</span></div>
      <div className="detail-row"><span className="detail-label">Tienda</span><span className="detail-value">{d.store_name || '—'}</span></div>
      {d.status === 'aprobada' && (<>
        <div className="detail-row"><span className="detail-label">Garantía</span><span className="detail-value">{d.warranty_years || 5} años</span></div>
        <div className="detail-row"><span className="detail-label">Aprobada</span><span className="detail-value">{fmt(d.reviewed_at)}</span></div>
        <div className="detail-row"><span className="detail-label">Expira</span><span className="detail-value">{fmt(d.warranty_expiration)}</span></div>
        <div className="exp-bar"><div className="exp-labels"><span>{fmt(d.reviewed_at)}</span><span>{fmt(d.warranty_expiration)}</span></div><div className="exp-track"><div className="exp-fill" style={{ width: p + '%', background: 'linear-gradient(90deg, ' + pc + ', ' + pc + '88)' }}></div></div><div className="exp-text" style={{ color: pc }}>{gT()}</div></div>
        <div className="info-box info-approved"><span>Tu garantía está activa. Conserva tu recibo como respaldo.</span></div>
      </>)}
      {d.status === 'pendiente' && (<><div className="detail-row"><span className="detail-label">Registrado</span><span className="detail-value">{fmt(d.created_at)}</span></div><div className="info-box info-pending"><span>Tu garantía está siendo revisada. Recibirás un email cuando sea aprobada.</span></div></>)}
      {d.status === 'rechazada' && (<><div className="detail-row"><span className="detail-label">Registrado</span><span className="detail-value">{fmt(d.created_at)}</span></div><div className="info-box info-rejected"><span>Tu solicitud fue rechazada.{d.review_notes ? ' Razón: ' + d.review_notes + '.' : ''} Comunícate al (787) 727-0277.</span></div></>)}
    </div>
  )
}

function AdminLogin({ onLogin }) {
  const [pin, setPin] = useState(''); const [err, setErr] = useState(''); const [ld, setLd] = useState(false); const [attempts, setAttempts] = useState(0); const [locked, setLocked] = useState(false)
  const MAX_ATTEMPTS = 3
  const go = async () => { if (pin.length < 6 || locked) return; setLd(true); setErr(''); const { data, error } = await supabase.from('admin_users').select('*').eq('pin', pin).eq('active', true).single()
    if (error || !data) { const next = attempts + 1; setAttempts(next); if (next >= MAX_ATTEMPTS) { setLocked(true); setErr('Demasiados intentos. Acceso bloqueado.') } else { setErr('Contraseña incorrecta. ' + (MAX_ATTEMPTS - next) + ' intento' + (MAX_ATTEMPTS - next !== 1 ? 's' : '') + ' restante' + (MAX_ATTEMPTS - next !== 1 ? 's' : '')) }; setLd(false); setPin(''); return }; onLogin(data) }
  return (
    <div className="admin-login">
      <h1 className="title" style={{ textAlign: 'center' }}>Acceso administrativo</h1>
      <p className="subtitle" style={{ textAlign: 'center' }}>Ingresa tu contraseña</p>
      <input className="pin-input" type="password" maxLength={20} value={pin} onChange={(e) => { setPin(e.target.value); if (!locked) setErr('') }} onKeyDown={(e) => e.key === 'Enter' && go()} autoFocus disabled={locked} /><br />
      {err && <div className="alert-error" style={{ textAlign: 'left' }}>{err}</div>}
      <button className="btn-blue" onClick={go} disabled={ld || pin.length < 6 || locked} style={{ maxWidth: 200 }}>{locked ? 'Bloqueado' : ld ? 'Verificando...' : 'Entrar'}</button>
    </div>
  )
}

function AdminDashboard({ user }) {
  const [ws, setWs] = useState([]); const [fl, setFl] = useState('pendiente'); const [df, setDf] = useState(''); const [dt, setDt] = useState(''); const [ld, setLd] = useState(true); const [rm, setRm] = useState(null); const [rn, setRn] = useState(''); const [tc, setTc] = useState({ pendiente: 0, aprobada: 0, rechazada: 0 }); const isA = user.role === 'admin'
  const load = async () => { setLd(true); let q = supabase.from('warranty_details').select('*'); if (fl !== 'todas') q = q.eq('status', fl); if (df) q = q.gte('created_at', df); if (dt) q = q.lte('created_at', dt + 'T23:59:59'); q = q.order('created_at', { ascending: false }); const { data } = await q; setWs(data || []); setLd(false) }
  const lc = async () => { const [p, a, r] = await Promise.all([supabase.from('warranty_registrations').select('id', { count: 'exact', head: true }).eq('status', 'pendiente'), supabase.from('warranty_registrations').select('id', { count: 'exact', head: true }).eq('status', 'aprobada'), supabase.from('warranty_registrations').select('id', { count: 'exact', head: true }).eq('status', 'rechazada')]); setTc({ pendiente: p.count || 0, aprobada: a.count || 0, rechazada: r.count || 0 }) }
  useEffect(() => { load(); lc() }, [fl, df, dt])
  const apr = async (w) => { const yrs = w.warranty_years || 5; const n = new Date(), x = new Date(n); x.setFullYear(x.getFullYear() + yrs); await supabase.from('warranty_registrations').update({ status: 'aprobada', reviewed_by: user.id, reviewed_at: n.toISOString(), warranty_expiration: x.toISOString().split('T')[0] }).eq('id', w.id)
    if (w.customer_email) {
      try { await fetch('/api/send-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ to: w.customer_email, type: 'approved', data: { customer_name: w.customer_name, model_name: w.model_name, serial_number: w.serial_number, store_name: w.store_name, warranty_expiration: x.toLocaleDateString('es-PR'), receipt_url: w.receipt_url, warranty_years: yrs } }) }) } catch (e) { console.log('Email failed') }
    }
    load(); lc() }
  const rej = async () => { if (!rm) return; await supabase.from('warranty_registrations').update({ status: 'rechazada', reviewed_by: user.id, reviewed_at: new Date().toISOString(), review_notes: rn }).eq('id', rm.id); setRm(null); setRn(''); load(); lc() }
  const del = async (id) => { if (!confirm('Seguro que quieres eliminar?')) return; await supabase.from('warranty_registrations').delete().eq('id', id); load(); lc() }
  const exp = () => { const h = ['Fecha','Cliente','Tel','Email','Dir','Pueblo','Zip','Modelo','Serie','Tienda','Status','Expira']; const rows = ws.map(w => [new Date(w.created_at).toLocaleDateString('es-PR'), w.customer_name, w.customer_phone, w.customer_email||'', w.customer_address||'', w.pueblo||'', w.customer_zip||'', w.model_name, w.serial_number, w.store_name||'', w.status, w.warranty_expiration||'']); const csv = [h,...rows].map(r => r.map(c => '"'+c+'"').join(',')).join('\n'); const b = new Blob([csv], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'garantias_' + new Date().toISOString().split('T')[0] + '.csv'; a.click() }
  const fmt = (d) => d ? new Date(d).toLocaleDateString('es-PR') : '—'
  return (
    <div className="admin-container">
      <div className="metrics-grid">
        <div className="metric-card"><div className="metric-label">Pendientes</div><div className="metric-value" style={{color:'#b45309'}}>{tc.pendiente}</div></div>
        <div className="metric-card"><div className="metric-label">Aprobadas</div><div className="metric-value" style={{color:'#1a8d4f'}}>{tc.aprobada}</div></div>
        <div className="metric-card"><div className="metric-label">Rechazadas</div><div className="metric-value" style={{color:'#c62828'}}>{tc.rechazada}</div></div>
        <div className="metric-card"><div className="metric-label">Total</div><div className="metric-value">{tc.pendiente+tc.aprobada+tc.rechazada}</div></div>
      </div>
      <div className="filter-bar">
        {['pendiente','aprobada','rechazada','todas'].map(f => <button key={f} className={'filter-chip' + (fl===f?' active':'')} onClick={() => setFl(f)}>{f==='todas'?'Todas':f.charAt(0).toUpperCase()+f.slice(1)+'s'}</button>)}
        <input type="date" className="filter-date" value={df} onChange={(e) => setDf(e.target.value)} />
        <input type="date" className="filter-date" value={dt} onChange={(e) => setDt(e.target.value)} />
        <button className="filter-chip active" onClick={exp}>Exportar</button>
      </div>
      {ld ? <div className="loading"><div className="spinner"></div><br/>Cargando...</div> : (
        <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Fecha</th><th>Cliente</th><th>Modelo</th><th>Serie</th><th>Tienda</th><th>Status</th><th>Recibo</th><th>Acciones</th></tr></thead>
          <tbody>
            {ws.length === 0 && <tr><td colSpan={8} style={{textAlign:'center',padding:40,color:'#999'}}>No hay registros</td></tr>}
            {ws.map(w => <tr key={w.id}>
              <td>{fmt(w.created_at)}</td>
              <td><div>{w.customer_name}</div><div style={{fontSize:10,color:'#999'}}>{w.customer_phone}</div></td>
              <td>{w.model_name}</td><td style={{fontSize:11}}>{w.serial_number}</td><td>{w.store_name||'—'}</td>
              <td><span className={'badge-sm ' + (w.status==='aprobada'?'badge-approved':w.status==='rechazada'?'badge-rejected':'badge-pending')}>{w.status}</span></td>
              <td>{w.receipt_url ? <a href={w.receipt_url} target="_blank" rel="noreferrer" className="btn-view-receipt">Ver</a> : <span style={{color:'#ccc',fontSize:11}}>{'—'}</span>}</td>
              <td>
                {w.status==='pendiente' && <><button className="action-btn btn-approve" onClick={() => apr(w)}>Aprobar</button><button className="action-btn btn-reject" onClick={() => setRm(w)}>Rechazar</button></>}
                {w.status==='aprobada' && <span style={{fontSize:11,color:'#999'}}>Exp: {fmt(w.warranty_expiration)}</span>}
                {w.status==='rechazada' && <span style={{fontSize:11,color:'#999'}}>{w.review_notes||'—'}</span>}
                {isA && <button className="action-btn" style={{background:'#ffebee',color:'#c62828',marginLeft:4}} onClick={() => del(w.id)}>X</button>}
              </td>
            </tr>)}
          </tbody>
        </table></div>
      )}
      {isA && <div className="admin-tools"><div className="admin-tools-title">Herramientas admin</div><button className="admin-tool-btn" onClick={exp}>Exportar CSV</button></div>}
      {rm && (
        <div className="modal-overlay" onClick={() => setRm(null)}><div className="modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-title">Rechazar garantía</div>
          <p style={{fontSize:13,color:'#666',marginBottom:16}}>Serie: <strong>{rm.serial_number}</strong> {'—'} {rm.customer_name}</p>
          <div className="field"><label className="field-label">Razón del rechazo</label><textarea className="field-input" rows={3} value={rn} onChange={(e) => setRn(e.target.value)} placeholder="Ej: Número de serie no corresponde al modelo" style={{resize:'vertical'}} /></div>
          <div style={{display:'flex',gap:8,marginTop:16}}><button className="btn-sec" style={{flex:1,marginTop:0}} onClick={() => setRm(null)}>Cancelar</button><button className="action-btn btn-reject" style={{flex:1,padding:14,fontSize:14}} onClick={rej}>Rechazar</button></div>
        </div></div>
      )}
    </div>
  )
}
