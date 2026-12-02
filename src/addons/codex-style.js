const codexBicimi = (() => {
const codexBicimi = Object.freeze({
  defaultValue: false,
  description: 'This option depends on Hermes internals and may stop taking effect after an update. If it does, nothing breaks.',
  // Keep bubble and composer rules scoped when the caller supplies several roots.
  css(scope, value) {
    if (value !== true || typeof scope !== 'string' || !scope.trim()) return '';
    if (scope.includes(',')) scope = `:is(${scope})`;

    const user = `${scope} [data-slot="aui_user-message-root"]`;
    const reply = `${scope} [data-slot="aui_assistant-message-content"]`;
    const bubble = `${user} [data-slot="aui_user-bubble-actions"] [data-context-menu-skip] > .composer-human-message`;
    // The action row has no slot: match its position, sibling and contents together.
    const row = 'div.absolute.right-2.bottom-2';
    const control = ':is(time[datetime], button[type="button"][aria-label])';
    const code = `${reply} [data-slot="code-card"]`;
    const fence = `${user} [data-slot="aui_user-message-text"] > [data-slot="aui_user-fence"]`;
    const table = `${reply} .aui-md-table`;
    const composer = `${scope} [data-slot="composer-root"] [data-slot="composer-surface"]`;
    const unfocused = [bubble, code, fence, table, composer].map(s => `${s}:not(:focus-within)`).join(',\n');

    return `${bubble} {
  box-sizing: border-box;
  width: fit-content;
  max-width: 78%;
  margin-inline-start: auto;
  overflow-wrap: anywhere;
  border-radius: 0.75rem;
}
${bubble}:has(~ ${row} ${control}) { padding-right: 0.75rem; }
${bubble} ~ ${row}:has(${control}) {
  position: static;
  width: fit-content;
  max-width: 100%;
  margin-inline-start: auto;
  margin-top: 0.25rem;
  justify-content: flex-end;
  flex-wrap: wrap;
}
${code},
${fence} { border-radius: 0.75rem; }
${table} { border-radius: 0.5rem; }
${table} > table :is(th, td) { padding: 0.7em 1em; overflow-wrap: break-word; }
${composer} { border-radius: 1.25rem; }
${composer} > [data-slot="composer-fade"] { padding: 0.5rem 0.75rem; }
${unfocused} { border: 1px solid var(--dt-border, currentColor); box-shadow: none; }`;
  },
});

return codexBicimi;
})();
