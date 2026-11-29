# -*- coding: utf-8 -*-
"""Build the grammar module data from the 2025 HSK syllabus 语法 list.
Output gram_out.js: GRAM (points), GDICT (extra glosses for example tokens), GTAG (RAW sentence index -> point ids)."""
import csv, re, json, collections, sys
import gen
from gen import js, esc
import jieba

LV = {'一级': 1, '二级': 2, '三级': 3, '四级': 4, '五级': 5, '六级': 6, '七-九级': 7, '七—九级': 7}
TERMS = {
'语素':'morphemes','前缀':'prefixes','后缀':'suffixes','类前缀':'prefix-like morphemes','类后缀':'suffix-like morphemes',
'词类':'word classes','名词':'noun','方位名词':'locality nouns','动词':'verb','能愿动词':'modal verbs','离合词':'separable verbs',
'动词重叠':'verb reduplication','形容词':'adjective','形容词重叠':'adjective reduplication','数词':'numeral','量词':'measure word',
'名量词':'nominal measure words','动量词':'verbal measure words','时量词':'time measure words','复合量词':'compound measure words',
'量词重叠':'reduplicated measure words','代词':'pronouns','人称代词':'personal pronouns','指示代词':'demonstratives',
'疑问代词':'question words','数量代词':'quantity pronouns','副词':'adverb','程度副词':'degree adverbs','范围副词':'scope adverbs',
'时间副词':'time adverbs','频率副词':'frequency adverbs','否定副词':'negation adverbs','语气副词':'modal adverbs','关联副词':'linking adverbs',
'情态副词':'manner adverbs','方式副词':'manner adverbs','判断副词':'judgement adverbs','介词':'prepositions','引出对象':'introducing the target',
'引出时间、处所':'time and place','引出方向、路径':'direction and route','引出凭借、依据':'means and basis','引出原因':'cause',
'引出目的、原因':'purpose and cause','引出施事、受事':'agent and patient','表示排除':'exclusion','连词':'conjunctions',
'连接词或短语':'joining words or phrases','连接词或者短语':'joining words or phrases','连接词或词组':'joining words or phrases',
'连接词语或短语':'joining words or phrases','连接分句或句子':'joining clauses','连接分句或者句子':'joining clauses',
'连接词或词组以及分句或句子':'joining words, phrases or clauses','助词':'particles','结构助词':'structural particles',
'动态助词':'aspect particles','语气助词':'modal particles','其他助词':'other particles','叹词':'interjections','短语':'phrases',
'结构类型':'structure types','基本结构类型':'basic structures','其他结构类型':'other structures','功能类型':'functional types',
'名词性短语':'noun phrase','动词性短语':'verb phrase','形容词性短语':'adjective phrase','固定短语':'set phrases','四字格':'four-character expressions',
'其他':'other','其他（话语标记）':'discourse markers','句子成分':'sentence parts','主语':'subject','谓语':'predicate','宾语':'object',
'定语':'attributive','状语':'adverbial','补语':'complements','结果补语':'result complement','趋向补语':'directional complement',
'可能补语':'potential complement','程度补语':'degree complement','状态补语':'state complement','数量补语':'quantity complement',
'动量补语':'frequency complement','句子的类型':'sentence types','句型':'sentence patterns','单句':'simple sentences','句类':'sentence functions',
'陈述句':'statements','疑问句':'questions','祈使句':'imperatives','感叹句':'exclamations','反问句':'rhetorical questions',
'特殊句型':'special sentence patterns','特殊句式':'special sentence patterns','“把”字句':'把 sentences','被动句':'passive sentences',
'“是”字句':'是 sentences','“是……的”句':'是…的 sentences','“有”字句':'有 sentences','比较句':'comparisons','连动句':'serial-verb sentences',
'兼语句':'pivotal sentences','双宾语句':'double-object sentences','存现句':'existential sentences','重动句':'verb-copying sentences',
'双重否定句':'double negation','简单复句':'compound sentences','复句':'compound sentences','并列复句':'coordinate','承接复句':'sequential',
'递进复句':'progressive','选择复句':'alternative','转折复句':'adversative','假设复句':'hypothetical','条件复句':'conditional',
'因果复句':'cause and effect','目的复句':'purpose','让步复句':'concessive','解说复句':'explanatory','紧缩复句':'condensed',
'不用关联词语的复句':'without connectives','多重复句':'multi-level compound sentences','动作的态':'aspect','完成态':'completed',
'进行态':'progressive','持续态':'continuous','经历态':'experiential','变化态':'change of state','特殊表达法':'special expressions',
'数的表示法':'expressing numbers','数的表达法':'expressing numbers','时间表示法':'expressing time','固定格式':'fixed patterns',
'语段（句群）':'discourse','语段':'discourse',
# structural words inside patterns
'数量短语':'quantity phrase','处所词':'place word','处所':'place','人':'person','物':'thing','时间词':'time word','名词性词语':'nominal',
'动词性词语':'verbal','主谓短语':'subject–predicate phrase','联合短语':'coordinate phrase','偏正短语':'modifier–head phrase',
'动宾短语':'verb–object phrase','介宾短语':'prepositional phrase','方位短语':'locality phrase','连谓短语':'serial-verb phrase',
'兼语短语':'pivotal phrase','同位短语':'appositive phrase','动补短语':'verb–complement phrase','“的”字短语':'的 phrase',
'受事主语':'patient subject','简单趋向补语的趋向意义用法':'simple directional complement, directional meaning',
'复合趋向补语的趋向意义用法':'compound directional complement, directional meaning','表使令':'causative',
'表示出现':'appearance','表示消失':'disappearance','表示动作持续的时间':'duration of an action','数量重叠':'quantity reduplication',
'钱数表示法':'money amounts','序数表达法':'ordinals','序数表示法':'ordinals','年、月、日、星期表示法':'dates and weekdays',
'钟点表示法':'clock time','概数表达法':'approximate numbers','概数表示法':'approximate numbers','用':'using','表示概数':'for approximate numbers',
'相邻数词连用表示概数':'two adjacent numerals for an approximate number','小数、分数、百分数、倍数的表示法':'decimals, fractions, percentages and multiples',
'话题转换':'topic shift','承前省略':'ellipsis referring back','蒙后省略':'ellipsis referring forward','省略':'ellipsis','话题':'topic',
'句子':'sentence','分句':'clause','词语':'word','名词、代词或名词性短语作主语':'noun, pronoun or noun phrase as subject',
'名词、代词、数词或数量短语作谓语':'noun, pronoun, numeral or quantity phrase as predicate',
'动词或动词性短语、形容词或形容词性短语作谓语':'verb/verb phrase or adjective/adjective phrase as predicate',
'名词、代词或名词性短语作宾语':'noun, pronoun or noun phrase as object','名词性词语、形容词性短语、数量短语作定语':'nominal, adjective phrase or quantity phrase as attributive',
'副词、形容词作状语':'adverb or adjective as adverbial','表示时间、处所的词语作状语':'time or place word as adverbial',
'名词性短语作谓语':'noun phrase as predicate','动词或动词性短语、主谓短语作定语':'verb phrase or subject–predicate phrase as attributive',
'形容词性':'adjectival','动词性':'verbal','名词性':'nominal','作':'as','主语+':'subject + ','宾语1':'object 1','宾语2':'object 2',
'否定':'negation','肯定':'affirmative','重叠':'reduplication','疑问':'question','感叹':'exclamation','程度':'degree','比较':'comparison',
}

TERMS.update({
'专用名量词':'dedicated measure words','借用名量词':'borrowed measure words','代词或名词性短语作主语':'pronoun or noun phrase as subject',
'数词或数量短语作谓语':'numeral or quantity phrase as predicate','动词或动词性短语':'verb or verb phrase','形容词或形容词性短语作谓语':'adjective (phrase) as predicate',
'代词或名词性短语作宾语':'pronoun or noun phrase as object','数量短语作定语':'quantity phrase as attributive','形容词作状语':'adjective as adverbial',
'表示时间':'time','处所的词语作状语':'place word as adverbial','动词谓语句':'verb-predicate sentences','形容词谓语句':'adjective-predicate sentences',
'名词谓语句':'noun-predicate sentences','正反问句':'A-not-A questions','表示等同或类属':'identity or class','表示领有':'possession',
'用动态助词':'with an aspect particle','用语气助词':'with a modal particle','字短语':'phrase','主谓短语作定语':'subject–predicate phrase as attributive',
'主谓谓语句':'subject–predicate predicate sentences','的祈使句':'imperatives','表示说明或特征':'explanation or characteristic','表示达到':'reaching',
'表示状态的持续':'continuing state','表示动作的持续':'continuing action','动宾式离合词':'verb–object separable verbs','动补式离合词':'verb–complement separable verbs',
'疑问代词的非疑问用法':'non-question uses of question words','形容词或形容词性短语作主语':'adjective (phrase) as subject','主谓短语作主语':'subject–predicate phrase as subject',
'多项定语':'multiple attributives','趋向补语的引申用法':'extended uses of directional complements','表示结果意义':'result meaning',
'表示动作行为的开始':'start of an action','表示动作行为的持续':'continuation of an action','表示动作结束到某个时间点的间隔时间':'time elapsed since an action ended',
'用反问句表示强调':'emphasis with a rhetorical question','其他成分':'other elements','表示动作的伴随':'accompanying action','心理动词':'psychological verbs',
'由疑问代词构成的反问句':'rhetorical questions with question words','时量补语':'duration complement','表爱憎义':'liking or loathing',
'表称谓或认定义':'naming or judging','表致使':'causative','动词短语':'verb phrase','用双重否定表示强调':'emphasis with double negation',
'倍数的表示法':'multiples','用不着':'用不着 (no need to)','多项状语':'multiple adverbials','表示状态意义':'state meaning','表示存在':'existence',
'表示附着':'attachment','前后两个动词性词语具有因果':'two verb phrases in a cause–effect relation','多重并列复句':'multi-level coordinate sentences',
'多重转折复句':'multi-level adversative sentences','多重假设复句':'multi-level hypothetical sentences','多重因果复句':'multi-level cause-and-effect sentences',
'多重递进复句':'multi-level progressive sentences','话题延伸':'topic extension',
})
# words that are too common to tag sentences with on their own
GENERIC = set('的是不有和在我你他她这那个好很多都也了吗呢就要会能来去说看吃大小上下里一二三四五六七八九十百千零两得')
HAN = re.compile(r'[一-鿿]+')

def term_en(z):
    z = re.sub(r'\d+$', '', z.strip())
    return TERMS.get(z, z)

def is_descr(run):
    if run in TERMS: return True
    if run.startswith(('表示', '表', '用')) and len(run) > 2: return True
    return any(k in run for k in TERMS if len(k) >= 2 and k not in ('人', '物', '用', '作'))

GOV = {'面':'side (suffix: 前面, 里面)','边':'side (suffix: 左边, 外边)','们':'plural suffix','第':'ordinal prefix','小':'prefix before a name','老':'prefix before a name or surname',
'子':'noun suffix','头':'noun suffix','儿':'-r suffix','者':'one who / -er','性':'-ness / -ity','化':'-ize / -ification','家':'-ist / specialist','员':'member / -er',
'手':'-er (skilled person)','式':'-style','度':'degree of','率':'rate','感':'sense of','力':'ability','观':'view / outlook','论':'theory','主义':'-ism','非':'non-',
'超':'super-','反':'anti-','无':'-less','可':'-able','准':'quasi-','微':'micro-','多':'multi-','半':'semi-','泛':'pan-','零':'zero-','了':'completed action / change',
'着':'ongoing state','过':'past experience','的':'possessive / attributive','地':'adverbial marker','得':'complement marker','吗':'yes–no question','呢':'question / softener',
'吧':'suggestion / assumption','啊':'exclamation','把':'object marker (disposal)','被':'passive marker','比':'than','是':'to be','有':'to have / there is','在':'at / in progress',
'就':'then / right away / only','才':'only then / not until','又':'again / both … and','再':'again (future)','还':'still / also','都':'all / even','也':'also','越':'the more …',
'一':'once / as soon as','不':'not','没':'not (have)','别':'don\'t','要':'want / will / must','会':'can / will','能':'can','可以':'may / can','给':'to / for',
'对':'towards / to','向':'towards','从':'from','往':'towards','离':'(distance) from','跟':'with','和':'and / with','让':'to let / make','叫':'to make / call','使':'to make',
'为':'for','为了':'in order to','因为':'because','所以':'so','虽然':'although','但是':'but','可是':'but','不过':'however','而且':'moreover','或者':'or','还是':'or (in questions)',
'如果':'if','要是':'if','只要':'as long as','只有':'only if','除了':'apart from','无论':'no matter','不管':'no matter','既':'both … (and)','既然':'since','即使':'even if',
'哪怕':'even if','尽管':'even though','由于':'owing to','因此':'therefore','于是':'thereupon','然后':'then','接着':'next','先':'first','就是':'exactly / even if',
'连':'even','才':'only then','多':'how / many','太':'too','真':'really','更':'even more','最':'most','挺':'quite','有点儿':'a bit (too)','一点儿':'a little','些':'some'}
def gloss_word(w):
    if w in GOV: return GOV[w]
    r = gen.leaf(w, w)
    if not r: return None
    return esc(r[2]).split(',')[0].strip()

def pattern_en(pat):
    """Pattern with structural terms translated and function words glossed in parentheses."""
    pat = re.sub(r'(?<=[\u4e00-\u9fff])\d+', '', pat)
    out = []; i = 0
    for m in HAN.finditer(pat):
        out.append(pat[i:m.start()]); run = m.group(0); i = m.end()
        if run in TERMS: out.append(TERMS[run]); continue
        if is_descr(run):
            # translate longest known sub-terms, keep the rest
            s = run; keys = sorted((k for k in TERMS if k in s), key=len, reverse=True)
            for k in keys: s = s.replace(k, ' ' + TERMS[k] + ' ')
            out.append(re.sub(r'\s+', ' ', s).strip()); continue
        g = gloss_word(run)
        out.append(run + (' (' + g + ')' if g else ''))
    out.append(pat[i:])
    s = ''.join(out).replace('……', ' … ').replace('…', ' … ').replace('+', ' + ').replace('，', ', ')
    return re.sub(r'\s+', ' ', s).strip()

def components(pat):
    """-> list of alternatives; each alternative = ordered list of components, each component = list of options (strings)."""
    p = re.sub(r'(?<=[一-鿿])\d+', '', pat)
    p = p.replace('（', '(').replace('）', ')')
    p = re.sub(r'\(([^)]*)\)', r'\1', p)  # optional parts count as components too
    p = p.replace('—', '').replace('“', '').replace('”', '').replace('：', ':')
    if ':' in p: p = p.split(':', 1)[1]
    alts = p.split('、') if '…' not in p and '+' not in p else [p]
    out = []
    for a in alts:
        comps = []
        for seg in re.split(r'…+|，|\+|,', a):
            seg = seg.strip()
            if not seg: continue
            opts = []
            for o in seg.split('/'):
                runs = HAN.findall(o)
                for r in runs:
                    if r in TERMS or is_descr(r) or r in ('X', 'Y', 'A', 'B'): continue
                    opts.append(r)
            if opts: comps.append(sorted(set(opts), key=opts.index))
        if comps: out.append(comps)
    return out

def match(alts, text, toks):
    """-> the matched options of the first alternative whose components appear in order (1-char ones as whole tokens), else None."""
    tokset = set(toks)
    for comps in alts:
        pos = 0; ok = True; got = []
        for opts in comps:
            best = -1; bo = None
            for o in opts:
                if len(o) == 1 and o not in tokset: continue
                k = text.find(o, pos)
                if k >= 0 and (best < 0 or k < best): best = k + len(o); bo = o
            if best < 0: ok = False; break
            pos = best; got.append(bo)
        if ok: return got
    return None

def main():
    rows = list(csv.DictReader(open('/tmp/hsk30/语法.csv', encoding='utf-8')))
    page = open('/home/claude/hsk-reader.html', encoding='utf-8').read()
    m = re.search(r'const RAW=\[\n(.*?)\n\];', page, re.S)
    RAW = json.loads('[' + m.group(1) + ']')
    words_in_page = set(re.findall(r'(?<=\|)([^|/]+)/', '|' + '|'.join(r[1] for r in RAW)))
    sm = re.search(r'SRAW=\[\n(.*?)\n\];', page, re.S)
    for s in json.loads('[' + sm.group(1) + ']'):
        for sen, en in s[3]: words_in_page |= set(re.findall(r'(?<=\|)([^|/]+)/', '|' + sen))
    points = []; gdict = {}; sib = collections.defaultdict(list)
    for r in rows:
        lv = LV.get(r['级别'].strip(), 7)
        cat = [term_en(x) for x in (r['类别'], r['类别名称'], r['细目']) if x.strip()]
        catz = ' › '.join(x for x in (r['类别'], r['类别名称'], r['细目']) if x.strip())
        pat = r['语法内容'].strip().replace('\n', '；') or r['细目'].strip() or r['类别名称'].strip()
        exs = [e.strip() for e in r['例句'].split('\n') if e.strip()][:2]
        comps = components(pat)
        # tokenised examples; collect glosses for tokens not in the page's vocabulary
        tex = []
        for e in exs:
            toks = [t for t in jieba.lcut(e) if t.strip()]
            for t in toks:
                if HAN.fullmatch(t) and t not in words_in_page and t not in gdict:
                    g = gen.leaf(t, e)
                    if not g:
                        parts = [gen.leaf(c, e) for c in t]
                        if all(parts): g = (t, ''.join(p[1] for p in parts), ', '.join(esc(p[2]).split(',')[0] for p in parts))
                    if g: gdict[t] = g[1] + '/' + esc(g[2])
            tex.append('|'.join(toks))
        flat = [o for comps_ in comps for c in comps_ for o in c]
        pid = int(r['No.'])
        key = (lv, r['类别名称'] or r['类别'], r['细目'])
        sib[key].append((pid, flat))
        points.append({'id': pid, 'lv': lv, 'cat': ' › '.join(cat), 'catz': catz, 'pat': pat, 'en': '' if re.search(r'[A-Z]', pat) else pattern_en(pat), 'ex': tex, 'comps': comps, 'flat': flat, 'mw': '量词' in (r['类别名称'] + r['细目'])})
    # distractors from siblings (same level + category), else same level
    bylv = collections.defaultdict(list)
    for p in points: bylv[p['lv']].extend(p['flat'])
    for p in points:
        key = (p['lv'], (p['catz'].split(' › ') + ['', ''])[1], (p['catz'].split(' › ') + ['', ''])[2])
        pool = [o for pid, fl in sib[key] if pid != p['id'] for o in fl if o not in p['flat']]
        if len(pool) < 3: pool += [o for o in bylv[p['lv']] if o not in p['flat'] and o not in pool]
        seen = []; [seen.append(x) for x in pool if x not in seen]
        p['d'] = seen[:5]
    # tag app sentences
    gtag = {}
    for i, r in enumerate(RAW):
        toks = [x.split('/')[0] for x in r[1].split('|')]
        text = ''.join(toks)
        hits = []
        for p in points:
            if not p['comps']: continue
            # skip points whose every option is a generic single character
            if all(len(o) == 1 and o in GENERIC for o in p['flat']): continue
            if re.search(r'[XYAB]', p['pat']): continue
            got = match(p['comps'], text, toks)
            if got and p['mw']:
                ok = False
                for o in got:
                    k = text.find(o)
                    while k >= 0:
                        if k > 0 and text[k-1] in '一二两三四五六七八九十几这那每半百千万半0123456789': ok = True; break
                        k = text.find(o, k + 1)
                if not ok: got = None
            if got and (len(got) > 1 or any(len(o) >= 2 or o not in GENERIC for o in got)):
                score = 10 * max(len(c) for c in p['comps']) + max(len(o) for o in p['flat']) - abs(p['lv'] - (r[3] if len(r) > 3 else r[0]))
                hits.append((score, p['id']))
        hits.sort(reverse=True)
        if hits: gtag[i] = [h[1] for h in hits[:4]]
    cats = []
    for p in points:
        c = (p['cat'], p['catz'])
        if c not in cats: cats.append(c)
        p['ci'] = cats.index(c)
    rows_js = ',\n'.join('[%d,%d,%d,%s,%s,%s,%s,%s]' % (p['id'], p['lv'], p['ci'], js(p['pat']), js(p['en']), js(p['ex']), js(p['d']), js([o for o in p['flat'] if len(o) <= 4])) for p in points)
    out = 'const GCAT=' + js(cats) + ';\nconst GRAM=[\n' + rows_js + '\n];\nconst GDICT=' + js(gdict) + ';\nconst GTAG=' + js({str(k): v for k, v in gtag.items()}) + ';\n'
    open('/home/claude/content/gram_out.js', 'w', encoding='utf-8').write(out)
    print('points', len(points), 'with components', sum(1 for p in points if p['comps']), 'gdict', len(gdict), 'tagged sentences', len(gtag), 'bytes', len(out.encode()))
    cnt = collections.Counter(pid for v in gtag.values() for pid in v)
    print('most tagged:', [(next(p['pat'] for p in points if p['id'] == k), n) for k, n in cnt.most_common(12)])
    print('untagged points with comps:', sum(1 for p in points if p['comps'] and p['id'] not in cnt))
    for p in points[::40]: print(p['lv'], p['cat'], '|', p['pat'], '=>', p['en'], '| comps', p['comps'], '| d', p['d'][:4])

if __name__ == '__main__': main()
