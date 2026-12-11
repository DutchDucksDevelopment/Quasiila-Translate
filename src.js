const VOOR = [
    ["opper", "somout-"], ["hyper", "totous-"], ["aarts", "Rabt-"],
    ["anti", "antii-"], ["macro", "magno-"], ["micro", "piko-"],
    ["multi", "multa-"], ["semi", "Seem-"], ["ont", "Eks-"],
    ["ver", "fre-"], ["mis", "mos-"], ["neo", "Niof-"],
    ["pre", "Fotsi-"], ["pro", "Vosnaa-"], ["her", "Ket-"],
    ["on", "Fab-"], ["co", "me-"], ["de", "ans-"], ["ex", "ao-"],
    ["be", "haiter-"], ["mini", "piko-"],
];
const ACHTER = [
    ["achtig", "-tartoo"], ["logie", "-logiik"], ["heid", "-poosii"],
    ["ing", "-luunoo"], ["baard", null], ["baar", "-krep"],
    ["loos", "-lets"], ["isme", "-tres"], ["zaam", "-stam"],
    ["sel", "-posuu"], ["vol", "-plent"],
];

function affixInfo(word) {
    for (const [pre, qs] of VOOR) {
        if (word.startsWith(pre) && word.length > pre.length + 2) {
            return `heeft voorvoegsel "${pre}-" (= ${qs})`;
        }
    }
    for (const [suf, qs] of ACHTER) {
        if (qs && word.endsWith(suf) && word.length > suf.length + 2) {
            return `heeft achtervoegsel "-${suf}" (= ${qs})`;
        }
    }
    return null;
}

let wordlist
let wordlistcleared = {}
let grammar
const key = "Z3NrX05GTjlzeWxzY3Ria2tJYzdVaUNNV0dkeWIzRll5NDdJMnF2YjdRcEZoVWFveUJIaXNvOUc="


async function getFiles() {
	const words = await fetch("./words.json");
	if (!words.ok) throw new Error(`words: HTTP ${words.status}`);
	wordlist = await words.json();
	const grammarmd = await fetch("./grammar.md");
	if (!grammarmd.ok) throw new Error(`grammar: HTTP ${grammarmd.status}`);
	grammar = await grammarmd.text();
}

await getFiles()
for (const [key, value] of Object.entries(wordlist)) {
    const schoneKey = key.replace(/ ?\([^)]*\)/g, "").trim();
    const schoneKey1 = schoneKey.replace(/-/g, "").trim();
    wordlistcleared[schoneKey1] = value;
}

async function translate(text) {
    if (!text.trim()) return;
    document.getElementById("target").textContent = "...";

    try {
        let smallwords = []
        let iwords = text.toLowerCase().match(/[a-zéëïöüáíóú'’-]+/g) || [];
        iwords.forEach((word) => {
            const w = word.toLowerCase();
            if (wordlistcleared[w]) {
                smallwords.push(`${word} | ${wordlistcleared[w]}`);
                return;
            }
            const info = affixInfo(w);
            if (info) {
                smallwords.push(`${word} | NIET IN LIJST, ${info} — pas woordvorming toe (grammatica punt 14)`);
            }
        })
        console.log(smallwords)
        const prompt = `Je bent een vertaler van Nederlands naar Quasiila, een fictieve taal gebaseerd op het Latijn.
    REGELS:
1. Geef ALLÉÉN de Quasiila-vertaling. Geen uitleg, geen aanhalingstekens, geen herhaling van de bronzin.
2. Gebruik ALLÉÉN woorden uit de woordenlijst die je krijgt. Staat een woord (of een vorm ervan) niet in de lijst, zet het originele Nederlandse woord dan onvertaald tussen blokhaken: [woord].
3. De woordenlijst geeft de STAM (bnw) of de INFINITIVUS (ww). Vervoeg volgens de grammatica hieronder, niet op gevoel.
4. Elke zin begint met het juiste tempo-woord (tijd) — zie punt 7 van de grammatica.
5. Onthoud het 4-letter lidwoordsysteem: D + geslacht (O/E/A) + naamval (Z/X/Y/C/V) + bepaaldheid (niets/O/A).
6. Als de input in een andere taal is, vertaal het dan EERST naar het Nederlands.
7. Een woord met de note "NIET IN LIJST, heeft voor-/achtervoegsel ..." staat niet in de lijst maar heeft een affix. Strip dat voor-/achtervoegsel, zoek het GRONDWOORD in de woordenlijst, en plak de Quasiila-vorming (de QS-vorm staat in de note) vóór het grondwoord (voorvoegsel) of erachter (achtervoegsel) — zie punt 14 van de grammatica. Lukt dat niet, gebruik dan blokhaken: [heel woord].

WOORDENLIJST (stam = Quasiila):
${smallwords}

GRAMMATICA:
${grammar}

Vertaal nu alleen de zin die de gebruiker stuurt: ${text}.`
        const MODEL = "openai/gpt-oss-20b";
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": "Bearer " + atob(key),
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: MODEL,
                reasoning_effort: "low",
                messages: [{ role: "user", content: prompt }]
            })
        });

        if (!res.ok) {
            const wacht = res.headers.get("retry-after");
            let melding = `fout: HTTP ${res.status}`;
            if (res.status === 429) melding += " (limiet bereikt" + (wacht ? `, opnieuw over ${wacht}s` : "") + ")";
            if (res.status === 401) melding += " (key onjuist — check de !)";
            document.getElementById("target").textContent = melding;
            return;
        }

        const data = await res.json();
        const antwoord = data.choices?.[0]?.message?.content ?? "(geen antwoord)";
        document.getElementById("target").textContent = antwoord;
    } catch (err) {
        console.error(err);
        document.getElementById("target").textContent = "fout: " + err.message;
    }
}

function reload() {
	if (document.getElementById("source").value) {
		translate(document.getElementById("source").value)
	}
}

function onKey(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
	translate(document.getElementById("source").value)
}

document.getElementById("source").addEventListener('keydown', onKey);
document.getElementById("reload").addEventListener('click', reload);


