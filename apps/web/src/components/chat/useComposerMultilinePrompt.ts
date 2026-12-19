import { useRef, useState } from "react";
import { observeResize } from "../../lib/observeResize";

function measureComposerMultilinePrompt(
  body: HTMLElement,
  inlineInset: { current: number } | null,
): boolean | null {
  const editor = body.querySelector<HTMLElement>('[data-testid="composer-editor"]');
  if (!editor || editor.clientWidth === 0) return null;

  const bodyStyle = getComputedStyle(body);
  const editorWidth =
    body.clientWidth -
    Number.parseFloat(bodyStyle.paddingLeft) -
    Number.parseFloat(bodyStyle.paddingRight);
  const lineHeight = Number.parseFloat(getComputedStyle(editor).lineHeight);
  const range = document.createRange();
  // A paragraph box fills the editor even when it contains only one word.
  range.selectNodeContents(editor.childElementCount === 1 ? editor.firstElementChild! : editor);
  const bounds = range.getBoundingClientRect();

  // Keep the inline text budget after the controls move below the editor. Otherwise a
  // prompt that fits only at full width would switch layouts on every resize.
  if (!inlineInset) return bounds.height > lineHeight + 1 || bounds.width > editorWidth + 1;
  const surface = body.parentElement;
  if (surface && getComputedStyle(surface).display === "flex") {
    inlineInset.current = surface.clientWidth - editorWidth;
  }
  const availableWidth = surface
    ? Math.min(editorWidth, surface.clientWidth - inlineInset.current)
    : editorWidth;
  return bounds.height > lineHeight + 1 || bounds.width > availableWidth;
}

/** Whether the prompt wraps, and the ref callback that measures it on the composer body. */
export function useComposerMultilinePrompt(
  isMobile: boolean,
): readonly [boolean, (body: HTMLElement | null) => (() => void) | undefined] {
  const [isMultiline, setIsMultiline] = useState(false);
  const inlineInset = useRef(0);
  const measuredMultiline = useRef(false);
  const observeBody = (body: HTMLElement | null) => {
    if (!body) return;
    // Measuring reads layout, so one measurement per frame runs after all of the frame's DOM
    // writes instead of forcing a layout after each mutation.
    let frame: number | null = null;
    const measure = () => {
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const next = measureComposerMultilinePrompt(body, isMobile ? null : inlineInset);
        if (next === null || next === measuredMultiline.current) return;
        measuredMultiline.current = next;
        setIsMultiline(next);
      });
    };
    measure();
    const editor = body.querySelector<HTMLElement>('[data-testid="composer-editor"]');
    const stopObserving = observeResize(editor ? [body, editor] : body, measure);
    const mutationObserver = new MutationObserver(measure);
    mutationObserver.observe(body, { childList: true, characterData: true, subtree: true });
    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      stopObserving();
      mutationObserver.disconnect();
    };
  };
  return [isMultiline, observeBody] as const;
}
