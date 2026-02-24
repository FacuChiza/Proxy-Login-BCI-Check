# Deploy del producto

## Requisitos
- Node.js 18+
- Variables de entorno configuradas

## Variables de entorno (server)
Crear `.env` en la raíz:
- `NODE_ENV=production`
- `PORT=3001`
- `MOODLE_URL=https://campusvirtual.site`
- `MOODLE_TIMEOUT=10000`
- `MOODLE_MAX_RETRIES=2`
- `ALLOWED_ORIGINS=https://login.tu-dominio.com`
- `LOG_LEVEL=info`

## Variables de entorno (client)
Crear `client/.env`:
- `REACT_APP_API_URL=https://login.tu-dominio.com/api`

## Build y ejecución
1) Instalar dependencias:
`npm run install:all`

2) Build del frontend:
`npm run build`

3) Iniciar servidor:
`npm start`

El backend sirve el build de React automáticamente en producción.

## Health check
`GET /api/health`

