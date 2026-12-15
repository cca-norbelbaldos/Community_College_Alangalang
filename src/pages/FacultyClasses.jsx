// Faculty Portal — "My Classes": a faculty member's teaching load,
// weekly timetable and class lists.
import { useEffect, useMemo, useState } from "react";
import ModuleHeader from "../components/ModuleHeader";

const API = import.meta.env.VITE_API_URL;
const GREEN = "#3d6e01";
const DARK_GREEN = "#2c4a1e";
const BORDER = "#E5E7EB";
const GRAY = "#6B7280";
const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const input = { padding: "8px 10px", border: `1.5px solid ${BORDER}`, borderRadius: 8, fontSize: 13, outline: "none", background: "#fff" };

export default function FacultyClasses({ user = {}, onNavigate }) {
  const isAdmin = String(user?.role || "").toLowerCase() === "administrator";
  const [sched, setSched] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [facultyId, setFacultyId] = useState(isAdmin ? "" : String(user.id || ""));
  const [open, setOpen] = useState(null); // class key whose roster is expanded

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/erd/class-schedule/by-faculty?t=${Date.now()}`, { cache: "no-store" }).then(r => r.ok ? r.json() : []),
      fetch(`${API}/api/erd/students`).then(r => r.ok ? r.json() : []),
    ]).then(([s, st]) => { setSched(Array.isArray(s) ? s : []); setStudents(Array.isArray(st) ? st : []); })
      .catch(() => {}).finally(() => setLoading(false));
  }, []);

  const faculty = useMemo(() => {
    const m = new Map();
    sched.forEach(r => m.set(String(r.faculty_id), `${r.last_name || ""}, ${r.first_name || ""}`));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [sched]);

  const mine = sched.filter(r => facultyId && String(r.faculty_id) === facultyId);

  // Unique classes = subject + course + year + section
  const classes = useMemo(() => {
    const m = new Map();
    mine.forEach(r => {
      const key = [r.subject_id, r.course, r.year_level, r.section].join("|");
      if (!m.has(key)) m.set(key, { key, ...r, meetings: [] });
      m.get(key).meetings.push(`${(r.day || "").slice(0, 3)} ${r.time || ""}`.trim());
    });
    return [...m.values()];
  }, [mine]);

  const rosterFor = (c) => students
    .filter(s => (!c.course || s.course === c.course) && (!c.year_level || (s.year_level || "") === c.year_level) && (s.section || "") === (c.section || ""))
    .sort((a, b) => (a.last_name || "").localeCompare(b.last_name || ""));

  const totalStudents = classes.reduce((a, c) => a + rosterFor(c).length, 0);

  return (
    <div style={{ fontFamily: "system-ui,-apple-system,sans-serif" }}>
      <ModuleHeader section="Faculty Portal" title="My Classes"
        desc="Teaching load, weekly timetable and class lists. Encode grades from the Grade page." />

      {isAdmin && (
        <div style={{ marginBottom: 12, display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 12, color: GRAY, fontWeight: 700 }}>View faculty:</span>
          <select style={input} value={facultyId} onChange={e => { setFacultyId(e.target.value); setOpen(null); }}>
            <option value="">— Select instructor —</option>
            {faculty.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </div>
      )}

      {loading ? <div style={{ color: GRAY, padding: 20 }}>Loading…</div>
        : !facultyId ? <div style={{ color: GRAY, padding: 30, textAlign: "center", border: `1px dashed ${BORDER}`, borderRadius: 10 }}>Select an instructor to view their classes.</div>
        : classes.length === 0 ? <div style={{ color: GRAY, padding: 30, textAlign: "center", border: `1px dashed ${BORDER}`, borderRadius: 10 }}>No classes are assigned yet. Class assignments are made in Admin Settings → Class Assignment.</div>
        : (
          <>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
              <Pill label="Classes" value={classes.length} />
              <Pill label="Units" value={classes.reduce((a, c) => a + (parseFloat(c.units) || 0), 0) || "—"} />
              <Pill label="Students" value={totalStudents} />
              <Pill label="Meetings / week" value={mine.length} />
              {onNavigate && <button onClick={() => onNavigate("Grade")} style={{ marginLeft: "auto", padding: "8px 14px", borderRadius: 8, border: "none", background: `linear-gradient(135deg, ${DARK_GREEN}, ${GREEN})`, color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>Encode Grades →</button>}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: `repeat(${DAYS.length}, minmax(120px, 1fr))`, gap: 6, overflowX: "auto", marginBottom: 16 }}>
              {DAYS.map(d => (
                <div key={d} style={{ border: `1px solid ${BORDER}`, borderRadius: 8, minHeight: 90 }}>
                  <div style={{ background: "#F7F9F2", padding: "5px 8px", fontSize: 11, fontWeight: 800, color: DARK_GREEN }}>{d.slice(0, 3)}</div>
                  {mine.filter(r => (r.day || "").toUpperCase() === d).map(r => (
                    <div key={r.id} style={{ margin: 5, padding: "5px 7px", borderLeft: `3px solid ${GREEN}`, background: "#FBFCF8", borderRadius: 4, fontSize: 11 }}>
                      <div style={{ fontWeight: 700 }}>{r.subject_title}</div>
                      <div style={{ color: GRAY }}>{r.time || "TBA"} · {r.room || "TBA"}</div>
                      <div style={{ color: GRAY }}>{[r.course, r.year_level, r.section].filter(Boolean).join(" ")}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {classes.map(c => {
              const roster = rosterFor(c);
              return (
                <div key={c.key} style={{ border: `1px solid ${BORDER}`, borderRadius: 10, marginBottom: 8 }}>
                  <button onClick={() => setOpen(o => o === c.key ? null : c.key)}
                    style={{ width: "100%", display: "flex", gap: 10, alignItems: "center", padding: "10px 12px", background: "transparent", border: "none", cursor: "pointer", textAlign: "left" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700 }}>{c.subject_title}</div>
                      <div style={{ fontSize: 12, color: GRAY }}>{[c.course, c.year_level, c.section].filter(Boolean).join(" ")} · {c.meetings.join(", ")} · Room {c.room || "TBA"}</div>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: GREEN }}>{roster.length} student{roster.length === 1 ? "" : "s"}</span>
                    <span style={{ fontSize: 11, transform: open === c.key ? "rotate(180deg)" : "none", transition: "transform .2s" }}>▼</span>
                  </button>
                  {open === c.key && (
                    <div style={{ borderTop: `1px solid ${BORDER}`, padding: "6px 12px 10px" }}>
                      {roster.length === 0 ? <div style={{ color: GRAY, fontSize: 12, padding: 6 }}>No students found in this section.</div> : (
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                          <thead><tr style={{ textAlign: "left", color: GRAY }}>{["#", "Student No.", "Name", "Gender"].map(h => <th key={h} style={{ padding: "5px 6px" }}>{h}</th>)}</tr></thead>
                          <tbody>{roster.map((s, i) => (
                            <tr key={s.id} style={{ borderTop: `1px solid ${BORDER}` }}>
                              <td style={{ padding: "5px 6px", color: GRAY }}>{i + 1}</td>
                              <td style={{ padding: "5px 6px", fontFamily: "monospace" }}>{s.student_number || "—"}</td>
                              <td style={{ padding: "5px 6px" }}>{s.last_name}, {s.first_name} {s.middle_name ? `${s.middle_name[0]}.` : ""}</td>
                              <td style={{ padding: "5px 6px" }}>{s.gender || "—"}</td>
                            </tr>
                          ))}</tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
    </div>
  );
}

function Pill({ label, value }) {
  return (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: "8px 14px", textAlign: "center" }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: GREEN }}>{value}</div>
      <div style={{ fontSize: 10, fontWeight: 700, color: GRAY, textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}
