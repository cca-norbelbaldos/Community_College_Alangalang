// Scholastic requirements are saved in erd_student.scholastic_notes as one
// comma-separated string, e.g. "Form 138, PSA (Live Birth)". A requirement
// name can itself contain commas — "Medical Certificate (Xray, CBC, Urinalysis,
// Fecalysis)" — so a plain split(",") breaks it into pieces that never match,
// and its checkbox can never show as checked. These helpers match whole names.

const norm = (s) => String(s || "").split(",").map(x => x.trim()).filter(Boolean).join(", ");

// Which of `options` are ticked in `notes`, plus any leftover text that is not
// one of the options (kept so nothing previously saved is lost).
export function parseRequirements(notes, options) {
  let rest = `, ${norm(notes)}, `;
  const picked = new Set();
  // Longest names first, so a short name can't match inside a longer one.
  [...options].sort((a, b) => norm(b).length - norm(a).length).forEach(opt => {
    const token = `, ${norm(opt)}, `;
    if (norm(opt) && rest.includes(token)) {
      picked.add(opt);
      rest = rest.replace(token, ", ");
    }
  });
  const extras = rest.split(",").map(x => x.trim()).filter(Boolean);
  return { picked, extras };
}

// New notes string after ticking/unticking `item`.
export function toggleRequirement(notes, options, item) {
  const { picked, extras } = parseRequirements(notes, options);
  if (picked.has(item)) picked.delete(item); else picked.add(item);
  const ordered = options.filter(o => picked.has(o));
  return [...ordered, ...extras].map(norm).join(", ");
}
