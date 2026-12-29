// Array stack. Each method mirrors the C function shown in the panel.
class Stack{
  constructor(cap){this.cap=cap;this.a=Array(cap).fill(null);this.top=-1}
  isEmpty(){return this.top===-1}
  isFull(){return this.top===this.cap-1}
  push(x){if(this.isFull())return false;this.a[++this.top]=x;return true}
  pop(){if(this.isEmpty())return null;const x=this.a[this.top];this.a[this.top--]=null;return x}
  peek(){return this.isEmpty()?null:this.a[this.top]}
  items(){return this.a.slice(0,this.top+1)}
}
const C_CODE={
 push:'void push(int x) {\n  if (top == MAX - 1) {\n    printf("Overflow"); return;\n  }\n  stack[++top] = x;\n}',
 pop:'int pop(void) {\n  if (top == -1) {\n    printf("Underflow"); return -1;\n  }\n  return stack[top--];\n}',
 peek:'int peek(void) {\n  if (top == -1) return -1;\n  return stack[top];\n}',
 isEmpty:'int isEmpty(void) {\n  return top == -1;\n}',
 isFull:'int isFull(void) {\n  return top == MAX - 1;\n}'};
