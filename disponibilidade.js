// Código da página de disponibilidade (gerado de "Pagina HTML.txt", sem os comentários).
var S = { nomes:[], opcoes:[], ref:'', nome:'', participa:true, motivo:'', ids:[], dias:[], fora:{}, pref:'' };
var ESPERA_MINIMA = 3;   // segundos
var indiceEscolhido  = -1;
var nomesCarregados  = false;
var datasCarregadas  = false;
var esperaCumprida   = false;
var segundosRestantes = 0;
var relogioEspera    = null;
function el(id) { return document.getElementById(id); }
function mostrarErro(txt) { el('erroGeral').innerHTML = '<div class="erro">' + escapar(txt) + '</div>'; }
function limparErro() { el('erroGeral').innerHTML = ''; }
function escapar(txt) {
  return String(txt).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function irPara(n) {
  limparErro();
  var passos = document.querySelectorAll('.passo');
  for (var i = 0; i < passos.length; i++) passos[i].className = 'passo';
  el('p' + n).className = 'passo on';
  window.scrollTo(0, 0);
}
google.script.run
  .withSuccessHandler(function (d) {
    if (d.fechado) { mostrarFechado(d); return; }
    S.nomes = d.nomes;
    S.opcoes = d.opcoes;
    S.ref = d.ref;
    el('subtitulo').textContent = 'Escala de ' + d.nomeMes + ' de ' + d.ano;
    nomesCarregados = true;
    el('busca').disabled = false;
    el('busca').placeholder = 'Digite seu nome para localizá-lo na relação';
    desenharNomes('');
  })
  .withFailureHandler(function (e) {
    el('subtitulo').textContent = '';
    el('listaNomes').innerHTML = '';
    mostrarErro((e && e.message) || 'Não foi possível carregar as informações. Comunique o coordenador da escala.');
  })
  .dispDadosIniciais();
function mostrarFechado(d) {
  el('subtitulo').textContent = 'Escala de ' + d.nomeMes + ' de ' + d.ano;
  if (d.fechado === 'antes') {
    el('fechadoTitulo').textContent = 'O período para envio das disponibilidades ainda não começou.';
    el('fechadoDetalhe').textContent = 'As respostas serão aceitas de ' + d.inicio + ' a ' + d.fim + '.';
  } else {
    el('fechadoTitulo').textContent = 'O período para envio das disponibilidades foi encerrado.';
    el('fechadoDetalhe').textContent = 'As respostas foram aceitas até ' + d.fim +
                                       '. Em caso de dúvida, comunique o coordenador da escala.';
  }
  irPara('fechado');
}
function desenharNomes(filtro) {
  if (!nomesCarregados) return;
  var f = filtro.toLowerCase().trim();
  var html = '';
  for (var i = 0; i < S.nomes.length; i++) {
    var n = S.nomes[i];
    if (f && n.toLowerCase().indexOf(f) < 0) continue;
    html += '<button onclick="escolherNome(' + i + ')">' + escapar(n) + '</button>';
  }
  el('listaNomes').innerHTML = html || '<div class="carregando">Nenhum nome corresponde à busca.</div>';
}
el('busca').addEventListener('input', function () { desenharNomes(this.value); });
function escolherNome(i) {
  el('nomeConfirma').textContent = S.nomes[i];
  indiceEscolhido = i;
  irPara('confirma');
}
function confirmarNome() {
  if (indiceEscolhido < 0) { irPara(0); return; }
  S.nome = S.nomes[indiceEscolhido];
  S.ids = []; S.fora = {}; S.pref = ''; S.motivo = '';
  el('motivo').value = '';
  el('titulo').textContent = S.nome;
  irPara(1);
}
function responderParticipa(v) {
  S.participa = v;
  if (!v) { conferirMotivo(); irPara('motivo'); return; }
  desenharCartoes();
  irPara(2);
}
el('motivo').addEventListener('input', conferirMotivo);
function conferirMotivo() {
  S.motivo = el('motivo').value;
  el('btnMotivo').disabled = S.motivo.trim().length < 5;
}
function desenharCartoes() {
  var html = '';
  for (var i = 0; i < S.opcoes.length; i++) {
    var o = S.opcoes[i];
    var sel = S.ids.indexOf(o.id) >= 0 ? ' sel' : '';
    var larga = o.id === 'dia27' ? ' larga' : '';
    html += '<button class="cartao' + sel + larga + '" onclick="alternar(\'' + o.id + '\', this)">' + escapar(o.rotulo) + '</button>';
  }
  el('cartoes').innerHTML = html;
  el('btnPode').disabled = S.ids.length === 0;
}
function alternar(id, botao) {
  var i = S.ids.indexOf(id);
  if (i >= 0) { S.ids.splice(i, 1); if (S.pref === id) S.pref = ''; }
  else S.ids.push(id);
  if (!botao) { desenharCartoes(); return; }
  var sel = S.ids.indexOf(id) >= 0;
  botao.className = botao.className.replace(/\s*\bsel\b/g, '') + (sel ? ' sel' : '');
  el('btnPode').disabled = S.ids.length === 0;
}
function irDatas() {
  if (S.ids.length === 0) return;
  datasCarregadas = false;
  el('datas').innerHTML = '<div class="carregando">Carregando as datas do mês…</div>';
  el('avisoDatas').innerHTML = '';
  irPara(3);
  iniciarEspera();
  google.script.run
    .withSuccessHandler(function (r) {
      S.dias = r.dias;
      var validos = {};
      S.dias.forEach(function (d) {
        d.horas.forEach(function (h) {
          if (estaFora(d.dia, h)) {
            if (!validos[d.dia]) validos[d.dia] = {};
            validos[d.dia][h] = true;
          }
        });
      });
      S.fora = validos;
      datasCarregadas = true;
      desenharDatas();
    })
    .withFailureHandler(function (e) {
      el('datas').innerHTML = '';
      mostrarErro((e && e.message) || 'Não foi possível carregar as datas. Tente novamente.');
    })
    .dispPrevia(S.ids);
}
function estaFora(dia, hora) {
  return !!(S.fora[dia] && S.fora[dia][hora]);
}
function horasForaDoDia(d) {
  return d.horas.filter(function (h) { return estaFora(d.dia, h); });
}
function ehExposicao(dia, hora) { return dia === 27 && hora === '14h'; }
function montarCartoes() {
  var out = [];
  S.dias.forEach(function (d) {
    var todas = d.todas || d.horas;
    var expo  = todas.filter(function (h) { return ehExposicao(d.dia, h); });
    var resto = todas.filter(function (h) { return !ehExposicao(d.dia, h); });
    if (expo.length)  out.push({ d: d, todas: expo,  exposicao: true });
    if (resto.length) out.push({ d: d, todas: resto, exposicao: false });
  });
  out.forEach(function (c) {
    var esp = c.d.especiais || [];
    c.especiais = c.todas.filter(function (h) { return esp.indexOf(h) >= 0; });
    c.horas     = c.todas.filter(function (h) { return esp.indexOf(h) < 0; });
  });
  return out;
}
function desenharDatas() {
  if (S.dias.length === 0) {
    el('datas').innerHTML = '<div class="aviso">Nenhuma missa nesses dias. Volte e revise.</div>';
    conferirLimite();
    return;
  }
  S.cartoes = montarCartoes();
  var html = '';
  for (var i = 0; i < S.cartoes.length; i++) {
    var c = S.cartoes[i], d = c.d;
    var rotulo = d.rotuloDia + ' ' + (d.dia < 10 ? '0' + d.dia : d.dia);
    if (c.horas.length === 0) {
      html += '<div class="dia especial"><div class="cab"><span>' +
              (c.exposicao ? 'Exposição do Santíssimo<span class="det">' + rotulo + ' · Escala especial</span>'
                           : rotulo + '<span class="det">Escala especial</span>') +
              '</span><span class="marca">🔒</span></div></div>';
      continue;
    }
    var bloqueadas = c.horas.filter(function (h) { return estaFora(d.dia, h); });
    var tudo   = bloqueadas.length === c.horas.length;
    var estado = bloqueadas.length === 0 ? '' : (tudo ? ' fora' : ' parcial');
    var marca  = bloqueadas.length === 0 ? '✓' : (tudo ? '✕' : '');
    var hora1 = c.todas.length === 1 ? ' · ' + c.todas[0] : '';
    var titulo = c.exposicao
      ? 'Exposição do Santíssimo<span class="det">' + rotulo + hora1 + '</span>'
      : rotulo + hora1;
    html += '<div class="dia' + estado + (c.exposicao ? ' exposicao' : '') + '">' +
            '<button class="cab" onclick="alternarCartao(' + i + ')">' +
            '<span>' + titulo + '</span><span class="marca">' + marca + '</span></button>';
    if (c.todas.length > 1) {
      html += '<div class="horas">';
      for (var j = 0; j < c.todas.length; j++) {
        var h = c.todas[j];
        if (c.especiais.indexOf(h) >= 0) {
          html += '<div class="hora especial">🔒<span class="tag-especial">Escala especial</span></div>';
          continue;
        }
        var fora = estaFora(d.dia, h);
        html += '<button class="hora' + (fora ? ' fora' : '') +
                '" onclick="alternarMissa(' + d.dia + ', \'' + h + '\')">' + (fora ? '✕ ' : '') + h + '</button>';
      }
      html += '</div>';
    }
    html += '</div>';
  }
  el('datas').innerHTML = html;
  conferirLimite();
}
function alternarMissa(dia, hora) {
  if (estaFora(dia, hora)) {
    delete S.fora[dia][hora];
    if (Object.keys(S.fora[dia]).length === 0) delete S.fora[dia];
  } else {
    if (!S.fora[dia]) S.fora[dia] = {};
    S.fora[dia][hora] = true;
  }
  desenharDatas();
}
function alternarCartao(i) {
  var c = S.cartoes[i];
  if (!c) return;
  var dia = c.d.dia;
  var todasFora = c.horas.every(function (h) { return estaFora(dia, h); });
  c.horas.forEach(function (h) {
    if (todasFora) { if (S.fora[dia]) delete S.fora[dia][h]; }
    else { if (!S.fora[dia]) S.fora[dia] = {}; S.fora[dia][h] = true; }
  });
  if (S.fora[dia] && Object.keys(S.fora[dia]).length === 0) delete S.fora[dia];
  desenharDatas();
}
function regrasBloqueio() {
  var inteiros = [], soltas = [];
  S.dias.forEach(function (d) {
    var bloqueadas = horasForaDoDia(d);
    if (bloqueadas.length === 0) return;
    if (bloqueadas.length === d.horas.length) inteiros.push(d.dia);
    else bloqueadas.forEach(function (h) { soltas.push(d.dia + ' ' + h); });
  });
  return comprimirDatas(inteiros).concat(soltas);
}
function comprimirDatas(dias) {
  var o = dias.slice().sort(function (a, b) { return a - b; });
  var out = []; var i = 0;
  while (i < o.length) {
    var j = i;
    while (j + 1 < o.length && o[j + 1] === o[j] + 1) j++;
    out.push(j > i ? (o[i] + ' a ' + o[j]) : String(o[i]));
    i = j + 1;
  }
  return out;
}
function limiteEstourado() {
  return regrasBloqueio().length > 27;
}
function conferirLimite() {
  el('avisoDatas').innerHTML = limiteEstourado()
    ? '<div class="aviso">Missas demais marcadas. Desmarque algumas.</div>'
    : '';
  atualizarBotaoDatas();
}
function atualizarBotaoDatas() {
  var btn = el('btnDatas');
  if (!datasCarregadas) {
    btn.disabled = true;
    btn.textContent = 'Carregando…';
    return;
  }
  if (!esperaCumprida) {
    btn.disabled = true;
    btn.textContent = 'Aguarde ' + segundosRestantes + 's';
    return;
  }
  btn.textContent = 'Continuar';
  btn.disabled = limiteEstourado();
}
function iniciarEspera() {
  if (relogioEspera) clearInterval(relogioEspera);
  esperaCumprida = false;
  segundosRestantes = ESPERA_MINIMA;
  atualizarBotaoDatas();
  relogioEspera = setInterval(function () {
    segundosRestantes--;
    if (segundosRestantes <= 0) {
      clearInterval(relogioEspera);
      relogioEspera = null;
      esperaCumprida = true;
    }
    atualizarBotaoDatas();
  }, 1000);
}
function irPreferencia() {
  var html = '';
  for (var i = 0; i < S.opcoes.length; i++) {
    var o = S.opcoes[i];
    if (S.ids.indexOf(o.id) < 0) continue;
    var sel = S.pref === o.id ? ' sel' : '';
    html += '<button class="cartao' + sel + '" data-id="' + o.id + '" onclick="escolherPref(\'' + o.id + '\')">' + escapar(o.rotulo) + '</button>';
  }
  el('prefs').innerHTML = html;
  irPara(4);
}
var pedidoPrevia = 0;
function irConfirmar() {
  var meu = ++pedidoPrevia;   // ignora a resposta de uma prévia antiga se a pessoa voltar e mudar algo
  var btn = el('btnEnviar');
  btn.disabled = true;
  el('resumo').innerHTML = '<div class="carregando">Montando o calendário…</div>';
  irPara(5);
  google.script.run
    .withSuccessHandler(function (r) {
      if (meu !== pedidoPrevia) return;
      el('resumo').innerHTML = r.html;
      btn.disabled = false;
    })
    .withFailureHandler(function (e) {
      if (meu !== pedidoPrevia) return;
      desenharResumo();
      btn.disabled = false;
      mostrarErro((e && e.message) || 'Não foi possível montar o calendário. Confira o resumo abaixo.');
    })
    .dispPreviaComprovante({
      nome: S.nome, ref: S.ref, ids: S.ids, bloqueios: montarBloqueios(), preferencia: S.pref
    });
}
function escolherPref(id) {
  S.pref = (S.pref === id) ? '' : id;
  var botoes = el('prefs').querySelectorAll('button');
  for (var i = 0; i < botoes.length; i++) {
    botoes[i].className = 'cartao' + (botoes[i].getAttribute('data-id') === S.pref ? ' sel' : '');
  }
}
function rotuloDe(id) {
  for (var i = 0; i < S.opcoes.length; i++) if (S.opcoes[i].id === id) return S.opcoes[i].rotulo;
  return id;
}
function descreverBloqueios() {
  var partes = [];
  S.dias.forEach(function (d) {
    var bloqueadas = horasForaDoDia(d);
    if (bloqueadas.length === 0) return;
    var temExpo = bloqueadas.some(function (h) { return ehExposicao(d.dia, h); });
    if (temExpo) {
      partes.push(d.dia + ' (' + juntar(bloqueadas.map(function (h) {
        return ehExposicao(d.dia, h) ? 'Exposição do Santíssimo ' + h : h;
      })) + ')');
      return;
    }
    partes.push(bloqueadas.length === d.horas.length
      ? String(d.dia)
      : d.dia + ' (' + juntar(bloqueadas) + ')');
  });
  return partes;
}
function montarBloqueios() {
  var out = [];
  S.dias.forEach(function (d) {
    var bloqueadas = horasForaDoDia(d);
    if (bloqueadas.length > 0) out.push({ dia: d.dia, horas: bloqueadas });
  });
  return out;
}
function desenharResumo() {
  var bloqueados = descreverBloqueios();
  var itens = [
    ['Disponível em', juntar(S.ids.map(rotuloDe))],
    ['Missas indisponíveis', bloqueados.length ? juntar(bloqueados) : 'Nenhuma']
  ];
  if (S.pref) itens.push(['Preferência', rotuloDe(S.pref)]);
  el('resumo').innerHTML = '<div class="resumo" id="resumoSimples" style="margin:0;"></div>';
  var alvo = el('resumoSimples');
  itens.forEach(function (par) {
    var item   = document.createElement('div');
    item.className = 'item';
    var rotulo = document.createElement('span');
    rotulo.className = 'rot';
    rotulo.textContent = par[0];
    var valor  = document.createElement('span');
    valor.textContent = par[1];
    item.appendChild(rotulo);
    item.appendChild(valor);
    alvo.appendChild(item);
  });
}
function juntar(lista) {
  if (lista.length === 0) return '';
  if (lista.length === 1) return String(lista[0]);
  return lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1];
}
function enviar(idBotao) {
  limparErro();
  var botao  = el(idBotao);
  var rotulo = botao.textContent;
  botao.disabled = true;
  botao.textContent = 'Enviando…';
  google.script.run
    .withSuccessHandler(function (r) {
      botao.disabled = false;
      botao.textContent = rotulo;
      el('msgFim').textContent = r.mensagem;
      mostrarComprovante(r);
      irPara(6);
    })
    .withFailureHandler(function (e) {
      botao.disabled = false;
      botao.textContent = rotulo;
      mostrarErro((e && e.message) || 'Não foi possível registrar sua resposta. Tente novamente.');
    })
    .dispSalvar({
      nome: S.nome,
      ref: S.ref,
      participa: S.participa,
      motivo: S.motivo,
      ids: S.ids,
      bloqueios: montarBloqueios(),
      preferencia: S.pref
    });
}
function mostrarComprovante(r) {
  var e = r.email || {};
  var aviso = '';
  if (e.situacao === 'enviado') {
    aviso = '<div class="ok-email">📧 Enviamos este comprovante para <b>' + escapar(e.para) + '</b>.</div>';
  } else if (e.situacao === 'sem-cadastro') {
    aviso = '<div class="aviso">Você ainda não tem e-mail cadastrado. Tire um print desta tela para guardar sua resposta' +
            (e.link ? ', e <a href="' + escapar(e.link) + '" target="_blank">cadastre seu e-mail</a> ' +
                      'para receber o comprovante das próximas respostas.' : '.') + '</div>';
  } else if (e.situacao === 'falha') {
    aviso = '<div class="aviso">Não foi possível enviar o comprovante por e-mail agora. ' +
            'Tire um print desta tela para guardar sua resposta.</div>';
  }
  el('avisoEmail').innerHTML = aviso;
  el('comprovante').innerHTML = r.comprovanteHtml || '';
  el('tituloComprovante').style.display = r.comprovanteHtml ? 'block' : 'none';
}
function novaResposta() {
  S.nome = ''; S.participa = true; S.motivo = '';
  S.ids = []; S.dias = []; S.fora = {}; S.pref = '';
  indiceEscolhido = -1;
  el('motivo').value = '';
  el('busca').value = '';
  el('titulo').textContent = 'Disponibilidade';
  el('msgFim').textContent = '';
  el('avisoEmail').innerHTML = '';
  el('comprovante').innerHTML = '';
  el('tituloComprovante').style.display = 'none';
  desenharNomes('');
  irPara(0);
}
