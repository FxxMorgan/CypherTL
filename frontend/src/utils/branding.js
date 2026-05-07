// Branding utility — maps series type to Cypher sub-brand
const BRANDS = {
  novela: "Cypher TL",
  manga:  "Cypher Manga",
  anime:  "Cypher Anime",
};

const STATUS_LABELS = {
  en_emision:  "En emisión",
  finalizada:  "Finalizada",
  pausada:     "Pausada",
  cancelada:   "Cancelada",
};

const TIPO_LABELS = {
  novela: "Novela",
  manga:  "Manga",
  anime:  "Anime",
};

export function getBrand(type) {
  return BRANDS[type] || "Cypher TL";
}

export function getStatusLabel(estado) {
  return STATUS_LABELS[estado] || estado || "—";
}

export function getTipoLabel(tipo) {
  return TIPO_LABELS[tipo] || tipo || "—";
}

// Resolve portada URL: relative paths need API base, absolute URLs used as-is
export function resolveImageUrl(url) {
  if (!url) return null;
  
  // If it's an absolute URL (e.g., http://...)
  if (url.startsWith("http://") || url.startsWith("https://")) {
    // FIX: If the DB accidentally stored it as localhost, but the user is browsing via an external IP (e.g., Wireguard),
    // strip the localhost and use the current origin.
    if (url.includes("localhost") && typeof window !== "undefined") {
        return url.replace(/https?:\/\/localhost(:\d+)?/, window.location.origin);
    }
    return url;
  }
  
  // Relative path like /uploads/xxx.jpg — prepend API base
  const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/v1\/?$/, "");
  return `${apiBase}${url}`;
}
