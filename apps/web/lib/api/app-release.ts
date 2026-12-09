/** The Android app people download from e-resi.com (iPhones use the App Store). */
const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export interface AppRelease { version: string; build: number; url: string; sizeBytes: number; notes: string | null; publishedAt: string }

/** The newest build, or null when none is published or the API can't be reached. */
export async function fetchAndroidRelease(revalidate = 60): Promise<AppRelease | null> {
  try {
    const res = await fetch(`${API}/app-releases/android/latest`, typeof window === 'undefined' ? { next: { revalidate } } : {});
    if (!res.ok) return null;
    return (await res.json()).data ?? null;
  } catch { return null; }
}
