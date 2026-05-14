"use client";

import { useMemo, useState } from "react";
import {
  EJEMPLO_PESO_UNO,
  UVT,
  calcular110,
  type CasillaCalculada,
  type Entrada110,
  type FacturaVenta,
  type RegimenSocietario,
} from "@/lib/dian-110";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PORTAL_DIAN = "https://muisca.dian.gov.co/WebArquitectura/DefLogin.faces";

const fmtCOP = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

export default function Asistente110Page() {
  const [datos, setDatos] = useState<Entrada110>(EJEMPLO_PESO_UNO);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [copiada, setCopiada] = useState<number | null>(null);

  const resultado = useMemo(() => calcular110(datos), [datos]);

  const set = <K extends keyof Entrada110>(k: K, v: Entrada110[K]) =>
    setDatos((d) => ({ ...d, [k]: v }));

  const setFactura = (i: number, patch: Partial<FacturaVenta>) =>
    setDatos((d) => ({
      ...d,
      facturas: d.facturas.map((f, idx) => (idx === i ? { ...f, ...patch } : f)),
    }));

  const agregarFactura = () =>
    setDatos((d) => ({
      ...d,
      facturas: [
        ...d.facturas,
        {
          id: `FE-${crypto.randomUUID()}`,
          fecha: new Date().toISOString().slice(0, 10),
          subtotal: 0,
          iva: 0,
          retencionRenta: 0,
          esConsumidorFinal: true,
        },
      ],
    }));

  const eliminarFactura = (i: number) =>
    setDatos((d) => ({ ...d, facturas: d.facturas.filter((_, idx) => idx !== i) }));

  const toggleCasilla = (num: number) =>
    setMarcadas((s) => {
      const n = new Set(s);
      if (n.has(num)) n.delete(num);
      else n.add(num);
      return n;
    });

  const copiarValor = async (casilla: CasillaCalculada) => {
    await navigator.clipboard.writeText(String(casilla.valor));
    setCopiada(casilla.numero);
    setTimeout(() => setCopiada((c) => (c === casilla.numero ? null : c)), 1500);
  };

  const casillasClave = new Set([47, 58, 61, 67, 72, 75, 79, 91, 94, 96, 99, 108, 111, 113, 114]);
  const casillasParaDiligenciar = resultado.casillas.filter(
    (c) => c.valor !== 0 || casillasClave.has(c.numero),
  );
  const totalChecks = casillasParaDiligenciar.length;
  const completadas = casillasParaDiligenciar.filter((c) => marcadas.has(c.numero)).length;
  const porcentaje = totalChecks ? Math.round((completadas / totalChecks) * 100) : 0;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6 border-b border-border pb-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Asistente Formulario 110 DIAN</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Declaración de renta — personas jurídicas. Año gravable {datos.anioGravable}.
            </p>
          </div>
          <a
            href={PORTAL_DIAN}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-muted"
          >
            Abrir MUISCA →
          </a>
        </div>
        <div className="mt-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
          <strong>Importante:</strong> esta herramienta calcula los valores para que vos los ingreses en el portal MUISCA. La presentación, firma electrónica y pago los hacés vos. La aplicación no envía nada a la DIAN.
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="space-y-6">
          <Card title="1. Datos del declarante">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Año gravable">
                <input
                  type="number"
                  value={datos.anioGravable}
                  onChange={(e) => set("anioGravable", Number(e.target.value))}
                  className={inputCls}
                />
              </Field>
              <Field label="UVT año presentación">
                <select
                  value={datos.uvtVigente}
                  onChange={(e) => set("uvtVigente", Number(e.target.value))}
                  className={inputCls}
                >
                  {Object.entries(UVT).map(([anio, v]) => (
                    <option key={anio} value={v}>
                      {anio} — {fmtCOP(v)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="NIT">
                <input
                  type="text"
                  value={datos.nit}
                  onChange={(e) => set("nit", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="DV">
                <input
                  type="text"
                  value={datos.dv}
                  onChange={(e) => set("dv", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Razón social" className="col-span-2">
                <input
                  type="text"
                  value={datos.razonSocial}
                  onChange={(e) => set("razonSocial", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Código CIIU">
                <input
                  type="text"
                  value={datos.codigoCIIU}
                  onChange={(e) => set("codigoCIIU", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Régimen">
                <select
                  value={datos.regimen}
                  onChange={(e) => set("regimen", e.target.value as RegimenSocietario)}
                  className={inputCls}
                >
                  <option value="general">General (35%)</option>
                  <option value="micro_pequena_2025_2027">Micro/Pequeña ZOMAC 2025-27 (17.5%)</option>
                  <option value="rte">RTE (20%)</option>
                  <option value="cooperativa">Cooperativa (20%)</option>
                </select>
              </Field>
              <Field label="Año declarando (anticipo art. 807 E.T.)" className="col-span-2">
                <select
                  value={datos.anioDeclaracion}
                  onChange={(e) => set("anioDeclaracion", Number(e.target.value) as 1 | 2 | 3)}
                  className={inputCls}
                >
                  <option value={1}>Primer año (25%)</option>
                  <option value={2}>Segundo año (50%)</option>
                  <option value={3}>Tercer año o siguientes (75%)</option>
                </select>
              </Field>
              <label className="col-span-2 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={datos.presentacionExtemporanea}
                  onChange={(e) => set("presentacionExtemporanea", e.target.checked)}
                />
                Presentación extemporánea (aplica sanción mínima 10 UVT).
              </label>
            </div>
          </Card>

          <Card
            title="2. Facturas de venta"
            action={
              <Button size="sm" onClick={agregarFactura}>
                + Agregar factura
              </Button>
            }
          >
            <div className="space-y-3">
              {datos.facturas.map((f, i) => (
                <div key={`${f.id}-${i}`} className="rounded-md border border-border bg-muted/30 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <input
                      type="text"
                      value={f.id}
                      onChange={(e) => setFactura(i, { id: e.target.value })}
                      className={cn(inputCls, "max-w-48")}
                    />
                    <button
                      type="button"
                      onClick={() => eliminarFactura(i)}
                      className="text-xs text-destructive hover:underline"
                    >
                      eliminar
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Field label="Fecha">
                      <input
                        type="date"
                        value={f.fecha}
                        onChange={(e) => setFactura(i, { fecha: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Subtotal (COP)">
                      <input
                        type="number"
                        value={f.subtotal}
                        onChange={(e) => setFactura(i, { subtotal: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="IVA (COP)">
                      <input
                        type="number"
                        value={f.iva}
                        onChange={(e) => setFactura(i, { iva: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Retención renta (COP)">
                      <input
                        type="number"
                        value={f.retencionRenta}
                        onChange={(e) => setFactura(i, { retencionRenta: Number(e.target.value) })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Descripción" className="col-span-2">
                      <input
                        type="text"
                        value={f.descripcion ?? ""}
                        onChange={(e) => setFactura(i, { descripcion: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <label className="col-span-2 flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={f.esConsumidorFinal}
                        onChange={(e) => setFactura(i, { esConsumidorFinal: e.target.checked })}
                      />
                      Factura a consumidor final
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="3. Otros conceptos (opcional)">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Costos (casilla 62)">
                <NumInput v={datos.costos} on={(v) => set("costos", v)} />
              </Field>
              <Field label="Gastos admin (63)">
                <NumInput v={datos.gastosAdministracion} on={(v) => set("gastosAdministracion", v)} />
              </Field>
              <Field label="Gastos ventas (64)">
                <NumInput v={datos.gastosVentas} on={(v) => set("gastosVentas", v)} />
              </Field>
              <Field label="Gastos financieros (65)">
                <NumInput v={datos.gastosFinancieros} on={(v) => set("gastosFinancieros", v)} />
              </Field>
              <Field label="Devoluciones (59)">
                <NumInput v={datos.devolucionesRebajas} on={(v) => set("devolucionesRebajas", v)} />
              </Field>
              <Field label="Autorretenciones (105)">
                <NumInput v={datos.autorretenciones} on={(v) => set("autorretenciones", v)} />
              </Field>
              <Field label="Saldo a favor año anterior (104)">
                <NumInput v={datos.saldoFavorAnoAnterior} on={(v) => set("saldoFavorAnoAnterior", v)} />
              </Field>
              <Field label="Anticipo año anterior (103)">
                <NumInput v={datos.anticipoAnoAnterior} on={(v) => set("anticipoAnoAnterior", v)} />
              </Field>
            </div>
          </Card>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setDatos(EJEMPLO_PESO_UNO)}>
              Cargar caso de prueba ($1 a consumidor final)
            </Button>
          </div>
        </section>

        <section className="space-y-4">
          <div className="sticky top-0 z-10 -mx-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium">
                Progreso: {completadas}/{totalChecks} casillas diligenciadas
              </span>
              <span className="font-mono text-xs text-muted-foreground">{porcentaje}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-primary transition-all" style={{ width: `${porcentaje}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Resumen label="Ingresos brutos" valor={resultado.resumen.totalIngresosBrutos} />
            <Resumen label="Renta líquida gravable" valor={resultado.resumen.rentaLiquidaGravable} />
            <Resumen label="Impuesto a cargo" valor={resultado.resumen.totalImpuestoCargo} />
            <Resumen label="Saldo a pagar" valor={resultado.resumen.saldoAPagar} highlight />
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Casillas a diligenciar en MUISCA
            </h2>
            <p className="text-xs text-muted-foreground">
              Abrí el portal DIAN, ingresá con tu firma electrónica, y para cada casilla copiá el valor calculado y marcá el check cuando lo hayas escrito en el formulario.
            </p>
          </div>

          <ol className="space-y-2">
            {casillasParaDiligenciar.map((casilla) => {
              const hecha = marcadas.has(casilla.numero);
              const isCopiada = copiada === casilla.numero;
              return (
                <li
                  key={casilla.numero}
                  className={cn(
                    "rounded-lg border bg-card p-3 transition-colors",
                    hecha ? "border-emerald-500/40 bg-emerald-500/5" : "border-border",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={hecha}
                      onChange={() => toggleCasilla(casilla.numero)}
                      className="mt-1 h-4 w-4 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-xs font-semibold text-primary">
                          casilla {casilla.numero}
                        </span>
                        <span className="text-sm font-medium">{casilla.nombre}</span>
                      </div>
                      {casilla.formula && (
                        <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                          fórmula: {casilla.formula}
                        </div>
                      )}
                      {casilla.explicacion && (
                        <div className="mt-1 text-xs text-muted-foreground">{casilla.explicacion}</div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="font-mono text-base font-semibold tabular-nums">
                        {fmtCOP(casilla.valor)}
                      </span>
                      <Button
                        size="xs"
                        variant={isCopiada ? "default" : "outline"}
                        onClick={() => copiarValor(casilla)}
                      >
                        {isCopiada ? "¡copiado!" : "copiar valor"}
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <details className="mt-4 rounded-lg border border-border bg-card p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Ver TODAS las casillas (incluso las que quedan en cero)
            </summary>
            <ul className="mt-3 space-y-1 font-mono text-xs">
              {resultado.casillas.map((c) => (
                <li key={c.numero} className="flex justify-between gap-2 border-b border-border/40 py-1">
                  <span>
                    <span className="font-semibold">{c.numero}</span> · {c.nombre}
                  </span>
                  <span className="tabular-nums">{fmtCOP(c.valor)}</span>
                </li>
              ))}
            </ul>
          </details>
        </section>
      </div>
    </main>
  );
}

const inputCls =
  "w-full rounded-md border border-border bg-background px-2 py-1 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary";

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block text-xs", className)}>
      <span className="mb-1 block font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function NumInput({ v, on }: { v: number; on: (n: number) => void }) {
  return <input type="number" value={v} onChange={(e) => on(Number(e.target.value))} className={inputCls} />;
}

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Resumen({ label, valor, highlight }: { label: string; valor: number; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3",
        highlight ? "border-primary bg-primary/10" : "border-border bg-card",
      )}
    >
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-sm font-semibold tabular-nums">{fmtCOP(valor)}</div>
    </div>
  );
}
