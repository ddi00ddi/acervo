'use strict';
/* Categorias, listas de apoio e dados de exemplo. */

const CATEGORIAS = [
  { id: 'filme',   nome: 'Filmes',              singular: 'Filme',   icone: 'cat-filme',   cor: '#ef7a6d', hue: 8, prox: 'Previsão para continuação' },
  { id: 'anime',   nome: 'Anime',               singular: 'Anime',   icone: 'cat-anime',   cor: '#ee82b9', hue: 330, prox: 'Previsão para próxima temporada' },
  { id: 'serie',   nome: 'Série',               singular: 'Série',   icone: 'cat-serie',   cor: '#a993f5', hue: 258, prox: 'Previsão para próxima temporada' },
  { id: 'duogame', nome: 'Duogame',             singular: 'Duogame', icone: 'cat-duogame', cor: '#4fcf9a', hue: 155, meio: true },
  { id: 'jogosd',  nome: 'Jogos D',             singular: 'Jogo D',  icone: 'cat-jogosd',  cor: '#6aa8f7', hue: 214, meio: true },
  { id: 'jogosb',  nome: 'Jogos B',             singular: 'Jogo B',  icone: 'cat-jogosb',  cor: '#3fc7d6', hue: 188, meio: true },
  { id: 'cafe',    nome: 'Cafés Gourmets',      singular: 'Café',    icone: 'cat-cafe',    cor: '#d29a6a', hue: 28 },
  { id: 'console', nome: 'Consoles Adquiridos', singular: 'Console', icone: 'cat-console', cor: '#c8a2c8', hue: 300 },
  { id: 'livro',     nome: 'Livros lidos',               singular: 'Livro',            icone: 'cat-livro',     cor: '#8fcf6a', hue: 95 },
  { id: 'livrofila', nome: 'Livros para começar a ler',  singular: 'Livro para ler',   icone: 'cat-livrofila', cor: '#c3cc5a', hue: 66 },
  { id: 'jogofila',  nome: 'Jogos na fila de espera',    singular: 'Jogo na fila',     icone: 'cat-jogofila',  cor: '#8b9cf7', hue: 231 },
  { id: 'animefila', nome: 'Animes para assistir',       singular: 'Anime para ver',   icone: 'cat-animefila', cor: '#d58bea', hue: 287 },
  { id: 'evento',    nome: 'Eventos',                    singular: 'Evento',           icone: 'cat-evento',    cor: '#f59a56', hue: 26, data: 'do evento' },
  { id: 'imagem',    nome: 'Acervo de imagens',          singular: 'Imagem',           icone: 'cat-imagem',    cor: '#5fd0b5', hue: 168, data: 'da imagem' },
  { id: 'fone',      nome: 'Fones de ouvido',            singular: 'Fone',             icone: 'cat-fone',      cor: '#9fb6cc', hue: 210 },
  { id: 'local',     nome: 'Locais visitados',           singular: 'Local',            icone: 'cat-local',     cor: '#f2a0a0', hue: 0, data: 'da visita' },
  { id: 'album',     nome: 'Álbuns escutados',           singular: 'Álbum',            icone: 'cat-album',     cor: '#66c7f0', hue: 198 },
];
const CAT = Object.fromEntries(CATEGORIAS.map(c => [c.id, c]));

const MEIO_PARSEC = { id: 'pc-parsec', nome: 'PC + Parsec' }; // somado aos consoles cadastrados
const TIPOS_LOCAL = ['Cafeteria', 'Livraria', 'Restaurante', 'Ponto turístico', 'Bar', 'Show', 'Evento', 'Outro'];

/* Campos extras dos fones: uma escolha por campo. */
const FONE_CAMPOS = [
  { id: 'tipo',      rotulo: 'Tipo de fone',   ops: ['In-ear', 'Earbud', 'On-ear', 'Over-ear', 'Headset'] },
  { id: 'conexao',   rotulo: 'Conexão',        ops: ['Cabeado', 'Sem fio', 'Cabeado e sem fio'] },
  { id: 'ponteiras', rotulo: 'Tem ponteiras?', ops: ['Sim', 'Não'] },
  { id: 'conforto',  rotulo: 'É confortável?', ops: ['Sim', 'Mais ou menos', 'Não'] },
  { id: 'grave',     rotulo: 'Som grave',      ops: ['Fraco', 'Equilibrado', 'Forte'] },
  { id: 'agudo',     rotulo: 'Som agudo',      ops: ['Fraco', 'Equilibrado', 'Forte'] },
];

const TIPO_IEM = 'In-ear'; // único tipo com variações por ponteira
const rotuloFone = v => (v === TIPO_IEM ? 'In-ear (IEM)' : v);
const PONTEIRAS_SUGERIDAS = ['Silicone', 'Silicone de boca larga', 'Silicone de boca estreita', 'Espuma', 'Híbrida (silicone + espuma)', 'Flange dupla', 'Flange tripla'];

const TORRAS = ['Clara', 'Média-Clara', 'Média', 'Média-Escura', 'Escura'];
const TORRA_COR = { 'Clara': '#c99a62', 'Média-Clara': '#a8743f', 'Média': '#8a5a2f', 'Média-Escura': '#6b4223', 'Escura': '#47291a' };
const METODOS = ['V60', 'Prensa Francesa', 'Espresso', 'Moka', 'AeroPress', 'Coador de pano', 'Chemex', 'Kalita Wave', 'Cold Brew', 'Clever'];
const ORIGENS_SUGERIDAS = ['Sul de Minas, MG', 'Cerrado Mineiro, MG', 'Mantiqueira de Minas, MG', 'Matas de Minas, MG', 'Alta Mogiana, SP', 'Chapada Diamantina, BA', 'Montanhas do Espírito Santo', 'Norte Pioneiro, PR', 'Etiópia', 'Quênia', 'Colômbia', 'Guatemala', 'Costa Rica', 'Ruanda'];
const ESTADOS = ['Novo / Lacrado', 'Seminovo', 'Usado / Bom estado', 'De coleção / Restaurado'];
const ESTADO_CURTO = { 'Novo / Lacrado': 'Novo', 'Seminovo': 'Seminovo', 'Usado / Bom estado': 'Usado', 'De coleção / Restaurado': 'Coleção' };
const ACESSORIOS_SUGERIDOS = ['2 controles', 'Cabos originais', 'Caixa', 'Dock', 'Cartão de memória', 'Jogos inclusos', 'Manual', 'Carregador', 'Case'];

/* ---------- Capas geradas (SVG) para os exemplos ---------- */
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function escXml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}
function quebrarLinhas(texto, max) {
  const palavras = texto.split(/\s+/);
  const linhas = [];
  let atual = '';
  for (const p of palavras) {
    if ((atual + ' ' + p).trim().length > max && atual) { linhas.push(atual); atual = p; }
    else atual = (atual + ' ' + p).trim();
  }
  if (atual) linhas.push(atual);
  return linhas.slice(0, 5);
}
function capaGerada(titulo, catId, proporcao) {
  const c = CAT[catId];
  const h = hashStr(titulo);
  const W = 400, H = proporcao === '1:1' ? 400 : 600;
  const hue = (c.hue + (h % 44) - 22 + 360) % 360;
  const sat = 38 + ((h >>> 3) % 22);
  const c1 = `hsl(${hue}, ${sat}%, 34%)`;
  const c2 = `hsl(${(hue + 32) % 360}, ${sat + 8}%, 11%)`;
  const c3 = `hsl(${(hue + ((h & 1) ? -28 : 28) + 360) % 360}, 72%, 62%)`;
  const cx = 70 + ((h >>> 5) % 260);
  const cy = 70 + ((h >>> 9) % Math.round(H * 0.4));
  const r = 80 + ((h >>> 13) % 110);
  const estilo = (h >>> 17) % 3;
  let formas = '';
  if (estilo === 0) {
    formas = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c3}" opacity=".55"/><circle cx="${W - cx / 2}" cy="${cy + r}" r="${r / 2.4}" fill="#fff" opacity=".08"/>`;
  } else if (estilo === 1) {
    for (let i = 0; i < 6; i++) formas += `<circle cx="${cx}" cy="${cy}" r="${r - i * 16}" fill="none" stroke="${c3}" stroke-width="3" opacity="${0.7 - i * 0.1}"/>`;
  } else {
    for (let i = 0; i < 7; i++) formas += `<rect x="${-200 + i * 70}" y="-40" width="26" height="${H * 1.6}" fill="${c3}" opacity="${0.12 + (i % 3) * 0.07}" transform="rotate(${18 + (h % 14)} 200 300)"/>`;
    formas += `<circle cx="${cx}" cy="${cy}" r="${r / 1.6}" fill="${c3}" opacity=".5"/>`;
  }
  const linhas = quebrarLinhas(titulo, 13);
  const fs = linhas.length > 3 ? 34 : linhas.length > 2 ? 38 : 42;
  const y0 = H - 44 - (linhas.length - 1) * fs * 1.08;
  const texto = linhas.map((l, i) => `<text x="30" y="${(y0 + i * fs * 1.08).toFixed(0)}" font-family="Georgia, 'Times New Roman', serif" font-size="${fs}" font-weight="700" fill="#fff" letter-spacing="-0.5">${escXml(l)}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>` +
    `<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#g)"/>${formas}<rect width="${W}" height="${H}" fill="url(#v)"/>` +
    `${texto}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/* ---------- Dados de exemplo (2025 e 2026) ---------- */
const EXEMPLOS_BASE = [
  // 2026
  { c: 'filme', a: 2026, t: 'Pecadores', l: '2025-04-17', n: 5, o: 'Cinema · IMAX', r: 'Blues, terror e drama histórico na mesma panela, com uma confiança absurda. A sequência musical no meio do filme é das coisas mais bonitas que vi no cinema em anos.' },
  { c: 'filme', a: 2026, t: 'Uma Batalha Após a Outra', l: '2025-09-25', n: 4.5, o: 'Cinema', r: 'Caótico, engraçado e tenso na medida certa. Elenco inteiro em estado de graça e uma perseguição final que dá vontade de aplaudir.' },
  { c: 'filme', a: 2026, t: 'Superman', l: '2025-07-10', n: 3.5, o: 'HBO Max', r: 'Leve, colorido e otimista. Tem personagem demais disputando espaço, mas o Krypto rouba todas as cenas.' },
  { c: 'anime', a: 2026, t: 'Frieren e a Jornada para o Além', l: '2023-09-29', n: 5, o: 'Crunchyroll', r: 'Uma reflexão delicada sobre tempo, memória e luto. Cada episódio parece um conto curto — e a trilha é um abraço.' },
  { c: 'anime', a: 2026, t: 'Dandadan', l: '2024-10-03', n: 4.5, o: 'Netflix', r: 'Energia pura. Abertura viciante e uma animação que não para de surpreender.', semCapa: true },
  { c: 'serie', a: 2026, t: 'Ruptura — 2ª temporada', l: '2025-01-17', n: 5, o: 'Apple TV+', r: 'Mais estranha, mais ambiciosa e ainda mais angustiante. O final me deixou dias pensando.' },
  { c: 'serie', a: 2026, t: 'The Pitt', l: '2025-01-09', n: 4.5, o: 'HBO Max', r: 'Um plantão em tempo real que não dá respiro. Atuações muito humanas e nenhum episódio sobrando.' },
  { c: 'duogame', a: 2026, t: 'Split Fiction', l: '2025-03-06', n: 5, o: 'PS5 · em dupla', r: 'Cada fase é praticamente um jogo diferente. Rimos e gritamos juntos do começo ao fim — o melhor co-op que já jogamos.' },
  { c: 'duogame', a: 2026, t: 'It Takes Two', l: '2021-03-26', n: 4.5, o: 'PS5 · revisitado', r: 'Rejogado este ano e continua criativo demais. A fase do relógio segue genial.' },
  { c: 'jogosd', a: 2026, t: 'Clair Obscur: Expedition 33', l: '2025-04-24', n: 5, o: 'PC · Game Pass', r: 'Combate por turnos com reflexo, direção de arte belíssima e uma trilha sonora inesquecível. Chorei no ato 2.' },
  { c: 'jogosd', a: 2026, t: 'Hollow Knight: Silksong', l: '2025-09-04', n: 4.5, o: 'Switch 2', r: 'Difícil, lindo e cheio de segredos. A movimentação da Hornet é deliciosa.' },
  { c: 'jogosb', a: 2026, t: 'Hades II', l: '2025-09-25', n: 4.5, o: 'Switch 2', r: 'Viciante como o primeiro, com mais camadas de build. "Só mais uma run" virou lema da casa.' },
  { c: 'jogosb', a: 2026, t: 'Mario Kart World', l: '2025-06-05', n: 4, o: 'Switch 2', r: 'O modo livre é ótimo para relaxar; as corridas online são caos puro.', semCapa: true },
  { c: 'cafe', a: 2026, t: 'Bourbon Amarelo — Sul de Minas', l: '2026-03', n: 4.5, o: 'Microlote · 250 g', r: 'Notas de caramelo e castanha, acidez baixa e corpo médio. Perfeito no coado da manhã.',
    cafe: { torra: 'Média', origem: 'Sul de Minas, MG', metodos: ['V60', 'Coador de pano'] } },
  { c: 'cafe', a: 2026, t: 'Etiópia Yirgacheffe', l: '2026-05', n: 5, o: 'Lavado · grão especial', r: 'Floral, bergamota e limão-siciliano. Xícara limpa e super aromática — o melhor do ano.',
    cafe: { torra: 'Clara', origem: 'Yirgacheffe, Etiópia', metodos: ['V60', 'AeroPress'] } },
  { c: 'cafe', a: 2026, t: 'Catuaí Vermelho — Chapada Diamantina', l: '2026-08', n: 4, o: 'Natural', r: 'Frutas amarelas e mel, finalização longa. Na prensa fica bem mais encorpado.',
    cafe: { torra: 'Média-Clara', origem: 'Chapada Diamantina, BA', metodos: ['AeroPress', 'Prensa Francesa'] } },
  { c: 'cafe', a: 2026, t: 'Blend Espresso — Cerrado Mineiro', l: '2026-02', n: 3.5, o: '1 kg', r: 'Chocolate amargo e corpo alto. Ótimo com leite, um pouco amargo puro.', semCapa: true,
    cafe: { torra: 'Média-Escura', origem: 'Cerrado Mineiro, MG', metodos: ['Espresso', 'Moka'] } },
  { c: 'console', a: 2026, t: 'Nintendo Switch 2', l: '2025-06-05', n: 5, o: 'Comprado na pré-venda', r: 'Tela linda, Joy-Con magnéticos firmes e retrocompatibilidade excelente. Valeu cada centavo.',
    console: { valor: 4499, estado: 'Novo / Lacrado', acessorios: ['Joy-Con 2', 'Dock', 'Cabo HDMI', 'Mario Kart World'] } },
  { c: 'console', a: 2026, t: 'PlayStation 2 Slim', l: '2004-11', n: 4, o: 'Compra de usado', r: 'Para matar a saudade. Leitor ainda firme; um dos controles está com o analógico gasto.',
    console: { valor: 650, estado: 'Usado / Bom estado', acessorios: ['2 controles', 'Memory card 8 MB', 'Cabos originais'] } },
  // 2025
  { c: 'filme', a: 2025, t: 'Ainda Estou Aqui', l: '2024-11-07', n: 5, o: 'Cinema', r: 'Contido e devastador. A protagonista sustenta o filme inteiro no olhar.' },
  { c: 'filme', a: 2025, t: 'Duna: Parte Dois', l: '2024-02-29', n: 4.5, o: 'IMAX', r: 'Escala épica e um som que faz a poltrona tremer. A arena em preto e branco é inesquecível.' },
  { c: 'filme', a: 2025, t: 'Conclave', l: '2024-10-25', n: 4, o: 'Prime Video', r: 'Thriller de diálogos afiados e figurino impecável.' },
  { c: 'anime', a: 2025, t: 'Solo Leveling', l: '2024-01-07', n: 3.5, o: 'Crunchyroll', r: 'Pancadaria muito bem animada, mas a história é bem rasa.' },
  { c: 'serie', a: 2025, t: 'Xógum: A Gloriosa Saga do Japão', l: '2024-02-27', n: 5, o: 'Disney+', r: 'Política, honra e paciência. Produção caprichada em cada detalhe.' },
  { c: 'serie', a: 2025, t: 'O Urso — 3ª temporada', l: '2024-06-26', n: 3.5, o: 'Disney+', r: 'Mais contemplativa, às vezes lenta demais, mas ainda com momentos lindos.', semCapa: true },
  { c: 'duogame', a: 2025, t: 'Overcooked! 2', l: '2018-08-07', n: 4, o: 'Switch', r: 'O teste definitivo de qualquer relacionamento. Gritaria garantida.' },
  { c: 'duogame', a: 2025, t: 'Unravel Two', l: '2018-06-09', n: 3.5, o: 'PS4', r: 'Fofo e relaxante, com quebra-cabeças simples. Bom para uma tarde tranquila.' },
  { c: 'jogosd', a: 2025, t: 'Astro Bot', l: '2024-09-06', n: 5, o: 'PS5', r: 'Pura alegria. Cada fase traz uma ideia nova e o controle brilha.' },
  { c: 'jogosd', a: 2025, t: 'Metaphor: ReFantazio', l: '2024-10-11', n: 4.5, o: 'PS5', r: 'Interface estilosa e um sistema de calendário viciante.' },
  { c: 'jogosb', a: 2025, t: 'Balatro', l: '2024-02-20', n: 5, o: 'Celular · PC', r: 'Roguelike de pôquer que consumiu minhas noites. Simples de aprender, impossível de largar.' },
  { c: 'jogosb', a: 2025, t: 'Animal Well', l: '2024-05-09', n: 4, o: 'PC', r: 'Metroidvania cheio de mistérios escondidos. Atmosfera única.' },
  { c: 'cafe', a: 2025, t: 'Yellow Bourbon — Mantiqueira de Minas', l: '2025-04', n: 4.5, o: 'Cereja descascado', r: 'Doce, com notas de rapadura e laranja. Equilíbrio impecável.',
    cafe: { torra: 'Média', origem: 'Mantiqueira de Minas, MG', metodos: ['V60', 'Chemex'] } },
  { c: 'cafe', a: 2025, t: 'Quênia AA', l: '2025-09', n: 4, o: 'Lavado', r: 'Acidez vibrante de groselha e tomate-cereja. Pede uma moagem bem acertada.',
    cafe: { torra: 'Clara', origem: 'Nyeri, Quênia', metodos: ['V60'] } },
  { c: 'console', a: 2025, t: 'PlayStation 5 Slim', l: '2023-11-10', n: 4.5, o: 'Versão com leitor de disco', r: 'Comprado de um amigo com seis meses de uso. Silencioso e impecável.',
    console: { valor: 3299, estado: 'Seminovo', acessorios: ['1 controle', 'Base vertical', 'Cabos originais', 'Caixa'] } },
  { c: 'console', a: 2025, t: 'Game Boy Advance SP', l: '2003-03-23', n: 5, o: 'Restaurado por loja especializada', r: 'Tela retroiluminada nova e carcaça trocada. Uma joia de coleção.',
    console: { valor: 780, estado: 'De coleção / Restaurado', acessorios: ['Carregador', 'Capa de proteção', 'Pokémon Emerald'] } },
];

function gerarExemplos() {
  const porAno = {};
  return EXEMPLOS_BASE.map((b, idx) => {
    const k = (porAno[b.a] = (porAno[b.a] ?? -1) + 1);
    const total = EXEMPLOS_BASE.filter(x => x.a === b.a).length;
    const mes = Math.min(10, Math.floor((k * 11) / total));
    const criado = new Date(Date.UTC(b.a, mes, 3 + (k % 20), 15, idx)).toISOString();
    const proporcao = (b.c === 'cafe' || b.c === 'console') ? '1:1' : '2:3';
    const item = {
      id: 'exemplo-' + String(idx + 1).padStart(2, '0'),
      categoria: b.c,
      titulo: b.t,
      ano: b.a,
      capa: b.semCapa ? '' : capaGerada(b.t, b.c, proporcao),
      proporcao,
      lancamento: b.l,
      nota: b.n,
      review: b.r,
      obs: b.o || '',
      ordem: idx,
      criadoEm: criado,
      atualizadoEm: criado,
      exemplo: true,
    };
    if (b.cafe) item.cafe = { ...b.cafe };
    if (b.console) item.console = { ...b.console };
    return item;
  });
}
