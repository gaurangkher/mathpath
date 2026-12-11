/* Shared word lists for question text: names, things to count, emoji, and plural(). */
const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
const EM = ['🍎', '⭐', '🐶', '🚗', '🌸', '🐟', '⚽', '🍪', '🦋', '🎈', '🍓', '🐥'];
const NAMES = ['Mia', 'Leo', 'Ava', 'Sam', 'Zoe', 'Ben', 'Ivy', 'Max', 'Nora', 'Eli'];
const THINGS = [['stickers', 'sticker'], ['shells', 'shell'], ['blocks', 'block'], ['cookies', 'cookie'], ['marbles', 'marble'], ['books', 'book'], ['crayons', 'crayon'], ['apples', 'apple']];

export { plural, EM, NAMES, THINGS };
