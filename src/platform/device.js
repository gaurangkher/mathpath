/* What this browser and device can do. Small wrappers so feature code never touches navigator or window directly. */
/* running from the home screen / as an app: display-mode standalone, iOS navigator.standalone, or a store wrapper whose user
   agent ends in " MathPathApp" (MPA-36) */
const standalone = () => !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone || /MathPathApp\b/.test(navigator.userAgent));
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const installEnv = prompt => ({ ua: navigator.userAgent, standalone: standalone(), prompt, touch: navigator.maxTouchPoints > 1 });
const canShareFiles = () => { try { return !!(navigator.canShare && window.File && navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] })); } catch (e) { return false; } };
const hasSpeech = () => 'speechSynthesis' in window;
const prefersReducedMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const httpOrigin = () => /^https?:$/.test(location.protocol);

/* MPA-32: ask the browser to keep our data, and whether it agreed */
const canPersist = () => !!(navigator.storage && navigator.storage.persist);
const requestPersist = () => navigator.storage.persist();
const persisted = () => (navigator.storage && navigator.storage.persisted ? navigator.storage.persisted() : null);

export { canPersist, canShareFiles, hasSpeech, httpOrigin, installEnv, isIOS, persisted, prefersReducedMotion, requestPersist, standalone };
