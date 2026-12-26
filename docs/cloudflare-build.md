# Publicação estática do Guia

O Worker existente `guia-do-nome-limpo` usa a integração nativa do Cloudflare com a branch `main`.

- Build: `node scripts/build-worker.mjs`.
- Publicação em produção: `npx wrangler deploy`.
- Para homologação sem publicar, alterar temporariamente o comando do deploy para `npx wrangler versions upload`.
- O build copia exclusivamente páginas HTML da raiz, arquivos públicos de indexação e assets de CSS, imagens e JS. Documentação, testes e metadados do repositório não entram na saída.
- Preserve as rotas existentes, geridas exclusivamente pelo painel Cloudflare. Não altere DNS.
- Preserve ads.txt, verificação do Search Console e a privacidade do gestor financeiro. Não habilite scripts de anúncios ou RUM no gestor.
- Após publicação, verifique todas as URLs do sitemap, redirecionamento www, resposta 404, arquivo de verificação Google, ads.txt e ausência de scripts externos no gestor.
- Em caso de regressão, faça rollback à última versão publicada válida no painel Cloudflare e corrija o commit antes de nova tentativa.
- Apenas conteúdo revisado e aprovado deve entrar em main; manter rascunhos fora da branch de produção.
