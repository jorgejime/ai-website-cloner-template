// Smoke-test del motor dian-110.
// Ejecutar:  npx tsx scripts/test-dian-110.ts
import { calcular110, EJEMPLO_PESO_UNO } from "../src/lib/dian-110";

const assert = (cond: unknown, msg: string) => {
  if (!cond) {
    console.error("FAIL:", msg);
    process.exit(1);
  }
};

function show(label: string, r: ReturnType<typeof calcular110>, casillas: number[]) {
  console.log(`\n=== ${label} ===`);
  for (const n of casillas) {
    const c = r.casillas.find((x) => x.numero === n);
    if (!c) continue;
    console.log(
      `  casilla ${String(n).padStart(3)}  ${c.nombre.padEnd(58)}  $${c.valor.toLocaleString("es-CO")}`,
    );
  }
  console.log("  resumen:", r.resumen);
}

// CASO A: factura $1 a consumidor final.
const peso = calcular110(EJEMPLO_PESO_UNO);
show(
  "Caso A: factura $1 a consumidor final (primera declaración, oportuna)",
  peso,
  [47, 58, 61, 67, 79, 84, 99, 108, 113, 114],
);
const c47a = peso.casillas.find((c) => c.numero === 47)!;
const c99a = peso.casillas.find((c) => c.numero === 99)!;
const c113a = peso.casillas.find((c) => c.numero === 113)!;
assert(c47a.valor === 0, "factura de $1 aproximada a $0");
assert(c99a.valor === 0, "impuesto a cargo $0");
assert(c113a.valor === 0, "saldo a pagar $0 cuando es oportuna");

// CASO B: factura realista $10M sin costos.
const realista = calcular110({
  ...EJEMPLO_PESO_UNO,
  facturas: [
    {
      id: "FE-001",
      fecha: "2025-06-01",
      subtotal: 10_000_000,
      iva: 1_900_000,
      retencionRenta: 250_000,
      esConsumidorFinal: false,
    },
  ],
});
show(
  "Caso B: ingresos $10M sin costos, régimen general 35%",
  realista,
  [47, 58, 61, 79, 84, 99, 106, 107, 108, 113, 114],
);
const c79b = realista.casillas.find((c) => c.numero === 79)!;
const c84b = realista.casillas.find((c) => c.numero === 84)!;
const c106b = realista.casillas.find((c) => c.numero === 106)!;
assert(c79b.valor === 10_000_000, `renta líquida gravable esperada $10M, obtenida $${c79b.valor}`);
assert(c84b.valor === 3_500_000, `impuesto 35% sobre $10M debe ser $3.500.000, obtenido $${c84b.valor}`);
assert(
  c106b.valor === 250_000,
  `otras retenciones debe incluir la de la factura: $250.000, obtenido $${c106b.valor}`,
);

// CASO C: extemporánea con base $0 → sanción mínima 10 UVT.
const extemp = calcular110({ ...EJEMPLO_PESO_UNO, presentacionExtemporanea: true });
const c112c = extemp.casillas.find((c) => c.numero === 112)!;
const c113c = extemp.casillas.find((c) => c.numero === 113)!;
const sancionEsperada = Math.round((10 * EJEMPLO_PESO_UNO.uvtVigente) / 1000) * 1000;
show("Caso C: extemporánea con base $0 → sanción mínima 10 UVT", extemp, [79, 99, 112, 113]);
assert(c112c.valor === sancionEsperada, `sanción esperada $${sancionEsperada}, obtenida $${c112c.valor}`);
assert(c113c.valor === sancionEsperada, "saldo a pagar = sanción cuando no hay impuesto");

console.log("\n✓ Todos los checks pasaron.");
