import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { createComplaint, getComplaint, getComplaints, loginAdmin, registerAdmin, updateComplaint } from './api'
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

const ADMIN_ACCOUNTS_KEY = 'svc_admin_accounts'
function getAdminAccounts() {
  try { return JSON.parse(localStorage.getItem(ADMIN_ACCOUNTS_KEY) || '[]') } catch { return [] }
}
function saveAdminAccounts(accounts) { localStorage.setItem(ADMIN_ACCOUNTS_KEY, JSON.stringify(accounts)) }
function generateOfficialId() {
  const bytes = new Uint32Array(1)
  crypto.getRandomValues(bytes)
  return `SVA-${String(bytes[0]).padStart(10, '0').slice(-6)}`
}

function Header({ title = 'Citizen Portal', onLogout }) {
  return <header className="topbar"><div className="brand"><span className="logo">🏡</span><div><h1>Smart Village Complaint Portal</h1><p>{title}</p></div></div><div className="topbar-actions"><LanguageSwitcher/><Link className="back" to="/">← Home</Link>{onLogout && <button className="back" onClick={onLogout}>⏻ Sign Out</button>}</div></header>
}

function Protected({ role, children }) {
  const session = getSession()
  if (!session) return <Navigate to={`/login?role=${role}`} replace />
  if (session.role !== role) return <Navigate to={`/login?role=${role}`} replace />
  if (role === 'admin' && (!session.token || !session.officialId)) {
    localStorage.removeItem('svc_session')
    return <Navigate to="/login?role=admin" replace />
  }
  return children
}

function Home() {
  return <><Header title="Community Service Project"/><main className="home"><section className="hero"><h2>One simple platform connecting citizens with the right local department.</h2></section><section className="role-cards"><Link className="role-card citizen" to="/login?role=citizen"><div className="role-icon">🧑‍🌾</div><h3>Citizen</h3><p>Register a complaint or track it using a unique ID.</p><span className="btn">Citizen Portal →</span></Link><Link className="role-card admin" to="/login?role=admin"><div className="role-icon">🛠️</div><h3>Department / Administration</h3><p>View, assign, filter and update complaints.</p><span className="btn">Admin Dashboard →</span></Link></section><section className="flow"><h3>How it works</h3><ol className="flow-steps"><li>Submit complaint</li><li>Route to department</li><li>Official action</li><li>Status update</li><li>Resolution</li></ol></section></main></>
}

function Login() {
  const navigate = useNavigate()
  const requested = new URLSearchParams(window.location.search).get('role') || 'citizen'
  const [role, setRole] = useState(requested)
  const [mode, setMode] = useState('login')
  const [mobile, setMobile] = useState('')
  const [officialId, setOfficialId] = useState('')
  const [officialName, setOfficialName] = useState('')
  const [department, setDepartment] = useState('')
  const [governmentId, setGovernmentId] = useState(null)
  const [governmentIdName, setGovernmentIdName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [generatedId, setGeneratedId] = useState('')

  const registerAdmin = async event => {
    event.preventDefault()
    if (!officialName.trim() || !department || !governmentId || !password || !/^\d{10}$/.test(mobile)) {
      setError('Enter your name, department, password, and upload a government ID.')
      return
    }
    if (password.length < 8) { setError('Password must contain at least 8 characters.'); return }
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(governmentId))
      const governmentIdHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
      const result = await registerAdmin({ name: officialName.trim(), mobile, password, department, governmentId })
      setGeneratedId(result.officialId)
      setOfficialId(result.officialId)
      setMode('login')
      setError('Registration submitted. An administrator must verify this government ID before login.')
    } catch (caught) { setError(caught.message) }
  }

  const submit = async event => {
    event.preventDefault()
    if (role === 'citizen') {
      if (!/^\d{10}$/.test(mobile)) { setError('Enter a valid 10-digit mobile number.'); return }
      saveSession({ mobile, role, name: `Citizen ${mobile.slice(-4)}` })
      navigate('/citizen')
      return
    }

    if (mode === 'register') {
      await registerAdmin(event)
      return
    }
    if (!/^SVA-[A-Z0-9]{6}$/.test(officialId.trim().toUpperCase())) {
      setError('Enter a valid Official ID in SVA-XXXXXX format.')
      return
    }
    if (!password) { setError('Enter your account password.'); return }
    try {
      const auth = await loginAdmin({ officialId: officialId.trim().toUpperCase(), password })
      saveSession({ role: 'admin', token: auth.token, officialId: auth.officialId, name: auth.name, department: auth.department })
      navigate('/admin')
    } catch (caught) { setError(caught.message) }
  }

  const governmentIdChanged = event => {
    const file = event.target.files[0]
    if (!file) { setGovernmentId(null); setGovernmentIdName(''); return }
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      setError('Upload a JPG, PNG, or PDF government ID.')
      event.target.value = ''
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Government ID must be smaller than 2 MB.')
      event.target.value = ''
      return
    }
    setGovernmentId(file)
    setGovernmentIdName(file.name)
    setError('')
  }

  return <><Header title="Sign in to continue"/><main className="home" style={{maxWidth:'460px'}}><section className="card"><h2>Sign In</h2><div className="field" style={{marginBottom:'16px'}}><label>Login As</label><select value={role} onChange={event=>{setRole(event.target.value);setError('');setGeneratedId('')}}><option value="citizen">Citizen</option><option value="admin">Department Official</option></select></div><form onSubmit={submit}>{role === 'citizen' ? <><div className="field"><label>Mobile Number</label><input type="tel" inputMode="numeric" value={mobile} onChange={event=>setMobile(event.target.value.replace(/[^0-9]/g,''))} maxLength="10" placeholder="10-digit mobile" required /></div></> : <><div className="auth-tabs"><button type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');setGeneratedId('')}}>Official Login</button><button type="button" className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('');setGeneratedId('')}}>Register Government ID</button></div>{mode==='login' ? <><div className="field"><label>Generated Official ID</label><input value={officialId} onChange={event=>setOfficialId(event.target.value.toUpperCase())} placeholder="SVA-123456" required /></div><div className="field"><label>Password</label><input type="password" value={password} onChange={event=>setPassword(event.target.value)} required /></div></> : <><div className="field"><label>Official Name *</label><input value={officialName} onChange={event=>setOfficialName(event.target.value)} required /></div><div className="field" style={{marginTop:'12px'}}><label>Department *</label><select value={department} onChange={event=>setDepartment(event.target.value)} required><option value="">-- Select department --</option>{[...new Set(Object.values(CATEGORIES))].map(item=><option key={item}>{item}</option>)}</select></div><div className="field" style={{marginTop:'12px'}}><label>Government ID *</label><input type="file" accept="image/jpeg,image/png,application/pdf" onChange={governmentIdChanged} required /></div><div className="field" style={{marginTop:'12px'}}><label>Account Password *</label><input type="password" value={password} onChange={event=>setPassword(event.target.value)} minLength="8" required /></div><div className="field" style={{marginTop:'12px'}}><label>Official Mobile *</label><input type="tel" inputMode="numeric" value={mobile} onChange={event=>setMobile(event.target.value.replace(/[^0-9]/g,''))} maxLength="10" placeholder="10-digit mobile" required /></div>{generatedId && role==='admin' && <div className="generated-id"><b>Official ID generated:</b><span>{generatedId}</span><small>Save this ID. It is required for every admin login.</small></div>}</>}</>}<button className="btn primary" style={{width:'100%',marginTop:'16px'}}>{role==='admin'&&mode==='register'?'Upload & Generate Official ID':'Sign In'}</button></form>{error && <p className="auth-error">{error}</p>}<p className="admin-note" style={{marginTop:'12px'}}>{role==='admin'?'Prototype verification stores the uploaded ID only in this browser.':'Demo: enter exactly 10 digits. No OTP required.'}</p></section></main></>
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

const TELUGU_TEXT = {
  'Smart Village Complaint Portal':'స్మార్ట్ విలేజ్ ఫిర్యాదు పోర్టల్','Community Service Project':'సమాజ సేవా ప్రాజెక్ట్','Citizen Portal':'పౌర పోర్టల్','Administration Dashboard':'అడ్మినిస్ట్రేషన్ డాష్‌బోర్డ్','Sign out':'సైన్ అవుట్','Sign Out':'సైన్ అవుట్','Home':'హోమ్','← Home':'← హోమ్','One simple platform connecting citizens with the right local department.':'పౌరులను సరైన స్థానిక విభాగంతో అనుసంధానించే సరళమైన వేదిక.','Citizen':'పౌరుడు','Department / Administration':'విభాగం / పరిపాలన','Register a complaint or track it using a unique ID.':'ఫిర్యాదును నమోదు చేయండి లేదా ప్రత్యేక ఐడీతో దాని స్థితి తెలుసుకోండి.','Citizen Portal →':'పౌర పోర్టల్ →','View, assign, filter and update complaints.':'ఫిర్యాదులను చూడండి, కేటాయించండి, వడపోశారు మరియు నవీకరించండి.','Admin Dashboard →':'అడ్మిన్ డాష్‌బోడ్ →','How it works':'ఇది ఎలా పనిచేస్తుంది','Submit complaint':'ఫిర్యాదు నమోదు','Route to department':'విభాగానికి పంపడం','Official action':'అధికారుల చర్య','Status update':'స్థితి నవీకరణ','Resolution':'పరిష్కారం','Sign in to continue':'కొనసాగడానికి సైన్ ఇన్ చేయండి','Sign In':'సైన్ ఇన్','Mobile Number':'మొబైల్ నంబర్','10-digit mobile':'10 అంకెల మొబైల్','Login As':'ఇలా లాగిన్ అవ్వండి','Citizen':'పౌరుడు','Department Official':'విభాగ అధికారిణి','Demo: enter exactly 10 digits. No OTP required.':'డెమో: ఖచ్చితంగా 10 అంకెలు నమోదు చేయండి. OTP అవసరం లేదు.','Enter a valid 10-digit mobile number':'చెల్లుబాటు అయ్యే 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి','Enter a valid 10-digit mobile number (numbers only).':'చెల్లుబాటు అయ్యే 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి (అంకెలు మాత్రమే).','Your Name *':'మీ పేరు *','Village / Area *':'గ్రామం / ప్రాంతం *','Complaint Category *':'ఫిర్యాదు వర్గం *','Problem Description *':'సమస్య వివరణ *','Photo Evidence':'ఫోటో సాక్ష్యం','Location (GPS)':'స్థానం (GPS)','Capture GPS':'GPS క్యాప్చర్ చేయండి','Submit Complaint':'ఫిర్యాదు సమర్పించండి','Register a Complaint':'ఫిర్యాదు నమోదు చేయండి','Complaint Submitted':'ఫిర్యాదు సమర్పించబడింది','✅ Complaint Submitted':'✅ ఫిర్యాదు సమర్పించబడింది','Track this complaint':'ఈ ఫిర్యాదును ట్రాక్ చేయండి','Track Complaint':'ఫిర్యాదును ట్రాక్ చేయండి','Track':'ట్రాక్','Complaint registered successfully.':'ఫిర్యాదు విజయవంతంగా నమోదు అయ్యింది.','Complaint not found':'ఫిర్యాదు కనుగొనబడలేదు','Filters':'వడపోతలు','All Departments':'అన్ని విభాగాలు','All Statuses':'అన్ని స్థితులు','Reset':'రీసెట్','Search by ID / name / village...':'ID / పేరు / గ్రామం ద్వారా శోధించండి...','Complaints':'ఫిర్యాదులు','Complainant':'ఫిర్యాదుదారు','Village':'గ్రామం','Category':'వర్గం','Department':'విభాగం','Evidence':'సాక్ష్యం','Status':'స్థితి','Assignee':'కేటాయింపు','Actions':'చర్యలు','Assign':'కేటాయించండి','Total':'మొత్తం','Submitted':'సమర్పించబడింది','Assigned':'కేటాయించబడింది','In Progress':'ప్రగతిలో ఉంది','Resolved':'పరిష్కరించబడింది','S. Ravi':'ఎస్. రవి','M. Rao':'ఎం. రావు','K. Kumar':'కె. కుమార్','T. Devi':'టి. దేవి','Electricity':'విద్యుత్','Sanitation':'పరిశుభ్రత','Education':'విద్య','Water':'నీరు','Roads':'రోడ్లు','Health':'ఆరోగ్యం','Other':'ఇతరాలు','Latitude':'అక్షాంశం','Longitude':'రేఖాంశం','Your complaint has been routed to':'మీ ఫిర్యాదును దీనికి పంపబడింది'
}

const ENGLISH_FROM_TELUGU = Object.fromEntries(Object.entries(TELUGU_TEXT).map(([english,telugu])=>[telugu,english]))

function LanguageSwitcher() {
  const location = useLocation()
  const [language,setLanguage] = useState(()=>localStorage.getItem('svc_language') || 'en')

  useEffect(()=>{
    document.documentElement.lang = language
    localStorage.setItem('svc_language',language)

    const applyLanguage = () => {
      const map = language === 'te' ? TELUGU_TEXT : ENGLISH_FROM_TELUGU
      document.querySelectorAll('body *').forEach(element=>{
        if (element.children.length === 0 && element.textContent) {
          const key = element.textContent.trim()
          if (map[key]) element.textContent = map[key]
        }
        if (element.placeholder) {
          const placeholderKey = element.placeholder.trim()
          if (map[placeholderKey]) element.placeholder = map[placeholderKey]
        }
      })
    }

    applyLanguage()
    const observer = new MutationObserver(applyLanguage)
    observer.observe(document.body,{childList:true,subtree:true,characterData:true})
    return ()=>observer.disconnect()
  },[language,location.pathname])

  return <div className="language-switcher" aria-label="Language selector"><label htmlFor="language-select">Language</label><select id="language-select" value={language} onChange={event=>setLanguage(event.target.value)}><option value="en">English</option><option value="te">తెలుగు</option></select></div>
}

export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<Login/>}/><Route path="/citizen" element={<Protected role="citizen"><Citizen/></Protected>}/><Route path="/admin" element={<Protected role="admin"><Admin/></Protected>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter>
}
