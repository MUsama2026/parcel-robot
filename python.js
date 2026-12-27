/* A small Python for the game. It covers the topics of the levels, not all of Python.
   Python.run(code, {robot, start, files, inputs}) returns {trace, error, vars, files}.
   "trace" is the list of things that happened, in order. The game plays it back as animation.

   How Python values are stored here:
   int = number, float = Flt, str = string, bool = boolean, None = null,
   list = Array, tuple = Tuple, set = PySet, dict = PyDict */
const Python = (() => {
  class PyError extends Error {
    /* py: the message real Python gives. help: a friendly sentence for the player */
    constructor(type, py, help, line) { super(py); this.type = type; this.py = py; this.help = help || py; this.line = line; }
  }
  class Flt { constructor(f) { this.f = f; } }
  class Tuple { constructor(items) { this.items = items; } }
  class PyDict {
    constructor(pairs = []) { this.map = new Map(); pairs.forEach(([k, v]) => this.set(k, v)); }
    set(k, v) { const h = hash(k), old = this.map.get(h); this.map.set(h, [old ? old[0] : k, v]); }
    get(k) { return this.map.get(hash(k)); }
    has(k) { return this.map.has(hash(k)); }
    del(k) { return this.map.delete(hash(k)); }
    pairs() { return [...this.map.values()]; }
    get size() { return this.map.size; }
  }
  class PySet {
    constructor(items = []) { this.map = new Map(); items.forEach(x => this.add(x)); }
    add(x) { const h = hash(x); if (!this.map.has(h)) this.map.set(h, x); }
    has(x) { return this.map.has(hash(x)); }
    del(x) { return this.map.delete(hash(x)); }
    list() { const a = [...this.map.values()]; return a.every(isNum) ? a.sort((x, y) => n(x) - n(y)) : a; }
    get size() { return this.map.size; }
  }
  class Range { constructor(a, b, s) { this.a = a; this.b = b; this.s = s; } get size() { return Math.max(0, Math.ceil((this.b - this.a) / this.s)); } }
  class View { constructor(kind, items) { this.kind = kind; this.items = items; } }
  class Func { constructor(name, call) { this.name = name; this.call = call; } }
  class Module { constructor(name, items) { this.name = name; this.items = items; } }
  class TypeObj { constructor(name, call) { this.name = name; this.call = call; } }
  class ExcType { constructor(name) { this.name = name; } }
  class PyFile { constructor(path, mode) { this.path = path; this.mode = mode; this.pos = 0; this.closed = false; } }
  class Rows { constructor(rows) { this.rows = rows; } }
  class Writer { constructor(file) { this.file = file; } }

  const MAX_STEPS = 400, MAX_DEPTH = 40;
  const KEYWORDS = ['for','in','if','elif','else','while','break','continue','pass','and','or','not','True','False','None','def','return','global','try','except','finally','with','as','import','from','raise','del','is'];
  const LATER = ['class','lambda','yield','match','async','await','nonlocal','assert'];
  const PARENTS = { IndexError: 'LookupError', KeyError: 'LookupError', LookupError: 'Exception', ZeroDivisionError: 'ArithmeticError', ArithmeticError: 'Exception', ValueError: 'Exception', TypeError: 'Exception', AttributeError: 'Exception', NameError: 'Exception', UnboundLocalError: 'NameError', OSError: 'Exception', FileNotFoundError: 'OSError', UnsupportedOperation: 'OSError', ImportError: 'Exception', ModuleNotFoundError: 'ImportError', RuntimeError: 'Exception', RecursionError: 'RuntimeError', Exception: null };
  const isA = (type, wanted) => { for (let t = type; t; t = PARENTS[t]) if (t === wanted) return true; return type === 'UnsupportedOperation' && wanted === 'ValueError'; };
  const later = (what, line) => new PyError('NotHere', what, `${what} is real Python, but it is not part of this game.`, line);

  /* ---------- Helpers for values ---------- */
  const isNum = v => typeof v === 'number' || typeof v === 'boolean' || v instanceof Flt;
  const isInt = v => typeof v === 'number' || typeof v === 'boolean';
  const n = v => v instanceof Flt ? v.f : Number(v);
  function hash(v) {
    if (typeof v === 'string') return 's' + v;
    if (isNum(v)) return 'n' + n(v);
    if (v === null) return 'None';
    if (v instanceof Tuple) return 't(' + v.items.map(hash).map(h => h.length + ':' + h).join() + ')';
    if (Array.isArray(v) || v instanceof PyDict || v instanceof PySet)
      throw new PyError('TypeError', `unhashable type: '${typeName(v)}'`, `A ${typeName(v)} can change, so it cannot be a dictionary key or a set item.`);
    return 'o' + idOf(v);
  }
  const ids = new WeakMap(); let lastId = 0;
  const idOf = o => { if (!ids.has(o)) ids.set(o, ++lastId); return ids.get(o); };
  function typeName(v) {
    if (v === null) return 'NoneType';
    if (typeof v === 'boolean') return 'bool';
    if (typeof v === 'number') return 'int';
    if (typeof v === 'string') return 'str';
    if (Array.isArray(v)) return 'list';
    if (v instanceof Flt) return 'float';
    if (v instanceof Tuple) return 'tuple';
    if (v instanceof PyDict) return 'dict';
    if (v instanceof PySet) return 'set';
    if (v instanceof Range) return 'range';
    if (v instanceof View) return v.kind;
    if (v instanceof Module) return 'module';
    if (v instanceof TypeObj || v instanceof ExcType) return 'type';
    if (v instanceof PyFile) return 'file';
    if (v instanceof Rows) return 'csv reader';
    if (v instanceof Writer) return 'csv writer';
    if (v instanceof PyError) return v.type;
    return 'function';
  }
  function floatText(f) {
    if (Number.isInteger(f) && Math.abs(f) < 1e16) return (Object.is(f, -0) ? '-0' : String(f)) + '.0';
    if (!Number.isFinite(f)) return f > 0 ? 'inf' : f < 0 ? '-inf' : 'nan';
    const a = Math.abs(f);
    if (a >= 1e16 || a < 1e-4) return f.toExponential().replace(/e([+-])(\d)$/, 'e$10$2');
    return String(f);
  }
  function repr(v) {
    if (v === null) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    if (typeof v === 'number') return String(v);
    if (typeof v === 'string') {
      const s = v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replace(/\r/g, '\\r');
      return s.includes("'") && !s.includes('"') ? `"${s}"` : `'${s.replace(/'/g, "\\'")}'`;
    }
    if (Array.isArray(v)) return '[' + v.map(repr).join(', ') + ']';
    if (v instanceof Flt) return floatText(v.f);
    if (v instanceof Tuple) return '(' + v.items.map(repr).join(', ') + (v.items.length === 1 ? ',)' : ')');
    if (v instanceof PyDict) return '{' + v.pairs().map(([k, x]) => repr(k) + ': ' + repr(x)).join(', ') + '}';
    if (v instanceof PySet) return v.size ? '{' + v.list().map(repr).join(', ') + '}' : 'set()';
    if (v instanceof Range) return `range(${v.a}, ${v.b}${v.s === 1 ? '' : ', ' + v.s})`;
    if (v instanceof View) return `${v.kind}([${v.items.map(repr).join(', ')}])`;
    if (v instanceof TypeObj || v instanceof ExcType) return `<class '${v.name}'>`;
    if (v instanceof PyError) return `${v.type}(${repr(v.py)})`;
    if (v instanceof Module) return `<module '${v.name}'>`;
    return `<${typeName(v)}${v.name ? ' ' + v.name : ''}>`;
  }
  const str = v => typeof v === 'string' ? v : v instanceof PyError ? v.py : repr(v);
  function same(a, b) {
    if (isNum(a) && isNum(b)) return n(a) === n(b);
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
    if (a instanceof Tuple && b instanceof Tuple) return same(a.items, b.items);
    if (a instanceof PySet && b instanceof PySet) return a.size === b.size && a.list().every(x => b.has(x));
    if (a instanceof PyDict && b instanceof PyDict) return a.size === b.size && a.pairs().every(([k, x]) => b.has(k) && same(x, b.get(k)[1]));
    if (a instanceof Range && b instanceof Range) return a.a === b.a && a.b === b.b && a.s === b.s;
    return a === b;
  }
  const truthy = v => v === null ? false : isNum(v) ? n(v) !== 0 : typeof v === 'string' || Array.isArray(v) ? v.length > 0
    : v instanceof Tuple || v instanceof View ? v.items.length > 0 : v instanceof PyDict || v instanceof PySet || v instanceof Range ? v.size > 0 : true;

  /* ---------- 1. Text into tokens ---------- */
  const ESC = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"', '0': '\0' };
  const unescape = s => s.replace(/\\(.)/g, (m, c) => c in ESC ? ESC[c] : m);
  function tokens(text, line) {
    const out = [];
    const re = /\s*(?:(#.*)|(0[xX][\da-fA-F]+|0[bB][01]+|0[oO][0-7]+|(?:\d[\d_]*\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)(?![A-Za-z_\d.])|([fF]?)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|([A-Za-z_]\w*)|(\*\*=|\/\/=|:=|\+=|-=|\*=|\/=|%=|==|!=|<=|>=|\/\/|\*\*|->|[-+*%\/<>=()\[\]{}:,.|&;]))/y;
    let at = 0;
    while (text.slice(at).trim()) {
      re.lastIndex = at;
      const m = re.exec(text);
      if (!m) {
        const bad = text.slice(at).trim()[0];
        if (bad === '"' || bad === "'") throw new PyError('SyntaxError', 'unterminated string literal', 'This text has no closing quote mark.', line);
        throw new PyError('SyntaxError', 'invalid syntax', `The robot cannot read "${text.slice(at).trim().slice(0, 8)}" here.`, line);
      }
      at = re.lastIndex;
      if (m[1]) break;
      if (m[2]) {
        const raw = m[2].replace(/_/g, '');
        if (/^0[xbo]/i.test(raw)) out.push({ k: 'num', v: Number(raw), s: m[2] });
        else if (/[.eE]/.test(raw)) out.push({ k: 'num', v: new Flt(Number(raw)), s: m[2] });
        else if (/^0\d*[1-9]/.test(raw)) throw new PyError('SyntaxError', 'leading zeros are not permitted', 'A whole number cannot start with 0.', line);
        else out.push({ k: 'num', v: Number(raw), s: m[2] });
      } else if (m[4]) out.push({ k: m[3] ? 'fstr' : 'str', v: m[4].slice(1, -1), s: m[3] + m[4] });
      else if (m[5]) {
        if (LATER.includes(m[5])) throw later(`"${m[5]}"`, line);
        out.push({ k: KEYWORDS.includes(m[5]) ? 'key' : 'name', v: m[5], s: m[5] });
      } else {
        if (m[6] === ';') throw later('A semicolon', line);
        out.push({ k: 'op', v: m[6], s: m[6] });
      }
    }
    return out;
  }

  /* ---------- 2. Tokens into a program tree ---------- */
  function parse(code) {
    const lines = [];
    let open = 0;
    code.split('\n').forEach((raw, i) => {
      if (!open && (!raw.trim() || raw.trim().startsWith('#'))) return;
      const lead = raw.match(/^[ \t]*/)[0], t = tokens(raw, i + 1);
      if (!open) {
        if (lead.includes('\t')) throw new PyError('TabError', 'inconsistent use of tabs and spaces', 'Use spaces, not tabs, at the start of a line.', i + 1);
        lines.push({ n: i + 1, indent: lead.length, t });
      } else lines.at(-1).t.push(...t);
      t.forEach(x => { if (x.k === 'op') { if ('([{'.includes(x.v)) open++; if (')]}'.includes(x.v)) open = Math.max(0, open - 1); } });
    });
    if (open) throw new PyError('SyntaxError', 'bracket was never closed', 'A bracket is not closed.', lines.at(-1).n);
    let i = 0;

    const syntax = (line, help) => new PyError('SyntaxError', 'invalid syntax', help, line);
    const indentError = (line, help) => new PyError('IndentationError', 'unexpected indent', help, line);
    function block(indent) {
      const body = [];
      while (i < lines.length) {
        const l = lines[i];
        if (l.indent < indent) break;
        if (l.indent > indent) throw indentError(l.n, 'This line starts too far to the right.');
        body.push(statement(l));
      }
      return body;
    }
    function reader(t, line, indent) {
      let p = 0;
      const r = {
        line, indent,
        tok: (o = 0) => t[p + o],
        peek: (v, o = 0) => t[p + o] && (t[p + o].k === 'op' || t[p + o].k === 'key') && t[p + o].v === v,
        next: () => t[p++],
        done: () => p >= t.length,
        take: v => (r.peek(v) ? (p++, true) : false),
        need: (v, why) => { if (!r.take(v)) throw syntax(line, why || `The robot expected "${v}" here.`); },
        name: why => { const x = t[p++]; if (!x || x.k !== 'name') throw syntax(line, why || 'The robot expected a name here.'); return x.v; },
        end: () => { if (!r.done()) throw syntax(line, `The robot did not expect ${t[p].s} here.`); }
      };
      return r;
    }
    const isKey = (l, ...words) => l && l.t[0].k === 'key' && words.includes(l.t[0].v);
    function suite(r, head) {
      if (r.peek('=')) throw syntax(r.line, 'To compare two values, use == (two signs). One = stores a value.');
      r.need(':', `A line with "${head}" must end with a colon (:).`);
      if (!r.done()) { const s = simple(r); r.end(); return [s]; }
      const next = lines[i];
      if (!next || next.indent <= r.indent) throw indentError(next ? next.n : r.line, `The line after "${head}" must start further to the right.`);
      const body = block(next.indent);
      if (i < lines.length && lines[i].indent > r.indent) throw indentError(lines[i].n, 'This line does not match the lines above it.');
      return body;
    }
    function part(indent, word) {
      const l = lines[i];
      if (!isKey(l, word) || l.indent !== indent) return null;
      i++;
      const r = reader(l.t, l.n, l.indent); r.next();
      return { line: l.n, body: suite(r, word) };
    }
    function ifRest(l) {
      const r = reader(l.t, l.n, l.indent), word = r.next().v;
      if (r.peek(':')) throw syntax(l.n, `"${word}" needs a question, for example: ${word} weight > 5:`);
      const test = expr(r), body = suite(r, word), x = lines[i];
      if (isKey(x, 'elif') && x.indent === l.indent) { i++; return { k: 'if', n: l.n, test, body, other: { line: x.n, body: [ifRest(x)], elif: true } }; }
      return { k: 'if', n: l.n, test, body, other: part(l.indent, 'else') };
    }
    function statement(l) {
      i++;
      const r = reader(l.t, l.n, l.indent), word = l.t[0].k === 'key' ? l.t[0].v : '';
      switch (word) {
        case 'if': return ifRest(l);
        case 'for': {
          r.next();
          const target = targets(r);
          r.need('in', 'A for loop needs the word "in": for parcel in parcels:');
          const list = exprs(r), body = suite(r, 'for');
          return { k: 'for', n: l.n, target, list, body, other: part(l.indent, 'else') };
        }
        case 'while': {
          r.next();
          const test = expr(r), body = suite(r, 'while');
          return { k: 'while', n: l.n, test, body, other: part(l.indent, 'else') };
        }
        case 'def': {
          r.next();
          const name = r.name('A function needs a name after "def".');
          r.need('(', 'After the function name, the robot needs round brackets ( ).');
          const params = []; let sawDefault = false;
          while (!r.take(')')) {
            const star = r.take('**') ? 2 : r.take('*') ? 1 : 0, p = { name: r.name('A parameter must be a simple name.'), star };
            if (r.take('=')) { p.def = expr(r); sawDefault = true; }
            else if (sawDefault && !star && !params.some(x => x.star)) throw syntax(l.n, 'Parameters with a default value must come last.');
            if (params.some(x => x.name === p.name)) throw syntax(l.n, `The parameter "${p.name}" appears twice.`);
            params.push(p);
            if (!r.peek(')')) r.need(',', 'A comma is missing between the parameters.');
          }
          const body = suite(r, 'def'), names = new Set(params.map(p => p.name)), globals = new Set();
          collect(body, names, globals);
          return { k: 'def', n: l.n, name, params, body, locals: names, globals };
        }
        case 'try': {
          r.next();
          const body = suite(r, 'try'), catches = [];
          while (isKey(lines[i], 'except') && lines[i].indent === l.indent) {
            const c = lines[i++], cr = reader(c.t, c.n, c.indent); cr.next();
            const type = cr.peek(':') ? null : expr(cr), as = cr.take('as') ? cr.name() : null;
            catches.push({ line: c.n, type, as, body: suite(cr, 'except') });
          }
          const other = catches.length ? part(l.indent, 'else') : null, last = part(l.indent, 'finally');
          if (!catches.length && !last) throw syntax(l.n, '"try" needs an "except" part below it.');
          return { k: 'try', n: l.n, body, catches, other, last };
        }
        case 'with': {
          r.next();
          const value = expr(r), as = r.take('as') ? r.name() : null;
          return { k: 'with', n: l.n, value, as, body: suite(r, 'with') };
        }
        case 'else': case 'elif': case 'except': case 'finally':
          throw syntax(l.n, `This "${word}" does not belong to anything. Check the lines above it.`);
      }
      const s = simple(r);
      r.end();
      return s;
    }
    function targets(r) {
      const first = target(trail(r), r);
      if (!r.peek(',')) return first;
      const all = [first];
      while (r.take(',')) { if (r.peek('=') || r.peek('in')) break; all.push(target(trail(r), r)); }
      return { k: 'many', items: all };
    }
    function target(e, r) {
      if (e.k === 'name' || e.k === 'index' || e.k === 'slice') return e;
      if (e.k === 'tuple' || e.k === 'list') return { k: 'many', items: e.items.map(x => target(x, r)) };
      throw syntax(r.line, 'The left side of = must be a variable name.');
    }
    function simple(r) {
      const line = r.line, t = r.tok();
      if (t.k === 'key') {
        switch (t.v) {
          case 'break': case 'continue': case 'pass': r.next(); return { k: t.v, n: line };
          case 'return': r.next(); return { k: 'return', n: line, value: r.done() ? null : exprs(r) };
          case 'global': { r.next(); const names = [r.name()]; while (r.take(',')) names.push(r.name()); return { k: 'global', n: line, names }; }
          case 'del': r.next(); return { k: 'del', n: line, target: target(trail(r), r) };
          case 'raise': r.next(); return { k: 'raise', n: line, value: r.done() ? null : expr(r) };
          case 'import': {
            r.next(); const items = [];
            do { const name = r.name(); items.push({ name, as: r.take('as') ? r.name() : name }); } while (r.take(','));
            return { k: 'import', n: line, items };
          }
          case 'from': {
            r.next(); const module = r.name(); r.need('import'); const items = [];
            if (r.take('*')) throw later('"import *"', line);
            do { const name = r.name(); items.push({ name, as: r.take('as') ? r.name() : name }); } while (r.take(','));
            return { k: 'import', n: line, module, items };
          }
          case 'for': case 'if': case 'while': case 'def': case 'try': case 'with': throw syntax(line, `"${t.v}" must start on its own line.`);
        }
      }
      const left = exprs(r);
      if (r.peek('=')) {
        const all = [target(left, r)]; let value;
        while (r.take('=')) { value = exprs(r); if (r.peek('=')) all.push(target(value, r)); }
        return { k: 'set', n: line, all, value };
      }
      for (const op of ['+=', '-=', '*=', '/=', '//=', '%=', '**='])
        if (r.take(op)) {
          if (left.k !== 'name' && left.k !== 'index') throw syntax(line, 'The left side must be a variable name.');
          return { k: 'aug', n: line, target: left, op: op.slice(0, -1), value: exprs(r) };
        }
      return { k: 'expr', n: line, value: left };
    }

    /* expressions, from weakest to strongest */
    function exprs(r) {
      const first = expr(r);
      if (!r.peek(',')) return first;
      const items = [first];
      while (r.take(',')) { if (r.done() || r.peek('=') || r.peek(':')) break; items.push(expr(r)); }
      return { k: 'tuple', items };
    }
    function expr(r) {
      if (r.tok()?.k === 'name' && r.peek(':=', 1)) { const name = r.next().v; r.next(); return { k: 'walrus', name, value: expr(r) }; }
      const a = or(r);
      if (!r.take('if')) return a;
      const test = or(r); r.need('else', 'This short if also needs an "else".');
      return { k: 'choose', a, test, b: expr(r) };
    }
    function or(r) { let a = and(r); while (r.take('or')) a = { k: 'or', a, b: and(r) }; return a; }
    function and(r) { let a = not(r); while (r.take('and')) a = { k: 'and', a, b: not(r) }; return a; }
    function not(r) { return r.take('not') ? { k: 'not', a: not(r) } : compare(r); }
    function compare(r) {
      const first = setOr(r), rest = [];
      for (;;) {
        const t = r.tok();
        if (t && t.k === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(t.v)) { r.next(); rest.push([t.v, setOr(r)]); }
        else if (r.take('in')) rest.push(['in', setOr(r)]);
        else if (r.peek('not') && r.peek('in', 1)) { r.next(); r.next(); rest.push(['not in', setOr(r)]); }
        else if (r.take('is')) rest.push([r.take('not') ? 'is not' : 'is', setOr(r)]);
        else break;
      }
      return rest.length ? { k: 'compare', first, rest } : first;
    }
    function binary(r, ops, deeper) {
      let a = deeper(r);
      for (let t; (t = r.tok()) && t.k === 'op' && ops.includes(t.v);) { r.next(); a = { k: 'math', op: t.v, a, b: deeper(r) }; }
      return a;
    }
    const setOr = r => binary(r, ['|'], setAnd), setAnd = r => binary(r, ['&'], sum);
    function sum(r) { return binary(r, ['+', '-'], product); }
    function product(r) { return binary(r, ['*', '//', '%', '/'], unary); }
    function unary(r) { return r.take('-') ? { k: 'neg', a: unary(r) } : r.take('+') ? { k: 'pos', a: unary(r) } : power(r); }
    function power(r) { const a = trail(r); return r.take('**') ? { k: 'math', op: '**', a, b: unary(r) } : a; }
    function trail(r) {
      let a = atom(r);
      for (;;) {
        if (r.take('(')) a = { k: 'call', f: a, args: callArgs(r) };
        else if (r.take('.')) { const t = r.next(); if (!t || t.k !== 'name') throw syntax(r.line, 'After the dot, the robot needs a name.'); a = { k: 'attr', a, name: t.v }; }
        else if (r.take('[')) {
          if (r.peek(']')) throw syntax(r.line, 'The square brackets are empty.');
          const parts = [null]; let colon = false;
          while (!r.peek(']')) {
            if (r.take(':')) { colon = true; parts.push(null); if (parts.length > 3) throw syntax(r.line, 'A slice has at most three parts.'); }
            else { if (parts.at(-1)) throw syntax(r.line, 'A square bracket is not closed.'); parts[parts.length - 1] = exprs(r); }
            if (r.done()) throw syntax(r.line, 'A square bracket is not closed.');
          }
          r.need(']');
          a = colon ? { k: 'slice', a, parts } : { k: 'index', a, at: parts[0] };
        } else return a;
      }
    }
    function callArgs(r) {
      const out = []; let named = false;
      while (!r.take(')')) {
        if (r.done()) throw syntax(r.line, 'A bracket is not closed.');
        if (r.take('**')) { out.push({ star: 2, v: expr(r) }); named = true; }
        else if (r.take('*')) out.push({ star: 1, v: expr(r) });
        else {
          const v = expr(r);
          if (r.take('=')) {
            if (v.k !== 'name') throw syntax(r.line, 'The left side of = must be the name of a parameter.');
            out.push({ name: v.v, v: expr(r) }); named = true;
          } else {
            if (named) throw syntax(r.line, 'Values without a name must come before values with a name.');
            if (r.peek('for')) throw later('This short loop', r.line);
            out.push({ v });
          }
        }
        if (!r.peek(')')) r.need(',', 'A bracket is not closed, or a comma is missing.');
      }
      return out;
    }
    function items(r, close) {
      const out = [];
      while (!r.take(close)) {
        out.push(expr(r));
        if (r.peek('for')) throw later('A list comprehension', r.line);
        if (r.take(close)) break;
        r.need(',', 'A bracket is not closed, or a comma is missing.');
      }
      return out;
    }
    function atom(r) {
      const t = r.next();
      if (!t) throw syntax(r.line, 'This line is not finished.');
      if (t.k === 'num') return { k: 'value', v: t.v };
      if (t.k === 'str' || t.k === 'fstr') {
        const parts = [t];
        while (r.tok() && (r.tok().k === 'str' || r.tok().k === 'fstr')) parts.push(r.next());
        if (parts.every(x => x.k === 'str')) return { k: 'value', v: parts.map(x => unescape(x.v)).join('') };
        return { k: 'fstr', parts: parts.flatMap(x => x.k === 'str' ? [unescape(x.v)] : fparts(x.v, r.line)) };
      }
      if (t.k === 'name') return { k: 'name', v: t.v };
      if (t.v === 'True') return { k: 'value', v: true };
      if (t.v === 'False') return { k: 'value', v: false };
      if (t.v === 'None') return { k: 'value', v: null };
      if (t.v === '(') {
        if (r.take(')')) return { k: 'tuple', items: [] };
        const a = expr(r);
        if (r.peek('for')) throw later('This short loop', r.line);
        if (r.take(')')) return a.k === 'tuple' ? a : { ...a, inBrackets: true };
        const all = [a];
        while (r.take(',')) { if (r.peek(')')) break; all.push(expr(r)); }
        r.need(')', 'A bracket is not closed.');
        return { k: 'tuple', items: all };
      }
      if (t.v === '[') return { k: 'list', items: items(r, ']') };
      if (t.v === '{') {
        if (r.take('}')) return { k: 'dict', pairs: [] };
        const a = expr(r);
        if (r.take(':')) {
          const pairs = [[a, expr(r)]];
          if (r.peek('for')) throw later('A dictionary comprehension', r.line);
          while (r.take(',')) { if (r.peek('}')) break; const k = expr(r); r.need(':', 'Each dictionary key needs a colon and a value.'); pairs.push([k, expr(r)]); }
          r.need('}', 'A curly bracket is not closed.');
          return { k: 'dict', pairs };
        }
        if (r.take('}')) return { k: 'set', items: [a] };
        r.need(',', 'A curly bracket is not closed, or a comma is missing.');
        return { k: 'set', items: [a, ...items(r, '}')] };
      }
      throw syntax(r.line, `The robot did not expect ${t.s} here.`);
    }
    function fparts(s, line) {
      const out = []; let text = '';
      for (let p = 0; p < s.length; p++) {
        const c = s[p];
        if ((c === '{' || c === '}') && s[p + 1] === c) { text += c; p++; continue; }
        if (c === '}') throw syntax(line, 'A curly bracket } in the f-string has no partner.');
        if (c !== '{') { text += c === '\\' ? c + s[++p] : c; continue; }
        let depth = 1, q = p + 1, colon = -1;
        for (; q < s.length && depth; q++) {
          if ('{[('.includes(s[q])) depth++;
          else if ('}])'.includes(s[q])) depth--;
          else if (s[q] === ':' && depth === 1 && colon < 0) colon = q;
        }
        if (depth) throw syntax(line, 'A curly bracket in the f-string is not closed.');
        const inner = s.slice(p + 1, colon < 0 ? q - 1 : colon);
        if (/(![rsa]|[^=!<>]=)\s*$/.test(inner)) throw later('This f-string format', line);
        if (!inner.trim()) throw syntax(line, 'The curly brackets in the f-string are empty.');
        const r = reader(tokens(inner, line), line, 0), e = exprs(r);
        r.end();
        if (text) { out.push(unescape(text)); text = ''; }
        out.push({ e, spec: colon < 0 ? '' : s.slice(colon + 1, q - 1) });
        p = q - 1;
      }
      if (text) out.push(unescape(text));
      return out;
    }

    if (!lines.length) return [];
    if (lines[0].indent) throw indentError(lines[0].n, 'The first line must start at the left edge.');
    const tree = block(0);
    check(tree, false, false);
    return tree;
  }
  /* names that a function body stores are local names */
  function collect(body, names, globals) {
    const target = t => { if (t.k === 'name') names.add(t.v); if (t.k === 'many') t.items.forEach(target); };
    const look = e => { if (!e || typeof e !== 'object') return; if (e.k === 'walrus') names.add(e.name); Object.values(e).forEach(x => Array.isArray(x) ? x.forEach(look) : look(x)); };
    for (const s of body) {
      if (s.k === 'global') s.names.forEach(x => globals.add(x));
      if (s.k === 'set') s.all.forEach(target);
      if (s.k === 'aug' || s.k === 'for' || s.k === 'del') target(s.target);
      if (s.k === 'def') { names.add(s.name); continue; }
      if (s.k === 'with' && s.as) names.add(s.as);
      if (s.k === 'import') s.items.forEach(x => names.add(x.as));
      look(s.test); look(s.value);
      if (s.body) collect(s.body, names, globals);
      if (s.other) collect(s.other.body, names, globals);
      if (s.last) collect(s.last.body, names, globals);
      (s.catches || []).forEach(c => { if (c.as) names.add(c.as); collect(c.body, names, globals); });
    }
    globals.forEach(g => names.delete(g));
  }
  function check(body, inLoop, inDef) {
    for (const s of body) {
      const bad = help => { throw new PyError('SyntaxError', 'invalid syntax', help, s.n); };
      if ((s.k === 'break' || s.k === 'continue') && !inLoop) bad(`"${s.k}" only works inside a loop.`);
      if (s.k === 'return' && !inDef) bad('"return" only works inside a function.');
      if (s.k === 'def') { check(s.body, false, true); continue; }
      if (s.body) check(s.body, inLoop || s.k === 'for' || s.k === 'while', inDef);
      if (s.other) check(s.other.body, inLoop, inDef);
      if (s.last) check(s.last.body, inLoop, inDef);
      (s.catches || []).forEach(c => check(c.body, inLoop, inDef));
    }
  }

  /* ---------- Text formatting ---------- */
  function roundEven(x) { const f = Math.floor(x), d = x - f; return d > .5 || (d === .5 && f % 2) ? f + 1 : f; }
  function format(v, spec, fail) {
    if (!spec) return str(v);
    const m = /^(?:(.)?([<>^=]))?([+ -])?(0)?(\d+)?(,)?(?:\.(\d+))?([sdfe%xb])?$/.exec(spec);
    if (!m) fail('ValueError', 'Invalid format specifier', `The robot cannot read the format "${spec}".`);
    let [, fill, align, sign, zero, width, comma, prec, type] = m, s;
    if (isNum(v) && typeof v !== 'boolean' && type !== 's') {
      if (type === 'd' && v instanceof Flt) fail('ValueError', "Unknown format code 'd' for object of type 'float'", 'The format d needs a whole number.');
      const x = n(v), a = Math.abs(x);
      if (type === 'f' || type === '%') s = (type === '%' ? a * 100 : a).toFixed(prec ?? 6) + (type === '%' ? '%' : '');
      else if (type === 'x' || type === 'b') s = a.toString(type === 'x' ? 16 : 2);
      else if (type === 'e' || prec !== undefined) throw later(`The format "${spec}"`);
      else s = v instanceof Flt ? floatText(a) : String(a);
      if (comma) s = s.replace(/^\d+/, d => d.replace(/\B(?=(\d{3})+$)/g, ','));
      const lead = x < 0 ? '-' : sign === '+' ? '+' : sign === ' ' ? ' ' : '';
      if (zero && !align) return lead + s.padStart((width || 0) - lead.length, '0');
      s = lead + s; align ||= '>';
    } else {
      if (type && type !== 's') fail('ValueError', `Unknown format code '${type}' for object of type '${typeName(v)}'`, `The format "${type}" needs a number, not a ${typeName(v)}.`);
      s = str(v); if (prec !== undefined) s = s.slice(0, prec);
      align ||= '<';
    }
    const gap = Math.max(0, (width || 0) - s.length); fill ||= ' ';
    if (align === '>') return fill.repeat(gap) + s;
    if (align === '^') return fill.repeat(Math.floor(gap / 2)) + s + fill.repeat(Math.ceil(gap / 2));
    return s + fill.repeat(gap);
  }

  /* ---------- random: the same generator as real Python, so seeds give the same results ---------- */
  function makeRandom() {
    const N = 624, mt = new Uint32Array(N); let at = N;
    const init = s => { mt[0] = s; for (let i = 1; i < N; i++) { const x = mt[i - 1] ^ (mt[i - 1] >>> 30); mt[i] = Math.imul(1812433253, x) + i; } at = N; };
    function seed(num) {
      num = Math.abs(num); const key = [num >>> 0]; if (num > 0xffffffff) key.push(Math.floor(num / 2 ** 32));
      init(19650218);
      let i = 1, j = 0;
      for (let k = Math.max(N, key.length); k; k--) { const x = mt[i - 1] ^ (mt[i - 1] >>> 30); mt[i] = (mt[i] ^ Math.imul(x, 1664525)) + key[j] + j; i++; j++; if (i >= N) { mt[0] = mt[N - 1]; i = 1; } if (j >= key.length) j = 0; }
      for (let k = N - 1; k; k--) { const x = mt[i - 1] ^ (mt[i - 1] >>> 30); mt[i] = (mt[i] ^ Math.imul(x, 1566083941)) - i; i++; if (i >= N) { mt[0] = mt[N - 1]; i = 1; } }
      mt[0] = 0x80000000;
    }
    function word() {
      if (at >= N) { for (let k = 0; k < N; k++) { const y = (mt[k] & 0x80000000) | (mt[(k + 1) % N] & 0x7fffffff); mt[k] = mt[(k + 397) % N] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0); } at = 0; }
      let y = mt[at++]; y ^= y >>> 11; y ^= (y << 7) & 0x9d2c5680; y ^= (y << 15) & 0xefc60000; y ^= y >>> 18; return y >>> 0;
    }
    seed(Date.now());
    return {
      seed, random: () => { const a = word() >>> 5, b = word() >>> 6; return (a * 67108864 + b) / 9007199254740992; },
      below: max => { const bits = 32 - Math.clz32(max); let r; do r = word() >>> (32 - bits); while (r >= max); return r; }
    };
  }

  /* ---------- 3. Run the tree ---------- */
  function run(code, { robot = {}, start = {}, files = {}, inputs = [] } = {}) {
    const trace = [], fs = { ...files }, answers = [...inputs], rng = makeRandom();
    const main = { name: '', vars: Object.assign(Object.create(null), start), locals: null, globals: new Set(), up: null };
    let scope = main, line = 0, steps = 0, depth = 0;
    const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
    const fail = (type, py, help) => { throw new PyError(type, py, help, line); };
    const typeFail = (py, help) => fail('TypeError', py, help);

    /* a picture of the memory for the game: names point to boxes */
    function snapshot() {
      const boxes = {}, frames = [];
      const cell = v => typeof v === 'string' && v.length > 24 ? repr(v.slice(0, 22) + '…') : repr(v);
      for (let s = scope; s; s = s === main ? null : s.caller) {
        const vars = [];
        for (const [name, v] of Object.entries(s.vars)) {
          if (v instanceof Func || v instanceof Module || v instanceof TypeObj || v instanceof Rows || v instanceof Writer) continue;
          if (Array.isArray(v) || v instanceof Tuple || v instanceof PyDict || v instanceof PySet) {
            const id = idOf(v); vars.push([name, { id }]);
            boxes[id] = v instanceof PyDict ? { t: 'dict', items: v.pairs().map(([k, x]) => [cell(k), cell(x)]) }
              : { t: typeName(v), items: (Array.isArray(v) ? v : v instanceof Tuple ? v.items : v.list()).map(cell) };
          } else if (v instanceof PyFile) vars.push([name, { t: 'file', v: `${v.path} (${v.closed ? 'closed' : 'open, mode ' + v.mode})` }]);
          else vars.push([name, { t: typeName(v), v: cell(v) }]);
        }
        frames.unshift({ name: s.name, vars });
      }
      return { frames, boxes, files: { ...fs } };
    }
    const visit = at => {
      line = at;
      if (++steps > MAX_STEPS) throw new PyError('Overheated', 'endless loop', 'This program never ends, so the robot got too hot and stopped.', line);
      trace.push({ k: 'line', n: at, mem: snapshot() });
    };

    /* going through values */
    function list(v, why) {
      if (Array.isArray(v)) return [...v];
      if (typeof v === 'string') return [...v];
      if (v instanceof Tuple || v instanceof View) return [...v.items];
      if (v instanceof PySet) return v.list();
      if (v instanceof PyDict) return v.pairs().map(p => p[0]);
      if (v instanceof Range) { if (v.size > 5000) throw later('Such a long range'); return Array.from({ length: v.size }, (_, i) => v.a + i * v.s); }
      if (v instanceof Rows) { const r = v.rows; v.rows = []; return r; }
      if (v instanceof PyFile) return fileLines(v);
      return typeFail(`'${typeName(v)}' object is not iterable`, why || `The robot cannot go through a ${typeName(v)} item by item.`);
    }
    const size = v => typeof v === 'string' || Array.isArray(v) ? v.length : v instanceof Tuple || v instanceof View ? v.items.length
      : v instanceof PySet || v instanceof PyDict || v instanceof Range ? v.size : typeFail(`object of type '${typeName(v)}' has no len()`, `len() cannot count a ${typeName(v)}.`);
    function order(a, b) {
      if (isNum(a) && isNum(b)) return n(a) - n(b);
      if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
      const x = Array.isArray(a) && Array.isArray(b) ? [a, b] : a instanceof Tuple && b instanceof Tuple ? [a.items, b.items] : null;
      if (!x) typeFail(`'<' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`, `The robot cannot say which is bigger: a ${typeName(a)} or a ${typeName(b)}.`);
      for (let i = 0; i < Math.min(x[0].length, x[1].length); i++) if (!same(x[0][i], x[1][i])) return order(x[0][i], x[1][i]);
      return x[0].length - x[1].length;
    }
    const sorted = (items, reverse) => { const a = [...items]; a.sort(reverse ? (x, y) => order(y, x) : order); return a; };

    /* numbers */
    const int = v => { if (!Number.isSafeInteger(v)) throw later('A number this big', line); return v + 0; };
    function math(op, a, b) {
      if (isNum(a) && isNum(b)) {
        const x = n(a), y = n(b), f = a instanceof Flt || b instanceof Flt, out = v => f ? new Flt(v) : int(v);
        if ((op === '/' || op === '//' || op === '%') && y === 0)
          fail('ZeroDivisionError', op === '/' && !f ? 'division by zero' : f ? 'float division by zero' : op === '%' ? 'integer modulo by zero' : 'integer division or modulo by zero', 'You cannot divide by zero.');
        switch (op) {
          case '+': return out(x + y);
          case '-': return out(x - y);
          case '*': return out(x * y);
          case '/': return new Flt(x / y);
          case '//': return out(Math.floor(x / y));
          case '%': { const m = x % y; return out(m !== 0 && (m < 0) !== (y < 0) ? m + y : m); }
          case '**': return f || y < 0 ? new Flt(x ** y) : int(x ** y);
        }
      }
      if (op === '%' && typeof a === 'string') return percent(a, b);
      if (op === '+') {
        if (typeof a === 'string' && typeof b === 'string') return a + b;
        if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
        if (a instanceof Tuple && b instanceof Tuple) return new Tuple([...a.items, ...b.items]);
        if (typeof a === 'string' || typeof b === 'string') typeFail(typeof a === 'string' ? `can only concatenate str (not "${typeName(b)}") to str` : `unsupported operand type(s) for +: '${typeName(a)}' and 'str'`, `The robot cannot add a ${typeName(a)} and a ${typeName(b)}. Change one of them first, for example with int() or str().`);
      }
      if (op === '*') {
        if (isInt(a) && !isInt(b)) [a, b] = [b, a];
        const k = isInt(b) ? Math.max(0, n(b)) : 0;
        if (isInt(b) && k < 2000) {
          if (typeof a === 'string') return a.repeat(k);
          if (Array.isArray(a)) return Array.from({ length: k }, () => a).flat(1);
          if (a instanceof Tuple) return new Tuple(Array.from({ length: k }, () => a.items).flat(1));
        }
      }
      if (a instanceof PySet && b instanceof PySet) {
        if (op === '|') return new PySet([...a.list(), ...b.list()]);
        if (op === '&') return new PySet(a.list().filter(x => b.has(x)));
        if (op === '-') return new PySet(a.list().filter(x => !b.has(x)));
      }
      return typeFail(`unsupported operand type(s) for ${op}: '${typeName(a)}' and '${typeName(b)}'`, `The robot cannot use "${op}" with a ${typeName(a)} and a ${typeName(b)}.`);
    }
    function percent(text, args) {
      const vals = args instanceof Tuple ? [...args.items] : [args];
      const out = text.replace(/%(%|(?:\.(\d+))?([sdf]))/g, (m, all, prec, type) => {
        if (all === '%') return '%';
        if (!vals.length) typeFail('not enough arguments for format string', 'There are more % places than values.');
        const v = vals.shift();
        if (type === 's') return str(v);
        if (!isNum(v)) typeFail(`%${type} format: a real number is required, not ${typeName(v)}`, `%${type} needs a number, not a ${typeName(v)}.`);
        return type === 'd' ? String(Math.trunc(n(v))) : n(v).toFixed(prec ?? 6);
      });
      if (vals.length) typeFail('not all arguments converted during string formatting', 'There are more values than % places.');
      return out;
    }
    function compare(op, a, b) {
      switch (op) {
        case '==': return same(a, b);
        case '!=': return !same(a, b);
        case 'is': return a === b;
        case 'is not': return a !== b;
        case 'in': case 'not in': {
          let found;
          if (typeof b === 'string') {
            if (typeof a !== 'string') typeFail(`'in <string>' requires string as left operand, not ${typeName(a)}`, 'You can only look for text inside text.');
            found = b.includes(a);
          } else if (b instanceof PySet || b instanceof PyDict) found = b.has(a);
          else found = list(b, `The robot cannot look inside a ${typeName(b)}.`).some(x => same(x, a));
          return op === 'in' ? found : !found;
        }
      }
      if (!(isNum(a) && isNum(b)) && typeName(a) !== typeName(b)) typeFail(`'${op}' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`, `The robot cannot use "${op}" with a ${typeName(a)} and a ${typeName(b)}.`);
      const o = order(a, b);
      return op === '<' ? o < 0 : op === '>' ? o > 0 : op === '<=' ? o <= 0 : o >= 0;
    }

    /* files */
    const useFile = (f, how) => {
      if (f.closed) fail('ValueError', 'I/O operation on closed file.', 'This file is already closed.');
      if (how === 'read' && f.mode !== 'r') fail('UnsupportedOperation', 'not readable', `This file was opened with mode "${f.mode}", so the robot cannot read it.`);
      if (how === 'write' && f.mode === 'r') fail('UnsupportedOperation', 'not writable', 'This file was opened for reading (mode "r"), so the robot cannot write in it.');
    };
    const rest = f => { useFile(f, 'read'); const t = fs[f.path].replace(/\r\n/g, '\n').slice(f.pos); f.pos += t.length; return t; };
    const fileLines = f => rest(f).match(/[^\n]*\n|[^\n]+$/g) || [];
    const write = (f, text) => { useFile(f, 'write'); fs[f.path] += text; };
    const csvRow = text => { const out = []; let cur = '', q = false; for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += c; i++; } else q = false; } else cur += c; } else if (c === '"' && !cur) q = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c; } return [...out, cur]; };
    const csvText = row => list(row).map(v => { const s = v === null ? '' : str(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join() + '\r\n';

    /* built-in commands. Each gets (values, named values) */
    const need = (name, args, min, max = min) => { if (args.length < min || args.length > max) typeFail(`${name}() takes ${min === max ? min : `${min} to ${max}`} arguments (${args.length} given)`, `${name}() got ${args.length} value${args.length === 1 ? '' : 's'}, but it needs ${min === max ? min : `${min} to ${max}`}.`); };
    const whole = (v, what) => isInt(v) ? n(v) : typeFail(`'${typeName(v)}' object cannot be interpreted as an integer`, `${what} needs a whole number, not a ${typeName(v)}.`);
    const real = (v, what) => isNum(v) ? n(v) : typeFail(`must be real number, not ${typeName(v)}`, `${what} needs a number, not a ${typeName(v)}.`);
    const B = {
      print: (a, k) => {
        const text = v => v === undefined || v === null ? null : typeof v === 'string' ? v : typeFail('sep and end must be strings', 'sep and end must be text.');
        for (const x of Object.keys(k)) if (x !== 'sep' && x !== 'end') typeFail(`print() got an unexpected keyword argument '${x}'`, `print() does not know "${x}". Use sep or end.`);
        trace.push({ k: 'print', text: a.map(str).join(text(k.sep) ?? ' ') + (text(k.end) ?? '\n') }); return null;
      },
      input: a => { const prompt = a.length ? str(a[0]) : '', text = answers.length ? answers.shift() : '5'; trace.push({ k: 'input', prompt, text }); return text; },
      len: a => { need('len', a, 1); return size(a[0]); },
      range: a => { need('range', a, 1, 3); const x = a.map(v => whole(v, 'range()')); const r = x.length === 1 ? [0, x[0], 1] : [x[0], x[1], x[2] ?? 1]; if (!r[2]) fail('ValueError', 'range() arg 3 must not be zero', 'The step in range() cannot be zero.'); return new Range(...r); },
      sorted: (a, k) => { need('sorted', a, 1); return sorted(list(a[0]), truthy(k.reverse ?? false)); },
      sum: a => { need('sum', a, 1, 2); return list(a[0]).reduce((x, y) => math('+', x, y), a[1] ?? 0); },
      min: a => pick('min', a, -1), max: a => pick('max', a, 1),
      abs: a => { need('abs', a, 1); const x = Math.abs(real(a[0], 'abs()')); return a[0] instanceof Flt ? new Flt(x) : x; },
      round: a => { need('round', a, 1, 2); const x = real(a[0], 'round()'); return a.length < 2 || a[1] === null ? roundEven(x) : a[0] instanceof Flt ? new Flt(Number(x.toFixed(whole(a[1], 'round()')))) : a[0]; },
      open: (a, k) => {
        need('open', a, 1, 2);
        const path = a[0], mode = (a[1] ?? k.mode ?? 'r').replace?.('t', '');
        if (typeof path !== 'string') typeFail('expected str', 'open() needs the file name as text.');
        if (!['r', 'w', 'a'].includes(mode)) { if (/^[rwax]b?\+?$/.test(mode) || mode === 'x') throw later(`The file mode "${mode}"`, line); fail('ValueError', `invalid mode: ${repr(a[1])}`, 'The mode must be "r", "w" or "a".'); }
        if (mode === 'r' && !has(fs, path)) fail('FileNotFoundError', `[Errno 2] No such file or directory: ${repr(path)}`, `There is no file called "${path}".`);
        if (mode === 'w' || !has(fs, path)) fs[path] = '';
        return new PyFile(path, mode);
      },
      enumerate: a => list(a[0]).map((x, i) => new Tuple([i + n(a[1] ?? 0), x]))
    };
    function pick(name, a, dir) {
      if (!a.length) typeFail(`${name} expected at least 1 argument, got 0`, `${name}() needs something to look at.`);
      const all = a.length === 1 ? list(a[0]) : a;
      if (!all.length) fail('ValueError', `${name}() iterable argument is empty`, `${name}() got an empty collection.`);
      return all.reduce((x, y) => order(y, x) * dir > 0 ? y : x);
    }
    const T = {
      int: a => {
        if (!a.length) return 0;
        const v = a[0];
        if (typeof v === 'string') { if (!/^\s*[+-]?\d+(_\d+)*\s*$/.test(v)) fail('ValueError', `invalid literal for int() with base 10: ${repr(v)}`, `int() cannot turn ${repr(v)} into a whole number.`); return int(Number(v.replace(/_/g, ''))); }
        if (!isNum(v)) typeFail(`int() argument must be a string, a bytes-like object or a real number, not '${typeName(v)}'`, `int() cannot use a ${typeName(v)}.`);
        return int(Math.trunc(n(v)));
      },
      float: a => {
        if (!a.length) return new Flt(0);
        const v = a[0];
        if (typeof v === 'string') { if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(v)) fail('ValueError', `could not convert string to float: ${repr(v)}`, `float() cannot turn ${repr(v)} into a number.`); return new Flt(Number(v)); }
        if (!isNum(v)) typeFail(`float() argument must be a string or a real number, not '${typeName(v)}'`, `float() cannot use a ${typeName(v)}.`);
        return new Flt(n(v));
      },
      str: a => a.length ? str(a[0]) : '', bool: a => a.length ? truthy(a[0]) : false,
      list: a => a.length ? list(a[0]) : [], tuple: a => new Tuple(a.length ? list(a[0]) : []), set: a => new PySet(a.length ? list(a[0]) : []),
      dict: (a, k) => new PyDict([...(a.length ? a[0] instanceof PyDict ? a[0].pairs() : list(a[0]).map(p => list(p)) : []), ...Object.entries(k)]),
      type: a => { need('type', a, 1); const name = typeName(a[0]); return builtins[name] instanceof TypeObj ? builtins[name] : new TypeObj(name); }
    };
    const builtins = Object.create(null);
    for (const [k, f] of Object.entries(B)) builtins[k] = new Func(k, f);
    for (const [k, f] of Object.entries(T)) builtins[k] = new TypeObj(k, f);
    for (const k of Object.keys(PARENTS)) if (k !== 'UnsupportedOperation') builtins[k] = new ExcType(k);
    for (const [k, f] of Object.entries(robot)) builtins[k] = new Func(k, (a, named) => {
      if (a.length !== 1 || Object.keys(named).length) typeFail(`${k}() takes 1 positional argument but ${a.length} were given`, `${k}() needs exactly one parcel.`);
      const problem = f(a[0], main.vars, trace);
      if (problem) fail('RobotError', problem, problem);
      return null;
    });
    const NOT_BUILT = ['zip', 'map', 'filter', 'reversed', 'isinstance', 'any', 'all', 'pow', 'divmod', 'chr', 'ord', 'help', 'dir', 'id', 'iter', 'next', 'hex', 'bin', 'oct', 'format', 'eval', 'exec', 'repr', 'hash', 'object', 'super', 'complex', 'bytes', 'frozenset'];

    const M = {
      math: () => {
        const f = (name, go) => [name, new Func(name, a => { need(name, a, 1); return go(real(a[0], `math.${name}()`)); })];
        return Object.fromEntries([f('ceil', x => int(Math.ceil(x))), f('floor', x => int(Math.floor(x))), f('trunc', x => int(Math.trunc(x))),
          f('sqrt', x => x < 0 ? fail('ValueError', 'math domain error', 'A negative number has no square root here.') : new Flt(Math.sqrt(x))), f('fabs', x => new Flt(Math.abs(x))), ['pi', new Flt(Math.PI)], ['e', new Flt(Math.E)]]);
      },
      random: () => {
        const below = rng.below, f = (name, min, max, go) => [name, new Func(name, a => { need(name, a, min, max); return go(...a); })];
        const seq = v => Array.isArray(v) ? v : v instanceof Tuple || typeof v === 'string' || v instanceof Range ? list(v) : typeFail('Population must be a sequence.', `random needs a list, not a ${typeName(v)}.`);
        return Object.fromEntries([
          f('random', 0, 0, () => new Flt(rng.random())),
          f('seed', 0, 1, s => { rng.seed(s === undefined || s === null ? Date.now() : whole(s, 'random.seed()')); return null; }),
          f('choice', 1, 1, v => { const a = seq(v); if (!a.length) fail('IndexError', 'Cannot choose from an empty sequence', 'The list is empty, so there is nothing to choose.'); return a[below(a.length)]; }),
          f('sample', 2, 2, (v, k) => { const p = [...seq(v)], out = []; k = whole(k, 'random.sample()'); if (k > p.length || k < 0) fail('ValueError', 'Sample larger than population or is negative', 'You asked for more items than the list has.'); if (p.length > 21) throw later('A sample from such a long list', line); for (let i = 0, len = p.length; i < k; i++) { const j = below(len - i); out.push(p[j]); p[j] = p[len - i - 1]; } return out; }),
          f('randint', 2, 2, (a, b) => { const x = whole(a, 'random.randint()'), y = whole(b, 'random.randint()'); if (y < x) fail('ValueError', 'empty range for randint()', 'The first number must be the smaller one.'); return x + below(y - x + 1); }),
          f('shuffle', 1, 1, a => { for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return null; })
        ]);
      },
      csv: () => ({
        reader: new Func('reader', a => { need('reader', a, 1); return new Rows(list(a[0]).map(l => l.replace(/\r?\n$/, '')).map(l => l ? csvRow(l) : [])); }),
        writer: new Func('writer', a => { need('writer', a, 1); if (!(a[0] instanceof PyFile)) typeFail('argument 1 must have a "write" method', 'csv.writer() needs an open file.'); return new Writer(a[0]); })
      })
    };
    const loaded = {};
    function module(name) {
      if (loaded[name]) return loaded[name];
      if (!has(M, name)) {
        if (['os', 'sys', 'time', 'datetime', 'json', 'string', 'collections', 'itertools', 're', 'statistics', 'pathlib', 'turtle', 'platform', 'functools', 'decimal'].includes(name)) throw later(`The module "${name}"`, line);
        fail('ModuleNotFoundError', `No module named '${name}'`, `Python has no module called "${name}".`);
      }
      return loaded[name] = new Module(name, M[name]());
    }

    /* commands with a dot */
    const at = (a, i, len, type) => { const x = whole(i, 'A position'), p = x < 0 ? len + x : x; if (p < 0 || p >= len) fail('IndexError', `${type} index out of range`, `There is no position ${x} in this ${type}. It has ${len} item${len === 1 ? '' : 's'}, and counting starts at 0.`); return p; };
    const findIn = (a, x, what) => { const i = a.findIndex(y => same(y, x)); if (i < 0) fail('ValueError', what === 'remove' ? 'list.remove(x): x not in list' : `${repr(x)} is not in list`, `${repr(x)} is not in the list.`); return i; };
    const textArg = (v, name) => typeof v === 'string' ? v : typeFail(`${name} arg must be str`, `.${name}() needs text, not a ${typeName(v)}.`);
    const strip = (s, chars, left, right) => { const set = chars === undefined || chars === null ? ' \n\t\r' : chars; let i = 0, j = s.length; if (left) while (i < j && set.includes(s[i])) i++; if (right) while (j > i && set.includes(s[j - 1])) j--; return s.slice(i, j); };
    const title = s => s.toLowerCase().replace(/[a-z\u00df-\u00ff]+/g, w => w[0].toUpperCase() + w.slice(1));
    const METHODS = {
      list: {
        append: [1, 1, (a, x) => { a.push(x); return null; }],
        insert: [2, 2, (a, i, x) => { const p = whole(i, '.insert()'); a.splice(p < 0 ? Math.max(0, a.length + p) : p, 0, x); return null; }],
        index: [1, 1, (a, x) => findIn(a, x)], remove: [1, 1, (a, x) => { a.splice(findIn(a, x, 'remove'), 1); return null; }],
        pop: [0, 1, (a, i) => { if (!a.length) fail('IndexError', 'pop from empty list', 'The list is empty.'); return a.splice(at(a, i ?? -1, a.length, 'list'), 1)[0]; }],
        reverse: [0, 0, a => { a.reverse(); return null; }], copy: [0, 0, a => [...a]], count: [1, 1, (a, x) => a.filter(y => same(x, y)).length],
        extend: [1, 1, (a, x) => { a.push(...list(x)); return null; }], clear: [0, 0, a => { a.length = 0; return null; }],
        sort: [0, 0, (a, k) => { const s = sorted(a, truthy(k?.reverse ?? false)); a.splice(0, a.length, ...s); return null; }]
      },
      tuple: { index: [1, 1, (t, x) => { const i = t.items.findIndex(y => same(x, y)); return i < 0 ? fail('ValueError', 'tuple.index(x): x not in tuple', `${repr(x)} is not in the tuple.`) : i; }], count: [1, 1, (t, x) => t.items.filter(y => same(x, y)).length] },
      set: {
        add: [1, 1, (s, x) => { s.add(x); return null; }], discard: [1, 1, (s, x) => { s.del(x); return null; }], clear: [0, 0, s => { s.map.clear(); return null; }], copy: [0, 0, s => new PySet(s.list())],
        remove: [1, 1, (s, x) => { if (!s.del(x)) fail('KeyError', repr(x), `${repr(x)} is not in the set.`); return null; }],
        union: [1, 1, (s, x) => new PySet([...s.list(), ...list(x)])], intersection: [1, 1, (s, x) => { const o = new PySet(list(x)); return new PySet(s.list().filter(y => o.has(y))); }], difference: [1, 1, (s, x) => { const o = new PySet(list(x)); return new PySet(s.list().filter(y => !o.has(y))); }], update: [1, 1, (s, x) => { list(x).forEach(y => s.add(y)); return null; }]
      },
      dict: {
        keys: [0, 0, d => new View('dict_keys', d.pairs().map(p => p[0]))], values: [0, 0, d => new View('dict_values', d.pairs().map(p => p[1]))], items: [0, 0, d => new View('dict_items', d.pairs().map(p => new Tuple(p)))],
        get: [1, 2, (d, k, x = null) => d.has(k) ? d.get(k)[1] : x], clear: [0, 0, d => { d.map.clear(); return null; }], copy: [0, 0, d => new PyDict(d.pairs())],
        pop: [1, 2, (d, k, x) => { if (!d.has(k)) { if (x !== undefined) return x; fail('KeyError', repr(k), `The dictionary has no key ${repr(k)}.`); } const v = d.get(k)[1]; d.del(k); return v; }],
        update: [0, 1, (d, x, k) => { if (x instanceof PyDict) x.pairs().forEach(p => d.set(...p)); return null; }], setdefault: [1, 2, (d, k, x = null) => { if (!d.has(k)) d.set(k, x); return d.get(k)[1]; }]
      },
      str: {
        upper: [0, 0, s => s.toUpperCase()], lower: [0, 0, s => s.toLowerCase()], title: [0, 0, title], capitalize: [0, 0, s => s.slice(0, 1).toUpperCase() + s.slice(1).toLowerCase()], swapcase: [0, 0, s => [...s].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('')],
        strip: [0, 1, (s, c) => strip(s, c, 1, 1)], lstrip: [0, 1, (s, c) => strip(s, c, 1, 0)], rstrip: [0, 1, (s, c) => strip(s, c, 0, 1)],
        split: [0, 1, (s, sep) => { if (sep === undefined || sep === null) return s.trim() ? s.trim().split(/\s+/) : []; if (textArg(sep, 'split') === '') fail('ValueError', 'empty separator', 'split() cannot use empty text "" as the separator.'); return s.split(sep); }],
        join: [1, 1, (s, x) => list(x).map((y, i) => typeof y === 'string' ? y : typeFail(`sequence item ${i}: expected str instance, ${typeName(y)} found`, `join() can only join text, not a ${typeName(y)}.`)).join(s)],
        replace: [2, 2, (s, a, b) => s.replaceAll(textArg(a, 'replace'), () => textArg(b, 'replace'))], find: [1, 1, (s, x) => s.indexOf(textArg(x, 'find'))],
        index: [1, 1, (s, x) => { const i = s.indexOf(textArg(x, 'index')); return i < 0 ? fail('ValueError', 'substring not found', `The text ${repr(x)} was not found.`) : i; }],
        count: [1, 1, (s, x) => x === '' ? s.length + 1 : s.split(textArg(x, 'count')).length - 1], startswith: [1, 1, (s, x) => s.startsWith(textArg(x, 'startswith'))], endswith: [1, 1, (s, x) => s.endsWith(textArg(x, 'endswith'))],
        isdigit: [0, 0, s => /^\d+$/.test(s)], isalpha: [0, 0, s => /^\p{L}+$/u.test(s)], isalnum: [0, 0, s => /^[\p{L}\d]+$/u.test(s)], isupper: [0, 0, s => s !== s.toLowerCase() && s === s.toUpperCase()], islower: [0, 0, s => s !== s.toUpperCase() && s === s.toLowerCase()],
        format: [0, 99, null]
      },
      file: {
        read: [0, 0, rest], readline: [0, 0, f => { useFile(f, 'read'); const t = fs[f.path].replace(/\r\n/g, '\n').slice(f.pos), i = t.indexOf('\n'), l = i < 0 ? t : t.slice(0, i + 1); f.pos += l.length; return l; }], readlines: [0, 0, fileLines],
        write: [1, 1, (f, s) => { if (typeof s !== 'string') typeFail(`write() argument must be str, not ${typeName(s)}`, `write() needs text, not a ${typeName(s)}.`); write(f, s); return s.length; }], writelines: [1, 1, (f, x) => { list(x).forEach(s => write(f, textArg(s, 'writelines'))); return null; }], close: [0, 0, f => { f.closed = true; return null; }]
      },
      'csv writer': { writerow: [1, 1, (w, r) => { const t = csvText(r); write(w.file, t); return t.length; }], writerows: [1, 1, (w, rows) => { list(rows).forEach(r => write(w.file, csvText(r))); return null; }] }
    };
    const NOT_METHODS = { str: ['center', 'ljust', 'rjust', 'zfill', 'partition', 'rfind', 'rsplit', 'splitlines', 'isspace', 'istitle', 'encode', 'casefold', 'removeprefix', 'removesuffix'], set: ['pop', 'issubset', 'issuperset', 'isdisjoint', 'symmetric_difference'], dict: ['popitem', 'fromkeys'], file: ['seek', 'tell', 'flush'] };
    function attr(v, name) {
      if (v instanceof Module) return has(v.items, name) ? v.items[name] : NOT_BUILT.length && (v.name === 'math' && ['sin', 'cos', 'tan', 'pow', 'log', 'exp', 'hypot', 'factorial', 'gcd'].includes(name) || v.name === 'random' && ['uniform', 'randrange', 'choices'].includes(name) || v.name === 'csv' && ['DictReader', 'DictWriter'].includes(name))
        ? (() => { throw later(`${v.name}.${name}`, line); })() : fail('AttributeError', `module '${v.name}' has no attribute '${name}'`, `The module "${v.name}" has no command called "${name}".`);
      const t = typeName(v), m = has(METHODS, t) && has(METHODS[t], name) ? METHODS[t][name] : null;
      if (!m) {
        if ((NOT_METHODS[t] || []).includes(name)) throw later(`.${name}()`, line);
        fail('AttributeError', `'${t}' object has no attribute '${name}'`, `A ${t} has no command called ".${name}()".`);
      }
      return new Func(name, (a, k) => {
        if (name === 'format' && t === 'str') {
          let auto = 0;
          return v.replace(/\{\{|\}\}|\{([^{}:]*)(?::([^{}]*))?\}/g, (all, key, spec) => {
            if (all === '{{' || all === '}}') return all[0];
            const x = key === '' ? a[auto++] : /^\d+$/.test(key) ? a[key] : has(k, key) ? k[key] : fail('KeyError', repr(key), `format() got no value called "${key}".`);
            if (x === undefined) fail('IndexError', 'Replacement index out of range for positional args tuple', 'format() needs more values.');
            return format(x, spec, fail);
          });
        }
        need(`.${name}`, a, m[0], m[1]);
        const names = Object.keys(k);
        if (names.length && !(name === 'sort' && names.every(x => x === 'reverse'))) { if (name === 'sort' && names.includes('key')) throw later('sort(key=...)', line); typeFail(`${name}() takes no keyword arguments`, `.${name}() does not take named values.`); }
        return name === 'sort' ? m[2](v, k) : m[2](v, ...a);
      });
    }

    /* names */
    function lookup(name) {
      for (let s = scope; s; s = s.up) {
        if (s.globals.has(name)) s = main;
        if (name in s.vars) return s.vars[name];
        if (s.locals && s.locals.has(name)) fail('UnboundLocalError', `cannot access local variable '${name}' where it is not associated with a value`, `Inside this function, "${name}" is a local name, but it has no value yet. To use the one outside, write: global ${name}`);
      }
      if (name in builtins) return builtins[name];
      if (NOT_BUILT.includes(name)) throw later(`${name}()`, line);
      return fail('NameError', `name '${name}' is not defined`, `The robot does not know the name "${name}". Is it spelled correctly, and was it created before this line?`);
    }
    const store = (name, v) => { (scope.globals.has(name) ? main : scope).vars[name] = v; };
    function assign(t, v) {
      if (t.k === 'name') return store(t.v, v);
      if (t.k === 'many') {
        const items = list(v, `The robot cannot split a ${typeName(v)} into several names.`), want = t.items.length;
        if (items.length !== want) fail('ValueError', items.length > want ? `too many values to unpack (expected ${want})` : `not enough values to unpack (expected ${want}, got ${items.length})`, `There are ${want} names on the left, but ${items.length} value${items.length === 1 ? '' : 's'} on the right.`);
        return t.items.forEach((x, i) => assign(x, items[i]));
      }
      if (t.k === 'slice') throw later('Storing into a slice', line);
      const box = value(t.a), key = value(t.at);
      if (box instanceof PyDict) return box.set(key, v);
      if (!Array.isArray(box)) typeFail(`'${typeName(box)}' object does not support item assignment`, `A ${typeName(box)} is locked: you cannot change its items.`);
      box[at(box, key, box.length, 'list')] = v;
    }

    /* functions */
    function callFunc(d, args, named) {
      const local = { name: d.name, vars: Object.create(null), locals: d.locals, globals: d.globals, up: d.up, caller: scope };
      const plain = d.params.filter(p => !p.star), rest1 = d.params.find(p => p.star === 1), rest2 = d.params.find(p => p.star === 2);
      const front = rest1 ? plain.slice(0, d.params.indexOf(rest1)) : plain;
      if (args.length > front.length && !rest1) typeFail(`${d.name}() takes ${front.length} positional argument${front.length === 1 ? '' : 's'} but ${args.length} were given`, `${d.name}() has room for ${front.length} value${front.length === 1 ? '' : 's'}, but it got ${args.length}.`);
      front.forEach((p, i) => { if (i < args.length) local.vars[p.name] = args[i]; });
      const extra = [];
      for (const [k, v] of Object.entries(named)) {
        if (plain.some(p => p.name === k)) { if (k in local.vars) typeFail(`${d.name}() got multiple values for argument '${k}'`, `${d.name}() got two values for "${k}".`); local.vars[k] = v; }
        else if (rest2) extra.push([k, v]);
        else typeFail(`${d.name}() got an unexpected keyword argument '${k}'`, `${d.name}() has no parameter called "${k}".`);
      }
      const missing = plain.filter(p => !(p.name in local.vars) && !d.defaults.has(p.name));
      if (missing.length) typeFail(`${d.name}() missing ${missing.length} required positional argument${missing.length === 1 ? '' : 's'}: ${missing.map(p => `'${p.name}'`).join(' and ')}`, `${d.name}() still needs a value for: ${missing.map(p => p.name).join(', ')}.`);
      const vars = Object.create(null);
      d.params.forEach(p => { vars[p.name] = p === rest1 ? new Tuple(args.slice(front.length)) : p === rest2 ? new PyDict(extra) : p.name in local.vars ? local.vars[p.name] : d.defaults.get(p.name); });
      local.vars = vars;
      if (++depth > MAX_DEPTH) fail('RecursionError', 'maximum recursion depth exceeded', 'The function calls itself again and again.');
      const back = scope, from = line; scope = local;
      try {
        trace.push({ k: 'call', name: d.name, mem: snapshot() });
        const r = body(d.body), out = r && r.k === 'return' ? r.v : null;
        trace.push({ k: 'return', name: d.name, text: repr(out) });
        return out;
      } finally { scope = back; line = from; depth--; }
    }
    function call(e) {
      const f = value(e.f), args = [], named = Object.create(null);
      for (const a of e.args) {
        const v = value(a.v);
        if (a.star === 1) args.push(...list(v));
        else if (a.star === 2) v.pairs().forEach(([k, x]) => { named[k] = x; });
        else if (a.name) { if (a.name in named) fail('SyntaxError', 'keyword argument repeated', `"${a.name}" appears twice.`); named[a.name] = v; }
        else args.push(v);
      }
      if (f instanceof ExcType) return new PyError(f.name, args.length ? str(args[0]) : '', args.length ? str(args[0]) : f.name, line);
      if (!(f instanceof Func || f instanceof TypeObj)) typeFail(`'${typeName(f)}' object is not callable`, `A ${typeName(f)} is not a command, so it cannot have round brackets ( ) after it.`);
      return f.call(args, named);
    }

    /* the value of an expression */
    function value(e) {
      switch (e.k) {
        case 'value': return e.v;
        case 'list': return e.items.map(value);
        case 'tuple': return new Tuple(e.items.map(value));
        case 'set': return new PySet(e.items.map(value));
        case 'dict': return new PyDict(e.pairs.map(([k, v]) => [value(k), value(v)]));
        case 'fstr': return e.parts.map(p => typeof p === 'string' ? p : format(value(p.e), p.spec, fail)).join('');
        case 'name': return lookup(e.v);
        case 'walrus': { const v = value(e.value); store(e.name, v); trace.push({ k: 'vars', mem: snapshot() }); return v; }
        case 'choose': return truthy(value(e.test)) ? value(e.a) : value(e.b);
        case 'or': { const a = value(e.a); return truthy(a) ? a : value(e.b); }
        case 'and': { const a = value(e.a); return truthy(a) ? value(e.b) : a; }
        case 'not': return !truthy(value(e.a));
        case 'neg': case 'pos': { const a = value(e.a); if (!isNum(a)) typeFail(`bad operand type for unary ${e.k === 'neg' ? '-' : '+'}: '${typeName(a)}'`, `The robot cannot put a sign in front of a ${typeName(a)}.`); const x = e.k === 'neg' ? -n(a) : n(a); return a instanceof Flt ? new Flt(x) : x + 0; }
        case 'math': return math(e.op, value(e.a), value(e.b));
        case 'compare': { let a = value(e.first); for (const [op, x] of e.rest) { const b = value(x); if (!compare(op, a, b)) return false; a = b; } return true; }
        case 'attr': return attr(value(e.a), e.name);
        case 'call': return call(e);
        case 'index': {
          const a = value(e.a), k = value(e.at);
          if (a instanceof PyDict) return a.has(k) ? a.get(k)[1] : fail('KeyError', repr(k), `The dictionary has no key ${repr(k)}.`);
          const items = typeof a === 'string' || Array.isArray(a) ? a : a instanceof Tuple ? a.items : a instanceof Range ? list(a) : typeFail(`'${typeName(a)}' object is not subscriptable`, `You cannot use [ ] on a ${typeName(a)}.`);
          if (!isInt(k)) typeFail(`${typeName(a) === 'str' ? 'string' : typeName(a)} indices must be integers or slices, not ${typeName(k)}`, `The position inside [ ] must be a whole number, not a ${typeName(k)}.`);
          return items[at(items, k, items.length, typeof a === 'string' ? 'string' : typeName(a))];
        }
        case 'slice': {
          const a = value(e.a), [from, to, by] = e.parts.map(p => p === null || p === undefined ? null : value(p));
          const items = typeof a === 'string' ? [...a] : Array.isArray(a) ? a : a instanceof Tuple ? a.items : typeFail(`'${typeName(a)}' object is not subscriptable`, `You cannot cut a slice from a ${typeName(a)}.`);
          const s = by === null || by === undefined ? 1 : whole(by, 'A slice'), len = items.length;
          if (!s) fail('ValueError', 'slice step cannot be zero', 'The step of a slice cannot be zero.');
          const fix = (v, d) => { if (v === null || v === undefined) return d; let x = whole(v, 'A slice'); if (x < 0) x += len; return s > 0 ? Math.min(Math.max(x, 0), len) : Math.min(Math.max(x, -1), len - 1); };
          const i0 = fix(from, s > 0 ? 0 : len - 1), i1 = fix(to, s > 0 ? len : -1), out = [];
          for (let i = i0; s > 0 ? i < i1 : i > i1; i += s) out.push(items[i]);
          return typeof a === 'string' ? out.join('') : Array.isArray(a) ? out : new Tuple(out);
        }
      }
      throw new Error('unknown expression ' + e.k);
    }

    /* statements: returns 'break', 'continue' or {k:'return'} when something outside must react */
    function body(all) { for (const s of all) { const r = exec(s); if (r) return r; } }
    function other(o) { if (o) { if (!o.elif) visit(o.line); return body(o.body); } }
    const remember = () => trace.push({ k: 'vars', mem: snapshot() });
    function exec(s) {
      visit(s.n);
      switch (s.k) {
        case 'pass': case 'global': return;
        case 'break': case 'continue': trace.push({ k: s.k }); return s.k;
        case 'return': return { k: 'return', v: s.value ? value(s.value) : null };
        case 'expr': value(s.value); remember(); return;
        case 'set': { const v = value(s.value); s.all.forEach(t => assign(t, v)); remember(); return; }
        case 'aug': {
          const old = value(s.target), add = value(s.value);
          if (s.op === '+' && Array.isArray(old)) old.push(...list(add)); else assign(s.target, math(s.op, old, add));
          remember(); return;
        }
        case 'del': {
          const t = s.target;
          if (t.k === 'name') { lookup(t.v); delete (scope.globals.has(t.v) ? main : scope).vars[t.v]; }
          else { const a = value(t.a), k = t.k === 'index' ? value(t.at) : (() => { throw later('Deleting a slice', line); })(); if (a instanceof PyDict) { if (!a.del(k)) fail('KeyError', repr(k), `The dictionary has no key ${repr(k)}.`); } else if (Array.isArray(a)) a.splice(at(a, k, a.length, 'list'), 1); else typeFail(`'${typeName(a)}' object doesn't support item deletion`, `You cannot delete items from a ${typeName(a)}.`); }
          remember(); return;
        }
        case 'import':
          if (s.module) { const m = module(s.module); s.items.forEach(x => { if (!has(m.items, x.name)) fail('ImportError', `cannot import name '${x.name}' from '${s.module}'`, `The module "${s.module}" has nothing called "${x.name}".`); store(x.as, m.items[x.name]); }); }
          else s.items.forEach(x => store(x.as, module(x.name)));
          return;
        case 'def': {
          const d = { ...s, up: scope === main ? null : scope, defaults: new Map(s.params.filter(p => p.def).map(p => [p.name, value(p.def)])) };
          if (d.up === null) d.up = main;
          store(s.name, new Func(s.name, (a, k) => callFunc(d, a, k))); return;
        }
        case 'raise': {
          if (!s.value) throw later('"raise" without an error', line);
          let v = value(s.value); if (v instanceof ExcType) v = new PyError(v.name, '', v.name, line);
          if (!(v instanceof PyError)) typeFail('exceptions must derive from BaseException', '"raise" needs an error, for example ValueError("text").');
          v.line = line; throw v;
        }
        case 'if': return truthy(value(s.test)) ? body(s.body) : other(s.other);
        case 'for': {
          const all = value(s.list), live = Array.isArray(all) ? all : list(all, `A for loop cannot go through a ${typeName(all)}. It needs a list, text or range().`), onBelt = all === main.vars.parcels && Array.isArray(all);
          for (let i = 0; i < live.length; i++) {
            if (i) visit(s.n);
            assign(s.target, live[i]);
            trace.push({ k: 'next', i, onBelt, mem: snapshot() });
            const r = body(s.body);
            if (r === 'break') return;
            if (r && r !== 'continue') return r;
          }
          trace.push({ k: 'loopEnd', onBelt });
          return other(s.other);
        }
        case 'while': {
          for (let first = true; ; first = false) {
            if (!first) visit(s.n);
            if (!truthy(value(s.test))) break;
            const r = body(s.body);
            if (r === 'break') return;
            if (r && r !== 'continue') return r;
          }
          return other(s.other);
        }
        case 'with': {
          const f = value(s.value);
          if (!(f instanceof PyFile)) typeFail(`'${typeName(f)}' object does not support the context manager protocol`, '"with" needs an open file here.');
          if (s.as) store(s.as, f);
          remember();
          try { return body(s.body); } finally { f.closed = true; }
        }
        case 'try': {
          let out;
          try {
            const back = scope, deep = depth;
            try { out = body(s.body); if (!out && s.other) out = other(s.other); }
            catch (err) {
              if (!(err instanceof PyError) || !(err.type in PARENTS)) throw err;
              err.line ??= line; scope = back; depth = deep;
              const hit = s.catches.find(c => {
                if (!c.type) return true;
                line = c.line;
                const t = value(c.type), types = t instanceof Tuple ? t.items : [t];
                return types.some(x => x instanceof ExcType && isA(err.type, x.name));
              });
              if (!hit) throw err;
              trace.push({ k: 'caught', type: err.type });
              visit(hit.line);
              if (hit.as) store(hit.as, err);
              out = body(hit.body);
              if (hit.as) delete scope.vars[hit.as];
            }
          } finally { if (s.last) { visit(s.last.line); const r = body(s.last.body); if (r) out = r; } }
          return out;
        }
      }
    }

    let error = null;
    try { body(parse(code)); }
    catch (e) {
      if (e instanceof RangeError) e = new PyError('RecursionError', 'maximum recursion depth exceeded', 'The program goes too deep.', line);
      if (!(e instanceof PyError)) throw e;
      error = { type: e.type, message: e.help, py: e.py, line: e.line ?? line };
      trace.push({ k: 'error', ...error });
    }
    const text = trace.filter(t => t.k === 'print').map(t => t.text).join('');
    return { trace, error, vars: main.vars, files: fs, text };
  }
  return { run, repr, str, same, typeName, size: v => Array.isArray(v) || typeof v === 'string' ? v.length : v.items ? v.items.length : v.size };
})();
if (typeof module !== 'undefined') module.exports = Python;
