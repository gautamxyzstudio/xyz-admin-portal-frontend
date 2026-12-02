export type BlogRegion = "india" | "canada";

export const BLOG_REGIONS: Record<
  BlogRegion,
  { label: string; site: string; blogBaseUrl: string; apiPath: string }
> = {
  india: {
    label: "India",
    site: "xyz.studio",
    blogBaseUrl: "https://www.xyz.studio/blog",
    apiPath: "add-blogs",
  },
  canada: {
    label: "Canada",
    site: "thexyzstudio.ca",
    blogBaseUrl: "https://thexyzstudio.ca/blog",
    apiPath: "add-blogs-ca",
  },
};

/** Reads the region from a query param; anything unknown falls back to India. */
export const parseBlogRegion = (value?: string | null): BlogRegion =>
  value === "canada" ? "canada" : "india";

// Remember the last selected region (kept out of the URL).
const STORAGE_KEY = "blogRegion";

export const getStoredBlogRegion = (): BlogRegion => {
  try {
    return parseBlogRegion(localStorage.getItem(STORAGE_KEY));
  } catch {
    return "india";
  }
};

export const setStoredBlogRegion = (region: BlogRegion) => {
  try {
    localStorage.setItem(STORAGE_KEY, region);
  } catch {
    /* storage unavailable — ignore */
  }
};

/** Region from router state (set by sidebar / navigation), else the remembered one. */
export const resolveBlogRegion = (state: unknown): BlogRegion => {
  const fromState = (state as { region?: string } | null)?.region;
  return fromState ? parseBlogRegion(fromState) : getStoredBlogRegion();
};

