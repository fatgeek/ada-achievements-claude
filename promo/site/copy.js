// Copy an install command. When the clipboard is missing (plain-HTTP previews) or refuses (permission denied),
// select the command text instead and tell the visitor to copy it by hand. Returns 'copied' or 'selected'.
export async function copyCommand(text, button, {clipboard = globalThis.navigator?.clipboard, select = selectText, wait = 1600} = {}) {
  const label = button.dataset.label ?? (button.dataset.label = button.textContent);
  let result = 'selected';
  try {
    if (typeof clipboard?.writeText !== 'function') throw new Error('no clipboard');
    await clipboard.writeText(text);
    result = 'copied';
  } catch {
    select(button);
  }
  button.textContent = result === 'copied' ? 'Copied' : 'Press Ctrl+C';
  setTimeout(() => { button.textContent = label; }, wait);
  return result;
}

// The command sits in the <code> just before the button in the same row.
function selectText(button) {
  const code = button.parentElement?.querySelector('code');
  if (!code) return;
  const range = document.createRange();
  range.selectNodeContents(code);
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}
