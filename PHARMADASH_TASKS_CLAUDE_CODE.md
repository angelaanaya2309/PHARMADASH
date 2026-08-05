# PharmaDash — Tareas de Ejecución para Claude Code

> Checklist granular derivado de `PHARMADASH_PLAN_CLAUDE_CODE.md`. Ejecuta las fases **en orden**. Dentro de cada fase, las tareas también están ordenadas por dependencia. Marca cada casilla al terminarla, corre los tests de la fase antes de pasar a la siguiente, y haz un commit pequeño y descriptivo por tarea o por grupo lógico de tareas.

**Convención de commits sugerida:** `feat(scope): descripción corta` / `test(scope): descripción corta` / `chore(scope): descripción corta`. Ejemplo: `feat(inventario): agregar caso de uso AdjustInventoryUseCase`.

---

## Fase 0 — Scaffolding del proyecto

- [ ] Crear estructura de carpetas raíz: `backend/`, `frontend/`, `docker-compose.yml`, `README.md`.
- [ ] Inicializar `backend/` con `npm init`, TypeScript, `ts-node-dev` (o `tsx`) para desarrollo.
- [ ] Configurar ESLint + Prettier en `backend/` (reglas estrictas: no `any` implícito, no variables sin usar).
- [ ] Instalar dependencias backend: `express`, `@prisma/client`, `prisma` (dev), `zod`, `bcrypt`, `jsonwebtoken`, `cors`, `dotenv`, `jest`, `ts-jest`, `@types/*` correspondientes, `supertest` (para tests de integración de endpoints si aplica).
- [ ] Crear estructura de carpetas del backend según la arquitectura limpia (sección 2 del plan): `src/domain`, `src/application`, `src/infrastructure`, `src/presentation`, `src/shared`, `tests/`.
- [ ] Configurar `jest.config.ts` con `coverageThreshold` global al 80%.
- [ ] Inicializar `frontend/` con Angular CLI (`ng new pharmadash-frontend --routing --style=scss`).
- [ ] Instalar dependencias frontend: cliente HTTP ya viene con Angular; agregar librería de gráficos (`ngx-charts` o `chart.js` + `ng2-charts`).
- [ ] Crear estructura de carpetas del frontend según sección 2 del plan: `core/`, `shared/`, `features/{auth,inventario,ventas,dashboard,laboratorios,alertas-config,auditoria}`.
- [ ] Escribir `docker-compose.yml` con 3 servicios: `postgres` (con volumen persistente y variables de entorno), `backend`, `frontend`. Exponer puertos claros (ej. 5432, 3000, 4200).
- [ ] Crear `.env.example` en `backend/` con `DATABASE_URL`, `JWT_SECRET`, `PORT`.
- [ ] Crear `.gitignore` raíz (node_modules, dist, .env, etc.) y verificar que no se suba nada sensible.
- [ ] Primer commit: `chore: scaffolding inicial del monorepo`.

**Criterio de salida de la fase:** `docker compose up` levanta Postgres sin errores (aunque backend/frontend aún no tengan lógica).

---

## Fase 1 — Capa de Dominio

- [ ] Definir entidades TypeScript en `domain/entities/`: `Usuario`, `Laboratorio`, `Medicamento`, `Inventario`, `RegistroTemperatura`, `ConfiguracionAlerta`, `Venta`, `VentaDetalle`, `Auditoria` (interfaces/tipos, sin dependencia de Prisma).
- [ ] Definir enums de dominio: `Rol`, `Categoria`, `EstadoMedicamento`, `EstadoVenta`.
- [ ] Definir interfaces de repositorio (puertos) en `domain/repositories/`: `IUserRepository`, `ILaboratoryRepository`, `IMedicineRepository`, `IInventoryRepository`, `ITemperatureLogRepository`, `IAlertConfigRepository`, `ISaleRepository`, `IAuditRepository`.
- [ ] Implementar función pura de cálculo de impuesto: `calcularImpuestoLinea(precioUnitario, cantidad, porcentajeImpuesto)` → `{ subtotalLinea, impuestoValor }`, redondeando a 2 decimales.
- [ ] Implementar helper `diffInDays(fecha1, fecha2)` en `shared/utils/date.util.ts`.
- [ ] Implementar helper `round2(valor)` para redondeo monetario en `shared/utils/money.util.ts`.
- [ ] **Test unitario:** `calcularImpuestoLinea` con los 3 porcentajes (0%, 5%, 10%) y casos de cantidades/decimales que fuercen redondeo.
- [ ] **Test unitario:** `diffInDays` con fechas pasadas, futuras y el mismo día.
- [ ] Commit: `feat(domain): entidades, interfaces de repositorio y funciones puras de dominio`.

**Criterio de salida:** `npm test` pasa en `backend/` solo con los tests de dominio, sin tocar base de datos.

---

## Fase 2 — Infraestructura (Prisma + Seed)

- [ ] Escribir `prisma/schema.prisma` completo según la sección 3.1 del plan (todos los modelos, enums, `@@index`, tipos `Decimal(10,2)`).
- [ ] Ejecutar `npx prisma migrate dev --name init` y verificar que la migración se genera correctamente contra el Postgres de Docker.
- [ ] Implementar `infrastructure/prisma/prisma-client.ts` (instancia única de `PrismaClient`, patrón singleton).
- [ ] Implementar cada repositorio concreto en `infrastructure/repositories/` cumpliendo su interfaz de dominio: `PrismaUserRepository`, `PrismaLaboratoryRepository`, `PrismaMedicineRepository`, `PrismaInventoryRepository`, `PrismaTemperatureLogRepository`, `PrismaAlertConfigRepository`, `PrismaSaleRepository`, `PrismaAuditRepository`.
  - [ ] `PrismaMedicineRepository`: incluir método `findManyPaginated({ page, search, categoria, estado })` con `include` de `laboratorio` e `inventario`.
  - [ ] `PrismaInventoryRepository`: incluir método `adjustStock(medicamentoId, delta)` transaccional.
  - [ ] `PrismaTemperatureLogRepository`: incluir método `findLastByMedicamento(medicamentoId)` usando el índice compuesto.
  - [ ] `PrismaSaleRepository`: incluir métodos para crear venta con detalles en una transacción y para cambiar `estado`.
  - [ ] `PrismaAuditRepository`: método `log({ usuarioId, accion, entidad, entidadId, detalle })`.
- [ ] Escribir `prisma/seed.ts`:
  - [ ] 2 usuarios (`admin@pharmadash.com` / `cajero@pharmadash.com`), passwords hasheadas con bcrypt.
  - [ ] 3-4 laboratorios de ejemplo.
  - [ ] `ConfiguracionAlerta` con los 3 registros exactos del DER (Genérico 10/30, Antibiótico 5/15, Cadena de Frío 20/20 + rango 2-8°C).
  - [ ] 15-20 medicamentos repartidos en las 3 categorías, cada uno con su fila en `Inventario`, variando `estado` (la mayoría ACTIVO, alguno AGOTADO/DESCONTINUADO para probar el filtro).
  - [ ] Asegurar que **al menos 3-4 medicamentos** queden en estado crítico visualmente (stock bajo el umbral) y **2-3** con vencimiento próximo, para que la demo se vea bien de inmediato.
  - [ ] Para los medicamentos de Cadena de Frío, insertar al menos 1 registro en `RegistroTemperatura` cada uno; que **al menos uno** quede fuera de rango (2-8°C) para probar la alerta por temperatura.
- [ ] Agregar script `"seed": "ts-node prisma/seed.ts"` y `"db:reset": "prisma migrate reset --force"` en `package.json`.
- [ ] Commit: `feat(infrastructure): prisma schema, migraciones, repositorios concretos y seed`.

**Criterio de salida:** `npx prisma migrate reset --force` corre sin errores y deja la BD con datos de ejemplo consistentes.

---

## Fase 3 — Casos de uso (Application Layer)

Para cada caso de uso: implementarlo recibiendo sus dependencias por constructor (interfaces de dominio), y escribir su test unitario con repos mockeados **antes o junto con** la implementación.

### Autenticación
- [ ] `LoginUseCase` (valida credenciales, retorna JWT + datos de usuario sin password). Test: credenciales válidas, inválidas, usuario inactivo.

### Medicamentos / Inventario
- [ ] `ListMedicinesUseCase` (paginado + filtros). Test: paginación correcta, filtro por nombre/categoría/estado.
- [ ] `GetMedicineDetailUseCase` (incluye laboratorio, inventario, última temperatura si aplica). Test: caso feliz y "no encontrado".
- [ ] `CreateMedicineUseCase` (valida SKU único, crea `Medicamento` + `Inventario` inicial, audita). Test: creación exitosa, SKU duplicado (error 409).
- [ ] `UpdateMedicineUseCase` (audita valores antes/después). Test: actualización exitosa, medicamento inexistente.
- [ ] `DiscontinueMedicineUseCase` (soft delete → `estado = DESCONTINUADO`, audita). Test: verifica que la fila **sigue existiendo** en el repo mock tras ejecutarse.
- [ ] `AdjustInventoryUseCase` (ajuste manual de stock, ej. reposición; no permite stock negativo; audita). Test: ajuste positivo, ajuste que dejaría stock negativo (debe rechazar).
- [ ] `RegisterTemperatureUseCase` (inserta nueva lectura, audita). Test: inserción exitosa, medicamento que no es de Cadena de Frío (decidir si se permite o se rechaza, y testear esa decisión).
- [ ] `GetTemperatureHistoryUseCase`. Test: retorna lecturas ordenadas por fecha descendente.

### Alertas
- [ ] `AlertEvaluatorService` (`esStockCritico`, `esVencimientoProximo`) según sección 4 del plan. Test: los 3 escenarios de categoría, caso límite exacto en el umbral, caso sin lecturas de temperatura aún, caso fuera de rango de temperatura.
- [ ] `GetDashboardKpisUseCase` (ingresos del día, contador stock crítico, contador vencimiento próximo). Test: cálculo correcto con datos mockeados.
- [ ] `GetTopSoldMedicinesUseCase` (Top 5). Test: orden correcto, empate, menos de 5 productos vendidos.

### Laboratorios
- [ ] `ListLaboratoriesUseCase`, `CreateLaboratoryUseCase`, `UpdateLaboratoryUseCase`. Tests básicos de cada uno (incluyendo nombre duplicado si aplica `@unique`).

### Configuración de Alertas
- [ ] `GetAlertConfigUseCase`, `UpdateAlertConfigUseCase` (audita el cambio). Test: actualización válida, valores negativos rechazados por validación.

### Ventas
- [ ] `CreateSaleUseCase`: valida stock por línea, calcula impuesto por línea (usa `calcularImpuestoLinea`), calcula subtotal/total, crea venta en `PENDIENTE`, descuenta `Inventario.stock`, audita — todo en una sola transacción simulada en el mock. Test: venta válida con líneas mixtas de categorías, stock insuficiente en una línea (debe rechazar **toda** la venta, no descontar nada), cálculo correcto de impuestos por categoría.
- [ ] `ConfirmSaleUseCase`. Test: confirma una venta `PENDIENTE`, rechaza confirmar una ya `CONFIRMADA` o `ANULADA`.
- [ ] `VoidSaleUseCase`: cambia a `ANULADA`, **restituye stock**, audita con motivo. Test: anulación exitosa restituye stock correctamente, rechaza anular una venta ya `ANULADA`.
- [ ] `ListSalesUseCase` (para la vista de gestión de ventas, con filtro por estado). Test básico de filtrado.

- [ ] Commit(s): `feat(application): casos de uso de <módulo> + tests` (uno por módulo o agrupado, según prefieras ir commiteando).

**Criterio de salida:** `npm test -- --coverage` en `backend/` ya refleja buena cobertura solo con dominio + aplicación (los repos mockeados no requieren BD real).

---

## Fase 4 — Capa de Presentación (Backend)

- [ ] Implementar `presentation/middlewares/auth.middleware.ts` (valida JWT, adjunta `usuario` al `request`).
- [ ] Implementar `presentation/middlewares/rbac.middleware.ts` (`rbac(['ADMINISTRADOR'])`, etc.).
- [ ] Implementar `presentation/middlewares/error.middleware.ts` (captura errores de dominio/aplicación y los traduce a códigos HTTP: 400 validación, 401 no autenticado, 403 no autorizado, 404 no encontrado, 409 conflicto/duplicado, 500 genérico).
- [ ] Implementar `presentation/validators/` con esquemas Zod para cada endpoint (login, crear/editar medicamento, ajuste de inventario, registrar temperatura, crear venta, configuración de alertas, laboratorios).
- [ ] Implementar controllers y rutas para cada recurso de la tabla de endpoints (sección 5 del plan):
  - [ ] `auth.routes.ts` → `POST /api/auth/login`
  - [ ] `medicines.routes.ts` → CRUD + inventario + temperaturas
  - [ ] `laboratories.routes.ts`
  - [ ] `alert-config.routes.ts`
  - [ ] `sales.routes.ts` → crear, confirmar, anular, listar
  - [ ] `dashboard.routes.ts` → kpis, top-vendidos
  - [ ] `audit.routes.ts`
- [ ] Registrar todas las rutas en `app.ts`/`server.ts`, aplicando `authMiddleware` global (excepto login) y `rbacMiddleware` por ruta según la tabla de roles.
- [ ] Configurar `cors` para aceptar el origen del frontend (`http://localhost:4200`).
- [ ] **Test de integración (supertest, opcional pero recomendado):** al menos un happy-path end-to-end por módulo crítico (login → crear medicamento → crear venta → ver KPI), usando una BD de test o el mismo Postgres de Docker con reset entre tests.
- [ ] Commit: `feat(presentation): controllers, rutas y middlewares del backend`.

**Criterio de salida:** con `docker compose up`, se puede hacer login vía `curl`/Postman y navegar los endpoints principales manualmente.

---

## Fase 5 — Frontend: Autenticación y esqueleto

- [ ] Implementar `core/services/auth.service.ts` (login, logout, guardar token, exponer usuario/rol actual).
- [ ] Implementar `core/interceptors/jwt.interceptor.ts` (adjunta `Authorization: Bearer`, redirige a `/login` en 401).
- [ ] Implementar `core/guards/auth.guard.ts` y `core/guards/role.guard.ts`.
- [ ] Construir `features/auth/login/` (formulario reactivo, manejo de error de credenciales).
- [ ] Configurar `app.routes.ts` con rutas protegidas por guard/rol para cada feature futura (inventario, ventas, dashboard, laboratorios, alertas-config, auditoría).
- [ ] Construir layout base (navbar/sidebar) que oculte opciones de menú según el rol.
- [ ] Commit: `feat(auth): login, guards e interceptor JWT en frontend`.

**Criterio de salida:** login funcional contra el backend real, redirección correcta según rol.

---

## Fase 6 — Frontend: Inventario

- [ ] `features/inventario/services/medicine.service.ts` (consumo de todos los endpoints de medicamentos/inventario/temperaturas).
- [ ] Listado paginado con tabla: nombre, categoría, laboratorio, stock, imagen miniatura, badges de alerta (consumidos ya resueltos desde backend).
- [ ] Filtros de búsqueda (nombre) y select (categoría, estado), con debounce en el input.
- [ ] Formulario de creación/edición de medicamento (incluye selección de laboratorio, carga de `imagenUrl`).
- [ ] Acción "descontinuar" (llama al soft-delete) con confirmación en UI, visible solo ADMIN.
- [ ] Vista de detalle de medicamento con histórico de temperatura (si es Cadena de Frío) y formulario para registrar nueva lectura (ADMIN).
- [ ] Acción de ajuste manual de inventario (ADMIN).
- [ ] Commit: `feat(inventario): listado, filtros, CRUD, alertas visuales, temperatura e inventario`.

**Criterio de salida:** flujo completo de gestión de medicamentos operativo end-to-end contra el backend real.

---

## Fase 7 — Frontend: Ventas

- [ ] `features/ventas/services/sale.service.ts`.
- [ ] Componente "Venta Rápida": buscador/autocomplete de medicamentos activos, carrito temporal en memoria (signal o servicio), edición de cantidades, validación de stock en cliente (UX) además de la del backend.
- [ ] Resumen de venta antes de confirmar: por línea mostrar `impuestoPorcentaje` e `impuestoValor`, y totales (`subtotal`, `impuestoTotal`, `totalFinal`).
- [ ] Vista de gestión de ventas: tabla con estado (badge PENDIENTE/CONFIRMADA/ANULADA), acción de confirmar (ADMIN, CAJERO) y anular (solo ADMIN, con motivo).
- [ ] Commit: `feat(ventas): venta rápida, cálculo de impuestos e gestión de estados`.

**Criterio de salida:** se puede completar una venta de principio a fin y ver el stock actualizado en el módulo de inventario.

---

## Fase 8 — Frontend: Dashboard

- [ ] `features/dashboard/services/dashboard.service.ts`.
- [ ] Tarjetas de KPI (ingresos del día, contador stock crítico, contador vencimiento próximo).
- [ ] Gráfico de barras Top 5 medicamentos más vendidos.
- [ ] Ruta protegida solo para ADMIN (verificar que el guard de rol funcione realmente, no solo ocultar el link del menú).
- [ ] Commit: `feat(dashboard): KPIs y gráfico top 5`.

---

## Fase 9 — Frontend: Módulos administrativos

- [ ] `features/laboratorios/`: listado + formulario CRUD simple.
- [ ] `features/alertas-config/`: formulario por categoría para editar `stockCritico`, `diasVencimientoProximo`, `temperaturaMin/Max` (solo Cadena de Frío).
- [ ] `features/auditoria/`: tabla filtrable por usuario/entidad/rango de fechas, mostrando el detalle JSON de forma legible.
- [ ] Commit: `feat(admin): módulos de laboratorios, configuración de alertas y auditoría`.

---

## Fase 10 — Pulido general

- [ ] Manejo consistente de errores HTTP en el frontend (toast/snackbar con el mensaje del backend).
- [ ] Loading states (spinners/skeletons) en listados y formularios.
- [ ] Validaciones de formularios reactivos coherentes con las validaciones Zod del backend (mismos mensajes cuando sea posible).
- [ ] Revisión de accesibilidad básica (labels, contraste de los badges de alerta).
- [ ] Revisión general de que no queden `console.log` de depuración.
- [ ] Escribir `README.md` completo: cómo levantar el proyecto (`docker compose up`), credenciales de prueba (admin/cajero), justificación de la elección de base de datos (sección 1 del plan), resumen de arquitectura y decisiones SOLID/DRY, cómo correr los tests y ver la cobertura.
- [ ] Commit: `chore: pulido de UX, manejo de errores y README final`.

---

## Fase 11 — Verificación final antes de entregar

- [ ] Correr `npx prisma migrate reset --force` + `npm run seed` desde cero y confirmar que todo carga sin errores.
- [ ] Correr `docker compose down -v && docker compose up` desde cero (sin ningún estado previo) y confirmar que el sistema queda 100% funcional sin pasos manuales.
- [ ] Correr `npm test -- --coverage` en `backend/` y confirmar que el total es **>80%**; si no, identificar los archivos con menor cobertura y agregar los tests faltantes.
- [ ] Recorrer manualmente el checklist de aceptación completo de la sección 10 del plan (`PHARMADASH_PLAN_CLAUDE_CODE.md`), uno por uno.
- [ ] Verificar que el repositorio de GitHub es público y que el `README.md` se ve bien renderizado.
- [ ] Preparar mentalmente (o en notas) una demo de máximo 10 minutos que toque: login con ambos roles, CRUD + alertas de inventario, una venta completa con impuestos, anulación de una venta, dashboard, y (si alcanza el tiempo) auditoría/configuración de alertas como "valor agregado" a mencionar en los 5 minutos de preguntas.
- [ ] Commit final: `chore: verificación final y ajustes previos a entrega`.

---

## Notas para Claude Code durante la ejecución

- No avances a la siguiente fase si los tests de la fase actual no pasan.
- Si una tarea requiere una decisión de diseño no cubierta explícitamente en el plan, consultame y sugiere la dicision mas simple y consistente con Clean Architecture/SOLID, y déjala documentada en un comentario breve o en el README — y siempre preguntame en caso de ver alguna inconsistencia o tener alguna duda.
- Prioriza que el flujo completo (login → inventario → venta → dashboard) funcione de punta a punta lo antes posible, incluso de forma básica, y luego itera agregando las features administrativas (Fase 9) y el pulido (Fase 10) — esto reduce el riesgo si el tiempo se agota antes de terminar todo.
