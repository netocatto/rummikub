// desenho das peças e animação de mudança de lugar, iguais na TV e no celular
(function (G) {
  var F = ['<circle cx="6" cy="6" r="4.500"/>', '<path d="M6 .8 11.500 10.800H.5Z"/>', '<path d="M6 11.200C2.200 8 .6 6.200.6 4A2.700 2.700 0 0 1 6 3a2.700 2.700 0 0 1 5.400 1c0 2.200-1.600 4-5.400 7.200Z"/>', '<path d="M6 .5 11.500 6 6 11.500.5 6Z"/>'], R = G.RUMMI;       // um desenho por cor, para quem não distingue bem as cores
  G.desenho = function (p) { return R.coringa(p) ? '<svg viewBox="0 0 24 24" class="cg" aria-hidden="true"><path fill="currentColor" d="m12 1.500 3.200 6.900 7.500.9-5.600 5.100 1.500 7.400L12 18l-6.600 3.800 1.500-7.400L1.300 9.300l7.500-.9Z"/></svg>' : '<b>' + R.valor(p) + '</b><svg viewBox="0 0 12 12" aria-hidden="true" fill="currentColor">' + F[R.cor(p)] + '</svg>'; };
  G.classe = function (p) { return 'pc ' + (R.coringa(p) ? 'cj' : 'c' + R.cor(p)); };
  G.rosto = function (b) { var i = ELENCO.map(function (x) { return x[0]; }).indexOf(b); return '<i class="rosto" style="background-position:' + (i * 100 / 17).toFixed(3) + '% 0"></i>'; };
  G.esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  // cada peça é sempre o mesmo elemento na página; muda() troca as peças de lugar e anima do lugar antigo para o novo
  G.Pecas = function (tag) {
    var E = {}, calmo = G.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    var Q = { el: function (p) { var e = E[p]; if (!e) { e = E[p] = document.createElement(tag); e.className = classe(p); e.dataset.p = p; e.innerHTML = desenho(p); e.setAttribute('aria-label', R.nome(p)); if (tag === 'button') e.type = 'button'; } return e; } };
    Q.muda = function (faz, novas) {
      var antes = {}, k; for (k in E) if (E[k].isConnected) { var r = E[k].getBoundingClientRect(); if (r.width) antes[k] = r; } faz(); if (calmo || !E[0] && !Object.keys(E).length) return;
      for (k in E) { var e = E[k]; if (!e.isConnected || !e.animate) continue; var b = e.getBoundingClientRect(), a = antes[k]; if (!b.width) continue;
        if (!a) { if (novas) e.animate([{ transform: 'translateY(-60%) scale(1.25)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'ease-out' }); continue; }
        var dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) > 2) e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + a.width / b.width + ')', transformOrigin: '0 0', zIndex: 5 }, { transform: 'none', transformOrigin: '0 0', zIndex: 5 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
    };
    return Q;
  };
})(window);
