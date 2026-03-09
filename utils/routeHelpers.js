function normalizePetIds(value) {
  if (Array.isArray(value)) {
    return value.map(v => String(v).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value.split(',').map(v => v.trim()).filter(Boolean);
  }
  return [];
}

function escapeRegex(input) {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSymptomName(name) {
  if (name == null) return '';
  const cleaned = String(name).replace(/\s+/g, ' ').trim();
  return cleaned;
}

function symptomTemplateQuery() {
  return { $or: [{ isTemplate: true }, { isTemplate: { $exists: false } }] };
}

module.exports = {
  normalizePetIds,
  escapeRegex,
  normalizeSymptomName,
  symptomTemplateQuery,
};
