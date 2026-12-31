'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DOMAIN = 'https://guiadonomelimpo.com.br';
// Cloudflare serves clean canonical routes from static .html files.
function resolveSitePath(value) {
  const rel = value.replace(/^\/+/, '');
  if (!rel) return path.join(ROOT, 'index.html');
  const target = path.resolve(ROOT, rel);
  if (fs.existsSync(target)) return target;
  if (!path.extname(rel) && fs.existsSync(target + '.html')) return target + '.html';
  return target;
}

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

// 1. Listar todos os HTMLs da raiz do site
const verificationFile = 'google462f216bbce7f548.html';
const verificationPath = path.join(ROOT, verificationFile);
if (!fs.existsSync(verificationPath) || fs.readFileSync(verificationPath, 'utf8').trim() !== `google-site-verification: ${verificationFile}`) {
  fail('Arquivo oficial de verificação Google ausente ou alterado.');
}
const htmlFiles = fs.readdirSync(ROOT)
  .filter((f) => f.endsWith('.html') && f !== verificationFile)
  .sort();

if (htmlFiles.length === 0) {
  fail('Nenhum arquivo HTML encontrado na raiz.');
}

// 2. Coletar IDs existentes em cada HTML
const idsByFile = new Map();
for (const file of htmlFiles) {
  const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const ids = new Set();
  const idRegex = /\bid\s*=\s*"([^"]+)"/g;
  let m;
  while ((m = idRegex.exec(content)) !== null) {
    ids.add(m[1]);
  }
  idsByFile.set(file, ids);
}

// Padrões proibidos nas páginas publicadas
const forbiddenPatterns = [
  { regex: /href\s*=\s*"#"/i, label: 'Link morto href="#"' },
  { regex: /LINK_DE_AFILIADO/i, label: 'Href fictício de afiliado' },
  { regex: /ca-pub-/i, label: 'ID ca-pub fictício ou embutido' },
  { regex: /adsbygoogle/i, label: 'Script/tag adsbygoogle ativa' },
  { regex: /Espaço AdSense/i, label: 'Placeholder de espaço AdSense' },
  { regex: /00\.000\.000\/0001-00/, label: 'CNPJ fictício' },
  { regex: /onsubmit\s*=\s*"return false;?"/i, label: 'Formulário inoperante onsubmit="return false"' },
  { regex: /Em breve:/i, label: 'Alerta de recurso "Em breve"' },
  { regex: /images\.pexels\.com/i, label: 'Imagem externa não verificada (Pexels)' },
  { regex: /artigo-exemplo-\d\.html/i, label: 'Referência a artigo inexistente do catálogo' },
  { regex: /artigo-renda-extra\.html/i, label: 'Referência a artigo inexistente (renda extra)' },
  { regex: /O Título do Seu Artigo Novo Vai Aqui/i, label: 'Placeholder de título na home' },
  { regex: /rel\s*=\s*"[^"]*sponsored[^"]*"/i, label: 'Rel="sponsored" sem patrocínio ativo' },
  { regex: /Aprovação garantida/i, label: 'Promessa proibida de aprovação garantida' },
  { regex: /Solicitar Cartão/i, label: 'Botão fictício Solicitar Cartão' },
  { regex: /\[PREENCHER:/i, label: 'Placeholder editorial [PREENCHER:] em página pública' },
  { regex: /Google AdSense/i, label: 'Texto de bastidores sobre Google AdSense em página pública' },
  { regex: /responsável pelo domínio|administrador do domínio/i, label: 'Texto de bastidores sobre administrador/responsável do domínio' },
  { regex: /e-mail institucional/i, label: 'Texto de bastidores sobre futura publicação de e-mail institucional' },
  { regex: /\(e mensal\)/i, label: 'Descrição imprecisa do CET como "(e mensal)"' },
  { regex: /a partir de R\$\s*200/i, label: 'Afirmação imprecisa de limite de R$ 200 por operação no SCR' },
  { regex: /href="https:\/\/www\.stj\.jus\.br\/?"/i, label: 'Link genérico para home do STJ em vez da Súmula 548' },
  { regex: /href="https:\/\/www\.bcb\.gov\.br\/?"/i, label: 'Link genérico para home do BCB em vez da FAQ/página específica' }
];

// 3. Validar cada arquivo HTML publicado
const canonicalUrls = new Set();
let totalLinksChecked = 0;
let totalImgsChecked = 0;

for (const file of htmlFiles) {
  const fullPath = path.join(ROOT, file);
  const content = fs.readFileSync(fullPath, 'utf8');

  // Checar padrões proibidos
  for (const rule of forbiddenPatterns) {
    if (rule.regex.test(content)) {
      fail(`${file}: encontrado padrão proibido (${rule.label})`);
    }
  }

  // Checar metadados SEO & estrutura acessível / responsiva
  if (!/<meta\s+name="viewport"\s+content="width=device-width,\s*initial-scale=1(?:\.0)?"/i.test(content)) {
    fail(`${file}: meta viewport responsivo ausente`);
  }
  if (!/<title>[^<]{10,}<\/title>/i.test(content)) fail(`${file}: <title> ausente ou curto demais`);
  if (!/<meta\s+name="description"\s+content="[^"]{30,}"/i.test(content)) fail(`${file}: <meta name="description"> ausente ou curta`);
  if (!/<main\b[^>]*id="(?:conteudo-principal|conteudo)"/i.test(content)) fail(`${file}: <main id="conteudo-principal"> ausente`);
  if (!/<h1\b/i.test(content)) fail(`${file}: <h1> ausente`);
  if (!/href="\/?assets\/css\/(?:style|gestor-financeiro)\.css"/.test(content)) fail(`${file}: não carrega assets/css/style.css`);
  if (file !== 'gestor-financeiro.html' && !/src="\/?assets\/js\/site\.js"/.test(content)) fail(`${file}: não carrega assets/js/site.js`);

  // Verificar se todas as tabelas estão dentro de .table-wrap para viewport estreita
  const tableCount = (content.match(/<table\b/gi) || []).length;
  const tableWrapCount = (content.match(/class="table-wrap"/gi) || []).length;
  if (tableCount > tableWrapCount) {
    fail(`${file}: encontrada tabela sem container .table-wrap (${tableCount} tabelas / ${tableWrapCount} wraps)`);
  }

  const canonMatch = content.match(/<link\s+rel="canonical"\s+href="([^"]+)"/i);
  if (!canonMatch) {
    fail(`${file}: <link rel="canonical"> ausente`);
  } else {
    const expectedCanon = file === 'index.html' ? `${DOMAIN}/` : `${DOMAIN}/${file.replace(/\.html$/, '')}`;
    if (canonMatch[1] !== expectedCanon) {
      fail(`${file}: canonical incorreto (${canonMatch[1]} != ${expectedCanon})`);
    }
    canonicalUrls.add(canonMatch[1]);
  }

  // Checar todas as tags <img> quanto a src local existente e alt descritivo
  const imgRegex = /<img\b([^>]*)>/gi;
  let imgMatch;
  while ((imgMatch = imgRegex.exec(content)) !== null) {
    totalImgsChecked += 1;
    const attrs = imgMatch[1];
    const srcMatch = attrs.match(/\bsrc="([^"]+)"/i);
    const altMatch = attrs.match(/\balt="([^"]*)"/i);
    if (!srcMatch) {
      fail(`${file}: <img> sem src`);
    } else if (!/^https?:\/\//i.test(srcMatch[1])) {
      const target = resolveSitePath(srcMatch[1]);
      if (!fs.existsSync(target)) {
        fail(`${file}: imagem local inexistente (${srcMatch[1]})`);
      }
    }
    if (!altMatch || altMatch[1].trim().length < 15) {
      fail(`${file}: <img> sem alt descritivo (${srcMatch ? srcMatch[1] : 'sem src'})`);
    }
  }

  // Checar todos os href locais e âncoras
  const hrefRegex = /\bhref="([^"]+)"/gi;
  let hrefMatch;
  while ((hrefMatch = hrefRegex.exec(content)) !== null) {
    const href = hrefMatch[1];
    totalLinksChecked += 1;

    if (/^(https?:|mailto:|tel:)/i.test(href)) continue;

    if (href.startsWith('#')) {
      const anchor = href.slice(1);
      if (!anchor || !idsByFile.get(file).has(anchor)) {
        fail(`${file}: âncora interna inexistente (${href})`);
      }
      continue;
    }

    const [relPath, hash] = href.split('#');
    const resolved = resolveSitePath(relPath);
    if (!fs.existsSync(resolved)) {
      fail(`${file}: destino local inexistente (${href})`);
      continue;
    }

    if (hash) {
      const targetFile = path.basename(resolved);
      if (!idsByFile.has(targetFile) || !idsByFile.get(targetFile).has(hash)) {
        fail(`${file}: âncora inexistente no destino (${href})`);
      }
    }
  }

  if (file === 'gestor-financeiro.html') {
    if (!content.includes("connect-src 'none'") || !content.includes("form-action 'none'") || /(?:https?:\/\/)(?!(?:ferramentas\.)?guiadonomelimpo\.com\.br)/i.test(content)) fail('gestor: política de isolamento incompleta ou referência fora dos domínios oficiais');
  }
  // Checar <script src="..."> locais
  const scriptRegex = /<script\b[^>]*\bsrc="([^"]+)"/gi;
  let scriptMatch;
  while ((scriptMatch = scriptRegex.exec(content)) !== null) {
    const src = scriptMatch[1];
    if (!/^https?:\/\//i.test(src)) {
      if (!fs.existsSync(resolveSitePath(src))) {
        fail(`${file}: script local inexistente (${src})`);
      }
    }
  }
}

// 4. Validar SVGs em assets/img
const svgDir = path.join(ROOT, 'assets', 'img');
const svgFiles = fs.existsSync(svgDir) ? fs.readdirSync(svgDir).filter((f) => f.endsWith('.svg')) : [];
if (svgFiles.length === 0) {
  fail('Nenhum diagrama SVG encontrado em assets/img/.');
}
for (const svg of svgFiles) {
  const full = path.join(svgDir, svg);
  const raw = fs.readFileSync(full, 'utf8');
  const sizeKb = (Buffer.byteLength(raw, 'utf8') / 1024).toFixed(2);
  if (!raw.includes('<svg') || !raw.includes('</svg>')) fail(`${svg}: SVG malformado`);
  if (!raw.includes('<title') || !raw.includes('<desc')) fail(`${svg}: falta <title> ou <desc> acessível`);
  if (Buffer.byteLength(raw, 'utf8') > 25 * 1024) warnings.push(`${svg}: acima de 25 KB (${sizeKb} KB)`);
}

// 5. Validar ausência de ads.txt fictício e de HTML incompleto em docs/
if (fs.existsSync(path.join(ROOT, 'ads.txt'))) {
  const line = fs.readFileSync(path.join(ROOT, 'ads.txt'), 'utf8').trim();
  if (line !== 'google.com, pub-6681301248838053, DIRECT, f08c47fec0942fa0') fail('ads.txt não coincide com o registro oficial da conta AdSense.');
}
const docsDir = path.join(ROOT, 'docs');
if (fs.existsSync(docsDir)) {
  const docsHtml = fs.readdirSync(docsDir).filter((f) => f.endsWith('.html'));
  for (const h of docsHtml) {
    fail(`docs/${h}: modelo/rascunho não deve permanecer com extensão .html (use .html.txt).`);
  }
}

// 6. Validar robots.txt e sitemap.xml
const robotsPath = path.join(ROOT, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  fail('robots.txt ausente.');
} else {
  const robots = fs.readFileSync(robotsPath, 'utf8');
  if (!robots.includes(`Sitemap: ${DOMAIN}/sitemap.xml`)) {
    fail('robots.txt não aponta para o sitemap canônico.');
  }
}

const sitemapPath = path.join(ROOT, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  fail('sitemap.xml ausente.');
} else {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const locRegex = /<loc>([^<]+)<\/loc>/g;
  const sitemapUrls = new Set();
  let locMatch;
  while ((locMatch = locRegex.exec(sitemap)) !== null) {
    const url = locMatch[1].trim();
    sitemapUrls.add(url);
    if (url === `${DOMAIN}/${verificationFile}` || url === `${DOMAIN}/${verificationFile.replace(/\.html$/, '')}`) fail('Arquivo técnico de verificação Google não deve estar no sitemap.');
    if (!url.startsWith(DOMAIN)) {
      fail(`sitemap.xml contém domínio inválido: ${url}`);
    }
    const rel = url === `${DOMAIN}/` ? 'index.html' : url.replace(`${DOMAIN}/`, '');
    if (!fs.existsSync(resolveSitePath(rel))) {
      fail(`sitemap.xml referencia arquivo inexistente: ${url}`);
    }
  }
  for (const canon of canonicalUrls) {
    if (!sitemapUrls.has(canon)) {
      fail(`URL canônica ausente do sitemap.xml: ${canon}`);
    }
  }
}

console.log(`Arquivos HTML auditados: ${htmlFiles.length}`);
console.log(`Links conferidos: ${totalLinksChecked}`);
console.log(`Imagens verificadas: ${totalImgsChecked}`);
console.log(`SVGs verificados: ${svgFiles.length}`);
console.log(`URLs canônicas no sitemap: ${canonicalUrls.size}`);

if (warnings.length > 0) {
  console.log('\nAvisos:');
  warnings.forEach((w) => console.log(`- ${w}`));
}

if (errors.length > 0) {
  console.error('\nFalhas encontradas:');
  errors.forEach((e) => console.error(`- ${e}`));
  process.exit(1);
}

console.log('\nSUCESSO: Todas as verificações de integridade, SEO, acessibilidade básica e políticas passaram.');
