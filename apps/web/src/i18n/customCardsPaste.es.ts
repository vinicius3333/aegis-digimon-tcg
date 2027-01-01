import type { customCardsPasteEn } from "@/i18n/customCardsPaste.en";

export const customCardsPasteEs: Record<keyof typeof customCardsPasteEn, string> = {
  "cardLab.pasteCards.title": "Importar cartas",
  "cardLab.pasteCards.label": "Texto o JSON de tus cartas",
  "cardLab.pasteCards.hint":
    "Pega las cartas una tras otra. Cada carta empieza con una línea que tiene su costo y su color, o solo el color si es un Digi-Egg. También puede empezar con su nivel y su nombre, como “Lv.4 - Nombre”.",
  "cardLab.pasteCards.jsonTitle": "Cartas en JSON",
  "cardLab.pasteCards.jsonHelp":
    "Pega una lista de cartas o abre un archivo. Para añadir los efectos de una carta, pon su script de efectos en “script”.",
  "cardLab.pasteCards.jsonFile": "Abrir un archivo JSON",
  "cardLab.pasteCards.jsonExample": "Usar el ejemplo de JSON",
  "cardLab.pasteCards.jsonFields": "Campos de una carta",
  "cardLab.pasteCards.jsonProblem": "Línea {line}, columna {column}: {message}",
  "cardLab.pasteCards.script": "Con script de efectos",
  "cardLab.pasteCards.scriptProblems":
    "Problemas en el script de efectos: {count}. Puedes corregirlos después de añadir la carta.",
  "cardLab.pasteCards.tooLong": "Este texto es demasiado largo. Pega menos cartas a la vez.",
  "cardLab.pasteCards.read": "Cartas leídas: {count}",
  "cardLab.pasteCards.count": "Cartas por añadir: {count}. Espacios libres en este set: {free}.",
  "cardLab.pasteCards.unread": "Líneas que Aegis no leyó: {count}",
  "cardLab.pasteCards.unplaced": "Líneas que Aegis no ubicó: {count}",
  "cardLab.pasteCards.problems": "Cartas con problemas: {count}",
  "cardLab.pasteCards.missing": "Aegis no puede añadir esta carta. Falta o no está permitido: {fields}",
  "cardLab.pasteCards.manualNote":
    "Las cartas con texto de efecto empiezan como Manual. Para que Aegis ejecute los efectos, abre la carta y ve al paso Efectos.",
  "cardLab.pasteCards.scriptNote":
    "Aegis no compara el script de efecto con el texto de la carta. Abre cada carta con script y revisa sus efectos.",
  "cardLab.pasteCards.imageNote":
    "Después de añadir las cartas, Aegis crea sus imágenes. Deja esta página abierta hasta que estén listas.",
  "cardLab.pasteCards.tooMany":
    "Este set no tiene espacio para todas estas cartas. Cartas que debes dejar fuera: {count}.",
  "cardLab.pasteCards.noRoom": "Aegis no añadió ninguna carta. Espacios libres en este set: {count}.",
  "cardLab.pasteCards.refused":
    "Aegis no añadió ninguna carta. “{name}” tiene un texto o un valor que no está permitido. Cambia la carta o déjala fuera.",
  "cardLab.pasteCards.add": "Añadir cartas",
  "cardLab.pasteCards.adding": "Añadiendo cartas…",
  "cardLab.pasteCards.added": "Cartas añadidas: {count}",
  "cardLab.cardImages.title": "Crear imágenes de las cartas",
  "cardLab.cardImages.running": "Aegis está dibujando cada carta y guardando su imagen. Deja esta página abierta.",
  "cardLab.cardImages.progress": "{done} de {total}",
  "cardLab.cardImages.busy": "El servidor está ocupado. Aegis espera unos segundos y vuelve a intentarlo.",
  "cardLab.cardImages.leftCount": "Cartas sin imagen: {count}",
  "cardLab.cardImages.stopped":
    "Aegis se detuvo porque fallaron {failed} cartas seguidas. Cartas que no intentó: {count}.",
  "cardLab.cardImages.left":
    "Tus cartas están guardadas. No puedes publicar ni probar este set hasta que todas las cartas tengan imagen. Para terminar más tarde, selecciona “Crear imágenes de las cartas” encima de la lista de cartas.",
  "cardLab.cardImages.continue": "Continuar",
  "cardLab.cardImages.stop": "Detener y cerrar",
  "cardLab.cardImages.done": "Imágenes de cartas creadas: {count}",
};
