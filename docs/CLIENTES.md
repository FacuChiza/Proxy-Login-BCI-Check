# Gestión de clientes

## Estructura de configuración
Cada cliente es un JSON en `config/clients/` con nombre `{clientId}.json`.
Usar `config/clients/_template.json` como base.

Campos clave:
- `clientId`: identificador único (ej: `ypf`)
- `domain`: dominio esperado para búsquedas por host
- `moodleUrl`: URL del Moodle central
- `theme`: colores, logo, fondo
- `texts`: textos visibles
- `features`: toggles UI
Textos opcionales recomendados:
- `texts.subtitle`
- `texts.footerNote`

## Rutas soportadas
- Dominio matriz: `https://tu-dominio.com/login/ypf`
- Alternativas: `?client=ypf` o subdominio `ypf.tu-dominio.com`

## Flujo recomendado
1) Crear JSON del cliente.
2) Subir assets (logo / background) en `client/public/assets/clients/{clientId}`.
3) Configurar `logo` y `backgroundImage` con URLs locales (ver `docs/ASSETS.md`).
4) Probar `https://tu-dominio.com/login/{clientId}`.

