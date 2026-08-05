# PharmaDash — Plan de Desarrollo para Claude Code

> Este documento es la especificación técnica que Claude Code debe seguir para construir el proyecto de principio a fin. Está derivado del Documento de Especificación de Requisitos (DER) original, **más un conjunto de ajustes al modelo de datos** definidos posteriormente (ver sección 3). Úsalo como fuente de verdad; si hay ambigüedad, prioriza las Reglas de Negocio (RN) sobre suposiciones propias.

## 0. Contexto del proyecto

**Nombre:** PharmaDash — sistema de gestión de inventario, ventas y dashboard para farmacia.
**Restricción de tiempo del examen:** la sustentación dura 15 min (10 demo + 5 preguntas), así que el sistema debe quedar **ejecutable con un solo comando** (`docker compose up` o `npm run dev` en cada carpeta) y con **datos de ejemplo (seed)** ya cargados para que la demo no dependa de cargar datos a mano.

**Stack obligatorio (RNF-01):**
- Backend: Node.js + TypeScript
- Frontend: Angular (versión LTS más reciente disponible)
- Base de datos: a elegir y justificar (ver sección 1)

---

## 1. Decisión de base de datos (RNF-02)

**Recomendación: PostgreSQL (SQL relacional).**

Justificación a incluir en el README del proyecto:
- RN-01 exige unicidad estricta de SKU/código de barras → constraint `UNIQUE` nativo.
- RN-02 y RN-04 requieren consistencia transaccional fuerte (descontar stock, registrar venta y auditar como una sola operación atómica) → PostgreSQL soporta transacciones ACID nativas, ideal para RNF-03.
- El modelo ahora es aún más relacional (Medicamento, Laboratorio, Inventario, RegistroTemperatura, Venta, VentaDetalle, Auditoria, ConfiguracionAlerta) → un motor relacional evita duplicación e inconsistencias entre estas tablas.
- Prisma ORM da migraciones tipadas y encaja bien con TypeScript.

**Decisión técnica:** Usar **Prisma ORM** por su tipado end-to-end con TypeScript y su manejo simple de transacciones (`prisma.$transaction`).

---

## 2. Arquitectura general

Aplicar **Arquitectura Limpia (Clean Architecture) por capas** en el backend, y **Arquitectura por Features (modular)** en el frontend. Cumplir SOLID y DRY (criterio de evaluación explícito).

```
pharmadash/
├── backend/
│   ├── src/
│   │   ├── domain/            # Entidades, interfaces de repositorio (puertos), reglas de negocio puras
│   │   │   ├── entities/
│   │   │   └── repositories/  # interfaces (contratos)
│   │   ├── application/       # Casos de uso (services)
│   │   ├── infrastructure/    # Implementación de repos con Prisma, DB, config
│   │   │   ├── prisma/
│   │   │   └── repositories/
│   │   ├── presentation/      # Controllers, rutas Express, DTOs, middlewares
│   │   │   ├── controllers/
│   │   │   ├── routes/
│   │   │   ├── middlewares/   # auth, rbac, error handler, audit logger
│   │   │   └── validators/    # esquemas con Zod
│   │   └── shared/            # utils, errores custom, tipos comunes
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── tests/
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/app/
│   │   ├── core/               # auth service, interceptors (JWT), guards (RBAC)
│   │   ├── shared/             # componentes reutilizables
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── inventario/     # listado, filtro, CRUD medicamento + stock, alertas
│   │   │   ├── ventas/         # venta rápida + gestión de estados de factura
│   │   │   ├── dashboard/      # KPIs + gráfico top 5
│   │   │   ├── laboratorios/   # CRUD laboratorios (ADMIN)
│   │   │   ├── alertas-config/ # CRUD configuración de umbrales por categoría (ADMIN)
│   │   │   └── auditoria/      # visor de bitácora (ADMIN)
│   │   └── app.routes.ts
│   └── package.json
├── docker-compose.yml
└── README.md
```

**Principios SOLID a evidenciar explícitamente:**
- **S**: cada caso de uso hace una sola cosa (`CreateSaleUseCase`, `RegisterTemperatureUseCase`, `AdjustInventoryUseCase`, `ConfirmSaleUseCase`, `VoidSaleUseCase`...).
- **O/L**: repositorios como interfaces (`IMedicineRepository`, `IInventoryRepository`, `ITemperatureLogRepository`, `IAuditRepository`, `IAlertConfigRepository`) implementadas por Prisma.
- **I**: interfaces pequeñas y específicas por entidad, no un "God repository".
- **D**: los casos de uso dependen de abstracciones inyectadas por constructor, no de Prisma directamente.

---

## 3. Modelo de datos ajustado

Cambios aplicados respecto a la versión inicial, con su razón de negocio:

| # | Cambio | Motivo |
|---|---|---|
| 1 | `Medicamento` ya no se borra físicamente; tiene `estado` (ACTIVO / AGOTADO / DESCONTINUADO) | Preservar historial de ventas y trazabilidad aunque el producto ya no esté disponible |
| 2 | Nueva tabla `Auditoria` | Trazar quién hizo qué (varios administradores, ediciones, anulaciones) además de saber quién vendió |
| 3 | Nueva tabla `RegistroTemperatura` (histórico) | La temperatura de Cadena de Frío no es un solo valor, es una serie de lecturas en el tiempo |
| 4 | Nueva tabla `Inventario` separada de `Medicamento` | Separar el catálogo (info descriptiva) del stock (info operativa que cambia constantemente) |
| 5 | `VentaDetalle` guarda `impuestoPorcentaje` **y** `impuestoValor` por separado | Mayor claridad contable: se ve la tasa aplicada y el monto exacto en pesos |
| 6 | Índices nuevos en tablas nuevas + búsquedas frecuentes (stock crítico, próximos a vencer) | Rendimiento en las consultas que alimentan RF-04/RF-07 |
| 7 | `Venta.estado`: PENDIENTE / CONFIRMADA / ANULADA | Permitir flujo real de facturación (una venta puede anularse) |
| 8 | Nueva tabla `Laboratorio`, `Medicamento.laboratorioId` | Campo propio y normalizado, no enterrado en un texto genérico |
| 9 | Todos los montos en `Decimal(10,2)` | Evitar errores de redondeo de `Float` al manejar dinero |
| 10 | Nueva tabla `ConfiguracionAlerta` (umbrales por categoría en BD) | No "quemar" los umbrales en código; el admin puede ajustarlos sin desplegar |

### 3.1. Prisma schema (resumen conceptual)

```prisma
enum Rol {
  ADMINISTRADOR
  CAJERO
}

enum Categoria {
  GENERICO
  ANTIBIOTICO
  CADENA_FRIO
}

enum EstadoMedicamento {
  ACTIVO
  AGOTADO
  DESCONTINUADO
}

enum EstadoVenta {
  PENDIENTE
  CONFIRMADA
  ANULADA
}

model Usuario {
  id        String   @id @default(uuid())
  nombre    String
  email     String   @unique
  password  String            // hash bcrypt
  rol       Rol
  activo    Boolean  @default(true)
  ventas    Venta[]
  auditorias Auditoria[]
}

model Laboratorio {
  id       String        @id @default(uuid())
  nombre   String        @unique
  pais     String?
  medicamentos Medicamento[]
}

model Medicamento {
  id                String            @id @default(uuid())
  sku               String            @unique                // RN-01
  nombre            String
  categoria         Categoria
  laboratorioId     String
  laboratorio       Laboratorio       @relation(fields: [laboratorioId], references: [id])
  precioBase        Decimal           @db.Decimal(10, 2)
  fechaVencimiento  DateTime
  imagenUrl         String
  estado            EstadoMedicamento @default(ACTIVO)        // ajuste #1: reemplaza el borrado físico
  inventario        Inventario?
  registrosTemp     RegistroTemperatura[]
  detallesVenta     VentaDetalle[]
  createdAt         DateTime          @default(now())
  updatedAt         DateTime          @updatedAt

  @@index([nombre])                 // RF-02 filtrado por nombre
  @@index([categoria])              // RF-02 filtrado por categoría
  @@index([fechaVencimiento])       // ajuste #6: consulta de "próximos a vencer"
  @@index([estado])                 // listar solo ACTIVO por defecto
}

model Inventario {                  // ajuste #4
  id             String      @id @default(uuid())
  medicamentoId  String      @unique
  medicamento    Medicamento @relation(fields: [medicamentoId], references: [id])
  stock          Int         @default(0)
  stockReservado Int         @default(0)   // opcional: para ventas PENDIENTE aún no confirmadas
  ubicacion      String?                    // ej. estante/bodega, útil a futuro
  updatedAt      DateTime    @updatedAt

  @@index([stock])            // ajuste #6: consulta directa de stock crítico
}

model RegistroTemperatura {        // ajuste #3
  id             String      @id @default(uuid())
  medicamentoId  String
  medicamento    Medicamento @relation(fields: [medicamentoId], references: [id])
  temperatura    Float
  fechaRegistro  DateTime    @default(now())

  @@index([medicamentoId, fechaRegistro])   // ajuste #6: obtener rápido la última lectura
}

model ConfiguracionAlerta {        // ajuste #10
  id                  String    @id @default(uuid())
  categoria           Categoria @unique
  stockCritico        Int
  diasVencimientoProximo Int
  temperaturaMin      Float?    // solo aplica a CADENA_FRIO
  temperaturaMax      Float?    // solo aplica a CADENA_FRIO
  updatedAt           DateTime  @updatedAt
}

model Venta {
  id            String      @id @default(uuid())
  usuarioId     String                        // ajuste #2: ya identifica quién vendió
  usuario       Usuario     @relation(fields: [usuarioId], references: [id])
  estado        EstadoVenta @default(PENDIENTE)  // ajuste #7
  subtotal      Decimal     @db.Decimal(10, 2)
  impuestoTotal Decimal     @db.Decimal(10, 2)
  totalFinal    Decimal     @db.Decimal(10, 2)
  detalles      VentaDetalle[]
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  @@index([estado])
  @@index([usuarioId])
}

model VentaDetalle {
  id                 String      @id @default(uuid())
  ventaId            String
  venta              Venta       @relation(fields: [ventaId], references: [id])
  medicamentoId      String
  medicamento        Medicamento @relation(fields: [medicamentoId], references: [id])
  cantidad           Int
  precioUnitario     Decimal     @db.Decimal(10, 2)
  impuestoPorcentaje Decimal     @db.Decimal(5, 2)   // ajuste #5: ej. 5.00 (%)
  impuestoValor      Decimal     @db.Decimal(10, 2)  // ajuste #5: ej. 1250.00 (pesos)
}

model Auditoria {                 // ajuste #2
  id          String   @id @default(uuid())
  usuarioId   String
  usuario     Usuario  @relation(fields: [usuarioId], references: [id])
  accion      String   // "CREAR_MEDICAMENTO" | "ACTUALIZAR_MEDICAMENTO" | "DESCONTINUAR_MEDICAMENTO" |
                        // "AJUSTAR_INVENTARIO" | "REGISTRAR_TEMPERATURA" | "CONFIRMAR_VENTA" | "ANULAR_VENTA" | ...
  entidad     String   // "Medicamento" | "Inventario" | "Venta" | ...
  entidadId   String
  detalle     Json?    // valores antes/después, útil para auditoría real
  fecha       DateTime @default(now())

  @@index([usuarioId, fecha])
  @@index([entidad, entidadId])
}
```

Todos los montos monetarios usan `Decimal(10,2)` (ajuste #9) — **nunca `Float`** — tanto en el schema como en los DTOs de request/response del backend y en los tipos del frontend (manejar como string o usar una librería tipo `decimal.js` en el frontend para evitar errores de precisión de `number` en JS al sumar).

---

## 4. Reglas de negocio → implementación concreta (actualizado)

### RN-03 — Umbrales de estado crítico y vencimiento (ahora consultados en BD, ajuste #10)

Ya **no** es un `switch` quemado en código. Es una consulta a `ConfiguracionAlerta`, cacheable en memoria por unos minutos si se quiere optimizar, pero la fuente de verdad es la tabla.

```typescript
// application/services/alert-evaluator.service.ts
class AlertEvaluatorService {
  constructor(
    private alertConfigRepo: IAlertConfigRepository,
    private temperatureLogRepo: ITemperatureLogRepository,
  ) {}

  async esStockCritico(medicamento: Medicamento, inventario: Inventario): Promise<boolean> {
    const config = await this.alertConfigRepo.findByCategoria(medicamento.categoria);
    let fueraDeTemperatura = false;

    if (medicamento.categoria === 'CADENA_FRIO') {
      const ultimaLectura = await this.temperatureLogRepo.findLastByMedicamento(medicamento.id);
      if (ultimaLectura && config.temperaturaMin != null && config.temperaturaMax != null) {
        fueraDeTemperatura =
          ultimaLectura.temperatura < config.temperaturaMin ||
          ultimaLectura.temperatura > config.temperaturaMax;
      }
    }

    return inventario.stock < config.stockCritico || fueraDeTemperatura;
  }

  async esVencimientoProximo(medicamento: Medicamento): Promise<boolean> {
    const config = await this.alertConfigRepo.findByCategoria(medicamento.categoria);
    const diasRestantes = diffInDays(medicamento.fechaVencimiento, new Date());
    return diasRestantes <= config.diasVencimientoProximo;
  }
}
```

Para el **listado paginado con alertas (RF-04)** y los **contadores del dashboard (RF-07)**, no evalúes esto fila por fila en JS para todo el catálogo: escribe consultas SQL/Prisma que hagan el filtro directamente contra `Inventario.stock` y `Medicamento.fechaVencimiento` comparando con los valores de `ConfiguracionAlerta` (un `JOIN` o subconsultas), apoyándote en los índices del ajuste #6. Evaluar en JS solo para casos puntuales (ej. detalle de un producto).

### RN-04 — Transaccionalidad e impuestos (ajuste #5 aplicado)

```typescript
const TASA_IMPUESTO: Record<Categoria, number> = {
  GENERICO: 0,
  ANTIBIOTICO: 5,       // porcentaje, no fracción
  CADENA_FRIO: 10,
};

// Por cada línea del carrito:
const impuestoPorcentaje = TASA_IMPUESTO[medicamento.categoria];
const subtotalLinea = precioUnitario * cantidad;
const impuestoValor = round2(subtotalLinea * (impuestoPorcentaje / 100));
```

El caso de uso `CreateSaleUseCase` debe:
1. Crear la venta en estado **PENDIENTE**.
2. Validar stock disponible (`Inventario.stock`) por cada línea (RN-02) dentro de la transacción — si algo falla, rechazar toda la venta.
3. Calcular `impuestoPorcentaje` e `impuestoValor` por línea, `subtotal` y `totalFinal` de la venta.
4. Descontar `Inventario.stock`, crear `Venta` + `VentaDetalle`, y registrar una entrada en `Auditoria` (`accion: "CREAR_VENTA"`), todo dentro de **una sola transacción Prisma**.

Un caso de uso adicional `ConfirmSaleUseCase` cambia `estado` a **CONFIRMADA** (ej. tras confirmar el pago) y otro `VoidSaleUseCase` la pasa a **ANULADA** — este último debe **restituir el stock** en `Inventario` y dejar registro en `Auditoria` (`accion: "ANULAR_VENTA"`, con el motivo en `detalle`). Solo ADMIN puede anular.

### RN-02 — Control de disponibilidad
Validar `cantidad <= Inventario.stock` **dentro de la transacción**, para evitar condiciones de carrera con ventas concurrentes.

### RN-01 — Unicidad
Constraint `@unique` en `Medicamento.sku` + manejo del error de Prisma (`P2002`) devolviendo 409 Conflict.

### Ajuste #1 — Sin borrado físico
El endpoint `DELETE /api/medicamentos/:id` **no ejecuta un `DELETE` SQL**. En su lugar, ejecuta un caso de uso `DiscontinueMedicineUseCase` que cambia `estado` a `DESCONTINUADO` (o `AGOTADO` si el disparador es que `Inventario.stock` llegó a 0 — esto último puede automatizarse dentro de `CreateSaleUseCase` cuando el stock resultante es 0). Los listados por defecto (RF-01) filtran `estado != DESCONTINUADO` salvo que el admin pida explícitamente ver descontinuados.

### Ajuste #2 — Auditoría
Middleware `auditMiddleware` (o llamada explícita dentro de cada caso de uso mutante) que registra en `Auditoria`: quién (`usuarioId` del JWT), qué acción, sobre qué entidad/id, y el detalle (útil guardar el "antes/después" en JSON para ediciones). Acciones mínimas a auditar: crear/editar/descontinuar medicamento, ajustar inventario, registrar temperatura, crear/confirmar/anular venta, cambios en `ConfiguracionAlerta`.

### Ajuste #3 — Histórico de temperatura
`POST /api/medicamentos/:id/temperaturas` inserta una nueva fila en `RegistroTemperatura` (no actualiza un campo). Las alertas siempre consultan la **última lectura** (`ORDER BY fechaRegistro DESC LIMIT 1`, aprovechando el índice compuesto).

---

## 5. Endpoints (backend) — actualizado

| Método | Ruta | RF / Ajuste | Rol requerido |
|---|---|---|---|
| POST | `/api/auth/login` | RF-09 | público |
| GET | `/api/medicamentos?page=&search=&categoria=&estado=` | RF-01, RF-02 | ADMIN, CAJERO |
| GET | `/api/medicamentos/:id` | RF-01 | ADMIN, CAJERO |
| POST | `/api/medicamentos` | RF-03 | ADMIN |
| PUT | `/api/medicamentos/:id` | RF-03 | ADMIN |
| DELETE | `/api/medicamentos/:id` | RF-03 + ajuste #1 (soft delete → DESCONTINUADO) | ADMIN |
| PATCH | `/api/medicamentos/:id/inventario` | ajuste #4 (ajustar stock manualmente, ej. reposición) | ADMIN |
| GET | `/api/medicamentos/:id/temperaturas` | ajuste #3 (histórico) | ADMIN, CAJERO |
| POST | `/api/medicamentos/:id/temperaturas` | ajuste #3 (nueva lectura) | ADMIN |
| GET / POST / PUT | `/api/laboratorios` | ajuste #8 | ADMIN |
| GET / PUT | `/api/configuracion-alertas` | ajuste #10 | ADMIN |
| POST | `/api/ventas` | RF-05, RF-06 (crea en PENDIENTE) | ADMIN, CAJERO |
| PATCH | `/api/ventas/:id/confirmar` | ajuste #7 | ADMIN, CAJERO |
| PATCH | `/api/ventas/:id/anular` | ajuste #7 (restituye stock) | ADMIN |
| GET | `/api/dashboard/kpis` | RF-07 | ADMIN |
| GET | `/api/dashboard/top-vendidos` | RF-08 | ADMIN |
| GET | `/api/auditoria?entidad=&usuarioId=&desde=&hasta=` | ajuste #2 | ADMIN |

RBAC (RF-10): el Cajero puede crear y confirmar ventas y consultar stock/temperaturas, pero **no** puede anular ventas, editar medicamentos, ajustar inventario manualmente, ni acceder a dashboard, laboratorios, configuración de alertas o auditoría.

---

## 6. Frontend (Angular) — mapeo de requisitos (actualizado)

- **RF-01/RF-02**: tabla con paginación server-side + filtros de nombre/categoría/estado, mostrando el `stock` desde `Inventario` (join) y el `laboratorio.nombre`.
- **Alertas visuales (RF-04)**: badge rojo/ámbar calculado en backend (el endpoint de listado ya debe devolver `esStockCritico` / `esVencimientoProximo` resueltos, no recalcularlo en el cliente) — así el frontend no depende de `ConfiguracionAlerta` para pintar el badge.
- **Ficha de medicamento**: mostrar laboratorio, y si es Cadena de Frío, un mini-gráfico o lista con el histórico de `RegistroTemperatura` y la última lectura destacada.
- **RF-05/RF-06**: Venta Rápida con carrito temporal; al confirmar se crea la venta en `PENDIENTE` y se muestra el desglose por línea con `impuestoPorcentaje` e `impuestoValor` (no solo el total).
- **Gestión de ventas**: vista de facturas con badge de estado (Pendiente/Confirmada/Anulada) y acción de anular visible solo para ADMIN.
- **RF-07/RF-08**: dashboard con KPIs + gráfico Top 5.
- **Módulo Laboratorios** (ADMIN): CRUD simple.
- **Módulo Configuración de Alertas** (ADMIN): formulario por categoría para editar `stockCritico`, `diasVencimientoProximo`, `temperaturaMin/Max`.
- **Módulo Auditoría** (ADMIN): tabla filtrable de la bitácora, útil para la sustentación como "valor agregado".
- **RF-10**: `AuthGuard` + `RoleGuard` protegiendo todas las rutas nuevas también.

---

## 7. Seguridad (RF-09, RF-10)

- Login con email + password (hash con `bcrypt`).
- JWT firmado (`jsonwebtoken`), expiración corta (ej. 2h).
- Middleware `authMiddleware` + `rbacMiddleware(roles: Rol[])`.
- Validación de entrada (RNF-04) con **Zod** en cada endpoint, incluyendo los nuevos (temperaturas, inventario, configuración de alertas, estados de venta).
- El middleware/hook de auditoría debe ejecutarse **después** de que la operación de negocio se confirme (dentro de la misma transacción cuando el caso lo amerite, ej. venta), para no auditar acciones que terminaron fallando.

---

## 8. Testing (cobertura >80%) — actualizado

Casos unitarios adicionales a los ya previstos:
- `AlertEvaluatorService`: mockear `IAlertConfigRepository` e `ITemperatureLogRepository`, probar los tres escenarios de categoría, caso límite de temperatura, y el caso "sin lecturas de temperatura aún".
- `CreateSaleUseCase`: venta válida, stock insuficiente, cálculo correcto de `impuestoPorcentaje`/`impuestoValor` por categoría, rollback si falla una línea, verificar que se crea el registro de `Auditoria`.
- `VoidSaleUseCase`: verifica que el stock se restituye correctamente y que no se puede anular una venta ya `ANULADA`.
- `DiscontinueMedicineUseCase`: verifica que no borra la fila, solo cambia `estado`.
- Middleware RBAC para los endpoints nuevos (laboratorios, configuración de alertas, auditoría).

Seguir usando **mocks de las interfaces de repositorio** para que los tests de casos de uso no dependan de la base de datos real.

---

## 9. Plan de ejecución para Claude Code (orden sugerido, actualizado)

1. **Scaffolding**: estructura de carpetas, TypeScript, ESLint, Prettier, `docker-compose.yml` con Postgres.
2. **Dominio**: entidades y interfaces de repositorio (incluyendo las nuevas: `IInventoryRepository`, `ITemperatureLogRepository`, `IAuditRepository`, `IAlertConfigRepository`, `ILaboratoryRepository`), funciones puras necesarias, tests unitarios primero.
3. **Infraestructura**: `schema.prisma` completo (sección 3.1), migraciones, `seed.ts` con:
   - 2 usuarios (1 admin, 1 cajero)
   - 3-4 laboratorios
   - `ConfiguracionAlerta` con los 3 valores del DER (Genérico 10/30, Antibiótico 5/15, Cadena de Frío 20/20 + rango 2-8°C)
   - 15-20 medicamentos con sus respectivos `Inventario`, variados en categoría y `estado`
   - al menos un registro en `RegistroTemperatura` por cada medicamento de Cadena de Frío (alguno fuera de rango, para que la demo visual funcione de inmediato)
4. **Casos de uso** (application layer) con tests, usando repos mockeados: incluir `CreateSaleUseCase`, `ConfirmSaleUseCase`, `VoidSaleUseCase`, `DiscontinueMedicineUseCase`, `AdjustInventoryUseCase`, `RegisterTemperatureUseCase`, `UpsertAlertConfigUseCase`.
5. **Presentación backend**: controllers, rutas, middlewares (auth/RBAC/validación/auditoría), error handler global.
6. **Auth frontend**: login + guards + interceptor JWT.
7. **Feature Inventario**: listado paginado (con join a Laboratorio e Inventario), filtros, CRUD (con soft delete), alertas visuales, imágenes, ajuste manual de stock, histórico de temperatura.
8. **Feature Ventas**: venta rápida + carrito + confirmación con impuesto por línea + gestión de estados (confirmar/anular).
9. **Feature Dashboard**: KPIs + gráfico top 5.
10. **Features administrativas**: Laboratorios, Configuración de Alertas, Auditoría.
11. **Pulido**: manejo de errores en UI, loading states, README con instrucciones y la justificación de BD.
12. **Verificación final**: `npm test -- --coverage` >80%; `docker compose up` desde cero.

---

## 10. Checklist de aceptación (actualizado)

- [ ] Login funciona y diferencia Admin/Cajero, validado también en backend.
- [ ] Un medicamento "eliminado" sigue existiendo en BD con `estado = DESCONTINUADO` (o `AGOTADO` si el disparador fue stock 0), no se pierde su historial de ventas.
- [ ] Cada acción relevante (crear/editar/descontinuar medicamento, ajustar stock, registrar temperatura, confirmar/anular venta, editar configuración de alertas) queda registrada en `Auditoria` con el usuario responsable.
- [ ] La temperatura de un medicamento de Cadena de Frío se consulta como la **última lectura** de `RegistroTemperatura`, no un campo fijo.
- [ ] El stock se maneja en `Inventario`, separado de los datos descriptivos de `Medicamento`.
- [ ] Cada línea de venta muestra el `impuestoPorcentaje` y el `impuestoValor` en pesos por separado.
- [ ] Todos los índices de la sección 3.1 existen en la migración generada.
- [ ] Una venta se puede crear (PENDIENTE), confirmar (CONFIRMADA) y anular (ANULADA, con restitución de stock).
- [ ] `Laboratorio` es un campo/entidad propia del medicamento, consultable y editable de forma independiente.
- [ ] Todos los valores monetarios están definidos como `Decimal(10,2)` en el schema y se manejan sin errores de redondeo en el backend/frontend.
- [ ] Los umbrales de alerta (`stockCritico`, `diasVencimientoProximo`, rango de temperatura) se leen desde `ConfiguracionAlerta` en BD, editable por el admin, sin valores quemados en el backend.
- [ ] `npm test -- --coverage` reporta >80%.
- [ ] `docker compose up` levanta todo desde cero sin pasos manuales adicionales.
- [ ] README explica cómo correr el proyecto y justifica la elección de base de datos.
- [ ] Repositorio en GitHub es público y el link está listo para enviar.

---

## 11. Prompt sugerido para iniciar a Claude Code

Copia esto como primer mensaje a Claude Code, apuntando a una carpeta vacía:

```
Lee el archivo PHARMADASH_PLAN_CLAUDE_CODE.md en la raíz de este repo y
constrúyeme el proyecto completo siguiéndolo al pie de la letra, en el orden
de la sección 9, prestando especial atención al modelo de datos ajustado de
la sección 3 (sin borrado físico, auditoría, histórico de temperatura,
inventario separado, impuesto detallado, estados de venta, laboratorio
propio, montos en Decimal(10,2), y configuración de alertas en BD). Ve
haciendo commits pequeños por paso. Al terminar cada módulo, corre los tests
correspondientes antes de seguir al siguiente paso. Cuando termines todo,
corre la cobertura de tests y confírmame que supera el 80%.
```
