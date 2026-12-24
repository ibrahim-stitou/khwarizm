import type { LocalizedText } from "@/engine/types";
import type { RunLang } from "./types";

/** The same small program in every language: switching tabs compares them side by side. */
export interface Sample {
  readonly id: string;
  readonly title: LocalizedText;
  readonly code: Record<RunLang, string>;
  /** Printed by every version (checked by the tests). */
  readonly out: string;
  readonly stdin?: string;
}

export const SAMPLES: readonly Sample[] = [
  {
    id: "stack",
    title: { en: "Stack", fr: "Pile" },
    out: "True\nFalse\n",
    code: {
      python: `# Are the brackets balanced? The last one opened closes first: a stack.
def balanced(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in text:
        if c in "([{":
            stack.append(c)
        elif c in pairs:
            if not stack or stack.pop() != pairs[c]:
                return False
    return not stack

print(balanced("{[()]}"))
print(balanced("(]"))
`,
      javascript: `// Are the brackets balanced? The last one opened closes first: a stack.
function balanced(text) {
  const pairs = { ")": "(", "]": "[", "}": "{" };
  const stack = [];
  for (const c of text) {
    if ("([{".includes(c)) stack.push(c);
    else if (c in pairs && stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0;
}

console.log(balanced("{[()]}") ? "True" : "False");
console.log(balanced("(]") ? "True" : "False");
`,
      typescript: `// Are the brackets balanced? The last one opened closes first: a stack.
class Stack<T> {
  private items: T[] = [];
  push(item: T): void {
    this.items.push(item);
  }
  pop(): T | undefined {
    return this.items.pop();
  }
  get empty(): boolean {
    return this.items.length === 0;
  }
}

function balanced(text: string): boolean {
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  const stack = new Stack<string>();
  for (const c of text) {
    if ("([{".includes(c)) stack.push(c);
    else if (c in pairs && stack.pop() !== pairs[c]) return false;
  }
  return stack.empty;
}

console.log(balanced("{[()]}") ? "True" : "False");
console.log(balanced("(]") ? "True" : "False");
`,
      cpp: `// Are the brackets balanced? The last one opened closes first: a stack.
#include <iostream>
#include <stack>
#include <string>

bool balanced(const std::string& text) {
    std::stack<char> open;
    for (char c : text) {
        if (c == '(' || c == '[' || c == '{') {
            open.push(c);
        } else if (c == ')' || c == ']' || c == '}') {
            char want = c == ')' ? '(' : c == ']' ? '[' : '{';
            if (open.empty() || open.top() != want) return false;
            open.pop();
        }
    }
    return open.empty();
}

int main() {
    std::cout << (balanced("{[()]}") ? "True" : "False") << "\\n";
    std::cout << (balanced("(]") ? "True" : "False") << "\\n";
}
`,
    },
  },
  {
    id: "linked-list",
    title: { en: "Linked list", fr: "Liste chaînée" },
    out: "1 -> 2 -> 3\n3 -> 2 -> 1\n",
    code: {
      python: `# Reverse a linked list by turning each arrow around.
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

def show(head):
    parts = []
    while head:
        parts.append(str(head.value))
        head = head.next
    print(" -> ".join(parts))

def reverse(head):
    previous = None
    while head:
        # Three moves at once: turn the arrow, then step forward.
        head.next, previous, head = previous, head, head.next
    return previous

numbers = Node(1, Node(2, Node(3)))
show(numbers)
show(reverse(numbers))
`,
      javascript: `// Reverse a linked list by turning each arrow around.
class Node {
  constructor(value, next = null) {
    this.value = value;
    this.next = next;
  }
}

function show(head) {
  const parts = [];
  for (let n = head; n; n = n.next) parts.push(n.value);
  console.log(parts.join(" -> "));
}

function reverse(head) {
  let previous = null;
  while (head) {
    const next = head.next; // remember where to go
    head.next = previous; // turn the arrow
    previous = head;
    head = next;
  }
  return previous;
}

const numbers = new Node(1, new Node(2, new Node(3)));
show(numbers);
show(reverse(numbers));
`,
      typescript: `// Reverse a linked list by turning each arrow around.
interface ListNode<T> {
  value: T;
  next: ListNode<T> | null;
}

function show<T>(head: ListNode<T> | null): void {
  const parts: T[] = [];
  for (let n = head; n; n = n.next) parts.push(n.value);
  console.log(parts.join(" -> "));
}

function reverse<T>(head: ListNode<T> | null): ListNode<T> | null {
  let previous: ListNode<T> | null = null;
  while (head) {
    const next = head.next; // remember where to go
    head.next = previous; // turn the arrow
    previous = head;
    head = next;
  }
  return previous;
}

const numbers: ListNode<number> = { value: 1, next: { value: 2, next: { value: 3, next: null } } };
show(numbers);
show(reverse(numbers));
`,
      cpp: `// Reverse a linked list by turning each arrow around.
#include <iostream>

struct Node {
    int value;
    Node* next;
};

void show(const Node* head) {
    for (; head; head = head->next)
        std::cout << head->value << (head->next ? " -> " : "\\n");
}

Node* reverse(Node* head) {
    Node* previous = nullptr;
    while (head) {
        Node* next = head->next;  // remember where to go
        head->next = previous;    // turn the arrow
        previous = head;
        head = next;
    }
    return previous;
}

int main() {
    Node c{3, nullptr}, b{2, &c}, a{1, &b};
    show(&a);
    show(reverse(&a));
}
`,
    },
  },
  {
    id: "count",
    title: { en: "Hash table", fr: "Table de hachage" },
    out: "tree 3\nheap 2\ngraph 1\n",
    stdin: "tree heap tree graph heap tree\n",
    code: {
      python: `# Count the words typed in the input box below, most frequent first.
words = input().split()

count = {}
for word in words:
    count[word] = count.get(word, 0) + 1

for word, n in sorted(count.items(), key=lambda pair: -pair[1]):
    print(word, n)
`,
      javascript: `// Count the words typed in the input box below, most frequent first.
const words = prompt().split(" "); // prompt() reads one line

const count = new Map();
for (const word of words) count.set(word, (count.get(word) ?? 0) + 1);

for (const [word, n] of [...count].sort((a, b) => b[1] - a[1])) {
  console.log(word, n);
}
`,
      typescript: `// Count the words typed in the input box below, most frequent first.
const words: string[] = (prompt() ?? "").split(" "); // prompt() reads one line

const count = new Map<string, number>();
for (const word of words) count.set(word, (count.get(word) ?? 0) + 1);

for (const [word, n] of [...count].sort((a, b) => b[1] - a[1])) {
  console.log(word, n);
}
`,
      cpp: `// Count the words typed in the input box below, most frequent first.
#include <algorithm>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

int main() {
    std::unordered_map<std::string, int> count;
    std::string word;
    while (std::cin >> word) count[word]++;

    std::vector<std::pair<std::string, int>> sorted(count.begin(), count.end());
    std::sort(sorted.begin(), sorted.end(), [](auto& a, auto& b) { return a.second > b.second; });
    for (auto& [w, n] : sorted) std::cout << w << " " << n << "\\n";
}
`,
    },
  },
  {
    id: "bfs",
    title: { en: "Graph: BFS", fr: "Graphe : BFS" },
    out: "A 0\nB 1\nC 1\nD 2\nE 3\n",
    code: {
      python: `# Shortest number of steps from A to every node: BFS with a queue.
from collections import deque

graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["E"], "E": []}

def distances(start):
    dist = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for neighbour in graph[node]:
            if neighbour not in dist:
                dist[neighbour] = dist[node] + 1
                queue.append(neighbour)
    return dist

for node, steps in distances("A").items():
    print(node, steps)
`,
      javascript: `// Shortest number of steps from A to every node: BFS with a queue.
const graph = { A: ["B", "C"], B: ["D"], C: ["D"], D: ["E"], E: [] };

function distances(start) {
  const dist = new Map([[start, 0]]);
  const queue = [start];
  for (const node of queue) { // the array grows while we read it
    for (const neighbour of graph[node]) {
      if (!dist.has(neighbour)) {
        dist.set(neighbour, dist.get(node) + 1);
        queue.push(neighbour);
      }
    }
  }
  return dist;
}

for (const [node, steps] of distances("A")) console.log(node, steps);
`,
      typescript: `// Shortest number of steps from A to every node: BFS with a queue.
type Graph = Record<string, string[]>;
const graph: Graph = { A: ["B", "C"], B: ["D"], C: ["D"], D: ["E"], E: [] };

function distances(start: string): Map<string, number> {
  const dist = new Map<string, number>([[start, 0]]);
  const queue: string[] = [start];
  for (const node of queue) { // the array grows while we read it
    for (const neighbour of graph[node]!) {
      if (!dist.has(neighbour)) {
        dist.set(neighbour, dist.get(node)! + 1);
        queue.push(neighbour);
      }
    }
  }
  return dist;
}

for (const [node, steps] of distances("A")) console.log(node, steps);
`,
      cpp: `// Shortest number of steps from A to every node: BFS with a queue.
#include <iostream>
#include <map>
#include <queue>
#include <vector>

int main() {
    std::map<char, std::vector<char>> graph{
        {'A', {'B', 'C'}}, {'B', {'D'}}, {'C', {'D'}}, {'D', {'E'}}, {'E', {}}};

    std::map<char, int> dist{{'A', 0}};
    std::queue<char> queue;
    queue.push('A');
    while (!queue.empty()) {
        char node = queue.front();
        queue.pop();
        for (char neighbour : graph[node]) {
            if (!dist.count(neighbour)) {
                dist[neighbour] = dist[node] + 1;
                queue.push(neighbour);
            }
        }
    }
    for (auto [node, steps] : dist) std::cout << node << " " << steps << "\\n";
}
`,
    },
  },
  {
    id: "sort",
    title: { en: "Merge sort", fr: "Tri fusion" },
    out: "1 2 3 5 8 9\n",
    code: {
      python: `# Merge sort: split in two, sort each half, merge. Always O(n log n).
def merge_sort(a):
    if len(a) < 2:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    return out + left[i:] + right[j:]

print(*merge_sort([5, 2, 9, 1, 8, 3]))
`,
      javascript: `// Merge sort: split in two, sort each half, merge. Always O(n log n).
function mergeSort(a) {
  if (a.length < 2) return a;
  const mid = a.length >> 1;
  const left = mergeSort(a.slice(0, mid));
  const right = mergeSort(a.slice(mid));
  const out = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  }
  return [...out, ...left.slice(i), ...right.slice(j)];
}

console.log(...mergeSort([5, 2, 9, 1, 8, 3]));
`,
      typescript: `// Merge sort: split in two, sort each half, merge. Always O(n log n).
function mergeSort(a: number[]): number[] {
  if (a.length < 2) return a;
  const mid = a.length >> 1;
  const left = mergeSort(a.slice(0, mid));
  const right = mergeSort(a.slice(mid));
  const out: number[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    out.push(left[i]! <= right[j]! ? left[i++]! : right[j++]!);
  }
  return [...out, ...left.slice(i), ...right.slice(j)];
}

console.log(...mergeSort([5, 2, 9, 1, 8, 3]));
`,
      cpp: `// Merge sort: split in two, sort each half, merge. Always O(n log n).
#include <iostream>
#include <vector>

std::vector<int> mergeSort(const std::vector<int>& a) {
    if (a.size() < 2) return a;
    auto mid = a.begin() + a.size() / 2;
    auto left = mergeSort({a.begin(), mid});
    auto right = mergeSort({mid, a.end()});
    std::vector<int> out;
    size_t i = 0, j = 0;
    while (i < left.size() || j < right.size()) {
        bool takeLeft = j == right.size() || (i < left.size() && left[i] <= right[j]);
        out.push_back(takeLeft ? left[i++] : right[j++]);
    }
    return out;
}

int main() {
    const char* gap = "";
    for (int x : mergeSort({5, 2, 9, 1, 8, 3})) {
        std::cout << gap << x;
        gap = " ";
    }
    std::cout << "\\n";
}
`,
    },
  },
];
