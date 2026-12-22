MYCELIUM — instrucciones
1. La tipografía va embebida (fontdata.js), así que index.html funciona con doble clic.
2. Estructura: index.html, styles.css, main.js, fontdata.js, lib/p5.min.js, fonts/ (MYCELIUM Regular, adaptada a partir de Switzer, para las colonias; la interfaz carga Switzer desde Fontshare y necesita conexión a internet, si no usa Arial).
3. La tipografía de FontLab: abre index.html y arrastra el archivo .otf / .ttf / .woff sobre la página. Todas las colonias pasan a crecer desde sus contornos.
   Para dejarla fija, sustituye fonts/MYCELIUM-Regular.ttf y regenera fontdata.js (base64 del archivo) con: python3 -c "import base64;print('const FONT_DATA=\'data:font/ttf;base64,'+base64.b64encode(open('fonts/MiFuente.otf','rb').read()).decode()+'\';')" > fontdata.js
