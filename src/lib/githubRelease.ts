// Dynamic GitHub Release fetcher for Noorul Quran Android APK releases
// Automatically queries https://api.github.com/repos/SayemSamir/Noorul-Quran/releases/latest
// and extracts the proper version APK asset without hardcoding URLs.

export interface ReleaseAsset {
  name: string;
  size: number;
  browser_download_url: string;
  content_type: string;
}

export interface GithubReleaseInfo {
  tagName: string;
  name: string;
  htmlUrl: string;
  publishedAt: string;
  apkAsset?: ReleaseAsset;
  isFallback?: boolean;
}

const GITHUB_REPO_API = 'https://api.github.com/repos/SayemSamir/Noorul-Quran/releases/latest';

const FALLBACK_RELEASE: GithubReleaseInfo = {
  tagName: 'v1.1.0',
  name: 'Noorul Quran v1.1.0',
  htmlUrl: 'https://github.com/SayemSamir/Noorul-Quran/releases/tag/v1.1.0',
  publishedAt: '2027-01-01T01:13:25Z',
  apkAsset: {
    name: 'Noorul.Quran.v1.1.0.apk',
    size: 137229993, // ~130.8 MB
    browser_download_url: 'https://github.com/SayemSamir/Noorul-Quran/releases/download/v1.1.0/Noorul.Quran.v1.1.0.apk',
    content_type: 'application/vnd.android.package-archive',
  },
  isFallback: true,
};

let cachedRelease: GithubReleaseInfo | null = null;
let cacheTimestamp = 0;
const CACHE_DURATION_MS = 1000 * 60 * 30; // 30 minutes cache

export async function fetchLatestNoorulRelease(forceRefresh = false): Promise<GithubReleaseInfo> {
  const now = Date.now();
  if (!forceRefresh && cachedRelease && now - cacheTimestamp < CACHE_DURATION_MS) {
    return cachedRelease;
  }

  try {
    const res = await fetch(GITHUB_REPO_API, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
    });

    if (!res.ok) {
      throw new Error(`GitHub API HTTP error: ${res.status}`);
    }

    const data = (await res.json()) as {
      tag_name?: string;
      name?: string;
      html_url?: string;
      published_at?: string;
      draft?: boolean;
      prerelease?: boolean;
      assets?: Array<{
        name?: string;
        size?: number;
        browser_download_url?: string;
        content_type?: string;
      }>;
    };

    if (data.draft || data.prerelease) {
      return cachedRelease || FALLBACK_RELEASE;
    }

    const assets = data.assets ?? [];
    // Find asset ending in .apk and NOT matching source zip/tar.gz
    const apk = assets.find(
      (a) =>
        typeof a.name === 'string' &&
        a.name.toLowerCase().endsWith('.apk') &&
        !a.name.toLowerCase().includes('source')
    );

    if (!apk || !apk.browser_download_url) {
      return cachedRelease || FALLBACK_RELEASE;
    }

    const result: GithubReleaseInfo = {
      tagName: data.tag_name || 'v1.1.0',
      name: data.name || 'Noorul Quran Release',
      htmlUrl: data.html_url || 'https://github.com/SayemSamir/Noorul-Quran/releases',
      publishedAt: data.published_at || new Date().toISOString(),
      apkAsset: {
        name: apk.name || 'Noorul.Quran.apk',
        size: typeof apk.size === 'number' ? apk.size : 137229993,
        browser_download_url: apk.browser_download_url,
        content_type: apk.content_type || 'application/vnd.android.package-archive',
      },
      isFallback: false,
    };

    cachedRelease = result;
    cacheTimestamp = now;
    return result;
  } catch {
    return cachedRelease || FALLBACK_RELEASE;
  }
}

export function formatApkSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '130.8 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}
