"""Records every spoken line with neural voices, one voice per person (see js/cast.js).
Run from anywhere:  python tools/voices.py           record what is missing, drop clips nobody says any more
                    python tools/voices.py --dry     only count
                    python tools/voices.py --words   list Hindi words js/hindi.js cannot write in Devanagari yet
Needs: pip install playwright edge-tts, and internet (text goes to Microsoft's speech service once per line).
Output: voices/<person>/<hash>.mp3 and voices/manifest.json, which the game reads."""
import asyncio, json, os, re, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'voices')
ANY = '*'   # any coworker can say it

# --- lines written inline in the code, and who can say them -------------------------------------------
# A dialogue whose speaker label names someone ("PRIYA (on phone)", "CLIENT ...") is theirs. Otherwise the
# file decides; events.js uses each incident's cast. Arrays fed to pick()/rnd() are crowd lines: anyone.
DEFAULT = {'missions.js': ['rahul', 'priya', 'aman', 'meera'], 'game.js': [ANY], 'jobs.js': [ANY], 'mischief.js': [ANY], 'npc.js': [ANY], 'events.js': [ANY]}
OVERRIDE = {'Ruk! Ruk wahi pe': ['deepak'], 'Disciplinary action': ['nehahr'], 'Pakda gaya': ['deepak'], 'Tumhari file mere paas': ['nehahr'],
            'ID card dikhao': ['deepak'], 'Tumhara naam sun raha hoon': ['ashish'], 'Aa gaya evidence wala': ['rahul'], 'Tum naye ho': ['rahul'],
            'Maine Marketo mein': ['rahul'], 'Approval thread? Network': ['meera'], 'Tumhare kaafi contacts': ['meera'], 'CTA mila? Nahi': ['priya'],
            'Total office kalesh': ['narrator']}

def tokens(src):
    """Tiny JS tokenizer: strings (with template prefix), identifiers, punctuation. Skips comments and regexes."""
    out, i, n = [], 0, len(src)
    def string(i):
        q, j, val, expr = src[i], i + 1, [], False
        while j < n:
            c = src[j]
            if c == '\\': val.append(src[j + 1]); j += 2; continue
            if q == '`' and src.startswith('${', j):
                expr = True; depth = 0; j += 2
                while j < n:
                    if src[j] in '\'"`': j = string(j)[0]; continue
                    if src[j] == '{': depth += 1
                    elif src[j] == '}':
                        if depth == 0: break
                        depth -= 1
                    j += 1
                j += 1; val.append('\0'); continue
            if c == q: return j + 1, ''.join(val), expr
            val.append(c); j += 1
        raise ValueError('unterminated string')
    while i < n:
        c = src[i]
        if c.isspace(): i += 1; continue
        if src.startswith('//', i): i = src.find('\n', i); i = n if i < 0 else i; continue
        if src.startswith('/*', i): i = src.find('*/', i) + 2; continue
        if c in '\'"`':
            j, val, expr = string(i); out.append(('tpl' if expr else 'str', val.split('\0')[0] if expr else val)); i = j; continue
        if c == '/' and (not out or out[-1][0] == 'p' and out[-1][1] in '(,=:[!&|?{};+'):
            j = i + 1; cls = False
            while j < n and (src[j] != '/' or cls):
                if src[j] == '\\': j += 1
                elif src[j] == '[': cls = True
                elif src[j] == ']': cls = False
                j += 1
            i = j + 1
            while i < n and src[i].isalpha(): i += 1
            continue
        m = re.match(r'[A-Za-z_$][\w$]*|\d[\d.e]*', src[i:i + 60])
        if m: out.append(('id', m.group())); i += len(m.group()); continue
        out.append(('p', c)); i += 1
    return out

def call_args(t, k):
    """t[k] is '('. Returns list of token slices for the top-level arguments."""
    depth, start, args = 0, k + 1, []
    for j in range(k + 1, len(t)):
        kind, v = t[j]
        if kind != 'p': continue
        if v in '([{': depth += 1
        elif v in ')]}':
            if depth == 0: args.append(t[start:j]); return args
            depth -= 1
        elif v == ',' and depth == 0: args.append(t[start:j]); start = j + 1
    return args

def lits(seg): return [v for kind, v in seg if kind == 'str']

def inline_lines():
    found = []   # dicts: text + (label | speaker | who)
    for f, default in DEFAULT.items():
        t = tokens(open(os.path.join(ROOT, 'js', f), encoding='utf-8').read())
        cast = default
        for k, (kind, v) in enumerate(t):
            nxt = t[k + 1] if k + 1 < len(t) else ('', '')
            if f == 'events.js' and kind == 'id' and v == 'cast' and nxt == ('p', ':'):
                ids = []
                for kind2, v2 in t[k + 3:]:
                    if (kind2, v2) == ('p', ']'): break
                    if kind2 == 'str': ids.append(v2)
                cast = ids or default
            if kind != 'id' or nxt != ('p', '('): 
                if kind == 'id' and v == 'label' and nxt == ('p', ':'):
                    depth = 0
                    for kind2, v2 in t[k + 2:]:
                        if kind2 == 'p' and v2 in '([{': depth += 1
                        elif kind2 == 'p' and v2 in ')]}':
                            if depth == 0: break
                            depth -= 1
                        elif kind2 == 'p' and v2 == ',' and depth == 0: break
                        elif kind2 == 'str': found.append({'text': v2, 'label': True})
                continue
            args = call_args(t, k + 1)
            if v == 'dialogue' and len(args) >= 3:
                sp = [x for x in args[1] if x[0] in ('str', 'tpl')]
                speaker = sp[0][1] if len(sp) == 1 and len(args[1]) == 1 else None
                for s in lits(args[2]): found.append({'text': s, 'speaker': speaker, 'who': cast})
            elif v == 'say' and k > 1 and t[k - 1] == ('p', '.') and t[k - 2] == ('id', 'voice') and len(args) >= 2:
                who = ['narrator'] if args[0] == [('id', 'null')] else cast
                for s in lits(args[1]): found.append({'text': s, 'who': who})
            elif v == 'say' and args:
                for s in lits(args[0]): found.append({'text': s, 'who': cast})
            elif v in ('pick', 'rnd') and args and args[0][:1] == [('p', '[')]:
                for s in lits(args[0]): found.append({'text': s, 'who': [ANY], 'crowd': True})
    for x in found:
        for pre, who in OVERRIDE.items():
            if x['text'].startswith(pre): x['who'] = who; x['speaker'] = None
    return found

# --- resolve every line to clips inside the game's own JS, so keys and spelling match the runtime exactly ----
PAGE = """async inline => {
  const im = p => import('/js/' + p);
  const [{ ROSTER }, { BANTER, ROASTS, BUMPS }, { CHATTER, GOSSIP }, { ITEMS }, { EVENTS }, { CAST, NPC_IDS, profileFor }, VK, { devanagari, unknownWords }] =
    await Promise.all(['data.js', 'banter.js', 'npc.js', 'jobs.js', 'events.js', 'cast.js', 'voicekey.js', 'hindi.js'].map(im));
  const out = new Map(), words = new Map();
  const add = (prof, text) => {
    if (!CAST[prof]) throw new Error('no voice for ' + prof);
    for (const s of VK.sentences(text)) {
      const key = VK.clipKey(prof, s); if (out.has(key)) continue;
      const deva = CAST[prof].script === 'deva', tts = deva ? devanagari(s) : s;
      if (deva) for (const w of unknownWords(s)) words.set(w, (words.get(w) || 0) + 1);
      out.set(key, { key, prof, s, tts, ...CAST[prof] });
    }
  };
  const anyone = text => NPC_IDS.forEach(id => add(id, text));
  const you = label => add('you', VK.spokenLabel(label));
  for (const p of ROSTER) for (const [t, ...rs] of p.lines) { add(p.id, t); for (const [l, r] of rs) { you(l); if (r !== '__shop__') add(p.id, r); } }
  for (const [id, b] of Object.entries(BANTER)) {
    b.bye.forEach(([l, r]) => { you(l); add(id, r); }); add(id, b.ouch);
    b.lines.forEach(([t, ...rs]) => { add(id, t); rs.forEach(([l, r]) => { you(l); add(id, r); }); });
  }
  ROASTS.forEach(([a, ...ans]) => { anyone(a); ans.forEach(you); });
  BUMPS.forEach(anyone); Object.values(CHATTER).flat().forEach(anyone); GOSSIP.flat().forEach(anyone); ITEMS.forEach(i => anyone(i.line));
  for (const d of EVENTS) {
    d.lines?.forEach((l, i) => add(d.cast[i % 2], l)); d.choices?.forEach(c => you(c[0])); if (d.shout) add(d.cast[0], d.shout);
  }
  const people = ROSTER.slice().sort((a, b) => b.name.length - a.name.length);
  const bySpeaker = sp => {
    const up = sp.toUpperCase(); if (/CHECKLIST|BOARD|THREAD|PRINTER/.test(up)) return 'narrator';
    const n = people.find(n => up.startsWith(n.name.toUpperCase() + ' ')); return n ? n.id : profileFor(up);
  };
  for (const x of inline) {
    if (x.label) you(x.text);
    else if (x.speaker) add(bySpeaker(x.speaker), x.text);
    else x.who.flatMap(w => w === '*' ? NPC_IDS : [w]).forEach(p => add(p, x.text));
  }
  return { clips: [...out.values()], words: [...words].sort((a, b) => b[1] - a[1]) };
}"""

def resolve():
    from playwright.sync_api import sync_playwright
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8799'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        with sync_playwright() as pw:
            b = pw.chromium.launch(); pg = b.new_page()
            pg.goto('http://localhost:8799/favicon.ico')
            r = pg.evaluate(PAGE, inline_lines()); b.close(); return r
    finally: srv.terminate()

async def record(todo):
    import edge_tts
    sem, done, failed = asyncio.Semaphore(8), [0], []
    async def one(c):
        path = os.path.join(OUT, c['key'] + '.mp3'); os.makedirs(os.path.dirname(path), exist_ok=True)
        async with sem:
            for attempt in range(8):
                try:
                    tmp = path + '.part'
                    await edge_tts.Communicate(c['tts'], c['voice'], rate=f"{c['rate']:+d}%", pitch=f"{c['pitch']:+d}Hz").save(tmp)
                    if os.path.getsize(tmp) < 800: raise RuntimeError('empty clip')
                    os.replace(tmp, path); break
                except Exception:
                    await asyncio.sleep(1.5 * (attempt + 1))
            else: failed.append(c['key'])
        done[0] += 1
        if done[0] % 100 == 0: print(f'  {done[0]}/{len(todo)}', flush=True)
    await asyncio.gather(*[one(c) for c in todo])
    return failed

def main():
    r = resolve(); clips = r['clips']
    if '--words' in sys.argv:
        for w, n in r['words']: print(n, w)
        return
    if '--sample' in sys.argv:
        import random
        for c in random.sample(clips, 40): print(f"{c['prof']:9} {c['tts']}")
        return
    have = {os.path.relpath(os.path.join(d, f), OUT)[:-4] for d, _, fs in os.walk(OUT) for f in fs if f.endswith('.mp3')}
    want = {c['key'] for c in clips}
    # what each clip was recorded from: a clip is redone when its spelling or voice settings change
    src_path = os.path.join(OUT, 'sources.json')
    try: sources = json.load(open(src_path, encoding='utf-8'))
    except Exception: sources = {}
    sig = lambda c: f"{c['voice']}|{c['pitch']}|{c['rate']}|{c['tts']}"
    todo = [c for c in clips if c['key'] not in have or sources.get(c['key'], sig(c)) != sig(c)]
    stale = have - want
    print(f'{len(clips)} clips for {len({c["prof"] for c in clips})} voices · {len(todo)} to record · {len(stale)} unused · {len(r["words"])} words not in hindi.js')
    if '--dry' in sys.argv: return
    failed = asyncio.run(record(todo)) if todo else []
    for k in stale: os.remove(os.path.join(OUT, k + '.mp3'))
    ok = sorted(want - set(failed))
    sources = {c['key']: sig(c) for c in clips if c['key'] in ok}
    with open(src_path, 'w', encoding='utf-8') as f: json.dump(sources, f, ensure_ascii=False, indent=0, sort_keys=True)
    with open(os.path.join(OUT, 'manifest.json'), 'w') as f: json.dump({'clips': ok}, f, separators=(',', ':'))
    size = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs)
    print(f'manifest: {len(ok)} clips, {size / 1e6:.1f} MB' + (f' · {len(failed)} FAILED, run again' if failed else ''))

if __name__ == '__main__': main()
