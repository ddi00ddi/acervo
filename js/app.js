'use strict';
(function () {
  /* =========================================================
     Estado e utilidades
     ========================================================= */
  const ANO_ATUAL = new Date().getFullYear();
  const ANO_MIN = 2025; // primeiro ano do acervo
  const ANO_MAX = 2200;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('acervo.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('acervo.' + k, JSON.stringify(v)); } catch (e) { /* cota */ } },
  };

  const S = {
    itens: [],
    ano: LS.get('ano', ANO_ATUAL),
    anosExtras: LS.get('anosExtras', []),
    rota: 'inicio',
    f: { busca: '', cat: 'todas', min: 0, ordem: LS.get('ordem', 'nota-desc') },
    rk: { cat: 'geral', desempate: LS.get('desempate', 'manual'), modo: LS.get('rkModo', 'lista') },
    flashId: null,
    instalar: null,
  };

  const NAV = [
    { id: 'inicio', nome: 'Visão geral', curto: 'Início', icone: 'home' },
    { id: 'galeria', nome: 'Galeria', curto: 'Galeria', icone: 'grid' },
    { id: 'ranking', nome: 'Ranking', curto: 'Ranking', icone: 'trophy' },
    { id: 'ajustes', nome: 'Ajustes', curto: 'Ajustes', icone: 'settings' },
  ];
  const ORDENS = [
    { id: 'nota-desc', nome: 'Maior nota' },
    { id: 'nota-asc', nome: 'Menor nota' },
    { id: 'lanc-desc', nome: 'Lançamento mais recente' },
    { id: 'recentes', nome: 'Adicionados recentemente' },
    { id: 'titulo', nome: 'Título (A–Z)' },
  ];
  const FAIXAS = [
    { v: 0, nome: 'Qualquer nota' }, { v: 3, nome: '3+' }, { v: 4, nome: '4+' }, { v: 4.5, nome: '4,5+' }, { v: 5, nome: 'Só 5' },
  ];
  const NOTA_ROTULO = { 0: 'Sem nota', 0.5: 'Péssimo', 1: 'Muito ruim', 1.5: 'Ruim', 2: 'Fraco', 2.5: 'Mediano', 3: 'Ok', 3.5: 'Bom', 4: 'Muito bom', 4.5: 'Excelente', 5: 'Obra-prima' };
  const TIERS = [
    { id: 'S', min: 5, max: 5, cor: '#f28b82', faixa: '5,0' },
    { id: 'A', min: 4, max: 4.5, cor: '#f6b26b', faixa: '4,0–4,5' },
    { id: 'B', min: 3, max: 3.5, cor: '#f9d77e', faixa: '3,0–3,5' },
    { id: 'C', min: 2, max: 2.5, cor: '#a8d58b', faixa: '2,0–2,5' },
    { id: 'D', min: 0.5, max: 1.5, cor: '#8ab4f8', faixa: '0,5–1,5' },
  ];
  const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const MESES_LONGOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fmtNota = n => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtMedia = n => (Number(n) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const BRL0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const fmtBRL = v => BRL.format(Number(v) || 0);
  const fmtBRLc = v => (Number(v) % 1 === 0 ? BRL0 : BRL).format(Number(v) || 0);
  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const clampNota = n => Math.min(5, Math.max(0, Math.round((Number(n) || 0) * 2) / 2));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const moda = arr => {
    const cont = {};
    arr.filter(Boolean).forEach(v => { cont[v] = (cont[v] || 0) + 1; });
    const top = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
    return top ? top[0] : '';
  };
  const cmpTitulo = (a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' });

  function safeUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^data:image\//i.test(u) || /^blob:/i.test(u)) return u;
    if (/^https?:\/\//i.test(u)) return u;
    return '';
  }
  function fmtLanc(l, longo) {
    if (!l) return '';
    const [a, m, d] = l.split('-');
    if (!m) return a;
    const mi = parseInt(m, 10) - 1;
    if (!d) return longo ? `${MESES_LONGOS[mi]} de ${a}` : `${MESES[mi]} ${a}`;
    return longo ? `${parseInt(d, 10)} de ${MESES_LONGOS[mi].toLowerCase()} de ${a}` : `${parseInt(d, 10)} ${MESES[mi]} ${a}`;
  }
  const anoLanc = l => (l ? l.slice(0, 4) : '');
  function fmtDataHora(iso) {
    try { return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }); } catch (e) { return ''; }
  }

  /* Área de corte (frações 0–1), usada só em capas por link. */
  function normalizarCorte(raw) {
    const c = raw.corte;
    if (!c || !/^https?:/i.test(String(raw.capa || '').trim())) return null;
    const [x, y, w, h] = [c.x, c.y, c.w, c.h].map(Number);
    const ok = [x, y, w, h].every(Number.isFinite) && w > 0.001 && h > 0.001 && x >= 0 && y >= 0 && x + w <= 1.001 && y + h <= 1.001;
    return ok ? { x, y, w, h } : null;
  }

  /* Normaliza qualquer item (do banco, do formulário ou de um backup importado). */
  function normalizarItem(raw) {
    const cat = CAT[raw.categoria] ? raw.categoria : 'filme';
    const agora = new Date().toISOString();
    const ano = parseInt(raw.ano, 10);
    const it = {
      id: String(raw.id || uid()),
      categoria: cat,
      titulo: String(raw.titulo || raw.nome || '').trim().slice(0, 200) || 'Sem título',
      ano: ano >= 1900 && ano <= 2200 ? ano : ANO_ATUAL,
      capa: safeUrl(raw.capa),
      proporcao: raw.proporcao === '1:1' ? '1:1' : '2:3',
      corte: normalizarCorte(raw),
      lancamento: /^\d{4}(-\d{2}(-\d{2})?)?$/.test(raw.lancamento || '') ? raw.lancamento : '',
      nota: clampNota(raw.nota),
      review: String(raw.review || '').slice(0, 20000),
      obs: String(raw.obs || '').slice(0, 500),
      ordem: Number.isFinite(Number(raw.ordem)) ? Number(raw.ordem) : Date.now(),
      criadoEm: raw.criadoEm || agora,
      atualizadoEm: raw.atualizadoEm || raw.criadoEm || agora,
      exemplo: !!raw.exemplo,
    };
    if (cat === 'cafe') {
      const c = raw.cafe || {};
      it.cafe = {
        torra: String(c.torra || ''),
        origem: String(c.origem || '').slice(0, 160),
        metodos: Array.isArray(c.metodos) ? [...new Set(c.metodos.map(m => String(m).trim()).filter(Boolean))] : [],
      };
    }
    if (cat === 'console') {
      const c = raw.console || {};
      it.console = {
        valor: Math.max(0, Math.round((Number(c.valor) || 0) * 100) / 100),
        estado: String(c.estado || ''),
        acessorios: Array.isArray(c.acessorios) ? [...new Set(c.acessorios.map(m => String(m).trim()).filter(Boolean))] : [],
      };
    }
    if (CAT[cat].prox) {
      const p = raw.proxima || {};
      it.proxima = { data: /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(p.data || '') ? p.data : '', fim: !!p.fim };
    }
    if (CAT[cat].meio) {
      it.meios = (Array.isArray(raw.meios) ? raw.meios : []).filter(m => m && m.id && m.nome)
        .map(m => ({ id: String(m.id), nome: String(m.nome).trim().slice(0, 200) }));
    }
    if (cat === 'local') it.local = { tipo: TIPOS_LOCAL.includes(raw.local?.tipo) ? raw.local.tipo : '' };
    if (cat === 'album') it.album = { artista: String(raw.album?.artista || '').trim().slice(0, 160) };
    if (cat === 'fone') {
      const c = raw.fone || {};
      it.fone = Object.fromEntries(FONE_CAMPOS.map(k => [k.id, k.ops.includes(c[k.id]) ? c[k.id] : '']));
      it.fone.variacoes = (Array.isArray(c.variacoes) ? c.variacoes : []).filter(v => v && typeof v === 'object').map(v => ({
        ponteira: String(v.ponteira || '').trim().slice(0, 80),
        som: String(v.som || '').trim().slice(0, 1000),
        conforto: String(v.conforto || '').trim().slice(0, 1000),
      })).filter(v => v.ponteira || v.som || v.conforto);
    }
    return it;
  }

  /* =========================================================
     Seletores de dados
     ========================================================= */
  const doAno = (ano = S.ano) => S.itens.filter(i => i.ano === ano);
  function anosDisponiveis() {
    const set = new Set([S.ano, ...S.anosExtras, ...S.itens.map(i => i.ano)]);
    for (let a = ANO_MIN; a <= ANO_ATUAL; a++) set.add(a); // sempre de 2025 até o ano atual
    return [...set].filter(Number.isFinite).sort((a, b) => b - a);
  }
  function media(its) {
    const av = its.filter(i => i.nota > 0);
    return av.length ? av.reduce((s, i) => s + i.nota, 0) / av.length : 0;
  }
  const totalConsoles = its => its.filter(i => i.categoria === 'console').reduce((s, i) => s + (i.console?.valor || 0), 0);
  /* Onde o jogo foi jogado: guarda o id do console, para acompanhar mudanças de nome, e o nome, caso ele seja excluído. */
  const nomesMeios = i => [...new Set((i.meios || []).map(m => S.itens.find(c => c.id === m.id && c.categoria === 'console')?.titulo || m.nome))];
  function opcoesMeios() {
    const vistos = new Set();
    return [...S.itens.filter(i => i.categoria === 'console').sort(cmpTitulo).map(i => ({ id: i.id, nome: i.titulo })), MEIO_PARSEC]
      .filter(m => !vistos.has(norm(m.nome)) && vistos.add(norm(m.nome)));
  }
  /* As variações ficam guardadas se o tipo mudar, mas só valem para IEM. */
  const variacoesIem = i => (i.fone?.tipo === TIPO_IEM ? i.fone.variacoes || [] : []);
  function haystack(i) {
    const partes = [i.titulo, i.obs, CAT[i.categoria].nome];
    if (i.cafe) partes.push(i.cafe.origem, i.cafe.torra, ...i.cafe.metodos);
    if (i.console) partes.push(i.console.estado, ...i.console.acessorios);
    if (i.proxima) partes.push(i.proxima.fim ? 'finalizada' : i.proxima.data ? 'com previsão' : '');
    partes.push(...nomesMeios(i));
    if (i.local) partes.push(i.local.tipo);
    if (i.album) partes.push(i.album.artista);
    if (i.fone) {
      const o = i.fone;
      partes.push(rotuloFone(o.tipo), o.conexao, { Sim: 'com ponteiras', Não: 'sem ponteiras' }[o.ponteiras], o.conforto === 'Sim' ? 'confortável' : '',
        o.grave && `grave ${o.grave}`, o.agudo && `agudo ${o.agudo}`, ...variacoesIem(i).flatMap(v => [v.ponteira, v.som, v.conforto]));
    }
    return norm(partes.join(' '));
  }
  function ordenar(lista, ordem) {
    const l = lista.slice();
    const fns = {
      'nota-desc': (a, b) => (b.nota - a.nota) || cmpTitulo(a, b),
      'nota-asc': (a, b) => ((a.nota || 99) - (b.nota || 99)) || cmpTitulo(a, b),
      'lanc-desc': (a, b) => (b.lancamento || '').localeCompare(a.lancamento || '') || cmpTitulo(a, b),
      'recentes': (a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''),
      'titulo': cmpTitulo,
    };
    return l.sort(fns[ordem] || fns['nota-desc']);
  }
  function filtrarGaleria() {
    let its = doAno();
    if (S.f.cat !== 'todas') its = its.filter(i => i.categoria === S.f.cat);
    if (S.f.min > 0) its = its.filter(i => i.nota >= S.f.min);
    const q = norm(S.f.busca).trim();
    if (q) {
      const termos = q.split(/\s+/);
      its = its.filter(i => { const h = haystack(i); return termos.every(t => h.includes(t)); });
    }
    return ordenar(its, S.f.ordem);
  }
  function listaRanking() {
    let its = doAno().filter(i => i.nota > 0);
    if (S.rk.cat !== 'geral') its = its.filter(i => i.categoria === S.rk.cat);
    const manual = S.rk.desempate === 'manual';
    return its.sort((a, b) => (b.nota - a.nota) || (manual ? (a.ordem - b.ordem) : 0) || cmpTitulo(a, b));
  }

  /* =========================================================
     Componentes de HTML
     ========================================================= */
  function starsHTML(n, tam = '') {
    const p = ((Number(n) || 0) / 5 * 100).toFixed(1);
    const rot = n ? `${fmtNota(n)} de 5 estrelas` : 'Sem nota';
    return `<span class="stars ${tam}" style="--p:${p}%" role="img" aria-label="${rot}"></span>`;
  }
  function chipCat(c, lg) {
    return `<span class="chip-cat${lg ? ' lg' : ''}" style="--c:${c.cor}">${icon(c.icone)}${esc(lg ? c.nome : c.singular)}</span>`;
  }
  function capaHTML(it, opts = {}) {
    const c = CAT[it.categoria];
    const ph = `<div class="ph">${icon(c.icone)}<span>${esc(c.singular)}</span></div>`;
    const ratio = opts.ratioReal && it.proporcao === '1:1' ? ' r11' : '';
    const url = safeUrl(it.capa);
    if (!url) return `<div class="capa vazia${ratio}" style="--c:${c.cor}">${ph}</div>`;
    const sq = !ratio && it.proporcao === '1:1';
    const lazy = opts.eager ? '' : ' loading="lazy"';
    const corte = it.corte;
    const foto = `<img class="capa-img${corte ? ' cortada' : ''}" src="${esc(url)}" alt=""${corte ? ` style="${estiloCorte(corte)}"` : ''}${lazy} referrerpolicy="no-referrer" onerror="this.closest('.capa').classList.add('quebrada')">`;
    return `<div class="capa${ratio}${sq ? ' sq' : ''}" style="--c:${c.cor}">` +
      (sq ? `<img class="capa-bg" src="${esc(url)}" alt=""${lazy} referrerpolicy="no-referrer">` : '') +
      (corte ? `<div class="capa-corte" style="aspect-ratio:${it.proporcao === '1:1' ? '1 / 1' : '2 / 3'}">${foto}</div>` : foto) + `${ph}</div>`;
  }
  function resumoTexto(it) {
    if (it.categoria === 'cafe' && it.cafe) {
      const m = it.cafe.metodos;
      const met = m.length ? m[0] + (m.length > 1 ? ` +${m.length - 1}` : '') : '';
      return [met, it.cafe.torra].filter(Boolean).join(' · ');
    }
    if (it.categoria === 'console' && it.console) {
      return [it.console.valor ? fmtBRLc(it.console.valor) : '', ESTADO_CURTO[it.console.estado] || it.console.estado].filter(Boolean).join(' · ');
    }
    if (it.proxima) return it.proxima.fim ? 'Finalizada' : it.proxima.data ? 'Próx.: ' + fmtLanc(it.proxima.data) : '';
    if (it.meios) { const n = nomesMeios(it); return n.length ? n[0] + (n.length > 1 ? ` +${n.length - 1}` : '') : ''; }
    if (it.categoria === 'local') return it.local?.tipo || '';
    if (it.categoria === 'album') return it.album?.artista || '';
    if (it.categoria === 'fone' && it.fone) return [rotuloFone(it.fone.tipo), it.fone.conexao].filter(Boolean).join(' · ');
    return '';
  }
  function resumoChip(it) {
    const t = resumoTexto(it);
    if (!t) return '';
    const ic = it.categoria === 'console' ? 'wallet' : it.proxima ? (it.proxima.fim ? 'check' : 'calendar') : it.meios ? 'cat-console' : CAT[it.categoria].icone;
    return `<span class="chip-resumo">${icon(ic)}<span class="t">${esc(t)}</span></span>`;
  }
  function cardHTML(it, i = 0) {
    const c = CAT[it.categoria];
    const al = anoLanc(it.lancamento);
    return `<article class="card${S.flashId === it.id ? ' flash' : ''}" style="--c:${c.cor};animation-delay:${Math.min(i, 16) * 22}ms" data-action="detalhe" data-id="${esc(it.id)}" tabindex="0" role="button" aria-label="${esc(it.titulo)}, ${it.nota ? fmtNota(it.nota) + ' estrelas' : 'sem nota'}">
      ${capaHTML(it)}
      <span class="cat-badge" title="${esc(c.nome)}">${icon(c.icone)}</span>
      <div class="card-body">
        <h3 class="card-title">${esc(it.titulo)}</h3>
        <div class="card-rating">${starsHTML(it.nota)}<span>${it.nota ? fmtNota(it.nota) : '—'}</span></div>
        <div class="card-meta">${chipCat(c)}${al ? `<span>${al}</span>` : ''}</div>
        ${resumoChip(it)}
      </div>
    </article>`;
  }
  function vazioHTML({ icone = 'sparkle', titulo, texto, acao = '', compacto = false }) {
    return `<div class="vazio${compacto ? ' compacto' : ''}">${compacto ? '' : `<div class="vazio-ico">${icon(icone)}</div><h3>${titulo}</h3>`}<p>${texto}</p>${acao}</div>`;
  }
  function bannerExemplos() {
    const n = S.itens.filter(i => i.exemplo).length;
    if (!n || LS.get('bannerOculto', false)) return '';
    return `<div class="banner">${icon('sparkle')}<p><strong>Você está vendo ${n} registros de exemplo.</strong> Explore à vontade — quando quiser começar do zero, é só limpar.</p>
      <button class="btn sm" data-action="limpar-exemplos">${icon('trash')}Limpar exemplos</button>
      <button class="icon-btn sm" data-action="ocultar-banner" aria-label="Ocultar aviso">${icon('x')}</button></div>`;
  }
  function headHTML(eyebrow, titulo, sub) {
    return `<header class="page-head"><div><span class="eyebrow">${eyebrow}</span><h1>${titulo}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}</div>
      <button class="btn primary" data-action="novo">${icon('plus')}Novo registro</button></header>`;
  }

  /* =========================================================
     Chrome (sidebar, topbar, navegação inferior)
     ========================================================= */
  function montarChrome() {
    $('#ano-prev').innerHTML = icon('left');
    $('#ano-next').innerHTML = icon('right');
    $('#btn-novo-side').innerHTML = `${icon('plus')}Novo registro`;
    $('#side-nav').innerHTML = NAV.map(n => `<a href="#/${n.id}" class="nav-link" data-rota="${n.id}">${icon(n.icone)}<span>${n.nome}</span></a>`).join('');
    const bn = NAV.map(n => `<a href="#/${n.id}" class="bn-link" data-rota="${n.id}">${icon(n.icone)}<span>${n.curto}</span></a>`);
    bn.splice(2, 0, `<button class="fab" data-action="novo" aria-label="Novo registro">${icon('plus')}</button>`);
    $('#bottomnav').innerHTML = bn.join('');
  }
  function atualizarChrome() {
    const anos = anosDisponiveis();
    const cont = {};
    S.itens.forEach(i => { cont[i.ano] = (cont[i.ano] || 0) + 1; });
    const pills = anos.map(a => `<button class="ano-pill${a === S.ano ? ' ativo' : ''}" data-action="ano" data-ano="${a}" aria-pressed="${a === S.ano}">${a}${cont[a] ? `<span class="n">${cont[a]}</span>` : ''}</button>`).join('') +
      `<button class="ano-pill add" data-action="novo-ano" aria-label="Adicionar ano" title="Adicionar ano">${icon('plus')}</button>`;
    $('#anos-side').innerHTML = pills;
    $('#anos-top').innerHTML = pills;
    const ag = $('#ano-grande');
    if (ag.textContent !== String(S.ano)) { ag.textContent = S.ano; ag.classList.remove('troca'); void ag.offsetWidth; ag.classList.add('troca'); }
    const idx = anos.indexOf(S.ano);
    $('#ano-prev').disabled = idx >= anos.length - 1;
    $('#ano-next').disabled = idx <= 0;
    $$('[data-rota]').forEach(a => a.classList.toggle('ativo', a.dataset.rota === S.rota));
    $$('[data-rota]').forEach(a => a.toggleAttribute('aria-current', a.dataset.rota === S.rota));
    const its = doAno();
    $('#side-cats').innerHTML = `<span class="eyebrow">Categorias em ${S.ano}</span>` + CATEGORIAS.map(c => {
      const n = its.filter(i => i.categoria === c.id).length;
      return `<button class="side-cat" style="--c:${c.cor}" data-action="ir-cat" data-cat="${c.id}"><i class="dot"></i>${esc(c.nome)}<span class="qt">${n}</span></button>`;
    }).join('');
    const escuro = document.documentElement.dataset.tema === 'escuro';
    $('#tema-side').innerHTML = `${icon(escuro ? 'sun' : 'moon')}<span>${escuro ? 'Modo claro' : 'Modo escuro'}</span>`;
    $('#tema-top').innerHTML = icon(escuro ? 'sun' : 'moon');
    const ativo = $('#anos-top .ativo');
    if (ativo) {
      const box = $('#anos-top');
      const alvo = ativo.offsetLeft - box.clientWidth / 2 + ativo.clientWidth / 2;
      box.scrollTo({ left: Math.max(0, alvo), behavior: 'smooth' });
    }
  }

  /* =========================================================
     Views
     ========================================================= */
  function viewInicio() {
    const its = doAno();
    const ano = S.ano;
    if (!its.length) {
      const outros = anosDisponiveis().filter(a => a !== ano && doAno(a).length);
      return bannerExemplos() + headHTML('Visão geral', `Seu <em>${ano}</em>`, 'Nenhum registro neste ano ainda.') +
        vazioHTML({
          icone: 'calendar', titulo: `Um ${ano} em branco`,
          texto: 'Comece registrando um filme, um jogo, aquele café especial ou o console que chegou. Tudo fica salvo aqui no seu navegador.',
          acao: `<div class="chips"><button class="btn primary" data-action="novo">${icon('plus')}Adicionar primeiro registro</button>${outros.slice(0, 3).map(a => `<button class="btn" data-action="ano" data-ano="${a}">Ver ${a}</button>`).join('')}</div>`,
        });
    }
    const avaliados = its.filter(i => i.nota > 0);
    const med = media(its);
    const cincos = ordenar(its.filter(i => i.nota === 5), 'recentes');
    const consoles = its.filter(i => i.categoria === 'console');
    const total = totalConsoles(its);
    const anterior = doAno(ano - 1);
    let delta = '';
    if (anterior.length) {
      const d = its.length - anterior.length;
      delta = `<span class="delta${d < 0 ? ' neg' : ''}">${d >= 0 ? '+' : ''}${d}</span> vs ${ano - 1}`;
    }
    const maxCat = Math.max(1, ...CATEGORIAS.map(c => its.filter(i => i.categoria === c.id).length));

    const stats = `<div class="stats">
      <div class="stat"><span class="stat-label">${icon('grid')}Registros no ano</span><span class="stat-valor">${its.length}</span><span class="stat-extra">${plural(avaliados.length, 'avaliado', 'avaliados')}${delta ? ' · ' + delta : ''}</span></div>
      <div class="stat" style="--c:var(--star)"><span class="stat-label">${icon('star')}Média geral</span><span class="stat-valor">${avaliados.length ? fmtMedia(med) : '—'}</span><span class="stat-extra">${starsHTML(med, 'md')}</span></div>
      <div class="stat" style="--c:#f28b82"><span class="stat-label">${icon('trophy')}Notas máximas</span><span class="stat-valor">${cincos.length}</span><span class="stat-extra">${cincos.length ? 'itens com 5 estrelas' : 'nenhum 5 estrelas ainda'}</span></div>
      <div class="stat" style="--c:${CAT.console.cor}"><span class="stat-label">${icon('wallet')}Investido em consoles</span><span class="stat-valor menor">${fmtBRL(total)}</span><span class="stat-extra">${plural(consoles.length, 'console adquirido', 'consoles adquiridos')}</span></div>
    </div>`;

    const cats = `<section class="secao"><div class="secao-head"><h2>Por categoria</h2><a class="link" href="#/galeria">Ver galeria ${icon('right')}</a></div>
      <div class="cat-grid">${CATEGORIAS.map(c => {
        const ci = its.filter(i => i.categoria === c.id);
        const m = media(ci);
        return `<button class="cat-tile${ci.length ? '' : ' zero'}" style="--c:${c.cor}" data-action="ir-cat" data-cat="${c.id}">
          <div class="cat-tile-top"><span class="cat-ico">${icon(c.icone)}</span><span class="num">${ci.length}</span></div>
          <div><div class="nome">${esc(c.nome)}</div><div class="med">${m ? `${starsHTML(m)} ${fmtMedia(m)}` : 'sem avaliações'}</div></div>
          <div class="barra"><i style="--w:${(ci.length / maxCat * 100).toFixed(0)}%"></i></div>
        </button>`;
      }).join('')}</div></section>`;

    const destaques = `<section class="secao"><div class="secao-head"><h2>${icon('sparkle')}Destaques do ano</h2>${cincos.length ? `<a class="link" href="#/ranking">Ver ranking ${icon('right')}</a>` : ''}</div>
      ${cincos.length ? `<div class="rail">${cincos.map((it, i) => cardHTML(it, i)).join('')}</div>`
        : vazioHTML({ compacto: true, texto: 'Os itens que você avaliar com 5 estrelas aparecem aqui.' })}</section>`;

    // Histograma de notas
    const bins = [];
    for (let v = 0.5; v <= 5; v += 0.5) bins.push({ v, n: its.filter(i => i.nota === v).length });
    const maxBin = Math.max(1, ...bins.map(b => b.n));
    const histo = `<div class="panel"><h2>${icon('star')}Distribuição de notas</h2><p>${plural(avaliados.length, 'item avaliado', 'itens avaliados')} em ${ano}</p>
      <div class="histo">${bins.map(b => `<div class="col" title="${fmtNota(b.v)} estrelas: ${b.n}"><span class="qt">${b.n || ''}</span><div class="bar${b.n ? '' : ' zero'}" style="--h:${(b.n / maxBin * 100).toFixed(0)}%"></div><span class="lbl">${fmtNota(b.v)}</span></div>`).join('')}</div></div>`;

    // Cafés
    const cafes = its.filter(i => i.categoria === 'cafe');
    const melhorCafe = ordenar(cafes, 'nota-desc')[0];
    const painelCafe = `<div class="panel" style="--c:${CAT.cafe.cor}"><h2><span class="cat-ico" style="--c:${CAT.cafe.cor};width:28px;height:28px;border-radius:9px">${icon('cat-cafe')}</span>Cafés de ${ano}</h2>
      ${cafes.length ? `<div class="mini-stats">
        <div class="mini-stat"><span>Cafés provados</span><strong class="destaque">${cafes.length}</strong></div>
        <div class="mini-stat"><span>Média</span><strong class="destaque">${fmtMedia(media(cafes))}</strong></div>
        <div class="mini-stat"><span>Torra preferida</span><strong>${esc(moda(cafes.map(c => c.cafe?.torra)) || '—')}</strong></div>
        <div class="mini-stat"><span>Método favorito</span><strong>${esc(moda(cafes.flatMap(c => c.cafe?.metodos || [])) || '—')}</strong></div>
      </div>${melhorCafe ? `<ul class="lista-mini">${miniLinha(melhorCafe, `${fmtNota(melhorCafe.nota)} ★`)}</ul>` : ''}`
        : vazioHTML({ compacto: true, texto: 'Nenhum café registrado neste ano.' })}</div>`;

    // Consoles
    const painelConsole = `<div class="panel" style="--c:${CAT.console.cor}"><h2><span class="cat-ico" style="--c:${CAT.console.cor};width:28px;height:28px;border-radius:9px">${icon('cat-console')}</span>Consoles de ${ano}</h2>
      ${consoles.length ? `<div class="mini-stats">
        <div class="mini-stat"><span>Total investido</span><strong class="destaque">${fmtBRLc(total)}</strong></div>
        <div class="mini-stat"><span>Ticket médio</span><strong class="destaque">${fmtBRLc(Math.round(total / consoles.length))}</strong></div>
      </div><ul class="lista-mini">${ordenar(consoles, 'nota-desc').map(c => miniLinha(c, fmtBRLc(c.console?.valor || 0))).join('')}</ul>`
        : vazioHTML({ compacto: true, texto: 'Nenhum console adquirido neste ano.' })}</div>`;

    const recentes = ordenar(its, 'recentes').slice(0, 5);
    const painelRecentes = `<div class="panel"><h2>${icon('clock')}Adicionados recentemente</h2>
      <ul class="lista-mini" style="margin-top:8px">${recentes.map(r => miniLinha(r, r.nota ? `${fmtNota(r.nota)} ★` : '—')).join('')}</ul></div>`;

    return bannerExemplos() +
      headHTML('Visão geral', `Seu <em>${ano}</em>`, `${plural(its.length, 'registro', 'registros')} · ${avaliados.length ? `média ${fmtMedia(med)} estrelas` : 'sem avaliações ainda'}`) +
      stats + destaques + cats +
      `<section class="secao trio">${histo}${painelCafe}${painelConsole}</section>` +
      `<section class="secao duo">${painelRecentes}<div class="panel"><h2>${icon('trophy')}Top 5 de ${ano}</h2><ul class="lista-mini" style="margin-top:8px">${listaTop5()}</ul></div></section>`;
  }
  function listaTop5() {
    const salvoCat = S.rk.cat; S.rk.cat = 'geral';
    const top = listaRanking().slice(0, 5);
    S.rk.cat = salvoCat;
    if (!top.length) return '<li class="muted" style="cursor:default">Avalie itens para montar o ranking.</li>';
    return top.map((t, i) => miniLinha(t, `${fmtNota(t.nota)} ★`, `${i + 1}º`)).join('');
  }
  function miniLinha(it, direita, prefixo) {
    const c = CAT[it.categoria];
    return `<li data-action="detalhe" data-id="${esc(it.id)}" style="--c:${c.cor}">
      ${prefixo ? `<span class="pos" style="font-size:15px;width:24px">${prefixo}</span>` : ''}
      <div class="mini-capa">${capaHTML(it)}</div>
      <div class="mini-info"><strong>${esc(it.titulo)}</strong><small>${chipCat(c)}${it.lancamento ? anoLanc(it.lancamento) : ''}</small></div>
      <span class="mini-dir">${direita}</span></li>`;
  }

  function viewGaleria() {
    const its = doAno();
    const contCat = id => its.filter(i => i.categoria === id).length;
    return bannerExemplos() + headHTML('Galeria', `Catálogo de <em>${S.ano}</em>`, `<span id="gal-count"></span>`) +
      `<div class="toolbar">
        <label class="search">${icon('search')}<span class="sr-only">Buscar</span><input id="busca" type="search" autocomplete="off" placeholder="Buscar por título, origem, método, acessório…" value="${esc(S.f.busca)}"><kbd>/</kbd></label>
        <label class="select">${icon('sort')}<span class="sr-only">Ordenar por</span><select id="ordem">${ORDENS.map(o => `<option value="${o.id}"${o.id === S.f.ordem ? ' selected' : ''}>${o.nome}</option>`).join('')}</select></label>
      </div>
      <div class="filtros">
        <div class="filtro-linha"><span class="eyebrow">Tipo</span><div class="chips scroll">
          <button class="chip${S.f.cat === 'todas' ? ' on' : ''}" data-action="f-cat" data-cat="todas">Todas<span class="qt">${its.length}</span></button>
          ${CATEGORIAS.map(c => `<button class="chip${S.f.cat === c.id ? ' on' : ''}" style="--c:${c.cor}" data-action="f-cat" data-cat="${c.id}">${icon(c.icone)}${esc(c.nome)}<span class="qt">${contCat(c.id)}</span></button>`).join('')}
        </div></div>
        <div class="filtro-linha"><span class="eyebrow">Nota</span><div class="chips scroll">
          ${FAIXAS.map(f => `<button class="chip${S.f.min === f.v ? ' on' : ''}" data-action="f-min" data-min="${f.v}">${f.v ? icon('star') : ''}${f.nome}</button>`).join('')}
        </div></div>
      </div>
      <div id="galeria-res"></div>`;
  }
  function renderGaleriaRes() {
    const box = $('#galeria-res');
    if (!box) return;
    const lista = filtrarGaleria();
    const total = doAno().length;
    const cnt = $('#gal-count');
    if (cnt) cnt.textContent = lista.length === total ? plural(total, 'registro', 'registros') : `${lista.length} de ${plural(total, 'registro', 'registros')}`;
    let resumo = '';
    if (S.f.cat !== 'todas') resumo = resumoCategoria(S.f.cat);
    if (!lista.length) {
      const filtrando = S.f.busca || S.f.min || S.f.cat !== 'todas';
      box.innerHTML = resumo + (filtrando
        ? vazioHTML({ icone: 'search', titulo: 'Nada encontrado', texto: 'Nenhum registro corresponde à busca ou aos filtros atuais.', acao: `<button class="btn" data-action="limpar-filtros">${icon('refresh')}Limpar filtros</button>` })
        : vazioHTML({ icone: 'grid', titulo: `Nenhum registro em ${S.ano}`, texto: 'Adicione seu primeiro item para começar o catálogo deste ano.', acao: `<button class="btn primary" data-action="novo">${icon('plus')}Novo registro</button>` }));
      return;
    }
    box.innerHTML = resumo + `<div class="grid">${lista.map((it, i) => cardHTML(it, i)).join('')}</div>`;
  }
  function resumoCategoria(catId) {
    const c = CAT[catId];
    const its = doAno().filter(i => i.categoria === catId);
    if (!its.length) return '';
    const blocos = [];
    if (catId === 'console') {
      const total = totalConsoles(its);
      blocos.push(`<div class="bloco grande"><span>Total investido em ${S.ano}</span><strong>${fmtBRL(total)}</strong></div>`);
      blocos.push(`<div class="bloco"><span>Consoles</span><strong>${its.length}</strong></div>`);
      blocos.push(`<div class="bloco"><span>Ticket médio</span><strong>${fmtBRLc(Math.round(total / its.length))}</strong></div>`);
    } else if (catId === 'cafe') {
      blocos.push(`<div class="bloco grande"><span>Cafés em ${S.ano}</span><strong>${its.length}</strong></div>`);
      blocos.push(`<div class="bloco"><span>Torra preferida</span><strong>${esc(moda(its.map(i => i.cafe?.torra)) || '—')}</strong></div>`);
      blocos.push(`<div class="bloco"><span>Método favorito</span><strong>${esc(moda(its.flatMap(i => i.cafe?.metodos || [])) || '—')}</strong></div>`);
    } else if (catId === 'local' || catId === 'album') {
      const [rotulo, valor] = catId === 'local' ? ['Tipo mais visitado', i => i.local?.tipo] : ['Artista mais escutado', i => i.album?.artista];
      blocos.push(`<div class="bloco grande"><span>${esc(c.nome)} em ${S.ano}</span><strong>${its.length}</strong></div>`);
      blocos.push(`<div class="bloco"><span>${rotulo}</span><strong>${esc(moda(its.map(valor))) || '—'}</strong></div>`);
    } else if (catId === 'fone') {
      blocos.push(`<div class="bloco grande"><span>Fones em ${S.ano}</span><strong>${its.length}</strong></div>`);
      blocos.push(`<div class="bloco"><span>Tipo mais comum</span><strong>${esc(rotuloFone(moda(its.map(i => i.fone?.tipo))) || '—')}</strong></div>`);
    } else {
      blocos.push(`<div class="bloco grande"><span>${esc(c.nome)} em ${S.ano}</span><strong>${its.length}</strong></div>`);
      if (c.meio) blocos.push(`<div class="bloco"><span>Onde mais jogou</span><strong>${esc(moda(its.flatMap(nomesMeios))) || '—'}</strong></div>`);
    }
    const m = media(its);
    blocos.push(`<div class="bloco"><span>Média</span><strong>${m ? fmtMedia(m) + ' ★' : '—'}</strong></div>`);
    return `<div class="resumo-cat" style="--c:${c.cor}"><span class="cat-ico">${icon(c.icone)}</span>${blocos.join('')}</div>`;
  }

  function viewRanking() {
    const lista = listaRanking();
    const semNota = doAno().filter(i => !i.nota && (S.rk.cat === 'geral' || i.categoria === S.rk.cat)).length;
    const nomeCat = S.rk.cat === 'geral' ? 'Geral' : CAT[S.rk.cat].nome;
    let sub = `${nomeCat} · ${plural(lista.length, 'item ranqueado', 'itens ranqueados')}`;
    if (S.rk.cat === 'console') sub += ` · ${fmtBRL(totalConsoles(doAno()))} investidos`;
    const controles = `<div class="chips scroll">
        <button class="chip${S.rk.cat === 'geral' ? ' on' : ''}" data-action="rk-cat" data-cat="geral">${icon('trophy')}Geral</button>
        ${CATEGORIAS.map(c => `<button class="chip${S.rk.cat === c.id ? ' on' : ''}" style="--c:${c.cor}" data-action="rk-cat" data-cat="${c.id}">${icon(c.icone)}${esc(c.nome)}</button>`).join('')}
      </div>
      <div class="rk-controles">
        <div class="grupo"><span class="eyebrow">Visualização</span><div class="seg">
          <button class="${S.rk.modo === 'lista' ? 'on' : ''}" data-action="rk-modo" data-v="lista">${icon('list')}Lista</button>
          <button class="${S.rk.modo === 'tiers' ? 'on' : ''}" data-action="rk-modo" data-v="tiers">${icon('layers')}Tiers</button>
        </div></div>
        <div class="grupo"><span class="eyebrow">Desempate</span><div class="seg">
          <button class="${S.rk.desempate === 'manual' ? 'on' : ''}" data-action="rk-desempate" data-v="manual" title="Use as setas para ordenar itens com a mesma nota">${icon('hand')}Manual</button>
          <button class="${S.rk.desempate === 'alfa' ? 'on' : ''}" data-action="rk-desempate" data-v="alfa">${icon('type')}A–Z</button>
        </div></div>
      </div>`;
    let corpo;
    if (!lista.length) {
      corpo = vazioHTML({ icone: 'trophy', titulo: 'Ranking vazio', texto: `Ainda não há itens avaliados ${S.rk.cat === 'geral' ? '' : 'nesta categoria '}em ${S.ano}. Dê notas aos seus registros para montar o ranking.`, acao: `<button class="btn primary" data-action="novo">${icon('plus')}Novo registro</button>` });
    } else if (S.rk.modo === 'tiers') {
      corpo = `<div class="tiers">${TIERS.map((t, ti) => {
        const its = lista.filter(i => i.nota >= t.min && i.nota <= t.max);
        return `<div class="tier" style="animation-delay:${ti * 40}ms"><div class="tier-label" style="--t:${t.cor}"><b>${t.id}</b><small>${t.faixa}</small></div>
          <div class="tier-itens">${its.length ? its.map(it => `<div class="tier-item" data-action="detalhe" data-id="${esc(it.id)}" title="${esc(it.titulo)} — ${fmtNota(it.nota)}">${capaHTML(it)}</div>`).join('') : '<span class="tier-vazio">—</span>'}</div></div>`;
      }).join('')}</div>`;
    } else {
      const manual = S.rk.desempate === 'manual';
      corpo = `<ol class="rank">${lista.map((it, i) => {
        const c = CAT[it.categoria];
        const empAntes = i > 0 && lista[i - 1].nota === it.nota;
        const empDepois = i < lista.length - 1 && lista[i + 1].nota === it.nota;
        const mover = manual && (empAntes || empDepois);
        return `<li class="rank-row${i < 3 ? ' p' + (i + 1) : ''}${S.flashId === it.id ? ' flash' : ''}" style="--c:${c.cor};animation-delay:${Math.min(i, 20) * 18}ms" data-action="detalhe" data-id="${esc(it.id)}">
          <span class="pos">${i + 1}<sup>º</sup></span>
          <div class="rank-thumb">${capaHTML(it)}</div>
          <div class="rank-info"><h3>${esc(it.titulo)}</h3>
            <div class="meta">${chipCat(c)}${it.lancamento ? `<span>${fmtLanc(it.lancamento)}</span>` : ''}${(empAntes || empDepois) ? '<span class="empate">empate</span>' : ''}</div>
            <div class="meta-nota">${starsHTML(it.nota)} ${fmtNota(it.nota)}</div></div>
          <div class="rank-nota">${starsHTML(it.nota, 'md')}<span>${fmtNota(it.nota)}</span></div>
          ${mover ? `<div class="rank-move">
            <button data-action="rk-mover" data-dir="-1" data-id="${esc(it.id)}" aria-label="Subir ${esc(it.titulo)}" ${empAntes ? '' : 'disabled'}>${icon('up')}</button>
            <button data-action="rk-mover" data-dir="1" data-id="${esc(it.id)}" aria-label="Descer ${esc(it.titulo)}" ${empDepois ? '' : 'disabled'}>${icon('down')}</button>
          </div>` : '<span></span>'}
        </li>`;
      }).join('')}</ol>`;
    }
    const rodape = semNota ? `<p class="rk-nota-rodape">${icon('info')}${plural(semNota, 'item sem nota ficou', 'itens sem nota ficaram')} de fora do ranking.</p>` : '';
    return headHTML('Ranking anual', `Ranking de <em>${S.ano}</em>`, sub) + controles + corpo + rodape;
  }

  function viewAjustes() {
    const escuro = document.documentElement.dataset.tema === 'escuro';
    const nEx = S.itens.filter(i => i.exemplo).length;
    const nTotal = S.itens.length;
    const anos = anosDisponiveis();
    const cont = a => S.itens.filter(i => i.ano === a).length;
    return `<header class="page-head"><div><span class="eyebrow">Configurações</span><h1>Ajustes</h1><p class="sub">Aparência, backup e gerenciamento dos seus dados.</p></div></header>
    <div class="ajustes">
      <section class="panel"><h2>${icon(escuro ? 'moon' : 'sun')}Aparência</h2>
        <div class="setting"><div><strong>Tema</strong><p>O modo escuro é o padrão; o claro é ótimo para usar de dia.</p></div>
          <div class="seg"><button class="${escuro ? 'on' : ''}" data-action="tema-set" data-v="escuro">${icon('moon')}Escuro</button><button class="${escuro ? '' : 'on'}" data-action="tema-set" data-v="claro">${icon('sun')}Claro</button></div></div>
      </section>
      <section class="panel"><h2>${icon('database')}Backup</h2>
        <p>Tudo fica salvo automaticamente neste navegador. Exporte de vez em quando para não perder nada.</p>
        <div class="setting"><div><strong>Exportar dados</strong><p>Baixa um arquivo JSON com ${plural(nTotal, 'registro', 'registros')}, incluindo as capas enviadas.</p></div>
          <div class="acoes"><button class="btn" data-action="exportar" ${nTotal ? '' : 'disabled'}>${icon('download')}Exportar JSON</button></div></div>
        <div class="setting"><div><strong>Importar backup</strong><p>Restaura um arquivo exportado antes. Você escolhe entre mesclar ou substituir.</p></div>
          <div class="acoes"><button class="btn" data-action="importar">${icon('upload')}Importar JSON</button></div></div>
        <div class="armaz" id="armaz">${icon('info')}<span>Calculando espaço usado…</span></div>
      </section>
      <section class="panel"><h2>${icon('sparkle')}Dados de exemplo</h2>
        <div class="setting"><div><strong>Limpar exemplos</strong><p>${nEx ? `Remove os ${nEx} registros de exemplo. Seus próprios registros não são afetados.` : 'Nenhum exemplo no momento — você está começando do zero.'}</p></div>
          <div class="acoes"><button class="btn danger-ghost" data-action="limpar-exemplos" ${nEx ? '' : 'disabled'}>${icon('trash')}Limpar exemplos</button></div></div>
        <div class="setting"><div><strong>Restaurar exemplos</strong><p>Traz de volta os registros de demonstração de 2025 e 2026.</p></div>
          <div class="acoes"><button class="btn" data-action="restaurar-exemplos">${icon('refresh')}Restaurar</button></div></div>
      </section>
      <section class="panel"><h2>${icon('calendar')}Anos</h2>
        <p>Toque em um ano para selecioná-lo. Anos sem registros também podem ser adicionados.</p>
        <div class="anos-lista">${anos.map(a => `<button class="chip${a === S.ano ? ' on' : ''}" data-action="ano" data-ano="${a}">${a}<span class="qt">${cont(a)}</span></button>`).join('')}
          <button class="chip" data-action="novo-ano">${icon('plus')}Adicionar ano</button></div>
      </section>
      <section class="panel"><h2>${icon('phone')}Aplicativo</h2>
        <div class="setting"><div><strong>Instalar o Acervo</strong><p>${S.instalar ? 'Instale como app para abrir em tela cheia e usar offline.' : (window.matchMedia('(display-mode: standalone)').matches ? 'Você já está usando o app instalado.' : 'No celular, use “Adicionar à tela inicial” no menu do navegador. No computador, use o ícone de instalar na barra de endereço.')}</p></div>
          ${S.instalar ? `<div class="acoes"><button class="btn primary" data-action="instalar">${icon('download')}Instalar</button></div>` : ''}</div>
      </section>
      <section class="panel perigo"><h2>${icon('alert')}Zona de perigo</h2>
        <div class="setting"><div><strong>Apagar todos os dados</strong><p>Remove permanentemente todos os registros deste navegador. Exporte um backup antes.</p></div>
          <div class="acoes"><button class="btn danger-ghost" data-action="apagar-tudo" ${nTotal ? '' : 'disabled'}>${icon('trash')}Apagar tudo</button></div></div>
      </section>
      <p class="rodape">Acervo · v1.0 · seus dados ficam apenas neste dispositivo${DB.usandoFallback ? ' (modo de compatibilidade)' : ''}</p>
    </div>`;
  }
  async function preencherArmazenamento() {
    const el = $('#armaz span');
    if (!el) return;
    try {
      const est = await navigator.storage.estimate();
      const mb = (est.usage || 0) / 1048576;
      const persist = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      el.textContent = `Usando ${mb < 0.1 ? '< 0,1' : mb.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB neste navegador${persist ? ' · armazenamento persistente ativado' : ''}.`;
    } catch (e) { el.textContent = 'Dados salvos localmente neste navegador.'; }
  }

  /* =========================================================
     Render / rotas
     ========================================================= */
  const VIEWS = { inicio: viewInicio, galeria: viewGaleria, ranking: viewRanking, ajustes: viewAjustes };
  function render(efeito) {
    atualizarChrome();
    const v = $('#view');
    v.innerHTML = VIEWS[S.rota]();
    v.classList.remove('entrando', 'troca-ano');
    if (efeito) { void v.offsetWidth; v.classList.add(efeito); }
    if (S.rota === 'galeria') {
      renderGaleriaRes();
      const busca = $('#busca');
      busca.addEventListener('input', debounce(() => { S.f.busca = busca.value; renderGaleriaRes(); }, 120));
      $('#ordem').addEventListener('change', e => { S.f.ordem = e.target.value; LS.set('ordem', S.f.ordem); renderGaleriaRes(); });
    }
    if (S.rota === 'ajustes') preencherArmazenamento();
    const nomeRota = NAV.find(n => n.id === S.rota).nome;
    document.title = `${nomeRota} · ${S.ano} — Acervo B e D`;
  }
  function rotear() {
    const r = location.hash.replace(/^#\/?/, '').split('?')[0];
    const nova = VIEWS[r] ? r : 'inicio';
    const mudou = nova !== S.rota;
    S.rota = nova;
    render('entrando');
    if (mudou) window.scrollTo({ top: 0 });
  }
  function irPara(rota) {
    if (location.hash === '#/' + rota) rotear();
    else location.hash = '#/' + rota;
  }
  function mudarAno(a) {
    a = parseInt(a, 10);
    if (!Number.isFinite(a) || a === S.ano) return;
    S.ano = a;
    LS.set('ano', a);
    render('troca-ano');
  }

  /* =========================================================
     Tema
     ========================================================= */
  function aplicarTema(t) {
    document.documentElement.dataset.tema = t;
    LS.set('tema', t);
    const meta = $('#meta-tema');
    if (meta) meta.setAttribute('content', t === 'escuro' ? '#111214' : '#f6f5f2');
  }

  /* =========================================================
     Toasts
     ========================================================= */
  function toast(msg, { tipo = 'ok', acao = null, duracao = 3200 } = {}) {
    const box = $('#toasts');
    while (box.children.length >= 3) box.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = `toast ${tipo}`;
    el.innerHTML = `${icon(tipo === 'erro' ? 'alert' : tipo === 'info' ? 'info' : 'check')}<span></span>${acao ? '<button class="toast-acao" type="button"></button>' : ''}`;
    el.querySelector('span').textContent = msg;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const sair = () => { el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), 280); };
    const t = setTimeout(sair, acao ? 6000 : duracao);
    if (acao) {
      const b = el.querySelector('.toast-acao');
      b.textContent = acao.label;
      b.addEventListener('click', () => { clearTimeout(t); sair(); acao.fn(); });
    }
  }

  /* =========================================================
     Modais (com suporte ao botão "voltar" do celular)
     ========================================================= */
  const pilha = [];
  let ignorarPop = 0;
  let backsPendentes = 0;
  function agendarBack() {
    backsPendentes++;
    if (backsPendentes === 1) {
      setTimeout(() => {
        const n = backsPendentes; backsPendentes = 0;
        ignorarPop++;
        history.go(-n);
      }, 0);
    }
  }
  function abrirModal({ html, classe = '', aoMontar, aoFechar, aoEscape, substituir = false, rotulo = '' }) {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal ${classe}" role="dialog" aria-modal="true"${rotulo ? ` aria-label="${esc(rotulo)}"` : ''} tabindex="-1">${html}</div>`;
    const m = { wrap, el: wrap.firstElementChild, aoFechar, aoEscape, hist: false, foco: document.activeElement };
    if (substituir && pilha.length) {
      const velho = pilha.pop();
      m.hist = velho.hist; velho.hist = false;
      m.foco = velho.foco;
      removerModal(velho, true);
    } else {
      try { history.pushState({ acervoModal: true }, ''); m.hist = true; } catch (e) { /* file:// etc. */ }
    }
    $('#modal-root').appendChild(wrap);
    pilha.push(m);
    document.body.classList.add('travado');
    let downFora = false;
    wrap.addEventListener('pointerdown', e => { downFora = e.target === wrap; });
    wrap.addEventListener('click', e => {
      if (e.target === wrap && downFora) { if (m.aoEscape) m.aoEscape(); else fecharModal(m); }
    });
    requestAnimationFrame(() => wrap.classList.add('aberto'));
    if (aoMontar) aoMontar(m.el, m);
    const alvo = m.el.querySelector('[data-autofocus]') || m.el;
    setTimeout(() => alvo.focus({ preventScroll: true }), 30);
    return m;
  }
  function removerModal(m, instantaneo) {
    m.wrap.classList.remove('aberto');
    m.wrap.classList.add('saindo');
    setTimeout(() => m.wrap.remove(), instantaneo ? 0 : 260);
    if (m.aoFechar) m.aoFechar();
  }
  function fecharModal(m = pilha[pilha.length - 1], viaPop = false) {
    if (!m) return;
    const i = pilha.indexOf(m);
    if (i < 0) return;
    pilha.splice(i, 1);
    removerModal(m);
    if (!pilha.length) document.body.classList.remove('travado');
    if (m.hist && !viaPop) agendarBack();
    if (m.foco && document.contains(m.foco) && m.foco.focus) m.foco.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', () => {
    if (ignorarPop > 0) { ignorarPop--; return; }
    const topo = pilha[pilha.length - 1];
    if (topo) fecharModal(topo, true);
  });

  /* Mantém os botões da janela acima do teclado do celular. */
  if (window.visualViewport) {
    const vv = window.visualViewport;
    const ajustarTeclado = () => {
      const alt = vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      document.documentElement.style.setProperty('--teclado', alt + 'px');
    };
    vv.addEventListener('resize', ajustarTeclado);
    vv.addEventListener('scroll', ajustarTeclado);
  }

  function dialogo({ titulo, texto = '', icone = 'alert', tom = '', botoes, extra = '', aoMontar }) {
    return new Promise(resolve => {
      let feito = false;
      const fim = v => { if (!feito) { feito = true; resolve(v); } };
      const m = abrirModal({
        classe: 'pequeno', rotulo: titulo,
        html: `<div class="modal-body dialogo"><div class="dlg-icone ${tom}">${icon(icone)}</div><h2>${esc(titulo)}</h2>${texto ? `<p>${texto}</p>` : ''}${extra}</div>
          <div class="modal-foot">${botoes.map((b, i) => `<button type="button" class="btn ${b.classe || 'ghost'}" data-i="${i}"${b.foco ? ' data-autofocus' : ''}>${esc(b.label)}</button>`).join('')}</div>`,
        aoFechar: () => fim(null),
        aoMontar: el => {
          $$('[data-i]', el).forEach(btn => btn.addEventListener('click', () => {
            const b = botoes[+btn.dataset.i];
            const v = typeof b.valor === 'function' ? b.valor(el) : b.valor;
            if (v === undefined) return;
            fim(v);
            fecharModal(m);
          }));
          if (aoMontar) aoMontar(el);
        },
      });
    });
  }
  function confirmar({ titulo, texto, ok = 'Confirmar', perigo = false, icone }) {
    return dialogo({
      titulo, texto, icone: icone || (perigo ? 'trash' : 'alert'), tom: perigo ? 'perigo' : '',
      botoes: [{ label: 'Cancelar', valor: false }, { label: ok, valor: true, classe: perigo ? 'danger' : 'primary', foco: true }],
    }).then(v => v === true);
  }
  async function pedirAno() {
    const existentes = anosDisponiveis();
    let sugestao = ANO_ATUAL + 1;
    while (existentes.includes(sugestao)) sugestao++;
    const v = await dialogo({
      titulo: 'Adicionar ano', icone: 'calendar', texto: 'Crie um ano para começar a registrar nele.',
      extra: `<div class="field"><label for="dlg-ano">Ano</label><input id="dlg-ano" type="number" inputmode="numeric" min="${ANO_MIN}" max="${ANO_MAX}" value="${sugestao}" data-autofocus><span class="erro-msg">Informe um ano de ${ANO_MIN} em diante.</span></div>`,
      botoes: [{ label: 'Cancelar', valor: null }, {
        label: 'Adicionar', classe: 'primary', valor: el => {
          const a = parseInt($('#dlg-ano', el).value, 10);
          if (!(a >= ANO_MIN && a <= ANO_MAX)) { const f = $('#dlg-ano', el).closest('.field'); f.classList.remove('invalido'); void f.offsetWidth; f.classList.add('invalido'); return undefined; }
          return a;
        },
      }],
      aoMontar: el => {
        const inp = $('#dlg-ano', el);
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-i="1"]', el).click(); } });
        setTimeout(() => inp.select(), 60);
      },
    });
    if (!v) return;
    if (existentes.includes(v)) {
      mudarAno(v);
      toast(`O ano ${v} já existe`, { tipo: 'info' });
      return;
    }
    S.anosExtras.push(v);
    LS.set('anosExtras', S.anosExtras);
    mudarAno(v);
    toast(`Ano ${v} criado`);
  }

  /* =========================================================
     Detalhes do item
     ========================================================= */
  function proximaHTML(it) {
    const { data, fim } = it.proxima;
    return `<dd class="prox-linha"><span>${fim ? 'Finalizada' : data ? esc(fmtLanc(data, true)) : 'Sem previsão'}</span><button type="button" class="chip" data-m="finalizar">${fim ? 'Desfazer' : `${icon('check')}Marcar como finalizada`}</button></dd>`;
  }
  const tagsHTML = it => `${resumoChip(it)}${it.exemplo ? `<span class="badge-ex">${icon('sparkle')}Exemplo</span>` : ''}`;

  function abrirDetalhe(id, substituir = false) {
    let it = S.itens.find(i => i.id === id);
    if (!it) return;
    const c = CAT[it.categoria];
    const metas = [
      `<div><dt>${icon('calendar')}Ano do registro</dt><dd>${it.ano}</dd></div>`,
      `<div><dt>${icon('clock')}${c.data ? 'Data ' + c.data : 'Lançamento'}</dt><dd>${it.lancamento ? esc(fmtLanc(it.lancamento, true)) : '—'}</dd></div>`,
    ];
    if (it.categoria === 'cafe' && it.cafe) {
      metas.push(`<div><dt>Torra</dt><dd>${it.cafe.torra ? `<span style="display:inline-flex;align-items:center;gap:7px"><i style="width:11px;height:11px;border-radius:50%;background:${TORRA_COR[it.cafe.torra] || 'var(--muted)'}"></i>${esc(it.cafe.torra)}</span>` : '—'}</dd></div>`);
      metas.push(`<div><dt>Origem</dt><dd>${esc(it.cafe.origem) || '—'}</dd></div>`);
      metas.push(`<div class="largo"><dt>Método de preparo</dt><dd>${it.cafe.metodos.length ? `<div class="chips">${it.cafe.metodos.map(m => `<span class="chip on" style="--c:${c.cor}">${esc(m)}</span>`).join('')}</div>` : '—'}</dd></div>`);
    }
    if (it.categoria === 'console' && it.console) {
      metas.push(`<div><dt>${icon('wallet')}Valor pago</dt><dd class="valor">${it.console.valor ? fmtBRL(it.console.valor) : '—'}</dd></div>`);
      metas.push(`<div><dt>Estado</dt><dd>${esc(it.console.estado) || '—'}</dd></div>`);
      metas.push(`<div class="largo"><dt>Acessórios inclusos</dt><dd>${it.console.acessorios.length ? `<div class="chips">${it.console.acessorios.map(m => `<span class="chip on" style="--c:${c.cor}">${esc(m)}</span>`).join('')}</div>` : '—'}</dd></div>`);
    }
    if (it.proxima) metas.push(`<div class="largo"><dt>${icon('calendar')}${c.prox}</dt>${proximaHTML(it)}</div>`);
    if (it.meios) {
      const n = nomesMeios(it);
      metas.push(`<div class="largo"><dt>${icon('cat-console')}Jogado em</dt><dd>${n.length ? `<div class="chips">${n.map(x => `<span class="chip on" style="--c:${c.cor}">${esc(x)}</span>`).join('')}</div>` : '—'}</dd></div>`);
    }
    if (it.categoria === 'local') metas.push(`<div class="largo"><dt>Tipo de local</dt><dd>${esc(it.local?.tipo) || '—'}</dd></div>`);
    if (it.categoria === 'album') metas.push(`<div class="largo"><dt>Artista / Banda</dt><dd>${esc(it.album?.artista) || '—'}</dd></div>`);
    if (it.categoria === 'fone' && it.fone) {
      FONE_CAMPOS.forEach(k => metas.push(`<div><dt>${k.rotulo}</dt><dd>${esc(rotuloFone(it.fone[k.id])) || '—'}</dd></div>`));
      const vs = variacoesIem(it);
      if (vs.length) metas.push(`<div class="largo"><dt>Variações por ponteira</dt><dd><div class="var-lista">${vs.map(v => `<div class="var-item"><strong>${esc(v.ponteira) || 'Ponteira sem nome'}</strong>${v.som ? `<p><span>Som</span>${esc(v.som)}</p>` : ''}${v.conforto ? `<p><span>Conforto</span>${esc(v.conforto)}</p>` : ''}</div>`).join('')}</div></dd></div>`);
    }
    if (it.obs) metas.push(`<div class="largo"><dt>${icon('tag')}Observações / tags</dt><dd>${esc(it.obs)}</dd></div>`);

    const m = abrirModal({
      substituir, rotulo: it.titulo,
      html: `<div class="modal-head">${chipCat(c, true)}<button class="icon-btn" data-m="fechar" aria-label="Fechar">${icon('x')}</button></div>
        <div class="modal-body detalhe" style="--c:${c.cor}">
          <div class="det-top">
            <div class="det-capa">${capaHTML(it, { ratioReal: true, eager: true })}</div>
            <div class="det-info">
              <h2 class="det-titulo">${esc(it.titulo)}</h2>
              <div class="det-nota">${starsHTML(it.nota, 'lg')}${it.nota ? `<strong>${fmtNota(it.nota)}</strong><span class="de">/ 5</span><em>${NOTA_ROTULO[it.nota]}</em>` : '<span class="muted">Sem nota</span>'}</div>
              <div class="det-tags">${tagsHTML(it)}</div>
            </div>
          </div>
          <dl class="det-meta">${metas.join('')}</dl>
          <section class="det-review"><h4>${it.categoria === 'cafe' ? 'Notas de degustação' : 'Review'}</h4>
            <p class="review-texto${it.review ? '' : ' vazia'}">${it.review ? esc(it.review) : 'Sem review ainda. Toque em Editar para escrever suas impressões.'}</p></section>
          <p class="det-datas">Adicionado em ${fmtDataHora(it.criadoEm)}${it.atualizadoEm && it.atualizadoEm !== it.criadoEm ? ` · editado em ${fmtDataHora(it.atualizadoEm)}` : ''}</p>
        </div>
        <div class="modal-foot">
          <button class="btn danger-ghost" data-m="excluir" aria-label="Excluir">${icon('trash')}<span class="txt">Excluir</span></button>
          <span class="spacer"></span>
          <button class="btn ghost" data-m="fechar">Fechar</button>
          <button class="btn primary" data-m="editar" data-autofocus>${icon('edit')}Editar</button>
        </div>`,
      aoMontar: (el) => {
        el.addEventListener('click', async e => {
          const b = e.target.closest('[data-m]');
          if (!b) return;
          if (b.dataset.m === 'fechar') fecharModal(m);
          else if (b.dataset.m === 'editar') abrirForm(it, true);
          else if (b.dataset.m === 'finalizar') {
            b.disabled = true;
            const novo = normalizarItem({ ...it, proxima: { ...it.proxima, fim: !it.proxima.fim }, atualizadoEm: new Date().toISOString(), exemplo: false });
            try { await DB.salvar(novo); }
            catch (err) { console.error(err); b.disabled = false; toast('Não foi possível salvar. Tente novamente.', { tipo: 'erro' }); return; }
            it = novo;
            S.itens = S.itens.map(i => (i.id === it.id ? it : i));
            $('.prox-linha', el).outerHTML = proximaHTML(it);
            $('.det-tags', el).innerHTML = tagsHTML(it);
            $('[data-m="finalizar"]', el).focus();
            render();
            toast(it.proxima.fim ? 'Marcada como finalizada' : 'Não está mais como finalizada');
          }
          else if (b.dataset.m === 'excluir') {
            const ok = await confirmar({ titulo: 'Excluir registro?', texto: `“${esc(it.titulo)}” será removido do seu acervo.`, ok: 'Excluir', perigo: true });
            if (!ok) return;
            fecharModal(m);
            excluir(it);
          }
        });
      },
    });
  }
  async function excluir(it) {
    try {
      await DB.remover(it.id);
    } catch (e) {
      console.error(e);
      toast('Não foi possível excluir. Tente novamente.', { tipo: 'erro' });
      return;
    }
    S.itens = S.itens.filter(i => i.id !== it.id);
    render();
    toast('Registro excluído', {
      tipo: 'info',
      acao: {
        label: 'Desfazer', fn: async () => {
          await DB.salvar(it);
          S.itens.push(it);
          S.flashId = it.id;
          render();
          limparFlash();
          toast('Registro restaurado');
        },
      },
    });
  }
  function limparFlash() { setTimeout(() => { S.flashId = null; }, 1700); }

  /* =========================================================
     Formulário de cadastro / edição
     ========================================================= */
  /* ---------- Imagens: carregar, cortar e reduzir ---------- */
  const ALTURA_MAX = 720; // 720p: 480×720 no pôster, 720×720 na quadrada
  const proporcaoNum = p => (p === '1:1' ? 1 : 2 / 3);

  function carregarImg(src, comCors) {
    return new Promise((res, rej) => {
      const i = new Image();
      const t = setTimeout(() => { i.onload = i.onerror = null; rej(new Error('tempo')); }, 12000);
      i.onload = () => { clearTimeout(t); if (i.naturalWidth && i.naturalHeight) res(i); else rej(new Error('vazia')); };
      i.onerror = () => { clearTimeout(t); rej(new Error('imagem')); };
      if (comCors) i.crossOrigin = 'anonymous';
      i.referrerPolicy = 'no-referrer';
      i.src = src;
    });
  }
  async function imagemDeArquivo(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('tipo');
    const url = URL.createObjectURL(file);
    try { return { img: await carregarImg(url), link: null }; }
    finally { URL.revokeObjectURL(url); }
  }
  /* Alguns sites não deixam copiar a imagem; nesse caso ela é usada por link (`link` preenchido). */
  async function imagemDeUrl(u) {
    if (!/^https?:/i.test(u)) return { img: await carregarImg(u), link: null };
    try { return { img: await carregarImg(u, true), link: null }; }
    catch (e) { return { img: await carregarImg(u), link: u }; }
  }
  /* Link de resultado do Google Imagens → endereço da imagem original. */
  function extrairUrlImagem(v) {
    try {
      const u = new URL(v);
      if (/(^|\.)google\.[a-z.]+$/i.test(u.hostname) && u.pathname === '/imgres') return u.searchParams.get('imgurl') || v;
    } catch (e) { /* não é um endereço */ }
    return v;
  }
  /* Área visível, em frações da imagem, para a moldura `alvo` com zoom `z` e centro (cx, cy). */
  function areaCorte(r, alvo, z = 1, cx = 0.5, cy = 0.5) {
    const w = (r > alvo ? alvo / r : 1) / z;
    const h = (r > alvo ? 1 : r / alvo) / z;
    const lim = (c, t) => Math.min(Math.max(c - t / 2, 0), 1 - t);
    return { x: lim(cx, w), y: lim(cy, h), w, h };
  }
  const estiloCorte = c => `width:${100 / c.w}%;height:${100 / c.h}%;left:${-c.x / c.w * 100}%;top:${-c.y / c.h * 100}%`;

  function gerarCapa(img, c, alvo) {
    const W = img.naturalWidth, H = img.naturalHeight;
    const h = Math.max(1, Math.min(ALTURA_MAX, Math.round(c.h * H)));
    const w = Math.max(1, Math.round(h * alvo));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, c.x * W, c.y * H, c.w * W, c.h * H, 0, 0, w, h);
    let data = cv.toDataURL('image/webp', 0.86);
    if (!data.startsWith('data:image/webp')) {
      ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#111'; ctx.fillRect(0, 0, w, h);
      data = cv.toDataURL('image/jpeg', 0.86);
    }
    return data;
  }

  /* Janela de corte: arrastar move, pinça / roda / controle aproxima. Resolve com a área, ou null se cancelar. */
  function abrirCorte(img, alvo) {
    return new Promise(resolve => {
      const r = img.naturalWidth / img.naturalHeight;
      const ZMAX = 4;
      let z = 1, cx = 0.5, cy = 0.5, area = areaCorte(r, alvo), resultado = null;
      abrirModal({
        classe: 'pequeno', rotulo: 'Ajustar imagem',
        html: `<div class="modal-head"><h2>Ajustar imagem</h2></div>
          <div class="modal-body corte">
            <p>Arraste para escolher o que aparece na moldura ${alvo === 1 ? 'quadrada' : 'de pôster'}.</p>
            <div class="corte-moldura" style="aspect-ratio:${alvo === 1 ? '1 / 1' : '2 / 3'}" tabindex="0" role="group" aria-label="Área da imagem. Use as setas para mover." data-autofocus></div>
            <label class="corte-zoom">${icon('search')}<span class="sr-only">Zoom</span><input type="range" min="1" max="${ZMAX}" step="0.01" value="1"></label>
          </div>
          <div class="modal-foot"><button type="button" class="btn ghost" data-c="nao">Cancelar</button><button type="button" class="btn primary" data-c="sim">${icon('crop')}Cortar e usar</button></div>`,
        aoFechar: () => resolve(resultado),
        aoMontar: (el, m) => {
          const mold = $('.corte-moldura', el), zoom = $('input', el);
          img.alt = ''; img.draggable = false;
          mold.appendChild(img);
          const desenhar = () => {
            area = areaCorte(r, alvo, z, cx, cy);
            cx = area.x + area.w / 2; cy = area.y + area.h / 2;
            img.style.cssText = estiloCorte(area);
            zoom.value = z;
          };
          const aproximar = nz => { z = Math.min(ZMAX, Math.max(1, nz)); desenhar(); };
          const mover = (dx, dy) => { cx -= dx / mold.clientWidth * area.w; cy -= dy / mold.clientHeight * area.h; desenhar(); };
          const dedos = new Map();
          const distancia = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
          mold.addEventListener('pointerdown', e => {
            try { mold.setPointerCapture(e.pointerId); } catch (_) { /* ponteiro já solto */ }
            dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
          });
          mold.addEventListener('pointermove', e => {
            const ant = dedos.get(e.pointerId);
            if (!ant) return;
            const d0 = dedos.size === 2 ? distancia() : 0;
            dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (dedos.size === 2) aproximar(z * distancia() / d0);
            mover((e.clientX - ant.x) / dedos.size, (e.clientY - ant.y) / dedos.size);
          });
          ['pointerup', 'pointercancel'].forEach(ev => mold.addEventListener(ev, e => dedos.delete(e.pointerId)));
          mold.addEventListener('wheel', e => { e.preventDefault(); aproximar(z * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
          mold.addEventListener('keydown', e => {
            const passo = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key];
            if (passo) { e.preventDefault(); mover(...passo); }
          });
          zoom.addEventListener('input', () => aproximar(Number(zoom.value)));
          $('[data-c="nao"]', el).addEventListener('click', () => fecharModal(m));
          $('[data-c="sim"]', el).addEventListener('click', () => { resultado = area; fecharModal(m); });
          desenhar();
        },
      });
    });
  }

  const proporcaoPadrao = cat => (['cafe', 'console', 'fone', 'album'].includes(cat) ? '1:1' : '2:3');

  function abrirForm(item, substituir = false) {
    const novo = !item;
    const catInicial = (S.rota === 'galeria' && S.f.cat !== 'todas') ? S.f.cat : (S.rota === 'ranking' && S.rk.cat !== 'geral' ? S.rk.cat : 'filme');
    const f = item ? JSON.parse(JSON.stringify(item)) : {
      id: null, categoria: catInicial, titulo: '', ano: S.ano, capa: '',
      proporcao: proporcaoPadrao(catInicial),
      lancamento: '', nota: 0, review: '', obs: '',
    };
    f.cafe = f.cafe || { torra: '', origem: '', metodos: [] };
    f.console = f.console || { valor: 0, estado: '', acessorios: [] };
    const [pA, pM] = (f.proxima?.data || '').split('-');
    const prox = { ano: pA || '', mes: pM || '', fim: !!f.proxima?.fim };
    f.meios = f.meios || [];
    f.local = f.local || { tipo: '' };
    f.album = f.album || { artista: '' };
    f.fone = f.fone || {};
    f.fone.variacoes = f.fone.variacoes || [];
    let ratioTocado = !novo;
    let fonte = null;            // imagem original desta edição, para refazer o corte
    let capaDeUrl = /^https?:/i.test(f.capa);
    let capaCarregando = false;
    let pedidoCapa = 0;
    const [lA, lM, lD] = (f.lancamento || '').split('-');

    const FILA = 'Por que entrou na lista, quem indicou…';
    const OBS_JOGO = 'Ex.: gênero, horas jogadas, dificuldade';
    const placeholders = {
      titulo: { cafe: 'Ex.: Bourbon Amarelo — Sul de Minas', console: 'Ex.: PlayStation 5 Slim', filme: 'Ex.: Duna: Parte Dois', serie: 'Ex.: Ruptura — 2ª temporada', anime: 'Ex.: Frieren', animefila: 'Ex.: Monster', livro: 'Ex.: Torto Arado', livrofila: 'Ex.: Grande Sertão: Veredas', evento: 'Ex.: Show, festival, exposição', imagem: 'Ex.: Pôr do sol na praia', fone: 'Ex.: Moondrop Chu II', local: 'Ex.: Livraria Cultura', album: 'Ex.: Clube da Esquina', _: 'Ex.: Hades II' },
      review: { cafe: 'Notas de degustação: aroma, acidez, doçura, corpo, finalização…', console: 'Como foi a compra, estado real do aparelho, primeiras impressões…', evento: 'Como foi, com quem você foi, melhores momentos…', imagem: 'O que a imagem mostra, por que você guardou…', fone: 'Como é o som, o conforto no dia a dia, para que você usa…', local: 'Como foi a visita, ambiente, atendimento, o que provou ou viu…', album: 'Faixas favoritas, letras, produção, quando você escuta…', livrofila: FILA, jogofila: FILA, animefila: FILA, _: 'Suas impressões sobre a experiência…' },
      obs: { cafe: 'Ex.: microlote, 250 g, comprado na feira', console: 'Ex.: comprado na pré-venda, loja, garantia', filme: 'Ex.: Cinema, Netflix, IMAX', serie: 'Ex.: Netflix, HBO Max', anime: 'Ex.: Crunchyroll', animefila: 'Ex.: Crunchyroll', livro: 'Ex.: autor, editora, Kindle, físico', livrofila: 'Ex.: autor, editora, Kindle, físico', evento: 'Ex.: local, cidade, ingresso', imagem: 'Ex.: autor, fonte, tema, lugar', fone: 'Ex.: marca, preço, loja, garantia', local: 'Ex.: cidade, bairro, com quem foi', album: 'Ex.: gênero, Spotify, vinil', duogame: OBS_JOGO, jogosd: OBS_JOGO, jogosb: OBS_JOGO, _: 'Ex.: PS5, Switch, Game Pass, PC' },
    };
    const ph = (campo) => placeholders[campo][f.categoria] || placeholders[campo]._;

    const html = `<div class="modal-head"><h2>${novo ? 'Novo registro' : 'Editar registro'}</h2><button class="icon-btn" data-f="cancelar" aria-label="Fechar">${icon('x')}</button></div>
      <form class="modal-body" id="form-item" novalidate autocomplete="off">
        <div class="form-grid">
          <div class="form-capa">
            <div class="capa-drop" id="f-drop" role="button" tabindex="0" aria-label="Enviar imagem de capa"><div id="f-capa"></div>
              <div class="capa-dica">${icon('upload')}Clique, arraste ou cole uma imagem</div></div>
            <div class="seg mini" role="group" aria-label="Proporção da capa">
              <button type="button" data-f="ratio" data-v="2:3">Pôster 2:3</button><button type="button" data-f="ratio" data-v="1:1">Quadrada 1:1</button>
            </div>
            <div class="capa-acoes"><button type="button" class="btn sm" data-f="upload">${icon('image')}Enviar imagem</button><button type="button" class="btn sm ghost" data-f="remover-capa" aria-label="Remover capa" title="Remover capa">${icon('trash')}</button><button type="button" class="btn sm ghost corte-btn" data-f="recortar" hidden>${icon('crop')}Ajustar corte</button></div>
            <div class="field" style="margin:0"><label for="f-url">${icon('link')}ou cole a URL da imagem</label><input id="f-url" type="url" inputmode="url" placeholder="https://…"></div>
            <div class="field" style="margin:0"><label for="f-busca-img">${icon('search')}ou procure no Google</label><div class="busca-img"><input id="f-busca-img" type="text" enterkeyhint="search" maxlength="200" placeholder="Ex.: Duna pôster"><button type="button" class="btn sm" data-f="google" aria-label="Procurar no Google Imagens" title="Procurar no Google Imagens">${icon('search')}</button></div></div>
            <div class="capa-status" id="f-capa-status"></div>
            <input type="file" id="f-file" accept="image/*" hidden>
          </div>
          <div class="form-main">
            <div class="field" id="fld-titulo"><label for="f-titulo">Título / Nome</label><input id="f-titulo" maxlength="200" required><span class="erro-msg">Dê um nome ao registro.</span></div>
            <div class="field"><span class="lbl">Categoria</span><div class="cat-picker" role="radiogroup" aria-label="Categoria">
              ${CATEGORIAS.map(c => `<button type="button" class="cat-opt" role="radio" style="--c:${c.cor}" data-f="cat" data-v="${c.id}">${icon(c.icone)}${esc(c.nome)}</button>`).join('')}
            </div></div>
            <div class="row2">
              <div class="field"><label for="f-ano">Ano do registro</label><input id="f-ano" type="number" inputmode="numeric" min="${ANO_MIN}" max="${ANO_MAX}"></div>
              <div class="field"><span class="lbl"><span id="lbl-data">Data de lançamento</span> <span class="opc">(mês/ano ou completa)</span></span><div class="data-trio">
                <select id="f-dia" aria-label="Dia"><option value="">Dia</option>${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}">${i + 1}</option>`).join('')}</select>
                <select id="f-mes" aria-label="Mês"><option value="">Mês</option>${MESES_LONGOS.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`).join('')}</select>
                <input id="f-lanc-ano" type="number" inputmode="numeric" placeholder="Ano" min="1900" max="2200" aria-label="Ano de lançamento">
              </div></div>
            </div>
            <div class="field"><span class="lbl">Nota</span><div class="star-input-wrap">
              <div class="star-input" id="f-stars" role="slider" tabindex="0" aria-label="Nota de 0,5 a 5 estrelas" aria-valuemin="0" aria-valuemax="5"></div>
              <span class="nota-out" id="f-nota-num"></span><span class="nota-rot" id="f-nota-rot"></span>
              <button type="button" class="link-btn" data-f="limpar-nota">Limpar</button>
            </div></div>
          </div>
        </div>
        <div id="f-dinamico"></div>
        <div class="field"><label for="f-review" id="lbl-review">Review / Resenha</label><textarea id="f-review" rows="5"></textarea></div>
        <div class="field" style="margin-bottom:4px"><label for="f-obs">${icon('tag')}Observações / Tags <span class="opc">(opcional)</span></label><input id="f-obs" maxlength="500"></div>
      </form>
      <div class="modal-foot"><span class="hint">Ctrl + Enter para salvar</span><span class="spacer"></span>
        <button type="button" class="btn ghost" data-f="cancelar">Cancelar</button>
        <button type="button" class="btn primary" data-f="salvar">${icon('check')}Salvar</button></div>`;

    let snapshot = '';
    let raiz = null;
    const m = abrirModal({
      html, substituir, rotulo: novo ? 'Novo registro' : 'Editar registro',
      aoEscape: () => cancelar(),
      aoMontar: el => montar(el),
    });

    function montar(el) {
      raiz = el;
      q('#f-titulo').value = f.titulo;
      q('#f-ano').value = f.ano;
      q('#f-lanc-ano').value = lA || '';
      q('#f-mes').value = lM || '';
      q('#f-dia').value = lD || '';
      q('#f-review').value = f.review;
      q('#f-obs').value = f.obs;
      if (f.capa && /^https?:/i.test(f.capa)) q('#f-url').value = f.capa;
      if (novo && window.matchMedia('(pointer: fine)').matches) q('#f-titulo').setAttribute('data-autofocus', '');

      atualizarCategoria(true);
      atualizarCapa();
      atualizarNota();

      el.addEventListener('click', e => {
        const b = e.target.closest('[data-f]');
        if (!b) return;
        const a = b.dataset.f;
        if (a === 'cancelar') cancelar();
        else if (a === 'salvar') salvar();
        else if (a === 'cat') { f.categoria = b.dataset.v; if (!ratioTocado && !f.capa) f.proporcao = proporcaoPadrao(f.categoria); atualizarCategoria(); atualizarCapa(); }
        else if (a === 'ratio') mudarProporcao(b.dataset.v);
        else if (a === 'recortar') recortar(true);
        else if (a === 'google') procurarNoGoogle();
        else if (a === 'upload') q('#f-file').click();
        else if (a === 'remover-capa') removerCapa();
        else if (a === 'limpar-nota') { f.nota = 0; atualizarNota(); }
        else if (a === 'torra') { f.cafe.torra = f.cafe.torra === b.dataset.v ? '' : b.dataset.v; renderDinamico(); }
        else if (a === 'metodo') { const v = b.dataset.v; const ms = f.cafe.metodos; f.cafe.metodos = ms.includes(v) ? ms.filter(x => x !== v) : [...ms, v]; renderDinamico(); }
        else if (a === 'add-metodo') { addMetodo(); }
        else if (a === 'estado') { f.console.estado = f.console.estado === b.dataset.v ? '' : b.dataset.v; renderDinamico(); }
        else if (a === 'meio') {
          const nome = b.dataset.v;
          const ligado = nomesMeios(f).includes(nome);
          f.meios = ligado ? f.meios.filter(m => nomesMeios({ meios: [m] })[0] !== nome) : [...f.meios, opcoesMeios().find(m => m.nome === nome)];
          renderDinamico();
          $$('[data-f="meio"]', raiz).find(x => x.dataset.v === nome)?.focus();
        }
        else if (a === 'finalizada') { prox.fim = !prox.fim; renderDinamico(); q('[data-f="finalizada"]').focus(); }
        else if (a === 'local') { f.local.tipo = f.local.tipo === b.dataset.v ? '' : b.dataset.v; renderDinamico(); $$('[data-f="local"]', raiz).find(x => x.dataset.v === b.dataset.v)?.focus(); }
        else if (a === 'add-var') { f.fone.variacoes.push({ ponteira: '', som: '', conforto: '' }); renderDinamico(); $$('[data-var="ponteira"]', raiz).pop().focus(); }
        else if (a === 'rm-var') { f.fone.variacoes.splice(+b.dataset.i, 1); renderDinamico(); q('[data-f="add-var"]').focus(); }
        else if (a === 'fone') { const k = b.dataset.k; f.fone[k] = f.fone[k] === b.dataset.v ? '' : b.dataset.v; renderDinamico(); $$(`[data-k="${k}"]`, raiz).find(x => x.dataset.v === b.dataset.v)?.focus(); }
        else if (a === 'add-acess') { addAcessorio(b.dataset.v); }
        else if (a === 'rm-acess') { f.console.acessorios = f.console.acessorios.filter(x => x !== b.dataset.v); renderDinamico(); q('#f-acess')?.focus(); }
      });

      // Capa: upload, arrastar, colar, URL
      q('#f-file').addEventListener('change', e => { const file = e.target.files[0]; e.target.value = ''; if (file) usarArquivo(file); });
      const drop = q('#f-drop');
      drop.addEventListener('click', () => q('#f-file').click());
      drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); q('#f-file').click(); } });
      ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('arrastando'); }));
      ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('arrastando'); }));
      drop.addEventListener('drop', e => { const file = e.dataTransfer?.files?.[0]; if (file) usarArquivo(file); });
      el.addEventListener('paste', e => {
        const file = Array.from(e.clipboardData?.files || []).find(x => /^image\//.test(x.type));
        if (file) { e.preventDefault(); usarArquivo(file); }
      });
      const buscarUrl = debounce(() => usarUrl(q('#f-url').value.trim()), 350);
      q('#f-url').addEventListener('input', () => {
        pedidoCapa++; // invalida qualquer carregamento anterior
        capaCarregando = !!q('#f-url').value.trim();
        buscarUrl();
      });
      let buscaTocada = false;
      const sincronizarBusca = () => { if (!buscaTocada) q('#f-busca-img').value = q('#f-titulo').value.trim(); };
      sincronizarBusca();
      q('#f-titulo').addEventListener('input', sincronizarBusca);
      q('#f-busca-img').addEventListener('input', () => { buscaTocada = !!q('#f-busca-img').value.trim(); });
      q('#f-busca-img').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); procurarNoGoogle(); } });

      // Estrelas
      const st = q('#f-stars');
      const valorDe = e => {
        const r = st.querySelector('.stars').getBoundingClientRect();
        const x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
        return Math.max(0.5, Math.ceil((x / r.width) * 10) / 2);
      };
      let arrastando = false;
      st.addEventListener('pointerdown', e => { arrastando = true; try { st.setPointerCapture(e.pointerId); } catch (_) {} f.nota = valorDe(e); atualizarNota(true); });
      st.addEventListener('pointermove', e => {
        if (arrastando) { const v = valorDe(e); if (v !== f.nota) { f.nota = v; atualizarNota(); } }
        else if (e.pointerType === 'mouse') previewNota(valorDe(e));
      });
      st.addEventListener('pointerup', () => { arrastando = false; });
      st.addEventListener('pointercancel', () => { arrastando = false; atualizarNota(); });
      st.addEventListener('pointerleave', () => { if (!arrastando) atualizarNota(); });
      st.addEventListener('keydown', e => {
        let v = f.nota;
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') v += 0.5;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') v -= 0.5;
        else if (e.key === 'Home') v = 0;
        else if (e.key === 'End') v = 5;
        else if (/^[0-5]$/.test(e.key)) v = +e.key;
        else return;
        e.preventDefault();
        f.nota = clampNota(v); atualizarNota(true);
      });

      el.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); salvar(); }
      });
      q('#form-item').addEventListener('submit', e => { e.preventDefault(); salvar(); });
      q('#f-titulo').addEventListener('input', () => q('#fld-titulo').classList.remove('invalido'));

      snapshot = JSON.stringify(coletar());
    }

    function q(s) { return $(s, raiz); }
    function setStatus(txt, erro, ok) {
      const s = q('#f-capa-status');
      s.className = 'capa-status' + (erro ? ' erro' : '');
      s.innerHTML = txt ? `${icon(erro ? 'alert' : ok ? 'check' : 'info')}<span></span>` : '';
      if (txt) s.querySelector('span').textContent = txt;
    }
    function procurarNoGoogle() {
      const campo = q('#f-busca-img');
      const termo = campo.value.trim();
      if (!termo) { setStatus('Digite o que deseja procurar.', true); campo.focus(); return; }
      window.open('https://www.google.com/search?udm=2&q=' + encodeURIComponent(termo), '_blank', 'noopener');
      setStatus('No Google, abra a imagem, copie o endereço dela e cole no campo acima. Ou baixe e use “Enviar imagem”.');
    }
    /* Aplica uma imagem à capa, abrindo o corte se a proporção não bater com a moldura. */
    async function definirCapa(nova, forcarCorte) {
      const alvo = proporcaoNum(f.proporcao);
      const r = nova.img.naturalWidth / nova.img.naturalHeight;
      const difere = Math.abs(r / alvo - 1) > 0.02;
      let area = areaCorte(r, alvo);
      if (difere || forcarCorte) {
        area = await abrirCorte(nova.img, alvo);
        if (!area) return false;
      }
      fonte = nova;
      f.capa = nova.link || gerarCapa(nova.img, area, alvo);
      f.corte = nova.link ? area : null;
      atualizarCapa();
      return true;
    }
    function statusCapa() {
      if (fonte && fonte.link) setStatus('Imagem usada por link: o site não permite copiá-la nem reduzi-la. Para guardar no app, baixe e use “Enviar imagem”.');
      else setStatus('Imagem pronta', false, true);
    }
    /* Carrega e aplica; ignora o resultado se outra imagem foi pedida ou o formulário foi fechado. */
    async function trocarCapa(carregar, msgErro, forcarCorte) {
      const pedido = ++pedidoCapa;
      capaCarregando = true;
      setStatus('Carregando imagem…');
      let nova;
      try { nova = await carregar(); } catch (e) { nova = null; }
      if (pedido !== pedidoCapa || !pilha.includes(m)) return null;
      capaCarregando = false;
      if (!nova) { setStatus(msgErro, true); return false; }
      const ok = await definirCapa(nova, forcarCorte);
      if (ok) statusCapa(); else setStatus('');
      return ok;
    }
    async function usarArquivo(file) {
      const ok = await trocarCapa(() => imagemDeArquivo(file), 'Arquivo inválido. Envie uma imagem (JPG, PNG, WebP…).');
      if (ok) { q('#f-url').value = ''; capaDeUrl = false; }
    }
    async function usarUrl(v) {
      if (!v) {
        capaCarregando = false;
        if (capaDeUrl) removerCapa();
        setStatus('');
        return;
      }
      const u = safeUrl(extrairUrlImagem(v));
      if (!u) { capaCarregando = false; setStatus('Use um endereço que comece com http:// ou https://', true); return; }
      const ok = await trocarCapa(() => imagemDeUrl(u), 'Não foi possível carregar essa imagem. Verifique se o link é da imagem, e não da página.');
      if (ok) capaDeUrl = true;
    }
    function removerCapa() {
      pedidoCapa++; capaCarregando = false; capaDeUrl = false; fonte = null;
      f.capa = ''; f.corte = null;
      q('#f-url').value = '';
      atualizarCapa(); setStatus('');
    }
    async function recortar(forcar) {
      const atual = fonte;
      return trocarCapa(() => atual || imagemDeUrl(f.capa), 'Não foi possível abrir a imagem atual para cortar.', forcar);
    }
    async function mudarProporcao(v) {
      if (v === f.proporcao) return;
      const anterior = f.proporcao;
      f.proporcao = v; ratioTocado = true;
      if (!f.capa) { atualizarCapa(); return; }
      const ok = await recortar(false);
      if (!ok) { f.proporcao = anterior; atualizarCapa(); }
    }
    function atualizarCapa() {
      const it = { categoria: f.categoria, capa: f.capa, corte: f.corte, proporcao: f.proporcao };
      q('#f-capa').innerHTML = capaHTML(it, { ratioReal: true, eager: true });
      q('[data-f="recortar"]').hidden = !f.capa;
      $$('[data-f="ratio"]', raiz).forEach(b => b.classList.toggle('on', b.dataset.v === f.proporcao));
    }
    function previewNota(v) {
      const s = q('#f-stars .stars');
      if (s) s.style.setProperty('--p', (v / 5 * 100) + '%');
      q('#f-nota-num').textContent = fmtNota(v);
      q('#f-nota-rot').textContent = NOTA_ROTULO[v];
    }
    function atualizarNota(pop) {
      const st = q('#f-stars');
      const s = st.querySelector('.stars');
      if (s) s.style.setProperty('--p', (f.nota / 5 * 100) + '%');
      else st.innerHTML = starsHTML(f.nota, 'xl');
      st.setAttribute('aria-valuenow', f.nota);
      st.setAttribute('aria-valuetext', f.nota ? `${fmtNota(f.nota)} estrelas — ${NOTA_ROTULO[f.nota]}` : 'Sem nota');
      q('#f-nota-num').textContent = f.nota ? fmtNota(f.nota) : '—';
      q('#f-nota-rot').textContent = NOTA_ROTULO[f.nota];
      if (pop) { st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop'); }
    }
    function atualizarCategoria(inicial) {
      $$('.cat-opt', raiz).forEach(b => { const on = b.dataset.v === f.categoria; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      q('#f-titulo').placeholder = ph('titulo');
      q('#f-review').placeholder = ph('review');
      q('#f-obs').placeholder = ph('obs');
      q('#lbl-review').textContent = f.categoria === 'cafe' ? 'Review / Notas de degustação' : 'Review / Resenha';
      q('#lbl-data').textContent = 'Data ' + (CAT[f.categoria].data || 'de lançamento');
      q('#f-lanc-ano').setAttribute('aria-label', 'Ano ' + (CAT[f.categoria].data || 'de lançamento'));
      renderDinamico(inicial);
    }
    function salvarCamposDinamicos() {
      const o = q('#f-origem'); if (o) f.cafe.origem = o.value;
      const ac = q('#f-acess');
      if (ac && ac.value.trim()) {
        const v = ac.value.replace(/,/g, ' ').trim();
        if (!f.console.acessorios.some(x => norm(x) === norm(v))) f.console.acessorios.push(v);
        ac.value = '';
      }
    }
    function renderDinamico() {
      salvarCamposDinamicos();
      const box = q('#f-dinamico');
      const c = CAT[f.categoria];
      if (f.categoria === 'cafe') {
        const todos = [...METODOS, ...f.cafe.metodos.filter(x => !METODOS.includes(x))];
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon('cat-cafe')}Detalhes do café</legend>
          <div class="field"><span class="lbl">Torra</span><div class="chips">${TORRAS.map(t => `<button type="button" class="chip${f.cafe.torra === t ? ' on' : ''}" data-f="torra" data-v="${t}" aria-pressed="${f.cafe.torra === t}"><i class="dot" style="background:${TORRA_COR[t]}"></i>${t}</button>`).join('')}</div></div>
          <div class="field"><label for="f-origem">Origem</label><input id="f-origem" list="dl-origens" maxlength="160" placeholder="País, estado, região ou fazenda — ex.: Sul de Minas, Etiópia"><datalist id="dl-origens">${ORIGENS_SUGERIDAS.map(o => `<option value="${esc(o)}">`).join('')}</datalist></div>
          <div class="field"><span class="lbl">Método de preparo / extração <span class="opc">(vários)</span></span><div class="chips">${todos.map(t => `<button type="button" class="chip${f.cafe.metodos.includes(t) ? ' on' : ''}" data-f="metodo" data-v="${esc(t)}" aria-pressed="${f.cafe.metodos.includes(t)}">${f.cafe.metodos.includes(t) ? icon('check') : ''}${esc(t)}</button>`).join('')}</div>
            <div class="add-inline"><input id="f-metodo-outro" class="campo" maxlength="40" placeholder="Outro método…"><button type="button" class="btn sm" data-f="add-metodo">${icon('plus')}Adicionar</button></div></div>
        </fieldset>`;
        q('#f-origem').value = f.cafe.origem;
        q('#f-origem').addEventListener('input', e => { f.cafe.origem = e.target.value; });
        q('#f-metodo-outro').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addMetodo(); } });
      } else if (f.categoria === 'console') {
        const sugest = ACESSORIOS_SUGERIDOS.filter(s => !f.console.acessorios.some(a => norm(a) === norm(s)));
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon('cat-console')}Detalhes do console</legend>
          <div class="field"><label for="f-valor">Valor pago</label><div class="money"><span>R$</span><input id="f-valor" inputmode="numeric" placeholder="0,00" aria-describedby="ajuda-valor"></div><span class="ajuda" id="ajuda-valor">Digite apenas números — os centavos são preenchidos automaticamente.</span></div>
          <div class="field"><span class="lbl">Estado</span><div class="chips">${ESTADOS.map(t => `<button type="button" class="chip${f.console.estado === t ? ' on' : ''}" data-f="estado" data-v="${esc(t)}" aria-pressed="${f.console.estado === t}">${esc(t)}</button>`).join('')}</div></div>
          <div class="field"><label for="f-acess">Acessórios inclusos</label>
            <div class="tags-input" id="f-tags">${f.console.acessorios.map(a => `<span class="tag">${esc(a)}<button type="button" data-f="rm-acess" data-v="${esc(a)}" aria-label="Remover ${esc(a)}">${icon('x')}</button></span>`).join('')}<input id="f-acess" maxlength="60" placeholder="${f.console.acessorios.length ? 'Adicionar mais…' : 'Digite e pressione Enter'}"></div>
            ${sugest.length ? `<div class="chips sugestoes">${sugest.map(s => `<button type="button" class="chip" data-f="add-acess" data-v="${esc(s)}">${icon('plus')}${esc(s)}</button>`).join('')}</div>` : ''}
          </div>
        </fieldset>`;
        const v = q('#f-valor');
        v.value = f.console.valor ? f.console.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
        v.addEventListener('input', () => {
          const dig = v.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
          const cents = parseInt(dig || '0', 10);
          f.console.valor = cents / 100;
          v.value = dig ? (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
        });
        const ac = q('#f-acess');
        q('#f-tags').addEventListener('click', e => { if (e.target.id === 'f-tags') ac.focus(); });
        ac.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addAcessorio(ac.value); }
          else if (e.key === 'Backspace' && !ac.value && f.console.acessorios.length) { f.console.acessorios.pop(); renderDinamico(); q('#f-acess').focus(); }
        });
      } else if (c.prox) {
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon('calendar')}${c.prox}</legend>
          <div class="field prox-campos"><select id="f-prox-mes" aria-label="Mês da previsão"${prox.fim ? ' disabled' : ''}><option value="">Mês</option>${MESES_LONGOS.map((n, i) => `<option value="${String(i + 1).padStart(2, '0')}">${n}</option>`).join('')}</select>
            <input id="f-prox-ano" type="number" inputmode="numeric" placeholder="Ano" min="1900" max="2200" aria-label="Ano da previsão"${prox.fim ? ' disabled' : ''}>
            <button type="button" class="chip${prox.fim ? ' on' : ''}" data-f="finalizada" aria-pressed="${prox.fim}">${icon('check')}Finalizada</button></div>
        </fieldset>`;
        [['#f-prox-mes', 'mes'], ['#f-prox-ano', 'ano']].forEach(([s, k]) => {
          q(s).value = prox[k];
          q(s).addEventListener('input', e => { prox[k] = e.target.value.trim(); });
        });
      } else if (c.meio) {
        const marcados = nomesMeios(f), nomes = opcoesMeios().map(m => m.nome);
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon('cat-console')}Jogado em</legend>
          <div class="field"><div class="chips" role="group" aria-label="Jogado em">${[...marcados.filter(n => !nomes.includes(n)), ...nomes].map(n => { const on = marcados.includes(n); return `<button type="button" class="chip${on ? ' on' : ''}" data-f="meio" data-v="${esc(n)}" aria-pressed="${on}">${on ? icon('check') : ''}<span class="t">${esc(n)}</span></button>`; }).join('')}</div>
            <span class="ajuda">Escolha um ou mais. Aqui aparecem os itens da categoria Consoles Adquiridos, de todos os anos.</span></div>
        </fieldset>`;
      } else if (f.categoria === 'local') {
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon(c.icone)}Detalhes do local</legend>
          <div class="field"><span class="lbl">Tipo de local</span><div class="chips" role="group" aria-label="Tipo de local">${TIPOS_LOCAL.map(t => `<button type="button" class="chip${f.local.tipo === t ? ' on' : ''}" data-f="local" data-v="${t}" aria-pressed="${f.local.tipo === t}">${t}</button>`).join('')}</div></div>
        </fieldset>`;
      } else if (f.categoria === 'album') {
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon(c.icone)}Detalhes do álbum</legend>
          <div class="field"><label for="f-artista">Artista / Banda</label><input id="f-artista" maxlength="160" placeholder="Ex.: Milton Nascimento e Lô Borges"></div>
        </fieldset>`;
        q('#f-artista').value = f.album.artista;
        q('#f-artista').addEventListener('input', e => { f.album.artista = e.target.value; });
      } else if (f.categoria === 'fone') {
        box.innerHTML = `<fieldset class="dyn" style="--c:${c.cor}"><legend>${icon('cat-fone')}Detalhes do fone</legend><div class="dyn-duo">
          ${FONE_CAMPOS.map(k => `<div class="field"><span class="lbl">${k.rotulo}</span><div class="chips" role="group" aria-label="${k.rotulo}">${k.ops.map(o => { const on = f.fone[k.id] === o; return `<button type="button" class="chip${on ? ' on' : ''}" data-f="fone" data-k="${k.id}" data-v="${o}" aria-pressed="${on}">${rotuloFone(o)}</button>`; }).join('')}</div></div>`).join('')}
        </div>${f.fone.tipo === TIPO_IEM ? variacoesHTML() : ''}</fieldset>`;
        $$('[data-var]', box).forEach(campo => {
          const v = f.fone.variacoes[+campo.dataset.i];
          campo.value = v[campo.dataset.var];
          campo.addEventListener('input', () => { v[campo.dataset.var] = campo.value; });
          if (campo.dataset.var === 'ponteira') campo.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); q(`#f-var-som-${campo.dataset.i}`).focus(); } });
        });
      } else {
        box.innerHTML = '';
      }
    }
    function variacoesHTML() {
      return `<div class="field"><span class="lbl">Variações por ponteira <span class="opc">(opcional)</span></span>
        <span class="ajuda">Descreva como o som e o conforto mudam com cada tipo de ponteira.</span>
        ${f.fone.variacoes.map((v, i) => `<div class="var-edit" role="group" aria-label="Ponteira ${i + 1}">
          <div class="var-topo"><input data-var="ponteira" data-i="${i}" list="dl-ponteiras" maxlength="80" placeholder="Ponteira — ex.: Espuma, tamanho M" aria-label="Tipo de ponteira"><button type="button" class="btn sm ghost" data-f="rm-var" data-i="${i}" aria-label="Remover esta ponteira" title="Remover">${icon('trash')}</button></div>
          <div class="var-duo"><div><label for="f-var-som-${i}">Som</label><textarea id="f-var-som-${i}" data-var="som" data-i="${i}" rows="3" maxlength="1000" placeholder="Ex.: mais grave, agudos mais suaves"></textarea></div>
          <div><label for="f-var-conf-${i}">Conforto</label><textarea id="f-var-conf-${i}" data-var="conforto" data-i="${i}" rows="3" maxlength="1000" placeholder="Ex.: veda melhor, incomoda após 2 horas"></textarea></div></div>
        </div>`).join('')}
        <datalist id="dl-ponteiras">${PONTEIRAS_SUGERIDAS.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
        <button type="button" class="btn sm var-add" data-f="add-var">${icon('plus')}Adicionar ponteira</button></div>`;
    }
    function addMetodo() {
      const inp = q('#f-metodo-outro');
      const v = inp.value.trim();
      if (!v) { inp.focus(); return; }
      if (!f.cafe.metodos.some(x => norm(x) === norm(v))) f.cafe.metodos.push(v);
      renderDinamico();
      q('#f-metodo-outro').focus();
    }
    function addAcessorio(v) {
      const ac = q('#f-acess');
      if (ac && ac.value.trim() === String(v || '').trim()) ac.value = '';
      v = String(v || '').replace(/,/g, ' ').trim();
      if (v && !f.console.acessorios.some(x => norm(x) === norm(v))) f.console.acessorios.push(v);
      renderDinamico();
      q('#f-acess')?.focus();
    }
    function compoeLancamento() {
      const a = q('#f-lanc-ano').value.trim();
      const mes = q('#f-mes').value;
      let dia = q('#f-dia').value;
      if (!/^\d{4}$/.test(a)) return '';
      if (!mes) return a;
      if (dia) {
        const ultimo = new Date(+a, +mes, 0).getDate();
        if (+dia > ultimo) dia = String(ultimo).padStart(2, '0');
        return `${a}-${mes}-${dia}`;
      }
      return `${a}-${mes}`;
    }
    function coletar() {
      salvarCamposDinamicos();
      return {
        categoria: f.categoria, titulo: q('#f-titulo').value.trim(), ano: q('#f-ano').value, capa: f.capa, corte: f.corte || null, proporcao: f.proporcao,
        lancamento: compoeLancamento(), nota: f.nota, review: q('#f-review').value, obs: q('#f-obs').value.trim(),
        cafe: f.categoria === 'cafe' ? f.cafe : undefined, console: f.categoria === 'console' ? f.console : undefined,
        meios: CAT[f.categoria].meio ? f.meios : undefined,
        proxima: CAT[f.categoria].prox ? { data: /^\d{4}$/.test(prox.ano) ? prox.ano + (prox.mes && '-' + prox.mes) : '', fim: prox.fim, incompleta: !!(prox.ano || prox.mes) && !/^\d{4}$/.test(prox.ano) } : undefined,
        fone: f.categoria === 'fone' ? f.fone : undefined, local: f.categoria === 'local' ? f.local : undefined, album: f.categoria === 'album' ? f.album : undefined,
      };
    }
    async function cancelar() {
      if (JSON.stringify(coletar()) !== snapshot) {
        const ok = await confirmar({ titulo: 'Descartar alterações?', texto: 'O que você preencheu neste formulário será perdido.', ok: 'Descartar', perigo: true, icone: 'alert' });
        if (!ok) return;
      }
      fecharModal(m);
    }
    async function salvar() {
      if (capaCarregando) { toast('Aguarde a imagem terminar de carregar', { tipo: 'info' }); return; }
      const dados = coletar();
      if (!dados.titulo) {
        const fld = q('#fld-titulo');
        fld.classList.remove('invalido'); void fld.offsetWidth; fld.classList.add('invalido');
        q('#f-titulo').focus();
        toast('Informe o título antes de salvar', { tipo: 'erro' });
        return;
      }
      const lancAno = q('#f-lanc-ano').value.trim();
      if (lancAno && !/^\d{4}$/.test(lancAno)) { toast(`O ano ${CAT[f.categoria].data || 'de lançamento'} precisa ter 4 dígitos`, { tipo: 'erro' }); q('#f-lanc-ano').focus(); return; }
      if (dados.proxima?.incompleta && !prox.fim) { toast('Na previsão, informe o ano com 4 dígitos', { tipo: 'erro' }); q('#f-prox-ano').focus(); return; }
      const agora = new Date().toISOString();
      const anoNum = parseInt(dados.ano, 10);
      const anoOriginal = !novo && anoNum === item.ano; // não trava a edição de registros antigos importados
      if (!anoOriginal && !(anoNum >= ANO_MIN && anoNum <= ANO_MAX)) {
        toast(`O ano do registro deve ser de ${ANO_MIN} em diante`, { tipo: 'erro' });
        q('#f-ano').focus();
        return;
      }
      const itemFinal = normalizarItem({
        ...dados,
        id: f.id || uid(),
        ano: anoNum,
        ordem: novo ? Date.now() : f.ordem,
        criadoEm: novo ? agora : f.criadoEm,
        atualizadoEm: agora,
        exemplo: false,
      });
      const btn = q('[data-f="salvar"]');
      btn.classList.add('carregando');
      btn.innerHTML = `${icon('refresh')}Salvando…`;
      try {
        await DB.salvar(itemFinal);
      } catch (e) {
        console.error(e);
        btn.classList.remove('carregando');
        btn.innerHTML = `${icon('check')}Salvar`;
        const cota = e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''));
        toast(cota ? 'Sem espaço no navegador. Tente uma imagem menor ou exporte e limpe dados antigos.' : 'Não foi possível salvar. Tente novamente.', { tipo: 'erro', duracao: 5000 });
        return;
      }
      const idx = S.itens.findIndex(i => i.id === itemFinal.id);
      if (idx >= 0) S.itens[idx] = itemFinal; else S.itens.push(itemFinal);
      S.flashId = itemFinal.id;
      if (S.rota === 'galeria' && itemFinal.ano === S.ano) {
        // Garante que o item salvo apareça na galeria, mesmo com filtros ativos.
        if (S.f.cat !== 'todas' && S.f.cat !== itemFinal.categoria) S.f.cat = itemFinal.categoria;
        if (S.f.min > itemFinal.nota) S.f.min = 0;
        if (S.f.busca && !haystack(itemFinal).includes(norm(S.f.busca).trim())) S.f.busca = '';
      }
      snapshot = JSON.stringify(coletar());
      fecharModal(m);
      render();
      limparFlash();
      pedirPersistencia();
      if (itemFinal.ano !== S.ano) {
        toast(`Salvo em ${itemFinal.ano}`, { acao: { label: `Ver ${itemFinal.ano}`, fn: () => mudarAno(itemFinal.ano) } });
      } else {
        toast(novo ? `“${itemFinal.titulo}” adicionado ao acervo` : 'Alterações salvas');
      }
    }
  }

  let persistPedido = false;
  function pedirPersistencia() {
    if (persistPedido || !navigator.storage || !navigator.storage.persist) return;
    persistPedido = true;
    navigator.storage.persist().catch(() => {});
  }

  /* =========================================================
     Backup / dados de exemplo
     ========================================================= */
  function exportar() {
    const dados = { app: 'acervo', versao: 1, exportadoEm: new Date().toISOString(), anosExtras: S.anosExtras, itens: S.itens };
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    const hoje = new Date();
    const d = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    a.href = URL.createObjectURL(blob);
    a.download = `acervo-backup-${d}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Backup exportado · ${plural(S.itens.length, 'registro', 'registros')}`);
  }
  async function importar(file) {
    let itens, extras = [], soCapas = false;
    try {
      const j = JSON.parse(await file.text());
      const lista = Array.isArray(j) ? j : j && j.itens;
      if (!Array.isArray(lista)) throw new Error('formato');
      itens = lista.filter(x => x && typeof x === 'object' && (x.titulo || x.nome)).map(normalizarItem);
      if (!itens.length) throw new Error('vazio');
      soCapas = j.tipo === 'capas';
      if (j && Array.isArray(j.anosExtras)) extras = j.anosExtras.map(Number).filter(a => a >= 1900 && a <= 2200);
    } catch (e) {
      toast('Arquivo inválido: não parece um backup do Acervo.', { tipo: 'erro', duracao: 4500 });
      return;
    }
    /* Arquivo de capas: nos registros que já existem troca só a foto; o resto (nota, review, consoles…) fica como está. */
    const existentes = soCapas ? itens.filter(i => S.itens.some(x => x.id === i.id)).length : 0;
    const escolha = soCapas ? await dialogo({
      titulo: 'Atualizar capas', icone: 'upload',
      texto: `${existentes ? `<strong>${plural(existentes, 'registro seu recebe', 'registros seus recebem')}</strong> uma capa nova. Notas, reviews e os outros dados não mudam.` : ''}${existentes && existentes < itens.length ? '<br><br>' : ''}${existentes < itens.length ? `<strong>${plural(itens.length - existentes, 'registro que ainda não está no seu acervo será adicionado', 'registros que ainda não estão no seu acervo serão adicionados')}</strong>.` : ''}`,
      botoes: [{ label: 'Cancelar', valor: null }, { label: 'Continuar', valor: 'mesclar', classe: 'primary', foco: true }],
    }) : await dialogo({
      titulo: 'Importar backup', icone: 'upload',
      texto: `Encontramos <strong>${itens.length}</strong> registros em “${esc(file.name)}”.<br><br><strong>Mesclar</strong> mantém seus registros atuais e atualiza os que tiverem o mesmo ID. <strong>Substituir</strong> apaga tudo e usa apenas o backup.`,
      botoes: [{ label: 'Cancelar', valor: null }, { label: 'Substituir tudo', valor: 'substituir', classe: 'danger-ghost' }, { label: 'Mesclar', valor: 'mesclar', classe: 'primary', foco: true }],
    });
    if (!escolha) return;
    if (soCapas) {
      const atuais = new Map(S.itens.map(i => [i.id, i]));
      itens = itens.map(i => (atuais.has(i.id) ? normalizarItem({ ...atuais.get(i.id), capa: i.capa, proporcao: i.proporcao, corte: i.corte }) : i));
    }
    try {
      if (escolha === 'substituir') { await DB.limpar(); S.itens = []; }
      await DB.salvarVarios(itens);
    } catch (e) {
      console.error(e);
      toast('Falha ao importar. Seus dados não foram alterados por completo; tente novamente.', { tipo: 'erro', duracao: 5000 });
      S.itens = (await DB.todos().catch(() => [])).map(normalizarItem);
      render();
      return;
    }
    const mapa = new Map(S.itens.map(i => [i.id, i]));
    itens.forEach(i => mapa.set(i.id, i));
    S.itens = [...mapa.values()];
    S.anosExtras = [...new Set([...S.anosExtras, ...extras])];
    LS.set('anosExtras', S.anosExtras);
    LS.set('semeado', true);
    const anos = [...new Set(itens.map(i => i.ano))];
    if (!anos.includes(S.ano) && !doAno().length) { S.ano = Math.max(...anos); LS.set('ano', S.ano); }
    render();
    if (soCapas) toast(existentes < itens.length ? `${plural(itens.length, 'registro atualizado ou adicionado', 'registros atualizados ou adicionados')}` : plural(itens.length, 'capa atualizada', 'capas atualizadas'));
    else toast(`${plural(itens.length, 'registro importado', 'registros importados')} (${escolha === 'mesclar' ? 'mesclado' : 'substituído'})`);
  }
  async function limparExemplos() {
    const ex = S.itens.filter(i => i.exemplo);
    if (!ex.length) return;
    const ok = await confirmar({
      titulo: 'Limpar dados de exemplo?',
      texto: `Os ${ex.length} registros de exemplo serão removidos. Registros criados ou editados por você continuam salvos.`,
      ok: 'Limpar exemplos', perigo: true,
    });
    if (!ok) return;
    try { await DB.removerVarios(ex.map(i => i.id)); } catch (e) { toast('Não foi possível limpar os exemplos.', { tipo: 'erro' }); return; }
    S.itens = S.itens.filter(i => !i.exemplo);
    render();
    toast(`${plural(ex.length, 'exemplo removido', 'exemplos removidos')} — acervo pronto para você`);
  }
  async function restaurarExemplos() {
    const existentes = new Set(S.itens.map(i => i.id));
    const novos = gerarExemplos().filter(i => !existentes.has(i.id));
    if (!novos.length) { toast('Os exemplos já estão no seu acervo', { tipo: 'info' }); return; }
    try { await DB.salvarVarios(novos); } catch (e) { toast('Não foi possível restaurar os exemplos.', { tipo: 'erro' }); return; }
    S.itens.push(...novos);
    LS.set('bannerOculto', false);
    render();
    toast(`${plural(novos.length, 'exemplo restaurado', 'exemplos restaurados')}`);
  }
  async function apagarTudo() {
    const ok = await confirmar({
      titulo: 'Apagar todos os dados?',
      texto: `Todos os ${S.itens.length} registros serão removidos <strong>permanentemente</strong> deste navegador. Essa ação não pode ser desfeita.`,
      ok: 'Apagar tudo', perigo: true,
    });
    if (!ok) return;
    try { await DB.limpar(); } catch (e) { toast('Não foi possível apagar os dados.', { tipo: 'erro' }); return; }
    S.itens = [];
    render();
    toast('Todos os dados foram apagados', { tipo: 'info' });
  }

  /* =========================================================
     Ranking: desempate manual
     ========================================================= */
  async function moverRank(id, dir) {
    const lista = listaRanking();
    const i = lista.findIndex(x => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= lista.length) return;
    const a = lista[i], b = lista[j];
    if (a.nota !== b.nota) return;
    if (a.ordem === b.ordem) a.ordem = b.ordem + dir * 0.001;
    else { const t = a.ordem; a.ordem = b.ordem; b.ordem = t; }
    S.flashId = a.id;
    render();
    limparFlash();
    try { await DB.salvarVarios([a, b]); } catch (e) { toast('Não foi possível salvar a nova ordem.', { tipo: 'erro' }); }
  }

  /* =========================================================
     Eventos globais
     ========================================================= */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-action]');
    if (!el || el.closest('.modal')) return;
    const a = el.dataset.action;
    switch (a) {
      case 'novo': abrirForm(null); break;
      case 'detalhe': abrirDetalhe(el.dataset.id); break;
      case 'ano': mudarAno(el.dataset.ano); break;
      case 'ano-prev': case 'ano-next': {
        const anos = anosDisponiveis();
        const idx = anos.indexOf(S.ano) + (a === 'ano-prev' ? 1 : -1);
        if (anos[idx]) mudarAno(anos[idx]);
        break;
      }
      case 'novo-ano': pedirAno(); break;
      case 'tema': aplicarTema(document.documentElement.dataset.tema === 'escuro' ? 'claro' : 'escuro'); render(); break;
      case 'tema-set': aplicarTema(el.dataset.v); render(); break;
      case 'ir-cat': S.f.cat = el.dataset.cat; S.f.min = 0; S.f.busca = ''; irPara('galeria'); break;
      case 'f-cat': S.f.cat = el.dataset.cat; render(); break;
      case 'f-min': S.f.min = Number(el.dataset.min); render(); break;
      case 'limpar-filtros': S.f = { ...S.f, busca: '', cat: 'todas', min: 0 }; render(); break;
      case 'rk-cat': S.rk.cat = el.dataset.cat; render(); break;
      case 'rk-modo': S.rk.modo = el.dataset.v; LS.set('rkModo', S.rk.modo); render(); break;
      case 'rk-desempate': S.rk.desempate = el.dataset.v; LS.set('desempate', S.rk.desempate); render(); break;
      case 'rk-mover': e.stopPropagation(); moverRank(el.dataset.id, Number(el.dataset.dir)); break;
      case 'exportar': exportar(); break;
      case 'importar': $('#arquivo-import').click(); break;
      case 'limpar-exemplos': limparExemplos(); break;
      case 'restaurar-exemplos': restaurarExemplos(); break;
      case 'apagar-tudo': apagarTudo(); break;
      case 'ocultar-banner': LS.set('bannerOculto', true); render(); toast('Aviso ocultado. Os exemplos podem ser limpos em Ajustes.', { tipo: 'info' }); break;
      case 'instalar':
        if (S.instalar) { S.instalar.prompt(); S.instalar.userChoice.finally(() => { S.instalar = null; render(); }); }
        break;
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && pilha.length) {
      e.preventDefault();
      const topo = pilha[pilha.length - 1];
      if (topo.aoEscape) topo.aoEscape(); else fecharModal(topo);
      return;
    }
    const digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === 'Enter' || e.key === ' ') && !digitando && !pilha.length) {
      const el = e.target.closest && e.target.closest('[role="button"][data-action], li[data-action]');
      if (el) { e.preventDefault(); el.click(); }
      return;
    }
    if (pilha.length || digitando || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); abrirForm(null); }
    else if (e.key === '/') {
      e.preventDefault();
      if (S.rota !== 'galeria') irPara('galeria');
      setTimeout(() => $('#busca')?.focus(), 30);
    }
  });
  $('#arquivo-import').addEventListener('change', e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) importar(file);
  });
  window.addEventListener('hashchange', rotear);
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.instalar = e; if (S.rota === 'ajustes') render(); });
  window.addEventListener('appinstalled', () => { S.instalar = null; toast('Acervo instalado!'); });

  /* =========================================================
     Inicialização
     ========================================================= */
  async function iniciar() {
    aplicarTema(document.documentElement.dataset.tema || 'escuro');
    montarChrome();
    try {
      S.itens = (await DB.todos()).map(normalizarItem);
    } catch (e) {
      console.error(e);
      S.itens = [];
      toast('Não foi possível abrir o armazenamento local.', { tipo: 'erro', duracao: 6000 });
    }
    if (!LS.get('semeado', false)) {
      const ex = gerarExemplos();
      try { await DB.salvarVarios(ex); S.itens.push(...ex); } catch (e) { console.error(e); }
      LS.set('semeado', true);
    }
    if (!Number.isFinite(S.ano)) S.ano = ANO_ATUAL;
    rotear();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker não registrado:', err));
    }
  }
  iniciar();
})();
