// Motor de cálculo Formulario 110 DIAN (declaración de renta personas jurídicas).
// Basado en el instructivo oficial DIAN Formulario_110 (PDF en docs/research/dian/).
// Las referencias de casilla siguen la numeración oficial del formulario.

export type RegimenSocietario =
  | "general" // 35% (art. 240 E.T.)
  | "micro_pequena_2025_2027" // micro/pequeñas empresas ZOMAC 50% tarifa general
  | "rte" // Régimen Tributario Especial 20%
  | "cooperativa"; // 20%

export interface FacturaVenta {
  /** Identificador (CUFE o consecutivo interno). */
  id: string;
  /** Fecha de emisión (ISO). */
  fecha: string;
  /** Valor base gravado o no, sin IVA. */
  subtotal: number;
  /** IVA discriminado (no entra a la base de renta, se reporta aparte en F.300). */
  iva: number;
  /** Retención en la fuente a título de renta practicada al emisor. */
  retencionRenta: number;
  /** Si es factura electrónica a consumidor final / POS. */
  esConsumidorFinal: boolean;
  descripcion?: string;
}

export interface Entrada110 {
  /** Año gravable que se declara. */
  anioGravable: number;
  /** NIT del declarante. */
  nit: string;
  /** Dígito de verificación del NIT. */
  dv: string;
  razonSocial: string;
  /** Código actividad económica CIIU. */
  codigoCIIU: string;
  regimen: RegimenSocietario;
  /**
   * Número de año declarando (art. 807 E.T.):
   * 1 = primer año (anticipo 25%), 2 = segundo año (50%), 3+ = tercer año en adelante (75%).
   */
  anioDeclaracion: 1 | 2 | 3;

  // Sección patrimonio (saldos a 31 de diciembre).
  efectivo: number;
  cuentasPorCobrar: number;
  inventarios: number;
  propiedadPlantaEquipo: number;
  otrosActivos: number;
  pasivos: number;

  // Ingresos: las facturas se agregan en la casilla 47.
  facturas: FacturaVenta[];
  ingresosFinancieros: number;
  otrosIngresos: number;

  // Devoluciones e INCRNGO.
  devolucionesRebajas: number;
  ingresosNoConstitutivos: number;

  // Costos y deducciones.
  costos: number;
  gastosAdministracion: number;
  gastosVentas: number;
  gastosFinancieros: number;
  otrosGastos: number;

  // Compensaciones (pérdidas fiscales y excesos renta presuntiva).
  compensaciones: number;
  rentaExenta: number;
  rentasGravables: number;

  // Ganancias ocasionales.
  ingresosGananciaOcasional: number;
  costosGananciaOcasional: number;
  gananciasOcasionalesNoGravadas: number;

  // Pagos previos y retenciones.
  autorretenciones: number;
  otrasRetenciones: number;
  anticipoAnoAnterior: number;
  saldoFavorAnoAnterior: number;

  /** UVT vigente para el año de presentación (para sanción mínima). */
  uvtVigente: number;
  /** Marcar true si la declaración se presenta de forma extemporánea. */
  presentacionExtemporanea: boolean;
}

export interface CasillaCalculada {
  numero: number;
  nombre: string;
  valor: number;
  /** Operación oficial según el instructivo. */
  formula?: string;
  /** Explicación legible para el usuario. */
  explicacion?: string;
  /** true si DIAN diligencia automáticamente esta casilla en MUISCA. */
  automatica?: boolean;
}

export interface Resultado110 {
  casillas: CasillaCalculada[];
  /** Resumen para mostrar al final. */
  resumen: {
    totalIngresosBrutos: number;
    rentaLiquidaGravable: number;
    impuestoNetoRenta: number;
    totalImpuestoCargo: number;
    totalRetenciones: number;
    saldoAPagar: number;
    saldoAFavor: number;
  };
}

const TARIFA_RENTA: Record<RegimenSocietario, number> = {
  general: 0.35,
  micro_pequena_2025_2027: 0.175, // 50% × 35%
  rte: 0.2,
  cooperativa: 0.2,
};

/** DIAN aproxima todos los valores del Formulario 110 a múltiplos de mil pesos (art. 802 E.T.). */
function aproximarMiles(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.round(valor / 1000) * 1000;
}

/** Convierte NaN/Infinity a 0 para que un input vacío en la UI no propague basura. */
const nz = (v: number) => (Number.isFinite(v) ? v : 0);

function normalizar(e: Entrada110): Entrada110 {
  return {
    ...e,
    efectivo: nz(e.efectivo),
    cuentasPorCobrar: nz(e.cuentasPorCobrar),
    inventarios: nz(e.inventarios),
    propiedadPlantaEquipo: nz(e.propiedadPlantaEquipo),
    otrosActivos: nz(e.otrosActivos),
    pasivos: nz(e.pasivos),
    ingresosFinancieros: nz(e.ingresosFinancieros),
    otrosIngresos: nz(e.otrosIngresos),
    devolucionesRebajas: nz(e.devolucionesRebajas),
    ingresosNoConstitutivos: nz(e.ingresosNoConstitutivos),
    costos: nz(e.costos),
    gastosAdministracion: nz(e.gastosAdministracion),
    gastosVentas: nz(e.gastosVentas),
    gastosFinancieros: nz(e.gastosFinancieros),
    otrosGastos: nz(e.otrosGastos),
    compensaciones: nz(e.compensaciones),
    rentaExenta: nz(e.rentaExenta),
    rentasGravables: nz(e.rentasGravables),
    ingresosGananciaOcasional: nz(e.ingresosGananciaOcasional),
    costosGananciaOcasional: nz(e.costosGananciaOcasional),
    gananciasOcasionalesNoGravadas: nz(e.gananciasOcasionalesNoGravadas),
    autorretenciones: nz(e.autorretenciones),
    otrasRetenciones: nz(e.otrasRetenciones),
    anticipoAnoAnterior: nz(e.anticipoAnoAnterior),
    saldoFavorAnoAnterior: nz(e.saldoFavorAnoAnterior),
    uvtVigente: nz(e.uvtVigente),
    facturas: e.facturas.map((f) => ({
      ...f,
      subtotal: nz(f.subtotal),
      iva: nz(f.iva),
      retencionRenta: nz(f.retencionRenta),
    })),
  };
}

export function calcular110(entradaCruda: Entrada110): Resultado110 {
  const entrada = normalizar(entradaCruda);
  const c: CasillaCalculada[] = [];
  const push = (casilla: CasillaCalculada) => {
    c.push({ ...casilla, valor: aproximarMiles(casilla.valor) });
  };

  // ─── PATRIMONIO ─────────────────────────────────────────────────────────
  push({ numero: 36, nombre: "Efectivo y equivalentes al efectivo", valor: entrada.efectivo });
  push({ numero: 38, nombre: "Cuentas, documentos y arrendamientos financieros por cobrar", valor: entrada.cuentasPorCobrar });
  push({ numero: 39, nombre: "Inventarios", valor: entrada.inventarios });
  push({
    numero: 42,
    nombre: "Propiedades, planta y equipo, propiedades de inversión y ANCMV",
    valor: entrada.propiedadPlantaEquipo,
  });
  push({ numero: 43, nombre: "Otros activos", valor: entrada.otrosActivos });

  const patrimonioBruto =
    entrada.efectivo +
    entrada.cuentasPorCobrar +
    entrada.inventarios +
    entrada.propiedadPlantaEquipo +
    entrada.otrosActivos;
  push({
    numero: 44,
    nombre: "Total patrimonio bruto",
    valor: patrimonioBruto,
    formula: "36 + 37 + 38 + 39 + 40 + 41 + 42 + 43",
  });
  push({ numero: 45, nombre: "Pasivos", valor: entrada.pasivos });
  push({
    numero: 46,
    nombre: "Total patrimonio líquido",
    valor: patrimonioBruto - entrada.pasivos,
    formula: "44 − 45",
  });

  // ─── INGRESOS ───────────────────────────────────────────────────────────
  const ingresosBrutosOrdinarios = entrada.facturas.reduce((s, f) => s + f.subtotal, 0);
  push({
    numero: 47,
    nombre: "Ingresos brutos de actividades ordinarias",
    valor: ingresosBrutosOrdinarios,
    explicacion: `Suma del subtotal (sin IVA) de las ${entrada.facturas.length} factura(s) cargadas.`,
  });
  push({ numero: 48, nombre: "Ingresos financieros", valor: entrada.ingresosFinancieros });
  push({ numero: 57, nombre: "Otros ingresos", valor: entrada.otrosIngresos });

  const totalIngresosBrutos = ingresosBrutosOrdinarios + entrada.ingresosFinancieros + entrada.otrosIngresos;
  push({
    numero: 58,
    nombre: "Total ingresos brutos",
    valor: totalIngresosBrutos,
    formula: "47 + 48 + 49 + 50 + 51 + 52 + 53 + 54 + 55 + 56 + 57",
  });
  push({ numero: 59, nombre: "Devoluciones, rebajas y descuentos en ventas", valor: entrada.devolucionesRebajas });
  push({ numero: 60, nombre: "Ingresos no constitutivos de renta ni ganancia ocasional", valor: entrada.ingresosNoConstitutivos });

  const ingresosNetos = totalIngresosBrutos - entrada.devolucionesRebajas - entrada.ingresosNoConstitutivos;
  push({ numero: 61, nombre: "Total ingresos netos", valor: ingresosNetos, formula: "58 − 59 − 60" });

  // ─── COSTOS Y DEDUCCIONES ───────────────────────────────────────────────
  push({ numero: 62, nombre: "Costos", valor: entrada.costos });
  push({ numero: 63, nombre: "Gastos de administración", valor: entrada.gastosAdministracion });
  push({ numero: 64, nombre: "Gastos de distribución y ventas", valor: entrada.gastosVentas });
  push({ numero: 65, nombre: "Gastos financieros", valor: entrada.gastosFinancieros });
  push({ numero: 66, nombre: "Otros gastos y deducciones", valor: entrada.otrosGastos });

  const totalCostosGastos =
    entrada.costos +
    entrada.gastosAdministracion +
    entrada.gastosVentas +
    entrada.gastosFinancieros +
    entrada.otrosGastos;
  push({
    numero: 67,
    nombre: "Total costos y gastos deducibles",
    valor: totalCostosGastos,
    formula: "62 + 63 + 64 + 65 + 66",
  });

  // ─── RENTA ──────────────────────────────────────────────────────────────
  const rentaOrdinariaCruda = ingresosNetos - totalCostosGastos;
  const rentaOrdinaria = Math.max(0, rentaOrdinariaCruda);
  const perdidaLiquida = Math.max(0, -rentaOrdinariaCruda);

  push({
    numero: 72,
    nombre: "Renta líquida ordinaria del ejercicio",
    valor: rentaOrdinaria,
    formula: "61 + 69 + 70 + 71 − 52 − 53 − 54 − 55 − 56 − 67 − 68",
  });
  push({ numero: 73, nombre: "Pérdida líquida del ejercicio", valor: perdidaLiquida });
  push({ numero: 74, nombre: "Compensaciones", valor: entrada.compensaciones });

  const rentaLiquida = Math.max(0, rentaOrdinaria - entrada.compensaciones);
  push({ numero: 75, nombre: "Renta líquida", valor: rentaLiquida, formula: "72 − 74" });

  // Renta presuntiva: tarifa 0% desde año gravable 2021 (Ley 2010/2019 art. 90).
  push({
    numero: 76,
    nombre: "Renta presuntiva",
    valor: 0,
    explicacion: "Tarifa renta presuntiva 0% (art. 188 E.T. modif. Ley 2010/2019).",
  });

  push({ numero: 77, nombre: "Renta exenta", valor: entrada.rentaExenta });
  push({ numero: 78, nombre: "Rentas gravables", valor: entrada.rentasGravables });

  const baseRenta = Math.max(rentaLiquida, 0); // mayor entre 75 y 76
  const rentaLiquidaGravable = Math.max(0, baseRenta - entrada.rentaExenta + entrada.rentasGravables);
  push({
    numero: 79,
    nombre: "Renta líquida gravable",
    valor: rentaLiquidaGravable,
    formula: "max(75, 76) − 77 + 78",
  });

  // ─── GANANCIAS OCASIONALES ──────────────────────────────────────────────
  push({ numero: 80, nombre: "Ingresos por ganancias ocasionales", valor: entrada.ingresosGananciaOcasional });
  push({ numero: 81, nombre: "Costos por ganancias ocasionales", valor: entrada.costosGananciaOcasional });
  push({ numero: 82, nombre: "Ganancias ocasionales no gravadas y exentas", valor: entrada.gananciasOcasionalesNoGravadas });
  const gananciaGravable = Math.max(
    0,
    entrada.ingresosGananciaOcasional - entrada.costosGananciaOcasional - entrada.gananciasOcasionalesNoGravadas,
  );
  push({ numero: 83, nombre: "Ganancias ocasionales gravables", valor: gananciaGravable, formula: "80 − 81 − 82" });

  // ─── LIQUIDACIÓN PRIVADA ────────────────────────────────────────────────
  const tarifa = TARIFA_RENTA[entrada.regimen];
  const impuestoSobreRenta = rentaLiquidaGravable * tarifa;
  push({
    numero: 84,
    nombre: "Sobre la renta líquida gravable",
    valor: impuestoSobreRenta,
    formula: `79 × ${(tarifa * 100).toFixed(2)}%`,
    explicacion: `Tarifa aplicable al régimen "${entrada.regimen}" (art. 240 E.T.).`,
  });

  const totalImpuestoRentasLiquidas = impuestoSobreRenta;
  push({
    numero: 91,
    nombre: "Total impuesto sobre las rentas líquidas gravables",
    valor: totalImpuestoRentasLiquidas,
    formula: "84 + 85 + 86 + 87 + 88 + 89 + 90",
  });

  push({
    numero: 94,
    nombre: "Impuesto neto de renta (sin impuesto adicionado)",
    valor: totalImpuestoRentasLiquidas,
    formula: "91 + 92 − 93",
  });
  push({ numero: 96, nombre: "Impuesto neto de renta (con impuesto adicionado)", valor: totalImpuestoRentasLiquidas, formula: "94 + 95" });

  // Ganancia ocasional: 15% tarifa general desde 2023 (Ley 2277/2022).
  const impuestoGananciaOcasional = gananciaGravable * 0.15;
  push({
    numero: 97,
    nombre: "Impuesto de ganancias ocasionales",
    valor: impuestoGananciaOcasional,
    formula: "83 × 15%",
  });

  const impuestoNetoRentaConAdicionado = totalImpuestoRentasLiquidas; // casilla 96 en esta versión simplificada
  const totalImpuestoCargo = impuestoNetoRentaConAdicionado + impuestoGananciaOcasional;
  push({ numero: 99, nombre: "Total impuesto a cargo", valor: totalImpuestoCargo, formula: "96 + 97 − 98" });

  push({ numero: 103, nombre: "Anticipo renta liquidado año gravable anterior", valor: entrada.anticipoAnoAnterior });
  push({
    numero: 104,
    nombre: "Saldo a favor año gravable anterior sin solicitud de devolución y compensación",
    valor: entrada.saldoFavorAnoAnterior,
  });
  push({ numero: 105, nombre: "Autorretenciones", valor: entrada.autorretenciones });
  const retencionesFacturas = entrada.facturas.reduce((s, f) => s + f.retencionRenta, 0);
  push({
    numero: 106,
    nombre: "Otras retenciones",
    valor: entrada.otrasRetenciones + retencionesFacturas,
    explicacion: retencionesFacturas
      ? `Incluye $${retencionesFacturas.toLocaleString("es-CO")} de retención practicada en las facturas cargadas.`
      : undefined,
  });
  const totalRetenciones = entrada.autorretenciones + entrada.otrasRetenciones + retencionesFacturas;
  push({ numero: 107, nombre: "Total retenciones año gravable a declarar", valor: totalRetenciones, formula: "105 + 106" });

  // Anticipo año siguiente: 25% / 50% / 75% según años declarando (art. 807 E.T.).
  // Base = casilla 96 (impuesto neto de renta con adicionado), no la 91.
  const factorAnticipo = entrada.anioDeclaracion === 1 ? 0.25 : entrada.anioDeclaracion === 2 ? 0.5 : 0.75;
  const explicacionAnticipo: Record<1 | 2 | 3, string> = {
    1: "Primer año declarando: 25% del impuesto neto (art. 807 E.T.).",
    2: "Segundo año declarando: 50% del impuesto neto (art. 807 E.T.).",
    3: "Tercer año o siguientes: 75% del impuesto neto, menos retenciones (art. 807 E.T.).",
  };
  const anticipoBruto = impuestoNetoRentaConAdicionado * factorAnticipo - totalRetenciones;
  const anticipoSiguiente = Math.max(0, anticipoBruto);
  push({
    numero: 108,
    nombre: "Anticipo renta para el año gravable siguiente",
    valor: anticipoSiguiente,
    formula: `(96 × ${factorAnticipo * 100}%) − 107`,
    explicacion: explicacionAnticipo[entrada.anioDeclaracion],
  });

  // Sanción mínima 10 UVT si la declaración es extemporánea (art. 639 E.T.).
  const sancion = entrada.presentacionExtemporanea ? 10 * entrada.uvtVigente : 0;
  push({
    numero: 112,
    nombre: "Sanciones",
    valor: sancion,
    explicacion: entrada.presentacionExtemporanea
      ? `Sanción mínima 10 UVT × $${entrada.uvtVigente.toLocaleString("es-CO")} = $${(10 * entrada.uvtVigente).toLocaleString("es-CO")} (art. 639 E.T.).`
      : undefined,
  });

  const saldoNeto =
    totalImpuestoCargo +
    anticipoSiguiente +
    sancion -
    entrada.anticipoAnoAnterior -
    entrada.saldoFavorAnoAnterior -
    totalRetenciones;

  const saldoAPagar = Math.max(0, saldoNeto);
  const saldoAFavor = Math.max(0, -saldoNeto);

  push({
    numero: 111,
    nombre: "Saldo a pagar por impuesto",
    valor: Math.max(0, totalImpuestoCargo + anticipoSiguiente - entrada.anticipoAnoAnterior - entrada.saldoFavorAnoAnterior - totalRetenciones),
    formula: "99 + 108 + 110 − 100 − 101 − 102 − 103 − 104 − 107 − 109",
  });
  push({
    numero: 113,
    nombre: "Total saldo a pagar",
    valor: saldoAPagar,
    formula: "99 + 108 + 110 + 112 − 100 − 101 − 102 − 103 − 104 − 107 − 109",
  });
  push({
    numero: 114,
    nombre: "Total saldo a favor",
    valor: saldoAFavor,
    formula: "100 + 101 + 102 + 103 + 104 + 107 + 109 − 99 − 108 − 110 − 112",
  });

  return {
    casillas: c,
    resumen: {
      totalIngresosBrutos: aproximarMiles(totalIngresosBrutos),
      rentaLiquidaGravable: aproximarMiles(rentaLiquidaGravable),
      impuestoNetoRenta: aproximarMiles(totalImpuestoRentasLiquidas),
      totalImpuestoCargo: aproximarMiles(totalImpuestoCargo),
      totalRetenciones: aproximarMiles(totalRetenciones),
      saldoAPagar: aproximarMiles(saldoAPagar),
      saldoAFavor: aproximarMiles(saldoAFavor),
    },
  };
}

/** UVT histórica (DIAN). Año de presentación → valor UVT. */
export const UVT: Record<number, number> = {
  2022: 38004,
  2023: 42412,
  2024: 47065,
  2025: 49799,
  2026: 52790, // proyectado IPC; ajustar cuando DIAN expida resolución oficial.
};

/** Caso de prueba: factura única a consumidor final por $1 (sin IVA, sin retención). */
export const EJEMPLO_PESO_UNO: Entrada110 = {
  anioGravable: 2025,
  nit: "900123456",
  dv: "7",
  razonSocial: "EMPRESA DE PRUEBA SAS",
  codigoCIIU: "6201",
  regimen: "general",
  anioDeclaracion: 1,
  efectivo: 0,
  cuentasPorCobrar: 0,
  inventarios: 0,
  propiedadPlantaEquipo: 0,
  otrosActivos: 0,
  pasivos: 0,
  facturas: [
    {
      id: "FE-TEST-0001",
      fecha: "2025-12-31",
      subtotal: 1,
      iva: 0,
      retencionRenta: 0,
      esConsumidorFinal: true,
      descripcion: "Factura A consumidor final de prueba — un peso colombiano",
    },
  ],
  ingresosFinancieros: 0,
  otrosIngresos: 0,
  devolucionesRebajas: 0,
  ingresosNoConstitutivos: 0,
  costos: 0,
  gastosAdministracion: 0,
  gastosVentas: 0,
  gastosFinancieros: 0,
  otrosGastos: 0,
  compensaciones: 0,
  rentaExenta: 0,
  rentasGravables: 0,
  ingresosGananciaOcasional: 0,
  costosGananciaOcasional: 0,
  gananciasOcasionalesNoGravadas: 0,
  autorretenciones: 0,
  otrasRetenciones: 0,
  anticipoAnoAnterior: 0,
  saldoFavorAnoAnterior: 0,
  uvtVigente: UVT[2026],
  presentacionExtemporanea: false,
};
