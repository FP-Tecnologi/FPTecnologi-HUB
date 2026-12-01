import { Cpu, LayoutGrid, Monitor, PcCase, type LucideProps } from 'lucide-react';

// Icono de cada tipo de equipo (filtros de /equipos y del cotizador).
const ICONOS: Record<string, typeof PcCase> = { Todos: LayoutGrid, 'Computadora de escritorio': PcCase, 'Estación de trabajo': Cpu, 'Todo en uno': Monitor };

export default function IconoTipo({ tipo, ...p }: { tipo: string } & LucideProps) {
  const Icono = ICONOS[tipo] ?? PcCase;
  return <Icono aria-hidden size={16} {...p} />;
}
