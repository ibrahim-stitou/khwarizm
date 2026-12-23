import { guide } from "./learn";
import { exercises } from "./exercises";
import { quiz } from "./quiz";
import { defineStructure } from "@/engine/define";
import type { Challenge, LocalizedText, SnippetSource } from "@/engine/types";
import { createSort, MAX_ITEMS, sortOperations, sortScene, type SortState } from "./logic";

const t = (en: string, fr: string): LocalizedText => ({ en, fr });

const messages: Record<string, LocalizedText> = {
  "sort.trivial": t("Zero or one value is already sorted.", "Zéro ou une valeur : c'est déjà trié."),
  "sort.swap": t("Swap {a} and {b}.", "On échange {a} et {b}."),

  "bubble.intro": t("Bubble sort: compare neighbours, swap if they are in the wrong order, repeat. {n} values.", "Tri à bulles : on compare les voisins, on échange s'ils sont dans le mauvais ordre, on recommence. {n} valeurs."),
  "bubble.predict": t("After the first pass, which value is guaranteed to sit at the far right?", "Après le premier passage, quelle valeur est sûre d'être tout à droite ?"),
  "bubble.predict.explain": t("The biggest value ({max}) wins every comparison, so it bubbles all the way to the end.", "La plus grande valeur ({max}) gagne chaque comparaison : elle remonte jusqu'au bout, comme une bulle."),
  "bubble.bigger": t("{a} > {b}: wrong order.", "{a} > {b} : mauvais ordre."),
  "bubble.fine": t("{a} ≤ {b}: already in order.", "{a} ≤ {b} : déjà dans l'ordre."),
  "bubble.pass": t("Pass {pass} done: {value} is in its final place.", "Passage {pass} terminé : {value} est à sa place définitive."),
  "bubble.early": t("Pass {pass} made no swap: everything is sorted, stop early. That is the O(n) best case.", "Le passage {pass} n'a fait aucun échange : tout est trié, on s'arrête. C'est le meilleur cas, O(n)."),
  "bubble.done": t("Sorted with {c} comparisons and {w} writes. Simple, but O(n²) on shuffled data.", "Trié avec {c} comparaisons et {w} écritures. Simple, mais O(n²) sur des données mélangées."),

  "insertion.intro": t("Insertion sort: the left part is always sorted. Take the next card and slide it into place. {n} values.", "Tri par insertion : la partie gauche est toujours triée. On prend la carte suivante et on la glisse à sa place. {n} valeurs."),
  "insertion.predict": t("How many single-slot shifts will insertion sort make on these values?", "Combien de décalages d'une case le tri par insertion va-t-il faire sur ces valeurs ?"),
  "insertion.predict.explain": t("Each shift fixes exactly one inversion (a pair in the wrong order). These values have {inv} inversions.", "Chaque décalage corrige exactement une inversion (une paire dans le mauvais ordre). Ces valeurs en ont {inv}."),
  "insertion.key": t("Take {value} (index {i}) and find its place on the left.", "On prend {value} (indice {i}) et on cherche sa place à gauche."),
  "insertion.bigger": t("{a} > {value}: {a} must move right.", "{a} > {value} : {a} doit glisser à droite."),
  "insertion.stop": t("{a} ≤ {value}: stop here.", "{a} ≤ {value} : on s'arrête ici."),
  "insertion.shift": t("Shift {a}: [{from}] → [{to}].", "On décale {a} : [{from}] → [{to}]."),
  "insertion.place": t("Drop {value} at [{i}] after {moved} shift(s).", "On pose {value} en [{i}] après {moved} décalage(s)."),
  "insertion.stay": t("{value} is already in place: one comparison, no move.", "{value} est déjà à sa place : une comparaison, aucun déplacement."),
  "insertion.done": t("Sorted with {c} comparisons and {w} writes. Nearly sorted input makes it almost free.", "Trié avec {c} comparaisons et {w} écritures. Sur des données presque triées, c'est presque gratuit."),

  "selection.intro": t("Selection sort: find the smallest remaining value, put it next in line. {n} values.", "Tri par sélection : on cherche la plus petite valeur restante et on la met à la suite. {n} valeurs."),
  "selection.predict": t("Which value is moved to index 0 first?", "Quelle valeur est placée en premier à l'indice 0 ?"),
  "selection.predict.explain": t("The first scan looks at everything and keeps the minimum: {min}.", "Le premier balayage regarde tout et garde le minimum : {min}."),
  "selection.start": t("Find the minimum from index {i}. Best so far: {value}.", "On cherche le minimum à partir de l'indice {i}. Meilleur pour l'instant : {value}."),
  "selection.newMin": t("{a} < {b}: new minimum.", "{a} < {b} : nouveau minimum."),
  "selection.notMin": t("{a} ≥ {b}: keep {b}.", "{a} ≥ {b} : on garde {b}."),
  "selection.swap": t("Swap {value} into [{i}] (it trades places with {other}).", "On place {value} en [{i}] (il échange sa place avec {other})."),
  "selection.inPlace": t("{value} is already at [{i}].", "{value} est déjà en [{i}]."),
  "selection.done": t("Sorted with {c} comparisons and {w} writes. Always n(n−1)/2 comparisons, even on sorted data, but very few writes.", "Trié avec {c} comparaisons et {w} écritures. Toujours n(n−1)/2 comparaisons, même sur des données triées, mais très peu d'écritures."),

  "merge.intro": t("Merge sort: split in halves until pieces have one value, then merge sorted pieces. {n} values.", "Tri fusion : on coupe en deux jusqu'à n'avoir que des morceaux d'une valeur, puis on fusionne les morceaux triés. {n} valeurs."),
  "merge.predict": t("With n = {n}, how many levels of halving until every piece holds a single value?", "Avec n = {n}, combien de niveaux de découpage avant que chaque morceau ne contienne qu'une valeur ?"),
  "merge.predict.explain": t("Each level halves the pieces: ⌈log₂ {n}⌉ = {levels}. Every level costs about n work, hence n log n.", "Chaque niveau coupe les morceaux en deux : ⌈log₂ {n}⌉ = {levels}. Chaque niveau coûte environ n, d'où n log n."),
  "merge.split": t("Split [{lo}..{hi}] into [{lo}..{mid}] and the rest.", "On coupe [{lo}..{hi}] en [{lo}..{mid}] et le reste."),
  "merge.copy": t("Copy [{lo}..{hi}] into the helper row: merge sort needs O(n) extra memory.", "On copie [{lo}..{hi}] dans la ligne d'aide : le tri fusion a besoin de O(n) mémoire en plus."),
  "merge.takeLeft": t("{a} ≤ {b}: take {a} from the left half.", "{a} ≤ {b} : on prend {a} dans la moitié gauche."),
  "merge.takeRight": t("{b} < {a}: take {b} from the right half.", "{b} < {a} : on prend {b} dans la moitié droite."),
  "merge.write": t("Write {value} back at [{k}].", "On réécrit {value} en [{k}]."),
  "merge.rest": t("One half is empty: copy {value} to [{k}] without comparing.", "Une moitié est vide : on recopie {value} en [{k}] sans comparer."),
  "merge.merged": t("[{lo}..{hi}] is sorted.", "[{lo}..{hi}] est trié."),
  "merge.done": t("Sorted with {c} comparisons and {w} writes. O(n log n) every time, whatever the input.", "Trié avec {c} comparaisons et {w} écritures. O(n log n) à chaque fois, quelles que soient les données."),

  "quick.intro": t("Quicksort: pick a pivot, put smaller values on its left and bigger on its right, then recurse on each side. {n} values.", "Tri rapide : on choisit un pivot, on met les plus petits à sa gauche et les plus grands à sa droite, puis on recommence de chaque côté. {n} valeurs."),
  "quick.predict": t("The first pivot is {pivot}. At which index will it end up?", "Le premier pivot est {pivot}. À quel indice va-t-il finir ?"),
  "quick.predict.explain": t("Exactly {index} values are smaller than {pivot}, so it lands at index {index}, its final place.", "Exactement {index} valeurs sont plus petites que {pivot} : il atterrit à l'indice {index}, sa place définitive."),
  "quick.pivot": t("Pivot = {pivot} (last of [{lo}..{hi}]).", "Pivot = {pivot} (le dernier de [{lo}..{hi}])."),
  "quick.small": t("{a} < {pivot}: goes to the small side.", "{a} < {pivot} : va du côté des petits."),
  "quick.big": t("{a} ≥ {pivot}: stays on the big side.", "{a} ≥ {pivot} : reste du côté des grands."),
  "quick.place": t("Pivot {pivot} lands at [{i}]: {left} smaller on its left, {right} bigger on its right.", "Le pivot {pivot} atterrit en [{i}] : {left} plus petits à gauche, {right} plus grands à droite."),
  "quick.done": t("Sorted with {c} comparisons and {w} writes. Good pivots split the work in halves: O(n log n).", "Trié avec {c} comparaisons et {w} écritures. De bons pivots coupent le travail en deux : O(n log n)."),
  "quick.doneBad": t("Sorted, but every pivot was the smallest or largest value: {c} comparisons, the O(n²) worst case. Sorted input + last-element pivot = trouble.", "Trié, mais chaque pivot était la plus petite ou la plus grande valeur : {c} comparaisons, le pire cas O(n²). Données triées + pivot en dernière position = problème."),

  "heap.intro": t("Heap sort: turn the array into a max-heap, then move the top to the end, again and again. {n} values.", "Tri par tas : on transforme le tableau en tas max, puis on envoie le sommet à la fin, encore et encore. {n} valeurs."),
  "heap.predict": t("Once the max-heap is built, which value sits at index 0?", "Une fois le tas max construit, quelle valeur se trouve à l'indice 0 ?"),
  "heap.predict.explain": t("In a max-heap the root is the largest value: {max}.", "Dans un tas max, la racine est la plus grande valeur : {max}."),
  "heap.child": t("Parent {p} < child {c}: sift down.", "Parent {p} < enfant {c} : on fait descendre."),
  "heap.ok": t("Parent {p} ≥ its children: heap order holds.", "Parent {p} ≥ ses enfants : l'ordre du tas est respecté."),
  "heap.built": t("Max-heap built: {max} is on top.", "Tas max construit : {max} est au sommet."),
  "heap.extract": t("Move the maximum {value} to [{end}], its final place. Repair the heap.", "On envoie le maximum {value} en [{end}], sa place définitive. On répare le tas."),
  "heap.done": t("Sorted with {c} comparisons and {w} writes. O(n log n) and no extra memory, but it jumps around (cache-unfriendly).", "Trié avec {c} comparaisons et {w} écritures. O(n log n) sans mémoire en plus, mais il saute partout (peu ami du cache)."),

  "shuffle.start": t("Shuffle {n} values.", "On mélange {n} valeurs."),
  "shuffle.done": t("Shuffled: {inv} pairs are now in the wrong order (inversions).", "Mélangé : {inv} paires sont maintenant dans le mauvais ordre (inversions)."),
  "reverse.swap": t("Swap {a} and {b}.", "On échange {a} et {b}."),
  "reverse.done": t("Reversed: {inv} inversions. Sorted input reversed is the worst case for many sorts.", "Inversé : {inv} inversions. Des données triées puis inversées sont le pire cas de beaucoup de tris."),
};

const code: Record<string, SnippetSource> = {
  bubble: {
    pseudo: `
      procedure BUBBLE_SORT(a)
        for pass ← 0 to n − 2 do                          @@pass
          swapped ← false
          for j ← 0 to n − 2 − pass do
            if a[j] > a[j + 1] then                       @@compare
              swap(a[j], a[j + 1]); swapped ← true        @@swap
          if not swapped then return                      @@early
                                                          @@done
    `,
    typescript: `
      function bubbleSort(a: number[]): void {
        for (let pass = 0; pass < a.length - 1; pass++) {  @@pass
          let swapped = false;
          for (let j = 0; j < a.length - 1 - pass; j++)
            if (a[j] > a[j + 1]) {                         @@compare
              [a[j], a[j + 1]] = [a[j + 1], a[j]]; swapped = true; @@swap
            }
          if (!swapped) return;                            @@early
        }
      }                                                    @@done
    `,
    python: `
      def bubble_sort(a):
          for p in range(len(a) - 1):                     @@pass
              swapped = False
              for j in range(len(a) - 1 - p):
                  if a[j] > a[j + 1]:                     @@compare
                      a[j], a[j + 1] = a[j + 1], a[j]; swapped = True @@swap
              if not swapped: return                      @@early
                                                          @@done
    `,
  },
  insertion: {
    pseudo: `
      procedure INSERTION_SORT(a)
        for i ← 1 to n − 1 do
          key ← a[i]; j ← i − 1                           @@key
          while j ≥ 0 and a[j] > key do                   @@compare
            a[j + 1] ← a[j]; j ← j − 1                    @@shift
          a[j + 1] ← key                                  @@place
                                                          @@done
    `,
    typescript: `
      function insertionSort(a: number[]): void {
        for (let i = 1; i < a.length; i++) {
          const key = a[i]; let j = i - 1;                 @@key
          while (j >= 0 && a[j] > key) {                   @@compare
            a[j + 1] = a[j]; j--;                          @@shift
          }
          a[j + 1] = key;                                  @@place
        }
      }                                                    @@done
    `,
    python: `
      def insertion_sort(a):
          for i in range(1, len(a)):
              key, j = a[i], i - 1                        @@key
              while j >= 0 and a[j] > key:                @@compare
                  a[j + 1] = a[j]; j -= 1                 @@shift
              a[j + 1] = key                              @@place
                                                          @@done
    `,
  },
  selection: {
    pseudo: `
      procedure SELECTION_SORT(a)
        for i ← 0 to n − 2 do
          min ← i                                         @@scan
          for j ← i + 1 to n − 1 do
            if a[j] < a[min] then min ← j                 @@compare
          swap(a[i], a[min])                              @@swap
                                                          @@done
    `,
    typescript: `
      function selectionSort(a: number[]): void {
        for (let i = 0; i < a.length - 1; i++) {
          let min = i;                                     @@scan
          for (let j = i + 1; j < a.length; j++)
            if (a[j] < a[min]) min = j;                    @@compare
          [a[i], a[min]] = [a[min], a[i]];                 @@swap
        }
      }                                                    @@done
    `,
    python: `
      def selection_sort(a):
          for i in range(len(a) - 1):
              m = i                                       @@scan
              for j in range(i + 1, len(a)):
                  if a[j] < a[m]: m = j                   @@compare
              a[i], a[m] = a[m], a[i]                     @@swap
                                                          @@done
    `,
  },
  merge: {
    pseudo: `
      procedure MERGE_SORT(a, lo, hi)
        if hi − lo ≤ 1 then return
        mid ← ⌊(lo + hi) / 2⌋                             @@split
        MERGE_SORT(a, lo, mid); MERGE_SORT(a, mid, hi)
        tmp ← copy of a[lo..hi)                           @@copy
        i ← lo; j ← mid; k ← lo
        while i < mid and j < hi do
          if tmp[i] ≤ tmp[j] then a[k] ← tmp[i++]         @@compare
          else a[k] ← tmp[j++]                            @@write
          k ← k + 1
        copy what is left of tmp into a                   @@rest
                                                          @@done
    `,
    typescript: `
      function mergeSort(a: number[], lo = 0, hi = a.length): void {
        if (hi - lo <= 1) return;
        const mid = (lo + hi) >> 1;                        @@split
        mergeSort(a, lo, mid); mergeSort(a, mid, hi);
        const tmp = a.slice(lo, hi);                       @@copy
        let i = 0, j = mid - lo, k = lo;
        while (i < mid - lo && j < hi - lo)
          a[k++] = tmp[i] <= tmp[j]                        @@compare
            ? tmp[i++] : tmp[j++];                         @@write
        while (i < mid - lo) a[k++] = tmp[i++];            @@rest
        while (j < hi - lo) a[k++] = tmp[j++];             @@rest
      }                                                    @@done
    `,
    python: `
      def merge_sort(a):
          if len(a) <= 1: return a
          mid = len(a) // 2                               @@split
          left, right = merge_sort(a[:mid]), merge_sort(a[mid:]) @@copy
          out, i, j = [], 0, 0
          while i < len(left) and j < len(right):
              if left[i] <= right[j]:                     @@compare
                  out.append(left[i]); i += 1             @@write
              else: out.append(right[j]); j += 1          @@write
          return out + left[i:] + right[j:]               @@rest
                                                          @@done
    `,
  },
  quick: {
    pseudo: `
      procedure QUICKSORT(a, lo, hi)
        if lo ≥ hi then return
        pivot ← a[hi]; i ← lo                             @@pivot
        for j ← lo to hi − 1 do
          if a[j] < pivot then                            @@compare
            swap(a[i], a[j]); i ← i + 1                   @@swap
        swap(a[i], a[hi])                                 @@place
        QUICKSORT(a, lo, i − 1); QUICKSORT(a, i + 1, hi)
                                                          @@done
    `,
    typescript: `
      function quickSort(a: number[], lo = 0, hi = a.length - 1): void {
        if (lo >= hi) return;
        const pivot = a[hi]; let i = lo;                   @@pivot
        for (let j = lo; j < hi; j++)
          if (a[j] < pivot) {                              @@compare
            [a[i], a[j]] = [a[j], a[i]]; i++;              @@swap
          }
        [a[i], a[hi]] = [a[hi], a[i]];                     @@place
        quickSort(a, lo, i - 1); quickSort(a, i + 1, hi);
      }                                                    @@done
    `,
    python: `
      def quick_sort(a, lo=0, hi=None):
          hi = len(a) - 1 if hi is None else hi
          if lo >= hi: return
          pivot, i = a[hi], lo                            @@pivot
          for j in range(lo, hi):
              if a[j] < pivot:                            @@compare
                  a[i], a[j] = a[j], a[i]; i += 1         @@swap
          a[i], a[hi] = a[hi], a[i]                       @@place
          quick_sort(a, lo, i - 1); quick_sort(a, i + 1, hi)
                                                          @@done
    `,
  },
  heapSort: {
    pseudo: `
      procedure HEAP_SORT(a)
        for i ← ⌊n/2⌋ − 1 downto 0 do SIFT_DOWN(a, i, n)  @@build
        for end ← n − 1 downto 1 do
          swap(a[0], a[end])                              @@extract
          SIFT_DOWN(a, 0, end)
                                                          @@done
      procedure SIFT_DOWN(a, i, size)
        largest ← biggest of a[i], a[2i+1], a[2i+2]       @@compare
        if largest ≠ i then
          swap(a[i], a[largest]); SIFT_DOWN(a, largest, size) @@swap
    `,
    typescript: `
      function heapSort(a: number[]): void {
        const n = a.length;
        for (let i = (n >> 1) - 1; i >= 0; i--) sift(a, i, n); @@build
        for (let end = n - 1; end > 0; end--) {
          [a[0], a[end]] = [a[end], a[0]];                 @@extract
          sift(a, 0, end);
        }
      }                                                    @@done
      function sift(a: number[], i: number, size: number): void {
        const l = 2 * i + 1, r = l + 1; let big = i;
        if (l < size && a[l] > a[big]) big = l;            @@compare
        if (r < size && a[r] > a[big]) big = r;            @@compare
        if (big !== i) { [a[i], a[big]] = [a[big], a[i]]; sift(a, big, size); } @@swap
      }
    `,
    python: `
      def heap_sort(a):
          n = len(a)
          for i in range(n // 2 - 1, -1, -1): sift(a, i, n) @@build
          for end in range(n - 1, 0, -1):
              a[0], a[end] = a[end], a[0]                 @@extract
              sift(a, 0, end)
                                                          @@done
      def sift(a, i, size):
          l, r, big = 2 * i + 1, 2 * i + 2, i
          if l < size and a[l] > a[big]: big = l          @@compare
          if r < size and a[r] > a[big]: big = r          @@compare
          if big != i:
              a[i], a[big] = a[big], a[i]; sift(a, big, size) @@swap
    `,
  },
  shuffle: {
    pseudo: `
      procedure SHUFFLE(a)   // Fisher–Yates
        for i ← n − 1 downto 1 do
          j ← random integer in [0, i]
          swap(a[i], a[j])                                @@swap
    `,
    typescript: `
      function shuffle(a: number[]): void {
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];                     @@swap
        }
      }
    `,
    python: `
      def shuffle(a):
          for i in range(len(a) - 1, 0, -1):
              j = random.randint(0, i)
              a[i], a[j] = a[j], a[i]                     @@swap
    `,
  },
  reverse: {
    pseudo: `
      procedure REVERSE(a)
        i ← 0; j ← n − 1
        while i < j do
          swap(a[i], a[j]); i ← i + 1; j ← j − 1          @@swap
                                                          @@done
    `,
    typescript: `
      function reverse(a: number[]): void {
        for (let i = 0, j = a.length - 1; i < j; i++, j--)
          [a[i], a[j]] = [a[j], a[i]];                     @@swap
      }                                                    @@done
    `,
    python: `
      def reverse(a):
          i, j = 0, len(a) - 1
          while i < j:
              a[i], a[j] = a[j], a[i]; i += 1; j -= 1     @@swap
                                                          @@done
    `,
  },
};

const values = (s: SortState) => s.items.map((i) => i.value);
const isSorted = (s: SortState) => values(s).every((x, i, a) => i === 0 || a[i - 1]! <= x);

const challenges: Challenge<SortState>[] = [
  {
    id: "sort-first",
    level: 1,
    title: t("First sort", "Premier tri"),
    goal: t("Sort the bars with bubble sort and watch the biggest values bubble to the right.", "Triez les barres avec le tri à bulles et regardez les plus grandes valeurs remonter à droite."),
    hint: t("Press Bubble sort, then play.", "Appuyez sur Tri à bulles, puis lancez la lecture."),
    demo: [{ op: "bubble", arg: null }],
    check: ({ history, state }) => isSorted(state) && history.some((h) => h.op === "bubble"),
  },
  {
    id: "sort-two-ways",
    level: 1,
    title: t("Two ways to sort", "Deux façons de trier"),
    goal: t("Sort with selection sort, shuffle, then sort again with merge sort.", "Triez avec le tri par sélection, mélangez, puis triez à nouveau avec le tri fusion."),
    hint: t("Selection sort → Shuffle → Merge sort.", "Tri par sélection → Mélanger → Tri fusion."),
    demo: [
      { op: "selection", arg: null },
      { op: "shuffle", arg: null },
      { op: "merge", arg: null },
    ],
    check: ({ history }) => {
      const sel = history.findIndex((h) => h.op === "selection");
      const shuf = history.findIndex((h, i) => i > sel && h.op === "shuffle");
      return sel >= 0 && shuf > sel && history.some((h, i) => i > shuf && h.op === "merge");
    },
  },
  {
    id: "sort-predict",
    level: 2,
    title: t("See it coming", "Le voir venir"),
    goal: t("Correctly predict 2 answers (turn on Predict mode).", "Prédisez correctement 2 réponses (activez le mode Prédiction)."),
    hint: t("Count inversions: pairs where a bigger value comes first.", "Comptez les inversions : les paires où une valeur plus grande vient avant."),
    check: ({ predicted }) => predicted >= 2,
  },
  {
    id: "sort-best-case",
    level: 2,
    title: t("The best case", "Le meilleur cas"),
    goal: t("Make insertion sort finish 6 values with n − 1 comparisons and zero writes.", "Faites finir le tri par insertion sur 6 valeurs avec n − 1 comparaisons et zéro écriture."),
    hint: t("What input needs no shift at all?", "Quelles données ne demandent aucun décalage ?"),
    setup: [42, 8, 77, 15, 63, 30],
    check: ({ state }) => state.last?.op === "insertion" && state.last.n >= 6 && state.last.comparisons === state.last.n - 1 && state.last.writes === 0,
  },
  {
    id: "sort-quick-trap",
    level: 3,
    title: t("Quicksort's trap", "Le piège du tri rapide"),
    goal: t("Make quicksort hit its O(n²) worst case: every pivot ends at an edge.", "Faites tomber le tri rapide dans son pire cas O(n²) : chaque pivot finit au bord."),
    hint: t("The pivot is the last value. What if it is always the biggest?", "Le pivot est la dernière valeur. Et s'il était toujours le plus grand ?"),
    setup: [42, 8, 77, 15, 63, 30, 91, 54],
    check: ({ history }) => history.some((h) => h.op === "quick" && h.outcome === "lopsided" && h.n >= 6),
  },
  {
    id: "sort-cheap",
    level: 3,
    title: t("Sort it cheap", "Trier pas cher"),
    goal: t("These 10 values are in reverse order. Sort them with fewer than 30 comparisons.", "Ces 10 valeurs sont en ordre inverse. Triez-les avec moins de 30 comparaisons."),
    hint: t("O(n²) sorts need 45 comparisons here. Which sort splits the work in halves?", "Les tris en O(n²) ont besoin de 45 comparaisons ici. Quel tri coupe le travail en deux ?"),
    setup: [95, 86, 74, 63, 51, 47, 38, 22, 14, 6],
    check: ({ state }) => state.last !== null && state.last.n >= 10 && state.last.comparisons < 30,
  },
];

export const sorting = defineStructure<SortState>({
  meta: {
    slug: "sorting",
    order: 12,
    name: t("Sorting algorithms", "Algorithmes de tri"),
    tagline: t("Six ways to sort the same bars, and what each one really costs.", "Six façons de trier les mêmes barres, et ce que chacune coûte vraiment."),
    category: "algorithm",
    difficulty: 2,
    icon: "ChartColumnIncreasing",
  },
  limits: { maxSize: MAX_ITEMS, valueMin: 1, valueMax: 99 },
  defaultSeed: [29, 10, 14, 37, 13, 5, 33, 20],
  create: createSort,
  size: (s) => s.items.length,
  render: (s) => sortScene(s.items),
  operations: sortOperations,
  messages,
  terms: {
    j: { engineer: t("j", "j"), analogy: t("hand", "main") },
    i: { engineer: t("i", "i"), analogy: t("boss", "chef") },
    key: { engineer: t("key", "clé"), analogy: t("card", "carte") },
    min: { engineer: t("min", "min"), analogy: t("shortest", "plus petit") },
    pivot: { engineer: t("pivot", "pivot"), analogy: t("referee", "arbitre") },
  },
  analogy: {
    emoji: "🃏",
    glyph: "🃏",
    title: t("Sorting a hand of cards", "Trier une main de cartes"),
    story: t(
      "Everyone sorts cards differently. Some slide each new card into place (insertion), some pick the smallest each time (selection), some split the deck with a friend and merge the halves (merge sort). Same cards, very different amounts of work.",
      "Chacun trie ses cartes à sa façon. Certains glissent chaque nouvelle carte à sa place (insertion), d'autres prennent la plus petite à chaque fois (sélection), d'autres coupent le paquet avec un ami et fusionnent les moitiés (fusion). Mêmes cartes, quantités de travail très différentes.",
    ),
  },
  lesson: {
    summary: t(
      "Sorting puts values in order. Simple sorts compare neighbours and cost O(n²); divide-and-conquer sorts split the work and reach O(n log n), the best any comparison sort can do.",
      "Trier, c'est ranger les valeurs dans l'ordre. Les tris simples comparent des voisins et coûtent O(n²) ; les tris « diviser pour régner » partagent le travail et atteignent O(n log n), le mieux possible pour un tri par comparaisons.",
    ),
    keyIdeas: [
      t("An inversion is a pair in the wrong order. Insertion sort does exactly one shift per inversion.", "Une inversion est une paire dans le mauvais ordre. Le tri par insertion fait exactement un décalage par inversion."),
      t("Merge sort is always O(n log n) but needs O(n) extra memory; heap sort needs none.", "Le tri fusion est toujours O(n log n) mais demande O(n) mémoire en plus ; le tri par tas n'en demande pas."),
      t("Quicksort is usually the fastest in practice, but a bad pivot makes it O(n²).", "Le tri rapide est souvent le plus rapide en pratique, mais un mauvais pivot le rend O(n²)."),
      t("The input matters: nearly sorted data makes insertion sort almost free.", "Les données comptent : des données presque triées rendent le tri par insertion presque gratuit."),
    ],
    pitfalls: [
      t("Picking the last element as pivot on sorted data gives quicksort its worst case.", "Prendre le dernier élément comme pivot sur des données triées donne au tri rapide son pire cas."),
      t("Selection sort never gets faster on sorted input: it always scans everything.", "Le tri par sélection n'accélère jamais sur des données triées : il parcourt toujours tout."),
    ],
    realWorld: [
      t("Python and Java sort objects with Timsort (merge + insertion)", "Python et Java trient les objets avec Timsort (fusion + insertion)"),
      t("C++ std::sort uses introsort (quick + heap + insertion)", "std::sort en C++ utilise l'introsort (rapide + tas + insertion)"),
      t("Databases sort with external merge sort", "Les bases de données trient avec un tri fusion externe"),
    ],
  },
  code,
  guide,
  quiz,
  exercises,
  challenges,
});
