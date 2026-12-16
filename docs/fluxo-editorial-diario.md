# Fluxo Simples de Publicação Diária — Guia do Nome Limpo

Este documento define uma rotina **manual, enxuta e verificável** para publicar novos guias educativos no site estático `guiadonomelimpo.com.br`. **Não automatize a geração ou publicação em massa**: o foco é utilidade real, fontes oficiais verificadas e zero promessas enganosas.

---

## 1. Rotina manual para publicar 1 artigo (5 passos)

1. **Escolher 1 pauta da lista editorial abaixo**
   - Verifique se o tema responde a uma dúvida concreta do leitor brasileiro e não duplica um guia já existente.
2. **Validar fontes primárias antes de redigir**
   - Consulte diretamente o texto oficial da norma ou instituição (ex.: `planalto.gov.br`, `bcb.gov.br`, `stj.jus.br`, `consumidor.gov.br`, `febraban.org.br`, `serasa.com.br`, `gov.br`).
   - **Regra de ouro:** não publique percentuais de mercado, prazos legais ou valores de decretos/tarifas que você não tenha acabado de confirmar em fonte oficial.
3. **Criar o arquivo a partir do modelo reutilizável**
   - Copie [`docs/modelo-artigo.html.txt`](modelo-artigo.html.txt) para a raiz do projeto renomeando para `.html` com um slug descritivo em minúsculas e hífens (ex.: `como-ler-relatorio-scr-registrato.html`).
   - Preencha `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph, breadcrumb, corpo do artigo, pelo menos um **exemplo original explicitamente hipotético** e o bloco **Fontes oficiais consultadas**.
   - **Nunca** invente autoria, credenciais técnicas ou datas de revisão que não aconteceram.
   - **Nunca** garanta limpeza de nome, descontos mínimos, aumento de score ou aprovação de crédito.
4. **Criar capa SVG original e acessível**
   - Crie um diagrama vetorial leve (`viewBox="0 0 800 420"`) em `assets/img/capa-<slug>.svg` seguindo a paleta oficial (`#0a1a30`, `#0f2745`, `#2f6fed`, `#1fae6f`).
   - Inclua `role="img"`, `<title>`, `<desc>` dentro do SVG e um `alt` descritivo na tag `<img>` do artigo e dos cards.
   - Não baixe nem copie imagens de terceiros sem licença e origem verificáveis.
5. **Atualizar catálogos e rodar validação local antes de publicar**
   - Adicione o card do artigo na home (`index.html`, se for destaque), no catálogo completo (`todos-os-artigos.html`), na categoria correspondente (`guias-de-renegociacao.html` ou `organizacao-financeira.html`) e adicione a URL canônica ao `sitemap.xml`.
   - Execute localmente:
     ```powershell
     node --test
     ```
   - Faça revisão visual em desktop e em largura estreita (mobile ~360px–390px) antes de subir para produção.

---

## 2. Lista editorial priorizada (backlog de alto valor)

| Prioridade | Tema / Pauta | Categoria | Fontes oficiais para conferir antes de redigir |
| :--- | :--- | :--- | :--- |
| 1 | Como consultar e interpretar o relatório SCR no Registrato do Banco Central | Renegociação | `bcb.gov.br/meubc/relatorioemprestimofinanciamento/` e `bcb.gov.br/estabilidadefinanceira/scr/` |
| 2 | Como funciona a liquidação antecipada de parcelas com redução proporcional de juros (art. 52, § 2º, CDC) | Renegociação | `planalto.gov.br` (Lei nº 8.078/1990) e `bcb.gov.br` |
| 3 | O que checar no contrato de renegociação antes de assinar (multas, juros de mora, baixa da negativação) | Renegociação | `planalto.gov.br` (CDC) e `consumidor.gov.br` |
| 4 | Como abrir uma reclamação bem documentada no Consumidor.gov.br ou Procon quando a baixa não acontece | Segurança | `consumidor.gov.br` e STJ Súmula 548 |
| 5 | Cartão de crédito em atraso: entendendo rotativo, parcelamento da fatura e CET | Organização Financeira | `bcb.gov.br` (regras de cartão/CET e resoluções vigentes do CMN) |
| 6 | Diferença entre cobrança administrativa, protesto em cartório e ação judicial | Renegociação | Legislação federal (`planalto.gov.br`) e tribunais oficiais |
| 7 | Como montar uma reserva de emergência pequena enquanto quita dívidas parceladas | Organização Financeira | Caderno de Educação Financeira (`bcb.gov.br/cidadaniafinanceira`) |
| 8 | Portabilidade de crédito: o que conferir no CET e quais documentos pedir ao banco | Renegociação | `bcb.gov.br` (normas de portabilidade de operações de crédito) |

---

## 3. Checklist rápido de revisão antes de cada publicação

- [ ] Nenhuma afirmação legal ou financeira sem fonte oficial verificada.
- [ ] Todos os exemplos numéricos estão claramente marcados como **hipotéticos / fictícios**.
- [ ] Zero promessas de resultado (desconto garantido, score garantido, aprovação garantida).
- [ ] Diagrama SVG original salvo em `assets/img/` com `alt` descritivo e `<title>`/`<desc>`.
- [ ] `<link rel="canonical">`, `<title>`, `<meta name="description">` e `sitemap.xml` conferidos.
- [ ] Distinção editorial mantida (sem links patrocinados disfarçados de recomendação).
- [ ] `node --test` passou sem falhas.
