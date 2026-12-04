# Tok Pisin (tpi) translation notes

Not published. This is a machine draft (Claude, 4–5 Dec 2026), made from `content/en/` as it stood then.
It has NOT been read by a fluent Tok Pisin speaker yet. Please treat every line as a draft.

## Short forms (family tree, tree.json, find-branch)

| English | Tok Pisin | Example |
|---|---|---|
| b. (born) | **bon** | `bon 1877 o ~1884` |
| d. (died) | **dai** | `bon 1913, dai 1957` |
| m. (married) | **marit** | `marit Jack Lotai`, `marit (1) Frances Kiri; (2) ...`, `(marit 7 Februeri 1964)` |
| c. / circa | **~** | `~1853` |
| or (between dates) | **o** | `bon 1889 o 1891` |

In full sentences I wrote **i marit long** ("Theresa Solien i marit long George Michael Sariman"); the bare **marit** is only the label form, like "m." in English.

Other tree labels: Wife 1 → **Meri 1**; children → **pikinini**; daughters → **pikinini meri**; Son: → **Pikinini man:**; Children: → **Ol pikinini:**; With X: → **Ol pikinini wantaim X:**; (via X) for a mother → **(mama: X)**; died in infancy → **dai taim em i bebi**; (deceased) → **(i dai pinis)**; Spouse → **Man bilong em / Meri bilong em**; "X line" → **lain X**; "X branch" → **lain X**.

Months are written out in Tok Pisin everywhere (also in the tree, where English used Jan/Feb…):
Janueri, Februeri, Mas, Epril, Me, Jun, Julai, Ogas, Septemba, Oktoba, Novemba, Disemba.

## Glossary

| English | Tok Pisin used |
|---|---|
| ancestor | tumbuna |
| descendant(s) | lain pikinini (ol lain pikinini) |
| grandchild | tumbuna pikinini |
| great-grandchild | pikinini bilong tumbuna pikinini |
| generation | jenereisen |
| line / branch of the family | lain |
| clan | klen |
| family tree | famili tri |
| patriarch | Papa Tumbuna |
| wife / husband | meri / man (meri bilong em, man bilong em) |
| trader | bisnisman (official term kept in quotes: "trader" (bisnisman)) |
| trade / to trade | baim na salim |
| smuggling | smagling (explained once: salim samting hait i go long narapela kantri na i brukim lo) |
| contraband | samting tambu (contraband) |
| customs officer | ofisa bilong Kastams (spelt with -a- to keep it apart from *kastom* = tradition) |
| colonial | kolonial (explained once: taim ol waitman i bosim kantri) |
| government expedition | ekspedisen bilong gavman |
| origin / homeland | as ples |
| mystery / unsolved | samting i hait yet |
| theory | tingting (theory) |
| probability | ken (probability) |
| evidence | ol samting i soim |
| DNA | DNA (explained once in 05-dna: ol liklik mak insait long bodi, i kam long papa na mama na ol tumbuna) |
| DNA match | wanblut long DNA |
| Ancestry / AncestryDNA | kept; explained once in the tree as "wanpela websait bilong wokim famili tri" |
| archive | archive (explained once: ples i lukautim ol olpela rekoding / ol olpela pepa) |
| recording | rekoding |
| source(s) | pepa (ol pepa i tok…), "as bilong save" in headings |
| contribution / to contribute | samting yu salim / salim |
| heritage site | ples bilong histori |
| culture | kalsa |
| bird of paradise / plumes | kumul / gras bilong kumul |
| skull(s) | bun het |
| bêche-de-mer | bêche-de-mer (bislama) |
| tobacco (stick) | brus, stik brus |
| tomahawk | tamiok |
| cannibal | man i save kaikai man |
| grave / cemetery | matmat |
| missionary | misineri |
| surgery / amputation | operesen / katim han |
| baptism records | ol pepa bilong baptais |
| restricted (access) | tambu (i no op long olgeta) |

## Decisions a reviewer may want to change

- **Place names kept in English** as the brief asked: Papua New Guinea, Australia, Southeast Asia, Europe, Philippines, Portugal, etc. A PNG reader may prefer *Papua Niugini*, *Ostrelia*, *Saut-is Esia*, *Yurop*. One search-and-replace if the family wants it.
- **Titles of articles, books, theses and newspapers are left in English.** In the Stories section and the thesis title in Today I added a short Tok Pisin gloss in brackets after the English title (e.g. "(“2,000 Bun Het bilong Jimmy Malay”)"); the Sources list has no glosses.
- **Official colonial labels** ("native resident", "trader", "settler", "pacified", "Natural History specimens") are kept in English in quotes, with a Tok Pisin explanation in brackets.
- **tree.json `sub` strings** are a few characters longer than the English (e.g. "bon 1887/1892, dai 1927, marit Gorogo", 37 chars vs 34). Several English ones were already over ~26 characters. If boxes overflow, "marit" could be shortened to "m." but that loses meaning for Tok Pisin readers.

## Phrases a fluent speaker should check

| # | File | English | Tok Pisin draft | Why unsure |
|---|---|---|---|---|
| 1 | chrome.html | Skip to content | Kalap i go long ol stori | Screen-reader link; maybe "Go stret long ol toktok". |
| 2 | chrome.html | Origin Mystery (nav) | Em i Kam We? | Rephrased as a question to stay short. |
| 3 | chrome.html, tree.json | Home | Fran Pes | Unsure what PNG web users expect ("Hom"?). |
| 4 | chrome.html | The Solien Besena (hero) | Klen Solien Besena | Added "Klen" because "Ol Solien Besena" read oddly. |
| 5 | ui.json | Language (label) | Tok | Could be "Tokples" or "Langwis". |
| 6 | ui.json | This page was translated by computer… | Kompyuta i tanim tok bilong dispela pes… | "tanim tok" for translate: check it reads naturally. |
| 7 | ui.json | Suggest a better wording | Givim tok i stret moa | |
| 8 | ui.json | required (field marker) | mas raitim | Very short; maybe "yu mas raitim". |
| 9 | 01-patriarch | a man of integrity and of remarkable ability and courage | Wanpela man i gat stretpela pasin, na em i gat bikpela save na strongpela bel tru | "ability" rendered as "save". |
| 10 | 01-patriarch | tidal streams which feed into the sea via Galley Reach | liklik wara i save kisim solwara taim i kamap na i ran i go long solwara long Galley Reach | Long and clumsy. |
| 11 | 01-patriarch | home-brewed 'cratur' | 'cratur' (dring strong ol i wokim long haus) | |
| 12 | 01-patriarch | bêche-de-mer | bêche-de-mer (bislama) | Is "bislama" the usual Tok Pisin word for sea cucumber? |
| 13 | 01-patriarch | native curios | ol samting bilong kastom (curios) | |
| 14 | 01-patriarch | smuggling / plume smuggling network | smagling / Smagling long Gras bilong Kumul | Loan word; check spelling and whether a TP phrase is preferred. |
| 15 | 01-patriarch | sympathetic Customs Officer… turned a blind eye | ofisa bilong Kastams … em i gat gutpela tingting long Jimmy na em i pasim ai | "pasim ai" for turning a blind eye: natural? |
| 16 | 01-patriarch | They'll tackle a white man, but they no hurt a coloured man | Ol bai pait long waitman, tasol ol i no save bagarapim man i no waitman | Jimmy's own broken English; "coloured man" given as "man i no waitman". |
| 17 | 01-patriarch | the presumptive heir to the Austro-Hungarian Empire | man ol i ting bai kisim sia bilong king bilong Austro-Hungarian Empire | "king" for emperor. |
| 18 | 01-patriarch | the new Governor literally stepped into a mass of human remains | nupela Gavana i wokabaut tru i go insait long bikpela hip bun bilong ol man | |
| 19 | 01-patriarch, 09-stories | the indefatigable Jimmy Malay | Jimmy Malay, man i no save les long wok | |
| 20 | 01-patriarch | pole-climbing competition | resis bilong go antap long pos | |
| 21 | 01-patriarch | go-between | man i stap namel (go-between) bilong toktok | |
| 22 | 02-origin | Here are the current probability ranges | Hia em ol namba nau long hamas ken (probability) wan wan tingting i tru | Probability is hard to say plainly. |
| 23 | 02-origin, 05-dna | Maritime / Mainland Southeast Asia (Ancestry region names) | Southeast Asia (ol ailan) / Southeast Asia (graun bikpela) | |
| 24 | 02-origin | For: / Against: | I sapotim: / I no sapotim: | |
| 25 | 03-family-tree | Text View / Interactive Tree / Collapse All | Lukim olsem Lis / Lukim olsem Tri / Pasim Olgeta | Buttons. |
| 26 | 03-family-tree | daughters of the Nenehi Motu chief | tupela pikinini meri bilong hetman bilong lain Nenehi Motu | Is "hetman" right for a Motu chief? |
| 27 | 03-family-tree | Unplaced child / she did not mourn his demise | Pikinini i no gat ples long tri / em i no sori long em i dai | |
| 28 | 03-family-tree | died in infancy | dai taim em i bebi | |
| 29 | 03-family-tree | Pinch to zoom · Drag to pan | Pinsim long mekim i bikpela · Pulim long muvim | |
| 30 | 05-dna, 10-sources, 03-family-tree | DNA match(es) | wanblut long DNA | Invented phrase; needs a speaker's view. |
| 31 | 05-dna | Parent 2 / paternal haplogroup | Parent 2 (namba 2 papa o mama) / haplogroup (lain DNA bilong ol papa) | |
| 32 | 07-today | Roroipe dance cycle / Nara chants | Ol singsing Roroipe / Ol singsing tok Nara | "cycle" dropped; "chant" as "singsing tok". |
| 33 | 07-today | Born with albinism | Em i bon albino (skin na gras i wait) | Check this is respectful. |
| 34 | 07-today | Papuan, Chinese, Polish, and Jewish heritage | lain bilong Papua, Saina, Poland, na lain Juda | "Juda" vs "Ju". |
| 35 | 07-today | Artistic Director | Artistic Director (bikpela bos bilong musik) | |
| 36 | 08-heritage | stilt houses / née Solien | ol haus antap long pos / nem bilong famili bipo: Solien | |
| 37 | 10-sources | Restricted | Tambu — I No Op long Olgeta | |
| 38 | 11-mysteries | Critical / High / Medium / Low / Very low | Bikpela tru / Bikpela / Namel / Liklik / Liklik tru | Same scale used for "importance" and "likelihood". |
| 39 | tree.json | related to Sariman Kadio | em i wanlain bilong Sariman Kadio | |
| 40 | tree.json | b. unknown, with Leslie Price | bon no save, papa L. Price | Rephrased to fit the box. |
| 41 | everywhere | generation | jenereisen | Spelling of the loan word. |
| 42 | everywhere | month names | Janueri … Disemba | Spelling (Februeri, Epril, Ogas). |

## Known gaps

- The English `ui.json` gained 8 new keys (`person.show*`, `sectionAny`, `removePhoto`, `photoAlt`, `required`) while this draft was being made; they are translated too.
- Nothing was checked against Hiri Motu or Motu spellings; Motu words (besena, Peroveta, Roroipe, Nara, Koukou) are copied from the English.


## Added later by Saul
- `ui.json` contribute.privacy and person.livingNote were (re)written by Saul after the main pass; worth a speaker's check.
- `ui.json` contribute.errors.captcha (reworded for the invisible bot check) and errors.invalid (new): written by Saul, unchecked.

## Second opinion (Gemini 3.1 Pro, 5 Dec) applied by Saul
Applied: hetbun (not bun het = stubborn), bikples (mainland), dai taim em i liklik yet, bon i no klia, Langwis (language label), Go stret long ol stori (skip link), mekim olsem em i no lukim (blind eye), sans for probability. Full Gemini table kept in the session scratchpad; other suggestions (salim hait for smuggling, krungutim, Galley Reach rewording, akiv) NOT applied: for a fluent speaker to decide.


## Gemini 3.1 Pro second opinion (5 Dec 2026, model knowledge only, NOT a speaker)
High-confidence items applied (see above); the rest for the fluent reviewer.

Here is the review of the flagged phrases, alongside checks on the glossary and short forms. 

### Review Table

| # | file | flagged phrase | verdict | better rendering | reason/confidence |
|---|---|---|---|---|---|
| 1 | chrome.html | Skip to content | awkward | Go stret long ol stori | *Kalap* literally means "jump" and feels disjointed. "Go stret long..." is the natural way to direct a user. (High confidence) |
| 2 | chrome.html | Origin Mystery (nav) | yes | Em i Kam We? | Very natural, concise way to phrase it as a question. |
| 3 | chrome.html, tree.json | Home | yes | Fran Pes | *Fran Pes* (front page) or *As Pes* are standard for web interfaces in PNG, though *Hom* is also understood. |
| 4 | chrome.html | The Solien Besena (hero) | yes | Klen Solien Besena | *Klen* accurately clarifies the Motu word *Besena* (tribe/clan) for general readers. |
| 5 | ui.json | Language (label) | awkward | Tokples (o Langwis) | *Tok* is too broad (speech/word). *Tokples* or *Langwis* are the standard UI labels for language selection. |
| 6 | ui.json | This page was translated by computer… | yes | Kompyuta i tanim tok bilong dispela pes… | *Tanim tok* is the exact and fluent idiom for "translate". |
| 7 | ui.json | Suggest a better wording | yes | Givim tok i stret moa | Grammatically correct and natural. |
| 8 | ui.json | required (field marker) | yes | mas raitim | Very clear, short, and actionable for a form field. |
| 9 | 01-patriarch | a man of integrity and of remarkable ability and courage | yes | Wanpela man i gat stretpela pasin, na em i gat bikpela save na strongpela bel tru | *Strongpela bel* perfectly captures courage. *Save* for ability is highly appropriate. |
| 10 | 01-patriarch | tidal streams which feed into the sea via Galley Reach | awkward | ol liklik wara i save ran i go bungim solwara long Galley Reach | The draft is clunky and overcomplicates "tidal". Describing them as small rivers that flow to meet (*bungim*) the sea is natural. |
| 11 | 01-patriarch | home-brewed 'cratur' | yes | 'cratur' (dring strong ol i wokim long haus) | *Wokim long haus* is the fluent way to explain homebrew or moonshine. |
| 12 | 01-patriarch | bêche-de-mer | yes | bêche-de-mer (bislama) | *Bislama* (or *pislama*) is the standard, historically accurate Tok Pisin dictionary word for trepang/sea cucumber. |
| 13 | 01-patriarch | native curios | yes | ol samting bilong kastom (curios) | Natural phrasing. |
| 14 | 01-patriarch | smuggling / plume smuggling network | awkward | salim hait / Salim Hait Gras bilong Kumul | *Smagling* is a known loan, but *salim hait* (selling secretly) is much more fluent and standard Tok Pisin. |
| 15 | 01-patriarch | sympathetic Customs Officer… turned a blind eye | wrong | ...em i mekim olsem em i no lukim | *Pasim ai* physically means to close one's eyes (to sleep) or to be blind. *Mekim olsem em i no lukim* (pretend not to see) is the correct idiom. |
| 16 | 01-patriarch | They'll tackle a white man, but they no hurt a coloured man | yes | Ol bai pait long waitman, tasol ol i no save bagarapim man i no waitman | Literal but keeps the exact tone of Jimmy's original quote. |
| 17 | 01-patriarch | the presumptive heir to the Austro-Hungarian Empire | yes | man ol i ting bai kisim sia bilong king bilong Austro-Hungarian Empire | Very descriptive and accurate. Tok Pisin traditionally uses *king* for emperor. |
| 18 | 01-patriarch | the new Governor literally stepped into a mass of human remains | awkward | lek bilong nupela Gavana i krungutim bikpela hip bun bilong ol man | *Wokabaut tru i go insait* is clunky. *Krungutim* (stepped on) is much more natural. |
| 19 | 01-patriarch, 09-stories | the indefatigable Jimmy Malay | yes | Jimmy Malay, man i no save les long wok | *Man i no save les* is exactly the right idiom for indefatigable/tireless. |
| 20 | 01-patriarch | pole-climbing competition | yes | resis bilong go antap long pos | Perfectly understandable. |
| 21 | 01-patriarch | go-between | yes | man i stap namel (go-between) bilong toktok | Accurate. (*Mausman* or *man namel* are also very natural). |
| 22 | 02-origin | Here are the current probability ranges | wrong | Hia em ol mak bilong sansa wan wan tingting i ken kamap tru | *Ken* is an auxiliary verb (can/may), not a noun for probability. *Sansa* (chance) makes the sentence intelligible. |
| 23 | 02-origin, 05-dna | Maritime / Mainland Southeast Asia (Ancestry region names) | wrong | Southeast Asia (ol ailan) / Southeast Asia (bikples) | *Graun bikpela* is ungrammatical. *Bikples* is the standard Tok Pisin word for mainland. |
| 24 | 02-origin | For: / Against: | yes | I sapotim: / I no sapotim: | Clear and easily understood. |
| 25 | 03-family-tree | Text View / Interactive Tree / Collapse All | yes | Lukim olsem Lis / Lukim olsem Tri / Pasim Olgeta | Excellent use of modern Tok Pisin UI conventions. |
| 26 | 03-family-tree | daughters of the Nenehi Motu chief | yes | tupela pikinini meri bilong hetman bilong lain Nenehi Motu | *Hetman* or *bikman* is the correct term for a chief. |
| 27 | 03-family-tree | Unplaced child / she did not mourn his demise | yes | Pikinini i no gat ples long tri / em i no sori long em i dai | Very clear and fluent. |
| 28 | 03-family-tree | died in infancy | awkward | dai taim em i liklik yet | *Bebi* is a recent anglicism. *Liklik yet* is standard, respectful, and universally understood. |
| 29 | 03-family-tree | Pinch to zoom · Drag to pan | yes | Pinsim long mekim i bikpela · Pulim long muvim | Good modern UI adaptation. |
| 30 | 05-dna, 10-sources, 03-family-tree | DNA match(es) | yes | wanblut long DNA | Clever, highly natural way to express a genetic match in PNG cultural terms. |
| 31 | 05-dna | Parent 2 / paternal haplogroup | yes | Parent 2 (namba 2 papa o mama) / haplogroup (lain DNA bilong ol papa) | Excellent glossing of technical terms. |
| 32 | 07-today | Roroipe dance cycle / Nara chants | yes | Ol singsing Roroipe / Ol singsing tok Nara | *Singsing* correctly encompasses both dances and chants. |
| 33 | 07-today | Born with albinism | yes | Em i bon albino (skin na gras i wait) | *Albino* is widely used, and the bracketed explanation is polite and factual. |
| 34 | 07-today | Papuan, Chinese, Polish, and Jewish heritage | yes | lain bilong Papua, Saina, Poland, na lain Juda | *Juda* (or *Ju*) is standard biblical Tok Pisin for Jewish. |
| 35 | 07-today | Artistic Director | yes | Artistic Director (bikpela bos bilong musik) | The explanation is clear. |
| 36 | 08-heritage | stilt houses / née Solien | yes | ol haus antap long pos / nem bilong famili bipo: Solien | *Haus antap long pos* (or *haus pos*) is correct. *Nem bilong famili bipo* perfectly explains "née". |
| 37 | 10-sources | Restricted | yes | Tambu — I No Op long Olgeta | *Tambu* captures the strictness of "restricted". |
| 38 | 11-mysteries | Critical / High / Medium / Low / Very low | yes | Bikpela tru / Bikpela / Namel / Liklik / Liklik tru | Excellent scale mapping. |
| 39 | tree.json | related to Sariman Kadio | yes | em i wanlain bilong Sariman Kadio | *Wanlain* is the exact term for being related or in the same family group. |
| 40 | tree.json | b. unknown, with Leslie Price | wrong | krismas i no klia, papa L. Price | *Bon no save* is broken pidgin-English. *Krismas i no klia* (age/year unclear) or *yia i hait* is grammatically sound. |
| 41 | everywhere | generation | yes | jenereisen | Standard loanword spelling. |
| 42 | everywhere | month names | yes | Janueri … Disemba | Standard Tok Pisin orthography for months. |
| G1 | Glossary | skull(s) | wrong | hetbun | *Hetbun* is the standard dictionary (Mihalic) word for skull. *Bun het* literally translates to "bone head" (meaning stubborn). |
| G2 | Glossary | archive | awkward | akiv (ples bilong bungim olpela rikot) | Better to phonetically spell the loan word and clarify *rikot* (records) instead of just *pepa*. |
| S1 | Short forms | died in infancy | awkward | dai taim em i liklik yet | (Same as #28) *Liklik yet* is much more natural than *bebi*. |

*(Note: Saul's unprovided late additions were not reviewed).*

### Overall Quality
This draft is of surprisingly high quality for a machine translation, showing an impressive grasp of Tok Pisin syntax and cultural idioms (e.g., *wanblut long DNA*, *wanlain*). Most of the required fixes are minor adjustments where literal translation produced clunky phrasing or misused a part of speech. With these corrections applied, the site will read very naturally and respectfully for a Port Moresby audience.
