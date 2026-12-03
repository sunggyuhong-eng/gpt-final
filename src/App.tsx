import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'
import { NavLink, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight, BarChart3, BriefcaseBusiness, Building2, CalendarDays,
  CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock3, ExternalLink, FileText, LayoutDashboard,
  MapPin, Search, Sparkles, Newspaper, AlertCircle, ShieldCheck, Download, Database,
  Eye, EyeOff, LockKeyhole, LogOut, UsersRound,
} from 'lucide-react'
import { loadAll, loadReport, loadTalentHistory, downloadUrl } from './data'
import { compareSnapshots, companyGroupName, dataQuality } from './analysis'
import { pageWindow } from './pagination'
import type { CategoryHistory, CompanyGroups, History, Job, Report, ReportArchive, ReportArchiveEntry, Snapshot, Status, TalentHistory } from './types'

type Data = { snapshot: Snapshot; history: History; categoryHistory: CategoryHistory; report: Report; reportArchive:ReportArchive; status: Status; companyGroups:CompanyGroups; snapshots:Record<string,Snapshot>; sourceInfo?:{live:boolean;message:string} }
const nav = [
  ['/', '대시보드', LayoutDashboard], ['/categories', '직무별', BarChart3], ['/companies', '회사별', Building2],
  ['/talent', '인재풀', UsersRound], ['/reports', '월간 리포트', FileText], ['/quality', '데이터 진단', ShieldCheck],
] as const
const recruitingDashboardUrl = new URL(`${import.meta.env.BASE_URL}recruiting.html`, window.location.href.split('#')[0]).href
const AUTH_KEY = 'kong-recruiting-authenticated'
const SERVICE_KEY = 'kong-recruiting-service'
const PASSWORD_HASH = '5acc4f34e4cc64ca45390a50c9f84d960b49639390b75fc5eb46b542a90dac66'

async function sha256(value:string) {
  const bytes = new TextEncoder().encode(value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, '0')).join('')
}

function sessionValue(key:string) {
  try { return sessionStorage.getItem(key) }
  catch { return null }
}

export default function App() {
  const [authenticated, setAuthenticated] = useState(() => sessionValue(AUTH_KEY) === 'true')
  const [service, setService] = useState<'chooser'|'tracker'>(() => sessionValue(SERVICE_KEY) === 'tracker' ? 'tracker' : 'chooser')
  const unlock = () => {
    try { sessionStorage.setItem(AUTH_KEY, 'true'); sessionStorage.removeItem(SERVICE_KEY) } catch { /* 현재 세션만 허용 */ }
    setAuthenticated(true); setService('chooser')
  }
  const openTracker = () => {
    try { sessionStorage.setItem(SERVICE_KEY, 'tracker') } catch { /* ignore */ }
    setService('tracker')
  }
  const logout = () => {
    try { sessionStorage.removeItem(AUTH_KEY); sessionStorage.removeItem(SERVICE_KEY) } catch { /* ignore */ }
    setAuthenticated(false); setService('chooser')
  }
  if (!authenticated) return <LoginScreen onSuccess={unlock} />
  if (service === 'chooser') return <ServiceChooser onTracker={openTracker} onLogout={logout} />
  return <TrackerApp onChooseService={() => setService('chooser')} onLogout={logout} />
}

function LoginScreen({ onSuccess }: { onSuccess:()=>void }) {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const submit = async (event:FormEvent) => {
    event.preventDefault()
    if (!password) { setError('비밀번호를 입력해 주세요.'); return }
    setChecking(true); setError('')
    try {
      if (await sha256(password) === PASSWORD_HASH) onSuccess()
      else { setError('비밀번호가 올바르지 않습니다.'); setPassword('') }
    } catch { setError('비밀번호를 확인하지 못했습니다. 다시 시도해 주세요.') }
    finally { setChecking(false) }
  }
  return <main className="access-shell"><section className="access-card login-card"><img src={`${import.meta.env.BASE_URL}kong-studios-logo.png`} alt="KONG STUDIOS" /><span>KONG STUDIOS KOREA</span><h1>채용 데이터 허브</h1><p>채용 정보를 확인하려면 비밀번호를 입력해 주세요.</p><form onSubmit={submit}><label>비밀번호<div className={`password-field${error ? ' invalid' : ''}`}><LockKeyhole size={18} /><input autoFocus autoComplete="current-password" type={showPassword ? 'text' : 'password'} value={password} onChange={event => { setPassword(event.target.value); setError('') }} placeholder="비밀번호 입력" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>{error && <div className="access-error">{error}</div>}<button className="access-submit" type="submit" disabled={checking}>{checking ? '확인 중...' : '들어가기'}</button></form><small>브라우저 탭을 닫으면 다시 로그인이 필요합니다.</small></section></main>
}

function ServiceChooser({ onTracker, onLogout }: { onTracker:()=>void;onLogout:()=>void }) {
  const openDashboard = () => { if (recruitingDashboardUrl) window.location.assign(recruitingDashboardUrl) }
  return <main className="access-shell"><section className="service-card"><header><img src={`${import.meta.env.BASE_URL}kong-studios-logo.png`} alt="KONG STUDIOS" /><button onClick={onLogout}><LogOut size={15} /> 로그아웃</button></header><div className="service-copy"><span>RECRUITING DATA HUB</span><h1>어떤 화면을 확인할까요?</h1><p>목적에 맞는 채용 화면을 선택해 주세요.</p></div><div className="service-options"><button onClick={onTracker}><span className="service-icon"><BarChart3 /></span><small>GAME INDUSTRY</small><b>게임잡 채용 데이터</b><p>게임업계 전체 공고와 전월 대비 채용 변화를 확인합니다.</p><i>채용 데이터 열기 <ChevronRight size={16} /></i></button><button onClick={openDashboard}><span className="service-icon"><Database /></span><small>KONG STUDIOS</small><b>채용 대시보드</b><p>콩스튜디오의 프로젝트별 TO와 지원자 진행 현황을 확인합니다.</p><i>대시보드 열기 <ChevronRight size={16} /></i></button></div></section></main>
}

function TrackerApp({ onChooseService, onLogout }: { onChooseService:()=>void;onLogout:()=>void }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { loadAll().then(setData).catch((e: Error) => setError(e.message)) }, [])
  if (error) return <Empty title="데이터를 불러오지 못했어요" text={error} />
  if (!data) return <div className="loader"><span /><b>채용 데이터를 불러오는 중이에요</b></div>
  return <div className="app">
    <Header data={data} onChooseService={onChooseService} onLogout={onLogout} />
    <main>
      {data.sourceInfo && !data.sourceInfo.live && <div role="status" style={{padding:"12px 16px",marginBottom:16,borderRadius:12,background:"#fff3dc",color:"#704300",fontSize:14}}>{data.sourceInfo.message} · 기준일 {formatDate(data.snapshot.collected_at)}</div>}
      <Routes>
        <Route path="/" element={<Dashboard data={data} />} />
        <Route path="/jobs" element={<Jobs data={data} />} />
        <Route path="/categories" element={<Categories data={data} />} />
        <Route path="/talent" element={<TalentPool />} />
        <Route path="/companies" element={<Companies data={data} />} />
        <Route path="/reports" element={<Reports data={data} />} />
        <Route path="/quality" element={<DataQuality data={data} />} />
      </Routes>
    </main>
    <footer className="site-footer"><span>데이터 {data.snapshot.period} · 리포트 스키마 v{data.report.report_schema_version || 1}{data.report.generated_at ? ` · GPT ${formatDateTime(data.report.generated_at)}` : ''}</span><b>© KONGSTUDIOS</b></footer>
    <MobileNav />
  </div>
}

function Header({ data, onChooseService, onLogout }: { data: Data;onChooseService:()=>void;onLogout:()=>void }) {
  return <header className="topbar"><div className="topbar-inner">
    <NavLink className="brand" to="/"><img src={`${import.meta.env.BASE_URL}kong-studios-logo.png`} alt="KONG STUDIOS" /><span>게임잡 채용 데이터</span></NavLink>
    <nav className="desktop-nav">{nav.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}{recruitingDashboardUrl && <a className="private-dashboard-link" href={recruitingDashboardUrl}>채용 대시보드 <ExternalLink size={12} /></a>}</nav>
    <GlobalSearch />
    <div className="freshness"><i className={data.status.success ? 'ok' : ''} /><span>{formatDate(data.snapshot.collected_at)} 기준</span>{data.snapshot.is_sample && <b>예시</b>}</div><div className="account-actions"><button onClick={onChooseService}>서비스 선택</button><button onClick={onLogout} aria-label="로그아웃"><LogOut size={16} /></button></div>
  </div></header>
}

function TalentPool() {
  const [history, setHistory] = useState<TalentHistory|null>(null)
  const [error, setError] = useState('')
  useEffect(() => { loadTalentHistory().then(setHistory).catch(() => setError('인재풀 집계가 아직 없습니다. 첫 월간 수집 후 표시됩니다.')) }, [])
  if (error) return <Empty title="인재풀 집계 대기 중" text={error} />
  if (!history) return <div className="loader"><span /><b>인재풀 통계를 불러오는 중이에요</b></div>
  const snapshots = [...history.snapshots].sort((a,b) => a.period.localeCompare(b.period))
  const current = snapshots.at(-1)
  if (!current) return <Empty title="인재풀 집계 대기 중" text="첫 월간 수집 후 직무별 이력서 추이가 표시됩니다." />
  const previous = snapshots.at(-2)
  const diff = previous ? current.total - previous.total : null
  const names = Object.keys(current.categories)
  return <section className="talent-page">
    <header className="talent-header"><span>GAMEJOB TALENT POOL</span><h1>인재풀 월간 추이</h1><p>게임잡 인재검색에 표시된 10개 직무 대분류의 이력서 건수를 매월 같은 기준으로 기록합니다.</p></header>
    <div className="talent-overview"><div><span>{current.period} · 직무별 이력서 건수 합계</span><strong>{current.total.toLocaleString()}<small>건</small></strong><p>{previous ? `${previous.period} 대비 ${diff! >= 0 ? '+' : ''}${diff!.toLocaleString()}건` : '첫 기록 · 다음 달부터 전월 대비 표시'}</p></div><div><span>집계 기준</span><b>{names.length}개 직무 대분류</b><p>복수 직무 등록은 중복 계산될 수 있습니다. 개인별 고유 이력서 수와 다릅니다.</p><a href={current.source} target="_blank" rel="noreferrer">게임잡 인재검색 <ArrowUpRight size={15} /></a></div></div>
    <div className="talent-grid"><section><h2>직무별 이력서</h2><div className="talent-table"><div className="talent-row head"><span>직무</span><span>이번 달</span><span>전월 대비</span></div>{names.map(name => { const change = previous ? current.categories[name] - (previous.categories[name] || 0) : null;return <div className="talent-row" key={name}><b>{name}</b><strong>{current.categories[name].toLocaleString()}</strong><span>{change === null ? '첫 기록' : `${change >= 0 ? '+' : ''}${change.toLocaleString()}`}</span></div> })}</div></section><section><h2>월별 기록</h2><div className="talent-months">{snapshots.slice().reverse().map((item,index) => { const prior=snapshots[snapshots.length-index-2];const delta=prior?item.total-prior.total:null;return <div key={item.period}><b>{item.period}</b><strong>{item.total.toLocaleString()}건</strong><span>{delta===null?'기준 월':`${delta>=0?'+':''}${delta.toLocaleString()}건`}</span></div> })}</div></section></div>
  </section>
}

function GlobalSearch() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  return <form className="global-search" onSubmit={event => { event.preventDefault(); if (query.trim()) navigate(`/jobs?q=${encodeURIComponent(query.trim())}`) }}>
    <Search size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="회사·공고·직무 검색" aria-label="전체 채용공고 검색" />
  </form>
}

function MobileNav() {
  return <nav className={`mobile-nav${recruitingDashboardUrl ? ' with-private' : ''}`}>{nav.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'}><Icon size={20} /><span>{label}</span></NavLink>)}{recruitingDashboardUrl && <a href={recruitingDashboardUrl}><Database size={20} /><span>채용 대시보드</span></a>}</nav>
}

function Dashboard({ data }: { data: Data }) {
  const jobs = data.snapshot.jobs
  const companyDetails = new Map<string, Job>()
  jobs.forEach(job => { if (!companyDetails.has(job.company)) companyDetails.set(job.company, job) })
  const companies = new Set(jobs.map(j => j.company)).size
  const stats = data.report.statistics
  const categoryMoves = movementRows(stats.by_category || [])
  const companyRows = [...(stats.by_company || [])] as {name:string;current:number;previous:number|null;change:number|null}[]
  const companyRanks = [...companyRows].sort((a, b) => b.current - a.current).slice(0, 10)
  const gainers = [...companyRows].filter(row => (row.change || 0) > 0).sort((a, b) => (b.change || 0) - (a.change || 0)).slice(0, 5)
  const decliners = [...companyRows].filter(row => (row.change || 0) < 0).sort((a, b) => (a.change || 0) - (b.change || 0)).slice(0, 5)
  const currentTotal = Number(stats.total_open ?? jobs.length)
  const previousTotal = Number(stats.previous_total ?? currentTotal - Number(stats.change || 0))
  const change = Number(stats.change || 0)
  const changeRate = stats.change_rate == null ? (previousTotal ? change / previousTotal * 100 : 0) : Number(stats.change_rate)
  const currentPeriod = data.report.current_period || data.report.period || data.snapshot.period.slice(0, 7)
  const baselinePeriod = data.report.baseline_period || '전월'

  return <section className="dashboard">
    <header className="report-dashboard-head"><div><span>MONTHLY RECRUITING OVERVIEW</span><h1>{currentPeriod.replace('-', '년 ')}월 게임업계 채용 현황</h1><p>{baselinePeriod}과 {currentPeriod}의 게임잡 공개 공고를 동일 기준으로 비교합니다.</p></div><div className="report-date"><span>데이터 기준</span><b>{formatDate(data.snapshot.collected_at)}</b></div></header>

    <section className={`monthly-change-card ${change >= 0 ? 'increase' : 'decrease'}`}><div className="change-summary"><span>전월 대비 전체 채용공고</span><strong>{change >= 0 ? '+' : ''}{change.toLocaleString()}<small>건</small></strong><b>{change >= 0 ? '증가' : '감소'} · {changeRate >= 0 ? '+' : ''}{changeRate.toFixed(1)}%</b></div><div className="month-comparison"><div><span>{baselinePeriod}</span><b>{previousTotal.toLocaleString()}건</b></div><ChevronRight size={20} /><div className="current"><span>{currentPeriod}</span><b>{currentTotal.toLocaleString()}건</b></div></div><NavLink to="/reports">전체 월간 리포트 <ChevronRight size={17} /></NavLink></section>

    <div className="dashboard-kpis"><Kpi icon={BriefcaseBusiness} label="현재 오픈 공고" value={`${currentTotal.toLocaleString()}건`} sub={`전월 ${previousTotal.toLocaleString()}건`} primary /><Kpi icon={Building2} label="채용 중인 기업" value={`${companies.toLocaleString()}개`} sub="회사명 중복 제거" /><Kpi icon={Sparkles} label="신규 확인 공고" value={`${stats.new_count ?? '-'}건`} sub={data.report.comparison_label || currentPeriod} /><Kpi icon={Clock3} label="종료 확인 공고" value={`${stats.closed_count ?? '-'}건`} sub={`${baselinePeriod} 대비`} /></div>

    <section className="company-report-grid"><article className="company-ranking"><header><div><span>TOP HIRING COMPANIES</span><h2>채용 많은 기업 순위</h2></div><NavLink to="/companies">회사별 상세 <ChevronRight size={16} /></NavLink></header><div className="company-ranking-head"><span>순위·기업</span><span>전월</span><span>현재</span><span>변화</span></div>{companyRanks.map((row, index) => { const detail = companyDetails.get(row.name); return <div className="company-ranking-row" key={row.name}><div><em>{index + 1}</em><Logo name={row.name} url={detail?.logo_url || null} /><span className="company-identity"><b>{row.name}</b><small>{detail?.representative_game || '대표게임 정보 없음'}</small></span></div><span>{row.previous == null ? '-' : `${row.previous.toLocaleString()}건`}</span><strong>{row.current.toLocaleString()}건</strong><ChangeBadge value={row.change} /></div> })}</article><div className="company-movement"><article><header><span>INCREASE</span><h2>채용 증가 기업</h2></header><CompanyMovement rows={gainers} details={companyDetails} /></article><article><header><span>DECREASE</span><h2>채용 감소 기업</h2></header><CompanyMovement rows={decliners} details={companyDetails} /></article></div></section>

    <div className="section-heading compact report-section-title"><div><span>MARKET MOVEMENT</span><h2>전체 추이와 직무별 변화</h2></div><NavLink to="/categories">직무별 상세 <ChevronRight size={17} /></NavLink></div><div className="market-report-grid"><Panel className="trend-panel" eyebrow="HIRING TREND" title="월별 오픈 공고 추이"><Trend history={data.history} /></Panel><Panel eyebrow="JOB MOMENTUM" title="직무별 전월 대비 변화"><DeltaBars rows={categoryMoves.slice(0, 10)} /></Panel></div>
  </section>
}

function CompanyMovement({ rows, details }: { rows:{name:string;current:number;previous:number|null;change:number|null}[];details:Map<string,Job> }) {
  return <div className="company-movement-list">{rows.map((row, index) => { const detail = details.get(row.name); return <div key={row.name}><em>{index + 1}</em><Logo name={row.name} url={detail?.logo_url || null} /><span><b>{row.name}</b><small>{detail?.representative_game || '대표게임 정보 없음'}</small></span><ChangeBadge value={row.change} /></div> })}</div>
}

function Jobs({ data }: { data: Data }) {
  const jobs = data.snapshot.jobs
  const [params] = useSearchParams()
  const queryParam = params.get('q') || ''
  const [q, setQ] = useState(queryParam), [company, setCompany] = useState('')
  const [major, setMajor] = useState(params.get('major') || ''), [sub, setSub] = useState(params.get('sub') || '')
  const [career, setCareer] = useState(''), [location, setLocation] = useState(''), [employment, setEmployment] = useState('')
  const [sort, setSort] = useState('latest'), [page, setPage] = useState(1)
  const list = useMemo(() => jobs.filter(j =>
    (!q || `${j.title} ${j.company} ${majorCategories(j).join(' ')} ${subCategories(j).join(' ')}`.toLowerCase().includes(q.toLowerCase())) &&
    (!company || j.company === company) && (!major || majorCategories(j).includes(major)) && (!sub || subCategories(j).includes(sub)) &&
    (!career || j.career === career) && (!location || j.location === location) &&
    (!employment || splitValues(j.employment_type).includes(employment))
  ).sort((a, b) => sort === 'deadline'
    ? (a.deadline || '9999').localeCompare(b.deadline || '9999')
    : (b.posted_at || '').localeCompare(a.posted_at || '')), [jobs, q, company, major, sub, career, location, employment, sort])

  useEffect(() => setPage(1), [q, company, major, sub, career, location, employment, sort])
  useEffect(() => setQ(queryParam), [queryParam])
  useEffect(() => { if (sub && !jobs.some(j => (!major || majorCategories(j).includes(major)) && subCategories(j).includes(sub))) setSub('') }, [jobs, major, sub])
  const clear = () => { setQ(''); setCompany(''); setMajor(''); setSub(''); setCareer(''); setLocation(''); setEmployment('') }
  const hasFilter = Boolean(q || company || major || sub || career || location || employment)
  const pageSize = 40, pageCount = Math.max(1, Math.ceil(list.length / pageSize))
  const pagedJobs = list.slice((page - 1) * pageSize, page * pageSize)
  const availableSubs = jobs.filter(j => !major || majorCategories(j).includes(major)).flatMap(subCategories)
  return <section>
    <PageTitle eyebrow="OPEN POSITIONS" title="채용공고" description="원하는 회사와 직무를 빠르게 찾아보세요." count={list.length} />
    <div className="filter-card"><label className="search-box"><Search size={20} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="회사명, 공고명 또는 직무 검색" /></label><div className="filter-row"><Select value={company} set={setCompany} label="전체 회사" values={jobs.map(j => j.company)} /><Select value={major} set={setMajor} label="전체 대분류" values={jobs.flatMap(majorCategories)} /><Select value={sub} set={setSub} label="전체 소분류" values={availableSubs} /><Select value={career} set={setCareer} label="전체 경력" values={jobs.map(j => j.career)} /><Select value={location} set={setLocation} label="전체 지역" values={jobs.map(j => j.location)} /><Select value={employment} set={setEmployment} label="전체 고용형태" values={jobs.flatMap(j => splitValues(j.employment_type))} /><select value={sort} onChange={e => setSort(e.target.value)}><option value="latest">최신 등록순</option><option value="deadline">마감 임박순</option></select>{hasFilter && <button className="text-button" onClick={clear}>필터 초기화</button>}</div></div>
    <div className="result-head"><b>{list.length.toLocaleString()}개의 공고</b><div className="result-actions"><span>공고 제목을 누르면 게임잡 원문으로 이동해요.</span><button className="outline-button" onClick={() => downloadJobsCsv(list)}><Download size={14} /> CSV 다운로드</button></div></div>
    {list.length ? <><JobCards jobs={pagedJobs} detailed signals={jobSignals(data.report)} /><Pagination page={page} total={pageCount} setPage={setPage} /></> : <Empty title="조건에 맞는 공고가 없어요" text="검색어나 필터를 변경해 보세요." />}
  </section>
}

function Categories({ data }: { data: Data }) {
  const [params, setParams] = useSearchParams()
  const periods = Object.keys(data.snapshots).sort()
  const [baseline, setBaseline] = useState(periods.at(-2) || periods[0] || '')
  const [current, setCurrent] = useState(periods.at(-1) || data.snapshot.period.slice(0, 7))
  const [countMode, setCountMode] = useState<'unique'|'tags'>('unique')
  const currentSnapshot = data.snapshots[current] || data.snapshot
  const taxonomy = data.categoryHistory.taxonomy || {}
  const currentPeriod = data.categoryHistory.periods.find(item => item.period === current)
  const previousPeriod = data.categoryHistory.periods.find(item => item.period === baseline)
  const tagTotal = (period: CategoryHistory['periods'][number] | undefined, major: string) => {
    if (!period) return null
    const scoped = period.sub_by_major?.[major]
    if (scoped) return Object.values(scoped).reduce((sum, value) => sum + value, 0)
    return (taxonomy[major] || []).reduce((sum, name) => sum + (period.sub[name] || 0), 0)
  }
  const uniqueCounts = countCategories(currentSnapshot.jobs)
  const counts = uniqueCounts.map(item => ({
    ...item,
    count: countMode === 'unique' ? item.count : tagTotal(currentPeriod, item.name) ?? countSubCategoriesForMajor(currentSnapshot.jobs.filter(job => majorCategories(job).includes(item.name)), item.name, taxonomy).reduce((sum, row) => sum + row.count, 0),
  }))
  const selected = params.get('major') || counts[0]?.name || ''
  const selectedSub = params.get('sub') || ''
  const [subQuery, setSubQuery] = useState('')
  const [page, setPage] = useState(1)
  const majorJobs = selected ? currentSnapshot.jobs.filter(j => majorCategories(j).includes(selected)) : []
  const subCounts = countSubCategoriesForMajor(majorJobs, selected, taxonomy)
  const visibleSubs = subCounts.filter(item => item.name.toLowerCase().includes(subQuery.trim().toLowerCase()))
  const jobs = selectedSub ? majorJobs.filter(j => subCategoriesForMajor(j, selected, taxonomy).includes(selectedSub)) : majorJobs
  const pageSize = 40, pageCount = Math.max(1, Math.ceil(jobs.length / pageSize))
  const periodCount = (period: CategoryHistory['periods'][number], major: string) => selectedSub
    ? (period.sub_by_major?.[major]?.[selectedSub] ?? period.sub[selectedSub] ?? 0)
    : countMode === 'unique' ? (period.major[major] || 0) : (tagTotal(period, major) || 0)
  const trend = data.categoryHistory.periods.filter(item => item.period <= current).map(item => ({ month: item.period, total_open: periodCount(item, selected), new_count: null, closed_count: null }))
  const currentCount = currentPeriod ? periodCount(currentPeriod, selected) : selectedSub ? jobs.length : countMode === 'unique' ? majorJobs.length : subCounts.reduce((sum, item) => sum + item.count, 0)
  const previousCount = previousPeriod ? periodCount(previousPeriod, selected) : null
  const change = previousCount == null ? null : currentCount - previousCount
  const majorCurrent = currentPeriod?.major[selected] ?? majorJobs.length
  const majorPrevious = previousPeriod?.major[selected] ?? null
  const subCurrent = tagTotal(currentPeriod, selected) ?? subCounts.reduce((sum, item) => sum + item.count, 0)
  const subPrevious = tagTotal(previousPeriod, selected)
  const categoryChange = (kind: 'major' | 'sub', name: string, major = selected) => {
    if (!currentPeriod || !previousPeriod) return null
    if (kind === 'sub') return (currentPeriod.sub_by_major?.[major]?.[name] ?? currentPeriod.sub[name] ?? 0) - (previousPeriod.sub_by_major?.[major]?.[name] ?? previousPeriod.sub[name] ?? 0)
    return countMode === 'unique'
      ? (currentPeriod.major[name] || 0) - (previousPeriod.major[name] || 0)
      : (tagTotal(currentPeriod, name) || 0) - (tagTotal(previousPeriod, name) || 0)
  }
  const countUnit = countMode === 'tags' && !selectedSub ? '개' : '건'
  useEffect(() => { setPage(1); setSubQuery('') }, [selected, selectedSub, countMode])
  return <section className="category-page"><PageTitle eyebrow="JOB CATEGORY" title="직무별 채용" description="대분류에서 소분류를 선택하고 해당 직무의 변화와 공고를 확인하세요." />
    <div className="category-control-row"><ComparisonControl periods={periods} baseline={baseline} current={current} setBaseline={setBaseline} setCurrent={setCurrent} /><div className="count-mode-control"><span>대분류 집계</span><div className="segmented-control"><button className={countMode === 'unique' ? 'active' : ''} onClick={() => setCountMode('unique')}>고유 공고 기준</button><button className={countMode === 'tags' ? 'active' : ''} onClick={() => setCountMode('tags')}>직무 태그 기준</button></div></div></div>
    <div className="taxonomy-note"><b>{countMode === 'unique' ? '고유 공고 기준' : '직무 태그 기준'}</b><span>{countMode === 'unique' ? '한 공고를 대분류별 한 번만 집계합니다. 소분류는 복수 태그가 가능하므로 합계가 대분류와 다를 수 있습니다.' : '대분류 숫자를 소분류 태그의 합으로 표시합니다. 한 공고가 여러 직무에 포함되면 중복 집계됩니다.'}</span></div>
    <div className="category-browser">
      <aside className="major-rail"><div className="category-browser-title"><span>대분류 · {countMode === 'unique' ? '고유 공고' : '직무 태그'}</span><b>직무 선택</b></div><div className="major-list">{counts.map(x => { const delta = categoryChange('major', x.name); const previous = delta == null ? null : x.count - delta; const unit = countMode === 'unique' ? '건' : '개'; return <button className={selected === x.name ? 'active' : ''} onClick={() => setParams({ major: x.name })} key={x.name} title={`${x.name}: ${previous == null ? '비교 기준 없음' : `${previous.toLocaleString()} → `}${x.count.toLocaleString()}${unit}${delta == null ? '' : ` (${fmtChange(delta)})`}`}><span>{x.name}</span><span className="category-metric"><b>{x.count.toLocaleString()}{unit}</b><ChangeBadge value={delta} /></span></button> })}</div></aside>
      <div className="category-browser-content">
        <section className="subcategory-panel"><div className="category-browser-title"><span>소분류 · 중복 가능 태그</span><b>{selected} 세부 직무</b></div><label className="mini-search category-search"><Search size={17} /><input value={subQuery} onChange={event => setSubQuery(event.target.value)} placeholder="소분류 직무 검색" />{subQuery && <button onClick={() => setSubQuery('')} aria-label="검색어 지우기">×</button>}</label><div className="subcategory-list">{visibleSubs.map(x => { const delta = categoryChange('sub', x.name); const previous = delta == null ? null : x.count - delta; return <button className={selectedSub === x.name ? 'active' : ''} onClick={() => setParams({ major: selected, sub: x.name })} key={x.name} title={`${x.name} 직무 태그: ${previous == null ? '비교 기준 없음' : `${previous.toLocaleString()} → `}${x.count.toLocaleString()}개${delta == null ? '' : ` (${fmtChange(delta)})`}`}><span>{x.name}</span><span className="category-metric"><b>{x.count.toLocaleString()}개</b><ChangeBadge value={delta} /></span><ChevronRight size={16} /></button> })}{!visibleSubs.length && <p>검색 결과가 없습니다.</p>}</div><p className="category-overlap-note">각 숫자는 공고 수가 아니라 해당 공고에 붙은 직무 태그 수입니다.</p></section>
        <section className="category-trend-card"><div className="category-trend-head"><div><span>선택 직무 추이 · {selectedSub ? '소분류 공고' : countMode === 'unique' ? '고유 공고' : '직무 태그'}</span><h2>{selectedSub || selected}</h2></div><div><strong>{currentCount.toLocaleString()}{countUnit}</strong><small className={change != null && change < 0 ? 'down' : ''}>{change == null ? '비교 기준 없음' : `직전 기준일 대비 ${change > 0 ? '+' : ''}${change}${countUnit}`}</small></div></div><Trend history={{ months: trend }} /></section>
      </div>
    </div>
    <div className="category-reconciliation" aria-label={`${selected} 집계 단위 비교`}>
      <div><span>대분류 고유 공고</span><b>{majorPrevious == null ? '기준 없음' : majorPrevious.toLocaleString()} → {majorCurrent.toLocaleString()}건</b><ChangeBadge value={majorPrevious == null ? null : majorCurrent - majorPrevious} /></div>
      <div><span>소분류 태그 합계</span><b>{subPrevious == null ? '기준 없음' : subPrevious.toLocaleString()} → {subCurrent.toLocaleString()}개</b><ChangeBadge value={subPrevious == null ? null : subCurrent - subPrevious} /></div>
      <p>한 공고에 여러 소분류 태그가 붙을 수 있어 두 증감은 서로 같지 않을 수 있습니다. 예: 사운드 제작 -2, 대분류 고유 공고 -1은 서로 다른 집계 단위입니다.</p>
    </div>
    {selected && <><div className="section-heading compact"><div><span>SELECTED JOB</span><h2>{selectedSub || selected} 채용공고</h2></div><b>{jobs.length.toLocaleString()}건</b></div><JobCards jobs={jobs.slice((page - 1) * pageSize, page * pageSize)} detailed /><Pagination page={page} total={pageCount} setPage={setPage} /></>}
  </section>
}

function Companies({ data }: { data: Data }) {
  const periods = Object.keys(data.snapshots).sort()
  const [baseline, setBaseline] = useState(periods.at(-2) || periods[0] || '')
  const [current, setCurrent] = useState(periods.at(-1) || data.snapshot.period.slice(0, 7))
  const [mode, setMode] = useState<'legal'|'group'>('legal')
  const currentSnapshot = data.snapshots[current] || data.snapshot
  const previousSnapshot = data.snapshots[baseline]
  const comparison = compareSnapshots(currentSnapshot, previousSnapshot, data.companyGroups)
  const companyKey = (job:Job) => mode === 'group' ? companyGroupName(job.company, data.companyGroups) : job.company
  const companies = Object.entries(groupBy(currentSnapshot.jobs, companyKey)).sort((a, b) => b[1].length - a[1].length)
  const [selected, setSelected] = useState('')
  const [query, setQuery] = useState('')
  const selectedCompany = companies.some(([name]) => name === selected) ? selected : companies[0]?.[0] || ''
  const filtered = companies.filter(([name]) => name.toLowerCase().includes(query.toLowerCase()))
  const jobs = companies.find(x => x[0] === selectedCompany)?.[1] || []
  const profile = jobs[0]
  const rows = mode === 'group' ? comparison.by_company_group : comparison.by_company
  const companyChanges = new Map<string, number | null>(rows.map(row => [row.name, row.change]))
  const selectedChange = companyChanges.get(selectedCompany) ?? null
  const companyRow = rows.find(row => row.name === selectedCompany)
  const jobMix = countCategories(jobs).slice(0, 8)
  const memberNames = [...new Set(jobs.map(job => job.company))]
  const relatedNews = [...new Map(memberNames.flatMap(name => matchCompanyNews(name, data.report.news || [])).map(item => [item.url, item])).values()].slice(0, 5)
  const signals = current === data.report.current_period ? jobSignals(data.report) : {}
  return <section><PageTitle eyebrow="COMPANY DIRECTORY" title="회사별 채용" description="기업정보와 진행 중인 공고를 함께 확인하세요." count={companies.length} countLabel="개 회사" />
    <div className="directory-controls"><ComparisonControl periods={periods} baseline={baseline} current={current} setBaseline={setBaseline} setCurrent={setCurrent} /><div className="segmented-control" aria-label="회사 집계 기준"><button className={mode === 'legal' ? 'active' : ''} onClick={() => { setMode('legal'); setSelected('') }}>법인별</button><button className={mode === 'group' ? 'active' : ''} onClick={() => { setMode('group'); setSelected('') }}>그룹별</button></div></div>
    <div className="company-layout"><aside className="company-list"><label className="mini-search"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="회사 검색" /></label><div>{filtered.map(([name, items]) => <button onClick={() => setSelected(name)} className={name === selectedCompany ? 'active' : ''} key={name}><Logo name={name} url={items[0].logo_url} /><span><b>{name}</b><small>{mode === 'group' ? `${new Set(items.map(job => job.company)).size}개 법인·스튜디오` : items[0].representative_game || '대표게임 정보 없음'}</small></span><span className="company-list-metric"><strong>{items.length}</strong><ChangeBadge value={companyChanges.get(name) ?? null} /></span></button>)}</div></aside>
      {selectedCompany && <article className="company-detail"><div className="company-hero"><Logo name={selectedCompany} url={profile?.logo_url || null} /><div><span>{mode === 'group' ? 'COMPANY GROUP' : 'COMPANY PROFILE'}</span><h2>{selectedCompany}</h2><p>{mode === 'group' ? memberNames.join(' · ') : profile?.representative_game || '대표게임 정보 없음'}</p></div><div className="company-change"><small>{baseline} → {current}</small><ChangeBadge value={selectedChange} large /></div>{mode === 'legal' && profile?.company_url && <a className="outline-button" href={profile.company_url} target="_blank" rel="noreferrer">게임잡 기업정보 <ExternalLink size={15} /></a>}</div><div className="profile-grid"><Profile label={mode === 'group' ? '포함 법인' : '기업형태'} value={mode === 'group' ? `${memberNames.length}개` : profile?.company_type} /><Profile label="설립연도" value={mode === 'group' ? '그룹별 상이' : profile?.established_year} /><Profile label="사원수" value={mode === 'group' ? '법인별 상이' : profile?.employee_count} /><Profile label="진행 중인 공고" value={`${jobs.length}건`} highlight /><Profile wide label={mode === 'group' ? '포함 회사' : '대표게임'} value={mode === 'group' ? memberNames.join(', ') : profile?.representative_game} /><Profile wide label="주요사업" value={profile?.main_business} /></div>
      <div className="company-analysis-grid"><Panel eyebrow="HIRING MOMENTUM" title="채용 변화"><div className="company-kpi"><span>이전</span><b>{companyRow?.previous?.toLocaleString() ?? '-'}건</b><i /><span>현재</span><b>{companyRow?.current?.toLocaleString() ?? jobs.length.toLocaleString()}건</b></div><p>{selectedChange == null ? '비교 가능한 이전 데이터가 없습니다.' : `${baseline} 대비 ${fmtChange(selectedChange)} 변했습니다.`}</p></Panel><Panel eyebrow="JOB MIX" title="채용 직무 구성"><Bars rows={jobMix} /></Panel></div>
      <section className="company-news"><div className="section-heading compact"><div><span>NEWS SIGNAL</span><h2>관련 뉴스와 채용 시그널</h2></div></div>{relatedNews.length ? <NewsCards news={relatedNews} company={selectedCompany} change={selectedChange} /> : <Empty icon={Newspaper} title="연결된 뉴스가 없어요" text="확인된 뉴스가 없으므로 공고 변화의 원인을 추정하지 않습니다." />}</section>
      <div className="section-heading compact"><div><span>OPEN POSITIONS</span><h2>진행 중인 공고</h2></div><b>{jobs.length}건</b></div><JobCards jobs={jobs} detailed signals={signals} /></article>}
    </div>
  </section>
}

function Reports({ data }: { data: Data }) {
  const latestReport = data.report
  const [searchParams, setSearchParams] = useSearchParams()
  const archiveId = searchParams.get('archive') || ''
  const latestEntry:ReportArchiveEntry | null = latestReport.status === 'complete' && latestReport.generated_at ? {
    id:`latest-${latestReport.generated_at}`, period:latestReport.period, generated_at:latestReport.generated_at,
    model:latestReport.model, json_path:'data/reports/latest.json',
    markdown_path:latestReport.markdown ? `reports/${latestReport.period}.md` : null, pdf_path:latestReport.pdf_path,
  } : null
  const archiveEntries = [...data.reportArchive.reports]
  if (latestEntry && !archiveEntries.some(entry => entry.generated_at === latestEntry.generated_at)) archiveEntries.unshift(latestEntry)
  const selectedEntry = archiveEntries.find(entry => entry.id === archiveId)
  const [archivedReport, setArchivedReport] = useState<Report | null>(null)
  const [archiveError, setArchiveError] = useState('')
  useEffect(() => {
    let active = true
    if (!selectedEntry) { setArchivedReport(null); setArchiveError(''); return () => { active = false } }
    setArchivedReport(null); setArchiveError('')
    loadReport(selectedEntry.json_path).then(value => { if (active) setArchivedReport(value) }).catch(() => { if (active) { setArchivedReport(null); setArchiveError('저장된 리포트를 불러오지 못했습니다.') } })
    return () => { active = false }
  }, [selectedEntry?.id])
  const report = archivedReport || latestReport
  const viewingArchive = Boolean(selectedEntry && archivedReport)
  const periods = Object.keys(data.snapshots).sort()
  const [baseline, setBaseline] = useState(report.baseline_period || periods.at(-2) || periods[0] || '')
  const [current, setCurrent] = useState(report.current_period || periods.at(-1) || data.snapshot.period.slice(0, 7))
  useEffect(() => { if (viewingArchive) { setBaseline(report.baseline_period || periods.at(-2) || ''); setCurrent(report.current_period || report.period) } }, [viewingArchive, report.generated_at])
  const officialPair = viewingArchive || (baseline === report.baseline_period && current === (report.current_period || report.period))
  const stats = viewingArchive ? report.statistics as ReturnType<typeof compareSnapshots> : compareSnapshots(data.snapshots[current] || data.snapshot, data.snapshots[baseline], data.companyGroups)
  const analysis = officialPair ? report.analysis : null
  const hasLegacyReport = officialPair && !analysis && report.status === 'complete' && Boolean(report.markdown)
  const hasReportContent = Boolean(analysis || hasLegacyReport)
  const jobMoves = movementRows(stats.by_category || [])
  const companyMoves = movementRows(stats.by_company || [])
  const careerMoves = movementRows(stats.by_career || [])
  const selectArchive = (entry:ReportArchiveEntry | null) => { setSearchParams(entry ? { archive:entry.id } : {}); window.scrollTo({ top:0, behavior:'smooth' }) }
  const markdownPath = selectedEntry?.markdown_path || (report.markdown ? `reports/${report.period}.md` : null)
  return <section><PageTitle eyebrow="MONTHLY INSIGHT" title="월간 리포트" description={`${current} 채용시장 분석을 확인하세요.`} />
    <ReportArchivePicker entries={archiveEntries} selected={selectedEntry?.id || ''} onSelect={selectArchive} />
    {archiveError && <div className="status-strip warning">{archiveError}</div>}
    {viewingArchive ? <div className="archive-viewing"><div><FileText size={18} /><span><b>{report.period.replace('-', '년 ')}월 저장 리포트</b><small>{formatDateTime(report.generated_at || '')} 생성본을 보고 있습니다.</small></span></div><button onClick={() => selectArchive(null)}>최신 리포트로 돌아가기</button></div> : <ComparisonControl periods={periods} baseline={baseline} current={current} setBaseline={setBaseline} setCurrent={setCurrent} />}
    <div className="report-hero"><div><FileText size={28} /><span>{viewingArchive ? '저장된 리포트' : !officialPair ? '선택 기간 통계 비교' : hasReportContent ? '분석 완료' : report.status === 'complete' ? '생성 결과 확인 필요' : '통계 공개 · 해설 준비 중'}</span><h2>{current.replace('-', '년 ')}월<br />게임업계 채용 리포트</h2><p>{analysis?.outlook || `${baseline} → ${current} 채용 변화를 비교합니다.`}</p>{officialPair && report.generated_at && <small className="report-generated">GPT 생성 {formatDateTime(report.generated_at)}</small>}</div><div className="report-downloads">{officialPair && report.pdf_path && <a className="primary-button" href={downloadUrl(report.pdf_path)} download><Download size={17} /> PDF 요약본</a>}{officialPair && markdownPath && <a className="outline-button light" href={downloadUrl(markdownPath)} download>Markdown <ArrowUpRight size={16} /></a>}</div></div>
    {report.is_sample && <div className="status-strip warning">화면 검증용 예시 리포트입니다.</div>}
    {!analysis && officialPair && <ReportGenerationProgress report={report} />}
    {!officialPair && <div className="data-warning"><AlertCircle size={20} /><div><b>선택한 기간은 통계 비교 모드입니다.</b><p>GPT 시장 해설과 PDF 요약본은 최신 공식 비교 기간인 {report.comparison_label || `${report.baseline_period} → ${report.current_period}`}에만 제공됩니다.</p></div></div>}
    <MarketChangeStory stats={stats} analysis={analysis} />
    {hasLegacyReport && <div className="data-warning"><AlertCircle size={20} /><div><b>이전 형식의 해설이 저장되어 있습니다.</b><p>새로운 변화 중심 리포트를 보려면 Generate GPT Report - OpenAI를 한 번 실행해 주세요.</p></div></div>}
    <div className="section-heading compact"><div><span>MOMENTUM CHARTS</span><h2>직무·회사·경력별 증감</h2></div><p>막대 길이는 전월 대비 변화량을 나타냅니다.</p></div>
    <div className="report-chart-grid"><Panel eyebrow="JOB MOMENTUM" title="직무 강세·약세"><DeltaBars rows={jobMoves.slice(0, 10)} /></Panel><Panel eyebrow="COMPANY MOVERS" title="회사별 주요 변동"><DeltaBars rows={companyMoves.slice(0, 10)} /></Panel><Panel eyebrow="CAREER MIX" title="경력별 변화"><DeltaBars rows={careerMoves.slice(0, 8)} /></Panel><Panel eyebrow="EMPLOYMENT MIX" title="고용형태 변화"><DeltaBars rows={movementRows(stats.by_employment_type || []).slice(0, 8)} /></Panel></div>
    {analysis ? <StructuredReport analysis={analysis} data={data} report={report} /> : null}
    {hasLegacyReport && report.markdown ? <Panel className="report-panel legacy-report" eyebrow="GENERATED REPORT" title="생성된 시장 해설"><article className="report"><ReportMarkdown markdown={report.markdown} /></article></Panel> : null}
    {officialPair && <ReportMethod report={report} />}
  </section>
}

type WorkflowProgress = { percent:number;label:string;detail:string;url?:string;state:'running'|'waiting'|'failed'|'done' }

function ReportArchivePicker({ entries, selected, onSelect }: {entries:ReportArchiveEntry[];selected:string;onSelect:(entry:ReportArchiveEntry|null)=>void}) {
  if (!entries.length) return null
  const monthVersions = new Map<string, number>()
  return <section className="report-archive"><header><div><span>REPORT ARCHIVE</span><h2>저장된 월간 리포트</h2><p>같은 달에 다시 생성한 리포트와 PDF도 생성 시각별로 보존됩니다.</p></div><b>{entries.length}개</b></header><div className="archive-list">{entries.map(entry => {
    const version = (monthVersions.get(entry.period) || 0) + 1
    monthVersions.set(entry.period, version)
    return <article className={selected === entry.id ? 'active' : ''} key={entry.id}><div><span>{entry.period.replace('-', '년 ')}월</span>{version > 1 && <em>이전 생성본</em>}</div><h3>{formatDateTime(entry.generated_at)}</h3><small>{entry.model || '생성 모델 정보 없음'}</small><footer><button onClick={() => onSelect(entry)}>리포트 보기</button>{entry.pdf_path && <a href={downloadUrl(entry.pdf_path)} download><Download size={13} /> PDF</a>}</footer></article>
  })}</div></section>
}

function ReportGenerationProgress({ report }: { report:Report }) {
  const [progress, setProgress] = useState<WorkflowProgress>({ percent:10, label:'최신 실행 확인 중', detail:'GitHub Actions의 리포트 생성 상태를 확인하고 있습니다.', state:'waiting' })
  useEffect(() => {
    let cancelled = false
    let timer:number | undefined
    const checkPublishedReport = async () => {
      const latest = await loadReport('data/reports/latest.json')
      if (latest.status === 'complete' && latest.analysis && latest.generated_at !== report.generated_at) {
        if (!cancelled) window.location.reload()
        return true
      }
      return false
    }
    const waitForPublication = async () => {
      if (await checkPublishedReport() || cancelled) return
      timer = window.setTimeout(waitForPublication, 20_000)
    }
    const check = async () => {
      try {
        const response = await fetch('https://api.github.com/repos/sunggyuhong-eng/gpt-final/actions/workflows/openai-gpt-report.yml/runs?per_page=1', { headers:{ Accept:'application/vnd.github+json' } })
        if (!response.ok) throw new Error(`GitHub 상태 ${response.status}`)
        const payload = await response.json() as {workflow_runs?:Array<{id:number;status:string;conclusion:string|null;html_url:string;jobs_url:string}>}
        const run = payload.workflow_runs?.[0]
        if (!run) throw new Error('최근 실행 없음')
        if (run.status === 'completed') {
          if (run.conclusion === 'success') {
            const published = await checkPublishedReport()
            if (!published && !cancelled) {
              setProgress({ percent:95, label:'GPT 분석 완료 · 배포 반영 확인 중', detail:'리포트는 생성됐지만 Pages에서 최신 파일을 확인하는 중입니다.', url:run.html_url, state:'waiting' })
              timer = window.setTimeout(waitForPublication, 20_000)
            }
          } else if (!cancelled) setProgress({ percent:100, label:'리포트 생성 실패', detail:'GitHub Actions 실행 내역에서 실패 단계를 확인해 주세요.', url:run.html_url, state:'failed' })
          return
        }
        let percent = run.status === 'queued' ? 10 : 45
        let detail = run.status === 'queued' ? '실행 순서를 기다리고 있습니다.' : '공고·뉴스 근거를 분석해 리포트를 작성하고 있습니다.'
        try {
          const jobsResponse = await fetch(run.jobs_url, { headers:{ Accept:'application/vnd.github+json' } })
          if (jobsResponse.ok) {
            const jobsPayload = await jobsResponse.json() as {jobs?:Array<{steps?:Array<{status:string;conclusion:string|null}>}>}
            const steps = (jobsPayload.jobs || []).flatMap(job => job.steps || [])
            const completed = steps.filter(step => step.status === 'completed').length
            if (steps.length) percent = Math.min(90, Math.max(15, Math.round(completed / steps.length * 90)))
            detail = `${steps.length}개 단계 중 ${completed}개를 완료했습니다.`
          }
        } catch { /* 실행 상태만으로 표시 */ }
        if (!cancelled) {
          setProgress({ percent, label:'GPT 리포트 생성 중', detail, url:run.html_url, state:'running' })
          timer = window.setTimeout(check, 20_000)
        }
      } catch {
        if (!cancelled) setProgress({ percent:0, label:'진행 상태를 불러오지 못했습니다', detail:'리포트 화면의 통계는 정상이며 Actions에서 실행 상태를 직접 확인할 수 있습니다.', state:'failed' })
      }
    }
    check()
    return () => { cancelled = true; if (timer) window.clearTimeout(timer) }
  }, [report.generated_at])
  return <section className={`report-progress ${progress.state}`}><div className="progress-copy"><div><Sparkles size={18} /><span>{progress.label}</span></div><b>{progress.percent}%</b></div><div className="progress-track"><i style={{ width:`${progress.percent}%` }} /></div><footer><span>{progress.detail}</span>{progress.url && <a href={progress.url} target="_blank" rel="noreferrer">Actions에서 보기 <ArrowUpRight size={13} /></a>}</footer></section>
}

function MarketChangeStory({ stats, analysis }: { stats:ReturnType<typeof compareSnapshots>;analysis:Report['analysis'] }) {
  const previous = stats.previous_total
  const current = stats.total_open
  const created = stats.new_count
  const closed = stats.closed_count
  const change = stats.change
  const story = analysis?.change_story
  const topCompanies = [...(stats.by_company || [])].filter(row => (row.change || 0) > 0).sort((a, b) => (b.change || 0) - (a.change || 0)).slice(0, 3)
  const topJobs = [...(stats.by_category || [])].filter(row => (row.change || 0) > 0).sort((a, b) => (b.change || 0) - (a.change || 0)).slice(0, 3)
  const formatDrivers = (rows:typeof topCompanies) => rows.map(row => `${row.name} ${fmtChange(row.change)}`).join(' · ')
  const movement = story?.movement || (previous == null || created == null || closed == null
    ? '비교 가능한 이전 데이터가 쌓이면 신규·종료·순변화가 연결되어 표시됩니다.'
    : `${previous.toLocaleString()}건에서 신규 ${created.toLocaleString()}건이 더해지고 종료 ${closed.toLocaleString()}건이 빠져 ${current.toLocaleString()}건이 됐습니다.`)
  const drivers = story?.drivers || [topCompanies.length ? `회사: ${formatDrivers(topCompanies)}` : '', topJobs.length ? `직무: ${formatDrivers(topJobs)}` : ''].filter(Boolean).join(' / ') || '뚜렷한 증가 주도 항목이 확인되지 않았습니다.'
  const background = story?.background || (analysis ? analysis.market_comment : '공고 증감만으로 원인을 단정하지 않습니다. GPT 리포트를 생성하면 관련 뉴스와 공고를 대조한 배경이 표시됩니다.')
  const implication = story?.implication || analysis?.watchlist?.[0] || '다음 기간에도 같은 회사와 직무의 증가가 유지되는지 확인해야 일시적 변동과 지속 신호를 구분할 수 있습니다.'
  const steps = [
    ['01', '변화가 만들어진 과정', movement],
    ['02', '변화를 주도한 곳', drivers],
    ['03', '확인된 배경', background],
    ['04', '해석과 다음 신호', implication],
  ]
  return <section className="market-story">
    <header><div><span>MARKET CHANGE STORY</span><h2>이번 달 변화는 어떻게 만들어졌나</h2></div><strong className={(change || 0) >= 0 ? 'up' : 'down'}>{fmtChange(change)}</strong></header>
    <div className="change-equation">
      <div><span>이전 공고</span><b>{previous == null ? '-' : previous.toLocaleString()}건</b></div><i>+</i>
      <div className="created"><span>신규</span><b>{created == null ? '-' : created.toLocaleString()}건</b></div><i>−</i>
      <div className="closed"><span>종료</span><b>{closed == null ? '-' : closed.toLocaleString()}건</b></div><i>=</i>
      <div className="current"><span>현재 공고</span><b>{current.toLocaleString()}건</b></div>
    </div>
    <div className="story-steps">{steps.map(([number, title, text]) => <article key={number}><em>{number}</em><div><h3>{title}</h3><p>{text}</p></div></article>)}</div>
    {!analysis && <small className="story-status"><Sparkles size={14} /> 수치 기반 변화 과정은 표시됐습니다. 원인과 의미는 GPT 리포트 생성 후 근거와 함께 보강됩니다.</small>}
  </section>
}

function DataQuality({ data }: { data:Data }) {
  const quality = dataQuality(data.snapshot, data.categoryHistory.taxonomy || {}, data.report.statistics?.total_open)
  const periods = Object.keys(data.snapshots).sort()
  const failedSources = (data.status.sources || []).filter(source => source.status !== 'success')
  const groupRows = Object.entries(data.companyGroups.groups || {}).map(([name, detail]) => ({ name, members: detail.members.filter(member => data.snapshot.jobs.some(job => job.company.includes(member))) })).filter(row => row.members.length)
  const warnings = [
    quality.duplicateIds ? `중복 공고 ID ${quality.duplicateIds}건` : '',
    quality.noCategory ? `대분류 누락 ${quality.noCategory}건` : '',
    quality.otherCategory ? `기타 직무 분류 ${quality.otherCategory}건` : '',
    quality.reportMismatch ? `리포트와 최신 스냅샷 ${Math.abs(quality.reportMismatch)}건 차이` : '',
    failedSources.length ? `수집 실패·비활성 소스 ${failedSources.length}개` : '',
  ].filter(Boolean)
  return <section><PageTitle eyebrow="DATA RELIABILITY" title="데이터 품질 진단" description="채용 통계와 리포트가 어떤 상태인지 숫자로 확인하세요." />
    <div className="quality-hero"><div className={`quality-score ${quality.score >= 95 ? 'good' : quality.score >= 85 ? 'warn' : 'bad'}`}><span>DATA QUALITY SCORE</span><strong>{quality.score}</strong><small>/ 100</small></div><div><h2>{quality.score >= 95 ? '현재 데이터는 안정적이에요' : '확인이 필요한 데이터가 있어요'}</h2><p>중복, 분류 누락, 필드 완성도와 리포트 정합성을 기준으로 계산했습니다. 점수는 데이터 신뢰도 점검용이며 채용시장 자체의 품질을 의미하지 않습니다.</p></div></div>
    <div className="quality-grid"><QualityMetric label="중복 공고 ID" value={quality.duplicateIds} unit="건" ok={!quality.duplicateIds} /><QualityMetric label="대분류 누락" value={quality.noCategory} unit="건" ok={!quality.noCategory} /><QualityMetric label="기타 직무 분류" value={quality.otherCategory} unit="건" ok={!quality.otherCategory} /><QualityMetric label="지역 미확인" value={quality.missingLocation} unit="건" ok={!quality.missingLocation} /><QualityMetric label="경력 미확인" value={quality.missingCareer} unit="건" ok={!quality.missingCareer} /><QualityMetric label="고용형태 미확인" value={quality.missingEmployment} unit="건" ok={!quality.missingEmployment} /></div>
    <div className="quality-columns"><Panel eyebrow="AUTOMATED CHECK" title="자동 진단 결과">{warnings.length ? <ul className="quality-warnings">{warnings.map(item => <li key={item}><AlertCircle size={15} />{item}</li>)}</ul> : <div className="quality-ok"><CheckCircle2 size={24} /><div><b>중요한 정합성 오류가 없습니다.</b><p>최신 스냅샷과 리포트의 전체 공고 수도 일치합니다.</p></div></div>}<dl className="quality-details"><div><dt>최신 스냅샷</dt><dd>{data.snapshot.period} · {data.snapshot.jobs.length.toLocaleString()}건</dd></div><div><dt>보유 월간 데이터</dt><dd>{periods.length}개 · {periods.join(', ')}</dd></div><div><dt>수집 완료</dt><dd>{formatDateTime(data.status.finished_at)}</dd></div><div><dt>GPT 리포트</dt><dd>{data.report.status}{data.report.generated_at ? ` · ${formatDateTime(data.report.generated_at)}` : ''}</dd></div><div><dt>뉴스 근거</dt><dd>{(data.report.news || []).length.toLocaleString()}건</dd></div></dl></Panel>
      <Panel eyebrow="ENTITY NORMALIZATION" title="회사 그룹 매핑"><p className="panel-description">법인별 수치를 보존하면서 그룹 보기에서만 아래 명칭을 합산합니다.</p><div className="group-map-list">{groupRows.map(row => <div key={row.name}><b>{row.name}</b><span>{row.members.join(' · ')}</span></div>)}</div></Panel></div>
    {quality.unknownSubs.length ? <div className="data-warning"><AlertCircle size={20} /><div><b>분류표에 없는 소분류가 있습니다.</b><p>{quality.unknownSubs.join(', ')}</p></div></div> : null}
  </section>
}

function QualityMetric({ label, value, unit, ok }: {label:string;value:number;unit:string;ok:boolean}) {
  return <article className={`quality-metric${ok ? ' ok' : ''}`}><span>{label}</span><strong>{value.toLocaleString()}<small>{unit}</small></strong><b>{ok ? '정상' : '확인 필요'}</b></article>
}

function StructuredReport({ analysis, data, report }: { analysis: NonNullable<Report['analysis']>; data:Data;report:Report }) {
  const jobs = new Map((report.job_examples || data.snapshot.jobs).map(job => [job.id, job]))
  const news = new Map((report.news || []).map(item => [item.url, item]))
  const companyStats = new Map<string, {current:number;previous:number|null;change:number|null}>((report.statistics?.by_company || []).map((row:{name:string;current:number;previous:number|null;change:number|null}) => [row.name, row]))
  const evidenceCounts = ['직접 근거', '관련 가능성', '근거 부족'].map(level => ({ level, count: analysis.news_signals.filter(item => item.evidence_level === level).length }))
  return <>
    <div className="section-heading compact"><div><span>JOB SIGNAL</span><h2>직무별 애널리스트 해설</h2></div></div>
    <div className="insight-grid">{analysis.job_insights.map(item => <article className="insight-card" key={`${item.name}-${item.direction}`}><div><span>{item.name}</span><b className={item.direction === '강세' ? 'positive' : item.direction === '약세' ? 'negative' : 'neutral'}>{item.direction}</b></div><p>{item.comment}</p></article>)}</div>

    <div className="section-heading compact"><div><span>COMPANY MOMENTUM</span><h2>주요 회사 채용 변화</h2></div></div>
    <div className="company-insight-grid">{analysis.company_insights.map(item => {
      const stat = companyStats.get(item.name)
      const linkedJobs = item.job_ids.map(id => jobs.get(id)).filter(Boolean) as Job[]
      const linkedNews = item.news_urls.map(url => news.get(url)).filter(Boolean) as NonNullable<Report['news']>
      return <article className="company-insight-card" key={item.name}><header><div><span>{item.direction} · {item.evidence_level}</span><h3>{item.name}</h3></div><ChangeBadge value={stat?.change ?? null} large /></header><p>{item.comment}</p><div className="source-links">{linkedJobs.map(job => <a href={job.url} target="_blank" rel="noreferrer" key={job.id}><BriefcaseBusiness size={14} />{job.title}<ArrowUpRight size={13} /></a>)}{linkedNews.map(article => <a href={article.url} target="_blank" rel="noreferrer" key={article.url}><Newspaper size={14} />{article.title}<ArrowUpRight size={13} /></a>)}</div></article>
    })}</div>

    <div className="section-heading compact"><div><span>NEWS & HIRING SIGNAL</span><h2>뉴스와 채용 변화</h2></div><b>{analysis.news_signals.length}개 주요 신호</b></div>
    {analysis.news_signals.length ? <><div className="evidence-overview"><div><b>근거 강도</b><span>채용 발표처럼 직접 연결된 경우만 가장 높은 단계로 표시합니다.</span></div>{evidenceCounts.map(item => <div className={`evidence-count ${item.level === '직접 근거' ? 'confirmed' : item.level === '관련 가능성' ? 'possible' : 'weak'}`} key={item.level}><span>{item.level}</span><b>{item.count}건</b></div>)}</div><div className="signal-grid">{analysis.news_signals.map((signal, index) => <article className="signal-card" key={`${signal.company}-${index}`}><div><span>{signal.company || '업계'}</span><b className={`evidence ${signal.evidence_level === '직접 근거' ? 'confirmed' : signal.evidence_level === '관련 가능성' ? 'possible' : ''}`}>{signal.evidence_level}</b></div><h3>{signal.headline}</h3><p>{signal.comment}</p><EvidenceScale level={signal.evidence_level} /><div className="source-links">{signal.news_urls.map(url => { const article = news.get(url); return article ? <a href={url} target="_blank" rel="noreferrer" key={url}><Newspaper size={14} />{article.title}<ArrowUpRight size={13} /></a> : null })}</div></article>)}</div></> : <div className="data-warning"><AlertCircle size={20} /><div><b>채용 변화와 연결할 주요 뉴스가 없습니다.</b><p>근거가 부족한 원인은 추정하지 않습니다.</p></div></div>}

    <div className="report-bottom-grid"><article className="watch-card"><span>NEXT WATCHLIST</span><h2>다음 기간 관찰 포인트</h2><ol>{analysis.watchlist.map(item => <li key={item}>{item}</li>)}</ol></article><details className="limitations-card"><summary>데이터 한계와 해석 주의사항</summary><ul>{analysis.limitations.map(item => <li key={item}>{item}</li>)}</ul></details></div>
  </>
}

function EvidenceScale({ level }: { level:'직접 근거'|'관련 가능성'|'근거 부족' }) {
  const active = level === '직접 근거' ? 3 : level === '관련 가능성' ? 2 : 1
  return <div className={`evidence-scale level-${active}`} aria-label={`뉴스와 채용 연결 근거: ${level}`}><div>{['근거 부족', '관련 가능성', '직접 근거'].map((label, index) => <span className={index + 1 <= active ? 'active' : ''} key={label}><i />{label}</span>)}</div><p>{level === '직접 근거' ? '직접적인 채용 발표와 공고 변화가 일치합니다.' : level === '관련 가능성' ? '회사·프로젝트·시점이 연결되지만 인과는 확인되지 않았습니다.' : '같은 회사의 소식만으로 채용 변화의 원인을 판단하지 않습니다.'}</p></div>
}

function ReportMethod({ report }: { report: Report }) {
  const method = report.methodology
  if (!method) return null
  const e = method.evidence
  return <section className="method-card"><div className="method-heading"><div><span>ANALYSIS TRANSPARENCY</span><h2>분석 근거와 작성 기준</h2></div><b>프롬프트 {method.prompt_version}</b></div>
    <div className="evidence-grid"><div><span>비교 기간</span><b>{e.baseline_period || '기준 없음'} → {e.current_period || report.period}</b></div><div><span>오픈 공고</span><b>{e.previous_open_jobs?.toLocaleString() || '-'}건 → {e.current_open_jobs?.toLocaleString() || '-'}건</b></div><div><span>AI에 전달한 근거</span><b>공고 {e.job_examples_sent} · 뉴스 {e.news_sent_to_model}</b></div><div><span>뉴스 검토 범위</span><b>{e.news_date_from || '-'} ~ {e.news_date_to || '-'}</b></div></div>
    <p className="input-description">{method.input_description}</p><ul>{method.rules.map(rule => <li key={rule}>{rule}</li>)}</ul>
    <details><summary>GPT에 전달하는 전체 프롬프트 보기</summary><pre>{method.system_prompt}</pre></details>
  </section>
}

function ReportMarkdown({ markdown }: { markdown: string }) {
  const lines = markdown.replace(/\bnull\b/gi, '비교 데이터 없음').replace(/\\([*|`#])/g, '$1').split('\n')
  const blocks: React.ReactNode[] = []
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim()
    if (line.startsWith('|') && lines[index + 1]?.trim().match(/^\|?[\s:|-]+\|?$/)) {
      const rows:string[][] = []
      const headers = splitTableRow(line)
      index += 2
      while (index < lines.length && lines[index].trim().startsWith('|')) rows.push(splitTableRow(lines[index++]))
      blocks.push(<div className="report-table-wrap" key={`table-${index}`}><table><thead><tr>{headers.map((cell, i) => <th key={i}>{renderInline(cell)}</th>)}</tr></thead><tbody>{rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}>{renderInline(cell)}</td>)}</tr>)}</tbody></table></div>)
      continue
    }
    index += 1
    if (!line) continue
    const content = line.startsWith('### ') ? line.slice(4) : line.startsWith('## ') ? line.slice(3) : line.startsWith('# ') ? line.slice(2) : line.startsWith('> ') ? line.slice(2) : line.replace(/^[-*•]\s+/, '')
    const rendered = renderInline(content)
    if (line.startsWith('### ')) blocks.push(<h4 key={index}>{rendered}</h4>)
    else if (line.startsWith('## ')) blocks.push(<h3 key={index}>{rendered}</h3>)
    else if (line.startsWith('# ')) blocks.push(<h2 key={index}>{rendered}</h2>)
    else if (line.startsWith('> ')) blocks.push(<blockquote key={index}>{rendered}</blockquote>)
    else if (/^[-*•]\s+/.test(line)) blocks.push(<p className="report-bullet" key={index}>• {rendered}</p>)
    else blocks.push(<p key={index}>{rendered}</p>)
  }
  return <>{blocks}</>
}

function renderInline(text: string) {
  const pattern = /\[([^\]]+)]\((https?:\/\/[^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g
  const nodes: React.ReactNode[] = []
  let cursor = 0, match: RegExpExecArray | null
  while ((match = pattern.exec(text))) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index))
    if (match[1]) nodes.push(<a href={match[2]} target="_blank" rel="noreferrer" key={`${match.index}-${match[2]}`}>{match[1]}</a>)
    else if (match[3]) nodes.push(<strong key={`strong-${match.index}`}>{match[3]}</strong>)
    else nodes.push(<code key={`code-${match.index}`}>{match[4]}</code>)
    cursor = match.index + match[0].length
  }
  if (cursor < text.length) nodes.push(text.slice(cursor))
  return nodes
}

function splitTableRow(line:string) { return line.replace(/^\||\|$/g, '').split('|').map(cell => cell.trim()) }

function ComparisonControl({ periods, baseline, current, setBaseline, setCurrent }: {periods:string[];baseline:string;current:string;setBaseline:(value:string)=>void;setCurrent:(value:string)=>void}) {
  return <div className="comparison-control"><div><Database size={17} /><span>비교 기간</span></div><label><small>이전</small><select value={baseline} onChange={event => setBaseline(event.target.value)}>{periods.filter(period => period < current).map(period => <option key={period}>{period}</option>)}</select></label><i>→</i><label><small>현재</small><select value={current} onChange={event => setCurrent(event.target.value)}>{periods.filter(period => period > baseline).map(period => <option key={period}>{period}</option>)}</select></label><b>{baseline} 대비 {current}</b></div>
}

function PageTitle({ eyebrow, title, description, count, countLabel = '개 공고' }: { eyebrow: string; title: string; description: string; count?: number; countLabel?: string }) {
  return <div className="page-title"><div><span>{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{count !== undefined && <div className="page-count"><strong>{count.toLocaleString()}</strong><span>{countLabel}</span></div>}</div>
}

function Kpi({ icon: Icon, label, value, sub, primary = false }: { icon: typeof BriefcaseBusiness; label: string; value: string; sub: string; primary?: boolean }) {
  return <div className={`kpi${primary ? ' primary' : ''}`}><div><span>{label}</span><Icon size={19} /></div><strong>{value}</strong><small>{sub}</small></div>
}

function Panel({ eyebrow, title, children, className = '' }: { eyebrow?: string; title?: string; children: React.ReactNode; className?: string }) {
  return <div className={`panel ${className}`}>{title && <div className="panel-title">{eyebrow && <span>{eyebrow}</span>}<h3>{title}</h3></div>}{children}</div>
}

function Trend({ history }: { history: History }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [range, setRange] = useState(6)
  const gradientId = `trend-fill-${useId().replace(/:/g, '')}`
  if (!history.months.length) return <Empty title="아직 추이 데이터가 없어요" text="다음 월간 스냅샷부터 변화가 표시돼요." />
  const months = history.months.slice(-Math.min(range, history.months.length))
  const values = months.map(row => row.total_open)
  const min = Math.min(...values), max = Math.max(...values), spread = Math.max(1, max - min)
  const floor = Math.max(0, min - spread * .35), ceiling = max + spread * .25
  const plotLeft = 58, plotRight = 730, plotWidth = plotRight - plotLeft
  const x = (index:number) => plotLeft + index * (plotWidth / Math.max(1, values.length - 1))
  const y = (value:number) => 22 + (ceiling - value) / Math.max(1, ceiling - floor) * 200
  const points = values.map((value, index) => `${x(index)},${y(value)}`).join(' ')
  const area = `${plotLeft},222 ${points} ${x(values.length - 1)},222`
  const gridValues = [0, 1, 2, 3].map(index => Math.round(floor + (ceiling - floor) * index / 3)).reverse()
  const active = activeIndex == null ? null : months[activeIndex]
  const hitWidth = plotWidth / Math.max(1, values.length - 1)
  return <div className="trend-shell">{history.months.length > 3 && <div className="trend-range">{[3, 6, 12].filter(value => value <= history.months.length || value === 6).map(value => <button className={range === value ? 'active' : ''} onClick={() => { setRange(value); setActiveIndex(null) }} key={value}>{value}개월</button>)}</div>}<div className="chart interactive-chart" onMouseLeave={() => setActiveIndex(null)}><svg className="trend-svg" viewBox="0 0 760 270" preserveAspectRatio="xMidYMid meet" role="img" aria-label="월별 채용공고 추이"><defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3182f6" stopOpacity=".3" /><stop offset="1" stopColor="#3182f6" stopOpacity="0" /></linearGradient></defs>{gridValues.map(value => <g key={value}><line x1={plotLeft} x2={plotRight} y1={y(value)} y2={y(value)} /><text x="0" y={y(value) + 4}>{value.toLocaleString()}</text></g>)}<polygon points={area} fill={`url(#${gradientId})`} /><polyline points={points} /><g>{months.map((row, index) => <g key={row.month}><circle className={activeIndex === index ? 'active' : ''} cx={x(index)} cy={y(row.total_open)} r={activeIndex === index ? 7 : 5} /><text className="x-label" x={x(index)} y="252" textAnchor={index === 0 ? 'start' : index === months.length - 1 ? 'end' : 'middle'}>{row.month}</text><rect className="trend-hit-box" x={values.length === 1 ? plotLeft : Math.max(plotLeft, x(index) - hitWidth / 2)} y="0" width={values.length === 1 ? plotWidth : Math.min(hitWidth, plotRight - Math.max(plotLeft, x(index) - hitWidth / 2))} height="230" tabIndex={0} aria-label={`${row.month} 오픈 공고 ${row.total_open.toLocaleString()}건`} onMouseEnter={() => setActiveIndex(index)} onFocus={() => setActiveIndex(index)} onBlur={() => setActiveIndex(null)} /></g>)}</g>{activeIndex != null && <line className="trend-guide" x1={x(activeIndex)} x2={x(activeIndex)} y1="12" y2="222" />}</svg>{active && <div className={`chart-tooltip${activeIndex === 0 ? ' edge-left' : activeIndex === values.length - 1 ? ' edge-right' : ''}`} style={{ left: `${x(activeIndex!) / 760 * 100}%` }}><b>{active.month}</b><strong>오픈 공고 {active.total_open.toLocaleString()}건</strong>{active.new_count != null && <span>신규 {active.new_count.toLocaleString()}건</span>}{active.closed_count != null && <span>종료 {active.closed_count.toLocaleString()}건</span>}</div>}</div></div>
}

function RankList({ rows, to }: { rows: { name: string; count: number; description?: string | null }[]; to: string }) {
  return <div className="rank-list">{rows.map((row, i) => <NavLink to={to} key={row.name}><em>{i + 1}</em><span><b>{row.name}</b>{row.description && <small>{row.description}</small>}</span><strong>{row.count.toLocaleString()}</strong><ChevronRight size={16} /></NavLink>)}</div>
}

function Bars({ rows }: { rows: { name: string; count: number }[] }) {
  const max = rows[0]?.count || 1
  return <div className="bars">{rows.map(row => <div key={row.name}><span>{row.name}</span><div><i style={{ width: `${row.count / max * 100}%` }} /></div><b>{row.count.toLocaleString()}</b></div>)}</div>
}

function DeltaBars({ rows }: { rows: { name:string;change:number|null;current:number;previous:number|null }[] }) {
  const max = Math.max(1, ...rows.map(row => Math.abs(row.change || 0)))
  return <div className="delta-bars">{rows.map(row => <div className="tooltip-row" tabIndex={0} key={row.name}><span title={row.name}>{row.name}</span><div className="delta-track"><i className={(row.change || 0) >= 0 ? 'up' : 'down'} style={{ width: `${Math.max(3, Math.abs(row.change || 0) / max * 100)}%` }} /></div><ChangeBadge value={row.change} /><span className="bar-tooltip"><b>{row.name}</b><em>{row.previous == null ? '이전 기준 없음' : `${row.previous.toLocaleString()}건 → `}{row.current.toLocaleString()}건</em><strong>{fmtChange(row.change)}</strong></span></div>)}</div>
}

function ComparisonBars({ previous, current, labels }: { previous:number|null;current:number;labels:[string,string] }) {
  const max = Math.max(previous || 0, current || 0, 1)
  return <div className="comparison-bars">{[[labels[0], previous], [labels[1], current]].map(([label, value], index) => <div className="tooltip-row" tabIndex={0} key={String(label)}><span>{label}</span><div><i className={index ? 'current' : ''} style={{ width: `${Number(value || 0) / max * 100}%` }} /></div><b>{value == null ? '-' : Number(value).toLocaleString()}건</b><span className="bar-tooltip"><b>{label}</b><strong>{value == null ? '비교 데이터 없음' : `${Number(value).toLocaleString()}건`}</strong></span></div>)}</div>
}

function NewsCards({ news, company, change }: { news:NonNullable<Report['news']>;company?:string;change?:number|null }) {
  return <div className="news-grid">{news.map(item => <a className="news-card" href={item.url} target="_blank" rel="noreferrer" key={item.url}><div><span>{item.issue_type || '업계뉴스'}</span><time>{item.published_at || '날짜 미확인'}</time></div><h3>{item.title}</h3><p>{item.summary || '원문에서 자세한 내용을 확인하세요.'}</p>{company && <small>{company} 공고 {fmtChange(change ?? null)} · 뉴스와의 인과는 원문 확인 필요</small>}<b>{item.source} <ArrowUpRight size={14} /></b></a>)}</div>
}

function JobCards({ jobs, detailed = false, signals = {} }: { jobs: Job[]; detailed?: boolean; signals?:Record<string,string[]> }) {
  return <div className={`job-list${detailed ? ' detailed' : ''}`}>{jobs.map(job => <a className="job-card" href={job.url} target="_blank" rel="noreferrer" key={job.id}><div className="job-company"><Logo name={job.company} url={job.logo_url} /><span><b>{job.company}</b><small>{job.representative_game || '대표게임 정보 없음'}</small></span>{signals[job.id]?.length ? <div className="job-signals">{signals[job.id].map(signal => <em className={signal === '재게시' ? 'repost' : ''} key={signal}>{signal}</em>)}</div> : null}</div><div className="job-content"><h3>{job.title}</h3><div className="tags">{majorCategories(job).map(category => <span key={category}>{category}</span>)}{subCategories(job).slice(0, 3).map(category => <span className="subtag" key={category}>{category}</span>)}</div><div className="job-meta"><span><BriefcaseBusiness size={14} />{job.career || '경력 미확인'}</span><span><MapPin size={14} />{job.location || '지역 미확인'}</span><span><CalendarDays size={14} />{job.always_open ? '상시채용' : job.deadline || '마감일 미확인'}</span></div></div><span className="open-icon"><ArrowUpRight size={18} /></span></a>)}</div>
}

function Pagination({ page, total, setPage }: { page:number; total:number; setPage:(page:number)=>void }) {
  if (total <= 1) return null
  const pages = pageWindow(page, total)
  const move = (next:number) => { setPage(Math.max(1, Math.min(total, next))); window.scrollTo({ top: 180, behavior: 'smooth' }) }
  return <nav className="pagination" aria-label="공고 페이지 이동"><button onClick={() => move(1)} disabled={page === 1} aria-label="첫 페이지"><ChevronsLeft size={18} /></button><button onClick={() => move(page - 1)} disabled={page === 1} aria-label="이전 페이지"><ChevronLeft size={18} /></button>{pages.map(number => <button className={number === page ? 'active' : ''} onClick={() => move(number)} aria-current={number === page ? 'page' : undefined} key={number}>{number}</button>)}<button onClick={() => move(page + 1)} disabled={page === total} aria-label="다음 페이지"><ChevronRight size={18} /></button><button onClick={() => move(total)} disabled={page === total} aria-label="마지막 페이지"><ChevronsRight size={18} /></button><span>{page} / {total}</span></nav>
}

function Profile({ label, value, wide = false, highlight = false }: { label: string; value?: string | null; wide?: boolean; highlight?: boolean }) {
  return <div className={`${wide ? 'wide ' : ''}${highlight ? 'highlight' : ''}`}><span>{label}</span><b>{value || '정보 없음'}</b></div>
}

function ChangeBadge({ value, large = false }: { value:number|null; large?:boolean }) {
  if (value == null) return <span className={`change-badge neutral${large ? ' large' : ''}`}>기준 없음</span>
  if (value === 0) return <span className={`change-badge neutral${large ? ' large' : ''}`}>— 0</span>
  return <span className={`change-badge ${value > 0 ? 'up' : 'down'}${large ? ' large' : ''}`}>{value > 0 ? '▲' : '▼'} {Math.abs(value).toLocaleString()}</span>
}

function Select({ value, set, label, values }: { value: string; set: (value: string) => void; label: string; values: (string | null)[] }) {
  return <select value={value} onChange={e => set(e.target.value)}><option value="">{label}</option>{[...new Set(values.filter(Boolean) as string[])].sort().map(v => <option key={v}>{v}</option>)}</select>
}

function Logo({ name, url }: { name: string; url: string | null }) {
  const [failed, setFailed] = useState(false)
  return url && !failed ? <img className="logo" src={url.replaceAll('\\', '/')} alt={`${name} 로고`} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : <span className="logo fallback">{name.slice(0, 1)}</span>
}

function Empty({ title, text, icon: Icon }: { title: string; text: string; icon?: typeof FileText }) {
  return <div className="empty">{Icon && <span><Icon size={26} /></span>}<b>{title}</b><p>{text}</p></div>
}

function countCategories(jobs: Job[]) {
  const counts: Record<string, number> = {}
  jobs.forEach(job => majorCategories(job).forEach(category => { counts[category] = (counts[category] || 0) + 1 }))
  return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}

function countSubCategories(jobs: Job[]) {
  const counts: Record<string, number> = {}
  jobs.forEach(job => subCategories(job).forEach(category => { counts[category] = (counts[category] || 0) + 1 }))
  return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}

function countSubCategoriesForMajor(jobs:Job[], major:string, taxonomy:Record<string,string[]>) {
  const counts:Record<string,number> = {}
  jobs.forEach(job => subCategoriesForMajor(job, major, taxonomy).forEach(category => { counts[category] = (counts[category] || 0) + 1 }))
  return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}

function majorCategories(job: Job) { return job.job_major_categories?.length ? job.job_major_categories : job.categories }
function subCategories(job: Job) { return job.job_subcategories?.length ? job.job_subcategories : job.original_categories }
function subCategoriesForMajor(job:Job, major:string, taxonomy:Record<string,string[]>) {
  const allowed = new Set(taxonomy[major] || [])
  return subCategories(job).filter(value => allowed.has(value))
}

function movementRows(rows:{name:string;current:number;previous:number|null;change:number|null}[]) {
  return [...rows].filter(row => row.change != null).sort((a, b) => Math.abs(b.change || 0) - Math.abs(a.change || 0))
}

function matchCompanyNews(company:string, news:NonNullable<Report['news']>) {
  const needle = company.replace(/\(주\)|㈜|주식회사|\s/g, '').toLowerCase()
  return news.filter(item => `${item.title} ${item.summary || ''} ${(item.companies || []).join(' ')}`.replace(/\s/g, '').toLowerCase().includes(needle))
}

function jobSignals(report:Report) {
  const result:Record<string,string[]> = {}
  for (const id of report.statistics?.new_ids || []) (result[id] ||= []).push('신규')
  for (const row of report.statistics?.reposted || []) (result[row.current_id] ||= []).push('재게시')
  return result
}

function splitValues(value:string|null) { return (value || '').split(',').map(item => item.trim()).filter(Boolean) }

function groupBy<T>(items: T[], getKey: (item: T) => string) {
  return items.reduce<Record<string, T[]>>((result, item) => { (result[getKey(item)] ??= []).push(item); return result }, {})
}

function downloadJobsCsv(jobs:Job[]) {
  const safe = (value:unknown) => {
    const text = String(value ?? '').replaceAll('"', '""')
    const guarded = /^[=+\-@]/.test(text) ? `'${text}` : text
    return `"${guarded}"`
  }
  const headers = ['공고 ID','회사','공고명','대분류','소분류','경력','고용형태','지역','등록일','마감일','URL']
  const rows = jobs.map(job => [job.id, job.company, job.title, majorCategories(job).join(' / '), subCategories(job).join(' / '), job.career, job.employment_type, job.location, job.posted_at, job.always_open ? '상시채용' : job.deadline, job.url])
  const csv = '\ufeff' + [headers, ...rows].map(row => row.map(safe).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type:'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `gamejob-openings-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function fmtChange(value: number | null) { return value == null ? '기준 없음' : `${value > 0 ? '+' : ''}${value.toLocaleString()}건` }
function formatDate(value: string) { return new Date(value).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) }
function formatDateTime(value: string) { return new Date(value).toLocaleString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
