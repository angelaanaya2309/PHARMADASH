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
