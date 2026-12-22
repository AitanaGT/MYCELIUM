MYCELIUM®

Tipografía experimental que crece y deja de leerse.

MYCELIUM es un sistema tipográfico generativo: una fuente propia, MYCELIUM Regular, y una herramienta web que hace crecer una colonia de micelio desde el contorno de cada palabra. La letra muta, se ramifica y termina convertida en una masa orgánica donde la palabra ya no se puede leer.

Proyecto de la asignatura de Tipografía Experimental (4.º, curso 2026-2027) · Escuela Superior de Diseño de Madrid. Autora: Aitana Galván · Tutor: Iván Huelves Illas.

Concepto

Las colonias de hongos en una placa de Petri crecen desde un punto, se ramifican y acaban fundiéndose. MYCELIUM traslada ese comportamiento a la escritura: la tipografía deja de ser una forma estable y pasa a comportarse como un organismo.

No imita un hongo ni usa imágenes de textura. Todo se genera con reglas, en el navegador, con p5.js.

En el hongo	En MYCELIUM
Hifa que crece	El contorno de la letra se desplaza con ruido
Ramificación	Fibras que salen del borde y rellenan el interior
Quimiotropismo	La colonia tantea hacia donde está el cursor
Fusión de colonias	Las palabras vecinas se unen en una sola masa
Nuevos focos	Un clic siembra una colonia; arrastrar siembra varias (máx. 40)
Cómo funciona

Cuatro fases: texto → mutación → colonización → masa. Cada palabra es una colonia independiente.

Abre index.html con doble clic (no hace falta instalar nada).
En Herramienta, escribe una o varias palabras.
Pulsa Sembrar (o Intro).
Pasa el cursor para ver la textura con la lente, o haz clic para sembrar nuevos focos.

Controles: velocidad, densidad y expansión · seis paletas predefinidas y paletas propias · exportación a PNG y grabación de vídeo (.webm) · arrastrar otra fuente (.otf, .ttf, .woff) sobre la página para que las colonias nazcan de sus contornos.

Tipografía

MYCELIUM Regular · sans grotesca · 64 signos (A–Z, a–z, 0–9, Ñ, ñ; sin acentos ni puntuación) · cuerpo 1000 unidades. Diseñada en FontLab 8.

Contenido del repositorio
index.html · styles.css · main.js   Herramienta web
lib/                                p5.js
docs/                               Manual de uso (PDF)
Tecnología

HTML, CSS y JavaScript con p5.js. La interfaz usa Switzer (Indian Type Foundry), cargada desde Fontshare.

Licencia y uso de la fuente

MYCELIUM Regular está adaptada a partir de Switzer, cuya licencia exige permiso del titular para distribuir obras derivadas. Por eso los archivos de la fuente no se incluyen en este repositorio y se entregan solo con el proyecto académico. El código de la herramienta © 2026 Aitana Galván. Todos los derechos reservados salvo que se indique lo contrario.
