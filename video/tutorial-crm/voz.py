# Voz en off del tutorial con Edge TTS (voces neuronales gratis). Uso: python voz.py
import asyncio, json, edge_tts
VOZ, VEL = 'es-PE-CamilaNeural', '+4%'
ESCENAS = [
  ('s01', 'Este es el CRM comercial. Entras en c r m punto f p tecnologi punto com, con el mismo correo y contraseña del dashboard.'),
  ('s02', 'Al entrar, Inicio te muestra tu seguimiento: lo vencido, lo de hoy, los cierres cercanos y el avance de tu meta del mes.'),
  ('s03', 'Para registrar un cliente, entra a Empresas y contactos y toca Nueva empresa. Escribe primero el RUC o el DNI: la razón social y la dirección se llenan solas.'),
  ('s04', 'Cada venta es una oportunidad. En su ficha guardas el monto, la etapa y la próxima acción, con su fecha.'),
  ('s05', 'Registra cada llamada, reunión o WhatsApp. Así tú y tu jefe saben en qué va cada cliente.'),
  ('s06', 'En el Embudo ves tus oportunidades por etapa. Arrastra una tarjeta para avanzarla, hasta Ganado.'),
  ('s07', 'La Agenda junta tus tareas y próximas acciones. Con Ver en mi calendario, las llevas a Google, Outlook o tu celular.'),
  ('s08', 'Si atiendes el chat de la web, aquí ves lo que escriben los clientes. Toca Retomar y respóndeles tú misma.'),
  ('s09', 'En Reportes mides lo que ganaste, tu conversión y lo que tienes en camino.'),
  ('s10', '¿Tienes dudas? El botón Tutorial te guía en cada pantalla. ¡A vender!'),
]
async def main():
  for id_, texto in ESCENAS:
    await edge_tts.Communicate(texto, VOZ, rate=VEL).save(f'assets/voz/{id_}.mp3')
  json.dump(dict(ESCENAS), open('assets/voz/textos.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
asyncio.run(main())
