import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import react from '@astrojs/react';
import vercel from '@astrojs/vercel/static'; // Importamos el adaptador

export default defineConfig({
  // Agregamos el adaptador aquí. 
  // Usamos 'static' porque tu sitio genera páginas estáticas (SSG).
  adapter: vercel({
    webAnalytics: { enabled: true } // Bonus: Analytics gratis de Vercel
  }),
  integrations: [
    tailwind(), 
    react()
  ],
  output: 'static', // Aseguramos que sea salida estática
});