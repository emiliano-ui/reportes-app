# App de Reportes

Webapp interna para publicar los reportes SQL que hoy corrés manualmente en SSMS, para que los usuarios que te los piden puedan ejecutarlos ellos mismos.

## Estructura

- `server/`: backend (Node + Express + TypeScript). Guarda usuarios y catálogo de reportes en un archivo SQLite propio (`server/data/app.db`) y se conecta a tu SQL Server de trabajo solo para ejecutar los reportes.
- `client/`: frontend (React + Vite + TypeScript + Tailwind).

## Primera puesta en marcha

1. Instalar dependencias (necesita Node.js instalado):
   ```
   npm run install:all
   ```

2. Configurar el backend: copiar `server/.env.example` a `server/.env` y completar:
   - `JWT_SECRET`: cualquier texto largo y aleatorio (para firmar las sesiones).
   - `MSSQL_SERVER`, `MSSQL_DATABASE`, `MSSQL_USER`, `MSSQL_PASSWORD`: los mismos datos que usás para conectarte en SQL Server Management Studio. Se recomienda usar un login de **solo lectura** si tu DBA puede crear uno.

3. Crear el primer usuario administrador (sos vos):
   ```
   npm run seed:admin
   ```
   Te va a pedir usuario y contraseña por consola.

4. Levantar todo en modo desarrollo:
   ```
   npm run dev
   ```
   Esto levanta el backend en `http://localhost:4000` y el frontend en `http://localhost:5173`. Entrá al frontend con el usuario admin que creaste.

## Cargar un reporte

1. Como admin, entrá a "Administrar reportes" → "Nuevo reporte".
2. Pegá el texto del script `.sql` tal cual lo usás en SSMS, completá nombre y descripción.
3. Hacé clic en "Detectar parámetros": la app va a buscar los `@parametros` que se usan en la consulta (ignora las variables declaradas con `DECLARE` dentro del mismo script, esas son internas).
4. Para cada parámetro detectado, completá una etiqueta clara (lo que va a ver el usuario final), el tipo (fecha, número, texto o lista de selección), si es obligatorio y un valor por defecto si aplica.
5. Guardá. El reporte ya queda visible para todos los usuarios logueados.

## Usuarios

Desde "Usuarios" (solo admin) podés crear las cuentas de las personas que van a consumir los reportes, con rol "Usuario" (no pueden administrar reportes ni usuarios) o "Administrador".

## Notas

- El resultado de cada reporte se limita a `REPORT_ROW_LIMIT` filas (5000 por defecto, configurable en `.env`) para evitar respuestas gigantes.
- Los reportes se ejecutan con parámetros bindeados (nunca concatenando texto), así que son seguros ante inyección SQL aunque el usuario final cargue valores raros.
- Para producción, se recomienda correr `npm run build` y servir el backend compilado (`server/dist`) en un proceso persistente (ej. con `pm2` o como servicio de Windows), y no exponer el puerto del backend fuera de la red interna.
