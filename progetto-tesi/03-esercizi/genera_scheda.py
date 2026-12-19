"""Genera scheda-esercizi.md (leggibile) da esercizi.json (usato dai programmi).
Uso: python genera_scheda.py"""
import json
from pathlib import Path

here = Path(__file__).parent
db = json.loads((here / "esercizi.json").read_text(encoding="utf-8"))
L = [f"# Scheda degli esercizi", "",
     f"Versione {db['versione']} del {db['aggiornato']}, {db['stato']}. Generata automaticamente da `esercizi.json`: le modifiche vanno fatte nel file JSON.", "",
     "| Esercizio | Distretto | Vista della camera | Misura principale | Obiettivo | Dosaggio | Versioni |", "| --- | --- | --- | --- | --- | --- | --- |"]
for e in db["esercizi"]:
    d = e["dosaggio"]
    dos = f"{d['serie']} x {d['ripetizioni']}" + (f", tenuta {d['tenuta_s']} s" if d["tenuta_s"] else "")
    L.append(f"| [{e['nome']}](#{e['id']}) | {', '.join(e['distretto'])} | {e['vista']} | {e['primaria']} | {e['target']['descrizione']} | {dos} | {' e '.join(e['versioni'])} |")
for e in db["esercizi"]:
    d = e["dosaggio"]
    L += ["", f'<a id="{e["id"]}"></a>', f"## {e['nome']}", "",
          f"- **Obiettivi:** {', '.join(e['obiettivi'])}",
          f"- **Posizione:** {e['posizione']}",
          f"- **Camera:** vista {e['vista']}" + (", un lato alla volta" if e["unilaterale"] else ""),
          f"- **Misura principale:** {e['primaria']}",
          f"- **Obiettivo di movimento:** {e['target']['descrizione']}",
          f"- **Dosaggio standard:** {d['serie']} serie da {d['ripetizioni']}, tenuta {d['tenuta_s']} s, riposo {d['riposo_s']} s",
          f"- **Regressione:** {e['regressione']}", f"- **Progressione:** {e['progressione']}"]
    if e.get("precauzioni"): L.append(f"- **Precauzioni:** {'; '.join(e['precauzioni'])}")
    if e.get("nota"): L.append(f"- **Nota:** {e['nota']}")
    L += ["", "| Errore | Quando il sistema lo segnala | Cosa dice al paziente |", "| --- | --- | --- |"]
    L += [f"| {r['id']} | {r['condizione']} | {r['messaggio']} |" for r in e["errori"]]
L += ["", "## Grandezze misurate", "", "| Nome | Significato | Unità | Come si calcola | Versione A |", "| --- | --- | --- | --- | --- |"]
L += [f"| `{k}` | {g['nome']} | {g['unita']} | {g['definizione']} | {'sì' if g['disponibile_in_A'] else 'no'} |" for k, g in db["grandezze"].items()]
L += ["", "`S` = lato (L sinistro, R destro). Le soglie sono valori di partenza da tarare sui pazienti nello studio pilota."]
(here / "scheda-esercizi.md").write_text("\n".join(L) + "\n", encoding="utf-8")
print("scheda-esercizi.md aggiornata:", len(db["esercizi"]), "esercizi")
