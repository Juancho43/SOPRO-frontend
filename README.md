# SOPRO Frontend Client 🛡️

[![Angular Version](https://img.shields.io/badge/Angular-21.2-DD0031?style=flat&logo=angular)](https://angular.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Angular Material](https://img.shields.io/badge/UI-Angular%20Material%2021-FFA726?style=flat&logo=materialdesign)](https://material.angular.dev/)
[![Auth](https://img.shields.io/badge/Auth-Firebase%20Auth-FFCA28?style=flat&logo=firebase)](https://firebase.google.com/)
[![Testing](https://img.shields.io/badge/Testing-Vitest-6E9F18?style=flat&logo=vitest)](https://vitest.dev/)
[![Hosting](https://img.shields.io/badge/Deploy-Firebase%20Hosting-FF8F00?style=flat&logo=firebase)](https://firebase.google.com/docs/hosting)

Cliente web inmersivo para el **Sistema Operativo Personal (SOPRO)**. Diseñado con una **Feature-Driven Architecture** moderna, reactividad basada en **Angular Signals** y **rxResource**, componentes 100% **Standalone** y una estética *Cyberpunk / Dark Slate* orientada a maximizar el foco y la disciplina diaria sin distracciones.

---

## 📑 Tabla de Contenidos

- [Visión General](#-visión-general)
- [Arquitectura del Frontend](#-arquitectura-del-frontend)
  - [Diagrama de Flujo y Capas](#diagrama-de-flujo-y-capas)
  - [Estrategia de Layouts (Inmersivo vs General)](#estrategia-de-layouts-focuslayout-vs-mainlayout)
  - [Patrón Dual: HTTP Service + Helper Facade](#patrón-dual-http-service--helper-facade)
  - [Estructura de Directorios](#estructura-de-directorios)
- [Módulos y Funcionalidades](#-módulos-y-funcionalidades)
  - [Autenticación (Firebase Auth)](#autenticación-featureslogin)
  - [Dashboard Central](#dashboard-central-featuresdashboard)
  - [Rituales del Ganador](#rituales-del-ganador-featuresrituals)
  - [Arsenal de Hábitos, Dominios y Trofeos](#arsenal-de-hábitos-dominios-y-trofeos-featuresstreak)
  - [Proxy Focusmate & Finanzas](#proxy-focusmate--finanzas)
- [Pila Tecnológica](#-pila-tecnológica)
- [Requisitos Previos](#-requisitos-previos)
- [Configuración de Entorno](#-configuración-de-entorno)
- [Scripts y Comandos de Desarrollo](#-scripts-y-comandos-de-desarrollo)
- [Despliegue a Producción](#-despliegue-a-producción)

---

## 🎯 Visión General

El cliente web de **SOPRO** transforma la gestión de objetivos personales en un entorno interactivo y gamificado:
- **Flujo de Ritual Inmersivo:** Formulario cronometrado que guía al usuario a escribir 1 agradecimiento y sus 10 metas en tiempo presente antes de comenzar el día.
- **Auditoría de Inercia:** Visualización de la Racha Maestra y rachas individuales por hábito.
- **Balance Integral:** Gráficos tipo radar para medir la consistencia en múltiples dominios (Salud, Intelecto, Negocios, etc.).
- **Sala de Trofeos:** Desbloqueo visual de logros individuales y trofeos compuestos de sinergia.

---

## 🏛 Arquitectura del Frontend

La aplicación sigue los lineamientos de arquitectura detallados en `ARCHITECTURE.md`, basada en principios de reactividad moderna y desacoplamiento.

### Diagrama de Flujo y Capas

```mermaid
graph TD
    A[Layout Inmersivo / FocusLayout o MainLayout] --> B[Smart Components / Vistas de Feature]
    B --> C[Dumb Components / Presentacionales: Cards, Forms, Accordions]
    B --> D[State Facade / *Helper con rxResource y Signals]
    D --> E[Data Layer / *Http con HttpClient]
    E --> F[Backend API REST & Firebase Auth Interceptors]
```

### Estrategia de Layouts (`FocusLayout` vs `MainLayout`)

Para proteger la atención del usuario en momentos críticos, la aplicación implementa dos layouts independientes:
1. **`FocusLayout` (Modo Túnel / Libre de Distracciones):** Sin barras de navegación, sin menús laterales y con fondo oscuro neutro. Utilizado en:
   - Pantalla de inicio de sesión (`/login`).
   - Formulario de creación de ritual (`/rituals/form`).
   - Pantalla de celebración de racha (`/streaks/celebration`).
2. **`MainLayout` (Modo Comando Operativo):** Incluye la barra superior (`Topbar`) con selector de temas y la barra de navegación (`Navbar`) contextual. Utilizado en:
   - Panel principal (`/dashboard`).
   - Historial de rituales (`/rituals`).
   - Dominios y Trofeos (`/streaks`).
   - Módulo de Finanzas (`/finances`).

### Patrón Dual: HTTP Service + Helper Facade

Cada funcionalidad separa la comunicación de red del manejo del estado reactivo:
- **`*Http` Service (Data Layer):** Realiza peticiones HTTP puras mediante `HttpClient`, devolviendo observables (`Observable<T>`). Las peticiones son interceptadas automáticamente por `authInterceptor` para adjuntar el JWT `Authorization: Bearer <token>`.
- **`*Helper` Service (State Facade):** Inyectable en `root`. Convierte las llamadas HTTP en recursos reactivos de Angular con `rxResource`. Expone señales de solo lectura (`computed`) con estados de carga (`isLoading`), errores (`error`) y datos listos para consumir por las plantillas HTML sin necesidad de `subscribe()` manual.

### Estructura de Directorios

```text
SOPRO-frontend/
├── src/
│   ├── app/
│   │   ├── core/                      # Componentes estructurales y servicios globales
│   │   │   ├── focus-layout/          # Layout inmersivo sin navegación
│   │   │   ├── main-layout/           # Layout principal con navegación
│   │   │   ├── navbar/                # Barra de navegación interactiva
│   │   │   ├── topbar/                # Barra superior y control de perfil
│   │   │   ├── helpers/               # Utilidades globales (DialogHelper, etc.)
│   │   │   └── logic/                 # Servicios globales (ThemePicker, LocalStorage)
│   │   ├── features/                  # Módulos organizados por dominio funcional
│   │   │   ├── dashboard/             # Vista central y alertas de actualización
│   │   │   ├── focusmate/             # Componentes de sesiones co-working
│   │   │   ├── login/                 # Autenticación con Google y Firebase
│   │   │   ├── rituals/               # Formulario de ritual, acordeón e historial
│   │   │   └── streak/                # Hábitos, dominios de vida y trofeos
│   │   ├── environments/              # Configuraciones de entorno (API URL y Firebase)
│   │   ├── app.config.ts              # Proveedores globales (Router, Interceptors, Firebase)
│   │   ├── app.routes.ts              # Tabla de rutas con Lazy Loading
│   │   └── app.ts                     # Componente raíz
│   └── styles.scss                    # Variables CSS, temas y estilos globales
├── angular.json                       # Configuración de compilación Angular
├── package.json                       # Dependencias y scripts de npm
└── vitest.config.ts                   # Configuración del motor de pruebas Vitest
```

---

## 🚀 Módulos y Funcionalidades

### Autenticación (`features/login`)
- Inicio de sesión con un solo clic mediante **Google Auth** respaldado por Firebase.
- Interceptores HTTP (`auth.interceptor.ts` y `auth-error.interceptor.ts`):
  - Inyecta automáticamente el token JWT actual en el encabezado `Authorization: Bearer <idToken>` hacia el backend Go.
  - Redirección automática ante errores `401 Unauthorized`.
- Guards de navegación funcionales (`authGuard` y `GuestGuard`).

### Dashboard Central (`features/dashboard`)
- Tarjeta de racha maestra con feedback motivacional e indicador de racha récord.
- Indicador visual del estado del ritual del día (completado vs pendiente).
- Acordeón de sesiones de Focusmate y accesos rápidos.

### Rituales del Ganador (`features/rituals`)
- Formulario con campos dinámicos para las 10 metas diarias en tiempo presente y 1 agradecimiento.
- Validaciones en tiempo real para evitar campos vacíos o duplicados.
- Historial en formato acordeón y calendario interactivo de consulta histórica.

### Arsenal de Hábitos, Dominios y Trofeos (`features/streak`)
- **Hábitos:** Lista de hábitos atómicos con switch de check-in diario y contador de racha.
- **Dominios:** Agrupación categórica con colores personalizados y gráfico de radar de balance vital.
- **Trofeos y Trofeos de Sinergia:** Vitrina de trofeos con estado de desbloqueo, descripciones y requisitos multicondición.

### Proxy Focusmate & Finanzas
- Visualización de sesiones completadas en Focusmate para correlacionar horas de trabajo profundo con la consistencia de hábitos.
- Vista de finanzas personales para metas de ahorro y punto de equilibrio mensual.

---

## 💻 Pila Tecnológica

| Componente | Tecnología | Versión |
|:---|:---|:---:|
| **Framework** | [Angular](https://angular.dev/) (Standalone & Zoneless-ready) | 21.2.x |
| **Lenguaje** | [TypeScript](https://www.typescriptlang.org/) | 5.9.x |
| **Componentes UI** | [Angular Material](https://material.angular.dev/) & CDK | 21.2.x |
| **Reactividad** | Angular Signals (`signal`, `computed`, `rxResource`) | 21.2.x |
| **Autenticación** | [@angular/fire](https://github.com/angular/angularfire) / Firebase Web SDK | 20.0 / 12.18 |
| **Testing** | [Vitest](https://vitest.dev/) con `@analogjs/vite-plugin-angular` | 4.1.x |
| **Estilos** | SCSS modular y CSS Custom Properties | — |

---

## 📋 Requisitos Previos

- [Node.js](https://nodejs.org/) v20 o superior.
- [npm](https://www.npmjs.com/) v10 o superior (compatible con Angular CLI 21).

---

## ⚙️ Configuración de Entorno

Las variables de conexión se encuentran bajo la carpeta `src/environments/`:

- `src/environments/environment.development.ts` (desarrollo local).
- `src/environments/environment.ts` (entorno de producción).

Estructura requerida:

```typescript
export const environment = {
  production: false,
  // URL de la API del Backend Go (puerto 8080 nativo o 8088 en contenedor Docker)
  apiUrl: 'http://localhost:8088/api',
  firebaseConfig: {
    apiKey: "AIzaSy...",
    authDomain: "tu-proyecto.firebaseapp.com",
    projectId: "tu-proyecto",
    storageBucket: "tu-proyecto.firebasestorage.app",
    messagingSenderId: "1234567890",
    appId: "1:1234567890:web:abcdef...",
    measurementId: "G-XXXXXXXXXX"
  }
};
```

---

## 🛠 Scripts y Comandos de Desarrollo

```bash
# 1. Instalar dependencias del proyecto
npm install

# 2. Iniciar el servidor de desarrollo en http://localhost:4200
npm start
# o alternativamente:
ng serve

# 3. Compilar para producción (archivos generados en dist/)
npm run build

# 4. Modo escucha para compilaciones en desarrollo
npm run watch

# 5. Ejecutar las pruebas unitarias con Vitest
npm test

# 6. Ejecutar pruebas unitarias en modo escucha (watch mode)
npm run test:watch
```

---

## 🚀 Despliegue a Producción

El proyecto está configurado para desplegarse de manera directa en **Firebase Hosting**:

```bash
# Compilar y desplegar a Firebase Hosting
npm run deploy
```
