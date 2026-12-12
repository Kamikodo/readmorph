const assert=require('node:assert/strict');
// Reserve exactly the space previously occupied by the buttons, in both shells.
exports.withoutReserve=css=>{
  // V6.34 replaces only Portal's restore and edit selectors. Check exact
  // counts before comparing all declarations with the historic snapshot.
  const restore="button[data-slot='tooltip-trigger']";
  const edit=" > div:last-child:not(button.composer-human-message[aria-label] ~ div)";
  assert.equal(css.split(restore).length-1,3);
  assert.equal(css.split(edit).length-1,1);
  css=css.replaceAll(restore,'button:has(> .codicon)').replace(edit,':not(:has(> button.composer-human-message[aria-label]))');
  for(const size of ['0.875rem','1.75rem']){
    const before='position: static !important;\n  display: flex !important;';
    const now=before.replace('  display:', '  min-height: '+size+';\n  display:');
    assert.equal(css.split(now).length,2,'one action row height of '+size);
    css=css.replace(now,before);
  }
  return css;
};
exports.localHooks=["[data-slot='settings-content']",'[data-slot="context-usage-panel"]',"[data-slot='tooltip-trigger']",'[data-slot="thread-timeline"]','[data-slot="aui_message-group"]','[data-slot="aui_assistant-message-root"]',
  '[data-slot="aui_thread-content"]',"[data-slot='aui_user-bubble-actions']"];

// V6.29: the source rule occurs once in the bundle and twice in generated
// CSS (Classic and Portal). Normalize only that exact selector for old goldens.
exports.withoutFooterScope=(text,count)=>{
  const old="[data-slot='aui_msg-actions'] ~ :last-child";
  const scoped="[data-slot='aui_msg-footer'] [data-slot='aui_msg-reactions']:last-child";
  assert.ok(!text.includes(old),'unscoped footer invalidates the full transcript');
  assert.equal(text.split(scoped).length-1,count,'scoped reactions');
  // V6.38 keeps the same outline on a locally marked expandable card.
  const local='[data-cs-code-expandable]:hover';
  const previous=":has([data-cs-code-fade]:hover, [data-cs-code-fade] ~ div > button[aria-expanded='false']:hover)";
  assert.equal(text.split(local).length-1,count,'local code hover per shell');
  if (count===2) {
    const prefix=":where(:scope):root[data-shell='portal'] .composer-human-ai-pair-container > ";
    const seam=`${prefix}[data-role='user']:not([data-cs-auto-root]) + div.mb-2.flex-wrap:has(img),
${prefix}.contents > [data-cs-edit-images] {
  margin-bottom: calc(8px - var(--portal-conversation-turn-gap, 4px)) !important; gap: 8px;
}
`;
    assert.equal(text.split(seam).length,2,'one Portal-only attachment spacing rule');
    text=text.replace(seam,'');
  }
  return text.replaceAll(scoped,old).replaceAll(local,previous);
};

// The new highlighter uses three additional hex values for the same two roles.
exports.withPierreColors=css=>css
      .replaceAll('span[style*="57606A" i]', 'span[style*="57606A" i], span[style*="59636E" i], span[style*="9198A1" i]')
      .replaceAll('span[style*="24292F" i]', 'span[style*="24292F" i], span[style*="D1D7E0" i]');

exports.withFramelessTables=old=>{
  const table=':where(:scope) [data-chat-surface] .aui-md-table';
  return old.replace(table+':not(:has(> table.table-fixed))',
      table+' { border-width: 0 !important; padding: 0 !important; }\n$&');
};
