// Regras do Rummikub. Peça = número: coleção*52 + cor*13 + (valor-1); coringas = 1000, 1001... Cores: 0 preto, 1 azul, 2 vermelho, 3 laranja.
// A mesa é uma lista de jogos e cada jogo é só um conjunto de peças: a ordem dentro dele é calculada aqui, ninguém precisa arrumar.
(function (G) {
  var R = { INICIAL: 30, MAO: 14 }, CO = ['preto', 'azul', 'vermelho', 'laranja'];
  R.coringa = function (p) { return p >= 1000; }; R.cor = function (p) { return Math.floor(p % 52 / 13); }; R.valor = function (p) { return p % 13 + 1; };
  R.nome = function (p) { return R.coringa(p) ? 'coringa' : R.valor(p) + ' ' + CO[R.cor(p)]; };
  R.soma = function (m) { return m.reduce(function (s, p) { return s + (R.coringa(p) ? 30 : R.valor(p)); }, 0); };
  R.ordena = function (m, jeito) { return m.slice().sort(function (a, b) { var x = R.coringa(a), y = R.coringa(b); if (x || y) return x - y || a - b; var v = R.valor(a) - R.valor(b), c = R.cor(a) - R.cor(b); return (jeito === 'num' ? v || c : c || v) || a - b; }); };
  // devolve { ok, ord: peças na ordem de mostrar, pts, erro }
  R.jogo = function (ids) {
    var N = R.ordena(ids.filter(function (p) { return !R.coringa(p); }), 'num'), J = ids.filter(R.coringa).sort(function (a, b) { return a - b; }), n = ids.length, r = { ok: false, ord: N.concat(J), pts: 0, erro: n < 3 ? 'Faltam peças: o mínimo é 3' : 'Estas peças não combinam' }, g = null, s = null;
    if (!N.length) return r; var v = N.map(R.valor), cores = {}, igual = true, mesma = true; N.forEach(function (p) { if (cores[R.cor(p)]) igual = false; cores[R.cor(p)] = 1; if (R.valor(p) !== v[0]) igual = false; if (R.cor(p) !== R.cor(N[0])) mesma = false; });
    if (igual && n <= 4) g = { ord: N.concat(J), pts: n * v[0] };
    if (mesma && n <= 13) {
      var ini = v[0], fim = v[v.length - 1], rep = v.some(function (x, i) { return i && x === v[i - 1]; });
      if (!rep && fim - ini + 1 <= n) { var falta = n - (fim - ini + 1); while (falta && fim < 13) { fim++; falta--; } while (falta) { ini--; falta--; } var j = J.slice(), k = 0, ord = [], pts = 0; for (var x = ini; x <= fim; x++) { ord.push(v[k] === x ? N[k++] : j.shift()); pts += x; } s = { ord: ord, pts: pts }; }
    }
    var m = !g ? s : !s || (N.length > 1 ? true : g.pts > s.pts) ? g : s; if (m) { r.ord = m.ord; r.pts = m.pts; if (n >= 3) { r.ok = true; r.erro = ''; } } return r;
  };
  R.da_vez = function (P) { return P.ordem[P.vez]; };
  R.nova = function (uids, rnd) {
    rnd = rnd || Math.random; var k = Math.max(2, Math.ceil(uids.length / 2)), m = [], i, j, t; for (i = 0; i < k * 52; i++) m.push(i); for (i = 0; i < 2 * (k - 1); i++) m.push(1000 + i);      // 106 peças até 4 pessoas, 160 até 6, e na mesma proporção até 10
    for (i = m.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); t = m[i]; m[i] = m[j]; m[j] = t; }
    var P = { maos: {}, ordem: uids.slice(), abriu: {}, n: 1, mesa: [], ras: null, nova: null, ult: null, fim: null, passes: 0 }; uids.forEach(function (u) { P.maos[u] = m.splice(0, R.MAO); }); P.monte = m; P.vez = Math.floor(rnd() * uids.length); P.ult = { t: 'sorteio', u: R.da_vez(P) }; return P;
  };
  var plano = function (j) { return [].concat.apply([], j); };
  // peças da mão usadas num rascunho; null se o rascunho inventa, repete ou perde peças
  R.usadas = function (mesa, mao, j) {
    if (!Array.isArray(j) || !j.every(Array.isArray)) return null; var t = plano(j), vi = {}, b = {}; if (t.some(function (p) { var d = vi[p]; vi[p] = 1; return d; })) return null;
    var base = plano(mesa); if (!base.every(function (p) { b[p] = 1; return vi[p]; })) return null; var u = t.filter(function (p) { return !b[p]; }); return u.every(function (p) { return mao.indexOf(p) >= 0; }) ? u : null;
  };
  // '' se a jogada vale; senão, o que falta
  R.confere = function (mesa, mao, abriu, j) {
    var u = R.usadas(mesa, mao, j), i; if (!u) return 'Jogada inválida'; if (!u.length) return 'Coloque pelo menos uma peça sua na mesa';
    for (i = 0; i < j.length; i++) { var g = R.jogo(j[i]); if (!g.ok) return j[i].length < 3 ? 'Tem jogo com menos de 3 peças' : 'Tem jogo que não combina'; }
    if (!abriu) { var ch = function (x) { return x.slice().sort(function (a, b) { return a - b; }).join(); }, velhos = mesa.map(ch), pts = 0, novos = j.filter(function (x) { var k = velhos.indexOf(ch(x)); if (k < 0) return true; velhos.splice(k, 1); return false; }); if (velhos.length) return 'Na primeira jogada, não mexa no que já está na mesa'; novos.forEach(function (x) { pts += R.jogo(x).pts; }); if (pts < R.INICIAL) return 'Sua primeira jogada soma ' + pts + ' e precisa de ' + R.INICIAL; }
    return '';
  };
  function passa(P) { P.vez = (P.vez + 1) % P.ordem.length; P.ras = null; P.n++; if (P.nova && P.nova.u === R.da_vez(P)) P.nova = null; }
  function acaba(P, uid) { var s = {}, tot = 0; P.ordem.forEach(function (u) { s[u] = R.soma(P.maos[u]); }); P.pts = {}; P.ordem.forEach(function (u) { if (u !== uid) { P.pts[u] = s[uid] - s[u]; tot -= P.pts[u]; } }); P.pts[uid] = tot; P.fim = uid; P.n++; }
  R.mexe = function (P, uid, j) { if (P.fim || uid !== R.da_vez(P) || !R.usadas(P.mesa, P.maos[uid], j)) return false; P.ras = j.filter(function (x) { return x.length; }); return true; };
  R.pronto = function (P, uid, j) {
    if (P.fim || uid !== R.da_vez(P)) return 'Não é a sua vez'; j = (j || []).filter(function (x) { return x.length; }); var e = R.confere(P.mesa, P.maos[uid], P.abriu[uid], j); if (e) return e; var u = R.usadas(P.mesa, P.maos[uid], j);
    P.mesa = j.map(function (x) { return R.jogo(x).ord; }); P.maos[uid] = P.maos[uid].filter(function (p) { return u.indexOf(p) < 0; }); P.abriu[uid] = 1; P.passes = 0; P.nova = null; P.ult = { t: 'jogou', u: uid, q: u.length, ps: u }; if (!P.maos[uid].length) { P.ras = null; acaba(P, uid); } else passa(P); return '';
  };
  // comprar termina a vez. Sem peças no monte, só passa; se todos passarem seguidos, ganha quem tem menos pontos na mão
  R.compra = function (P, uid, tempo) {
    if (P.fim || uid !== R.da_vez(P)) return false; var tem = P.monte.length; P.nova = null; P.ult = { t: tem ? 'comprou' : 'passou', u: uid, tempo: tempo ? 1 : 0 }; if (tem) { var p = P.monte.pop(); P.maos[uid].push(p); P.passes = 0; } else P.passes++;
    if (P.passes >= P.ordem.length) { var m = P.ordem.slice().sort(function (a, b) { return R.soma(P.maos[a]) - R.soma(P.maos[b]); })[0]; P.travou = 1; acaba(P, m); return true; } passa(P); if (tem) P.nova = { u: uid, p: p }; return true;
  };
  R.tempo = function (P) { var u = R.da_vez(P); if (P.ras && !R.confere(P.mesa, P.maos[u], P.abriu[u], P.ras)) return R.pronto(P, u, P.ras); R.compra(P, u, true); return ''; };
  G.RUMMI = R;
})(typeof window === 'undefined' ? globalThis : window);
