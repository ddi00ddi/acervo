'use strict';
/* Persistência local: IndexedDB, com localStorage como plano B. */
const DB = (() => {
  const NOME = 'acervo-db', VERSAO = 1, STORE = 'itens';
  let conexao = null;

  function abrir() {
    if (conexao) return conexao;
    conexao = new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('IndexedDB indisponível'));
      const r = indexedDB.open(NOME, VERSAO);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('Banco bloqueado por outra aba'));
    });
    return conexao;
  }

  function tx(modo, fn) {
    return abrir().then(db => new Promise((res, rej) => {
      const t = db.transaction(STORE, modo);
      const s = t.objectStore(STORE);
      let saida;
      const req = fn(s);
      if (req) req.onsuccess = () => { saida = req.result; };
      t.oncomplete = () => res(saida);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Transação abortada'));
    }));
  }

  /* Plano B (ex.: navegação privada sem IndexedDB) */
  const CHAVE = 'acervo.itens.fallback';
  const fb = {
    ler() { try { return JSON.parse(localStorage.getItem(CHAVE) || '[]'); } catch (e) { return []; } },
    gravar(lista) { localStorage.setItem(CHAVE, JSON.stringify(lista)); },
  };
  let usarFallback = false;
  async function comFallback(idb, alt) {
    if (!usarFallback) {
      try { return await idb(); } catch (e) { console.warn('IndexedDB falhou, usando localStorage:', e); usarFallback = true; }
    }
    return alt();
  }

  return {
    todos: () => comFallback(() => tx('readonly', s => s.getAll()), () => fb.ler()),
    salvar: item => comFallback(() => tx('readwrite', s => s.put(item)), () => {
      const l = fb.ler().filter(i => i.id !== item.id); l.push(item); fb.gravar(l);
    }),
    salvarVarios: itens => comFallback(() => tx('readwrite', s => { itens.forEach(i => s.put(i)); }), () => {
      const ids = new Set(itens.map(i => i.id));
      fb.gravar(fb.ler().filter(i => !ids.has(i.id)).concat(itens));
    }),
    remover: id => comFallback(() => tx('readwrite', s => s.delete(id)), () => fb.gravar(fb.ler().filter(i => i.id !== id))),
    removerVarios: ids => comFallback(() => tx('readwrite', s => { ids.forEach(id => s.delete(id)); }), () => {
      const set = new Set(ids); fb.gravar(fb.ler().filter(i => !set.has(i.id)));
    }),
    limpar: () => comFallback(() => tx('readwrite', s => s.clear()), () => fb.gravar([])),
    get usandoFallback() { return usarFallback; },
  };
})();
