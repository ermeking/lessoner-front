// COPY of edu-content/tools/text-runtime.js, version 1.0.0. Do not edit: change it there, then run `pnpm runner:sync`.
/**
 * Reference implementation of text exercises (docs/CONTENT-FORMAT-SHARED.md, section 6).
 *
 * This file is copied to edu-web together with harness.js. Change it here first, bump
 * TEXT_RUNTIME_VERSION, then update the copy. A classic script, the only global is `createTextRuntime`.
 *
 * Goes after harness.js. The student's sheet is a string, it is never executed as JavaScript.
 *
 *   I {am} a student.          a blank to type into, empty in the starter: {}
 *   She {is:am|is|are} here.   a choice, nothing chosen in the starter: {:am|is|are}
 *   <<See you>> {See you}      a phrase to listen to
 *
 *   const runtime = createTextRuntime({ code });
 *   runtime.install(globalThis);   // answers
 *   // ...tests.js...
 *   await harness.run();
 *
 * A wrong answer is an error with the name `WrongAnswer` and the author's note as the message,
 * an empty one has the name `NoAnswer`. The right answer is never in the failure.
 */
function createTextRuntime(options) {
  'use strict';

  const TEXT_RUNTIME_VERSION = '1.0.0';
  const BLANK = /\{([^{}\n]*)\}/g;

  // British → American: both are right.
  const SPELLING = {
    colour: 'color', colours: 'colors', favourite: 'favorite', neighbour: 'neighbor',
    neighbours: 'neighbors', behaviour: 'behavior', honour: 'honor', labour: 'labor',
    centre: 'center', theatre: 'theater', metre: 'meter', metres: 'meters', litre: 'liter',
    grey: 'gray', programme: 'program', programmes: 'programs', organise: 'organize',
    organised: 'organized', organising: 'organizing', organisation: 'organization',
    realise: 'realize', realised: 'realized', recognise: 'recognize', recognised: 'recognized',
    apologise: 'apologize', apologised: 'apologized', apologising: 'apologizing',
    analyse: 'analyze', analysed: 'analyzed', criticise: 'criticize', criticised: 'criticized',
    criticising: 'criticizing', travelling: 'traveling', travelled: 'traveled',
    traveller: 'traveler', cancelled: 'canceled', cancelling: 'canceling', licence: 'license',
    defence: 'defense', cheque: 'check', jewellery: 'jewelry', practise: 'practice',
    practised: 'practiced', practising: 'practicing', learnt: 'learned', burnt: 'burned',
    dreamt: 'dreamed', ok: 'okay', mum: 'mom',
  };
  const SUBJECTS = 'i|you|he|she|it|we|they|that|there|here|what|where|who|how|when|name';

  function parseBlank(content) {
    if (!content.includes('|')) return { value: content.trim(), choices: null };
    const colon = content.indexOf(':');
    return {
      value: content.slice(0, colon).trim(),
      choices: content.slice(colon + 1).split('|').map((choice) => choice.trim()),
    };
  }

  /** Case, punctuation and the kind of apostrophe do not matter. */
  function simplify(text) {
    return text
      .toLowerCase()
      .replace(/[’‘`´]/g, "'")
      .replace(/[“”«»"!?;()]/g, ' ')
      .replace(/[.,:](?!\d)/g, ' ')
      .replace(/\s[-–—]+(?=\s)|[–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** All the full forms of a phrase: "he's" is both "he is" and "he has". */
  function forms(text) {
    const full = simplify(text)
      .replace(/\bcan't\b|\bcan not\b/g, 'cannot')
      .replace(/\bwon't\b/g, 'will not')
      .replace(/\bshan't\b/g, 'shall not')
      .replace(/n't\b/g, ' not')
      .replace(/'m\b/g, ' am')
      .replace(/'re\b/g, ' are')
      .replace(/'ve\b/g, ' have')
      .replace(/'ll\b/g, ' will')
      .replace(/[a-z]+/g, (word) => (Object.hasOwn(SPELLING, word) ? SPELLING[word] : word))
      .replace(/\s+/g, ' ')
      .trim();
    let list = [full];
    const split = (pattern, words) => {
      for (let i = 0; i < 4 && list.some((item) => pattern.test(item)); i += 1) {
        list = list.flatMap((item) =>
          pattern.test(item) ? words.map((word) => item.replace(pattern, `$1 ${word}`)) : [item]
        );
      }
    };
    split(new RegExp(`\\b(${SUBJECTS})'s\\b`), ['is', 'has']);
    split(new RegExp(`\\b(${SUBJECTS})'d\\b`), ['had', 'would']);
    return list;
  }

  function isRight(value, accepted) {
    const own = forms(value);
    return accepted.some((answer) => forms(answer).some((form) => own.includes(form)));
  }

  /** The line of the blank as the name of its test; the phrase to listen to is not given away. */
  function label(line, target) {
    let index = -1;
    return line
      .replace(/\*\*/g, '')
      .replace(/<<[^\n]*?>>/g, '🔊')
      .replace(BLANK, () => ((index += 1) === target ? '___' : '…'))
      .trim();
  }

  const blanks = options.code.split('\n').flatMap((line) =>
    Array.from(line.matchAll(BLANK), (match, index) => ({
      ...parseBlank(match[1]),
      name: label(line, index),
    }))
  );

  const api = {
    /**
     * One item for every blank, in their order: a list of accepted answers,
     * or `{ accept: [...], note: { ru: '...' } }` with an explanation for a wrong answer.
     */
    answers(items) {
      if (items.length !== blanks.length) {
        throw new Error(`answers: ${items.length} for ${blanks.length} blanks`);
      }
      items.forEach((item, index) => {
        const { accept, note } = Array.isArray(item) ? { accept: item } : item;
        const { name, value, choices } = blanks[index];
        const fail = (kind) => {
          throw Object.assign(new Error((note && (note[options.locale] || note.ru)) || ''), {
            name: kind,
          });
        };
        options.test({ ru: name }, () => {
          // An option is compared as it is: it may be a dash or differ only in punctuation.
          if ((choices ? value : simplify(value)) === '') fail('NoAnswer');
          if (!(choices ? accept.includes(value) : isRight(value, accept))) fail('WrongAnswer');
        });
      });
    },
  };

  return {
    version: TEXT_RUNTIME_VERSION,
    blanks,
    isRight,
    install(target) {
      Object.assign(target, api);
    },
  };
}
