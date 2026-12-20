import { TextDecoder, TextEncoder } from "node:util";
import "@testing-library/jest-dom";

// React Router expects the Web Encoding API, which jsdom may not expose.
Object.defineProperty(globalThis, "TextEncoder", {
  configurable: true,
  writable: true,
  value: TextEncoder,
});

Object.defineProperty(globalThis, "TextDecoder", {
  configurable: true,
  writable: true,
  value: TextDecoder,
});
