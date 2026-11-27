/* Piezas 3D de la guía "Ensayo de tensión": problema → archivo de esta carpeta.
   Cada archivo sale de scripts/convertir-pieza.ps1 (STL u OBJ exportado de Fusion). Un problema sin línea aquí
   no muestra visor (su ficha ocupa todo el ancho).
   Relación con los informes de Fusion del autor (25-nov-2026):
     p1  aluminio 2024-T3 (informe "tensión estática, prueba de tracción")   — falta exportar la pieza
     p2  acero 4130                                                          — PENDIENTE: pieza por llegar
     p3  titanio 6Al-4V (informe "tensión estática", 17,600 N)               — falta exportar la pieza
     p4  aluminio (E = 70 GPa): podría reutilizar la del p1                  — por decidir
     p5  probetas A y B                                                      — PENDIENTE: pieza por llegar
   Ejemplo:  p3: 'p3.js' */
window.BID_DATA = window.BID_DATA || {};
window.BID_DATA.piezasArchivos = {
};
