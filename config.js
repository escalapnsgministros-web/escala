// Endereço do app da Web no Apps Script (termina em /exec).
// Se a implantação mudar, troque SÓ esta linha. O link dos ministros continua o mesmo.
var API_URL = 'https://script.google.com/macros/s/AKfycbxqOhEsw72GsMHpV_0ZgpMeuplITTuzdjDV_C428i2F6XL1tynUQ1wxvsxzPmbYt64y/exec';

// ── Daqui para baixo não precisa mexer ─────────────────────
// Faz o papel do google.script.run fora do Google: as páginas são iguais às
// do Apps Script, só o transporte muda. credentials 'omit' = a conta Google
// de quem abriu nunca entra no pedido.
(function () {
  var ACOES = ['dispDadosIniciais', 'dispPrevia', 'dispPreviaComprovante', 'dispSalvar',
               'emailDadosIniciais', 'emailCadastrar'];
  var SEM_CONEXAO = 'Não foi possível falar com o sistema da escala. Verifique sua internet e tente novamente.';

  function chamar(acao, dados, certo, errado) {
    if (API_URL.slice(-5) !== '/exec') {
      errado(new Error('O endereço do sistema ainda não foi configurado. Comunique o coordenador da escala.'));
      return;
    }
    fetch(API_URL, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ acao: acao, dados: dados })
    })
      .then(function (r) { return r.json(); })
      .then(function (r) { return r; }, function () { return { ok: false, erro: SEM_CONEXAO }; })
      .then(function (r) {
        if (r.ok) certo(r.resultado);
        else errado(new Error(r.erro));
      });
  }

  function novoPedido() {
    var certo = function () {}, errado = function () {};
    var p = {
      withSuccessHandler: function (f) { certo = f; return p; },
      withFailureHandler: function (f) { errado = f; return p; }
    };
    ACOES.forEach(function (acao) {
      p[acao] = function (dados) { chamar(acao, dados, certo, errado); };
    });
    return p;
  }

  window.google = { script: {} };
  Object.defineProperty(window.google.script, 'run', { get: novoPedido });
})();
