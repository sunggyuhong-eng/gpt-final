import type { CategoryHistory, CompanyGroups, History, Report, ReportArchive, Snapshot, Status, TalentHistory } from './types'

type DataBundle = { version:1; files:Record<string, unknown>; downloads:Record<string,string> }
const UPSTREAM = 'https://raw.githubusercontent.com/sunggyuhong-eng/gpt-final/main/'
let liveSource = false
const requestVersion = Date.now().toString()
const asset = (path:string) => {
  const url = new URL(path, window.location.href.split('#')[0])
  url.searchParams.set('v', requestVersion)
  return url.toString()
}
async function load<T>(path:string):Promise<T> {
  const response = await fetch(asset(path), { cache:'no-store', signal:AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`${path} 로드 실패 (${response.status})`)
  return response.json()
}
let bundled:DataBundle|null = null
let pendingBundle:Promise<DataBundle>|null = null
function loadBundle():Promise<DataBundle> {
  if (!pendingBundle) pendingBundle = load<DataBundle>('gamejob-data.json').then(value => {
    if (value.version !== 1 || !value.files) throw new Error('게임잡 데이터 묶음 형식을 확인해 주세요.')
    return value
  }).catch(error => { pendingBundle = null; throw error })
  return pendingBundle
}
function fromBundle<T>(bundle:DataBundle,path:string):T {
  if (!(path in bundle.files)) throw new Error(`게임잡 데이터 묶음에 ${path} 파일이 없습니다.`)
  return bundle.files[path] as T
}
export function downloadUrl(path:string) { return liveSource ? new URL(path,UPSTREAM).href : bundled?.downloads?.[path] || path }
export async function loadTalentHistory():Promise<TalentHistory> {
  const path = 'data/talent-history.json'
  if (liveSource) {
    try { return await load<TalentHistory>(new URL(path,UPSTREAM).href) } catch { /* older upstream */ }
  }
  try { return await load<TalentHistory>(path) }
  catch { return fromBundle<TalentHistory>(bundled || await loadBundle(), path) }
}
export async function loadReport(path:string):Promise<Report> {
  if (liveSource) return load<Report>(new URL(path,UPSTREAM).href)
  if (bundled) {
    // Each refresh reads the latest bundle rather than a stale cached report.
    const value = await load<DataBundle>('gamejob-data.json')
    return fromBundle<Report>(value,path)
  }
  try { return await load<Report>(path) }
  catch { return fromBundle<Report>(await loadBundle(),path) }
}
async function readAll(read:<T>(path:string)=>Promise<T>) {
  const [snapshot,history,categoryHistory,report,status,companyGroups,reportArchive] = await Promise.all([
    read<Snapshot>('data/latest.json'), read<History>('data/history-summary.json'),
    read<CategoryHistory>('data/category-history.json'), read<Report>('data/reports/latest.json'),
    read<Status>('data/collection-status.json'), read<CompanyGroups>('data/company-groups.json'),
    read<ReportArchive>('data/reports/archive.json').catch(()=>({reports:[]}))
  ])
  const periods = [...new Set(categoryHistory.periods.map(item=>item.period))]
  const entries = await Promise.all(periods.map(async period=>[period,await read<Snapshot>(`data/snapshots/${period}.json`)] as const))
  return {snapshot,history,categoryHistory,report,status,companyGroups,reportArchive,snapshots:Object.fromEntries(entries)}
}
export async function loadAll() {
  try {
    const result = await readAll(<T>(path:string)=>load<T>(new URL(path,UPSTREAM).href))
    liveSource = true; bundled = null
    return {...result, sourceInfo:{live:true,message:'원본 자동 갱신 연결'}}
  } catch { liveSource = false }
  try {
    const result = await readAll(load)
    bundled = null
    return {...result, sourceInfo:{live:false,message:'자동 갱신 원본 연결 실패 · 보관 자료 표시'}}
  } catch {
    try {
      const bundle = await loadBundle()
      const result = await readAll(async <T>(path:string)=>fromBundle<T>(bundle,path))
      bundled = bundle
      return {...result, sourceInfo:{live:false,message:'자동 갱신 원본 연결 실패 · 보관 자료 표시'}}
    } catch {
      throw new Error('게임잡 데이터를 불러오지 못했습니다. index.html과 gamejob-data.json을 같은 위치에 업로드해 주세요.')
    }
  }
}
