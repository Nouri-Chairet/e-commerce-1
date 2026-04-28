/**
 * Normalize image URL - handles both absolute and relative URLs
 * If the URL is already absolute, return it as is
 * If it's relative, prepend the server base URL
 */
export function normalizeImageUrl(url) {
  if (!url) return "";
  
  // If already absolute URL (starts with http:// or https://), return as is
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  
  // If relative URL, prepend server base URL
  // Server base URL (without /api)
  const serverBaseUrl = import.meta.env.VITE_API_URL 
    ? import.meta.env.VITE_API_URL.replace("/api", "")
    : "http://localhost:5000";
  
  // Ensure url starts with /
  const cleanUrl = url.startsWith("/") ? url : `/${url}`;
  
  return `${serverBaseUrl}${cleanUrl}`;
}
