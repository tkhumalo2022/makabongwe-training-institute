"use client";

import { AdminRequestError, readAdminJson as parse, readAdminSession } from "../lib/admin-client-session";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import AdminOverview from "./admin-overview";
import InstitutePanel from "./institute-panel";

type Programme = {
  id: number; slug: string; title: string; description: string;
  department: string; duration: string; delivery_mode: string; location: string;
  available_intake: string | null; image_url: string | null;
  price_cents: number; registration_fee_cents: number;
  sort_order: number; is_published: boolean; is_available: boolean;
};
type Data = {
  mode: "supabase" | "local-preview" | "neon";
  programmes: Programme[]; enquiryCount: number | null;
  enrolmentCount: number | null; paymentCount: number | null;
};
type Draft = Omit<Programme, "id" | "price_cents" | "registration_fee_cents"> & {
  id?: number; price_rands: number; registration_fee_rands: number;
};
type Tab = "overview" | "programmes" | "students" | "course-spaces" | "communications" | "enrolments" | "enquiries" | "settings";
const tabs: {id: Tab; title: string; short: string}[] = [
  {id: "overview", title: "Overview", short: "01"},
  {id: "programmes", title: "Programmes", short: "02"},
  {id: "students", title: "Students", short: "03"},
  {id: "course-spaces", title: "Course spaces", short: "04"},
  {id: "communications", title: "Emails", short: "05"},
  {id: "enrolments", title: "Enrolments", short: "06"},
  {id: "enquiries", title: "Enquiries", short: "07"},
  {id: "settings", title: "Settings", short: "08"},
];
const blank: Draft = {
  slug: "", title: "", description: "", department: "Agricultural Training",
  duration: "To be confirmed", delivery_mode: "Contact learning", location: "To be confirmed",
  available_intake: null, image_url: null, price_rands: 0, registration_fee_rands: 0,
  sort_order: 10, is_published: false, is_available: false,
};

export default function AdminClient() {
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [sessionRetry, setSessionRetry] = useState(0);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [active, setActive] = useState<Tab>("overview");
  const [data, setData] = useState<Data | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState("");
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const clearSession = useCallback(() => {
    setAuthenticated(false); setData(null); setLastChecked(null); setDraft(null);
    setPassword(""); setFilter(""); setMessage(""); setActive("overview");
  }, []);
  const handleProgrammeError = useCallback((cause: unknown) => {
    if (cause instanceof AdminRequestError && cause.status === 401) {
      clearSession();
      setError("Your session ended. Sign in again to continue.");
      return;
    }
    setError(cause instanceof Error ? cause.message : "Programme data could not be refreshed.");
  }, [clearSession]);
  const reload = useCallback(async () => {
    const latest = await parse(await fetch("/api/admin/programmes", {cache:"no-store", credentials:"same-origin"})) as unknown as Data;
    setData(latest);
    setLastChecked(new Date());
    return latest;
  }, []);
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    const options: RequestInit = {cache: "no-store", credentials: "same-origin", signal: controller.signal};
    (async () => {
      try {
        const status = await readAdminSession(await fetch("/api/admin/session", options));
        if (!live) return;
        setConfigured(status.configured);
        setAuthenticated(status.authenticated);
        if (status.authenticated) {
          try {
            const next = await parse(await fetch("/api/admin/programmes", options)) as unknown as Data;
            if (live) { setData(next); setLastChecked(new Date()); }
          } catch (cause) {
            if (live) handleProgrammeError(cause);
          }
        }
      } catch (cause) {
        if (live) {
          setConfigured(null);
          setError(cause instanceof Error ? cause.message : "The admin service could not be reached. Try again.");
        }
      } finally {if (live) setChecking(false);}
    })();
    return () => {live = false; controller.abort();};
  }, [handleProgrammeError, sessionRetry]);
  // Refresh actual programme totals while the admin page is visible.
  useEffect(() => {
    if (!authenticated) return;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      void reload().catch(handleProgrammeError);
    };
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [authenticated, handleProgrammeError, reload]);
  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (configured !== true) return;
    setWorking(true); setError("");
    try {
      await parse(await fetch("/api/admin/session", {method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({password})}));
      setAuthenticated(true); setPassword("");
      try { await reload(); } catch (cause) { handleProgrammeError(cause); }
    } catch(cause) {
      setPassword("");
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    } finally {setWorking(false);}
  }
  async function logout() {
    setWorking(true); setError("");
    try {
      await parse(await fetch("/api/admin/session", {method:"DELETE", credentials:"same-origin"}));
      clearSession();
    } catch {
      setError("Sign-out could not be confirmed. Please try again.");
    } finally {setWorking(false);}
  }
  const filtered = useMemo(() => (data?.programmes || []).filter(p =>
    (p.title + " " + p.department + " " + p.location).toLowerCase().includes(filter.toLowerCase())
  ), [data, filter]);
  function edit(row: Programme) {
    setDraft({...row, price_rands: row.price_cents / 100, registration_fee_rands: row.registration_fee_cents / 100});
    setActive("programmes");setMessage("");setError("");
  }
  function startNew() {
    setDraft({...blank, sort_order: data?.programmes.length || 0});
    setActive("programmes");setMessage("");setError("");
  }
  function field<K extends keyof Draft>(name: K, value: Draft[K]) {
    setDraft(previous => previous ? {...previous, [name]: value} : previous);
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!draft) return;
    setWorking(true);setError("");setMessage("");
    try {
      const edited = draft.id !== undefined;
      const result = await parse(await fetch("/api/admin/programmes",{
        method:edited?"PATCH":"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify(draft),
      }));
      await reload();
      edit(result.programme as Programme);
      setMessage(edited ? "Programme changes saved." : "Programme added successfully.");
    } catch(cause) {handleProgrammeError(cause);}
    finally {setWorking(false);}
  }
  return (
    <main className="mk-admin">
      <div className="mk-ambient" aria-hidden="true"/>
      {checking ? <div className="mk-auth-wrap"><div className="mk-auth-card">Connecting to Makabongwe administration…</div></div> :
        !authenticated ? (
          <div className="mk-auth-wrap">
            <div className="mk-auth-intro"><div className="mk-mark"><Image src="/images/makabongwe-logo.webp" alt="Makabongwe Training Institute logo" width={48} height={48} /></div><p className="mk-eyebrow">PRIVATE WORKSPACE · MAKABONGWE</p><h1>Your training operations, <em>in one place.</em></h1><p>Prepare programmes, confirm intakes, manage publication and keep your enrolment pathway organised.</p></div>
            <form className="mk-auth-card" onSubmit={login}>
              <p className="mk-eyebrow">ADMINISTRATION ACCESS</p><h2>Welcome back.</h2>
              <label htmlFor="admin-secret">Administrator password</label>
              <input id="admin-secret" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8} placeholder="Enter your admin password"/>
              {configured === false && <p className="mk-alert" role="status">Staff sign-in is not configured for this environment. Ask the workspace owner to complete setup.</p>}
              {error && <p className="mk-alert" role="alert">{error}</p>}
              <button className="mk-primary" type="submit" disabled={working || configured !== true}>{working?"Signing in…":"Open dashboard"} <span aria-hidden="true">↗</span></button>
              {configured === null && <button type="button" className="mk-secondary" onClick={() => {setError(""); setChecking(true); setSessionRetry(value => value + 1);}}>Retry connection</button>}
              <p className="mk-muted">Authorised staff only. This dashboard is not part of the public website. See the <Link href="/privacy">privacy notice</Link> and <Link href="/cookies">cookie policy</Link>.</p>
              <Link href="/">← Back to website</Link>
            </form>
          </div>
        ) : (
          <div className="mk-shell">
            <aside className="mk-sidebar">
              <div className="mk-brand"><div className="mk-mark"><Image src="/images/makabongwe-logo.webp" alt="Makabongwe Training Institute logo" width={48} height={48} /></div><div><strong>Makabongwe</strong><small>ADMINISTRATION</small></div></div>
              <div className="mk-nav-label">WORKSPACE</div>
              <nav className="mk-nav" aria-label="Admin sections">
                {tabs.map(tab=><button key={tab.id} type="button" className={active===tab.id?"is-active":""} onClick={()=>{setActive(tab.id);setError("");setMessage("");}}>
                  <span className="mk-nav-number">{tab.short}</span>{tab.title}<span className="mk-arrow" aria-hidden="true">↗</span>
                </button>)}
              </nav>
              <div className="mk-sidebar-bottom"><p>Training institute<br/>Richards Bay, KZN</p><Link href="/programmes">Public programmes ↗</Link><Link href="/learn">Student portal ↗</Link><button type="button" onClick={logout} disabled={working}>Sign out</button></div>
            </aside>
            <div className="mk-main">
              <header className="mk-header"><div><p className="mk-eyebrow">OPERATIONS / {active.toUpperCase()}</p><p className="mk-date">Makabongwe Projects (Pty) Ltd</p></div><div className="mk-header-status"><span className="mk-dot"/><span>{data?.mode==="local-preview"?"Local programme drafts":"Programme service connected"}</span><span className="mk-last-sync">{lastChecked ? "Updated " + lastChecked.toLocaleTimeString("en-ZA", {timeZone:"Africa/Johannesburg",hour:"2-digit",minute:"2-digit",hour12:false}) + " SAST" : "Awaiting refresh"}</span><button type="button" className="mk-header-refresh" onClick={() => void reload().catch(() => setError("Programme data could not be refreshed."))}>Refresh</button></div></header>
              {data?.mode==="local-preview" && <div className="mk-preview-note" role="note"><strong>LOCAL PREVIEW.</strong> Programme edits and student registrations stay in this local workspace. Nothing changes on the live website or payment system.</div>}
              {error && <div className="mk-alert" role="alert">{error}</div>}
              {message && <div className="mk-success" role="status">{message}</div>}
              {active==="overview" && <AdminOverview data={data} onNew={startNew} onEdit={edit} onNavigate={setActive} />}
              {active==="programmes" && <section className="mk-section">
                <div className="mk-headline mk-headline-row"><div><p className="mk-eyebrow">PROGRAMME MANAGEMENT</p><h1>Programmes <em>& intakes.</em></h1><p>Create, edit, publish and manage your training catalogue.</p></div><button className="mk-primary" type="button" onClick={startNew}>+ Add programme</button></div>
                <div className="mk-editor-layout">
                  <div className="mk-panel mk-list-panel"><label className="mk-search-label" htmlFor="search-programmes">SEARCH PROGRAMMES</label><input id="search-programmes" type="search" placeholder="Search name, location, department…" value={filter} onChange={e=>setFilter(e.target.value)}/>
                    <p className="mk-list-total">{filtered.length} programme{filtered.length===1?"":"s"}</p>
                    {filtered.map((p)=><button key={p.id} type="button" onClick={()=>edit(p)} className={"mk-list-item "+(draft?.id===p.id?"selected":"")}><strong>{p.title}</strong><span>{p.department} · {p.location}</span><small className={p.is_published?"published":""}>{p.is_published?"Published":"Draft"}{p.is_available?" · Enrolment open":""}</small></button>)}
                    {filtered.length===0 && <p className="mk-muted">No matching programmes.</p>}
                  </div>
                  <div className="mk-panel mk-editor">{draft ? <form onSubmit={save}>
                    <div className="mk-panel-heading"><div><span>{draft.id?"EDIT PROGRAMME":"NEW PROGRAMME"}</span><h2>{draft.id?"Edit programme details":"Create a programme"}</h2></div><button type="button" onClick={()=>setDraft(null)} aria-label="Close editor">✕</button></div>
                    <div className="mk-field-grid">
                      <label className="wide">Programme name<input required maxLength={160} minLength={2} value={draft.title} onChange={e=>field("title",e.target.value)} placeholder="e.g. Poultry Production Essentials"/></label>
                      <label className="wide">Programme description<textarea required minLength={10} maxLength={1000} rows={4} value={draft.description} onChange={e=>field("description",e.target.value)} placeholder="Explain what learners will gain"/></label>
                      <label>Department<input required value={draft.department} onChange={e=>field("department",e.target.value)} /></label>
                      <label>Duration<input required value={draft.duration} onChange={e=>field("duration",e.target.value)} placeholder="e.g. 10 training days"/></label>
                      <label>Delivery mode<select value={draft.delivery_mode} onChange={e=>field("delivery_mode",e.target.value)}><option>Contact learning</option><option>Hybrid</option><option>Online</option><option>On-site training</option></select></label>
                      <label>Location<input required value={draft.location} onChange={e=>field("location",e.target.value)} placeholder="e.g. Richards Bay"/></label>
                      <label className="wide">Intake or start date<input value={draft.available_intake||""} onChange={e=>field("available_intake",e.target.value||null)} placeholder="e.g. March 2027 — dates to be confirmed"/></label>
                      <label>Course price (R)<input type="number" min={0} step="0.01" value={draft.price_rands} onChange={e=>field("price_rands",Number(e.target.value))}/></label>
                      <label>Registration fee (R)<input type="number" min={0} step="0.01" value={draft.registration_fee_rands} onChange={e=>field("registration_fee_rands",Number(e.target.value))}/></label>
                      <label className="wide">URL slug<input value={draft.slug} onChange={e=>field("slug",e.target.value)} placeholder="Automatically generated from the title"/></label>
                      <label>Display order<input type="number" min={0} step={1} value={draft.sort_order} onChange={e=>field("sort_order",Number(e.target.value))}/></label>
                      <label>Image URL (optional)<input value={draft.image_url||""} onChange={e=>field("image_url",e.target.value||null)} placeholder="/images/poultry-programme.webp"/></label>
                    </div>
                    <div className="mk-toggle-list">
                      <label><span><strong>Published on website</strong><small>Show this programme on the public programmes page.</small></span><input type="checkbox" checked={draft.is_published} onChange={e=>{field("is_published",e.target.checked);if(!e.target.checked)field("is_available",false)}}/></label>
                      <label><span><strong>Open for enrolment</strong><small>Only after confirmed intake details and a payment amount are set.</small></span><input type="checkbox" checked={draft.is_available} onChange={e=>field("is_available",e.target.checked)} disabled={!draft.is_published || draft.price_rands+draft.registration_fee_rands<=0}/></label>
                    </div>
                    <div className="mk-editor-actions"><button className="mk-primary" type="submit" disabled={working}>{working?"Saving…":draft.id?"Save changes":"Create programme"} <span>↗</span></button><button className="mk-secondary" type="button" onClick={()=>setDraft(null)}>Cancel</button></div>
                  </form> : <div className="mk-empty"><span>PROGRAMME EDITOR</span><h2>Choose a programme or create something new.</h2><p>Edit training details, decide what is published and plan future intake availability.</p><button className="mk-primary" type="button" onClick={startNew}>+ Create programme</button></div>}
                  </div>
                </div>
              </section>}
              {active==="enrolments" && <InstitutePanel view="enrolments" />}
              {active==="enquiries" && <section className="mk-section"><div className="mk-headline"><p className="mk-eyebrow">ENQUIRY TRACKING</p><h1>Incoming <em>opportunities.</em></h1><p>Track programme interest before committing to delivery dates.</p></div><div className="mk-metrics"><article><span>ENQUIRIES RECEIVED</span><strong>{data?.enquiryCount??"—"}</strong><p>{data?.mode==="supabase"?"Live database count":"Requires Supabase connection"}</p></article><article><span>PAYMENT RECORDS</span><strong>{data?.paymentCount??"—"}</strong><p>{data?.mode==="supabase"?"Live database count":"Requires Supabase connection"}</p></article></div><div className="mk-panel mk-inform"><span>SERVER-SIDE RECORDS</span><h2>No sensitive details in the browser until roles are set up.</h2><p>The website&apos;s existing enquiry and payment endpoints remain unchanged. Review individual records using authorised Supabase access, not a public API.</p><Link href="/contact">View public enquiry form ↗</Link></div></section>}
              {(active==="students" || active==="course-spaces" || active==="communications") && <InstitutePanel view={active} />}
              {active==="settings" && <section className="mk-section"><div className="mk-headline"><p className="mk-eyebrow">ADMINISTRATION SETTINGS</p><h1>System <em>readiness.</em></h1></div><div className="mk-panel mk-settings"><h2>Current connection</h2><dl><div><dt>Environment</dt><dd>{data?.mode==="local-preview"?"Local draft / preview":data?.mode==="neon"?"Neon PostgreSQL / preview":data?.mode==="supabase"?"Supabase server connection":"Programme connection not yet verified"}</dd></div><div><dt>Administrator authentication</dt><dd>Protected session · HttpOnly cookie</dd></div><div><dt>Publishing</dt><dd>{data?.mode==="local-preview"?"Localhost only":data?.mode==="neon"?"Neon programmes":data?.mode==="supabase"?"Supabase CMS":"Not verified"}</dd></div><div><dt>Payment settings</dt><dd>Existing payment routes unchanged</dd></div></dl><p>Live publishing needs the Supabase server configuration and an explicitly enabled admin mode. The repository contains no production keys.</p><button className="mk-secondary" type="button" onClick={logout} disabled={working}>Sign out safely</button></div></section>}
              <footer className="mk-footer">MAKABONGWE PROJECTS <span>Internal operations dashboard · {new Date().getFullYear()}</span></footer>
            </div>
          </div>
        )}
    </main>
  );
}
