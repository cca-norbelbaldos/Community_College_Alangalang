// Academic Records Management — a student's complete academic record:
// every graded subject by term, units earned, term and cumulative GWA,
// and credited subjects. (Official TOR printing stays in the Registrar module.)
import { useEffect, useMemo, useState } from "react";
import ModuleHeader from "../components/ModuleHeader";

const API = import.meta.env.VITE_API_URL;
const GREEN = "#3d6e01";
const DARK_GREEN = "#2c4a1e";
const BORDER = "#E5E7EB";
const GRAY = "#6B7280";
const input = { width: "100%", padding: "8px 10px", border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, outline: "none", boxSizing: "border-box", background: "#fff" };

const num = (g) => { const n = parseFloat(g); return isNaN(n) ? null : n; };
const passed = (g) => { const n = num(g); return n != null && n <= 3.0; };
// Units-weighted average of numeric grades (1.0–5.0 scale).
const gwa = (rows) => {
  let u = 0, w = 0;
  rows.forEach(r => { const n = num(r.grade); const un = parseFloat(r.units) || 0; if (n != null && un > 0) { u += un; w += n * un; } });
  return u ? (w / u).toFixed(4) : "—";
};

export default function AcademicRecords() {
  const [students, setStudents] = useState([]);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(null);
  const [grades, setGrades] = useState([]);
  const [credited, setCredited] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/erd/students`).then(r => r.ok ? r.json() : []).then(d => setStudents(Array.isArray(d) ? d : [])).catch(() => setStudents([]));
  }, []);

  useEffect(() => {
    if (!sel) return;
    setLoading(true);
    Promise.all([
      fetch(`${API}/api/erd/grades/${sel.id}?t=${Date.now()}`, { cache: "no-store" }).then(r => r.ok ? r.json() : []),
      fetch(`${API}/api/erd/credited-subjects/${sel.id}`).then(r => r.ok ? r.json() : []),
    ]).then(([g, c]) => { setGrades(Array.isArray(g) ? g : []); setCredited(Array.isArray(c) ? c : []); })
      .catch(() => { setGrades([]); setCredited([]); })
      .finally(() => setLoading(false));
  }, [sel]);

  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? students.filter(s => [s.student_number, s.first_name, s.last_name, s.course].join(" ").toLowerCase().includes(t)) : students;
    return list.slice(0, 60);
  }, [students, q]);

  const terms = useMemo(() => {
    const m = new Map();
    grades.forEach(g => {
      const sy = g.year_start ? `${g.year_start}–${g.year_end || Number(g.year_start) + 1}` : "No school year";
      const key = `${sy} · ${g.semester || "—"}`;
      if (!m.has(key)) m.set(key, []);
      m.get(key).push(g);
    });
    return [...m.entries()];
  }, [grades]);

  const earned = grades.filter(g => passed(g.grade)).reduce((a, g) => a + (parseFloat(g.units) || 0), 0);
  const failed = grades.filter(g => num(g.grade) != null && !passed(g.grade)).length;
  const incomplete = grades.filter(g => num(g.grade) == null).length;

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <ModuleHeader section="Academic Records Management" title="Student Academic Records"
        desc="Look up a student's full record — grades per term, units earned and GWA. Print the official TOR from the Registrar module." />

      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: 14 }} className="ar-grid">
        <style>{`@media (max-width: 860px) { .ar-grid { grid-template-columns: 1fr !important; } }`}</style>
        <div style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: 10, maxHeight: 620, display: "flex", flexDirection: "column" }}>
          <input style={input} placeholder="Search name, ID, course…" value={q} onChange={e => setQ(e.target.value)} />
          <div style={{ overflowY: "auto", marginTop: 8, flex: 1 }}>
            {matches.length === 0 && <div style={{ color: GRAY, fontSize: 12, padding: 10 }}>No students found.</div>}
            {matches.map(s => (
              <button key={s.id} onClick={() => setSel(s)}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "7px 9px", border: "none", borderRadius: 8, cursor: "pointer", marginBottom: 2,
                  background: sel?.id === s.id ? GREEN : "transparent", color: sel?.id === s.id ? "#fff" : "#111827" }}>
                <div style={{ fontWeight: 700, fontSize: 12 }}>{s.last_name}, {s.first_name}</div>
                <div style={{ fontSize: 11, opacity: 0.75 }}>{s.student_number || "—"} · {[s.course, s.year_level].filter(Boolean).join(" ")}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          {!sel ? (
            <div style={{ border: `1px dashed ${BORDER}`, borderRadius: 10, padding: 40, textAlign: "center", color: GRAY }}>Select a student to view their academic record.</div>
          ) : (
            <>
              <div style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: 12, marginBottom: 12, display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: DARK_GREEN }}>{sel.last_name}, {sel.first_name} {sel.middle_name || ""}</div>
                  <div style={{ fontSize: 12, color: GRAY }}>{sel.student_number || "—"} · {[sel.course, sel.year_level, sel.section].filter(Boolean).join(" ")}{sel.graduation_status ? ` · ${sel.graduation_status}` : ""}</div>
                </div>
                <Kpi label="Cumulative GWA" value={gwa(grades)} />
                <Kpi label="Units Earned" value={earned} />
                <Kpi label="Subjects Graded" value={grades.length - incomplete} />
                <Kpi label="Failed" value={failed} warn={failed > 0} />
                <Kpi label="No Grade Yet" value={incomplete} />
                <Kpi label="Credited" value={credited.length} />
              </div>

              {loading ? <div style={{ color: GRAY, padding: 20 }}>Loading record…</div>
                : terms.length === 0 ? <div style={{ color: GRAY, padding: 20, textAlign: "center", border: `1px dashed ${BORDER}`, borderRadius: 10 }}>No grades on record for this student yet.</div>
                : terms.map(([term, rows]) => (
                  <div key={term} style={{ border: `1px solid ${BORDER}`, borderRadius: 10, marginBottom: 10, overflow: "hidden" }}>
                    <div style={{ background: "#F7F9F2", padding: "8px 12px", display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: DARK_GREEN }}>
                      <span>{term}</span><span>Term GWA: {gwa(rows)}</span>
                    </div>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead><tr style={{ textAlign: "left", color: GRAY }}>
                        {["Code", "Subject", "Units", "Grade", "Remarks", "Instructor"].map(h => <th key={h} style={{ padding: "6px 12px", fontWeight: 700, borderBottom: `1px solid ${BORDER}` }}>{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {rows.map(g => (
                          <tr key={g.id} style={{ borderBottom: `1px solid ${BORDER}` }}>
                            <td style={{ padding: "6px 12px", fontFamily: "monospace" }}>{g.subject_code || "—"}{credited.includes(g.subject_code) ? <span style={{ marginLeft: 6, fontSize: 10, color: "#1D4ED8", fontWeight: 700 }}>CREDITED</span> : null}</td>
                            <td style={{ padding: "6px 12px" }}>{g.subject_title}</td>
                            <td style={{ padding: "6px 12px" }}>{g.units ?? "—"}</td>
                            <td style={{ padding: "6px 12px", fontWeight: 700, color: num(g.grade) == null ? GRAY : passed(g.grade) ? GREEN : "#B91C1C" }}>{g.grade ?? "—"}</td>
                            <td style={{ padding: "6px 12px" }}>{g.remarks || (num(g.grade) == null ? "" : passed(g.grade) ? "PASSED" : "FAILED")}</td>
                            <td style={{ padding: "6px 12px", color: GRAY }}>{g.instructor || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, warn }) {
  return (
    <div style={{ textAlign: "center", minWidth: 80 }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: warn ? "#B91C1C" : GREEN }}>{value}</div>
      <div style={{ fontSize: 10, color: GRAY, fontWeight: 700, textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}
