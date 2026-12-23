import axios, { type InternalAxiosRequestConfig } from "axios";
declare module "axios" { export interface AxiosRequestConfig<D = any> { _retry?: boolean; _skipRefresh?: boolean; } }
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1", withCredentials: true, headers: { "Content-Type": "application/json" } });
let token: string | null = null; let refreshing: Promise<string | null> | null = null;
export const setAccessToken = (value: string | null) => { token = value; };
api.interceptors.request.use((config: InternalAxiosRequestConfig) => { if (token) config.headers.Authorization = "Bearer " + token; return config; });
api.interceptors.response.use(response => response, async error => {
 const original = error.config as InternalAxiosRequestConfig | undefined;
 const url = String(original?.url || "");
 if (!original || error.response?.status !== 401 || original._retry || original._skipRefresh || url.includes("/auth/refresh") || url.includes("/auth/login") || url.includes("/auth/register")) return Promise.reject(error);
 original._retry = true;
 if (!refreshing) {
  refreshing = api.post("/auth/refresh", undefined, { _skipRefresh: true }).then(response => { const next = response.data?.data?.accessToken as string | undefined; setAccessToken(next ?? null); return next ?? null; }).catch(() => { setAccessToken(null); return null; }).finally(() => { refreshing = null; });
 }
 const next = await refreshing; if (!next) return Promise.reject(error);
 original.headers.Authorization = "Bearer " + next; return api(original);
});
export default api;