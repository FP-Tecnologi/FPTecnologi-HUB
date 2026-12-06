# Voz en off del tutorial con Edge TTS (voces neuronales gratis), a partir de guion.json. Uso: python voz.py
import asyncio, json, edge_tts
VOZ, VEL = 'es-PE-CamilaNeural', '+4%'
ESCENAS = json.load(open('guion.json', encoding='utf-8'))['escenas']
async def main():
  for e in ESCENAS:
    await edge_tts.Communicate(e['voz'], VOZ, rate=VEL).save(f"assets/voz/{e['id']}.mp3")
asyncio.run(main())
