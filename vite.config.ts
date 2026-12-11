import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Lets a phone on the tailnet open the dev or preview server through `tailscale serve`
// (https://<machine>.<tailnet>.ts.net). Vite refuses hostnames it doesn't know by default, and on
// Windows "localhost" listens on IPv6 only, while `tailscale serve` forwards to 127.0.0.1.
const TAILNET_HOSTS = ['.ts.net'];
const HOST = '127.0.0.1';

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: HOST, allowedHosts: TAILNET_HOSTS },
  preview: { host: HOST, allowedHosts: TAILNET_HOSTS },
});
