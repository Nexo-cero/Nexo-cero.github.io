{
  "project_name": "BoscasExpress v2.0",
  "description": "Plataforma de empleo para Bocas del Toro, Panamá. Permite a trabajadores, clientes y empresas conectarse para oportunidades laborales.",
  "tech_stack": {
    "language": "JavaScript",
    "framework": "Express.js",
    "database": "SQLite3",
    "realtime": "Socket.IO",
    "auth": "JWT + Google OAuth",
    "email": "Nodemailer"
  },
  "features": [
    {
      "id": "auth",
      "name": "Autenticación",
      "description": "Registro con verificación por email, login y OAuth con Google",
      "endpoints": [
        { "method": "POST", "path": "/api/register", "auth": false },
        { "method": "POST", "path": "/api/verify-email", "auth": false },
        { "method": "POST", "path": "/api/resend-code", "auth": false },
        { "method": "POST", "path": "/api/login", "auth": false }
      ]
    },
    {
      "id": "user_profile",
      "name": "Perfil de Usuario",
      "description": "Gestión del perfil y configuración del usuario autenticado",
      "endpoints": [
        { "method": "GET", "path": "/api/me", "auth": true },
        { "method": "PUT", "path": "/api/me/role", "auth": true },
        { "method": "PUT", "path": "/api/me/status", "auth": true },
        { "method": "DELETE", "path": "/api/me", "auth": true },
        { "method": "POST", "path": "/api/me/avatar", "auth": true }
      ]
    },
    {
      "id": "role_profiles",
      "name": "Perfiles por Rol",
      "description": "Crear y gestionar perfiles de trabajador, cliente y empresa",
      "endpoints": [
        { "method": "GET", "path": "/api/profile/worker", "auth": true },
        { "method": "GET", "path": "/api/profile/client", "auth": true },
        { "method": "GET", "path": "/api/profile/company", "auth": true },
        { "method": "POST", "path": "/api/profile/worker", "auth": true },
        { "method": "POST", "path": "/api/profile/client", "auth": true },
        { "method": "POST", "path": "/api/profile/company", "auth": true }
      ]
    },
    {
      "id": "workers_directory",
      "name": "Directorio de Trabajadores",
      "description": "Directorio público para buscar trabajadores",
      "endpoints": [
        { "method": "GET", "path": "/api/workers", "auth": false },
        { "method": "GET", "path": "/api/workers/available", "auth": false },
        { "method": "GET", "path": "/api/workers/:id", "auth": false }
      ]
    },
    {
      "id": "job_requests",
      "name": "Solicitudes de Trabajo",
      "description": "Crear, gestionar y responder solicitudes de trabajo",
      "endpoints": [
        { "method": "GET", "path": "/api/requests", "auth": true },
        { "method": "POST", "path": "/api/requests", "auth": true },
        { "method": "PUT", "path": "/api/requests/:id", "auth": true },
        { "method": "DELETE", "path": "/api/requests/:id", "auth": true },
        { "method": "POST", "path": "/api/requests/send", "auth": true },
        { "method": "PUT", "path": "/api/requests/:id/accept", "auth": true },
        { "method": "PUT", "path": "/api/requests/:id/reject", "auth": true },
        { "method": "GET", "path": "/api/requests/available", "auth": false },
        { "method": "GET", "path": "/api/requests/company", "auth": false },
        { "method": "GET", "path": "/api/requests/completed", "auth": true }
      ]
    },
    {
      "id": "reviews",
      "name": "Reseñas",
      "description": "Dejar y ver reseñas de trabajadores",
      "endpoints": [
        { "method": "POST", "path": "/api/reviews", "auth": true },
        { "method": "GET", "path": "/api/reviews/:workerId", "auth": false },
        { "method": "GET", "path": "/api/reviews/check/:workerId/:jobId", "auth": true }
      ]
    },
    {
      "id": "notifications",
      "name": "Notificaciones",
      "description": "Notificaciones en tiempo real y REST",
      "endpoints": [
        { "method": "GET", "path": "/api/notifications", "auth": true },
        { "method": "GET", "path": "/api/notifications/unread-count", "auth": true },
        { "method": "PUT", "path": "/api/notifications/:id/read", "auth": true },
        { "method": "PUT", "path": "/api/notifications/read-all", "auth": true }
      ]
    },
    {
      "id": "stats",
      "name": "Estadísticas",
      "description": "Estadísticas públicas de la plataforma",
      "endpoints": [
        { "method": "GET", "path": "/api/stats", "auth": false }
      ]
    },
    {
      "id": "listings",
      "name": "Publicaciones Laborales",
      "description": "Publicaciones públicas de empleo",
      "endpoints": [
        { "method": "GET", "path": "/api/listings", "auth": false },
        { "method": "POST", "path": "/api/listings", "auth": true }
      ]
    }
  ]
}
