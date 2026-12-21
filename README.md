# StructuraFlow

**Data structures you can touch.** An open-source, 100% in-browser lab where you *play* with data structures instead of reading about them.

- ⏪ **Time travel**: every operation becomes a timeline you can play, pause, scrub and rewind (0.5× to 4×).
- 🧠 **Predict mode**: the lab freezes at key moments and asks *"what happens next?"* before showing you.
- 🧾 **Code in sync**: the exact executing line lights up in Pseudocode, TypeScript, Python or Java.
- 📈 **Real cost meter**: counts reads, writes, comparisons and allocations live, plus a per-operation chart that makes *amortized* visible.
- 🧮 **Memory strip**: a mini RAM bar showing contiguous blocks vs scattered heap allocations.
- 🥞 **Two lenses**: *Analogy* (pancakes, coffee lines, coat checks) or *Engineer* (addresses, buffers, structs).
- 🏆 **Challenges**: "break it" missions (overflow, underflow, worst cases), tracked locally.
- 🔗 **Deep links**: `/lab/stack/?seed=3,8&ops=push:5,pop` reproduces an exact state for students.
- 🌍 **English & Français**, dark & light themes, `Ctrl/⌘ + K` command palette.

No backend, no account, no tracking: everything lives in your browser (`localStorage`).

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
│   ├── landing/            # live hero playground (same engine as the lab)
│   └── shell/              # header, controls, command palette, providers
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
   Fill `content.ts` (every caption in **EN and FR**), `code.ts` (mark lines with `@@anchor`), and add a few challenges in `index.ts`.
3. **Register it.** Add your module to `STRUCTURES` in `src/structures/registry.ts` (and remove it from `ROADMAP`). The lab page, command palette and landing cards appear automatically.

Then add a test next to it (see `stack.test.ts`: it checks that every caption key and code anchor used by steps exists) and open a PR.

**Guidelines:** keep modules React-free, keep operations deterministic, cap sizes for visual clarity (`limits.maxSize`), and never use `any`.

### Translating

UI strings live in `src/i18n/en.ts` (source of truth) and `fr.ts`, which is type-checked against the English shape, so a missing key fails the build. Structure content uses `LocalizedText` (`{ en, fr }`) next to the code it describes. Adding a language means adding it to `Locale` in `engine/types.ts` and letting the compiler guide you.

## Roadmap

- [x] Engine: snapshot time travel, predict mode, code tracer, cost meter, memory strip, deep links
- [x] Stack (array-backed, with visible doubling reallocation)
- [ ] Dynamic Array · Singly/Doubly Linked List · Queue & Deque
- [ ] BST (with traversals) · AVL (rotations) · Binary Heap
- [ ] Hash Table (chaining vs linear probing)
- [ ] Graph: BFS, DFS, Dijkstra
- [ ] Trie with live autocomplete

## License

[MIT](./LICENSE)
