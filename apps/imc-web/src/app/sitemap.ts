import type { MetadataRoute } from "next";
import { getArticulos } from "@/lib/blog";
import { SITIO } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rutas = ["/", "/nosotros/", "/servicios/", "/productos/", "/peru-compras/", "/blog/", "/contacto/", "/libro-de-reclamaciones/", "/legal/privacidad/", "/legal/terminos/", "/legal/cookies/"];
  const articulos = await getArticulos();
  return [
    ...rutas.map((r) => ({ url: `${SITIO}${r}`, changeFrequency: r === "/" ? "weekly" as const : "monthly" as const, priority: r === "/" ? 1 : r === "/contacto/" ? 0.6 : 0.8 })),
    ...articulos.map((a) => ({ url: `${SITIO}/blog/${a.slug}/`, lastModified: a.updatedAt ?? a.publicadoEn ?? undefined, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
