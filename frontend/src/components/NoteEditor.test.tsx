import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NoteEditor, editorHtmlToMarkdown, markdownToEditorHtml } from "./NoteEditor";

describe("NotesMesh rich-text editor", () => {
  beforeEach(() => {
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      value: jest.fn(() => true),
    });
  });

  it("renders saved Markdown as formatted editable HTML", () => {
    const html = markdownToEditorHtml("**Bold** and *italic*\n\n- first\n- second\n\n1. one\n2. two");
    expect(html).toContain("<strong>Bold</strong>");
    expect(html).toContain("<em>italic</em>");
    expect(html).toContain("<ul>");
    expect(html).toContain("<ol>");
  });

  it("serializes rich text and lists back to Markdown", () => {
    const markdown = editorHtmlToMarkdown(
      "<p><strong>Bold</strong> and <em>italic</em></p><ul><li><p>first</p></li><li><p>second</p></li></ul><ol><li><p>one</p></li><li><p>two</p></li></ol>",
    );
    expect(markdown).toContain("**Bold** and *italic*");
    expect(markdown).toContain("- first\n- second");
    expect(markdown).toContain("1. one\n2. two");
  });

  it("runs Ctrl+B and Ctrl+I formatting shortcuts", () => {
    render(<NoteEditor note={null} onClose={jest.fn()} onSave={jest.fn()} />);
    const editor = screen.getByRole("textbox", { name: "Note content" });
    fireEvent.keyDown(editor, { key: "b", ctrlKey: true });
    fireEvent.keyDown(editor, { key: "i", ctrlKey: true });
    expect(document.execCommand).toHaveBeenNthCalledWith(1, "bold", false, undefined);
    expect(document.execCommand).toHaveBeenNthCalledWith(2, "italic", false, undefined);
  });

  it("supports Ctrl+Shift+8 and Ctrl+Shift+7 list shortcuts", () => {
    render(<NoteEditor note={null} onClose={jest.fn()} onSave={jest.fn()} />);
    const editor = screen.getByRole("textbox", { name: "Note content" });
    fireEvent.keyDown(editor, { key: "*", code: "Digit8", ctrlKey: true, shiftKey: true });
    fireEvent.keyDown(editor, { key: "&", code: "Digit7", ctrlKey: true, shiftKey: true });
    expect(document.execCommand).toHaveBeenNthCalledWith(1, "insertUnorderedList", false, undefined);
    expect(document.execCommand).toHaveBeenNthCalledWith(2, "insertOrderedList", false, undefined);
  });

  it("saves formatted content as Markdown, not HTML", async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(<NoteEditor note={null} onClose={jest.fn()} onSave={onSave} />);
    fireEvent.change(screen.getByLabelText("Note title"), { target: { value: "Demo note" } });
    const editor = screen.getByRole("textbox", { name: "Note content" });
    editor.innerHTML = "<p><strong>Bold text</strong></p><ul><li><p>First item</p></li><li><p>Second item</p></li></ul>";
    fireEvent.input(editor);
    fireEvent.click(screen.getByRole("button", { name: /Save note/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0][0];
    expect(saved.content).toContain("**Bold text**");
    expect(saved.content).toContain("- First item\n- Second item");
    expect(saved.content).not.toContain("<strong>");
  });
});
