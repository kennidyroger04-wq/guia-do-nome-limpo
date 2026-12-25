# Preparação editorial e técnica — 25/12/2026

## Entregas
- Base publicada de 17 páginas preservada; gestor financeiro e notícia do Bolsa Família incluídos no Git, sem mudança de domínio.
- Três artigos legados restaurados: prazo de baixa após pagamento, cartão e portabilidade, nome negativado e emprego.
- Quatro guias enriquecidos: orçamento 50/30/20 adaptável; golpes; renda extra; cinco plataformas e currículo.
- Catálogo com 11 conteúdos, cinco novas ilustrações SVG próprias, metodologia editorial no Sobre e privacidade atualizada.
- Testes locais: 20 HTML, 860 links, 39 imagens, 11 SVG e 20 URLs canônicas; 10 testes de calculadoras. Auditoria XML dos SVG e um H1 por página. A regra de exclusão RUM do gestor é configuração da zona em Cloudflare, não integrante deste repositório. O HTML e JS do gestor permanecem idênticos à produção anterior.
- A verificação em dispositivo com navegador real ainda deve ocorrer: Chromium da máquina cloud indisponível. Os estilos responsivos existentes foram mantidos.

## Pendências antes da solicitação
1. Publicar o pacote de arquivos estáticos no Worker existente e validar as 20 rotas HTTPS, redirecionamento, sitemap, 404, mobile, menu/filtros, e ausência de scripts externos no gestor.
2. O endereço editorial contato@guiadonomelimpo.com.br foi autorizado e a rota marcada Active na Cloudflare. Os documentos institucionais e links no rodapé estão preparados; verificar recebimento de mensagem antes de implantar este pacote.
3. Conferir Search Console (propriedade, sitemap, indexação; não presumir indexação); verificar se Google consegue rastrear o domínio.
4. Verificar a conta real do AdSense e método de verificação; não solicitar nem inventar ID de editor. Google não oferece garantia de aprovação.
5. Antes de habilitar anúncios, atualizar as políticas com práticas reais, verificar consentimento e requisitos regionais. A rota de gestor precisa ficar isolada de terceiros: nenhum código de anúncios ou análise de comportamento deve entrar ali. Avaliar proteção contra scripts de outras páginas no mesmo origin antes de introduzir publicidade, inclusive separação de origin se necessária; nunca abrir a CSP do gestor.

Fontes oficiais: https://support.google.com/adsense/answer/7299563 ; https://support.google.com/adsense/answer/12176698 ; https://support.google.com/adsense/answer/7584263 ; https://support.google.com/adsense/answer/7402256
