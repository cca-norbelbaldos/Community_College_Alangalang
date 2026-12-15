// Registrar Services Management (registrar side) + Student Portal (student side):
// students file document requests online; the Registrar processes and releases them.
import { useEffect, useMemo, useState } from "react";
import { showToast } from "../components/Toast";
import ModuleHeader from "../components/ModuleHeader";

const API = import.meta.env.VITE_API_URL;
const GREEN = "#3d6e01";
const DARK_GREEN = "#2c4a1e";
const BORDER = "#E5E7EB";
const GRAY = "#6B7280";

const DOC_TYPES = [
  "Transcript of Records", "Certificate of Enrollment", "Certificate of Registration", "Certificate of Grades",
  "Good Moral Certificate", "Honorable Dismissal / Transfer Credential", "Diploma (Certified True Copy)", "Other",
];
const STATUSES = ["Pending", "Processing", "Ready for Release", "Released", "Rejected", "Cancelled"];
const STATUS_COLOR = {
  "Pending":           { bg: "#FEF3C7", fg: "#B45309" },
  "Processing":        { bg: "#EFF6FF", fg: "#1D4ED8" },
  "Ready for Release": { bg: "#ECFDF5", fg: "#047857" },
  "Released":          { bg: "#F0FDF4", fg: "#166534" },
  "Rejected":          { bg: "#FEF2F2", fg: "#B91C1C" },
  "Cancelled":         { bg: "#F3F4F6", fg: "#4B5563" },
};

const input = { width: "100%", padding: "8px 10px", border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, outline: "none", boxSizing: "border-box", background: "#fff" };
const label = { fontSize: 11, fontWeight: 700, color: GRAY, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 4, display: "block" };
const btn = (variant = "primary") => ({
  padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap",
  ...(variant === "primary" ? { background: `linear-gradient(135deg, ${DARK_GREEN}, ${GREEN})`, color: "#fff", border: "none" }
    : variant === "danger" ? { background: "#fff", color: "#B91C1C", border: "1.5px solid #FCA5A5" }
    : { background: "#fff", color: GREEN, border: `1.5px solid ${BORDER}` }),
});
const fmt = (v) => { if (!v) return "—"; const d = new Date(v); return isNaN(d) ? String(v) : d.toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }); };
const Badge = ({ s }) => <span style={{ padding: "3px 8px", borderRadius: 999, fontWeight: 700, fontSize: 11, background: STATUS_COLOR[s]?.bg, color: STATUS_COLOR[s]?.fg, whiteSpace: "nowrap" }}>{s}</span>;

/* ───────────── Registrar side ───────────── */
export function RegistrarDocumentRequests({ user = {} }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fStatus, setFStatus] = useState("");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState({}); // id -> { status, registrar_remarks }

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch(`${API}/api/erd/document-requests?t=${Date.now()}`, { cache: "no-store" });
      setRows(r.ok ? await r.json() : []);
    } catch { setRows([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const counts = useMemo(() => Object.fromEntries(STATUSES.map(s => [s, rows.filter(r => r.status === s).length])), [rows]);
  const filtered = rows.filter(r => (!fStatus || r.status === fStatus) &&
    (!q || [r.student_number, r.first_name, r.last_name, r.document_type, r.course].join(" ").toLowerCase().includes(q.toLowerCase())));

  const update = async (row) => {
    const e = edit[row.id] || {};
    const status = e.status || row.status;
    try {
      const r = await fetch(`${API}/api/erd/document-requests/${row.id}/status`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, registrar_remarks: e.registrar_remarks ?? row.registrar_remarks, processed_by: [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "" }),
      });
      if (!r.ok) throw new Error();
      showToast(`Request #${row.id} set to ${status}.`, "success");
      setEdit(x => { const n = { ...x }; delete n[row.id]; return n; });
      await load();
    } catch { showToast("Failed to update request.", "error"); }
  };

  const remove = async (row) => {
    if (!window.confirm(`Delete request #${row.id} (${row.document_type})? This cannot be undone.`)) return;
    try {
      const r = await fetch(`${API}/api/erd/document-requests/${row.id}`, { method: "DELETE" });
      if (!r.ok) throw new Error();
      showToast("Request deleted.", "success"); await load();
    } catch { showToast("Failed to delete request.", "error"); }
  };

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <ModuleHeader section="Registrar Services Management" title="Document Requests"
        desc="Process student requests for TOR, certificates and credentials filed through the Student Portal." />

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {["", ...STATUSES].map(s => (
          <button key={s || "all"} onClick={() => setFStatus(s)}
            style={{ ...btn(fStatus === s ? "primary" : "ghost"), padding: "6px 12px" }}>
            {s || "All"} <span style={{ opacity: 0.8 }}>({s ? counts[s] : rows.length})</span>
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <input style={{ ...input, maxWidth: 260 }} placeholder="Search student, ID, document…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div style={{ overflowX: "auto", border: `1px solid ${BORDER}`, borderRadius: 10 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead>
            <tr style={{ background: "#F9FAFB", textAlign: "left", color: GRAY }}>
              {["#", "Student", "Document", "Purpose", "Requested", "Status", "Update", ""].map(h => <th key={h} style={{ padding: "9px 10px", fontWeight: 700, borderBottom: `1px solid ${BORDER}` }}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: GRAY }}>Loading…</td></tr>
              : filtered.length === 0 ? <tr><td colSpan={8} style={{ padding: 24, textAlign: "center", color: GRAY }}>No document requests{fStatus ? ` with status “${fStatus}”` : ""}.</td></tr>
              : filtered.map(r => {
                const e = edit[r.id] || {};
                return (
                  <tr key={r.id} style={{ borderBottom: `1px solid ${BORDER}`, verticalAlign: "top" }}>
                    <td style={{ padding: "8px 10px", color: GRAY }}>{r.id}</td>
                    <td style={{ padding: "8px 10px" }}>
                      <div style={{ fontWeight: 700 }}>{[r.last_name, r.first_name].filter(Boolean).join(", ") || `Student #${r.student_id}`}</div>
                      <div style={{ color: GRAY, fontSize: 11 }}>{r.student_number || "—"} · {[r.course, r.year_level, r.section].filter(Boolean).join(" ")}</div>
                    </td>
                    <td style={{ padding: "8px 10px" }}><div style={{ fontWeight: 600 }}>{r.document_type}</div><div style={{ color: GRAY, fontSize: 11 }}>{r.copies} cop{r.copies > 1 ? "ies" : "y"}</div></td>
                    <td style={{ padding: "8px 10px", maxWidth: 200 }}>{r.purpose}</td>
                    <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>{fmt(r.requested_at)}{r.released_at ? <div style={{ color: GRAY, fontSize: 11 }}>Released {fmt(r.released_at)}</div> : null}</td>
                    <td style={{ padding: "8px 10px" }}><Badge s={r.status} />{r.processed_by ? <div style={{ color: GRAY, fontSize: 11, marginTop: 3 }}>by {r.processed_by}</div> : null}</td>
                    <td style={{ padding: "8px 10px", minWidth: 220 }}>
                      <select style={{ ...input, padding: "5px 8px", fontSize: 12, marginBottom: 4 }} value={e.status ?? r.status}
                        onChange={ev => setEdit(x => ({ ...x, [r.id]: { ...e, status: ev.target.value } }))}>
                        {STATUSES.map(s => <option key={s}>{s}</option>)}
                      </select>
                      <input style={{ ...input, padding: "5px 8px", fontSize: 12 }} placeholder="Remarks to student (optional)"
                        value={e.registrar_remarks ?? r.registrar_remarks ?? ""}
                        onChange={ev => setEdit(x => ({ ...x, [r.id]: { ...e, registrar_remarks: ev.target.value } }))} />
                    </td>
                    <td style={{ padding: "8px 10px", whiteSpace: "nowrap" }}>
                      <button style={{ ...btn(), padding: "5px 10px", marginRight: 6, opacity: edit[r.id] ? 1 : 0.5 }} disabled={!edit[r.id]} onClick={() => update(r)}>Save</button>
                      <button style={{ ...btn("danger"), padding: "5px 10px" }} onClick={() => remove(r)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ───────────── Student side ───────────── */
export function StudentDocumentRequests({ user = {} }) {
  const studentId = user?.student_id;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ document_type: DOC_TYPES[0], copies: 1, purpose: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!studentId) { setLoading(false); return; }
    setLoading(true);
    try {
      const r = await fetch(`${API}/api/erd/document-requests/student/${studentId}?t=${Date.now()}`, { cache: "no-store" });
      setRows(r.ok ? await r.json() : []);
    } catch { setRows([]); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [studentId]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async () => {
    if (!form.purpose.trim()) { showToast("Please state the purpose of your request.", "warning"); return; }
    setSaving(true);
    try {
      const r = await fetch(`${API}/api/erd/document-requests`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, student_id: studentId }),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message);
      showToast("Request submitted. The Registrar will update its status here.", "success");
      setForm({ document_type: DOC_TYPES[0], copies: 1, purpose: "" });
      await load();
    } catch (e) { showToast(e.message || "Failed to submit request.", "error"); }
    finally { setSaving(false); }
  };

  const cancel = async (row) => {
    if (!window.confirm(`Cancel your request for ${row.document_type}?`)) return;
    try {
      const r = await fetch(`${API}/api/erd/document-requests/${row.id}/cancel`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ student_id: studentId }),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message);
      showToast("Request cancelled.", "success"); await load();
    } catch (e) { showToast(e.message || "Failed to cancel request.", "error"); }
  };

  if (!studentId) {
    return <div style={{ padding: 30, textAlign: "center", color: GRAY }}>Document requests are available once your account is linked to a student record. Please contact the Registrar.</div>;
  }

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <ModuleHeader section="Student Portal" title="Request a Document"
        desc="Request your TOR, certificates and credentials online and track them until release." />

      <div style={{ border: `1.5px solid ${BORDER}`, borderRadius: 12, padding: 14, marginBottom: 16, background: "#FAFAF7" }}>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 90px 3fr auto", gap: 10, alignItems: "end" }} className="docreq-grid">
          <div><span style={label}>Document</span>
            <select style={input} value={form.document_type} onChange={e => setForm(f => ({ ...f, document_type: e.target.value }))}>{DOC_TYPES.map(t => <option key={t}>{t}</option>)}</select></div>
          <div><span style={label}>Copies</span>
            <input type="number" min={1} max={10} style={input} value={form.copies} onChange={e => setForm(f => ({ ...f, copies: e.target.value }))} /></div>
          <div><span style={label}>Purpose</span>
            <input style={input} placeholder="e.g. Scholarship application, transfer, employment" value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} /></div>
          <button style={{ ...btn(), padding: "9px 16px", opacity: saving ? 0.7 : 1 }} disabled={saving} onClick={submit}>{saving ? "Submitting…" : "Submit Request"}</button>
        </div>
        <style>{`@media (max-width: 760px) { .docreq-grid { grid-template-columns: 1fr !important; } }`}</style>
      </div>

      <div style={{ fontWeight: 800, color: DARK_GREEN, marginBottom: 8 }}>My Requests</div>
      {loading ? <div style={{ color: GRAY, padding: 16 }}>Loading…</div>
        : rows.length === 0 ? <div style={{ color: GRAY, padding: 16, border: `1px dashed ${BORDER}`, borderRadius: 10, textAlign: "center" }}>You have no document requests yet.</div>
        : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rows.map(r => (
              <div key={r.id} style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 12px", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontWeight: 700 }}>{r.document_type} <span style={{ color: GRAY, fontWeight: 400 }}>× {r.copies}</span></div>
                  <div style={{ color: GRAY, fontSize: 12 }}>{r.purpose} · filed {fmt(r.requested_at)}</div>
                  {r.registrar_remarks ? <div style={{ fontSize: 12, marginTop: 4, color: "#374151" }}>Registrar: {r.registrar_remarks}</div> : null}
                </div>
                <Badge s={r.status} />
                {r.status === "Pending" && <button style={{ ...btn("danger"), padding: "5px 10px" }} onClick={() => cancel(r)}>Cancel</button>}
              </div>
            ))}
          </div>
        )}
    </div>
  );
}
