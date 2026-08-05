import { calcularImpuestoLinea } from '../../src/domain/functions/calcular-impuesto-linea';

describe('calcularImpuestoLinea', () => {
  it('calcula subtotal e impuesto en 0% (GENERICO)', () => {
    const resultado = calcularImpuestoLinea(1000, 3, 0);
    expect(resultado.subtotalLinea).toBe(3000);
    expect(resultado.impuestoValor).toBe(0);
  });

  it('calcula subtotal e impuesto en 5% (ANTIBIOTICO)', () => {
    const resultado = calcularImpuestoLinea(25000, 1, 5);
    expect(resultado.subtotalLinea).toBe(25000);
    expect(resultado.impuestoValor).toBe(1250);
  });

  it('calcula subtotal e impuesto en 10% (CADENA_FRIO)', () => {
    const resultado = calcularImpuestoLinea(12000, 2, 10);
    expect(resultado.subtotalLinea).toBe(24000);
    expect(resultado.impuestoValor).toBe(2400);
  });

  it('redondea correctamente a 2 decimales cuando el cálculo produce más decimales', () => {
    const resultado = calcularImpuestoLinea(999.99, 3, 5);
    // subtotal = 2999.97, impuesto = 149.9985 -> 150.00
    expect(resultado.subtotalLinea).toBe(2999.97);
    expect(resultado.impuestoValor).toBe(150);
  });

  it('maneja cantidades y precios con decimales sin errores de precisión flotante', () => {
    const resultado = calcularImpuestoLinea(10.1, 3, 10);
    // 10.1 * 3 = 30.3 (evitando 30.299999999999997 de JS puro)
    expect(resultado.subtotalLinea).toBe(30.3);
    expect(resultado.impuestoValor).toBe(3.03);
  });
});
