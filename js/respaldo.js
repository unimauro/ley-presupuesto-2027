/* Datos de respaldo: se usan si data/historia.json no carga o le falta alguna clave.
   Cifras tomadas del resumen ejecutivo (assets/resumen-ley-presupuesto-2027.pdf).
   Montos en millones de soles. */
window.RESPALDO = {
  globales: {
    total: 266506.316735,
    niveles: [
      { nombre: 'Gobierno nacional', corto: 'Nacional', monto: 165605, corriente: 110995, capital: 25229, deuda: 29380 },
      { nombre: 'Gobiernos regionales', corto: 'Regiones', monto: 58833, corriente: 45937, capital: 12561, deuda: 334 },
      { nombre: 'Gobiernos locales', corto: 'Municipios', monto: 42069, corriente: 21291, capital: 19272, deuda: 1507 }
    ],
    fuentes: [
      { nombre: 'Recursos ordinarios', monto: 167800 },
      { nombre: 'Recursos determinados', monto: 56300 },
      { nombre: 'Endeudamiento', monto: 24400 },
      { nombre: 'Directamente recaudados', monto: 17200 },
      { nombre: 'Donaciones y transferencias', monto: 700 }
    ]
  },
  asignaciones: [
    { id: 'dit', titulo_corto: 'Desarrollo Infantil Temprano', monto: 3657.8, base: 'Art. 36', tema: 'Niñez', tipo: 'asignado' },
    { id: 'sis', titulo_corto: 'Seguro Integral de Salud', monto: 2539.0, base: '44.ª DCF', tema: 'Salud', tipo: 'asignado' },
    { id: 'pca', titulo_corto: 'Complementación alimentaria (PCA y PANTBC)', monto: 522.1, base: 'Art. 68', tema: 'Alimentación', tipo: 'asignado' },
    { id: 'pi', titulo_corto: 'Programa de Incentivos Municipales', monto: 516.0, base: 'Art. 38', tema: 'Municipios y regiones', tipo: 'asignado' },
    { id: 'minedu-gore', titulo_corto: 'Minedu → regiones (personal educativo)', monto: 508.9, base: 'Art. 84', tema: 'Educación', tipo: 'autorizacion' },
    { id: 'fesc', titulo_corto: 'Fondo Especial de Seguridad Ciudadana', monto: 444.7, base: '85.ª DCF', tema: 'Seguridad', tipo: 'autorizacion' },
    { id: 'fondes', titulo_corto: 'FONDES: riesgo de desastres', monto: 354.1, base: 'Art. 63', tema: 'Desastres', tipo: 'asignado' },
    { id: 'remunerativas', titulo_corto: 'Sostenibilidad de medidas remunerativas', monto: 322.0, base: '65.ª DCF', tema: 'Personal', tipo: 'autorizacion' },
    { id: 'mantenimiento', titulo_corto: 'Mantenimiento de locales educativos', monto: 295.0, base: 'Art. 76', tema: 'Educación', tipo: 'autorizacion' },
    { id: 'inversiones', titulo_corto: 'Inversiones de regiones y municipios', monto: 200.0, base: 'Art. 39', tema: 'Municipios y regiones', tipo: 'asignado' },
    { id: 'salud-personal', titulo_corto: 'Sostenibilidad del personal de salud', monto: 129.3, base: 'Art. 54', tema: 'Salud', tipo: 'asignado' },
    { id: 'cisternas', titulo_corto: 'Agua por cisternas', monto: 115.2, base: '23.ª DCF', tema: 'Agua', tipo: 'asignado' },
    { id: 'desempeno-edu', titulo_corto: 'Compromisos de desempeño en educación', monto: 100.7, base: 'Art. 86', tema: 'Educación', tipo: 'autorizacion' },
    { id: 'seg-local', titulo_corto: 'Seguridad ciudadana (gobiernos locales)', monto: 50.0, base: 'Art. 45', tema: 'Seguridad', tipo: 'autorizacion' },
    { id: 'gas-sur', titulo_corto: 'Gas natural en el sur (MINEM → Petroperú)', monto: 21.65, base: 'Art. 13', tema: 'Energía', tipo: 'autorizacion' }
  ],
  extra_asignaciones: [
    'Pensión 65: subvención adicional de S/ 450 por usuario (art. 67).',
    'Arranque de 26 universidades públicas nuevas (art. 87).'
  ],
  personal: {
    congelado: 'Sueldos congelados (art. 6): no hay reajustes ni bonos nuevos de ninguna fuente.',
    aguinaldos: { monto: 300, texto: 'S/ 300 en julio y S/ 300 en diciembre', base: 'Art. 7' },
    escolaridad: { monto: 400, texto: 'S/ 400 de bonificación por escolaridad', base: 'Art. 7' },
    excepciones: [
      { letra: '', texto: 'Designaciones en cargos de confianza' },
      { letra: '', texto: 'Reemplazo de personal que cesó desde julio de 2025' },
      { letra: '', texto: 'Docentes' },
      { letra: '', texto: 'Magistrados' },
      { letra: '', texto: 'Egresados de las Fuerzas Armadas y la PNP' },
      { letra: '', texto: 'Obreros de limpieza municipal' }
    ],
    excepciones_total: 16,
    regimenes: ['D. Leg. 276 (nuevo MUC)', 'D. Leg. 728', 'CAS (D. Leg. 1057)', 'Servir (Ley 30057)', 'Guardaparques (Ley 31991)', 'Penitenciarios (Ley 29709)'],
    nota: 'Se puede nombrar hasta el 100 % del personal CAS administrativo de salud (Ley 32059). Los aumentos rigen desde el día siguiente a la publicación de la ley.'
  },
  topdown: [
    { paso: 1, titulo: 'Techo de gasto multianual (LGAM)', texto: 'Un límite consistente con las reglas fiscales.' },
    { paso: 2, titulo: 'Prioridades nacionales', texto: 'Aprobadas por el Consejo de Ministros hasta el 31-mar-2027.' },
    { paso: 3, titulo: 'Línea de base (LBAP)', texto: 'Lo que cuesta mantener lo que ya existe, a 3 años.' },
    { paso: 4, titulo: 'Espacio fiscal y revisiones de gasto', texto: 'Solo lo que quede va a decisiones nuevas, con revisiones de gasto para ahorrar o reasignar.' }
  ],
  camisea: {
    puntos: [
      { titulo: 'Universidades públicas', base: 'Art. 82', texto: 'Pueden usar su canon, sobrecanon, regalías y FOCAM. Nunca para sueldos.' },
      { titulo: 'Regiones y municipios', base: '21.ª DCF', texto: 'Pueden usar el FOCAM, después de descontar sus deudas, en inversiones de optimización, ampliación, reposición y rehabilitación (IOARR).' },
      { titulo: 'Gas natural en el sur', base: 'Art. 13', texto: 'Hasta S/ 21,65 M del MINEM a Petroperú para administrar la distribución de gas por ductos en Arequipa, Moquegua y Tacna (Concesión Sur Oeste).' }
    ],
    focam_universidades: [
      { uso: 'Inversión', pct: 50 },
      { uso: 'Estudios', pct: 5 },
      { uso: 'Gasto corriente de investigación y mantenimiento', pct: 20 },
      { uso: 'Software, licencias y calidad', pct: 10 }
    ],
    gas_sur_millones: 21.65
  },
  universidades: { nuevas: 26, base: 'Art. 87' },
  fechas: [
    { fecha: '2026-11-20', hito: 'La Comisión Bicameral aprueba el dictamen.' },
    { fecha: '2026-12-31', hito: 'BCRP, SBS, Petroperú, EsSalud, reguladores y empresas subnacionales deben publicar sus reglas de austeridad; si no, se les aplica esta ley (1.ª DCT).' },
    { fecha: '2027-01-01', hito: 'Empieza a regir la ley de presupuesto.' },
    { fecha: '2027-03-31', hito: 'Fecha límite para aprobar las prioridades nacionales (top-down).' },
    { fecha: '2027-07', hito: 'Aguinaldo de S/ 300 por Fiestas Patrias.' },
    { fecha: '2027-12', hito: 'Aguinaldo de S/ 300 por Navidad.' },
    { fecha: '2027-12-31', hito: 'Termina la vigencia de la ley.' },
    { fecha: '2028', hito: 'Primer presupuesto formulado de arriba hacia abajo.' }
  ],
  capitulos: [],
  alertas: [
    { texto: 'La 82.ª disposición final dice “año fiscal 2026” en una ley para 2027: parece un error de redacción.' },
    { texto: 'El dictamen es solo el texto sustitutorio: no trae exposición de motivos ni la comparación con 2026.' },
    { texto: 'Vigencia: del 1-ene al 31-dic-2027. Los artículos de aumentos rigen desde el día siguiente a su publicación.' },
    { texto: 'Gran parte del gasto discrecional pasa por autorizaciones al MEF más que por asignaciones cerradas: la decisión se concentra en el Ejecutivo.' }
  ],
  meta: {
    nota_ocr: 'Las cifras se tomaron del documento escaneado (141 págs.) mediante OCR. Contrástalas con el original antes de citarlas.'
  }
};
