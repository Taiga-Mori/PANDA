# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

<p align="center">
  <img src="media/panda-readme-hero.png" width="520" alt="Mascota de PANDA con puntos de pose en un bosque de bambú neón">
</p>

[English](../README.md) · [日本語](README.ja.md) · [简体中文](README.zh.md) · [한국어](README.ko.md)

PANDA permite revisar vídeos sincronizados, detectar actividad de las manos y exportar intervalos desde un navegador local. La interfaz está disponible en inglés, japonés, chino simplificado, coreano y español.

## Interfaz y demostración

![PANDA con vídeo, gráficas y detecciones combinadas](media/panda-workbench.png)

El vídeo de las capturas es una ilustración.

## Inicio

Instala Python 3.10 o superior; después instala PANDA desde esta carpeta y ejecútalo. `panda` abre el navegador automáticamente. Si no tienes FFmpeg, se usa el incluido en `imageio-ffmpeg`:

```bash
python -m pip install .
panda
```

Abre [http://127.0.0.1:8765](http://127.0.0.1:8765). Los modelos predeterminados se descargan al usarlos por primera vez.

En Google Colab (Python 3.12, GPU NVIDIA), instala en su lugar las dependencias con versiones fijadas para Colab desde una copia del código fuente, reinicia la sesión y abre PANDA con `python app.py`:

```bash
pip install -r requirements-colab.txt
```

En cada [versión de GitHub](https://github.com/Taiga-Mori/PANDA/releases) se adjuntan aplicaciones listas para macOS (Apple silicon) y Windows. En macOS, descarga `PANDA-macos-arm64.zip`, descomprímelo y abre PANDA. Para Windows hay dos versiones:

- `PANDA-windows-x64-cpu.zip` funciona en cualquier PC, con la CPU.
- `PANDA-windows-x64-gpu.7z` estima la postura en una GPU NVIDIA mediante CUDA. Solo necesita un controlador NVIDIA compatible con CUDA 13 (versión 580 o posterior). Cuando no cabe en un solo archivo se divide en partes (`.7z.001`, `.7z.002`, …): descarga todas las partes en la misma carpeta y extrae `.7z.001` con [7-Zip](https://www.7-zip.org/), que las une.

En Windows, descomprime el archivo y ejecuta `PANDA\PANDA.exe`. Conserva entera la carpeta `PANDA` descomprimida: `PANDA.exe` necesita la carpeta `_internal` que está a su lado, con Python y todas las bibliotecas. Puedes mover la carpeta completa a donde quieras; para abrir PANDA desde el escritorio o el menú Inicio, crea un acceso directo a `PANDA.exe` (clic derecho → Mostrar más opciones → Crear acceso directo) en lugar de mover solo el exe.

**Aviso al abrir la app por primera vez**: PANDA lo desarrolla una persona de forma independiente y las apps no están firmadas con un certificado de desarrollador de Apple ni de Microsoft, así que el sistema muestra un aviso la primera vez que abres una copia descargada. En macOS, cierra el mensaje, abre **Ajustes del Sistema → Privacidad y seguridad** y pulsa **Abrir igualmente** junto al aviso sobre PANDA (en macOS 14 o anterior también puedes hacer clic derecho en PANDA y elegir **Abrir**). En Windows, en «Windows protegió su PC», pulsa **Más información → Ejecutar de todas formas**. Si Control inteligente de aplicaciones (Smart App Control) está activado en Windows 11, PANDA se bloquea sin opción de ejecutarlo; se abre tras desactivarlo (**Seguridad de Windows → Control de aplicaciones y navegador → Configuración de Control inteligente de aplicaciones → Desactivado**), pero entonces dejan de bloquearse todas las apps no fiables, incluido el malware, y en muchas versiones de Windows 11 no se puede volver a activar sin restablecer o reinstalar Windows. En un PC gestionado por tu organización, consulta antes con el departamento de TI. Solo hace falta la primera vez para cada copia descargada.

## Uso

Las notas de las capturas están en inglés.

### 1. Preparar el proyecto

![Preparar el proyecto](media/panda-step1-en.png)

### 2. Abrir vídeos y analizar la postura

![Abrir vídeos y analizar la postura](media/panda-step2-en.png)

### 3. Añadir señales y fijar umbrales

![Añadir señales y fijar umbrales](media/panda-step3-en.png)

### 4. Construir la fórmula de detección

![Construir la fórmula de detección](media/panda-step4-en.png)

### 5. Revisar los eventos

![Revisar los eventos](media/panda-step5-en.png)

### 6. Comparar y exportar

![Comparar y exportar](media/panda-step6-en.png)


1. Elige una carpeta de proyecto del servidor. PANDA guarda los resultados en `<carpeta>.panda/`. Puedes reutilizarlos después de reiniciar si coinciden el contenido del vídeo, el modelo, el intervalo y la frecuencia de muestreo.
2. Abre uno o más vídeos. El primero fija el reloj y el audio. Configura el desfase de los vídeos secundarios. Elige un modo de análisis y selecciona una persona en cada vista.
3. Arrastra en la barra bajo los vídeos para resaltar el mismo intervalo en todas las gráficas. Haz clic en una gráfica para saltar a ese instante. Introduce un umbral o arrastra la línea ámbar. El modo de dos límites incluye ambos extremos.
4. Activa las señales que definen el gesto objetivo y combínalas con AND u OR. Puedes unir pausas breves antes y después de combinar las señales.
5. Revisa la cronología del gesto objetivo, la duración detectada, su proporción y la frecuencia. Abre un EAF de referencia y elige un nivel y, si hace falta, una etiqueta para ver la precisión y la sensibilidad temporales. Exporta los intervalos positivos en CSV o ELAN EAF.

## Añadir y guardar señales

Un proyecto nuevo comienza sin señales. Abre el diagrama y haz clic en un punto para añadir coordenadas, desplazamiento o velocidad. Arrastra entre dos puntos para añadir distancia o separación horizontal o vertical. También puedes elegir los puntos con menús. El modo con dedos muestra los puntos de las manos.

Selecciona un intervalo de ejemplo (Mayús+arrastrar añade más; reproducir el rango los reproduce uno tras otro) y pulsa **Auto**. PANDA compara los intervalos con la misma duración antes y después de cada uno, añade hasta cuatro candidatos con umbrales iniciales, prueba todas sus combinaciones AND/OR con los ajustes de detección actuales y sugiere la que mejor coincide con la selección. Una **Fórmula** vacía toma la sugerencia; una existente la añade con OR. Varios ejemplos dan mejores sugerencias que uno solo. Revisa las señales y la fórmula antes de usarlas. **Gesto objetivo** define la columna `tier` del CSV, el nivel del EAF y el nombre del archivo. Los ajustes se guardan en `.panda/signal-settings.json` dentro del proyecto.

El análisis corporal usa YOLO26n Pose y ByteTrack y corrige después fragmentaciones e intercambios de ID mediante posición, tamaño, movimiento y postura. El modo con dedos calcula apertura de la mano, extensión y flexión de cada dedo y distancia entre el pulgar y el índice.

## Exención de responsabilidad

Los resultados de PANDA (seguimiento de personas y puntos clave, señales, eventos detectados, estadísticas y exportaciones CSV y EAF) se generan automáticamente con modelos de aprendizaje automático y procesamiento basado en reglas, y pueden contener errores. Se ofrecen tal cual, sin garantía de ningún tipo. Los autores no se responsabilizan de su exactitud ni de las conclusiones, publicaciones o decisiones basadas en ellos. Revisa los resultados con los vídeos antes de usarlos.
