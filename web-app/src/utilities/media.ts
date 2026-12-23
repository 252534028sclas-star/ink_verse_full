const MEDIA_BASE = (import.meta.env.VITE_MEDIA_BASE_URL || '').replace(/\/$/, '');

/**
 * Resolves cover_image / profile_image_url returned by PHP endpoints
 * so relative paths, ngrok URLs, and localhost XAMPP paths render reliably.
 */
export function resolveMediaUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    // Rewrite legacy ngrok/localhost origins to go through the Vite proxy when in dev
    try {
      const u = new URL(trimmed);
      if (u.pathname.startsWith('/inkverse/')) {
        // Fix get_user_stories.php missing /inkverse/ segment if present
        const fixedPath = u.pathname.startsWith('/inkverse/uploads/')
          ? u.pathname.replace('/inkverse/uploads/', '/inkverse/inkverse/uploads/')
          : u.pathname;
        return `${MEDIA_BASE}${fixedPath}`;
      }
    } catch {
      return trimmed;
    }
    return trimmed;
  }

  if (trimmed.startsWith('/')) {
    return `${MEDIA_BASE}${trimmed}`;
  }
  if (trimmed.startsWith('uploads/')) {
    return `${MEDIA_BASE}/inkverse/inkverse/${trimmed}`;
  }
  return `${MEDIA_BASE}/inkverse/inkverse/uploads/${trimmed}`;
}

export function formatCount(n?: number | null): string {
  const num = Number(n || 0);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
}

export function formatDate(raw?: string | null): string {
  if (!raw) return '';
  const d = new Date(raw.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
