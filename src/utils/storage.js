const ANALYSES_KEY = 'briefready_analyses_v1';
const ACTIVE_ID_KEY = 'briefready_active_id_v1';

export function loadAnalyses() {
  try {
    const raw = localStorage.getItem(ANALYSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAnalyses(analyses) {
  try {
    localStorage.setItem(ANALYSES_KEY, JSON.stringify(analyses));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveAnalysisId() {
  try {
    return localStorage.getItem(ACTIVE_ID_KEY) || null;
  } catch {
    return null;
  }
}

export function saveActiveAnalysisId(id) {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_ID_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearAllStoredData() {
  try {
    localStorage.removeItem(ANALYSES_KEY);
    localStorage.removeItem(ACTIVE_ID_KEY);
  } catch {
    // ignore
  }
}
