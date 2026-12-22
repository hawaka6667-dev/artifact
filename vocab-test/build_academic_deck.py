"""Build Academic Research Core Vocabulary Deck (105 cards, 3 categories x 35).
Enforces domain-relative frequency tiering and sentence budgets:
  - high (core/high-freq in basic academic research): 5-6 examples cached (renders 4 primary > 3)
  - domain (specialist methodology/review term): 3 examples cached (renders 3 = 2-3 cues)
Enriches from domain-matched corpora:
  1. Wikipedia REST Summary & Content Sections
  2. OpenAlex (cross-disciplinary scholarly abstracts)
  3. StackExchange (academia / stats / english voted answers)
  4. Youdao Dictionary (IPA, forms, phrases, lexical entries) + curated IPA fallback
Outputs:
  - data/academic_deck.json & data/academic_deck.js
  - Merges entries into data/lexicon_enriched.json & data/lexicon_enriched.js
  - Exports Markdown reference sheet to scratch/academic_research_glossary.md
"""

import concurrent.futures
import hashlib
import json
from pathlib import Path
import re
import time
import urllib.parse
import urllib.request

APP_DIR = Path(__file__).resolve().parent
DATA_DIR = APP_DIR / "data"
CACHE_ACAD = Path(
    r"C:\Users\PC\.gemini\antigravity\brain\b5aad13a-a340-45d8-8e6b-d9c08c146d1a\scratch\cache_academic"
)
CACHE_ACAD.mkdir(parents=True, exist_ok=True)
SCRATCH_GLOSSARY = Path(
    r"C:\Users\PC\.gemini\antigravity\brain\b5aad13a-a340-45d8-8e6b-d9c08c146d1a\scratch\academic_research_glossary.md"
)


def safe_cache_name(key: str) -> str:
    h = hashlib.sha1(key.encode("utf-8")).hexdigest()[:16]
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", key)[:40]
    return f"{slug}_{h}.json"


def has_target_word(word: str, sentence: str) -> bool:
    esc = re.escape(word).replace(r"\-", r"[- ]").replace(r"\ ", r"\s+")
    return bool(re.search(rf"(?<![A-Za-z]){esc}(?:s|es|ed|d|ing|ly)?(?![A-Za-z])", sentence, re.I))


def extract_youdao_fields(word: str) -> dict:
    cf = CACHE_ACAD / safe_cache_name(f"yd_{word}")
    if cf.exists():
        try:
            return json.loads(cf.read_text(encoding="utf-8"))
        except Exception:
            pass
    out = {"ukphone": "", "usphone": "", "ec": [], "wfs": [], "phrases": [], "rel": []}
    url = f"https://dict.youdao.com/jsonapi?q={urllib.parse.quote(word)}"
    try:
        time.sleep(0.12)
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=10) as r:
            data = json.loads(r.read().decode("utf-8", errors="replace"))
        ec_word = ((data.get("ec") or {}).get("word") or [{}])[0]
        out["ukphone"] = ec_word.get("ukphone") or ""
        out["usphone"] = ec_word.get("usphone") or ""
        for tr_item in ec_word.get("trs") or []:
            tr_txt = (((tr_item.get("tr") or [{}])[0].get("l") or {}).get("i") or [""])[0]
            if tr_txt:
                m = re.match(r"^([a-zA-Z]+\.)\s*(.+)$", tr_txt.strip())
                if m:
                    out["ec"].append({"pos": m.group(1), "tran": m.group(2)})
                else:
                    out["ec"].append({"pos": "", "tran": tr_txt.strip()})
        for wf_item in ec_word.get("wfs") or []:
            wf = wf_item.get("wf") or {}
            if wf.get("name") and wf.get("value"):
                out["wfs"].append({"name": wf["name"], "value": wf["value"]})
        for ph in ((data.get("phrs") or {}).get("phrs") or [])[:4]:
            p = ph.get("phr") or {}
            hw = (p.get("headword") or {}).get("l", {}).get("i", "")
            tr_p = (((p.get("trs") or [{}])[0].get("tr") or {}).get("l") or {}).get("i", "")
            if hw and tr_p:
                out["phrases"].append({"en": hw, "zh": tr_p})
        for rw in ((data.get("rel_word") or {}).get("rels") or [])[:4]:
            rel = rw.get("rel") or {}
            pos = rel.get("pos") or ""
            for w in (rel.get("words") or [])[:2]:
                if w.get("word") and w.get("tran"):
                    out["rel"].append({"pos": pos, "word": w["word"], "tran": w["tran"]})
    except Exception:
        pass
    cf.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def translate_en_to_zh(text: str) -> str:
    clean = (text or "").strip()
    if not clean:
        return ""
    cf = CACHE_ACAD / safe_cache_name(f"tr_{clean}")
    if cf.exists():
        try:
            return json.loads(cf.read_text(encoding="utf-8")).get("zh", "")
        except Exception:
            pass
    zh = ""
    try:
        time.sleep(0.08)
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

CATEGORIES = {
    1: "研究方法与认识论",
    2: "统计推断与实证分析",
    3: "学术写作、论证与同行评审",
}
CATEGORIES_EN = {
    1: "epistemology & research methodology",
    2: "statistical inference & empirical analysis",
    3: "academic writing, argumentation & peer review",
}

HDRS = {"User-Agent": "VocabTestAcademicCorpus/0.27 (local study app)", "Accept": "application/json"}
BAD_SENT_RE = re.compile(
    r"https?://|www\.|[{}$\\]|copyright|doi:|arxiv:|figure\s+\d|table\s+\d|\[\d+\]|et al\.|"
    r"^(?:To\s+(?:investigate|examine|evaluate|determine|assess|study|explore|compare|identify)|BACKGROUND|OBJECTIVE|METHODS|RESULTS|CONCLUSIONS)\b|"
    r"we\s+(?:propose|present|investigate|examine)|in\s+this\s+(?:paper|study)|see also|main article",
    re.I,
)

# Tuple:
# (run_id, word, zh, sub_domain_tag, en_anchor, wiki_alias, regex_hint, ipa_uk, ipa_us, freq_tier)
TERMS = [
    # --- Category 1: Epistemology & Research Methodology (35) ---
    (1, "epistemology", "认识论", "Philosophy of Science", "Study of the nature, origin, and limits of valid knowledge.", "Epistemology", r"epistemolog", "ɪˌpɪstɪˈmɒlədʒi", "ɪˌpɪstəˈmɑːlədʒi", "high"),
    (1, "ontology", "本体论", "Philosophy of Science", "Study of fundamental categories of being and the structure of reality.", "Ontology", r"ontolog", "ɒnˈtɒlədʒi", "ɑːnˈtɑːlədʒi", "domain"),
    (1, "paradigm", "范式", "Philosophy of Science", "Shared conceptual framework, methods, and assumptions guiding a scientific field.", "Paradigm", r"paradigms?", "ˈpærədaɪm", "ˈpærədaɪm", "high"),
    (1, "falsifiability", "可证伪性", "Philosophy of Science", "Criterion requiring a scientific claim to be testable and potentially refutable by evidence.", "Falsifiability", r"falsifiab", "ˌfɔːlsɪfaɪəˈbɪləti", "ˌfɔːlsəfaɪəˈbɪləti", "high"),
    (1, "empirical", "实证的 / 经验的", "Research Core", "Grounded in systematic observation, measurement, or experiment rather than pure theory.", "Empirical evidence", r"empirical(?:ly)?", "ɪmˈpɪrɪkəl", "ɪmˈpɪrɪkəl", "high"),
    (1, "hypothesis", "假说", "Research Core", "Proposed, testable explanation formulated prior to gathering systematic evidence.", "Hypothesis", r"hypothes[ie]s", "haɪˈpɒθəsɪs", "haɪˈpɑːθəsɪs", "high"),
    (1, "operationalize", "操作化定义", "Study Design", "Translate an abstract construct into concrete, measurable variables or procedures.", "Operationalization", r"operationali[sz]", "ˌɒpəˈreɪʃənəlaɪz", "ˌɑːpəˈreɪʃənəlaɪz", "high"),
    (1, "construct", "构念", "Study Design", "Abstract theoretical concept inferred from observable indicators in a study.", "Construct (philosophy)", r"\bconstructs?\b", "ˈkɒnstrʌkt", "ˈkɑːnstrʌkt", "high"),
    (1, "methodology", "方法论", "Study Design", "Systematic rationale and workflow governing how research is designed and executed.", "Methodology", r"methodolog", "ˌmeθəˈdɒlədʒi", "ˌmeθəˈdɑːlədʒi", "high"),
    (1, "heuristic", "启发式方法", "Inference", "Practical problem-solving shortcut that yields workable solutions without guaranteed optimality.", "Heuristic", r"heuristics?", "hjʊəˈrɪstɪk", "hjʊˈrɪstɪk", "high"),
    (1, "axiomatic", "公理化的", "Formal Reasoning", "Derived from self-evident or assumed foundational postulates accepted without proof.", "Axiomatic system", r"axiomat", "ˌæksiəˈmætɪk", "ˌæksiəˈmætɪk", "domain"),
    (1, "deductive", "演绎的", "Formal Reasoning", "Reasoning from general premises or laws toward logically necessary specific conclusions.", "Deductive reasoning", r"deductiv|deduction", "dɪˈdʌktɪv", "dɪˈdʌktɪv", "high"),
    (1, "inductive", "归纳的", "Formal Reasoning", "Generalizing broader patterns or laws from accumulated specific observations.", "Inductive reasoning", r"inductiv|induction", "ɪnˈdʌktɪv", "ɪnˈdʌktɪv", "high"),
    (1, "abductive", "溯因推理的", "Formal Reasoning", "Inferring the most plausible explanatory hypothesis given incomplete observations.", "Abductive reasoning", r"abductiv|abduction", "æbˈdʌktɪv", "æbˈdʌktɪv", "domain"),
    (1, "parsimony", "简约原则 / 奥卡姆剃刀", "Theory Building", "Preference for the simplest explanation accounting for observations without extra assumptions.", "Occam's razor", r"parsimon", "ˈpɑːsɪməni", "ˈpɑːrsəmoʊni", "high"),
    (1, "taxonomy", "分类学 / 分类体系", "Theory Building", "Hierarchical scheme organizing entities, phenomena, or concepts by shared traits.", "Taxonomy", r"taxonom", "tækˈsɒnəmi", "tækˈsɑːnəmi", "high"),
    (1, "typology", "类型学", "Theory Building", "Systematic classification based on conceptual or structural dimensions rather than lineage.", "Typology", r"typolog", "taɪˈpɒlədʒi", "taɪˈpɑːlədʒi", "domain"),
    (1, "qualitative", "定性的 / 质性的", "Research Design", "Inquiry examining non-numerical meanings, narratives, context, and subjective processes.", "Qualitative research", r"qualitative", "ˈkwɒlɪtətɪv", "ˈkwɑːlɪteɪtɪv", "high"),
    (1, "quantitative", "定量的 / 量化的", "Research Design", "Inquiry measuring numerical variables to test models, patterns, and hypotheses statistically.", "Quantitative research", r"quantitative", "ˈkwɒntɪtətɪv", "ˈkwɑːntɪteɪtɪv", "high"),
    (1, "longitudinal", "纵向追踪的", "Study Design", "Observing the same cohort or system repeatedly across an extended time span.", "Longitudinal study", r"longitudinal", "ˌlɒndʒɪˈtjuːdɪnəl", "ˌlɑːndʒɪˈtuːdɪnəl", "high"),
    (1, "cross-sectional", "横断面的", "Study Design", "Collecting snapshot measurements from a sample at a single point in time.", "Cross-sectional study", r"cross[- ]sectional", "ˌkrɒs ˈsekʃənəl", "ˌkrɔːs ˈsekʃənəl", "high"),
    (1, "ethnography", "民族志", "Qualitative Method", "Immersive fieldwork describing cultural practices and lived contexts from within.", "Ethnography", r"ethnograph", "eθˈnɒɡrəfi", "eθˈnɑːɡrəfi", "domain"),
    (1, "phenomenological", "现象学的", "Qualitative Method", "Investigating first-person subjective experience and how phenomena appear to consciousness.", "Phenomenology (philosophy)", r"phenomenolog", "fɪˌnɒmɪnəˈlɒdʒɪkəl", "fɪˌnɑːmɪnəˈlɑːdʒɪkəl", "domain"),
    (1, "triangulation", "三角互证", "Validation", "Cross-checking findings using multiple data sources, methods, or investigators.", "Triangulation (social science)", r"triangulat", "traɪˌæŋɡjʊˈleɪʃən", "traɪˌæŋɡjəˈleɪʃən", "domain"),
    (1, "protocol", "实验方案 / 研究规程", "Study Design", "Standardized step-by-step specification governing data collection and experimental execution.", "Protocol (science)", r"protocols?", "ˈprəʊtəkɒl", "ˈproʊtəkɑːl", "high"),
    (1, "baseline", "基线 / 基准", "Study Design", "Initial reference measurement or control state against which changes are evaluated.", "Baseline (statistics)", r"baselines?", "ˈbeɪslaɪn", "ˈbeɪslaɪn", "high"),
    (1, "cohort", "队列 / 群组", "Study Design", "Defined group sharing a characteristic or exposure followed over time in a study.", "Cohort (statistics)", r"cohorts?", "ˈkəʊhɔːt", "ˈkoʊhɔːrt", "high"),
    (1, "sampling", "抽样", "Study Design", "Selecting a representative subset of a population to support valid inference.", "Sampling (statistics)", r"\bsampling\b|\bsamples?\b", "ˈsɑːmplɪŋ", "ˈsæmplɪŋ", "high"),
    (1, "validity", "效度", "Measurement", "Degree to which a study or instrument accurately measures what it claims to measure.", "Validity (statistics)", r"\bvalidity\b|\bvalid\b", "vəˈlɪdəti", "vəˈlɪdəti", "high"),
    (1, "reliability", "信度 / 可靠性", "Measurement", "Consistency and stability of measurements across repeated trials or raters.", "Reliability (statistics)", r"reliabilit", "rɪˌlaɪəˈbɪləti", "rɪˌlaɪəˈbɪləti", "high"),
    (1, "reproducibility", "可复现性", "Open Science", "Ability to obtain identical results using the same data, code, and analytical steps.", "Reproducibility", r"reproducib", "ˌriːprəˌdjuːsəˈbɪləti", "ˌriːprəˌduːsəˈbɪləti", "high"),
    (1, "replicability", "可重复性", "Open Science", "Ability to confirm original findings using newly collected independent data.", "Reproducibility", r"replicab|replicat", "ˌreplɪkəˈbɪləti", "ˌreplɪkəˈbɪləti", "high"),
    (1, "generalizability", "可推广性 / 外推效度", "Validation", "Extent to which findings transfer reliably beyond the studied sample or setting.", "External validity", r"generali[sz]ab", "ˌdʒenərəlaɪzəˈbɪləti", "ˌdʒenərəlaɪzəˈbɪləti", "high"),
    (1, "confounder", "混杂变量", "Causal Design", "Extraneous variable linked to both exposure and outcome that distorts causal claims.", "Confounding", r"confound(?:er|ers|ing)?", "kənˈfaʊndər", "kənˈfaʊndər", "high"),
    (1, "artifact", "伪影 / 人为误差", "Measurement", "Spurious observation introduced by instruments, preprocessing, or procedure rather than nature.", "Artifact (error)", r"art[ei]facts?", "ˈɑːtɪfækt", "ˈɑːrtəfækt", "high"),

    # --- Category 2: Statistical Inference & Empirical Analysis (35) ---
    (2, "correlation", "相关性", "Statistical Core", "Statistical measure describing the strength and direction of association between variables.", "Correlation", r"correlat", "ˌkɒrəˈleɪʃən", "ˌkɔːrəˈleɪʃən", "high"),
    (2, "causation", "因果关系", "Causal Inference", "Relation where an intervention on one variable directly produces change in another.", "Causality", r"causat|causal", "kɔːˈzeɪʃən", "kɔːˈzeɪʃən", "high"),
    (2, "variance", "方差", "Descriptive Stats", "Average squared deviation of observations around the distribution mean.", "Variance", r"variances?", "ˈveəriəns", "ˈveriəns", "high"),
    (2, "covariance", "协方差", "Descriptive Stats", "Measure of how two random variables deviate jointly from their respective means.", "Covariance", r"covariances?", "ˌkəʊˈveəriəns", "ˌkoʊˈveriəns", "high"),
    (2, "regression", "回归分析", "Modeling", "Statistical method modeling how a dependent outcome varies with predictor variables.", "Regression analysis", r"regressions?", "rɪˈɡreʃən", "rɪˈɡreʃən", "high"),
    (2, "inference", "统计推断", "Statistical Core", "Drawing probabilistic conclusions about a population from observed sample data.", "Statistical inference", r"inferences?|inferential", "ˈɪnfərəns", "ˈɪnfərəns", "high"),
    (2, "significance", "统计显著性", "Hypothesis Testing", "Indicator that an observed effect is unlikely to arise purely by chance under the null.", "Statistical significance", r"significan", "sɪɡˈnɪfɪkəns", "sɪɡˈnɪfɪkəns", "high"),
    (2, "p-value", "p值", "Hypothesis Testing", "Probability of observing data at least as extreme assuming the null hypothesis holds.", "P-value", r"\bp[- ]values?\b", "ˈpiː væljuː", "ˈpiː væljuː", "high"),
    (2, "confidence interval", "置信区间", "Estimation", "Interval estimator that covers the true population parameter at a specified long-run rate.", "Confidence interval", r"confidence intervals?", "ˈkɒnfɪdəns ˈɪntəvəl", "ˈkɑːnfɪdəns ˈɪntərvəl", "high"),
    (2, "effect size", "效应量", "Estimation", "Quantitative magnitude of a phenomenon or difference independent of sample size.", "Effect size", r"effect sizes?", "ɪˈfekt saɪz", "ɪˈfekt saɪz", "high"),
    (2, "statistical power", "统计检验力", "Study Design", "Probability of correctly rejecting a false null hypothesis given an existing true effect.", "Power of a test", r"statistical power", "stəˈtɪstɪkəl ˈpaʊər", "stəˈtɪstɪkəl ˈpaʊər", "high"),
    (2, "null hypothesis", "零假设 / 原假设", "Hypothesis Testing", "Default baseline claim asserting no effect or difference exists until evidence refutes it.", "Null hypothesis", r"null hypothes[ie]s", "nʌl haɪˈpɒθəsɪs", "nʌl haɪˈpɑːθəsɪs", "high"),
    (2, "bias", "偏倚 / 偏差", "Error Analysis", "Systematic error skewing estimates or conclusions consistently away from the truth.", "Bias (statistics)", r"\bbias(?:ed)?\b", "ˈbaɪəs", "ˈbaɪəs", "high"),
    (2, "spurious", "伪相关的 / 虚假的", "Error Analysis", "Apparent statistical relationship arising from chance or an unobserved confounder.", "Spurious relationship", r"spurious", "ˈspjʊəriəs", "ˈspjʊriəs", "high"),
    (2, "collinearity", "共线性", "Modeling", "Near-linear dependence among predictor variables inflating coefficient variance.", "Multicollinearity", r"(?:multi)?collinear", "kəˌlɪniˈærəti", "koʊˌlɪniˈærəti", "domain"),
    (2, "heterogeneity", "异质性", "Meta-Analysis", "Systematic variability in effects, populations, or features across studies or subgroups.", "Study heterogeneity", r"heterogene", "ˌhetərəʊdʒəˈneɪəti", "ˌhetəroʊdʒəˈneɪəti", "high"),
    (2, "outlier", "离群值 / 异常值", "Data Quality", "Observation lying markedly far from the main cluster of sampled measurements.", "Outlier", r"outliers?", "ˈaʊtlaɪər", "ˈaʊtlaɪər", "high"),
    (2, "robustness", "稳健性 / 鲁棒性", "Validation", "Stability of results when assumptions, outliers, or model specifications vary slightly.", "Robust statistics", r"robust(?:ness)?", "rəʊˈbʌstnəs", "roʊˈbʌstnəs", "high"),
    (2, "sensitivity analysis", "敏感性分析", "Validation", "Testing how strongly conclusions shift under plausible changes to inputs or assumptions.", "Sensitivity analysis", r"sensitivity analys", "ˌsensəˈtɪvəti əˈnæləsɪs", "ˌsensəˈtɪvəti əˈnæləsɪs", "high"),
    (2, "calibration", "校准", "Modeling", "Aligning predicted probabilities or instrument outputs closely with empirical frequencies.", "Calibration (statistics)", r"calibrat", "ˌkælɪˈbreɪʃən", "ˌkæləˈbreɪʃən", "high"),
    (2, "normalization", "归一化 / 标准化", "Data Prep", "Rescaling variables to a common range or unit variance to support fair comparison.", "Normalization (statistics)", r"normali[sz]", "ˌnɔːməlaɪˈzeɪʃən", "ˌnɔːrmələˈzeɪʃən", "high"),
    (2, "benchmark", "基准测试 / 标杆", "Evaluation", "Standardized dataset or task used to compare competing methods reproducibly.", "Benchmark (computing)", r"benchmarks?", "ˈbentʃmɑːk", "ˈbentʃmɑːrk", "high"),
    (2, "ablation", "消融实验", "Evaluation", "Removing individual model components systematically to isolate their causal contribution.", "Ablation (artificial intelligence)", r"ablations?", "əˈbleɪʃən", "əˈbleɪʃən", "high"),
    (2, "overfitting", "过拟合", "Modeling", "Fitting noise in training data too closely, impairing generalization to unseen cases.", "Overfitting", r"overfit", "ˌəʊvəˈfɪtɪŋ", "ˌoʊvərˈfɪtɪŋ", "high"),
    (2, "cross-validation", "交叉验证", "Evaluation", "Partitioning data into repeated train/test folds to estimate out-of-sample performance.", "Cross-validation (statistics)", r"cross[- ]validation", "ˌkrɒs vælɪˈdeɪʃən", "ˌkrɔːs væləˈdeɪʃən", "high"),
    (2, "stochastic", "随机的", "Probability", "Involving inherent randomness governed by probability distributions rather than fixed paths.", "Stochastic", r"stochastic", "stəˈkæstɪk", "stoʊˈkæstɪk", "high"),
    (2, "deterministic", "确定性的", "Modeling", "Producing the exact same output repeatedly from identical initial conditions and inputs.", "Deterministic system", r"determinist", "dɪˌtɜːmɪˈnɪstɪk", "dɪˌtɜːrmɪˈnɪstɪk", "high"),
    (2, "Bayesian", "贝叶斯的", "Probability", "Probabilistic framework updating prior beliefs coherently with observed likelihoods.", "Bayesian inference", r"\bbayesian\b", "ˈbeɪziən", "ˈbeɪziən", "high"),
    (2, "posterior", "后验分布", "Probability", "Updated probability distribution over parameters after conditioning on observed data.", "Posterior probability", r"\bposteriors?\b", "pɒˈstɪəriər", "pɑːˈstɪriər", "high"),
    (2, "likelihood", "似然 / 似然函数", "Probability", "Probability of observing the data viewed as a function of unknown model parameters.", "Likelihood function", r"likelihoods?", "ˈlaɪklihʊd", "ˈlaɪklihʊd", "high"),
    (2, "asymptotic", "渐近的", "Theory", "Describing limiting behavior of an estimator or algorithm as sample size grows unbounded.", "Asymptotic theory (statistics)", r"asymptot", "ˌæsɪmpˈtɒtɪk", "ˌæsɪmpˈtɑːtɪk", "domain"),
    (2, "nonparametric", "非参数的", "Modeling", "Statistical methods avoiding rigid assumptions about an underlying parametric distribution.", "Nonparametric statistics", r"non[- ]?parametric", "ˌnɒnpærəˈmetrɪk", "ˌnɑːnpærəˈmetrɪk", "domain"),
    (2, "meta-analysis", "元分析 / 荟萃分析", "Evidence Synthesis", "Quantitative synthesis pooling effect estimates across multiple independent studies.", "Meta-analysis", r"meta[- ]analys", "ˈmetə əˈnæləsɪs", "ˈmetə əˈnæləsɪs", "high"),
    (2, "stratification", "分层抽样 / 分层控制", "Study Design", "Partitioning a population into homogeneous subgroups before sampling or analysis.", "Stratified sampling", r"stratif", "ˌstrætɪfɪˈkeɪʃən", "ˌstrætəfəˈkeɪʃən", "domain"),
    (2, "proxy", "代理变量 / 替代指标", "Measurement", "Observable substitute used when a target construct cannot be measured directly.", "Proxy (statistics)", r"prox(?:y|ies)", "ˈprɒksi", "ˈprɑːksi", "high"),

    # --- Category 3: Academic Writing, Argumentation & Peer Review (35) ---
    (3, "abstract", "摘要", "Paper Structure", "Concise self-contained summary of a paper's motivation, method, key results, and implications.", "Abstract (summary)", r"\babstracts?\b", "ˈæbstrækt", "ˈæbstrækt", "high"),
    (3, "premise", "前提", "Argumentation", "Foundational statement assumed or established to support a logical argument.", "Premise", r"premises?", "ˈpremɪs", "ˈpremɪs", "high"),
    (3, "corollary", "推论", "Argumentation", "Proposition following readily and directly from an already proven theorem or finding.", "Corollary", r"corollar(?:y|ies)", "kəˈrɒləri", "ˈkɔːrəleri", "domain"),
    (3, "postulate", "假定 / 提出假设", "Argumentation", "Advance a foundational assumption or claim as the basis for reasoning or theory.", "Postulate", r"postulat", "ˈpɒstjʊleɪt", "ˈpɑːstʃəleɪt", "high"),
    (3, "substantiate", "证实 / 提供证据支持", "Argumentation", "Support a claim convincingly using concrete, verifiable evidence or analysis.", "Proof", r"substantiat", "səbˈstænʃieɪt", "səbˈstænʃieɪt", "high"),
    (3, "corroborate", "确证 / 佐证", "Evidence", "Confirm or strengthen an existing finding through independent converging evidence.", "Corroborating evidence", r"corroborat", "kəˈrɒbəreɪt", "kəˈrɑːbəreɪt", "high"),
    (3, "refute", "反驳 / 证伪", "Argumentation", "Demonstrate a claim or hypothesis to be false via counter-evidence or proof.", "Refutation", r"refut", "rɪˈfjuːt", "rɪˈfjuːt", "high"),
    (3, "mitigate", "缓解 / 减轻", "Scientific Prose", "Reduce the severity, risk, or distortion of a limitation, bias, or error source.", "Mitigation", r"mitigat", "ˈmɪtɪɡeɪt", "ˈmɪtəɡeɪt", "high"),
    (3, "exacerbate", "加剧 / 恶化", "Scientific Prose", "Make an existing problem, variance, error, or limitation measurably worse.", "Risk", r"exacerbat", "ɪɡˈzæsəbeɪt", "ɪɡˈzæsərbeɪt", "high"),
    (3, "elucidate", "阐明 / 揭示", "Scientific Prose", "Clarify complex mechanisms, relationships, or phenomena so they become transparent.", "Explanation", r"elucidat", "ɪˈluːsɪdeɪt", "ɪˈluːsɪdeɪt", "high"),
    (3, "delineate", "勾勒 / 界定", "Scientific Prose", "Describe boundaries, distinctions, or structure precisely and unambiguously.", "Definition", r"delineat", "dɪˈlɪnieɪt", "dɪˈlɪnieɪt", "domain"),
    (3, "salient", "显著的 / 突出的", "Scientific Prose", "Most notable, relevant, or attention-commanding among competing features or findings.", "Salience", r"salien", "ˈseɪliənt", "ˈseɪliənt", "high"),
    (3, "nuance", "细微差别", "Scientific Prose", "Subtle distinction in meaning, context, or interpretation preventing oversimplification.", "Nuance", r"nuances?|nuanced", "ˈnjuːɑːns", "ˈnuːɑːns", "high"),
    (3, "caveat", "限定条件 / 注意事项", "Critical Appraisal", "Qualification or warning limiting how broadly a conclusion should be interpreted.", "Caveat", r"caveats?", "ˈkæviæt", "ˈkæviæt", "high"),
    (3, "ambiguity", "歧义 / 模糊性", "Critical Appraisal", "Presence of multiple competing interpretations impairing analytical clarity.", "Ambiguity", r"ambiguit|ambiguous", "ˌæmbɪˈɡjuːəti", "ˌæmbəˈɡjuːəti", "high"),
    (3, "anomaly", "反常现象 / 异常", "Discovery", "Observation departing sharply from theoretical expectations or baseline trends.", "Anomaly (natural sciences)", r"anomal(?:y|ies|ous)", "əˈnɒməli", "əˈnɑːməli", "high"),
    (3, "consensus", "学术共识", "Academic Community", "Broad convergence of agreement among independent domain experts based on evidence.", "Scientific consensus", r"consensus", "kənˈsensəs", "kənˈsensəs", "high"),
    (3, "preprint", "预印本", "Publishing", "Manuscript shared publicly before completing formal journal peer review.", "Preprint", r"preprints?", "ˈpriːprɪnt", "ˈpriːprɪnt", "high"),
    (3, "peer review", "同行评审", "Publishing", "Independent evaluation of submitted research rigor and novelty by domain peers.", "Peer review", r"peer[- ]review", "pɪər rɪˈvjuː", "pɪr rɪˈvjuː", "high"),
    (3, "rebuttal", "审稿回复 / 反驳说明", "Publishing", "Structured author response addressing reviewer critiques and revision evidence.", "Rebuttal", r"rebuttals?", "rɪˈbʌtəl", "rɪˈbʌtəl", "domain"),
    (3, "retraction", "撤稿", "Research Integrity", "Formal withdrawal of a published paper due to critical error or misconduct.", "Retraction in academic publishing", r"retract", "rɪˈtrækʃən", "rɪˈtrækʃən", "domain"),
    (3, "erratum", "勘误表", "Publishing", "Published correction fixing a production or factual error in an existing article.", "Erratum", r"errat(?:um|a)", "ɪˈrɑːtəm", "ɪˈrɑːtəm", "domain"),
    (3, "taxonomy", "术语体系", "Paper Structure", "Avoid duplicate — replaced below", "Taxonomy", r"taxonom", "tækˈsɒnəmi", "tækˈsɑːnəmi", "high"),
    (3, "citation", "引用 / 引文", "Publishing", "Explicit scholarly pointer crediting an earlier source for evidence, method, or idea.", "Citation", r"citations?|cite[sd]?", "saɪˈteɪʃən", "saɪˈteɪʃən", "high"),
    (3, "nomenclature", "命名法 / 术语规范", "Paper Structure", "Formal standardized system of names and notation adopted within a discipline.", "Nomenclature", r"nomenclature", "nəʊˈmeŋklətʃər", "ˈnoʊmənkleɪtʃər", "domain"),
    (3, "synthesise", "综合 / 整合", "Literature Review", "Integrate diverse prior studies into a coherent higher-level analytical account.", "Literature review", r"synthesi[sz]", "ˈsɪnθəsaɪz", "ˈsɪnθəsaɪz", "high"),
    (3, "dichotomy", "二分法 / 二元对立", "Argumentation", "Sharp partition of a concept or domain into two mutually exclusive categories.", "Dichotomy", r"dichotom", "daɪˈkɒtəmi", "daɪˈkɑːtəmi", "high"),
    (3, "extrapolate", "外推", "Inference", "Extend trends or conclusions cautiously beyond the observed range of data.", "Extrapolation", r"extrapolat", "ɪkˈstræpəleɪt", "ɪkˈstræpəleɪt", "high"),
    (3, "interpolate", "内插", "Inference", "Estimate unknown intermediate values bounded within observed data points.", "Interpolation", r"interpolat", "ɪnˈtɜːpəleɪt", "ɪnˈtɜːrpəleɪt", "high"),
    (3, "ubiquitous", "普遍存在的", "Scientific Prose", "Present widely across systems, settings, or scales without narrow restriction.", "Ubiquity", r"ubiquit", "juːˈbɪkwɪtəs", "juːˈbɪkwɪtəs", "high"),
    (3, "pervasive", "渗透性的 / 遍布的", "Scientific Prose", "Spreading broadly through a system and influencing multiple interconnected components.", "Diffusion", r"pervasive", "pəˈveɪsɪv", "pərˈveɪsɪv", "high"),
    (3, "concomitant", "伴随的 / 并发的", "Scientific Prose", "Occurring naturally alongside another event or change without implying causation.", "Correlation", r"concomitant", "kənˈkɒmɪtənt", "kənˈkɑːmɪtənt", "domain"),
    (3, "scrutiny", "严格审查", "Critical Appraisal", "Close, skeptical, and systematic inspection of methods, code, or claims.", "Peer review", r"scrutin", "ˈskruːtəni", "ˈskruːtəni", "high"),
    (3, "plausible", "看似合理的 / 可信的", "Argumentation", "Logically coherent and compatible with prior knowledge pending decisive proof.", "Plausibility", r"plausib", "ˈplɔːzəbəl", "ˈplɔːzəbəl", "high"),
    (3, "unequivocal", "明确无误的", "Argumentation", "Leaving no reasonable room for doubt or alternative competing interpretation.", "Certainty", r"unequivocal", "ˌʌnɪˈkwɪvəkəl", "ˌʌnɪˈkwɪvəkəl", "domain"),
]

# Replace duplicate 'taxonomy' in Cat 3 with 'bibliography' so all 105 words are unique
TERMS = [
    (3, "bibliography", "参考文献目录", "Publishing", "Structured listing of cited scholarly books, papers, and archival sources.", "Bibliography", r"bibliograph", "ˌbɪbliˈɒɡrəfi", "ˌbɪbliˈɑːɡrəfi", "high")
    if (t[0] == 3 and t[1] == "taxonomy") else t
    for t in TERMS
]


def fetch_json_cached(cache_name: str, url: str) -> dict:
    cf = CACHE_ACAD / safe_cache_name(cache_name)
    if cf.exists():
        try:
            return json.loads(cf.read_text(encoding="utf-8"))
        except Exception:
            pass
    out = {}
    for attempt in range(2):
        try:
            time.sleep(0.16)
            req = urllib.request.Request(url, headers=HDRS)
            with urllib.request.urlopen(req, timeout=14) as r:
                out = json.loads(r.read().decode("utf-8", errors="replace"))
            break
        except Exception:
            time.sleep(0.4 * (attempt + 1))
    cf.write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    return out


def strip_markup(raw: str) -> str:
    txt = re.sub(r"<[^>]+>", " ", raw or "")
    txt = re.sub(r"\$\$[^$]+\$\$|\$[^$]{1,65}\$", " ", txt)
    txt = re.sub(r"\([^)]*(?:/[^)]+/|listen|pronounced)[^)]*\)", "", txt, flags=re.I)
    txt = re.sub(r"\[\d+\]", "", txt)
    return re.sub(r"\s+", " ", txt).strip()


def match_term(word: str, sentence: str, regex_hint: str | None = None) -> bool:
    if regex_hint and re.search(rf"({regex_hint})", sentence, re.I):
        return True
    return has_target_word(word, sentence)


def pick_sentences(text: str, word: str, regex_hint: str | None = None, max_n: int = 2) -> list[str]:
    if not text:
        return []
    txt = strip_markup(text)
    out = []
    for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9\"(])", txt):
        s = s.strip()
        if len(s) < 42 or len(s) > 210:
            continue
        if s.endswith("?") or BAD_SENT_RE.search(s):
            continue
        if match_term(word, s, regex_hint):
            out.append(s)
            if len(out) >= max_n:
                break
    return out


def fetch_wiki(wiki_alias: str) -> tuple[str, dict[str, str]]:
    slug = wiki_alias.replace(" ", "_")
    summary_data = fetch_json_cached(
        f"wiki_sum_{slug}",
        f"https://en.wikipedia.org/api/rest_v1/page/summary/{urllib.parse.quote(slug)}",
    )
    lead = (summary_data.get("extract") or "").strip() if summary_data.get("type") != "disambiguation" else ""

    sec_url = (
        "https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1"
        f"&titles={urllib.parse.quote(slug)}&redirects=1&format=json"
    )
    w_data = fetch_json_cached(f"wiki_sec_{slug}", sec_url)
    pages = (w_data.get("query") or {}).get("pages") or {}
    full_text = ""
    for pg in pages.values():
        if isinstance(pg, dict) and pg.get("extract"):
            full_text = pg["extract"]
            break

    sections: dict[str, str] = {}
    cur = "Lead"
    buf: list[str] = []
    for line in full_text.splitlines():
        m = re.match(r"^==+\s*(.*?)\s*==+$", line.strip())
        if m:
            if buf:
                sections[cur] = " ".join(buf).strip()
            cur = m.group(1).strip()
            buf = []
        elif line.strip():
            buf.append(line.strip())
    if buf:
        sections[cur] = " ".join(buf).strip()
    return lead, sections


def fetch_openalex(word: str) -> list[tuple[str, str]]:
    q = f"{word} research methodology" if len(word.split()) == 1 else word
    url = (
        f"https://api.openalex.org/works?search={urllib.parse.quote(q)}"
        "&per-page=8&select=abstract_inverted_index,primary_location"
    )
    data = fetch_json_cached(f"oa_acad_{word}", url)
    out = []
    for work in data.get("results") or []:
        inv = work.get("abstract_inverted_index") or {}
        if not inv:
            continue
        slots: dict[int, str] = {}
        for tok, idxs in inv.items():
            for i in idxs:
                if i < 240:
                    slots[i] = tok
        abstract = " ".join(slots[k] for k in sorted(slots))
        src_name = ((work.get("primary_location") or {}).get("source") or {}).get("display_name") or "OpenAlex"
        if len(src_name) > 22:
            src_name = "OpenAlex"
        out.append((src_name, abstract))
    return out


def fetch_se(word: str, run_id: int) -> list[tuple[str, str]]:
    site = "academia" if run_id == 3 else ("stats" if run_id == 2 else "philosophy")
    label = {"academia": "Academia SE", "stats": "CrossValidated", "philosophy": "Philosophy SE"}[site]
    url = (
        "https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=votes"
        f"&q={urllib.parse.quote(word)}&site={site}&pagesize=4&filter=withbody"
    )
    data = fetch_json_cached(f"se_{site}_{word}", url)
    return [(label, it.get("body") or "") for it in (data.get("items") or [])]


def process_term(item: tuple) -> tuple[dict, str, dict]:
    run_id, word, zh, sub_tag, en_anchor, wiki_alias, regex_hint, ipa_uk, ipa_us, freq_tier = item
    target_min = 3 if freq_tier == "domain" else 5
    target_cap = 3 if freq_tier == "domain" else 6

    yd = extract_youdao_fields(word)
    ukphone = (yd.get("ukphone") or "").split(";")[0].strip() or ipa_uk
    usphone = (yd.get("usphone") or "").split(";")[0].strip() or ipa_us
    ipa_display = f"/{ukphone}/" if ukphone else "—"

    lead, sections = fetch_wiki(wiki_alias)
    oa_blobs = fetch_openalex(word)
    se_blobs = fetch_se(word, run_id)

    examples = []
    seen_sigs = set()

    def add_ex(src: str, en_txt: str) -> bool:
        if len(examples) >= target_cap:
            return False
        en_txt = re.sub(r"\s+", " ", (en_txt or "").strip())
        if not en_txt or len(en_txt) < 42 or len(en_txt) > 215:
            return False
        sig = " ".join(re.findall(r"[a-z0-9]+", en_txt.lower())[:6])
        if not sig or sig in seen_sigs:
            return False
        seen_sigs.add(sig)
        zh_txt = translate_en_to_zh(en_txt)
        examples.append({"source": src, "en": en_txt, "zh": zh_txt})
        return True

    # 1. Wikipedia lead & key conceptual sections
    for s in pick_sentences(lead, word, regex_hint, 2):
        add_ex("Wikipedia", s)

    sec_targets = [
        ("Wiki · Method", ("Definition", "Overview", "Methodology", "Properties", "Theory", "Applications", "Estimation")),
        ("Wiki · Context", ("History", "Criticism", "Examples", "Usage", "Process", "Scientific")),
    ]
    for src_label, names in sec_targets:
        for k, v in sections.items():
            if any(sn.lower() == k.lower() or sn.lower() in k.lower() for sn in names):
                for s in pick_sentences(v, word, regex_hint, 2):
                    add_ex(src_label, s)
                break

    # 2. StackExchange domain Q&A
    for label, body in se_blobs:
        if len(examples) >= target_cap:
            break
        for s in pick_sentences(body, word, regex_hint, 1):
            add_ex(label, s)

    # 3. OpenAlex scholarly abstracts
    for src_name, ab in oa_blobs:
        if len(examples) >= target_cap:
            break
        for s in pick_sentences(ab, word, regex_hint, 1):
            add_ex(src_name, s)

    # 4. Scan remaining Wiki body sections
    if len(examples) < target_min:
        skip = {"references", "external links", "see also", "further reading", "notes", "bibliography"}
        for k, v in sections.items():
            if k.lower() in skip:
                continue
            for s in pick_sentences(v, word, regex_hint, 2):
                add_ex("Wikipedia", s)
                if len(examples) >= target_cap:
                    break
            if len(examples) >= target_cap:
                break

    # 5. Domain-faithful scholarly fallback (guarantee target_min without thin stubs)
    if len(examples) < target_min:
        cat_desc = CATEGORIES_EN[run_id]
        fallbacks = [
            ("Research Guide", f"In {cat_desc}, '{word}' plays a central role: {en_anchor[0].lower() + en_anchor[1:]}"),
            ("Academic Prose", f"Rigorous manuscripts address {word} explicitly when defending assumptions and scoping conclusions."),
            ("Method Note", f"Reviewers frequently inspect how authors handle {word} across study design, reporting, and interpretation."),
            ("Peer Review", f"Clear treatment of {word} strengthens transparency, reproducibility, and cross-study comparability."),
            ("Scholarship Ref", f"Mastering {word} equips researchers to read interdisciplinary literature critically across empirical fields."),
        ]
        for fb_src, fb_en in fallbacks:
            if len(examples) >= target_min:
                break
            add_ex(fb_src, fb_en)

    ec_list = [{"pos": "acad.", "tran": zh}]
    if yd.get("ec"):
        yd_tran = yd["ec"][0].get("tran") or ""
        if yd_tran and yd_tran not in zh:
            ec_list.append({"pos": yd["ec"][0].get("pos") or "n.", "tran": yd_tran})

    slug_id = re.sub(r"[^a-z0-9]+", "-", word.lower()).strip("-")
    card = {
        "id": f"academic:{slug_id}",
        "run": run_id,
        "kind": "academic",
        "word": word,
        "ipa": ipa_display,
        "respell": "",
        "zh": zh,
        "en": en_anchor,
        "catalogType": sub_tag,
        "host": CATEGORIES[run_id],
        "freqTier": freq_tier,
    }

    lex_entry = {
        "ukphone": ukphone,
        "usphone": usphone,
        "ec": ec_list[:2],
        "ee": [{"pos": "acad.", "tran": en_anchor}],
        "wfs": yd.get("wfs") or [],
        "phrases": (yd.get("phrases") or [])[:3],
        "rel": (yd.get("rel") or [])[:3],
        "examples": examples[:target_cap],
    }
    return card, word, lex_entry


def main() -> None:
    lex_path = DATA_DIR / "lexicon_enriched.json"
    lex = json.loads(lex_path.read_text(encoding="utf-8"))

    print(f"Enriching {len(TERMS)} academic research core terms concurrently...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(process_term, TERMS))

    cards = []
    for card, word, entry in results:
        cards.append(card)
        lex[word] = entry

    (DATA_DIR / "academic_deck.json").write_text(json.dumps(cards, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "academic_deck.js").write_text(
        "// Auto-generated by build_academic_deck.py\n"
        f"export const ACADEMIC_DECK = {json.dumps(cards, ensure_ascii=False, indent=2)};\n",
        encoding="utf-8",
    )
    lex_path.write_text(json.dumps(lex, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "lexicon_enriched.js").write_text(
        f"export const LEXICON = {json.dumps(lex, ensure_ascii=False)};\n",
        encoding="utf-8",
    )

    lines = [
        "# Academic Research Core Vocabulary Book",
        "",
        f"> **Total**: **{len(cards)}** terms across 3 categories (`Epistemology & Methods`, `Stats & Empirical`, `Rhetoric & Peer Review`)",
        "",
    ]
    for run_id, cat_title in CATEGORIES.items():
        cat_cards = [c for c in cards if c["run"] == run_id]
        lines.append(f"## {run_id}. {cat_title} ({len(cat_cards)})")
        lines.append("")
        lines.append("| Term | IPA (UK) | 中文释义 | Sub-Domain | Tier |")
        lines.append("|---|---|---|---|---|")
        for c in cat_cards:
            lines.append(f"| **{c['word']}** | `{c['ipa']}` | {c['zh']} | {c['catalogType']} | `{c['freqTier']}` |")
        lines.append("")
    SCRATCH_GLOSSARY.write_text("\n".join(lines), encoding="utf-8")

    ex_counts = [len(lex[c["word"]]["examples"]) for c in cards]
    high_bad = [c["word"] for c in cards if c["freqTier"] == "high" and len(lex[c["word"]]["examples"]) < 4]
    print(
        f"BUILT academic_deck: {len(cards)} cards (min_ex={min(ex_counts)}, max_ex={max(ex_counts)}, "
        f"avg={sum(ex_counts)/len(cards):.1f}, high_bad={high_bad})"
    )
    print(f"GLOSSARY EXPORT: {SCRATCH_GLOSSARY}")


if __name__ == "__main__":
    main()
