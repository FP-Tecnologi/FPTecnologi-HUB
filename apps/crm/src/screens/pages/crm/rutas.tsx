'use client';
/*
 * Rutas del CRM. El dashboard tiene dos juegos de páginas («Mi embudo» y «Embudo comercial», etc.); el CRM tiene una sola
 * por pantalla: el jefe comercial, dirección o admin (en la marca de la pantalla) ve la del equipo, el comercial la suya.
 */
import { CrmAgenda } from './CrmAgenda';
import { CrmEmbudo } from './CrmEmbudo';
import { CrmOportunidades } from './CrmOportunidades';
import { CrmReportes } from './CrmReportes';
import { useVeTodoCrm } from './comun';

export function Embudo() { const { veTodo } = useVeTodoCrm(); return <CrmEmbudo propio={!veTodo} />; }
export function Oportunidades() { const { veTodo } = useVeTodoCrm(); return <CrmOportunidades propio={!veTodo} />; }
export function Agenda() { const { veTodo } = useVeTodoCrm(); return <CrmAgenda propio={!veTodo} />; }
export function Reportes() { const { veTodo } = useVeTodoCrm(); return <CrmReportes propio={!veTodo} />; }
