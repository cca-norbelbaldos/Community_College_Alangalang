// Academic & Enrollment Management — Enrollment Summary dashboard:
// student population by course/year level, section capacity, gender and
// classification split, and enrollment counts per school year & semester.
import { useEffect, useMemo, useState } from "react";
import ModuleHeader from "../components/ModuleHeader";

const API = import.meta.env.VITE_API_URL;
const GREEN = "#3d6e01";
const DARK_GREEN = "#2c4a1e";
const BORDER = "#E5E7EB";
const GRAY = "#6B7280";
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const input = { padding: "7px 10px", border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 12, outline: "none", background: "#fff" };

const isGrad = (s) => /grad/i.test(s.graduation_status || "");
const isIrregular = (s) => /irreg/i.test(s.classification || "");

export default function EnrollmentSummary() {
  const [students, setStudents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fCourse, setFCourse] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/erd/students?t=${Date.now()}`, { cache: "no-store" }).then(r => r.ok ? r.json() : []),
      fetch(`${API}/api/erd/enrollments?t=${Date.now()}`, { cache: "no-store" }).then(r => r.ok ? r.json() : []),
      fetch(`${API}/api/erd/sections`).then(r => r.ok ? r.json() : []),
    ]).then(([s, e, sec]) => {
      setStudents(Array.isArray(s) ? s : []);
      setEnrollments(Array.isArray(e) ? e : []);
      setSections(Array.isArray(sec) ? sec : []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const courses = useMemo(() => [...new Set(students.map(s => s.course).filter(Boolean))].sort(), [students]);
  const pool = students.filter(s => !fCourse || s.course === fCourse);
  const active = pool.filter(s => !isGrad(s));

  const male = active.filter(s => /^m/i.test(s.gender || "")).length;
  const female = active.filter(s => /^f/i.test(s.gender || "")).length;
  const irregular = active.filter(isIrregular).length;
  const graduated = pool.filter(isGrad).length;

  // Course × year level matrix (active students)
  const matrix = useMemo(() => {
    const rows = (fCourse ? [fCourse] : courses).map(c => {
      const list = active.filter(s => s.course === c);
      return { course: c, cells: YEARS.map(y => list.filter(s => (s.year_level || "") === y).length), total: list.length };
    });
    return rows;
  }, [active, courses, fCourse]);

  // Section capacity
  const secRows = useMemo(() => sections.map(sec => {
    const n = active.filter(s => (s.section || "") === sec.name).length;
    return { ...sec, count: n, pct: sec.max_students ? Math.round((n / sec.max_students) * 100) : null };
  }).filter(r => r.count > 0 || !fCourse), [sections, active, fCourse]);

  // Enrollment records per school year + semester
  const terms = useMemo(() => {
    const ids = new Set(pool.map(s => String(s.id)));
    const m = new Map();
    enrollments.filter(e => !fCourse || ids.has(String(e.student_id))).forEach(e => {
      const k = `${e.year_enrolled || "—"}|${e.semester || "—"}`;
      if (!m.has(k)) m.set(k, { sy: e.year_enrolled || "—", sem: e.semester || "—", set: new Set(), byYear: {} });
      const t = m.get(k);
      t.set.add(e.student_id);
      t.byYear[e.year_level || "—"] = (t.byYear[e.year_level || "—"] || 0) + 1;
    });
    return [...m.values()].reverse();
  }, [enrollments, pool, fCourse]);

  if (loading) return <div style={{ padding: 30, color: GRAY }}>Loading enrollment data…</div>;

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <ModuleHeader section="Academic & Enrollment Management" title="Enrollment Summary"
        desc="Live overview of the student population, section capacity and enrollment per term."
        right={
          <select style={input} value={fCourse} onChange={e => setFCourse(e.target.value)}>
            <option value="">All courses</option>{courses.map(c => <option key={c}>{c}</option>)}
          </select>
        } />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginBottom: 16 }}>
        <Stat label="Active Students" value={active.length} />
        <Stat label="Male" value={male} />
        <Stat label="Female" value={female} />
        <Stat label="Regular" value={active.length - irregular} />
        <Stat label="Irregular" value={irregular} color="#B45309" />
        <Stat label="Graduated" value={graduated} color="#1D4ED8" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }} className="es-grid">
        <style>{`@media (max-width: 960px) { .es-grid { grid-template-columns: 1fr !important; } }`}</style>

        <Card title="Students by Course & Year Level">
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead><tr style={{ color: GRAY, textAlign: "left" }}>
              <th style={th}>Course</th>{YEARS.map(y => <th key={y} style={{ ...th, textAlign: "center" }}>{y.replace(" Year", "")}</th>)}<th style={{ ...th, textAlign: "center" }}>Total</th>
            </tr></thead>
            <tbody>
              {matrix.length === 0 && <tr><td colSpan={6} style={{ padding: 14, color: GRAY, textAlign: "center" }}>No students yet.</td></tr>}
              {matrix.map(r => (
                <tr key={r.course} style={{ borderTop: `1px solid ${BORDER}` }}>
                  <td style={td}><b>{r.course}</b></td>
                  {r.cells.map((n, i) => <td key={i} style={{ ...td, textAlign: "center", color: n ? "#111827" : "#D1D5DB" }}>{n}</td>)}
                  <td style={{ ...td, textAlign: "center", fontWeight: 800, color: GREEN }}>{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Section Capacity">
          {secRows.length === 0 ? <div style={{ color: GRAY, fontSize: 12 }}>No sections set up yet (Admin Settings → System).</div> :
            secRows.map(r => (
              <div key={r.id} style={{ marginBottom: 9 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 3 }}>
                  <b>{r.name}</b>
                  <span style={{ color: r.pct >= 100 ? "#B91C1C" : GRAY }}>{r.count}{r.max_students ? ` / ${r.max_students}` : ""}{r.pct != null ? ` (${r.pct}%)` : ""}</span>
                </div>
                <div style={{ height: 7, background: "#F3F4F6", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min(100, r.pct ?? 0)}%`, background: r.pct >= 100 ? "#DC2626" : r.pct >= 85 ? "#F59E0B" : GREEN, borderRadius: 4 }} />
                </div>
              </div>
            ))}
        </Card>
      </div>

      <Card title="Enrollment per School Year & Semester" style={{ marginTop: 14 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr style={{ color: GRAY, textAlign: "left" }}>
            <th style={th}>School Year</th><th style={th}>Semester</th>{YEARS.map(y => <th key={y} style={{ ...th, textAlign: "center" }}>{y.replace(" Year", "")}</th>)}<th style={{ ...th, textAlign: "center" }}>Students Enrolled</th>
          </tr></thead>
          <tbody>
            {terms.length === 0 && <tr><td colSpan={7} style={{ padding: 14, color: GRAY, textAlign: "center" }}>No enrollment records yet.</td></tr>}
            {terms.map(t => (
              <tr key={t.sy + t.sem} style={{ borderTop: `1px solid ${BORDER}` }}>
                <td style={td}>{t.sy}</td><td style={td}>{t.sem}</td>
                {YEARS.map(y => <td key={y} style={{ ...td, textAlign: "center", color: t.byYear[y] ? "#111827" : "#D1D5DB" }}>{t.byYear[y] || 0}</td>)}
                <td style={{ ...td, textAlign: "center", fontWeight: 800, color: GREEN }}>{t.set.size}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

const th = { padding: "6px 8px", fontWeight: 700, fontSize: 11 };
const td = { padding: "6px 8px" };

function Card({ title, children, style }) {
  return (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: 12, background: "#fff", ...style }}>
      <div style={{ fontWeight: 800, color: DARK_GREEN, fontSize: 13, marginBottom: 10 }}>{title}</div>
      {children}
    </div>
  );
}

function Stat({ label, value, color = GREEN }) {
  return (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 12px", background: "#fff" }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: GRAY, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
    </div>
  );
}
