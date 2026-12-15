// Student & Faculty Management — Faculty Workload: teaching load per instructor
// (classes, units, sections, weekly meetings, students handled), including
// faculty who have no load yet.
import { useEffect, useMemo, useState } from "react";
import ModuleHeader from "../components/ModuleHeader";

const API = import.meta.env.VITE_API_URL;
const GREEN = "#3d6e01";
const BORDER = "#E5E7EB";
const GRAY = "#6B7280";
const input = { padding: "7px 10px", border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 12, outline: "none", background: "#fff" };

export default function FacultyWorkload({ onNavigate }) {
  const [faculty, setFaculty] = useState([]);
  const [sched, setSched] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/erd/faculty`).then(r => r.ok ? r.json() : []),
      fetch(`${API}/api/erd/class-schedule/by-faculty?t=${Date.now()}`, { cache: "no-store" }).then(r => r.ok ? r.json() : []),
      fetch(`${API}/api/erd/students`).then(r => r.ok ? r.json() : []),
    ]).then(([f, s, st]) => {
      setFaculty(Array.isArray(f) ? f : []); setSched(Array.isArray(s) ? s : []); setStudents(Array.isArray(st) ? st : []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const rows = useMemo(() => {
    const byId = new Map(faculty.map(f => [String(f.id), { id: f.id, name: `${f.last_name || ""}, ${f.first_name || ""}`, entries: [] }]));
    sched.forEach(r => {
      const k = String(r.faculty_id);
      if (!byId.has(k)) byId.set(k, { id: r.faculty_id, name: `${r.last_name || ""}, ${r.first_name || ""}`, entries: [] });
      byId.get(k).entries.push(r);
    });
    return [...byId.values()].map(f => {
      const classes = new Map();
      f.entries.forEach(r => { const key = [r.subject_id, r.course, r.year_level, r.section].join("|"); if (!classes.has(key)) classes.set(key, r); });
      const cls = [...classes.values()];
      const units = cls.reduce((a, c) => a + (parseFloat(c.units) || 0), 0);
      const sections = new Set(cls.map(c => [c.course, c.year_level, c.section].filter(Boolean).join(" ")));
      const studentsHandled = cls.reduce((a, c) => a + students.filter(s => (!c.course || s.course === c.course) && (!c.year_level || (s.year_level || "") === c.year_level) && (s.section || "") === (c.section || "")).length, 0);
      return { ...f, classes: cls.length, units, sections: [...sections], meetings: f.entries.length, studentsHandled, subjects: [...new Set(cls.map(c => c.subject_title))] };
    }).sort((a, b) => b.classes - a.classes || a.name.localeCompare(b.name));
  }, [faculty, sched, students]);

  const shown = rows.filter(r => !q || (r.name + " " + r.subjects.join(" ")).toLowerCase().includes(q.toLowerCase()));
  const max = Math.max(1, ...rows.map(r => r.classes));
  const noLoad = rows.filter(r => r.classes === 0).length;

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <ModuleHeader section="Student & Faculty Management" title="Faculty Workload"
        desc="Teaching load of every instructor, from Class Assignment."
        right={<input style={{ ...input, width: 220 }} placeholder="Search faculty or subject…" value={q} onChange={e => setQ(e.target.value)} />} />

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
        <Pill label="Faculty" value={rows.length} />
        <Pill label="With Load" value={rows.length - noLoad} />
        <Pill label="No Load Yet" value={noLoad} warn={noLoad > 0} />
        <Pill label="Total Classes" value={rows.reduce((a, r) => a + r.classes, 0)} />
      </div>

      {loading ? <div style={{ color: GRAY, padding: 20 }}>Loading…</div> : (
        <div style={{ overflowX: "auto", border: `1px solid ${BORDER}`, borderRadius: 10 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead><tr style={{ background: "#F9FAFB", color: GRAY, textAlign: "left" }}>
              {["Instructor", "Load", "Classes", "Units", "Meetings/wk", "Students", "Sections", "Subjects"].map(h => <th key={h} style={{ padding: "9px 10px", fontWeight: 700 }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan={8} style={{ padding: 20, textAlign: "center", color: GRAY }}>No faculty found.</td></tr>}
              {shown.map(r => (
                <tr key={r.id} style={{ borderTop: `1px solid ${BORDER}`, verticalAlign: "top" }}>
                  <td style={{ padding: "8px 10px", fontWeight: 700 }}>{r.name}</td>
                  <td style={{ padding: "8px 10px", minWidth: 110 }}>
                    <div style={{ height: 7, background: "#F3F4F6", borderRadius: 4, marginTop: 5 }}>
                      <div style={{ height: "100%", width: `${(r.classes / max) * 100}%`, background: GREEN, borderRadius: 4 }} />
                    </div>
                  </td>
                  <td style={{ padding: "8px 10px", fontWeight: 700, color: r.classes ? "#111827" : "#B45309" }}>{r.classes || "None"}</td>
                  <td style={{ padding: "8px 10px" }}>{r.units || "—"}</td>
                  <td style={{ padding: "8px 10px" }}>{r.meetings}</td>
                  <td style={{ padding: "8px 10px" }}>{r.studentsHandled}</td>
                  <td style={{ padding: "8px 10px", color: GRAY }}>{r.sections.join(", ") || "—"}</td>
                  <td style={{ padding: "8px 10px", color: GRAY, maxWidth: 260 }}>{r.subjects.join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {onNavigate && <div style={{ marginTop: 10, fontSize: 12, color: GRAY }}>Assign or change loads in <a href="#" onClick={e => { e.preventDefault(); onNavigate("Class Assignment"); }} style={{ color: GREEN, fontWeight: 700 }}>Admin Settings → Class Assignment</a>.</div>}
    </div>
  );
}

function Pill({ label, value, warn }) {
  return (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: "8px 14px", textAlign: "center" }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: warn ? "#B45309" : GREEN }}>{value}</div>
      <div style={{ fontSize: 10, fontWeight: 700, color: GRAY, textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}
