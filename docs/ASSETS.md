# Assets por cliente

## Ubicacion recomendada
Colocar assets estaticos dentro de `client/public/assets/clients/`:

Ejemplo:
- `client/public/assets/clients/ypf/logo.png`
- `client/public/assets/clients/ypf/background.jpg`

## Referencias en config
En cada JSON de cliente:
- `"logo": "/assets/clients/ypf/logo.png"`
- `"backgroundImage": "/assets/clients/ypf/background.jpg"`

## Branding del portal matriz
Opcionalmente configurar en `client/.env`:
- `REACT_APP_BRAND_NAME=Portal de Acceso`
- `REACT_APP_BRAND_LOGO=/assets/brand/logo.png`
- `REACT_APP_SUPPORT_URL=https://tu-dominio.com/soporte`

