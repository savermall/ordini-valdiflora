# Ordini Nuova Valdiflora (crisantemi 2027)

App statica per compilare la copia commissione: catalogo (427 varietà, 7 categorie), settimana di consegna,
quantità di talee, cliente, Excel / PDF / invio all'azienda. Fa parte del portale "Green World di Mallamaci".
I dati dei clienti sono cifrati in `riservato.js` (stessa password del portale). Il catalogo è pubblico.
Generazione: `valdiflora-lavoro/` e `tools/build_valdiflora_riservato.mjs` nel workspace.

## Foto
342 varietà su 427 hanno la foto. Origine: catalogo Valdiflora 2027 (294), più 48 prese dai siti dei breeders
(Deliflor, Dekker, Royal Van Zanten, Dümmen Orange) e da Just Chrys; fonte e breeder di ognuna in `fonti_foto.json`.
Le altre 85 non hanno foto nel catalogo e non sono state trovate online: l'app mostra il riquadro con il numero di pagina.
