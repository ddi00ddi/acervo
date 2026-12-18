# Acervo — seu ano em reviews

App pessoal (PWA) para catalogar, avaliar e ranquear filmes, animes, séries, jogos, cafés e consoles, ano a ano.
Sem dependências, sem build: HTML, CSS e JavaScript puros, com os dados salvos no navegador (IndexedDB).

## Como abrir

Dê dois cliques em `iniciar.bat` (precisa do Node.js instalado), ou rode:

```powershell
node servidor.js
```

e acesse http://localhost:5178.

> Os dados ficam salvos **por endereço**. Use sempre `http://localhost:5178` para ver o mesmo acervo.
> Para instalar como app, use o ícone de instalar na barra de endereço (Chrome/Edge) ou o botão em **Ajustes**.

## Recursos

- Seletor de ano que filtra visão geral, galeria, ranking e estatísticas
- 17 categorias (incluindo livros, eventos, imagens e listas de espera), com campos extras para **Jogos e Duogame** (console em que foi jogado, ou PC + Parsec), **Filmes, Séries e Animes** (previsão da continuação ou próxima temporada, ou "Finalizada"), **Locais visitados** (tipo), **Álbuns escutados** (artista), **Fones de ouvido** (tipo, conexão, ponteiras, conforto, grave, agudo e, nos in-ear/IEM, variações de som e conforto por ponteira), **Cafés Gourmets** (torra, origem, métodos) e **Consoles Adquiridos** (valor em R$, estado, acessórios)
- Notas de 0,5 a 5 estrelas, capas por upload ou por URL, em 2:3 ou 1:1, com atalho para o Google Imagens
- Janela de corte quando a imagem não tem a proporção da moldura; capas salvas com no máximo 720 px de altura
- Ranking em lista numerada ou tiers (S/A/B/C/D), com desempate manual ou alfabético
- Busca sem acentos por título, origem, método, acessórios, tipo de local, artista e características dos fones; filtros por categoria e nota
- Modo escuro/claro, exportar/importar backup em JSON, funciona offline
- Atalhos: `N` novo registro · `/` buscar · `Esc` fechar · `Ctrl+Enter` salvar

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Estrutura da página |
| `css/app.css` | Visual (temas, layout responsivo, animações) |
| `js/app.js` | Telas, formulário, ranking, backup |
| `js/data.js` | Categorias e dados de exemplo |
| `js/db.js` | Armazenamento (IndexedDB) |
| `sw.js`, `manifest.json`, `icons/` | PWA (offline e instalação) |
| `servidor.js`, `iniciar.bat` | Servidor local |
