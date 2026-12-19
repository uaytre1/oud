// Writes tune/TEXT-FOR-GEMINI.md from tune/text.js: every word of the tuning page with where it shows, and the prompt to
// paste into Gemini. usage (in Repo): node tune/make-text-doc.mjs
import fs from 'fs';
const { EN } = await import(new URL('./text.js', import.meta.url));
const rows = Object.entries(EN).map(([k, [en, ctx]]) => `### ${k}\n- English: ${en}\n- Where and what: ${ctx}\n- Arabic: `);
fs.writeFileSync(new URL('./TEXT-FOR-GEMINI.md', import.meta.url), `# The oud tuning page: every word, for translation

Paste everything below the line into Gemini.

---

You are translating the words of a simple web page that helps complete beginners tune their oud (العود) with their phone's
microphone. The readers are Saudi beginners, many of them young, reading on a phone with the oud in their hands.

Please translate each entry into **plain, friendly Arabic in Saudi dialect** (اللهجة السعودية), short and clear, the way a
Saudi oud teacher would say it to a beginner. Rules:
- Keep it short: each line must fit on a phone screen. Shorter than the English is fine.
- Keep these exactly as they are: {n}, {note}, {c} (the page fills them in), and the note names دو صول ري لا فا مي.
- Use the words oud players use: الوتر (string), المفتاح or الملوي (peg: pick the one Saudi players say), شد (tighten), رخي / فك (loosen), الريشة, الزند (neck).
- "Cents" are a measuring unit: say سنت, e.g. "12 سنت".
- The "lang" entry is the button that switches back to English: translate it as "English".
- Answer in the same format: for each key, one line "key: Arabic text". Nothing else.

${rows.join('\n\n')}
`);
console.log('written', Object.keys(EN).length, 'entries');
