import bcrypt from 'bcrypt';
import { prisma } from '../src/infrastructure/prisma/prisma-client';

function diasDesdeHoy(dias: number): Date {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + dias);
  return fecha;
}

function diasAtras(dias: number): Date {
  return diasDesdeHoy(-dias);
}

async function main(): Promise<void> {
  const yaSembrado = (await prisma.usuario.count()) > 0;
  if (yaSembrado) {
    console.log('La base de datos ya tiene datos. Se omite el seed.');
    return;
  }

  console.log('Sembrando usuarios...');
  const passwordAdmin = await bcrypt.hash('admin123', 10);
  const passwordCajero = await bcrypt.hash('cajero123', 10);

  await prisma.usuario.createMany({
    data: [
      {
        nombre: 'Administradora Principal',
        email: 'admin@pharmadash.com',
        password: passwordAdmin,
        rol: 'ADMINISTRADOR',
      },
      {
        nombre: 'Cajero de Turno',
        email: 'cajero@pharmadash.com',
        password: passwordCajero,
        rol: 'CAJERO',
      },
    ],
  });

  console.log('Sembrando laboratorios...');
  const laboratorios = await Promise.all([
    prisma.laboratorio.create({ data: { nombre: 'Genfar', pais: 'Colombia' } }),
    prisma.laboratorio.create({ data: { nombre: 'Tecnoquímicas', pais: 'Colombia' } }),
    prisma.laboratorio.create({ data: { nombre: 'Pfizer', pais: 'Estados Unidos' } }),
    prisma.laboratorio.create({ data: { nombre: 'Bayer', pais: 'Alemania' } }),
  ]);
  const [genfar, tecnoquimicas, pfizer, bayer] = laboratorios;

  console.log('Sembrando configuración de alertas...');
  await prisma.configuracionAlerta.createMany({
    data: [
      { categoria: 'GENERICO', stockCritico: 10, diasVencimientoProximo: 30 },
      { categoria: 'ANTIBIOTICO', stockCritico: 5, diasVencimientoProximo: 15 },
      {
        categoria: 'CADENA_FRIO',
        stockCritico: 20,
        diasVencimientoProximo: 20,
        temperaturaMin: 2,
        temperaturaMax: 8,
      },
    ],
  });

  console.log('Sembrando medicamentos e inventario...');
  interface SeedMedicamento {
    sku: string;
    nombre: string;
    categoria: 'GENERICO' | 'ANTIBIOTICO' | 'CADENA_FRIO';
    laboratorioId: string;
    precioBase: number;
    fechaVencimiento: Date;
    estado: 'ACTIVO' | 'AGOTADO' | 'DESCONTINUADO';
    stock: number;
    temperaturas?: { temperatura: number; fechaRegistro: Date }[];
  }

  const imagenPlaceholder = (seed: string) =>
    `https://api.dicebear.com/9.x/icons/svg?seed=${encodeURIComponent(seed)}`;

  const medicamentos: SeedMedicamento[] = [
    // GENERICO — stockCritico 10, diasVencimientoProximo 30
    {
      sku: 'GEN-001',
      nombre: 'Acetaminofén 500mg',
      categoria: 'GENERICO',
      laboratorioId: genfar.id,
      precioBase: 4500,
      fechaVencimiento: diasDesdeHoy(400),
      estado: 'ACTIVO',
      stock: 50,
    },
    {
      sku: 'GEN-002',
      nombre: 'Ibuprofeno 400mg',
      categoria: 'GENERICO',
      laboratorioId: genfar.id,
      precioBase: 6200,
      fechaVencimiento: diasDesdeHoy(200),
      estado: 'ACTIVO',
      stock: 8, // crítico: 8 < 10
    },
    {
      sku: 'GEN-003',
      nombre: 'Loratadina 10mg',
      categoria: 'GENERICO',
      laboratorioId: tecnoquimicas.id,
      precioBase: 8900,
      fechaVencimiento: diasDesdeHoy(20), // próximo a vencer: 20 <= 30
      estado: 'ACTIVO',
      stock: 60,
    },
    {
      sku: 'GEN-004',
      nombre: 'Omeprazol 20mg',
      categoria: 'GENERICO',
      laboratorioId: tecnoquimicas.id,
      precioBase: 12000,
      fechaVencimiento: diasDesdeHoy(500),
      estado: 'ACTIVO',
      stock: 35,
    },
    {
      sku: 'GEN-005',
      nombre: 'Diclofenaco 50mg',
      categoria: 'GENERICO',
      laboratorioId: genfar.id,
      precioBase: 5300,
      fechaVencimiento: diasDesdeHoy(300),
      estado: 'AGOTADO',
      stock: 0,
    },
    {
      sku: 'GEN-006',
      nombre: 'Vitamina C 1g',
      categoria: 'GENERICO',
      laboratorioId: tecnoquimicas.id,
      precioBase: 9800,
      fechaVencimiento: diasDesdeHoy(100),
      estado: 'DESCONTINUADO',
      stock: 15,
    },
    // ANTIBIOTICO — stockCritico 5, diasVencimientoProximo 15
    {
      sku: 'ANT-001',
      nombre: 'Amoxicilina 500mg',
      categoria: 'ANTIBIOTICO',
      laboratorioId: pfizer.id,
      precioBase: 15000,
      fechaVencimiento: diasDesdeHoy(250),
      estado: 'ACTIVO',
      stock: 40,
    },
    {
      sku: 'ANT-002',
      nombre: 'Azitromicina 500mg',
      categoria: 'ANTIBIOTICO',
      laboratorioId: pfizer.id,
      precioBase: 22000,
      fechaVencimiento: diasDesdeHoy(180),
      estado: 'ACTIVO',
      stock: 3, // crítico: 3 < 5
    },
    {
      sku: 'ANT-003',
      nombre: 'Ciprofloxacino 500mg',
      categoria: 'ANTIBIOTICO',
      laboratorioId: bayer.id,
      precioBase: 18500,
      fechaVencimiento: diasDesdeHoy(10), // próximo a vencer: 10 <= 15
      estado: 'ACTIVO',
      stock: 25,
    },
    {
      sku: 'ANT-004',
      nombre: 'Claritromicina 500mg',
      categoria: 'ANTIBIOTICO',
      laboratorioId: bayer.id,
      precioBase: 25000,
      fechaVencimiento: diasDesdeHoy(400),
      estado: 'ACTIVO',
      stock: 30,
    },
    {
      sku: 'ANT-005',
      nombre: 'Doxiciclina 100mg',
      categoria: 'ANTIBIOTICO',
      laboratorioId: pfizer.id,
      precioBase: 13500,
      fechaVencimiento: diasDesdeHoy(200),
      estado: 'AGOTADO',
      stock: 0,
    },
    {
      sku: 'ANT-006',
      nombre: 'Cefalexina 500mg',
      categoria: 'ANTIBIOTICO',
      laboratorioId: genfar.id,
      precioBase: 16800,
      fechaVencimiento: diasDesdeHoy(90),
      estado: 'ACTIVO',
      stock: 20,
    },
    // CADENA_FRIO — stockCritico 20, diasVencimientoProximo 20, rango 2-8°C
    {
      sku: 'CF-001',
      nombre: 'Insulina Glargina',
      categoria: 'CADENA_FRIO',
      laboratorioId: pfizer.id,
      precioBase: 65000,
      fechaVencimiento: diasDesdeHoy(300),
      estado: 'ACTIVO',
      stock: 25,
      temperaturas: [
        { temperatura: 4.5, fechaRegistro: diasAtras(3) },
        { temperatura: 5.0, fechaRegistro: diasAtras(0) },
      ],
    },
    {
      sku: 'CF-002',
      nombre: 'Vacuna Influenza',
      categoria: 'CADENA_FRIO',
      laboratorioId: bayer.id,
      precioBase: 48000,
      fechaVencimiento: diasDesdeHoy(150),
      estado: 'ACTIVO',
      stock: 15, // crítico: 15 < 20
      temperaturas: [
        { temperatura: 3.8, fechaRegistro: diasAtras(2) },
        { temperatura: 4.2, fechaRegistro: diasAtras(0) },
      ],
    },
    {
      sku: 'CF-003',
      nombre: 'Insulina NPH',
      categoria: 'CADENA_FRIO',
      laboratorioId: pfizer.id,
      precioBase: 58000,
      fechaVencimiento: diasDesdeHoy(18), // próximo a vencer: 18 <= 20
      estado: 'ACTIVO',
      stock: 40,
      temperaturas: [{ temperatura: 6.0, fechaRegistro: diasAtras(1) }],
    },
    {
      sku: 'CF-004',
      nombre: 'Vacuna Hepatitis B',
      categoria: 'CADENA_FRIO',
      laboratorioId: bayer.id,
      precioBase: 52000,
      fechaVencimiento: diasDesdeHoy(400),
      estado: 'ACTIVO',
      stock: 30,
      temperaturas: [
        { temperatura: 5.5, fechaRegistro: diasAtras(4) },
        { temperatura: 11.2, fechaRegistro: diasAtras(0) }, // crítico: fuera de rango 2-8°C
      ],
    },
    {
      sku: 'CF-005',
      nombre: 'Factor VIII',
      categoria: 'CADENA_FRIO',
      laboratorioId: pfizer.id,
      precioBase: 120000,
      fechaVencimiento: diasDesdeHoy(250),
      estado: 'ACTIVO',
      stock: 22,
      temperaturas: [{ temperatura: 3.1, fechaRegistro: diasAtras(1) }],
    },
    {
      sku: 'CF-006',
      nombre: 'Eritropoyetina',
      categoria: 'CADENA_FRIO',
      laboratorioId: bayer.id,
      precioBase: 89000,
      fechaVencimiento: diasDesdeHoy(100),
      estado: 'AGOTADO',
      stock: 0,
      temperaturas: [{ temperatura: 5.0, fechaRegistro: diasAtras(2) }],
    },
  ];

  for (const medicamento of medicamentos) {
    const creado = await prisma.medicamento.create({
      data: {
        sku: medicamento.sku,
        nombre: medicamento.nombre,
        categoria: medicamento.categoria,
        laboratorioId: medicamento.laboratorioId,
        precioBase: medicamento.precioBase,
        fechaVencimiento: medicamento.fechaVencimiento,
        imagenUrl: imagenPlaceholder(medicamento.sku),
        estado: medicamento.estado,
        inventario: { create: { stock: medicamento.stock } },
      },
    });

    if (medicamento.temperaturas?.length) {
      await prisma.registroTemperatura.createMany({
        data: medicamento.temperaturas.map((t) => ({
          medicamentoId: creado.id,
          temperatura: t.temperatura,
          fechaRegistro: t.fechaRegistro,
        })),
      });
    }
  }

  console.log(`Seed completo: ${medicamentos.length} medicamentos, 4 laboratorios, 2 usuarios.`);
}

main()
  .catch((error) => {
    console.error('Error al sembrar la base de datos:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
