-- Garantías: ventas registradas para consultar la vigencia. Solo crea una tabla nueva.
CREATE TABLE "VentaGarantia" (
  "id" TEXT NOT NULL,
  "marcaId" TEXT NOT NULL,
  "numeroParte" TEXT NOT NULL,
  "numeroSerie" TEXT NOT NULL,
  "cliente" TEXT NOT NULL,
  "tipoDocumento" TEXT NOT NULL,
  "nroDocumento" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "comprobante" TEXT,
  "fechaVenta" DATE NOT NULL,
  "meses" INTEGER NOT NULL,
  "fechaFin" DATE NOT NULL,
  "registradoPor" TEXT NOT NULL,
  "correoEnviadoAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "VentaGarantia_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "VentaGarantia_marcaId_numeroSerie_key" ON "VentaGarantia"("marcaId", "numeroSerie");
CREATE INDEX "VentaGarantia_marcaId_fechaFin_idx" ON "VentaGarantia"("marcaId", "fechaFin");
CREATE INDEX "VentaGarantia_marcaId_nroDocumento_idx" ON "VentaGarantia"("marcaId", "nroDocumento");
ALTER TABLE "VentaGarantia" ADD CONSTRAINT "VentaGarantia_marcaId_fkey" FOREIGN KEY ("marcaId") REFERENCES "Marca"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- Igual que el resto de tablas: sin acceso por la API pública de Supabase (la app entra con el rol dueño).
ALTER TABLE "VentaGarantia" ENABLE ROW LEVEL SECURITY;
