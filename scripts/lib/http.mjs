// fetch avec nouvelles tentatives sur coupure réseau ou erreur 5xx (attente croissante entre deux essais)
export async function fetchRetry(url, { tries = 4, delay = 2000, fetchImpl = fetch } = {}) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetchImpl(url);
      if (res.status < 500 || i >= tries) return res;
    } catch (err) {
      if (i >= tries) throw err;
    }
    await new Promise((r) => setTimeout(r, delay * i));
  }
}
