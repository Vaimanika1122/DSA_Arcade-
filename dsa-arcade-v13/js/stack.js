// Genuine array-based Stack class matching backend/dsa/stack.c.
// Game logic must only call push, pop, peek, isEmpty, isFull, and size.
// Rendering may read a frozen shallow copy via items().
class Stack {
  #items;
  #capacity;

  constructor(capacity = 4) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error('Stack capacity must be a positive integer.');
    }
    this.#capacity = capacity;
    this.#items = [];
  }

  isEmpty() {
    return this.#items.length === 0;
  }

  isFull() {
    return this.#items.length >= this.#capacity;
  }

  size() {
    return this.#items.length;
  }

  capacity() {
    return this.#capacity;
  }

  push(value) {
    if (this.isFull()) return false;
    this.#items.push(value);
    return true;
  }

  pop() {
    if (this.isEmpty()) return null;
    return this.#items.pop();
  }

  peek() {
    if (this.isEmpty()) return null;
    return this.#items[this.#items.length - 1];
  }

  clear() {
    this.#items.length = 0;
  }

  // Read-only copy for rendering only (cannot mutate internal Stack)
  items() {
    return Object.freeze(this.#items.slice());
  }
}

// These snippets match backend/dsa/stack.c and backend/games/stack_game.c directly.
const C_CODE = {
  push:
    'int push(Stack *s, int value) {\n' +
    '    if (isFull(s)) return STACK_ERR_OVERFLOW;\n' +
    '    s->blocks[++s->top] = value;\n' +
    '    return STACK_OK;\n' +
    '}',
  pop:
    'int pop(Stack *s, int *out_value) {\n' +
    '    if (isEmpty(s)) return STACK_ERR_UNDERFLOW;\n' +
    '    *out_value = s->blocks[s->top];\n' +
    '    s->blocks[s->top--] = 0;\n' +
    '    return STACK_OK;\n' +
    '}',
  peek:
    'int peek(const Stack *s, int *out_value) {\n' +
    '    if (isEmpty(s)) return STACK_ERR_UNDERFLOW;\n' +
    '    *out_value = s->blocks[s->top];\n' +
    '    return STACK_OK;\n' +
    '}',
  move:
    'if (isEmpty(src)) return EMPTY_SOURCE;\n' +
    'if (stack_size(dst) >= TUBE_CAP) return TUBE_FULL;\n' +
    'peek(src, &top_src);\n' +
    'if (!isEmpty(dst)) {\n' +
    '    peek(dst, &top_dst);\n' +
    '    if (top_dst != top_src) return COLOR_MISMATCH;\n' +
    '}\n' +
    'pop(src, &ball);\n' +
    'push(dst, ball);',
  undo:
    'Move m = undo_stack[undo_top--];\n' +
    'pop(&tubes[m.to], &ball);\n' +
    'push(&tubes[m.from], ball);',
  isEmpty:
    'bool isEmpty(const Stack *s) {\n' +
    '    return s->top == -1;\n' +
    '}',
  isFull:
    'bool isFull(const Stack *s) {\n' +
    '    return s->top >= MAX - 1;\n' +
    '}'
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Stack, C_CODE };
}
