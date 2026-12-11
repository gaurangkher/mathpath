/* Day numbers (local days since 1970, the unit every log and plan uses) and fresh random seeds. */
const seedNow = () => (Math.random() * 2147483647) | 0 || 1;
const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); };

export { seedNow, today };
