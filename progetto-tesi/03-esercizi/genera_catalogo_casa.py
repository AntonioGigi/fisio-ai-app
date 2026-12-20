"""Rigenera catalogo-esercizi-casa.md (versione leggibile) da catalogo-esercizi-casa.json.

Le figure in figure/ si rigenerano con:
    dotnet run --project ../04-software/A-indicazioni-prof/FisioPoseYolo.Tests -- --render catalogo-esercizi-casa.json figure
"""
import json
from collections import defaultdict
from pathlib import Path

here = Path(__file__).parent
cat = json.loads((here / "catalogo-esercizi-casa.json").read_text(encoding="utf-8"))
refs = cat["riferimenti"]
by_region = defaultdict(list)
for e in cat["esercizi"]:
    by_region[e["distretto"]].append(e)

order = ["spalla", "collo", "dorso", "lombare", "anca", "ginocchio", "caviglia", "piede", "equilibrio", "gomito", "polso", "mano", "generale"]
regions = sorted(by_region, key=lambda r: order.index(r) if r in order else 99)

def dose(d):
    s = f"{d['serie']} x {d['ripetizioni']}" if d["ripetizioni"] else f"{d['serie']} serie"
    if d["tenuta_s"]:
        s += f", tenuta {d['tenuta_s']} s"
    return s + (f" ({d['frequenza']})" if d["frequenza"] else "")

out = ["# Catalogo degli esercizi a casa", "",
       f"Versione {cat['versione']} ({cat['aggiornato']}). {cat['nota']}", "",
       f"**{len(cat['esercizi'])} esercizi** per distretto: " +
       ", ".join(f"{r} {len(by_region[r])}" for r in regions) + ".", "",
       "Le figure sono disegnate dal programma (posizione di partenza a sinistra, arrivo a destra con la partenza in grigio); "
       "nel programma sono animate. Gli esercizi segnati con **webcam** sono già contati e corretti dal motion capture.", "",
       "File generato da `genera_catalogo_casa.py`: non modificarlo a mano, modifica `catalogo-esercizi-casa.json`.", ""]
out.append("## Indice")
for r in regions:
    out.append(f"- **{r.capitalize()}**: " + ", ".join(f"[{e['nome']}](#{e['id']})" for e in by_region[r]))
out.append("")
for r in regions:
    out += [f"## {r.capitalize()}", ""]
    for e in by_region[r]:
        out.append(f'<a id="{e["id"]}"></a>')
        out.append(f"### {e['nome']}" + (" (webcam)" if e.get("tracciamento") else ""))
        out.append("")
        if e.get("figura"):
            out += [f"![{e['nome']}](figure/{e['id']}.png)", ""]
        out.append(f"*{e['tipo']} · {e['posizione']} · livello {e['livello']} · attrezzi: {', '.join(e['attrezzi'])}*")
        out.append("")
        out.append(e["obiettivo"])
        out.append("")
        out += [f"{i}. {s}" for i, s in enumerate(e["esecuzione"], 1)]
        out.append("")
        out.append(f"- **Dosaggio indicativo:** {dose(e['dosaggio'])}")
        if e["errori_comuni"]:
            out.append(f"- **Errori comuni:** {'; '.join(e['errori_comuni'])}")
        if e["progressione"]:
            out.append(f"- **Più difficile:** {e['progressione']}")
        if e["regressione"]:
            out.append(f"- **Più facile:** {e['regressione']}")
        if e["precauzioni"]:
            out.append(f"- **Precauzioni:** {e['precauzioni']}")
        out.append(f"- **Indicato per:** {'; '.join(e['indicazioni'])}")
        out.append(f"- **Riferimenti:** {', '.join(f'[{k}](#rif-{k})' for k in e['riferimenti'])}")
        out.append("")
out += ["## Riferimenti", ""]
for k, r in sorted(refs.items()):
    link = r.get("url") or (f"https://pubmed.ncbi.nlm.nih.gov/{r['pmid']}/" if r.get("pmid") else None)
    tail = f" [{('PMID ' + r['pmid']) if r.get('pmid') else 'link'}]({link})" if link else ""
    out.append(f'- <a id="rif-{k}"></a>**{k}**: {r["citazione"]}{tail}')
out.append("")
(here / "catalogo-esercizi-casa.md").write_text("\n".join(out), encoding="utf-8")
print("scritto catalogo-esercizi-casa.md")
