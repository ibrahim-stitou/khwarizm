import type { SnippetSource } from "@/engine/types";

// Trailing `@@anchor` marks the lines that light up when a step with that anchor plays.
export const stackCode: Record<string, SnippetSource> = {
  push: {
    pseudo: `
      procedure PUSH(stack, value)
        if stack.size = stack.capacity then          @@check
          bigger ← allocate(2 × stack.capacity)      @@grow
          for i ← 0 to stack.size − 1 do
            bigger[i] ← stack.data[i]                @@copy
          free(stack.data); stack.data ← bigger      @@free
        stack.data[stack.size] ← value               @@write
        stack.size ← stack.size + 1                  @@inc
    `,
    typescript: `
      push(value: number): void {
        if (this.size === this.data.length) {        @@check
          const bigger = new Array(this.data.length * 2); @@grow
          for (let i = 0; i < this.size; i++)
            bigger[i] = this.data[i];                @@copy
          this.data = bigger; // old one is GC'd     @@free
        }
        this.data[this.size] = value;                @@write
        this.size++;                                 @@inc
      }
    `,
    python: `
      def push(self, value):
          if self.size == len(self.data):            @@check
              bigger = [None] * (2 * len(self.data)) @@grow
              for i in range(self.size):
                  bigger[i] = self.data[i]           @@copy
              self.data = bigger                     @@free
          self.data[self.size] = value               @@write
          self.size += 1                             @@inc
    `,
    java: `
      void push(int value) {
          if (size == data.length) {                 @@check
              int[] bigger = new int[data.length * 2]; @@grow
              for (int i = 0; i < size; i++)
                  bigger[i] = data[i];               @@copy
              data = bigger;                         @@free
          }
          data[size] = value;                        @@write
          size++;                                    @@inc
      }
    `,
  },
  pop: {
    pseudo: `
      function POP(stack)
        if stack.size = 0 then error "underflow"     @@empty
        value ← stack.data[stack.size − 1]           @@read
        stack.size ← stack.size − 1                  @@dec
        return value                                 @@ret
    `,
    typescript: `
      pop(): number {
        if (this.size === 0) throw new Error("underflow"); @@empty
        const value = this.data[this.size - 1];      @@read
        this.size--;                                 @@dec
        return value;                                @@ret
      }
    `,
    python: `
      def pop(self):
          if self.size == 0: raise IndexError("underflow") @@empty
          value = self.data[self.size - 1]           @@read
          self.size -= 1                             @@dec
          return value                               @@ret
    `,
    java: `
      int pop() {
          if (size == 0) throw new RuntimeException("underflow"); @@empty
          int value = data[size - 1];                @@read
          size--;                                    @@dec
          return value;                              @@ret
      }
    `,
  },
  peek: {
    pseudo: `
      function PEEK(stack)
        if stack.size = 0 then error "empty"         @@empty
        return stack.data[stack.size − 1]            @@read
    `,
    typescript: `
      peek(): number {
        if (this.size === 0) throw new Error("empty"); @@empty
        return this.data[this.size - 1];             @@read
      }
    `,
    python: `
      def peek(self):
          if self.size == 0: raise IndexError("empty") @@empty
          return self.data[self.size - 1]            @@read
    `,
    java: `
      int peek() {
          if (size == 0) throw new RuntimeException("empty"); @@empty
          return data[size - 1];                     @@read
      }
    `,
  },
};
