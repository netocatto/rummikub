(function () {
  var $ = function (i) { return document.getElementById(i); }, app = $('app'), par = new URLSearchParams(location.search), cod = String(par.get('sala') || '').toUpperCase(), aba = par.has('aba') ? '&aba=1' : '', v = null, tela = '', troca = false, R = RUMMI, b;
  if (!/^R[A-Z0-9]{4}$/.test(cod)) { location.replace('../entrar/'); return; }
  function le(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  b = le('rk_b') || ELENCO[Math.floor(Math.random() * ELENCO.length)][0];
  var C = Rede.Celular({ view: function (x) { v = x; fimT = v.resta === undefined ? 0 : performance.now() + v.resta; if (troca && v.e !== 'jogo') return; troca = false; b = v.b; mostra(); }, rede: function (t) { if ($('rede')) $('rede').textContent = t; }, fora: function (t) { entrada(t); } });
  C.banco().then(function (db) { Sessao.segue(db, cod); }, function () { });
  function acorda() { try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { }); } catch (e) { } } document.addEventListener('visibilitychange', function () { if (!document.hidden) acorda(); });

  function entrada(erro) {
    tela = ''; jg = null; app.innerHTML = '<div><form id="f"><h1>Rummikub</h1><label for="nome">Seu nome</label><input id="nome" maxlength="14" autocomplete="off" value="' + esc(Sessao.nome()) + '"><label>Seu boneco</label><div class="bon">' + ELENCO.map(function (e) { return '<button type="button" data-b="' + e[0] + '" aria-label="' + e[1] + '" aria-pressed="' + (e[0] === b) + '">' + rosto(e[0]) + '</button>'; }).join('') + '</div><div id="pe"><p class="erro" id="er" role="status">' + esc(erro || '') + '</p><button class="vai">Entrar</button></div></form></div>';
    $('f').onclick = function (e) { var x = e.target.closest('[data-b]'); if (!x) return; b = x.dataset.b; [].forEach.call(document.querySelectorAll('[data-b]'), function (y) { y.setAttribute('aria-pressed', y === x); }); };
    $('f').onsubmit = function (e) {
      e.preventDefault(); var n = Sessao.limpaNome($('nome').value), bt = document.querySelector('.vai'); if (!n) { $('er').textContent = 'Digite seu nome.'; return $('nome').focus(); } Sessao.nome(n); try { localStorage.setItem('rk_b', b); } catch (x) { } bt.disabled = true; $('er').textContent = ''; acorda(); troca = false;
      C.entra(cod, b, n).then(function () { Sessao.lembra(cod); }, function (x) { if ($('er')) { $('er').textContent = x.message; bt.disabled = false; } });
    };
  }

  // ---------------------------------------------------------------- partida
  // d = rascunho (lista de jogos); volta = rascunhos anteriores, para desfazer; sel = peças escolhidas; base = peças que já estavam na mesa
  var PC = Pecas('button'), jg = null, turno = -1, d = [], volta = [], sel = {}, base = {}, fimT = 0, espera = 0, av = null, jeito = le('rk_ordem') === 'num' ? 'num' : 'cor', era = false, avisou = false;
  function plano(x) { return [].concat.apply([], x); } function copia(x) { return x.map(function (g) { return g.slice(); }); } function treme(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } }
  function escolhidas() { return Object.keys(sel).map(Number); }
  function travado(i) { return !v.abriu && d[i].some(function (p) { return base[p]; }); }
  function usadas() { return plano(d).filter(function (p) { return !base[p]; }); }
  function mudado() { return volta.length > 0 && JSON.stringify(d) !== JSON.stringify(v.mesa); }
  function aviso(t, c) { if (av) clearTimeout(av.t); av = { m: t, c: c || '', t: setTimeout(function () { av = null; dica(); }, 2600) }; dica(); }
  function soma() { return d.reduce(function (s, g, i) { var x = R.jogo(g); return s + (!travado(i) && x.ok ? x.pts : 0); }, 0); }

  function monta() {
    app.innerHTML = '<div id="jg"><div id="cab"><b id="tit" role="status"></b><span id="rel" hidden></span><button id="opc" data-a="opc">Opções</button></div><p id="dica" role="status"></p><div id="mesa" aria-label="Mesa"></div><div id="nv"><button id="novo" data-a="novo">+ Novo jogo</button><button id="sep" data-a="sep" hidden>Separar daqui</button></div><div id="mao" aria-label="Suas peças"></div><div id="pes"><button data-a="ordem" id="ord"></button><button data-a="desf" id="desf">Desfazer</button><button id="ok"></button></div><p id="rede" role="status"></p></div>'; jg = $('jg'); tela = ''; liga();
  }
  function partida() {
    if (!jg || !jg.isConnected) { monta(); turno = -1; }
    if (turno !== v.n) { turno = v.n; d = copia(v.ras && v.minha ? v.ras : v.mesa); volta = v.ras && v.minha ? [copia(v.mesa)] : []; sel = {}; base = {}; plano(v.mesa).forEach(function (p) { base[p] = 1; }); espera = 0; avisou = false; solta(); fecha(); if (v.minha && !era) treme([70, 60, 70]); era = v.minha; } else if (!v.minha) d = copia(v.ras || v.mesa);
    desenha();
  }
  function dica() {
    if (!jg) return; var t, c = '', i, g, u = usadas(), e = $('dica'); if (av) { t = av.m; c = av.c; }
    else if (!v.minha) t = v.nova !== undefined ? 'Você comprou: ' + R.nome(v.nova) + '. Vez de ' + v.vez + '.' : v.msg;
    else if (escolhidas().length) t = 'Agora toque em um jogo da mesa ou em “Novo jogo”.';
    else if (mudado()) { for (i = 0; i < d.length && !t; i++) { g = R.jogo(d[i]); if (!g.ok) { t = g.erro + '.'; c = 'ruim'; } } if (!t) { t = R.confere(v.mesa, v.mao, v.abriu, d); c = t ? 'ruim' : 'bom'; t = t ? t + '.' : 'Tudo certo! Toque em “Pronto” ou continue jogando.'; } }
    else t = v.abriu ? 'Arraste as peças, ou toque nelas e depois no lugar.' : 'Monte jogos que somem 30 ou mais, só com as suas peças.';
    if (v.minha && !v.abriu && u.length && !av && !escolhidas().length && c !== 'bom') t = 'Sua jogada soma ' + soma() + ' de 30.' + (c === 'ruim' && soma() >= 30 ? ' ' + t : ''); if (e.textContent !== t) e.textContent = t; e.className = c;
  }
  function desenha(novas) {
    var W = innerWidth, deit = W > innerHeight && innerHeight <= 560, noD = {}; plano(d).forEach(function (p) { noD[p] = 1; }); var m = R.ordena(v.mao.filter(function (p) { return !noD[p]; }), jeito), me = $('mesa'), y = me.scrollTop;
    jg.className = v.minha ? 'vz' : ''; $('tit').textContent = v.minha ? 'Sua vez!' : 'Vez de ' + v.vez;
    // a mão nunca rola: com muitas peças, elas diminuem
    var larg = (deit ? (W - 24) / 2.25 : W - 16) - 12, n = m.length, lin = deit ? 2 : 3, col = Math.max(deit ? 7 : 8, Math.ceil(n / lin)), t = Math.min(W >= 700 && !deit ? 62 : 44, Math.floor(larg / col) - 4); if (t < 27) t = 27;
    PC.muda(function () {
      var f = document.createDocumentFragment(); d.forEach(function (g, i) { var r = R.jogo(g), x = document.createElement('div'); x.className = 'jogo' + (v.minha && travado(i) ? ' trava' : '') + (r.ok ? v.minha && g.some(function (p) { return !base[p]; }) ? ' mudou' : '' : ' ruim'); x.dataset.j = i; r.ord.forEach(function (p) { x.appendChild(PC.el(p)); }); f.appendChild(x); });
      if (!d.length) { var z = document.createElement('p'); z.className = 'vazia'; z.textContent = 'A mesa está vazia.'; f.appendChild(z); } me.replaceChildren(f);
      var h = document.createDocumentFragment(); m.forEach(function (p) { h.appendChild(PC.el(p)); }); $('mao').style.setProperty('--t', t + 'px'); $('mao').replaceChildren(h); var tm = W >= 700 && !deit ? [60, 52, 46] : [44, 39, 34], q = 0; do { me.style.setProperty('--t', tm[q] + 'px'); } while (me.scrollHeight > me.clientHeight + 1 && ++q < 3); me.scrollTop = y;
    }, true);
    marca();
  }
  function marca() {
    var e = escolhidas(), u = usadas(), mu = v.minha && mudado(), erro = mu ? R.confere(v.mesa, v.mao, v.abriu, d) : ''; [].forEach.call(jg.querySelectorAll('.pc'), function (x) { var p = +x.dataset.p; x.classList.toggle('sel', !!sel[p]); x.classList.toggle('chegou', v.nova === p && !sel[p]); x.setAttribute('aria-pressed', !!sel[p]); });
    $('nv').hidden = !v.minha; $('novo').classList.toggle('cheio', e.length > 0); $('novo').textContent = e.length ? 'Novo jogo com ' + (e.length > 1 ? 'estas ' + e.length : 'esta') : '+ Novo jogo'; $('sep').hidden = !corte();
    $('ord').textContent = jeito === 'num' ? 'Ordem: número' : 'Ordem: cor'; $('desf').hidden = !v.minha; $('desf').disabled = !volta.length || !!espera; var ok = $('ok'); ok.hidden = !v.minha; ok.dataset.a = mu ? 'pronto' : 'compra'; ok.disabled = !!espera || mu && !!erro; ok.textContent = mu ? 'Pronto' : v.mt ? 'Comprar peça' : 'Passar a vez'; $('opc').hidden = !v.adm; dica(); relogio();
  }
  // com uma peça da mesa escolhida, oferece partir a sequência ali
  function corte() { var e = escolhidas(), o, i; if (!v.minha || e.length !== 1 || !base[e[0]] && plano(d).indexOf(e[0]) < 0) return null; for (i = 0; i < d.length; i++) if (d[i].indexOf(e[0]) >= 0) { o = R.jogo(d[i]).ord; var k = o.indexOf(e[0]); return k > 0 && o.length > 3 ? o.slice(k) : null; } return null; }
  function manda(x) { x.n = v.n; return C.pede(x); }
  // leva peças para um jogo (número), 'novo' ou 'mao'
  function leva(ids, alvo) {
    if (!v.minha || espera || alvo === null || alvo === undefined) return false; if (alvo === 'mao') { if (ids.some(function (p) { return base[p]; })) { aviso('Peça que já estava na mesa não vai para a mão.', 'ruim'); treme([60, 40, 60]); return false; } }
    if (typeof alvo === 'number' && travado(alvo)) { aviso('Antes de mexer na mesa, faça sua primeira jogada de 30.', 'ruim'); treme([60, 40, 60]); return false; }
    var antes = copia(d), x = copia(d), tem = {}; ids.forEach(function (p) { tem[p] = 1; }); x = x.map(function (g, i) { return g.filter(function (p) { return !tem[p]; }); }); if (typeof alvo === 'number') x[alvo] = x[alvo].concat(ids); else if (alvo === 'novo') x.push(ids.slice());
    x = x.filter(function (g) { return g.length; }); sel = {}; var ch = function (q) { return q.map(function (g) { return g.slice().sort().join(); }).sort().join(';'); }; if (ch(x) === ch(antes)) { marca(); return false; }
    volta.push(antes); d = x; if (av) { clearTimeout(av.t); av = null; } treme(12); manda({ a: 'mexe', j: d }); desenha(); if (alvo === 'novo') { var me = $('mesa'); me.scrollTop = me.scrollHeight; } return true;
  }
  function jogoDe(p) { for (var i = 0; i < d.length; i++) if (d[i].indexOf(p) >= 0) return i; return -1; }
  function toca(p) {
    if (!v.minha) return; var i = jogoDe(p), e = escolhidas(); if (sel[p]) { delete sel[p]; return marca(); }
    if (i < 0) { sel[p] = 1; treme(8); return marca(); }
    if (e.length && !e.some(function (q) { return jogoDe(q) === i; })) return leva(e, i); if (travado(i)) return aviso('Antes de mexer na mesa, faça sua primeira jogada de 30.', 'ruim'); sel[p] = 1; treme(8); marca();
  }

  // ---------------------------------------------------------------- arrastar. Na mão, a peça sai no primeiro movimento; na mesa, é preciso segurar um instante, porque ali o dedo também rola a lista
  var a = null, tapa = 0;
  function solta() { if (!a) return; clearTimeout(a.t); clearInterval(a.rola); if (a.gh) a.gh.remove(); a = null; if (jg) { jg.classList.remove('leva'); [].forEach.call(jg.querySelectorAll('.some,.alvo'), function (x) { x.classList.remove('some', 'alvo'); }); } }
  function pega() { if (!a || a.gh) return; var i = jogoDe(a.p); if (i >= 0 && travado(i)) { aviso('Antes de mexer na mesa, faça sua primeira jogada de 30.', 'ruim'); tapa = Date.now(); return solta(); }
    a.ids = sel[a.p] ? escolhidas() : [a.p]; if (!sel[a.p]) { sel = {}; marca(); } var g = a.gh = document.createElement('div'); g.id = 'gh'; R.jogo(a.ids).ord.forEach(function (p) { var x = document.createElement('div'); x.className = classe(p); x.innerHTML = desenho(p); g.appendChild(x); }); g.style.setProperty('--t', Math.min(42, Math.floor((innerWidth - 40) / a.ids.length)) + 'px'); document.body.appendChild(g); a.w = g.offsetWidth; a.h = g.offsetHeight; jg.classList.add('leva'); a.ids.forEach(function (p) { PC.el(p).classList.add('some'); }); treme(15);
    a.rola = setInterval(function () { var m = $('mesa'), r = m.getBoundingClientRect(); if (!a || a.x < r.left || a.x > r.right) return; if (a.y > r.top - 10 && a.y < r.top + 34) m.scrollTop -= 9; else if (a.y < r.bottom + 4 && a.y > r.bottom - 34) m.scrollTop += 9; }, 16); move(); }
  function sobre(x, y) {
    var e = document.elementFromPoint(x, y), m = $('mesa'), j; if (!e) return null; if ((j = e.closest('.jogo'))) return +j.dataset.j; if (e.closest('#mao')) return 'mao'; if (e.closest('#nv')) return 'novo'; if (!e.closest('#mesa')) return null;
    var perto = null, k = 14; [].forEach.call(m.querySelectorAll('.jogo'), function (q) { var r = q.getBoundingClientRect(), f = Math.hypot(Math.max(0, r.left - x, x - r.right), Math.max(0, r.top - y, y - r.bottom)); if (f < k) { k = f; perto = +q.dataset.j; } }); return perto === null ? 'novo' : perto;
  }
  function move() { if (!a || !a.gh) return; a.gh.style.transform = 'translate(' + Math.max(4, Math.min(innerWidth - a.w - 4, a.x - a.w / 2)) + 'px,' + (a.y - a.h - (a.dedo ? 16 : -a.h / 2)) + 'px)'; a.alvo = sobre(a.x, a.y); [].forEach.call(jg.querySelectorAll('.alvo'), function (x) { x.classList.remove('alvo'); }); var x = typeof a.alvo === 'number' ? jg.querySelector('[data-j="' + a.alvo + '"]') : a.alvo === 'mao' ? $('mao') : a.alvo === 'novo' ? $('novo') : null; if (x) x.classList.add('alvo'); }
  function liga() {
    jg.addEventListener('pointerdown', function (e) { var p = e.target.closest('.pc'); if (a && a.id !== e.pointerId) return; solta(); if (!p || !v.minha || espera || e.button) return; a = { id: e.pointerId, p: +p.dataset.p, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, dedo: e.pointerType !== 'mouse', mesa: !!p.closest('#mesa') }; try { p.releasePointerCapture(e.pointerId); } catch (x) { } if (a.mesa && a.dedo) a.t = setTimeout(pega, 190); });
    jg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  addEventListener('pointermove', function (e) { if (!a || e.pointerId !== a.id) return; a.x = e.clientX; a.y = e.clientY; if (!a.gh && Math.hypot(a.x - a.x0, a.y - a.y0) > 7) { if (a.mesa && a.dedo) return solta(); pega(); } move(); });
  addEventListener('touchmove', function (e) { if (a && a.gh && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener('pointerup', function (e) { if (!a || e.pointerId !== a.id) return; if (!a.gh) return solta(); var i = a.ids, t = a.alvo; tapa = Date.now(); solta(); if (t === 'mao' && i.every(function (p) { return jogoDe(p) < 0; })) return marca(); if (!leva(i, t)) { sel = {}; marca(); } });
  addEventListener('pointercancel', function (e) { if (a && e.pointerId === a.id) solta(); });

  function relogio() { var r = $('rel'); if (!jg || !r || v.e !== 'jogo') return; r.hidden = !fimT; if (!fimT) return; var s = Math.max(0, Math.ceil((fimT - performance.now()) / 1000)); r.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); r.className = s <= 10 ? 'fim' : ''; if (s === 10 && v.minha && !avisou) { avisou = true; treme([120, 80, 120]); } }
  setInterval(relogio, 500); addEventListener('resize', function () { if (jg && jg.isConnected && v.e === 'jogo') { solta(); desenha(); } });
  function fecha() { var f = $('fol'); if (f) f.remove(); }
  function folha() { fecha(); var f = document.createElement('div'); f.id = 'fol'; f.innerHTML = '<div>' + (v.lento && !v.minha ? '<button class="leve" data-a="porele">Passar a vez de ' + esc(v.vez) + '</button>' : '') + '<button class="leve" data-a="som">' + (v.som ? 'Desligar a música' : 'Ligar a música') + '</button><button class="leve" data-a="para">Parar a partida</button><button class="vai" data-a="fecha">Continuar jogando</button></div>'; app.appendChild(f); }

  // ---------------------------------------------------------------- salas de espera e fim
  function mostra() {
    if (v.e === 'jogo' && v.joga) return partida(); if (jg) { solta(); fecha(); } jg = null; era = false;
    var q = v.e === 'fim', em = v.e === 'jogo', TX = ['Sem limite', '1 min', '2 min', '3 min'], h = '<div><div class="eu">' + rosto(v.b) + '</div><h1>' + (q ? (v.eu ? 'Você ganhou!' : esc(v.ganhou) + ' ganhou') : em ? 'Partida em andamento' : v.adm ? 'Você é o administrador' : 'Você entrou!') + '</h1><p id="rede" role="status"></p><p>' + (em ? 'Você entra na próxima partida.' : q && v.pts !== undefined ? 'Você fez ' + v.pts + ' pontos. Total: ' + v.tot + '.' : '') + '</p>';
    if (v.adm && !em) h += '<p class="tit">Tempo por jogada</p><div class="op">' + TX.map(function (t, i) { return '<button data-a="tempo" data-v="' + i + '" aria-pressed="' + (v.tp === i) + '">' + t + '</button>'; }).join('') + '</div>' + (v.on < 2 ? '<p class="tit">Espere mais uma pessoa entrar.</p>' : '') + '<button class="vai" data-a="comeca"' + (v.on < 2 ? ' disabled' : '') + '>' + (q ? 'Jogar de novo' : 'Começar com ' + v.on) + '</button>';
    else if (!em) h += '<p>' + esc(v.quem) + ' começa a partida.</p>';
    if (!em) h += '<button class="leve" data-a="troca">Trocar nome ou boneco</button>'; if (v.adm) h += '<button class="leve" data-a="som">' + (v.som ? 'Desligar a música' : 'Ligar a música') + '</button>' + (em ? '<button class="leve" data-a="para">Parar a partida</button>' : '<button class="leve" data-a="menu">Voltar ao menu na TV</button>'); h += '</div>';
    if (h !== tela) { var y = scrollY; tela = h; app.innerHTML = h; scrollTo(0, y); }
  }
  function trava(x) { espera = v.n; var n = v.n; marca(); manda(x); setTimeout(function () { if (espera === n && v.n === n) { espera = 0; if (jg) marca(); } }, 4000); }
  app.addEventListener('click', function (e) {
    if (Date.now() - tapa < 250) return; var p = e.target.closest('.pc'), b2 = e.target.closest('[data-a]'), x; if (p && jg) return toca(+p.dataset.p);
    if (!b2) { if (!jg || !v.minha) return; x = e.target.closest('.jogo'); var s = escolhidas(); if (!s.length) return; if (x) return leva(s, +x.dataset.j); if (e.target.closest('#mao')) { s.some(function (q) { return jogoDe(q) >= 0; }) ? leva(s, 'mao') : (sel = {}, marca()); } return; }
    if (b2.disabled) return; x = b2.dataset.a; if (x === 'troca') { troca = true; return entrada(); } if (x === 'fecha') return fecha(); if (x === 'opc') return folha();
    if (x === 'ordem') { jeito = jeito === 'num' ? 'cor' : 'num'; try { localStorage.setItem('rk_ordem', jeito); } catch (z) { } return desenha(); }
    if (x === 'novo') return escolhidas().length ? leva(escolhidas(), 'novo') : aviso('Escolha as peças primeiro, ou arraste até aqui.'); if (x === 'sep') return leva(corte(), 'novo');
    if (x === 'desf') { d = volta.pop(); sel = {}; manda({ a: 'mexe', j: d }); return desenha(); } if (x === 'pronto') return trava({ a: 'pronto', j: d }); if (x === 'compra') return trava({ a: 'compra' });
    if (x === 'para' && !confirm('Parar esta partida?')) return; fecha(); if (x === 'tempo') return manda({ a: 'tempo', v: +b2.dataset.v }); manda({ a: x });
  });
  entrada(); if (Sessao.conhece(cod)) document.querySelector('.vai').click();
})();
