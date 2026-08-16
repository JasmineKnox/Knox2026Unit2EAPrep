# Legal Studies: Civil Casefile — Year 11 Unit 2

A static GitHub Pages study game for **Queensland Year 11 Legal Studies Practice EA preparation**.

## Version 1 includes

- **Rapid Recall** — 10 random questions from a 30-question bank, with misconception feedback and precise Legal Studies wording.
- **Sort the File** — civil/criminal distinctions, ADR roles, and Describe/Analyse/Evaluate cognition.
- **Contract Builder** — scenario-based validity, offer/acceptance, certainty, consideration and misrepresentation decisions.
- **Negligence Lab** — duty, breach, causation/damage and contributory-negligence scenario checks.
- **Boss Battle: The Repair Tribunal** — a clearly fictional unseen stimulus guiding students through nature/scope, viewpoints/consequences, legal alternatives, recommendation, criteria and implications.
- **Evidence Locker** — browser-local XP, rank, streak and topic accuracy.

## Curriculum and assessment alignment

Built for the attached **Practice EA 2025**, a Unit 2 combination-response examination assessing comprehension, analysis and evaluation. The practice paper includes short responses on civil standard of proof, ADR, negligence, valid contracts and misrepresentation, followed by a stimulus-based extended response.

The wider content base follows the supplied **QCAA Legal Studies 2025 v1.3 General senior syllabus (January 2026)** and the current Year 11 Unit 2 revision workbook/source set.

The game deliberately rehearses this extended-response chain:

**legal issue → law/process → nature + scope → viewpoint 1 + consequence → viewpoint 2 + consequence → legal alternatives → recommendation → legal criterion → implication**

## GitHub Pages setup

1. Create a new GitHub repository, e.g. `year11-legal-civil-casefile`.
2. Upload the **contents** of this folder to the repository root:
   - `index.html`
   - `styles.css`
   - `app.js`
   - `data/game-data.js`
3. Commit the files.
4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select `main` and `/ (root)`, then save.
7. GitHub will provide the public Pages URL.

No npm, build tools, database or student accounts are required.

## Local testing

You can open `index.html` directly because the data bank is loaded as a JavaScript file rather than fetched as JSON.

## Editing content

Question and scenario content lives in `data/game-data.js`.

Each Rapid Recall question uses:

```js
{
  id: 'rr31',
  topic: 'contract',
  prompt: 'Question text',
  options: ['A','B','C','D'],
  answer: 1,
  explanation: 'Why the answer is correct.',
  upgrade: 'The more precise Legal Studies wording.'
}
```

`answer` is zero-based: `0` = first option, `1` = second, etc.

## Privacy

Progress is stored only in the student's browser using `localStorage`.

Version 1 does not collect names, accounts, analytics or student responses.

## Source basis

- QCAA, *Legal Studies 2025 v1.3 General senior syllabus*, January 2026.
- Parklands Christian College, *Practice EA 2025* and accompanying stimulus.
- *Year 11 Legal Studies Practice EA Revision Workbook — Version 3*.
- Year 11 Unit 2 civil law, contracts, negligence and ombudsman teaching resources supplied by Mrs Knox.

QCAA materials remain © State of Queensland (QCAA) under the licence stated in the source documents. This game is an independent classroom study resource and is **not an official QCAA product**.

---

**Created by Mrs Knox**
