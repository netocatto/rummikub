(function () {
  var R = RUMMI, $ = function (i) { return document.getElementById(i); }, MAX = 10, AUSENTE = 15000, LENTO = 60000, GRACA = 1500, TP = [0, 1, 2, 3], PC = Pecas('div');
  var E = { et: 'sala', js: [], P: null, em: 0, tp: 2, ate: 0 }, desde = Date.now(), some = {}, saindo = false, T;       // E é tudo o que precisa sobreviver a um recarregar da TV. js = { u, b, nm, w pontos somados, on, joga }
  function guarda() { E.em = Date.now(); E.cod = T.cod; try { sessionStorage.setItem('rk_tv', JSON.stringify(E)); } catch (e) { } }
  function acha(u) { return E.js.filter(function (j) { return j.u === u; })[0]; }
  function nome(u) { var j = acha(u); return j ? j.nm : '?'; }
  function adm() { return E.js.filter(function (j) { return j.on; })[0] || E.js[0]; }
  function ativos() { return E.js.filter(function (j) { return j.on; }); }
  function frase() {
    var u = E.P && E.P.ult; if (!u || E.et !== 'jogo') return ''; var n = nome(u.u);
    return { sorteio: 'No sorteio, ' + n + ' começa', jogou: n + ' colocou ' + u.q + (u.q === 1 ? ' peça' : ' peças') + ' na mesa', comprou: (u.tempo ? 'O tempo acabou: ' : '') + n + ' comprou uma peça', passou: n + ' passou a vez' }[u.t];
  }
  function resta() { return E.ate ? Math.max(0, E.ate - Date.now()) : 0; }
  function lento() { return E.et === 'jogo' && !E.ate && Date.now() - desde > LENTO; }
  function visao(j) {
    var P = E.P, a = adm() === j, v = { req: j.req, e: E.et, adm: a, on: ativos().length, quem: adm() ? adm().nm : '', b: j.b, som: MUS.on ? 1 : 0 };
    if (E.et !== 'jogo') v.tp = E.tp; if (E.et === 'sala' || !P) return v; v.joga = j.joga; v.vez = nome(R.da_vez(P)); v.msg = frase(); v.mt = P.monte.length; v.n = P.n;
    if (E.et === 'fim') { v.ganhou = nome(P.fim); v.eu = P.fim === j.u; v.pts = P.pts[j.u]; v.tot = j.w; return v; }
    if (a && lento()) v.lento = 1; if (!j.joga) return v; if (E.ate) v.resta = resta(); v.mesa = P.mesa; if (P.ras) v.ras = P.ras; v.mao = P.maos[j.u]; v.abriu = P.abriu[j.u] ? 1 : 0; v.minha = R.da_vez(P) === j.u; if (P.nova && P.nova.u === j.u) v.nova = P.nova.p; return v;
  }
  function manda() { E.js.forEach(function (j) { if (j.on) T.envia(j.u, visao(j)); }); }
  var antes = 0; function mudou() { if (E.P && E.P.n !== antes) { antes = E.P.n; desde = Date.now(); E.ate = E.tp && !E.P.fim ? desde + E.tp * 60000 : 0; } if (E.P && E.P.fim && E.et === 'jogo') { E.et = 'fim'; E.js.forEach(function (j) { j.w += E.P.pts[j.u] || 0; }); } guarda(); desenha(); manda(); }

  function entra(u, b) {
    var j = acha(u), nm = Sessao.limpaNome(b.nm) || 'Jogador', oc = E.js.filter(function (x) { return x.u !== u; }), erro = '';
    if (!j && E.js.length >= MAX) erro = 'A sala já tem ' + MAX + ' pessoas.'; else if (oc.some(function (x) { return x.nm.toLowerCase() === nm.toLowerCase(); })) erro = 'Já tem alguém com o nome ' + nm + '. Escolha outro.';
    if (erro) return T.envia(u, { req: b.req, erro: erro }, true);
    var livre = function (x) { return !oc.some(function (o) { return o.b === x; }); }, bo = ELENCO.map(function (x) { return x[0]; }); if (!livre(b.b) || bo.indexOf(b.b) < 0) b.b = bo.filter(livre)[0];       // boneco repetido: ganha outro
    if (!j) { j = { u: u, w: 0, joga: false }; E.js.push(j); } j.b = b.b; j.nm = nm; j.req = b.req; j.on = true; clearTimeout(some[u]); Sessao.ordem(u); if (E.et !== 'jogo') E.js.sort(function (a, c) { return Sessao.ordem(a.u) - Sessao.ordem(c.u); }); mudou();
  }
  function sala() { E.js = ativos(); E.js.forEach(function (j) { j.joga = false; }); E.et = 'sala'; E.P = null; }
  function comeca() { E.js = ativos(); if (E.js.length < 2) return; E.js.forEach(function (j) { j.joga = true; }); E.P = R.nova(E.js.map(function (j) { return j.u; })); E.et = 'jogo'; antes = 0; }
  function menu() { if (saindo) return; saindo = true; try { sessionStorage.removeItem('rk_tv'); } catch (e) { } T.fecha().then(function () { location.href = '../'; }); }
  function msg(u, b) {
    if (b.a === 'entra') return entra(u, b); var j = acha(u), P = E.P, a = j && adm() === j, vale = P && E.et === 'jogo' && b.n === P.n; if (!j) return;       // n = número da jogada: toque repetido ou atrasado não vale
    if (b.a === 'mexe' && vale) { if (!R.mexe(P, u, b.j)) return; MUS.toque(); } else if (b.a === 'pronto' && vale) { if (R.pronto(P, u, b.j)) return; MUS.toque(1); } else if (b.a === 'compra' && vale) R.compra(P, u); else if (b.a === 'porele' && vale && a && lento()) R.compra(P, R.da_vez(P));
    else if (b.a === 'tempo' && a && E.et !== 'jogo' && TP.indexOf(b.v) >= 0) E.tp = b.v;
    else if (b.a === 'comeca' && a && E.et !== 'jogo') comeca(); else if (b.a === 'para' && a) sala(); else if (b.a === 'som' && a) MUS.troca(!MUS.on); else if (b.a === 'menu' && a) return menu(); else return; mudou();
  }
  // quem some da sala de espera sai da lista; no meio da partida as cartas dele ficam guardadas e a TV joga por ele até voltar
  function presenca(u, sim) { var j = acha(u); if (!j) return; clearTimeout(some[u]); if (!sim) some[u] = setTimeout(function () { j.on = false; if (E.et !== 'jogo') E.js = ativos(); mudou(); }, 4000); }
  setInterval(function () { if (!T.cod) return; if (E.et === 'jogo') { var j = acha(R.da_vez(E.P)); if (j && !j.on && Date.now() - desde > AUSENTE && ativos().length) { R.compra(E.P, j.u); return mudou(); } if (E.ate && Date.now() > E.ate + GRACA) { R.tempo(E.P); return mudou(); } relogio(); if (lento()) manda(); } }, 1000);

  function relogio() { var s = Math.ceil(resta() / 1000), r = $('rel'); r.hidden = !E.ate || E.et !== 'jogo'; r.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); r.className = s <= 10 ? 'fim' : ''; }
  // a mesa inteira sempre cabe na tela: escolhe o maior tamanho de peça possível
  var ult = ''; function mesa() {
    var P = E.P, d = P ? P.ras || P.mesa : [], m = $('mesa'), base = {}, ch = JSON.stringify([d, P && P.ult && P.ult.ps, P && P.n]); if (ch === ult) return; ult = ch; if (P) { if (P.ras) P.mesa.forEach(function (g) { g.forEach(function (p) { base[p] = 1; }); }); else d.forEach(function (g) { g.forEach(function (p) { if (!(P.ult && P.ult.ps && P.ult.ps.indexOf(p) >= 0)) base[p] = 1; }); }); }
    PC.muda(function () {
      var f = document.createDocumentFragment(); d.forEach(function (g) { var r = R.jogo(g), e = document.createElement('div'); e.className = 'jogo' + (r.ok ? '' : ' ruim'); r.ord.forEach(function (p) { var x = PC.el(p); x.classList.toggle('novo', !base[p]); e.appendChild(x); }); f.appendChild(e); }); if (P && !d.length) { var v = document.createElement('p'); v.className = 'vz'; v.textContent = 'A mesa está vazia. A primeira jogada de cada um precisa somar 30.'; f.appendChild(v); } m.replaceChildren(f);
      var a = 1.8, b = 5.2, i, t; m.style.setProperty('--t', b + 'rem'); if (m.scrollHeight > m.clientHeight + 1) { for (i = 0; i < 6; i++) { t = (a + b) / 2; m.style.setProperty('--t', t + 'rem'); if (m.scrollHeight > m.clientHeight + 1) b = t; else a = t; } m.style.setProperty('--t', a + 'rem'); }
    }, true);
  }
  // música: o trecho que repete começa em 0,5 s. Alguns navegadores só liberam o som depois de um toque ou tecla
  var MUS = (function () {
    var D = 51.42857142857143, AC = window.AudioContext || window.webkitAudioContext, ac, g, tem = false, M = { on: true }; try { M.on = localStorage.getItem('rk_musica') !== '0'; } catch (e) { } if (!AC) { M.troca = M.toque = function () { }; return M; } ac = new AC(); g = ac.createGain(); g.gain.value = .32; g.connect(ac.destination);
    function pega() { if (tem) return; tem = true; var x = new XMLHttpRequest(); x.open('GET', 'som/pecas.mp3?v=1'); x.responseType = 'arraybuffer'; x.onerror = function () { tem = false; }; x.onload = function () { if (x.status !== 200) return x.onerror(); ac.decodeAudioData(x.response, function (b) { var s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + D; s.connect(g); s.start(0, .5); M.toca = true; }, x.onerror); }; x.send(); }
    function liga() { if (!M.on || document.hidden) return; pega(); if (ac.state !== 'running') ac.resume(); }
    M.troca = function (v) { M.on = v; try { localStorage.setItem('rk_musica', v ? '1' : '0'); } catch (e) { } if (v) liga(); else ac.suspend(); };
    ['keydown', 'pointerup', 'click'].forEach(function (t) { addEventListener(t, liga); }); document.addEventListener('visibilitychange', function () { if (document.hidden) ac.suspend(); else liga(); }); addEventListener('pagehide', function () { ac.suspend(); }); M.toque = function (b) { if (ac.state !== 'running') return; [b ? 660 : 900, b ? 990 : 0].forEach(function (h, i) { if (!h) return; var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = h; v.gain.setValueAtTime(.22, t); v.gain.exponentialRampToValueAtTime(.001, t + (b ? .22 : .07)); o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + .25); }); }; M.estado = function () { return ac.state; }; liga(); return M;
  })();
  function desenha() {
    var P = E.P, jogo = E.et === 'jogo', a = adm(); mesa(); relogio();
    $('lado').hidden = !jogo; $('msg').textContent = jogo ? frase() : ''; $('entra').hidden = jogo; $('menu').hidden = jogo;
    if (jogo) {
      $('monte').innerHTML = '<i class="' + (P.monte.length ? '' : 'vazio') + '"></i><span><b>' + P.monte.length + '</b>' + 'no monte</span>';
      $('gente').innerHTML = P.ordem.map(function (u, i) { var j = acha(u); return '<li class="' + (i === P.vez ? 'vez' : '') + (j.on ? '' : ' fora') + '">' + rosto(j.b) + '<span class="nm">' + esc(j.nm) + '</span><span class="q">' + P.maos[u].length + '</span></li>'; }).join(''); return;
    }
    var fim = E.et === 'fim', l = fim ? P.ordem.map(acha).filter(Boolean).sort(function (x, y) { return y.w - x.w; }) : E.js;
    $('tit').textContent = fim ? nome(P.fim) + ' ganhou!' : 'Rummikub';
    $('txt').textContent = fim ? (P.travou ? 'O monte acabou e ninguém mais jogou: venceu quem tinha menos pontos na mão. ' : '') + (a ? a.nm + ' escolhe no celular se tem outra partida.' : '') : !E.js.length ? 'Aponte a câmera do celular para o código. Cada um vê as suas peças no próprio celular.' : E.js.length < 2 ? 'Falta pelo menos mais uma pessoa.' : a.nm + ' começa a partida pelo celular.';
    $('turma').innerHTML = l.map(function (j) { var q = fim ? P.pts[j.u] : 0; return '<div class="' + (fim && j.u === P.fim ? 'um' : '') + '">' + rosto(j.b) + '<span>' + esc(j.nm) + (fim ? ' <b class="' + (q < 0 ? 'menos' : 'mais') + '">' + (q > 0 ? '+' : '') + q + '</b> <small>total ' + j.w + '</small>' : j.w ? ' <small>' + j.w + ' pontos</small>' : '') + '</span></div>'; }).join('');
  }
  T = Rede.TV({ msg: msg, presenca: presenca, sala: function (c) {
    var v = null, s = Sessao.curto(c), u = new URL('celular.html?sala=' + c, location.href).href, q = qrcode(0, 'M'); q.addData(u); q.make(); $('qr').innerHTML = $('qr2').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('cod').textContent = $('cod2').textContent = s; $('url').textContent = 'Ou abra netocatto.github.io/entrar e digite o código';
    try { v = JSON.parse(sessionStorage.getItem('rk_tv')); } catch (e) { } if (v && v.cod === c && Date.now() - v.em < 3600e3) { E = v; E.js.forEach(function (j) { presenca(j.u, false); }); } desde = Date.now(); window.__joinURL = u; desenha();
  } });
  window.__rk = { E: function () { return E; }, T: T, M: MUS }; $('menu').onclick = menu; $('menu').focus(); desenha();
  T.abre().catch(function (e) { $('txt').textContent = 'Não consegui abrir a sala. Confira a internet e recarregue a página.'; console.warn(e); });
})();
