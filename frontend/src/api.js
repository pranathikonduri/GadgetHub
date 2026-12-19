import Cookies from "js-cookie";

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL;
const configuredUrl = configuredBaseUrl ? new URL(configuredBaseUrl) : null;
const configuredHost = configuredUrl?.hostname || "";
const pageHost = window.location.hostname;
const isLoopback = (host) => host === "localhost" || host === "127.0.0.1";
const usePageHost = !configuredBaseUrl || (isLoopback(configuredHost) && !isLoopback(pageHost));
export const BASE_URL = usePageHost
  ? `${window.location.protocol}//${pageHost}:${configuredUrl?.port || "8000"}`
  : configuredBaseUrl;
export const apiUrl = (path) => `${BASE_URL}${path}`;
const ACCESS_TOKEN_KEY = "jwt_token";
const REFRESH_TOKEN_KEY = "refresh_token";

export const getAccessToken = () => Cookies.get(ACCESS_TOKEN_KEY);
export const getRefreshToken = () => Cookies.get(REFRESH_TOKEN_KEY);
export const saveTokens = ({ access, refresh }) => {
  Cookies.set(ACCESS_TOKEN_KEY, access, { expires: 30 });
  Cookies.set(REFRESH_TOKEN_KEY, refresh, { expires: 30 });
};
export const clearTokens = () => {
  Cookies.remove(ACCESS_TOKEN_KEY);
  Cookies.remove(REFRESH_TOKEN_KEY);
};

export const apiFetch = async (path, options = {}) => {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) headers.set("Content-Type", "application/json");
  const token = getAccessToken();
  if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
  return fetch(apiUrl(path), { ...options, headers });
};
