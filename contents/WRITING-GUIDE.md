# Writing guide

How posts and roadmaps on Gorib.tech are written. Content is created with AI and reviewed by a person, so accuracy matters more than volume. File formats are in the [README](../README.md).

## Who we write for

Learners anywhere, from complete beginners to experienced engineers. Many read in a second language, on a phone, with a slow connection. Some cannot pay for courses. Write so that they can understand and use the post without any other help.

## How a post is built

- **Start with the problem the reader has.** Then the idea in simple words, then how it works, then the details.
- **Include what helps this subject:** a diagram, runnable code, a real example, trade-offs, common mistakes, and when **not** to use it. Do not force every post into the same headings.
- **Length follows the subject.** No filler, no long introductions, no repeated summaries in the middle.
- **Add 3 to 5 multiple-choice questions after the summary** (`## Check yourself`, format in the README), each with 3 or 4 options. Ask about the ideas, not about small details. Wrong options are mistakes that people really make, and about as long as the right one. Change the place of the right option from question to question. The reason below takes one to three sentences and makes sense after a right or a wrong answer.
- **Link a basic term to the [glossary](pages/glossary/en.md)** the first time, when the post does not explain it itself.
- **End with a short summary and a useful next post.** Link the next post if it exists; otherwise name what to read next.
- **Set the level honestly:** `beginner` (no background needed), `intermediate` (knows the basics of the field), `advanced` (works with it daily).

## Language

- Clear, simple English. Short sentences, common words, active voice.
- Explain each technical term the first time it appears.
- Write the language for the reader, not for an expert: "the server stores a copy" before "the response is cached".

## Accuracy

- **Run code examples before including them, where possible.** Report which ones were not run, and why.
- **Check version-specific facts, limits and prices against official documentation, and link to it.** Prefer the vendor's or project's own documentation to blogs.
- **Never invent** benchmarks, numbers, quotes, sources, company stories or personal experience. If a number is needed and cannot be checked, leave it out.
- **Do not copy or closely paraphrase other sites.** Explain in our own words and our own examples.
- When something depends on the situation, say so and say on what.

## Every language

Every post exists in English (`en`), Bangla (`bn`), Spanish (`es`), Portuguese of Brazil (`pt`) and Hindi (`hi`). The English version is written first and decides the content; the others say the same things, with the same code and diagrams.

- **Write each language naturally**, as a good teacher who speaks it would explain the subject. Do not translate word for word.
- **Keep common English technical terms** that developers use in that language (API, cache, database index, bug, deploy). Explain them the same way as in English.
- **Keep code identical.** Translate comments and example text inside code only when that helps the reader, and keep the code working.
- **Link to documentation in the reader's language** when the official site has it (for example MDN and the Python docs in Spanish and Portuguese). Otherwise link to the English page and add "(in English)" in that language.
- **Write numbers as the code needs them** (`0.1`, not `0,1`) when they are values from code or computing.
- **Spanish:** neutral Latin American Spanish, `tú`. **Portuguese:** Brazilian Portuguese, `você`. **Bangla:** standard Bangla in Bengali script. **Hindi:** everyday Hindi in Devanagari, not heavily Sanskritised.
- Every translation is reviewed by a native speaker before the draft flag is removed.

## Roadmaps

- A roadmap (`contents/roadmaps/`) is a path to a role or a skill. Order the parts so that each one only needs the ones before it.
- Group parts into stages with plain names ("The basics", "Your first projects").
- Add parts that are not written yet as `planned`, so readers can see the whole path.

## Honesty

The About, FAQ and Gorib.tech author pages say that posts are written with AI help and that not all of them have been reviewed by a person yet. Keep it true: once a person has reviewed every published post, change that sentence in all five languages.

## Before a post is published

- [ ] Every claim that can change has a link to official documentation.
- [ ] Every code example was run, or the review notes say which were not.
- [ ] All five language versions exist and say the same things.
- [ ] `npm run check` shows no errors and no warnings for the post.
- [ ] The post was read in the site in light and dark themes, on a phone width.
- [ ] A person reviewed it, then removed `draft: true`.
