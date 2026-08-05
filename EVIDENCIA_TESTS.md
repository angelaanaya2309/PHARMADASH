# PharmaDash — Evidencia de Tests Unitarios

> Este documento se actualiza al cierre de cada fase del checklist (`PHARMADASH_TASKS_CLAUDE_CODE.md`) con el resultado de `npm test` en `backend/`. Sirve como evidencia para la sustentación del examen.

---

## Fase 1 — Capa de Dominio

**Comando ejecutado:** `npm test` (`backend/`)

**Resultado:**

```
Test Suites: 2 passed, 2 total
Tests:       8 passed, 8 total
Snapshots:   0 total
```

### `tests/domain/calcular-impuesto-linea.test.ts` — 5 tests

| # | Caso | Resultado |
|---|---|---|
| 1 | Calcula subtotal e impuesto en 0% (GENERICO) | ✅ PASS |
| 2 | Calcula subtotal e impuesto en 5% (ANTIBIOTICO) | ✅ PASS |
| 3 | Calcula subtotal e impuesto en 10% (CADENA_FRIO) | ✅ PASS |
| 4 | Redondea correctamente a 2 decimales cuando el cálculo produce más decimales | ✅ PASS |
| 5 | Maneja cantidades y precios con decimales sin errores de precisión flotante | ✅ PASS |

### `tests/domain/date.util.test.ts` — 3 tests

| # | Caso | Resultado |
|---|---|---|
| 1 | Retorna 0 cuando ambas fechas son el mismo día | ✅ PASS |
| 2 | Retorna un valor positivo cuando fecha1 es futura respecto a fecha2 | ✅ PASS |
| 3 | Retorna un valor negativo cuando fecha1 es pasada respecto a fecha2 | ✅ PASS |

**Estado de la fase:** ✅ 8/8 tests pasando · lint limpio (`npx eslint .`) · `tsc --noEmit` sin errores.

---

## Fase 2 — Infraestructura (Prisma + Seed)

Esta fase no agrega tests unitarios nuevos (es infraestructura/DB); se verifica de forma manual/integración:

| Verificación | Resultado |
|---|---|
| `npx prisma migrate dev --name init` contra Postgres (Docker) | ✅ Aplica sin errores, genera 9 tablas y todos los índices de la sección 3.1 |
| `npm run seed` (primera corrida) | ✅ 2 usuarios, 4 laboratorios, 3 `ConfiguracionAlerta`, 18 medicamentos, 18 inventarios, 9 registros de temperatura |
| `npm run seed` (segunda corrida, mismo estado) | ✅ Detecta datos existentes y omite el seed (idempotente, no duplica ni falla) |
| Consulta SQL de alertas (stock crítico / vencimiento próximo / temperatura fuera de rango) contra datos reales | ✅ 7 medicamentos en stock crítico (incluye 3 AGOTADO con stock 0), 3 con vencimiento próximo, `CF-004` correctamente marcado crítico por temperatura (11.2°C fuera del rango 2-8°C) aunque su stock esté por encima del umbral |
| `npm test` (regresión, no debía romper Fase 1) | ✅ 8/8 tests pasando |
| Lint + `tsc --noEmit` sobre todo el código de infraestructura nuevo | ✅ Sin errores |

**Nota:** el reset completo (`prisma migrate reset --force`) que exige el criterio de salida de esta fase se verificará junto con la Fase 11 (verificación final), donde se ejecuta con confirmación explícita del usuario por ser una operación destructiva.

**Estado de la fase:** ✅ Migración, repositorios Prisma y seed funcionando end-to-end contra Postgres real.

---
