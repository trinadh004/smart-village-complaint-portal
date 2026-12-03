import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { createComplaint, getComplaint, getComplaints, updateComplaint } from './api'
import './App.css'

const CATEGORIES = {
  Electricity: 'Electricity Board', Sanitation: 'Panchayat Sanitation Cell',
  Education: 'Education Department', Water: 'Water & Sanitation Department',
  Roads: 'Rural Development Department', Health: 'Primary Health Centre',
  Other: 'Village Panchayat Office',
}
const STATUS_FLOW = ['Submitted', 'Assigned', 'In Progress', 'Resolved']

function getSession() { return JSON.parse(localStorage.getItem('svc_session') || 'null') }
function saveSession(session) { localStorage.setItem('svc_session', JSON.stringify(session)) }

function Header({ title = 'Citizen Portal', onLogout }) {
  return <header className="topbar"><div className="brand"><span className="logo">🏡</span><div><h1>Smart Village Complaint Portal</h1><p>{title}</p></div></div><div style={{display:'flex',gap:'10px'}}><Link className="back" to="/">← Home</Link>{onLogout && <button className="back" onClick={onLogout}>⏻ Sign Out</button>}</div></header>
}

function Protected({ role, children }) {
  const session = getSession()
  if (!session) return <Navigate to={`/login?role=${role}`} replace />
  if (session.role !== role) return <Navigate to={`/login?role=${role}`} replace />
  return children
}

function Home() {
  return <><Header title="Community Service Project"/><main className="home"><section className="hero"><h2>One simple platform connecting citizens with the right local department.</h2></section><section className="role-cards"><Link className="role-card citizen" to="/login?role=citizen"><div className="role-icon">🧑‍🌾</div><h3>Citizen</h3><p>Register a complaint or track it using a unique ID.</p><span className="btn">Citizen Portal →</span></Link><Link className="role-card admin" to="/login?role=admin"><div className="role-icon">🛠️</div><h3>Department / Administration</h3><p>View, assign, filter and update complaints.</p><span className="btn">Admin Dashboard →</span></Link></section><section className="flow"><h3>How it works</h3><ol className="flow-steps"><li>Submit complaint</li><li>Route to department</li><li>Official action</li><li>Status update</li><li>Resolution</li></ol></section></main></>
}

function Login() {
  const navigate = useNavigate()
  const requested = new URLSearchParams(window.location.search).get('role') || 'citizen'
  const [role, setRole] = useState(requested)
  const [mobile, setMobile] = useState('')
  const [mobileError, setMobileError] = useState('')
  const submit = event => {
    event.preventDefault()
    if (!/^\d{10}$/.test(mobile)) {
      setMobileError('Enter a valid 10-digit mobile number (numbers only).')
      return
    }
    setMobileError('')
    saveSession({ mobile, role, name: role === 'admin' ? 'Dept. Official' : `Citizen ${mobile.slice(-4)}` })
    navigate(role === 'admin' ? '/admin' : '/citizen')
  }
  return <><Header title="Sign in to continue"/><main className="home" style={{maxWidth:'460px'}}><section className="card"><h2>Sign In</h2><form onSubmit={submit}><div className="field" style={{marginBottom:'12px'}}><label>Mobile Number</label><input type="tel" inputMode="numeric" pattern="[0-9]{10}" value={mobile} onChange={e=>setMobile(e.target.value.replace(/[^0-9]/g,''))} maxLength="10" placeholder="10-digit mobile" aria-invalid={Boolean(mobileError)} required />{mobileError && <p className="admin-note" style={{color:'#b91c1c'}}>{mobileError}</p>}</div><div className="field" style={{marginBottom:'16px'}}><label>Login As</label><select value={role} onChange={e=>setRole(e.target.value)}><option value="citizen">Citizen</option><option value="admin">Department Official</option></select></div><button className="btn primary" style={{width:'100%'}}>Sign In</button></form><p className="admin-note" style={{marginTop:'12px'}}>Demo: enter exactly 10 digits. No OTP required.</p></section></main></>
}

function Citizen() {
  const session = getSession()
  const [form, setForm] = useState({name:session?.name || '',village:'',category:'',description:'',lat:'',lng:'',photo:''})
  const [registered, setRegistered] = useState(null)
  const [trackId, setTrackId] = useState('')
  const [complaint, setComplaint] = useState(null)
  const [message, setMessage] = useState('')
  const change = event => setForm({...form,[event.target.name]:event.target.value})
  const captureGPS = () => navigator.geolocation?.getCurrentPosition(position => setForm({...form,lat:position.coords.latitude.toFixed(6),lng:position.coords.longitude.toFixed(6)}),()=>alert('Could not capture GPS'))
  const photoChanged = event => {
    const file = event.target.files[0]; if (!file) return
    const reader = new FileReader(); reader.onload = () => setForm({...form,photo:reader.result}); reader.readAsDataURL(file)
  }
  const submit = async event => {
    event.preventEvent?.()
    event.preventDefault()
    try {
      const saved = await createComplaint({...form,mobile:session.mobile,department:CATEGORIES[form.category],lat:form.lat?Number(form.lat):null,lng:form.lng?Number(form.lng):null})
      setRegistered(saved); setTrackId(saved.id); setMessage('Complaint registered successfully.')
    } catch (error) { setMessage(error.message) }
  }
  const track = async () => { try { setComplaint(await getComplaint(trackId)) } catch (error) { setComplaint(null); setMessage(error.message) } }
  const logout = () => { localStorage.removeItem('svc_session'); window.location.assign('/') }
  return <><Header title="Citizen Portal" onLogout={logout}/><main className="citizen"><section className="card"><h2>Register a Complaint</h2>{registered ? <><h3>✅ Complaint Submitted</h3><p>Your complaint has been routed to <b>{registered.department}</b>.</p><div className="ticket-id">{registered.id}</div><button className="btn" onClick={()=>document.getElementById('track-card')?.scrollIntoView({behavior:'smooth'})}>Track this complaint</button></> : <form onSubmit={submit}><div className="form-grid"><div className="field"><label>Your Name *</label><input name="name" value={form.name} onChange={change} required /></div><div className="field"><label>Village / Area *</label><input name="village" value={form.village} onChange={change} required /></div><div className="field"><label>Complaint Category *</label><select name="category" value={form.category} onChange={change} required><option value="">-- Select category --</option>{Object.keys(CATEGORIES).map(category=><option key={category} value={category}>{category}</option>)}</select></div><div className="field"><label>Problem Description *</label><textarea name="description" rows="3" value={form.description} onChange={change} required /></div><div className="field"><label>Photo Evidence</label><input type="file" accept="image/*" onChange={photoChanged}/>{form.photo && <img className="photo-preview" src={form.photo} alt="Evidence preview" />}</div><div className="field"><label>Location (GPS)</label><div className="gps-row"><input name="lat" readOnly value={form.lat} placeholder="Latitude"/><input name="lng" readOnly value={form.lng} placeholder="Longitude"/><button type="button" className="btn small" onClick={captureGPS}>📍 Capture GPS</button></div></div></div><button className="btn primary">Submit Complaint</button></form>}</section>{message && <p className="admin-note" style={{textAlign:'center'}}>{message}</p>}<section className="card" id="track-card"><h2>Track Complaint</h2><div className="track-row"><input value={trackId} onChange={e=>setTrackId(e.target.value)} placeholder="Enter Complaint ID (e.g. SVC-0001)"/><button className="btn primary" onClick={track}>Track</button></div>{complaint && <div style={{marginTop:'16px'}}><h2>{complaint.id} <span className="badge Submitted">{complaint.status}</span></h2><div className="detail-row"><b>Category:</b>{complaint.category}</div><div className="detail-row"><b>Department:</b>{complaint.department}</div><div className="detail-row"><b>Assignee:</b>{complaint.assignee || 'Not assigned'}</div><div className="detail-row"><b>Description:</b>{complaint.description}</div><div className="timeline">{STATUS_FLOW.map(status=><div key={status} className={`step ${STATUS_FLOW.indexOf(status)<=STATUS_FLOW.indexOf(complaint.status)?'done':''}`}><span className="dot"/> {status}</div>)}</div></div>}</section></main></>
}

function Admin() {
  const [complaints,setComplaints] = useState([])
  const [department,setDepartment] = useState('')
  const [status,setStatus] = useState('')
  const [search,setSearch] = useState('')
  const load = async () => { try { setComplaints(await getComplaints()) } catch (error) { alert(error.message) } }
  useEffect(()=>{ load() },[])
  const logout = () => { localStorage.removeItem('svc_session'); window.location.assign('/') }
  const changeAssignee = async (complaint,assignee) => { await updateComplaint(complaint.id,{assignee}); await load() }
  const changeStatus = async (complaint,status) => { await updateComplaint(complaint.id,{status}); await load() }
  const visible = complaints.filter(c=>(!department||c.department===department)&&(!status||c.status===status)&&(!search||[c.id,c.name,c.village,c.category,c.assignee].join(' ').toLowerCase().includes(search.toLowerCase())))
  const assignees=['S. Ravi','M. Rao','K. Kumar','T. Devi']
  return <><Header title="Administration Dashboard" onLogout={logout}/><main className="admin"><section className="stats"><div className="stat"><div className="num">{complaints.length}</div><div className="lbl">Total</div></div>{STATUS_FLOW.map(s=><div className="stat" key={s}><div className="num">{complaints.filter(c=>c.status===s).length}</div><div className="lbl">{s}</div></div>)}</section><section className="card"><h2>Filters</h2><div className="filters"><select value={department} onChange={e=>setDepartment(e.target.value)}><option value="">All Departments</option>{[...new Set(Object.values(CATEGORIES))].map(d=><option key={d}>{d}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All Statuses</option>{STATUS_FLOW.map(s=><option key={s}>{s}</option>)}</select><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by ID / name / village..."/><button className="btn small" onClick={()=>{setDepartment('');setStatus('');setSearch('')}}>Reset</button></div></section><section className="card"><h2>Complaints ({visible.length})</h2><div className="table-wrap"><table><thead><tr><th>ID</th><th>Complainant</th><th>Village</th><th>Category</th><th>Department</th><th>Evidence</th><th>Status</th><th>Assignee</th><th>Actions</th></tr></thead><tbody>{visible.map(c=><tr key={c.id}><td><b>{c.id}</b></td><td>{c.name}<div className="admin-note">{c.mobile}</div></td><td>{c.village}</td><td>{c.category}</td><td>{c.department}</td><td>{c.photo?<img className="evidence-thumb" src={c.photo} alt="Evidence"/>:'—'}</td><td><span className={`badge ${c.status.replace(/ /g,'.')}`}>{c.status}</span></td><td>{c.assignee||'—'}</td><td><select className="inline" value={c.assignee||''} onChange={e=>changeAssignee(c,e.target.value)}><option value="">Assign</option>{assignees.map(a=><option key={a}>{a}</option>)}</select><select className="inline status-select" value={c.status} onChange={e=>changeStatus(c,e.target.value)}>{STATUS_FLOW.map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div></section></main></>
}

export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<Login/>}/><Route path="/citizen" element={<Protected role="citizen"><Citizen/></Protected>}/><Route path="/admin" element={<Protected role="admin"><Admin/></Protected>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter>
}
