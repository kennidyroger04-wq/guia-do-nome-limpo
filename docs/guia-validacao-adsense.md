# Guia de Validação e Prontidão para Revisão — Guia do Nome Limpo

Este documento consolida os resultados da auditoria local realizada nesta versão candidata a produção (`https://guiadonomelimpo.com.br`), os exemplos verificados das calculadoras, o status da verificação em viewport estreita, o checklist oficial para eventual solicitação de revisão no Google AdSense e as pendências que permanecem sob responsabilidade do proprietário do domínio.

> **Importante:** nenhuma solicitação de revisão no Google AdSense, nenhum envio ao Google Search Console, nenhum `git push` e nenhum deploy foram executados. O cumprimento das diretrizes técnicas e editoriais **não garante aprovação** no Google AdSense, que depende exclusivamente da avaliação do Google sobre qualidade, originalidade, experiência do usuário e conformidade com as Políticas do Programa.

---

## 1. Integridade de links, âncoras, ativos e metadados

Os testes automatizados em [`tests/integridade.test.js`](../tests/integridade.test.js) (executados via `node --test`, sem dependências externas) validam os 15 arquivos HTML publicados na raiz, os 5 diagramas SVG originais em `assets/img/`, `robots.txt` e `sitemap.xml`:

- **Páginas HTML publicadas auditadas:** 15 (`index.html`, `guias-de-renegociacao.html`, `entender-score.html`, `calculadoras.html`, `todos-os-artigos.html`, `organizacao-financeira.html`, `renda-extra.html`, `carreira-cursos.html`, `limpa-nome-guia-consultar-cpf-negociar-dividas.html`, `comparar-custo-total-a-vista-versus-parcelado.html`, `conferir-boleto-pix-e-canais-oficiais.html`, `organizar-orcamento-antes-de-aceitar-proposta.html`, `sobre.html`, `termos-de-uso.html`, `politica-de-privacidade.html`). O modelo editorial foi renomeado para [`docs/modelo-artigo.html.txt`](modelo-artigo.html.txt) para evitar que seja servido como página HTML incompleta.
- **Links e âncoras verificados:** validados integralmente em todas as páginas HTML publicadas, com **0 links mortos** (`href="#"`), **0 destinos inexistentes** e **0 âncoras quebradas**.
- **Precisão normativa e fontes diretas conferidas:**
  - **Resolução CMN nº 4.881/2020 (art. 5º):** CET regulamentar tratado como taxa percentual anual aplicável às operações de crédito e arrendamento mercantil financeiro abrangidas (sem "(e mensal)" e sem estender automaticamente a toda renegociação), com link direto para o normativo no BCB;
  - **SCR (Banco Central):** removida a ideia de limite de R$ 200 por operação, apontando para o Relatório de Empréstimos e Financiamentos (`/meubc/relatorioemprestimofinanciamento/`) e para a página do SCR (`/estabilidadefinanceira/scr/`);
  - **Súmula 548 do STJ:** prazo de 5 dias úteis contado a partir do pagamento integral e efetivo em textos, resumos, `alt`, ticker e SVG, com link direto para a súmula no SCON/STJ;
  - **Boleto e Pix/MED:** links diretos para as FAQs oficiais do Meu BC sobre golpe em boleto e Mecanismo Especial de Devolução (MED);
  - **Exemplos numéricos alinhados:** exemplo de orçamento mensal em `organizar-orcamento-antes-de-aceitar-proposta.html` e `capa-orcamento-antes-acordo.svg` sincronizado com a calculadora de margem mensal (`R$ 2.800,00` − `R$ 2.150,00` = `R$ 650,00`; folga de `30%` = `R$ 195,00`; teto ilustrativo = `R$ 455,00`).
- **Remoções confirmadas:**
  - 6 cartões para arquivos inexistentes em `todos-os-artigos.html` (`artigo-exemplo-1.html` a `5` e `artigo-renda-extra.html`) e cartões `href="#"` na home e nas categorias;
  - `href="https://LINK_DE_AFILIADO_AQUI"` e atributos `rel="nofollow sponsored"` sem relação de patrocínio;
  - Newsletter inoperante (`onsubmit="return false;"`), formulário de contato inoperante em `sobre.html` e quiz de score com coleta de nome/WhatsApp em `entender-score.html`;
  - Prateleira fictícia de cartões com botões "Solicitar Cartão" e promessa de "Aprovação garantida";
  - Blocos fictícios `ca-pub-XXXXXXXXXXXXXXXX`, `<ins class="adsbygoogle">` e caixas `[ Espaço AdSense ]`;
  - `CNPJ 00.000.000/0001-00`, datas/indicadores inventados (`Selic 10,50%`, `Atualizado hoje às 09:40`, `23 de julho de 2026`), autoria/credenciais inventadas e imagem externa do Pexels sem origem verificada;
  - Ausência confirmada de `ads.txt` fictício, analytics ou banner de consentimento falso.
- **Imagens e acessibilidade:** 20 referências `<img>` verificadas com arquivos SVG locais existentes e `alt` descritivo; 5 arquivos SVG originais em `assets/img/` com `<title>` e `<desc>` acessíveis e peso leve (< 6 KB cada).
- **SEO técnico:** `<title>`, `<meta name="description">`, `<link rel="canonical">`, `robots.txt` apontando para `https://guiadonomelimpo.com.br/sitemap.xml` (com `Disallow: /docs/` e `Disallow: /tests/`) e `sitemap.xml` contendo exatamente as 15 URLs canônicas indexáveis.

---

## 2. Exemplos validados das calculadoras (`assets/js/calculadoras.js`)

Os testes em [`tests/calculadoras.test.js`](../tests/calculadoras.test.js) (`node tests/calculadoras.test.js`) validam o parser brasileiro (`parseNumeroBR`), os três cálculos e o tratamento defensivo de entradas inválidas:

| Ferramenta | Entrada de teste (formato BR) | Saída validada | Comportamento defensivo verificado |
| :--- | :--- | :--- | :--- |
| **Desconto à vista** | Valor `R$ 3.200,00`, desconto `45%` | À vista: **R$ 1.760,00** · Economia: **R$ 1.440,00 (45%)** | Bloqueia valores `<= 0`, descontos `< 0%` ou `> 100%`, texto não numérico (`"abc"`) e agrupamento inválido (`"1.2,50"`) com alerta inline sem `NaN`. |
| **Desconto à vista (decimais)** | Valor `1.250,80`, desconto `33,5` | À vista: **R$ 831,78** · Economia: **R$ 419,02 (33,5%)** | Arredondamento monetário para 2 casas decimais. |
| **Comparador à vista vs. parcelado** | À vista `1.100,00`, entrada `0,00`, `12` parcelas de `145,00` | Total parcelado: **R$ 1.740,00** · Diferença: **+R$ 640,00 (+58,18%)** | Rejeita parcelas `0`, negativas ou fracionárias (`"3,5"`) e limita entre 1 e 360 parcelas. |
| **Comparador (com entrada)** | À vista `1.100,00`, entrada `200,00`, `6` parcelas de `180,00` | Total parcelado: **R$ 1.280,00** · Diferença: **+R$ 180,00 (+16,36%)** | Soma entrada + parcelas corretamente. |
| **Margem mensal para acordo** | Renda `2.800,00`, essenciais `2.150,00`, folga `30%` | Saldo livre: **R$ 650,00** · Folga: **R$ 195,00** · Teto ilustrativo: **R$ 455,00** | Em cenário de déficit (ex.: renda `2.000,00` e despesas `2.200,00`), retorna margem `R$ 0,00` e alerta sobre risco de quebra de acordo + menção à Lei nº 14.181/2021. |

---

## 3. Verificação de viewport estreita (mobile)

### O que foi verificado neste ambiente
- Auditoria estática de CSS e marcação em todas as 15 páginas:
  - Todas possuem `<meta name="viewport" content="width=device-width, initial-scale=1.0">`.
  - Todas as tabelas (`<table class="custom-table">`) estão encapsuladas em `.table-wrap` (`overflow-x: auto`).
  - Links extensos em artigos e documentos legais usam `overflow-wrap: anywhere` e colunas principais usam `minmax(0, 1fr)` + `min-width: 0`.
  - Em `<= 860px` o menu principal alterna para gaveta acessível (`#menuToggle`, `aria-expanded`, fechamento com `Escape`); em `<= 720px` todas as grades colapsam para 1 coluna e os botões permitem quebra de linha (`white-space: normal`); em `<= 420px` os CTAs do hero ocupam 100% da largura.
- **Limitação do ambiente:** a captura automática de screenshots via Chrome/Edge headless dentro do sandbox local foi bloqueada pelo isolamento de processos do navegador (código de saída `2147483651`).

### Como concluir a inspeção visual rápida antes do deploy
1. Abra `index.html`, `calculadoras.html`, `limpa-nome-guia-consultar-cpf-negociar-dividas.html`, `comparar-custo-total-a-vista-versus-parcelado.html` e `politica-de-privacidade.html` no navegador local.
2. No DevTools (`F12` → `Ctrl+Shift+M`), selecione largura **360 px** e **390 px** e confirme visualmente: ausência de barra horizontal, abertura/fechamento do menu mobile, legibilidade dos diagramas SVG e preenchimento das 3 calculadoras.

---

## 4. Checklist real para solicitar revisão do Google AdSense

Baseado nas diretrizes oficiais da Central de Ajuda do Google AdSense (`support.google.com/adsense` — *Requisitos de qualificação*, *Preparar as páginas do site para o AdSense* e *Políticas do programa Google AdSense*):

### Etapa A — Antes de enviar o site para revisão (pendências do proprietário)
- [ ] **Confirmar e publicar um canal de contato real antes de ativar anúncios ou coleta de dados:** a versão anterior do site citava um e-mail institucional cuja caixa não está confirmada; por isso, nenhum endereço não verificado é exibido nas páginas públicas (que informam claramente a ausência de atendimento e encaminham assuntos de dívida apenas para canais oficiais). Antes de ativar anúncios (ex.: Google AdSense) ou qualquer coleta de dados/formulário, é desejável confirmar uma caixa de e-mail real e funcional do responsável pelo domínio e atualizar `sobre.html#contato`, `politica-de-privacidade.html#contato` e `termos-de-uso.html#contato`.
- [ ] **Confirmar identificação editorial responsável:** revisar `sobre.html` para garantir que a apresentação institucional reflete exatamente quem opera o site (sem CNPJ ou equipe fictícios).
- [ ] **Conferir visualmente em mobile (360 px–390 px) e desktop** após o deploy em HTTPS (`https://guiadonomelimpo.com.br`).
- [ ] **Publicar em produção e validar URLs reais:** confirmar HTTP 200 em todas as 15 URLs do `sitemap.xml`, redirecionamento único para HTTPS e ausência de erros 404.
- [ ] **Continuar publicando guias originais e úteis (opcional/recomendado):** seguir [`docs/fluxo-editorial-diario.md`](fluxo-editorial-diario.md) manualmente para ampliar a profundidade do acervo sem conteúdo fino ou repetitivo.

### Etapa B — No momento de conectar o site no painel oficial do Google AdSense
- [ ] **Requisitos da conta:** titular maior de 18 anos com controle total sobre o domínio `guiadonomelimpo.com.br`.
- [ ] **Código de verificação oficial do AdSense:** somente depois de adicionar o site na sua conta real do AdSense, inserir o snippet real fornecido pelo Google (com seu `ca-pub-...` verdadeiro) no `<head>` conforme instrução do painel.
- [ ] **Arquivo `ads.txt` real:** somente após obter o ID real de editor (`pub-...`) no painel do AdSense, publicar `https://guiadonomelimpo.com.br/ads.txt` exatamente com a linha fornecida pela sua conta (`google.com, pub-SEUIDREAL, DIRECT, f08c47fec0942fa0`).
- [ ] **Atualizar a Política de Privacidade e consentimento quando ativar anúncios:** ao habilitar a veiculação de anúncios, atualizar `politica-de-privacidade.html` para informar que o Google AdSense está ativo, descrevendo cookies de publicidade e oferecendo mecanismo de gestão de consentimento/preferências compatível com as políticas vigentes do Google e a legislação aplicável.

### Etapa C — Conformidade contínua (Políticas do Programa)
- [ ] Nunca clicar nos próprios anúncios nem incentivar cliques ou tráfego artificial.
- [ ] Manter separação clara entre blocos publicitários, navegação e conteúdo editorial.
- [ ] Não publicar promessas enganosas de crédito garantido, limpeza imediata de nome ou conteúdo copiado de terceiros.

---

## 5. Limitações e pendências registradas nesta entrega

1. **Canal de contato real (pendência offline antes de anúncios/coleta):** nenhum e-mail foi inventado, presumido como ativo ou testado por envio. As páginas públicas foram limpas de avisos de bastidores e deixam clara a ausência de atendimento individual, direcionando dúvidas sobre dívidas exclusivamente a canais oficiais. A confirmação de um canal de contato real permanece desejável antes de ativar anúncios ou coleta de dados.
2. **Inspeção visual em navegador real (viewport estreita):** o navegador headless não pôde inicializar dentro do sandbox; a conferência responsiva foi validada estaticamente no CSS/HTML e deve ser confirmada visualmente no navegador local antes do deploy.
3. **Ações externas intencionalmente não realizadas:** nenhum `git push`, deploy, envio ao Google Search Console ou pedido de revisão no Google AdSense foi executado.
4. **Branch git local:** verifique o relatório final da sessão para confirmar se a criação da branch local foi concluída ou se precisa ser executada fora do ambiente sandbox (caso `.git` esteja protegido para escrita no sandbox).
