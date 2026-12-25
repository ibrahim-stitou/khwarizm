<p align="center"><img src="src/app/icon.svg" width="96" alt="Khwarizm logo: an eight-pointed star holding a small tree"></p>

# Khwarizm · خوارزم

> **Why this name?** Al-Khwârizmî was a 9th-century scholar of Baghdad's House of Wisdom. He wrote step-by-step methods so clear that his name became the word *algorithm* in English, *algorithme* in French and خوارزمية in Arabic. The logo is an eight-pointed star from Arabic geometry, holding a tiny tree: an algorithm unfolding into a data structure.

**Data structures you can touch.** An open-source, 100% in-browser lab where you *play* with data structures instead of reading about them.

**Live:** https://khwarizm-one.vercel.app

<p align="center">
  <a href="https://khwarizm-one.vercel.app/khwarizm-film.mp4"><img src="docs/assets/demo.webp" width="900" alt="The Khwarizm film: the name al-Khwarizmi is edited letter by letter into the word algorithm, then the app's labs, sorting duel, interactive course, code playground and phone screens follow one another. Every transition is a data structure operation: a push on a stack, a linked list hop, a tree search, a quicksort, a hash table, a breadth-first search"></a>
  <br><sub>▶ <a href="https://khwarizm-one.vercel.app/khwarizm-film.mp4">Watch the film (1 min 37, Full HD, with sound)</a> · every cut in it is a data structure operation, named with its cost</sub>
</p>

**11 structures and a sorting lab, one learning path:** Array → Stack → Queue & Deque → Linked List → Hash Table → BST → Binary Heap → AVL → Trie → Graph (BFS · DFS · Dijkstra · topological sort · Prim · Kruskal) → Union-Find → Sorting algorithms.

- ⏪ **Time travel**: every operation becomes a timeline you can play, pause, scrub and rewind (0.5× to 4×).
- 🧠 **Predict mode**: the lab freezes at key moments and asks *"what happens next?"* before showing you.
- 🧾 **Code in sync**: the exact executing line lights up in Pseudocode, TypeScript, Python or Java.
- 📈 **Real cost meter**: counts reads, writes, comparisons and allocations live, plus a per-operation chart that makes *amortized* visible.
- 🧮 **Memory strip**: a mini RAM bar showing contiguous blocks vs scattered heap allocations.
- 🥞 **Two lenses**: *Analogy* (pancakes, coffee lines, coat checks) or *Engineer* (addresses, buffers, structs).
- 👉 **Guided from the first tap**: each lab opens on your next mission, the button to tap glows with its value already typed in, and the buttons stay pinned under the animation on phones. Everything else waits in tabs.
- 🎯 **Three levels per structure**: *Discover* (guided, with a "Show me" demo), *Understand* (predict before you see), *Master* (break it, hit the worst case). Six to eight missions per structure.
- ⌨️ **Write the code yourself** at `/lab/<structure>/code/`: 24 exercises (reverse a linked list, sift up a heap, rotate an AVL node, BFS…) in JavaScript, judged by tests right in your browser, in a sandboxed worker. Hints, a solution once you have tried, and your draft kept between visits.
- 🎓 **Mastery quiz + spaced review**: pass a structure's quiz, then short reviews come back after 1, 3, 7, 14 and 30 days so it sticks. Today's reviews wait on the home page.
- 🧭 **"Which structure would you pick?"** at [`/choose/`](https://khwarizm-one.vercel.app/choose/): 20 real problems, four candidates, one best fit, each answer explained.
- 🔥 **Daily challenge** at [`/daily/`](https://khwarizm-one.vercel.app/daily/): three quick rounds a day, the same for everyone (a concept question, the right structure for a real problem, and a generated puzzle to trace: stack, queue, BST, hashing, heap, binary search or BFS). One try per round, a streak to keep, a spoiler-free result to share.
- 📖 **An interactive course** at [`/course/`](https://khwarizm-one.vercel.app/course/): 36 chapters in English and French, from Big-O to interview prep. Run and change every Python example, solve 52 problems before seeing their solutions, play with the live structure in the middle of the chapter. Also a 108-page PDF.
- 💻 **Code playground** at [`/playground/`](https://khwarizm-one.vercel.app/playground/): Python, JavaScript, TypeScript and C++ run in your browser, on your machine (real CPython and real clang, compiled to WebAssembly). No server; once a language is downloaded it works offline.
- 📚 **Lessons that go further**: when to use it, when to avoid it, and the classic interview problems for each structure.
- ⭐ **XP & ranks**: missions and correct predictions earn XP, from 🌱 Novice to 🌌 Legend, and the landing page draws your progress as a metro line.
- 🪟 **Live side views**: the BFS queue, the DFS stack, Dijkstra's distance table, a hash table's load factor, traversal output...
- 🔗 **Deep links**: `/lab/stack/?seed=3,8&ops=push:5,pop` reproduces an exact state for students.
- ✍️ **Your own values**: type `8, 3, 10, 1` to build the exact tree, list or heap you want to teach, then share the link.
- 📲 **Installable, works offline**: add Khwarizm to your home screen from the browser (Chrome, Edge, Safari "Add to Home Screen"). No store, no account. A service worker caches every lab, so it keeps working on a plane.
- 📄 **Big-O cheat sheet** at [`/cheatsheet/`](https://khwarizm-one.vercel.app/cheatsheet/): every operation's best, average and worst case, generated from the lab code and printable as a one-page PDF.
- 💾 **Export / import progress** as a JSON file, to keep a copy or move to another device (imports merge, never erase).
- ⚔️ **Duel mode** at [`/duel/`](https://khwarizm-one.vercel.app/duel/): two structures get the same requests and race on real cost (array vs linked list, BST vs AVL on sorted data, chaining vs probing, insertion vs merge sort, bubble sort vs quicksort).
- 📊 **Sorting lab** at [`/lab/sorting/`](https://khwarizm-one.vercel.app/lab/sorting/): six algorithms on the same bars, with comparison and write counters, predictions, best and worst cases (shuffle, reverse) and missions.
- 📱 **Phone-friendly**: thumb-ordered layout, pinch to zoom, auto-framed canvas. Share any lab and the preview card shows the structure itself.
- 🌍 **English & Français**, dark & light themes, `Ctrl/⌘ + K` command palette.

No backend, no account, no tracking: everything lives in your browser (`localStorage`).

## Screenshots

| | |
|---|---|
| ![Landing page with the push and pop playground](docs/assets/screenshot-home.png) | ![A guided mission on the stack: the next button glows with its value typed in](docs/assets/screenshot-guided.png) |
| **Landing**: try a stack before reading a word. | **Guided from the first tap**: the next button glows. |
| ![BST insert in Engineer mode, with the pseudocode line in sync](docs/assets/screenshot-code.png) | ![Predict mode on a hash table: which bucket will 27 land in?](docs/assets/screenshot-predict.png) |
| **Code in sync**: the executing line lights up. | **Predict mode**: guess before you see. |
| ![Merge sort with its helper row in the sorting lab](docs/assets/screenshot-sorting.png) | ![Duel mode: insertion sort against merge sort on the same values](docs/assets/screenshot-duel.png) |
| **Sorting lab**: six algorithms on the same bars. | **Duel mode**: same requests, real costs side by side. |
| ![Dijkstra on a weighted graph, light theme](docs/assets/screenshot-light.png) | ![Big-O cheat sheet generated from the lab code](docs/assets/screenshot-cheatsheet.png) |
| **Graphs**: BFS, DFS and Dijkstra, here in light theme. | **Cheat sheet**: every operation's cost, printable. |

**On a phone**: the mission on top, the animation in the middle, the buttons pinned under your thumb (English and French).

![Three phone screens: a stack mission, a BST mission in French, and the sorting lab](docs/assets/screenshot-mobile.png)

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # engine tests (vitest)
npm run build      # static export in ./out, ready for Vercel / any static host
```

## Architecture

```
src/
├── engine/                 # React-free core: the contract every structure implements
│   ├── types.ts            # Scene, Step, OperationDef, StructureModule, Challenge...
│   ├── recorder.ts         # builds the snapshot queue + counts work while an op runs
│   ├── code.ts             # parses snippets with `@@anchor` line markers
│   ├── complexity.ts       # theoretical growth vs observed cost → traffic light
│   ├── deeplink.ts         # seed + ops <-> URL
│   └── define.ts           # defineStructure(): type-safe registry boundary
├── structures/
│   ├── registry.ts         # the ONE list of available structures + roadmap
│   └── stack/              # a complete, reference implementation
│       ├── logic.ts        # state, layout (Scene builders) and operations
│       ├── content.ts      # captions, terms, analogy, lesson (EN + FR)
│       ├── code.ts         # synced snippets in 4 languages
│       ├── index.ts        # metadata + challenges, exported via defineStructure
│       └── stack.test.ts
├── store/                  # Zustand
│   ├── playback.ts         # time-travel cursor over immutable steps
│   ├── preferences.ts      # locale, theme, lens, code language, speed (persisted)
│   └── progress.ts         # completed challenges, practice, prediction score (persisted)
├── components/
│   ├── canvas/             # generic SVG renderer (Framer Motion springs keyed by node id)
│   ├── playback/           # transport bar, clock, prediction card
│   ├── inspector/          # code tracer, complexity meter, memory strip
│   ├── lab/                # the split-screen lab + useLab hook
│   ├── course/             # chapter reader: runnable examples, problems, live lab
│   ├── code/               # editor, program output, useRunner hook
│   ├── landing/            # live hero playground (same engine as the lab)
│   └── shell/              # header, controls, command palette, providers
├── course/chapters/        # the course's text, extracted from the PDFs (scripts/extract-course.py)
├── lib/runner/             # runs programs in web workers (Python and C++ workers: public/runner/)
└── i18n/                   # typed UI dictionaries (en.ts is the source of truth)
```

### The big idea: operations return data, not animations

An operation is a **pure function** `(state, arg) → { state, steps[] }`. Each `Step` is a complete, immutable description of one instant:

```ts
interface Step {
  scene: Scene;        // nodes, edges, pointers, memory cells, each with a semantic tone
  line: string | null; // which code anchor is executing
  caption: Msg;        // what is happening, resolved in the learner's language
  cost: Cost;          // cumulative reads / writes / comparisons / allocations
  prediction?: Prediction; // optional "what happens next?" quiz
}
```

Because steps are plain data, time travel, scrubbing, sharing, testing and multi-language captions all come for free. The canvas never knows what a stack or a tree is: it just springs nodes (by stable `id`) to their new positions.

### Visual language (shared by every structure)

| Tone      | Color   | Meaning                                   |
| --------- | ------- | ----------------------------------------- |
| `idle`    | zinc    | resting                                   |
| `active`  | #3B82F6 | currently inspected / visiting            |
| `success` | #10B981 | found, done, sorted                       |
| `compare` | #F59E0B | comparing, warning, rebalancing           |
| `danger`  | #F43F5E | deletion, collision, overflow             |
| `ghost`   | dashed  | not real yet (free slot, about to be allocated) |

## Contributing a data structure in 3 steps

1. **Copy the reference.** Duplicate `src/structures/stack/` to `src/structures/<your-slug>/`.
2. **Implement the contract.** In `logic.ts`, write your state, a `Scene` builder, and operations that use `createRecorder()`:
   ```ts
   const rec = createRecorder();
   rec.compare();
   rec.snap(myScene(state, { tones: { [node.id]: "compare" } }), "check", msg("insert.compare", { a, b }));
   return { state: next, steps: rec.steps, outcome: "inserted" };
   ```
   Fill `content.ts` (every caption in **EN and FR**), `code.ts` (mark lines with `@@anchor`), and add missions in `index.ts`: two per level (`level: 1 | 2 | 3`), with a `demo` for level 1 so the "Show me" button can play it and the lab can point at the next button to tap.
3. **Register it.** Add your module to `STRUCTURES` in `src/structures/registry.ts` with a `meta.order` (its place on the learning path), and remove it from `ROADMAP`. The lab page, command palette and learning path appear automatically.

`src/structures/__tests__/all.test.ts` then checks your module for free: every caption exists in EN and FR, every op has code, every "Show me" demo really solves its mission, and no mission starts already solved. Add invariant tests for your own logic and open a PR.

**Guidelines:** keep modules React-free, keep operations deterministic, cap sizes for visual clarity (`limits.maxSize`), and never use `any`.

### Translating

UI strings live in `src/i18n/en.ts` (source of truth) and `fr.ts`, which is type-checked against the English shape, so a missing key fails the build. Structure content uses `LocalizedText` (`{ en, fr }`) next to the code it describes. Adding a language means adding it to `Locale` in `engine/types.ts` and letting the compiler guide you.

## Roadmap

- [x] Engine: snapshot time travel, predict mode, code tracer, cost meter, memory strip, deep links
- [x] Array, Stack, Queue & Deque (ring buffer), Linked List (with reversal)
- [x] Hash Table (chaining vs linear probing, tombstones), BST (+ 4 traversals), Binary Heap, AVL (all four rotations)
- [x] Trie with live autocomplete, Graph: BFS, DFS, Dijkstra
- [x] Levels, missions, XP and the learning path
- [x] Phone layout, share preview images, custom values, Big-O cheat sheet, progress export/import
- [x] Duel mode: two structures, same operations, costs side by side
- [x] Sorting algorithms: bubble, insertion, selection, merge, quick, heap
- [x] Installable offline app (PWA)
- [x] Mastery quizzes with spaced review, "which structure?" trainer, deeper lessons
- [x] Write-the-code exercises judged in the browser
- [x] Union-Find; topological sort, Prim and Kruskal on graphs
- [x] Daily challenge with streaks and generated trace puzzles
- [x] Interactive course, and a playground for Python, JavaScript, TypeScript and C++
- [ ] Help wanted: Red-Black Tree, B-Tree, Segment Tree, Bloom Filter, Skip List

## License

[MIT](./LICENSE)
