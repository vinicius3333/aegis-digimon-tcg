import type { customCardsPasteEn } from "@/i18n/customCardsPaste.en";

export const customCardsPasteIt: Record<keyof typeof customCardsPasteEn, string> = {
  "cardLab.pasteCards.title": "Importa carte",
  "cardLab.pasteCards.label": "Testo o JSON delle tue carte",
  "cardLab.pasteCards.hint":
    "Incolla le carte una dopo l'altra. Ogni carta inizia con una riga che ha il costo e il colore, o solo il colore per un Digi-Egg. Può anche iniziare con il livello e il nome, come “Lv.4 - Nome”.",
  "cardLab.pasteCards.jsonTitle": "Carte in JSON",
  "cardLab.pasteCards.jsonHelp":
    "Incolla un elenco di carte o apri un file. Per aggiungere gli effetti di una carta, metti il suo script degli effetti in “script”.",
  "cardLab.pasteCards.jsonFile": "Apri un file JSON",
  "cardLab.pasteCards.jsonExample": "Usa l'esempio JSON",
  "cardLab.pasteCards.jsonFields": "Campi di una carta",
  "cardLab.pasteCards.jsonProblem": "Riga {line}, colonna {column}: {message}",
  "cardLab.pasteCards.script": "Con script degli effetti",
  "cardLab.pasteCards.scriptProblems":
    "Problemi nello script degli effetti: {count}. Puoi correggerli dopo aver aggiunto la carta.",
  "cardLab.pasteCards.tooLong": "Questo testo è troppo lungo. Incolla meno carte alla volta.",
  "cardLab.pasteCards.read": "Carte lette: {count}",
  "cardLab.pasteCards.count": "Carte da aggiungere: {count}. Posti liberi in questo set: {free}.",
  "cardLab.pasteCards.unread": "Righe che Aegis non ha letto: {count}",
  "cardLab.pasteCards.unplaced": "Righe che Aegis non ha collocato: {count}",
  "cardLab.pasteCards.problems": "Carte con problemi: {count}",
  "cardLab.pasteCards.missing": "Aegis non può aggiungere questa carta. Manca o non è consentito: {fields}",
  "cardLab.pasteCards.manualNote":
    "Le carte con testo dell'effetto iniziano come Manuale. Per far eseguire gli effetti ad Aegis, apri la carta e vai al passaggio Effetti.",
  "cardLab.pasteCards.scriptNote":
    "Aegis non confronta lo script dell'effetto con il testo della carta. Apri ogni carta con uno script e controlla i suoi effetti.",
  "cardLab.pasteCards.imageNote":
    "Dopo aver aggiunto le carte, Aegis crea le loro immagini. Tieni aperta questa pagina finché non sono pronte.",
  "cardLab.pasteCards.tooMany": "Questo set non ha posto per tutte queste carte. Carte da escludere: {count}.",
  "cardLab.pasteCards.noRoom": "Aegis non ha aggiunto nessuna carta. Posti liberi in questo set: {count}.",
  "cardLab.pasteCards.refused":
    "Aegis non ha aggiunto nessuna carta. “{name}” ha un testo o un valore non consentito. Modifica la carta o escludila.",
  "cardLab.pasteCards.add": "Aggiungi carte",
  "cardLab.pasteCards.adding": "Aggiunta carte in corso…",
  "cardLab.pasteCards.added": "Carte aggiunte: {count}",
  "cardLab.cardImages.title": "Crea le immagini delle carte",
  "cardLab.cardImages.running":
    "Aegis sta disegnando ogni carta e salvando la sua immagine. Tieni aperta questa pagina.",
  "cardLab.cardImages.progress": "{done} di {total}",
  "cardLab.cardImages.busy": "Il server è occupato. Aegis aspetta qualche secondo e riprova.",
  "cardLab.cardImages.leftCount": "Carte senza immagine: {count}",
  "cardLab.cardImages.stopped":
    "Aegis si è fermato perché non è riuscito a completare {failed} carte di fila. Carte che non ha tentato: {count}.",
  "cardLab.cardImages.left":
    "Le tue carte sono salvate. Non puoi pubblicare o provare questo set finché ogni carta non ha un'immagine. Per finire più tardi, seleziona “Crea le immagini delle carte” sopra l'elenco delle carte.",
  "cardLab.cardImages.continue": "Continua",
  "cardLab.cardImages.stop": "Interrompi e chiudi",
  "cardLab.cardImages.done": "Immagini delle carte create: {count}",
};
