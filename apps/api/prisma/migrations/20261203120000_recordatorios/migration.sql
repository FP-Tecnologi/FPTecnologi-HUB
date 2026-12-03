-- Recordatorios del CRM: a dónde lleva el aviso y una clave para no repetirlo. Solo agrega columnas.
ALTER TABLE "Notificacion" ADD COLUMN IF NOT EXISTS "enlace" TEXT;
ALTER TABLE "Notificacion" ADD COLUMN IF NOT EXISTS "clave" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Notificacion_usuarioId_clave_key" ON "Notificacion"("usuarioId", "clave");
