import { diffInDays } from '../../src/shared/utils/date.util';

describe('diffInDays', () => {
  it('retorna 0 cuando ambas fechas son el mismo día', () => {
    const a = new Date('2026-08-05T08:00:00');
    const b = new Date('2026-08-05T23:00:00');
    expect(diffInDays(a, b)).toBe(0);
  });

  it('retorna un valor positivo cuando fecha1 es futura respecto a fecha2', () => {
    const futura = new Date('2026-08-20T00:00:00');
    const hoy = new Date('2026-08-05T00:00:00');
    expect(diffInDays(futura, hoy)).toBe(15);
  });

  it('retorna un valor negativo cuando fecha1 es pasada respecto a fecha2', () => {
    const pasada = new Date('2026-07-20T00:00:00');
    const hoy = new Date('2026-08-05T00:00:00');
    expect(diffInDays(pasada, hoy)).toBe(-16);
  });
});
