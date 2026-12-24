import axios from 'axios';
const api = axios.create({ baseURL: '/api', withCredentials: true, timeout: 30000 });
api.interceptors.response.use((r) => r, (error) => {
  if (error.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
    window.dispatchEvent(new CustomEvent('riq:unauthorized'));
  }
  return Promise.reject(error);
});
export const messageOf = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';
export default api;
