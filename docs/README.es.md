# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

[English](../README.md) · [日本語](README.ja.md) · [简体中文](README.zh.md) · [한국어](README.ko.md)

PANDA permite revisar vídeos sincronizados, detectar actividad de las manos y exportar intervalos desde un navegador local. La interfaz está disponible en inglés, japonés, chino simplificado, coreano y español.

## Inicio

Instala Python 3.10 o superior y FFmpeg. Luego ejecuta:

```bash
python -m pip install -r requirements.txt
python app.py
```

Abre [http://127.0.0.1:8765](http://127.0.0.1:8765). Usa `--videos /ruta/a/videos` para listar vídeos que ya están en el servidor. Los modelos predeterminados se descargan al usarlos por primera vez.

## Uso

1. Elige una carpeta de proyecto del servidor. PANDA guarda los resultados en `.gesture-cache/`. Puedes reutilizarlos después de reiniciar si coinciden el contenido del vídeo, el modelo, el intervalo y la frecuencia de muestreo.
2. Abre uno o más vídeos. El primero fija el reloj y el audio. Configura el desfase de los vídeos secundarios. Elige un modo de análisis y selecciona una persona en cada vista.
3. Arrastra en la barra bajo los vídeos para resaltar el mismo intervalo en todas las gráficas. Haz clic en una gráfica para saltar a ese instante. Introduce un umbral o arrastra la línea ámbar. El modo de dos límites incluye ambos extremos.
4. Asigna a cada señal la etiqueta Gesto, Autocontacto o Posición de reposo. Puedes unir pausas breves por señal y combinar con AND u OR las señales de una misma etiqueta.
5. Revisa la cronología combinada, la duración detectada, su proporción y la frecuencia. Abre un EAF de referencia y elige un nivel y una etiqueta para ver la precisión y la sensibilidad temporales. Exporta los intervalos en CSV o ELAN EAF.

El análisis corporal usa YOLO26n Pose y ByteTrack, con selección automática entre CUDA, Apple MPS y CPU. El modo con dedos añade MediaPipe Hand Landmarker, con 21 puntos por mano y métricas de posición, velocidad, extensión, flexión y distancia entre el pulgar y el índice.

Consulta el [ejemplo en inglés](../README.md#chiba3party-example) para conocer las rutas, el desfase y los resultados de Chiba3Party.
