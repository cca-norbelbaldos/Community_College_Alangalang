// Page header used by the module pages: shows which sidebar section the page
// belongs to (e.g. "Registrar Services Management") above the page title.
const GREEN = "#3d6e01";
const BORDER = "#E5E7EB";
const GRAY = "#6B7280";

export default function ModuleHeader({ section, title, desc, right }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 14, paddingBottom: 12, borderBottom: `1px solid ${BORDER}` }}>
      <div style={{ width: 5, alignSelf: "stretch", borderRadius: 4, background: GREEN, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 220 }}>
        {section && <div style={{ fontSize: 10, fontWeight: 800, color: GREEN, textTransform: "uppercase", letterSpacing: 0.8 }}>{section}</div>}
        <div style={{ fontSize: 17, fontWeight: 800, color: "#111827" }}>{title}</div>
        {desc && <div style={{ fontSize: 12, color: GRAY }}>{desc}</div>}
      </div>
      {right}
    </div>
  );
}
