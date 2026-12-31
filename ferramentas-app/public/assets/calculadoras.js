/* ==========================================================================
   Guia do Nome Limpo — Motor de Calculadoras (entrada brasileira + defensivo)
   Execução 100% local no navegador. Compatível com Node.js para testes.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    if (location.origin !== "https://ferramentas.guiadonomelimpo.com.br") { var main = document.getElementById("conteudo-principal"); if(main)main.replaceChildren(document.createTextNode("Use o domínio oficial das ferramentas.")); return; }
    root.GNLCalculadoras = factory();
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
          root.GNLCalculadoras.bindDOM();
        });
      } else {
        root.GNLCalculadoras.bindDOM();
      }
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var MAX_VALOR_MONETARIO = 100000000; // R$ 100 milhões (limite defensivo para finanças pessoais)
  var MAX_PARCELAS = 360;

  function arredondar2(valor) {
    return Math.round((valor + Number.EPSILON) * 100) / 100;
  }

  /**
   * Interpreta números digitados em formato brasileiro ou decimal padrão.
   * Exemplos aceitos (currency): "3200", "3.200", "3.200,50", "R$ 1.250,00", "3200.50"
   * Exemplos aceitos (percent): "45", "45,5", "45.5%", "0"
   * Exemplos aceitos (integer): "12", "1"
   */
  function parseNumeroBR(raw, opcoes) {
    var modo = (opcoes && opcoes.mode) || 'currency';

    if (typeof raw === 'number') {
      if (!Number.isFinite(raw)) return null;
      if (modo === 'integer' && !Number.isInteger(raw)) return null;
      return raw;
    }

    if (typeof raw !== 'string') return null;

    var texto = raw
      .replace(/\u00A0/g, ' ')
      .trim()
      .replace(/^R\$\s*/i, '')
      .replace(/%\s*$/g, '')
      .replace(/\s+/g, '');

    if (!texto) return null;

    // Aceita apenas dígitos, sinais no início, ponto e vírgula
    if (!/^[+-]?[\d.,]+$/.test(texto)) return null;

    var sinal = 1;
    if (texto[0] === '-') {
      sinal = -1;
      texto = texto.slice(1);
    } else if (texto[0] === '+') {
      texto = texto.slice(1);
    }

    if (!texto || !/\d/.test(texto)) return null;

    if (modo === 'integer') {
      if (!/^\d+$/.test(texto)) return null;
      var inteiro = Number(texto) * sinal;
      return Number.isSafeInteger(inteiro) ? inteiro : null;
    }

    var qtdVirgulas = (texto.match(/,/g) || []).length;
    var qtdPontos = (texto.match(/\./g) || []).length;

    if (qtdVirgulas > 1) return null;

    var normalizado;

    if (qtdVirgulas === 1) {
      var partes = texto.split(',');
      var parteInteira = partes[0];
      var parteDecimal = partes[1];

      if (!parteInteira || !parteDecimal || !/^\d+$/.test(parteDecimal)) {
        return null;
      }

      if (parteInteira.indexOf('.') !== -1) {
        // Exige agrupamento de milhar válido no padrão brasileiro (ex.: 1.234.567)
        if (!/^\d{1,3}(\.\d{3})+$/.test(parteInteira)) return null;
        parteInteira = parteInteira.replace(/\./g, '');
      } else if (!/^\d+$/.test(parteInteira)) {
        return null;
      }

      normalizado = parteInteira + '.' + parteDecimal;
    } else if (qtdPontos > 1) {
      // Múltiplos pontos só são válidos como separador de milhar (ex.: 1.250.000)
      if (!/^\d{1,3}(\.\d{3})+$/.test(texto)) return null;
      normalizado = texto.replace(/\./g, '');
    } else if (qtdPontos === 1) {
      var p = texto.split('.');
      if (!p[0] || !p[1] || !/^\d+$/.test(p[0]) || !/^\d+$/.test(p[1])) {
        return null;
      }
      // Em valores monetários brasileiros, "3.200" (1-3 dígitos + "." + 3 dígitos) representa milhar
      if (modo === 'currency' && p[0].length <= 3 && p[1].length === 3 && p[0] !== '0') {
        normalizado = p[0] + p[1];
      } else {
        normalizado = p[0] + '.' + p[1];
      }
    } else {
      if (!/^\d+$/.test(texto)) return null;
      normalizado = texto;
    }

    var numero = Number(normalizado) * sinal;
    return Number.isFinite(numero) ? numero : null;
  }

  function formatarMoedaBR(valor) {
    var numero = Number.isFinite(valor) ? valor : 0;
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(numero).replace(/\u00A0/g, ' ');
  }

  function formatarPercentualBR(valor) {
    var numero = Number.isFinite(valor) ? valor : 0;
    return new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(numero) + '%';
  }

  /**
   * 1. Calculadora de Desconto à Vista
   */
  function calcularDescontoAVista(entrada) {
    var valorOriginal = parseNumeroBR(entrada && entrada.valorOriginal, { mode: 'currency' });
    var percentualDesconto = parseNumeroBR(entrada && entrada.percentualDesconto, { mode: 'percent' });

    if (valorOriginal === null) {
      return { ok: false, erro: 'Informe um valor original válido (ex.: 3.200,00).' };
    }
    if (valorOriginal <= 0) {
      return { ok: false, erro: 'O valor original da dívida deve ser maior que zero.' };
    }
    if (valorOriginal > MAX_VALOR_MONETARIO) {
      return { ok: false, erro: 'Informe um valor original de até R$ 100.000.000,00.' };
    }
    if (percentualDesconto === null) {
      return { ok: false, erro: 'Informe um percentual de desconto válido (ex.: 45 ou 45,5).' };
    }
    if (percentualDesconto < 0 || percentualDesconto > 100) {
      return { ok: false, erro: 'O desconto deve ficar entre 0% e 100%.' };
    }

    var valorOriginalLimpo = arredondar2(valorOriginal);
    var valorDesconto = arredondar2(valorOriginalLimpo * (percentualDesconto / 100));
    var valorFinal = arredondar2(valorOriginalLimpo - valorDesconto);

    return {
      ok: true,
      valorOriginal: valorOriginalLimpo,
      percentualDesconto: arredondar2(percentualDesconto),
      valorDesconto: valorDesconto,
      valorFinal: valorFinal
    };
  }

  /**
   * 2. Comparador: Custo Total à Vista vs. Parcelado
   */
  function compararAVistaVsParcelado(entrada) {
    var valorAVista = parseNumeroBR(entrada && entrada.valorAVista, { mode: 'currency' });
    var rawEntrada = entrada && entrada.valorEntrada;
    var valorEntrada = (rawEntrada === '' || rawEntrada === undefined || rawEntrada === null)
      ? 0
      : parseNumeroBR(rawEntrada, { mode: 'currency' });
    var numeroParcelas = parseNumeroBR(entrada && entrada.numeroParcelas, { mode: 'integer' });
    var valorParcela = parseNumeroBR(entrada && entrada.valorParcela, { mode: 'currency' });

    if (valorAVista === null || valorAVista <= 0) {
      return { ok: false, erro: 'Informe um valor válido para a proposta à vista (maior que zero).' };
    }
    if (valorAVista > MAX_VALOR_MONETARIO) {
      return { ok: false, erro: 'O valor à vista excede o limite aceito pela simulação.' };
    }
    if (valorEntrada === null || valorEntrada < 0) {
      return { ok: false, erro: 'O valor de entrada deve ser zero ou um número positivo válido.' };
    }
    if (valorEntrada > MAX_VALOR_MONETARIO) {
      return { ok: false, erro: 'O valor de entrada excede o limite aceito pela simulação.' };
    }
    if (numeroParcelas === null || numeroParcelas < 1 || numeroParcelas > MAX_PARCELAS) {
      return { ok: false, erro: 'Informe uma quantidade inteira de parcelas entre 1 e 360.' };
    }
    if (valorParcela === null || valorParcela <= 0) {
      return { ok: false, erro: 'Informe um valor de parcela mensal maior que zero.' };
    }
    if (valorParcela > MAX_VALOR_MONETARIO) {
      return { ok: false, erro: 'O valor da parcela excede o limite aceito pela simulação.' };
    }

    var totalParcelas = arredondar2(numeroParcelas * valorParcela);
    var totalParcelado = arredondar2(valorEntrada + totalParcelas);
    var diferencaReais = arredondar2(totalParcelado - valorAVista);
    var diferencaPercentual = arredondar2((diferencaReais / valorAVista) * 100);

    var cenario = 'equivalente';
    var resumo = 'As duas propostas têm o mesmo desembolso total. Avalie o impacto no caixa mensal antes de decidir.';

    if (diferencaReais > 0) {
      cenario = 'parcelado_mais_caro';
      resumo = 'O parcelamento custa ' + formatarMoedaBR(diferencaReais) + ' a mais (' +
        formatarPercentualBR(diferencaPercentual) + ') do que a proposta à vista. Compare esse custo extra com a sua folga mensal.';
    } else if (diferencaReais < 0) {
      cenario = 'parcelado_menor';
      resumo = 'A soma informada no parcelamento ficou ' + formatarMoedaBR(Math.abs(diferencaReais)) +
        ' abaixo do valor à vista. Confira na proposta oficial se há entrada, tarifas ou encargos não incluídos.';
    }

    return {
      ok: true,
      valorAVista: arredondar2(valorAVista),
      valorEntrada: arredondar2(valorEntrada),
      numeroParcelas: numeroParcelas,
      valorParcela: arredondar2(valorParcela),
      totalParcelas: totalParcelas,
      totalParcelado: totalParcelado,
      diferencaReais: diferencaReais,
      diferencaPercentual: diferencaPercentual,
      cenario: cenario,
      resumo: resumo
    };
  }

  /**
   * 3. Calculadora de Margem Mensal antes de Aceitar Proposta
   */
  function calcularMargemMensal(entrada) {
    var rendaLiquida = parseNumeroBR(entrada && entrada.rendaLiquida, { mode: 'currency' });
    var despesasEssenciais = parseNumeroBR(entrada && entrada.despesasEssenciais, { mode: 'currency' });
    var rawReserva = entrada && entrada.reservaPercentual;
    var reservaPercentual = (rawReserva === '' || rawReserva === undefined || rawReserva === null)
      ? 10
      : parseNumeroBR(rawReserva, { mode: 'percent' });

    if (rendaLiquida === null || rendaLiquida <= 0) {
      return { ok: false, erro: 'Informe sua renda mensal líquida (maior que zero).' };
    }
    if (rendaLiquida > MAX_VALOR_MONETARIO) {
      return { ok: false, erro: 'A renda informada excede o limite aceito pela simulação.' };
    }
    if (despesasEssenciais === null || despesasEssenciais < 0) {
      return { ok: false, erro: 'Informe o total de despesas essenciais (zero ou valor positivo).' };
    }
    if (despesasEssenciais > MAX_VALOR_MONETARIO) {
      return { ok: false, erro: 'As despesas informadas excedem o limite aceito pela simulação.' };
    }
    if (reservaPercentual === null || reservaPercentual < 0 || reservaPercentual > 50) {
      return { ok: false, erro: 'A folga para imprevistos deve ficar entre 0% e 50% do saldo livre.' };
    }

    var rendaLimpa = arredondar2(rendaLiquida);
    var despesasLimpas = arredondar2(despesasEssenciais);
    var saldoAposEssenciais = arredondar2(rendaLimpa - despesasLimpas);
    var comprometimentoEssenciaisPct = arredondar2((despesasLimpas / rendaLimpa) * 100);

    if (saldoAposEssenciais <= 0) {
      return {
        ok: true,
        deficit: true,
        rendaLiquida: rendaLimpa,
        despesasEssenciais: despesasLimpas,
        saldoAposEssenciais: saldoAposEssenciais,
        reservaPercentual: arredondar2(reservaPercentual),
        reservaSugerida: 0,
        margemAcordo: 0,
        comprometimentoEssenciaisPct: comprometimentoEssenciaisPct,
        resumo: 'No cenário informado, as despesas essenciais igualam ou superam a renda líquida. Assumir uma parcela agora traz alto risco de quebra de acordo; priorize revisar gastos, buscar orientação no Procon ou avaliar a conciliação global prevista na Lei nº 14.181/2021.'
      };
    }

    var reservaSugerida = arredondar2(saldoAposEssenciais * (reservaPercentual / 100));
    var margemAcordo = arredondar2(saldoAposEssenciais - reservaSugerida);

    return {
      ok: true,
      deficit: false,
      rendaLiquida: rendaLimpa,
      despesasEssenciais: despesasLimpas,
      saldoAposEssenciais: saldoAposEssenciais,
      reservaPercentual: arredondar2(reservaPercentual),
      reservaSugerida: reservaSugerida,
      margemAcordo: margemAcordo,
      comprometimentoEssenciaisPct: comprometimentoEssenciaisPct,
      resumo: 'Após despesas essenciais e uma folga de ' + formatarPercentualBR(reservaPercentual) +
        ' sobre o saldo livre para imprevistos, o teto ilustrativo para parcelas mensais fica em ' +
        formatarMoedaBR(margemAcordo) + '.'
    };
  }

  /**
   * Conexão com formulários no DOM (Home e Calculadoras)
   */
  function setTexto(id, texto) {
    var el = document.getElementById(id);
    if (el) el.textContent = texto;
  }

  function mostrarErro(id, mensagem) {
    var el = document.getElementById(id);
    if (!el) return;
    if (mensagem) {
      el.textContent = mensagem;
      el.classList.add('visible');
    } else {
      el.textContent = '';
      el.classList.remove('visible');
    }
  }

  function bindCalculadoraDesconto() {
    var inputValor = document.getElementById('valorDivida');
    var inputDesconto = document.getElementById('desconto');
    if (!inputValor || !inputDesconto) return;

    function executar() {
      var res = calcularDescontoAVista({
        valorOriginal: inputValor.value,
        percentualDesconto: inputDesconto.value
      });

      if (!res.ok) {
        mostrarErro('erroDesconto', res.erro);
        setTexto('resultadoAcordo', '—');
        setTexto('resultadoEconomia', '—');
        return;
      }

      mostrarErro('erroDesconto', '');
      setTexto('resultadoAcordo', formatarMoedaBR(res.valorFinal));
      setTexto('resultadoEconomia', formatarMoedaBR(res.valorDesconto) + ' (' + formatarPercentualBR(res.percentualDesconto) + ')');
    }

    var btn = document.getElementById('btnCalcular');
    if (btn) btn.addEventListener('click', executar);
    inputValor.addEventListener('input', executar);
    inputDesconto.addEventListener('input', executar);
    executar();
  }

  function bindComparadorParcelamento() {
    var inputAVista = document.getElementById('compAVista');
    var inputEntrada = document.getElementById('compEntrada');
    var inputParcelas = document.getElementById('compParcelas');
    var inputValorParcela = document.getElementById('compValorParcela');
    if (!inputAVista || !inputParcelas || !inputValorParcela) return;

    function executar() {
      var res = compararAVistaVsParcelado({
        valorAVista: inputAVista.value,
        valorEntrada: inputEntrada ? inputEntrada.value : 0,
        numeroParcelas: inputParcelas.value,
        valorParcela: inputValorParcela.value
      });

      var box = document.getElementById('boxCompResultado');
      if (!res.ok) {
        mostrarErro('erroComparador', res.erro);
        setTexto('compTotalParcelado', '—');
        setTexto('compDiferenca', '—');
        setTexto('compResumo', 'Corrija os campos acima para visualizar a comparação.');
        if (box) box.className = 'calc-result';
        return;
      }

      mostrarErro('erroComparador', '');
      setTexto('compTotalParcelado', formatarMoedaBR(res.totalParcelado));
      var sinal = res.diferencaReais > 0 ? '+' : '';
      setTexto('compDiferenca', sinal + formatarMoedaBR(res.diferencaReais) + ' (' + sinal + formatarPercentualBR(res.diferencaPercentual) + ')');
      setTexto('compResumo', res.resumo);
      if (box) {
        box.className = res.cenario === 'parcelado_mais_caro' ? 'calc-result warn' : 'calc-result';
      }
    }

    var btn = document.getElementById('btnComparar');
    if (btn) btn.addEventListener('click', executar);
    [inputAVista, inputEntrada, inputParcelas, inputValorParcela].forEach(function (el) {
      if (el) el.addEventListener('input', executar);
    });
    executar();
  }

  function bindCalculadoraMargem() {
    var inputRenda = document.getElementById('margemRenda');
    var inputDespesas = document.getElementById('margemDespesas');
    var inputReserva = document.getElementById('margemReserva');
    if (!inputRenda || !inputDespesas) return;

    function executar() {
      var res = calcularMargemMensal({
        rendaLiquida: inputRenda.value,
        despesasEssenciais: inputDespesas.value,
        reservaPercentual: inputReserva ? inputReserva.value : 10
      });

      var box = document.getElementById('boxMargemResultado');
      if (!res.ok) {
        mostrarErro('erroMargem', res.erro);
        setTexto('margemSaldoLivre', '—');
        setTexto('margemReservaValor', '—');
        setTexto('margemTetoAcordo', '—');
        setTexto('margemResumo', 'Corrija os campos acima para simular sua margem mensal.');
        if (box) box.className = 'calc-result';
        return;
      }

      mostrarErro('erroMargem', '');
      setTexto('margemSaldoLivre', formatarMoedaBR(res.saldoAposEssenciais));
      setTexto('margemReservaValor', formatarMoedaBR(res.reservaSugerida));
      setTexto('margemTetoAcordo', formatarMoedaBR(res.margemAcordo));
      setTexto('margemResumo', res.resumo);
      if (box) {
        box.className = res.deficit ? 'calc-result danger' : 'calc-result';
      }
    }

    var btn = document.getElementById('btnCalcularMargem');
    if (btn) btn.addEventListener('click', executar);
    [inputRenda, inputDespesas, inputReserva].forEach(function (el) {
      if (el) el.addEventListener('input', executar);
    });
    executar();
  }

  function bindDOM() {
    bindCalculadoraDesconto();
    bindComparadorParcelamento();
    bindCalculadoraMargem();
  }

  return {
    parseNumeroBR: parseNumeroBR,
    formatarMoedaBR: formatarMoedaBR,
    formatarPercentualBR: formatarPercentualBR,
    calcularDescontoAVista: calcularDescontoAVista,
    compararAVistaVsParcelado: compararAVistaVsParcelado,
    calcularMargemMensal: calcularMargemMensal,
    bindDOM: bindDOM
  };
});
