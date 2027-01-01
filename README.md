# Mesa Pro

App (PWA) para personal trainer de tênis de mesa. Sem servidor e sem login: os dados ficam no aparelho.

## Rodar no computador
    python3 -m http.server 8000
Abra http://localhost:8000

## Publicar (GitHub Pages)
Em repositório privado, o Pages exige um plano pago do GitHub.
Settings → Pages → Source: "Deploy from a branch" → branch `main`, pasta `/ (root)`.

A cada publicação, mude o nome do cache em `sw.js` (`mesa-pro-v1` → `v2`...).
Arquivos novos também entram na lista `ARQUIVOS`.

## Testar
    FOTOS=/tmp node testes/etapa1.js
    FOTOS=/tmp node testes/etapa2.js
    FOTOS=/tmp node testes/etapa3.js
    FOTOS=/tmp node testes/etapa4.js
    FOTOS=/tmp node testes/etapa5.js
    FOTOS=/tmp node testes/etapa6.js
Precisa do Playwright instalado.
