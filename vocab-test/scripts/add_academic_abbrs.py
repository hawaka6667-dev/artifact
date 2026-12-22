"""Append Category 4 (30 Scholarly Abbreviations & Latin Phrases) to academic_deck.
Preserves all existing 105 academic cards without re-fetching their corpora.
Enforces domain-relative cue budgets:
  - high: 5 curated scholarly usage sentences (renders 4 primary > 3)
  - domain: 3 curated scholarly usage sentences (renders 3 = 2-3 cues)
"""

import hashlib
import json
from pathlib import Path
import re
import time
import urllib.parse
import urllib.request

APP_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = APP_DIR / "data"
CACHE_DIR = Path(
    r"C:\Users\PC\.gemini\antigravity\brain\b5aad13a-a340-45d8-8e6b-d9c08c146d1a\scratch\cache_academic"
)
CACHE_DIR.mkdir(parents=True, exist_ok=True)
SCRATCH_GLOSSARY = Path(
    r"C:\Users\PC\.gemini\antigravity\brain\b5aad13a-a340-45d8-8e6b-d9c08c146d1a\scratch\academic_research_glossary.md"
)

# Exact etymology & full expansion map for every Cat 4 abbreviation (Latin/English origin)
ETYM_MAP = {
    "e.g.": ("e.g. = exempli gratia", "From Latin exempli gratia ('for the sake of an example'), from exemplum ('pattern, example') + gratia ('favor, sake'). Introduced into English scholarly prose in the 17th century."),
    "i.e.": ("i.e. = id est", "From Latin id est ('that is'), from id ('it, that') + est ('is'). Adopted in English academic writing since the late 16th century to restate a claim precisely."),
    "cf.": ("cf. = confer", "From Latin confer ('compare'), imperative singular of conferre ('to bring together, compare'). Standard in scholarly footnotes since the 17th century."),
    "et al.": ("et al. = et alii / aliae / alia", "From Latin et alii ('and others', masculine), et aliae (feminine), or et alia (neuter). Abbreviates multi-author citations; period follows al., never et."),
    "etc.": ("etc. = et cetera", "From Latin et cetera ('and the rest'), neuter plural of ceterus ('the remaining'). Used in English prose since medieval Latin legal and scholarly manuscripts."),
    "vs.": ("vs. = versus", "From Latin versus ('turned toward / against'), past participle of vertere ('to turn'). Reached modern English via legal case naming (e.g., plaintiff v. defendant)."),
    "ibid.": ("ibid. = ibidem", "From Latin ibidem ('in the same place'), from ibi ('there') + emphatic suffix -dem. First common in 17th-century scholarly footnote apparatus."),
    "op. cit.": ("op. cit. = opere citato", "From Latin opere citato ('in the work cited'), ablative of opus ('work') + citare ('to cite'). Points back to an earlier bibliographic entry."),
    "loc. cit.": ("loc. cit. = loco citato", "From Latin loco citato ('in the place cited'), ablative of locus ('place') + citare ('to cite'). Refers to the identical page/passage previously cited."),
    "viz.": ("viz. = videlicet", "From Latin videlicet ('namely, it is permitted to see'), contracted from videre ('to see') + licet ('it is allowed'). The letter z represents the medieval scribal abbreviation mark for -et."),
    "N.B.": ("N.B. = nota bene", "From Latin nota bene ('note well'), imperative of notare ('to mark, observe') + adverb bene ('well'). Used since c. 1711 to flag crucial caveats."),
    "Q.E.D.": ("Q.E.D. = quod erat demonstrandum", "From Latin quod erat demonstrandum ('which was to be demonstrated'), translating Euclid's Greek ὅπερ ἔδει δεῖξαι (hoper edei deixai)."),
    "sic": ("sic = sic erat scriptum", "From Latin sic ('thus, so'), shortened from sic erat scriptum ('thus was it written'). Entered English textual scholarship around the mid-19th century."),
    "ca.": ("ca. = circa", "From Latin circa ('around, about'), related to circum ('circle'). Standard prefix for approximate historical dates and chronological ranges."),
    "p.": ("p. = pagina", "From Latin pagina ('page, leaf, column of writing'), linked to pangere ('to fasten, fix together'). Standard singular page locator."),
    "pp.": ("pp. = paginae", "Plural doubling of Latin p. (pagina -> paginae, 'pages'), following traditional classical abbreviation convention (like ll. for lines or ff. for following)."),
    "f.": ("f. = folio / following", "Short for 'following page' (historically linked to Latin folium, 'leaf of a book'). Appended directly to a numeral to include the next single page."),
    "ff.": ("ff. = following pages", "Doubled abbreviation for 'and the following pages' (Latin folia), marking continuation across multiple subsequent pages."),
    "q.v.": ("q.v. = quod vide", "From Latin quod vide ('which see'), from quod ('which') + imperative vide ('see'). Plural form qq.v. derives from quae vide."),
    "s.v.": ("s.v. = sub verbo", "From Latin sub verbo or sub voce ('under the word / under the heading'). Standard locator for dictionaries and encyclopedias."),
    "sc.": ("sc. = scilicet", "From Latin scilicet ('it is permitted to know / namely'), contracted from scire ('to know') + licet ('it is allowed')."),
    "passim": ("passim (Latin adv.)", "From Latin passim ('scattered about, everywhere, throughout'), from pandere ('to spread out'). Unabbreviated Latin term common in bibliographies."),
    "supra": ("supra (Latin adv.)", "From Latin supra ('above, previously'), related to super ('over'). Pairs symmetrically with infra ('below') in legal and scholarly notes."),
    "infra": ("infra (Latin adv.)", "From Latin infra ('below, later'), comparative adverb of inferus ('lower'). Directs readers forward in a document or footnote chain."),
    "ante": ("ante (Latin prep.)", "From Latin ante ('before, in front of'). Used in historical dating and cross-references as the counterpart to post."),
    "post": ("post (Latin prep.)", "From Latin post ('after, behind'). Used in chronology and experimental design (e.g., pre- vs. post-intervention)."),
    "ad hoc": ("ad hoc (Latin phrase)", "From Latin ad hoc ('to/for this'). Entered English in the 17th century for solutions tailored to a single specific case."),
    "a priori": ("a priori (Latin phrase)", "From Latin a priori ('from what comes before'), coined in medieval scholastic logic to denote reasoning independent of experience."),
    "a posteriori": ("a posteriori (Latin phrase)", "From Latin a posteriori ('from what comes after'), paired with a priori in scholastic and Kantian epistemology for empirical knowledge."),
    "post hoc": ("post hoc (Latin phrase)", "From Latin post hoc ('after this'), shortened from the fallacy post hoc ergo propter hoc ('after this, therefore because of this')."),
}

CAT4_LABEL = "Abbreviations & Latin"

# (word, zh, sub_tag, en_anchor, ipa_uk, ipa_us, freq_tier, examples_en)
ABBRS = [
    (
        "e.g.", "例如", "Latin: exempli gratia",
        "For example; introduces one or more non-exhaustive illustrative instances.",
        "ˌiː ˈdʒiː", "ˌiː ˈdʒiː", "high",
        [
            "Many cognitive biases, e.g. confirmation bias and anchoring, systematically distort experimental interpretation.",
            "Parametric tests assume specific distributions, e.g., normality and homoscedasticity across groups.",
            "Use e.g. when listing representative examples without claiming the list is complete.",
            "In formal citations, editors place a comma after e.g. in American style but often omit it in British style.",
            "Hardware artifacts, e.g. sensor drift or quantization noise, should be logged during calibration.",
        ],
    ),
    (
        "i.e.", "即 / 换言之", "Latin: id est",
        "That is to say; restates or clarifies a preceding term precisely.",
        "ˌaɪ ˈiː", "ˌaɪ ˈiː", "high",
        [
            "We evaluated only primary endpoints, i.e., overall survival and progression-free survival.",
            "The estimator is unbiased, i.e., its expected value equals the true population parameter.",
            "Unlike e.g., i.e. introduces an exhaustive equivalence or exact clarification.",
            "Zero-shot models receive no task-specific training examples, i.e., no labeled demonstrations prior to testing.",
            "Significant results do not guarantee practical importance, i.e., a large effect size.",
        ],
    ),
    (
        "cf.", "参见 / 对比", "Latin: confer",
        "Compare with; directs the reader to contrast or consult a related work or passage.",
        "ˌsiː ˈef", "ˌsiː ˈef", "high",
        [
            "These results diverge from early single-site reports (cf. Smith 2018, pp. 44–49).",
            "The model reduces variance under small samples; cf. the bias-variance trade-off in Section 2.",
            "Authors use cf. to signal comparison or contrast, whereas see indicates direct support.",
            "Memory consolidation peaks during slow-wave sleep (cf. Diekelmann and Born 2010).",
            "A sharp bifurcation emerges at the critical threshold (cf. Figure 4b for the phase portrait).",
        ],
    ),
    (
        "et al.", "等人", "Latin: et alii",
        "And others; abbreviates additional co-authors in citations with three or more writers.",
        "ˌet ˈæl", "ˌet ˈæl", "high",
        [
            "As demonstrated by Vaswani et al. (2017), self-attention replaces recurrent sequence processing.",
            "Notice the period follows al. (short for alii) and never follows et.",
            "Recent meta-analyses (Chen et al., 2023) report moderate heterogeneity across clinical cohorts.",
            "In APA 7th style, works with three or more authors use et al. from the very first citation.",
            "Replicated experiments by Kandel et al. confirmed synaptic plasticity mechanisms in Aplysia.",
        ],
    ),
    (
        "etc.", "等等", "Latin: et cetera",
        "And the rest; indicates omitted similar items at the end of a list.",
        "ɪtˈsetərə", "ɪtˈsetərə", "high",
        [
            "Standard preprocessing removes stop words, punctuation, HTML tags, etc. before tokenization.",
            "Avoid pairing such as with etc. in formal prose because both signal non-exhaustiveness.",
            "Acoustic features include pitch, energy, spectral centroid, etc.",
            "Style guides often discourage etc. in technical specifications where exact lists matter.",
            "When etc. ends a sentence, only one period is written.",
        ],
    ),
    (
        "vs.", "对比 / 与……相对", "Latin: versus",
        "Against or as opposed to; contrasts competing hypotheses, models, or conditions.",
        "ˈvɜːsəs", "ˈvɜːrsəs", "high",
        [
            "The ablation compares full attention vs. sparse local windows across long contexts.",
            "Clinical trials frequently report relative risk reduction vs. absolute risk reduction.",
            "APA style uses vs. inside parentheses and spells out versus in running prose.",
            "We analyze qualitative depth vs. quantitative breadth across mixed-methods studies.",
            "The debate centers on top-down predictive priors vs. bottom-up sensory evidence.",
        ],
    ),
    (
        "ibid.", "同上 / 同前引书", "Latin: ibidem",
        "In the same place; refers to the exact source cited in the immediately preceding footnote.",
        "ˈɪbɪd", "ˈɪbɪd", "high",
        [
            "Footnote 12 cites Popper (1959), and Footnote 13 reads simply 'ibid., p. 41.'",
            "Only use ibid. when the immediately previous note cites a single unambiguous work.",
            "Chicago 17th edition encourages shortened author-title citations over ibid. to aid digital navigation.",
            "Readers reading ibid. look directly upward one note to recover author, title, and year.",
            "Archival historians still encounter ibid. densely across nineteenth-century monographs.",
        ],
    ),
    (
        "op. cit.", "前引著作", "Latin: opere citato",
        "In the work cited; points back to a previously referenced work by the same author.",
        "ˌɒp ˈsɪt", "ˌɑːp ˈsɪt", "domain",
        [
            "Kuhn, op. cit., p. 77, emphasizes how anomalies accumulate before a paradigm shift.",
            "Modern journals discourage op. cit. when an author has multiple works in the bibliography.",
            "Short-form title citations have largely replaced op. cit. for clearer cross-referencing.",
        ],
    ),
    (
        "loc. cit.", "同前引处", "Latin: loco citato",
        "In the place cited; cites the exact same page or passage already referenced earlier.",
        "ˌlɒk ˈsɪt", "ˌlɑːk ˈsɪt", "domain",
        [
            "Unlike op. cit., loc. cit. omits a page number because it points to the identical passage.",
            "Scholarly editors increasingly prefer explicit author-page notes over loc. cit.",
            "Classic philological commentaries frequently interleave ibid. and loc. cit.",
        ],
    ),
    (
        "viz.", "即 / 具体而言", "Latin: videlicet",
        "Namely; introduces an exact, complete specification of what precedes it.",
        "vɪz", "vɪz", "domain",
        [
            "Three assumptions underpin the theorem, viz., linearity, independence, and finite variance.",
            "More formal and exhaustive than e.g., viz. enumerates the precise items intended.",
            "Legal and philosophical treatises still retain viz. to prevent ambiguity.",
        ],
    ),
    (
        "N.B.", "注意 / 谨记", "Latin: nota bene",
        "Note well; flags a critical caveat, edge case, or exception for the reader.",
        "ˌen ˈbiː", "ˌen ˈbiː", "high",
        [
            "N.B.: Logarithms in this derivation denote natural logarithms (base e), not base 10.",
            "Editors append N.B. before an important methodological warning in footnotes.",
            "N.B. All timestamps are normalized to UTC prior to cross-station alignment.",
            "Spoken aloud as 'en bee' or 'note well', N.B. draws immediate visual focus.",
            "N.B. Correlation coefficients remain sensitive to extreme outliers even when n is large.",
        ],
    ),
    (
        "Q.E.D.", "证毕", "Latin: quod erat demonstrandum",
        "Which was to be demonstrated; closes a formal mathematical proof.",
        "ˌkjuː iː ˈdiː", "ˌkjuː iː ˈdiː", "high",
        [
            "Since both inequalities hold simultaneously, equality follows; Q.E.D.",
            "Many modern LaTeX journals replace Q.E.D. with the Halmos tombstone square.",
            "Every step of the induction closes cleanly at the base and inductive case. Q.E.D.",
            "Euclid popularized the Greek precursor that Latin translators rendered as Q.E.D.",
            "Reviewers check whether the final line genuinely satisfies the theorem statement before Q.E.D.",
        ],
    ),
    (
        "sic", "原文如此", "Latin: sic",
        "Thus / so written; signals a quoted error or unusual spelling belongs to the original source.",
        "sɪk", "sɪk", "high",
        [
            "The 1923 report noted 'the phenomonon [sic] persisted across three winters.'",
            "Writers place [sic] inside square brackets to avoid attributing source typos to themselves.",
            "Use sic sparingly and only when preserving an exact historical or legal quotation.",
            "In peer review quotes, [sic] clarifies verbatim fidelity to the submitted manuscript.",
            "Properly italicized, [sic] prevents copyeditors from silently 'correcting' original wording.",
        ],
    ),
    (
        "ca.", "大约 / 约于", "Latin: circa",
        "Around / approximately; prefixes uncertain historical dates or approximate quantities.",
        "ˈsɜːkə", "ˈsɜːrkə", "high",
        [
            "Early Babylonian astronomical tablets date from ca. 1800 BCE.",
            "Use ca. or c. before approximate years when exact chronological bounds are unknown.",
            "The basin formed ca. 3.9 billion years ago during the Late Heavy Bombardment.",
            "Unlike approx., ca. is strongly standard in historiography and archaeology.",
            "Archival records place the manuscript composition at ca. 1450–1465.",
        ],
    ),
    (
        "p.", "第……页（单页）", "English/Latin: pagina",
        "Page (singular); precedes a single cited page number.",
        "piː", "piː", "high",
        [
            "Popper states the demarcation criterion explicitly (1959, p. 40).",
            "Always use a single p. for one page and pp. for a multi-page span.",
            "Direct quotations in APA and MLA styles require exact p. locator numbers.",
            "See the operational definition summarized in the appendix (p. 112).",
            "In footnote formatting, p. precedes the numeral separated by a non-breaking space.",
        ],
    ),
    (
        "pp.", "第……页（多页范围）", "English/Latin: paginae",
        "Pages (plural); precedes a continuous range or non-contiguous list of pages.",
        "ˌpiː ˈpiː", "ˌpiː ˈpiː", "high",
        [
            "The mathematical derivation occupies pp. 214–219 of the supplementary monograph.",
            "Journal bibliography entries specify article spans with en-dashes, e.g., pp. 12–28.",
            "Readers confuse pp. with p. when citing a single page—reserve pp. strictly for two or more.",
            "Methods are detailed in Section 3 (pp. 5–9) alongside complete code listings.",
            "Use pp. cleanly with an en-dash rather than a hyphen for published page spans.",
        ],
    ),
    (
        "f.", "及下页（单页）", "Latin: folium / following",
        "And the following page; extends a citation by exactly one subsequent page.",
        "ef", "ef", "domain",
        [
            "A reference to p. 88f. covers pages 88 and 89.",
            "Modern style guides favor explicit spans (pp. 88–89) over f. for automated parsing.",
            "German and older English scholarship still uses f. extensively in footnotes.",
        ],
    ),
    (
        "ff.", "及以下数页", "Latin: following pages",
        "And the following pages; indicates material continuing over multiple subsequent pages.",
        "ˌef ˈef", "ˌef ˈef", "domain",
        [
            "See p. 120ff. for the full historical taxonomy of scientific revolutions.",
            "Because ff. leaves the end page unspecified, Chicago recommends exact page ranges instead.",
            "Readers often encounter ff. in index entries of classic textbooks.",
        ],
    ),
    (
        "q.v.", "参见该条", "Latin: quod vide",
        "Which see; cross-references another entry or topic elsewhere in the same work.",
        "ˌkjuː ˈviː", "ˌkjuː ˈviː", "domain",
        [
            "The term closely relates to active inference (q.v.) in computational neuroscience.",
            "Encyclopedias use q.v. for internal cross-links before hyperlinks existed.",
            "When referring to multiple entries, scholars write qq.v. (quae vide).",
        ],
    ),
    (
        "s.v.", "见……词条下", "Latin: sub verbo",
        "Under the word; directs readers to a specific headword inside a dictionary or lexicon.",
        "ˌes ˈviː", "ˌes ˈviː", "domain",
        [
            "Consult the Oxford English Dictionary, s.v. 'paradigm', for seventeenth-century attestations.",
            "Philologists cite unpaginated reference works precisely using s.v. plus the headword.",
            "Plural form s.vv. points to multiple dictionary entries simultaneously.",
        ],
    ),
    (
        "sc.", "即 / 可理解为", "Latin: scilicet",
        "Namely / supply; clarifies an implied or omitted word inside a terse passage or quote.",
        "ˈsɪlɪset", "ˈsɪləset", "domain",
        [
            "The court ruled on the second [sc. amended] statute rather than the original draft.",
            "Textual critics use sc. to fill an implicit grammatical subject without altering the quote.",
            "Unlike viz., sc. often supplies a missing noun or verb understood from context.",
        ],
    ),
    (
        "passim", "散见于全书各处", "Latin: passim",
        "Throughout / here and there; marks a motif recurring widely across a cited text.",
        "ˈpæsɪm", "ˈpæsəm", "domain",
        [
            "The author critiques naive falsificationism throughout the monograph (Kuhn 1962, passim).",
            "Rather than listing thirty scattered page numbers, bibliographies summarize them as passim.",
            "Literary and historical scholarship uses passim far more frequently than STEM journals.",
        ],
    ),
    (
        "supra", "见上文", "Latin: supra",
        "Above; directs readers to an earlier section, note, or cited precedent in the document.",
        "ˈsuːprə", "ˈsuːprə", "domain",
        [
            "As established in the baseline derivation supra, variance scales linearly with n.",
            "Legal review articles rely heavily on supra note citations to link back to prior footnotes.",
            "In technical papers, explicit section numbers (see Section 2) are clearer than supra.",
        ],
    ),
    (
        "infra", "见下文", "Latin: infra",
        "Below; directs readers forward to a later section, theorem, or footnote.",
        "ˈɪnfrə", "ˈɪnfrə", "domain",
        [
            "Robustness checks against outliers are presented in the sensitivity tests infra.",
            "Law reviews pair supra (earlier) symmetrically with infra (later).",
            "Online preprints benefit from clickable hyperlinks alongside traditional infra pointers.",
        ],
    ),
    (
        "ante", "在……之前 / 上文", "Latin: ante",
        "Before; indicates a date, event, or textual location preceding a reference point.",
        "ˈænti", "ˈænti", "domain",
        [
            "The archival treaty was drafted ante 1789, prior to the constitutional reforms.",
            "Bibliographic notes sometimes write 'ante' to mark passages appearing earlier in a chapter.",
            "Compare ante (before) with post (after) across chronological annotations.",
        ],
    ),
    (
        "post", "在……之后 / 后文", "Latin: post",
        "After; marks a time point or analysis occurring subsequent to a reference event.",
        "pəʊst", "poʊst", "high",
        [
            "EEG delta power increases markedly post sleep deprivation during recovery nights.",
            "Pre- vs. post-intervention comparisons remain standard in quasi-experimental designs.",
            "Chronological tables mark events post 1950 to isolate modern instrumental records.",
            "Authors inspect residual drift both before and post calibration.",
            "Follow-up surveys collected six months post discharge measure longitudinal retention.",
        ],
    ),
    (
        "ad hoc", "临时的 / 针对特定目的的", "Latin: ad hoc",
        "For this specific purpose; describes a bespoke fix or hypothesis not generalizable broadly.",
        "ˌæd ˈhɒk", "ˌæd ˈhɑːk", "high",
        [
            "Reviewers criticized the ad hoc exclusion threshold as lacking theoretical justification.",
            "Auxiliary ad hoc hypotheses weaken falsifiability when added only to save a theory.",
            "The team convened an ad hoc committee to audit data integrity.",
            "Principled regularization replaces brittle ad hoc heuristics during model tuning.",
            "In software and stats, ad hoc scripts solve immediate one-off diagnostic tasks.",
        ],
    ),
    (
        "a priori", "先验的 / 理论推导先于经验的", "Latin: a priori",
        "From the former; reasoned independently of or prior to empirical observation.",
        "ˌeɪ praɪˈɔːraɪ", "ˌɑː priˈɔːri", "high",
        [
            "Sample size targets must be computed a priori during power analysis before collecting data.",
            "We specified primary and secondary endpoints a priori in the preregistration protocol.",
            "In epistemology, mathematical truths are often treated as justified a priori.",
            "Bayesian models encode domain assumptions explicitly through a priori distributions.",
            "Contrast a priori hypotheses with post hoc exploratory discoveries.",
        ],
    ),
    (
        "a posteriori", "后验的 / 基于经验观察的", "Latin: a posteriori",
        "From the latter; derived inductively from empirical evidence and observation.",
        "ˌeɪ pɒˌstɪəriˈɔːraɪ", "ˌɑː poʊˌstɪriˈɔːri", "high",
        [
            "Scientific laws are validated a posteriori through repeated empirical testing.",
            "Unlike a priori proofs, a posteriori knowledge depends on contingent sensory data.",
            "Statistical parameter estimates updated from likelihoods represent a posteriori beliefs.",
            "Field researchers refine causal taxonomies a posteriori after coding transcripts.",
            "Bayesian updating bridges a priori expectations and a posteriori observations.",
        ],
    ),
    (
        "post hoc", "事后的 / 检验后追加的", "Latin: post hoc",
        "After this; describes analyses, explanations, or pairwise tests conducted after seeing results.",
        "ˌpəʊst ˈhɒk", "ˌpoʊst ˈhɑːk", "high",
        [
            "Tukey HSD serves as a standard post hoc test following a significant omnibus ANOVA.",
            "Post hoc subgroup analyses must be labeled exploratory to prevent p-hacking.",
            "Do not present post hoc rationalizations as if they were a priori hypotheses.",
            "The post hoc fallacy assumes temporal sequence alone proves causation.",
            "Peer reviewers scrutinize unadjusted post hoc comparisons for inflated Type I error.",
        ],
    ),
]


def safe_cache_name(key: str) -> str:
    h = hashlib.sha1(key.encode("utf-8")).hexdigest()[:16]
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", key)[:40]
    return f"{slug}_{h}.json"


def translate_en_to_zh(text: str) -> str:
    clean = (text or "").strip()
    if not clean:
        return ""
    cf = CACHE_DIR / safe_cache_name(f"tr_{clean}")
    if cf.exists():
        try:
            return json.loads(cf.read_text(encoding="utf-8")).get("zh", "")
        except Exception:
            pass
    zh = ""
    try:
        time.sleep(0.06)
        url = (
            "https://translate.googleapis.com/translate_a/single?client=gtx"
            f"&sl=en&tl=zh-CN&dt=t&q={urllib.parse.quote(clean)}"
        )
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=8) as r:
            arr = json.loads(r.read().decode("utf-8", errors="replace"))
        if isinstance(arr, list) and arr and isinstance(arr[0], list):
            zh = "".join((seg[0] or "") for seg in arr[0]).strip()
    except Exception:
        pass
    cf.write_text(json.dumps({"zh": zh}, ensure_ascii=False), encoding="utf-8")
    return zh


def main() -> None:
    cards_path = DATA_DIR / "academic_deck.json"
    lex_path = DATA_DIR / "lexicon_enriched.json"
    cards = json.loads(cards_path.read_text(encoding="utf-8"))
    lex = json.loads(lex_path.read_text(encoding="utf-8"))

    # Keep existing Cat 1-3 intact and replace/append Cat 4 idempotently
    base_cards = [c for c in cards if c.get("run") != 4]
    new_cards = []

    for word, zh, sub_tag, en_anchor, ipa_uk, ipa_us, freq_tier, ex_list in ABBRS:
        slug = re.sub(r"[^a-z0-9]+", "-", word.lower()).strip("-")
        abbr_src, etym_text = ETYM_MAP[word]
        card = {
            "id": f"academic:abbr-{slug}",
            "run": 4,
            "kind": "academic",
            "word": word,
            "abbrSource": abbr_src,
            "ipa": f"/{ipa_uk}/",
            "respell": "",
            "zh": zh,
            "en": en_anchor,
            "catalogType": sub_tag,
            "host": CAT4_LABEL,
            "freqTier": freq_tier,
        }
        new_cards.append(card)

        examples = []
        for sent in ex_list:
            examples.append({
                "source": "Academic Style",
                "en": sent,
                "zh": translate_en_to_zh(sent),
            })

        lex[word] = {
            "ukphone": ipa_uk,
            "usphone": ipa_us,
            "ec": [{"pos": "abbr.", "tran": zh}],
            "ee": [{"pos": "abbr.", "tran": en_anchor}],
            "etym": [{"source": "Latin Etymology", "text": etym_text}],
            "wfs": [],
            "phrases": [],
            "rel": [],
            "examples": examples,
        }

    all_cards = base_cards + new_cards
    cards_path.write_text(json.dumps(all_cards, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "academic_deck.js").write_text(
        "// Auto-generated by build_academic_deck.py + scripts/add_academic_abbrs.py\n"
        f"export const ACADEMIC_DECK = {json.dumps(all_cards, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )
    lex_path.write_text(json.dumps(lex, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "lexicon_enriched.js").write_text(
        f"export const LEXICON = {json.dumps(lex, ensure_ascii=False)};\n",
        encoding="utf-8",
    )

    # Append Cat 4 to scratch glossary reference
    if SCRATCH_GLOSSARY.exists():
        g_txt = SCRATCH_GLOSSARY.read_text(encoding="utf-8")
        g_txt = re.sub(r"\n## 4\. .*", "", g_txt, flags=re.S)
        lines = [
            "",
            f"## 4. {CAT4_LABEL} ({len(new_cards)})",
            "",
            "| Abbreviation | IPA (UK) | 中文释义 | Origin / Full Form | Tier |",
            "|---|---|---|---|---|",
        ]
        for c in new_cards:
            lines.append(f"| **{c['word']}** | `{c['ipa']}` | {c['zh']} | {c['catalogType']} | `{c['freqTier']}` |")
        lines.append("")
        SCRATCH_GLOSSARY.write_text(g_txt.rstrip() + "\n" + "\n".join(lines), encoding="utf-8")

    print(f"UPDATED academic_deck: {len(all_cards)} total cards (Cat4={len(new_cards)})")


if __name__ == "__main__":
    main()
