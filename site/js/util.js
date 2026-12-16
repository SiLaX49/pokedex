// Les données viennent d'un site tiers : tout texte passe par esc() avant d'aller dans le HTML.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
export const num = (n) => `#${String(n).padStart(4, '0')}`;
