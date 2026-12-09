# Mía Nova · App de gestión

App privada de gestión para **Mía Nova**, estética avanzada facial y corporal (Cusco, Perú).
*Más libre. Más natural. Más tú.*

- Next.js + Supabase (datos, usuarias, fotos) + Vercel (publicación).
- Seguridad en el servidor con Row Level Security (RLS): los datos de dinero no llegan a los dispositivos de la empleada.
- Instalable en móvil y tablet (PWA).

## Puesta en marcha
1. Ejecutar `supabase/migrations/*.sql` en orden en Supabase → SQL Editor.
2. En Vercel, añadir las variables de `.env.example`.
3. Abrir `/configuracion-inicial` para crear la cuenta de la administradora (solo funciona una vez).

Propietaria: Hardy Salas.
