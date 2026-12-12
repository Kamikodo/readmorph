// Readmorph — Kamikodo (kamikodo/readmorph)
// Copyright (C) 2026 Kamikodo (https://github.com/Kamikodo)
// SPDX-License-Identifier: GPL-3.0-only
// Third-party material retains its own terms; see THIRD_PARTY_NOTICES and licenses/Fira-Code-OFL-1.1.txt for the embedded Fira Code font.
// Version: 1.4.2
// @part addons/text-colors.js
// @part addons/reading-layout.js
// @part addons/codex-style.js
// @part addons/dom-sweeps.js
// @part addons/layout.js
// @part addons/color-extras.js
// @part addons/table-code.js
// @part addons/graphite-colors.js
// @part addons/compression-meter.js
// @part addons/unified-chat.js
// @part addons/unified-geometry.js
// @part addons/sidebar-v6.js
// @part addons/unified-shell.js

// @part model.js
// @part theme-css.js
// @part picker.js
const codeFontFiles = {"Fira Code":/* @base64 fonts/FiraCode-Regular.woff2 */ null};
// Two glyphs only (U+2588 full block, U+2591 light shade), drawn as a thin bar and a hairline track; made by scripts/make-meter-font.py.
// Hermes writes its context meter as text in those two characters; a theme that names this family first on the status bar gets a
// thin meter, and every other character falls through to the next font. Nothing uses it unless a theme rule names it.
const meterFontFile = /* @base64 fonts/ReadmorphMeter.ttf */ null;
// Static visual assets only: the reference script and its storage are never loaded.
const v9CSS=/* @json-css panel.css */ null;
// Markup is a build-time constant from the reference conversation, with no script or event handlers. No user or storage content is interpolated.
const hostPanelCSS=/* @template-css host-panel.css */ null;
// V3 area sheets, after the old ones; their order is the cascade order.
const v3CSS=/* @json-css panel/css/tokens.css */ null+/* @json-css panel/css/shell.css */ null+/* @json-css panel/css/preview.css */ null+/* @json-css panel/css/themes.css */ null+/* @json-css panel/css/typography.css */ null+/* @json-css panel/css/colors.css */ null+/* @json-css panel/css/color-editor.css */ null+/* @json-css panel/css/layout.css */ null+/* @json-css panel/css/minimal.css */ null;
// @part sample.js
import { createElement as h, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as sdk from '@hermes/plugin-sdk';

const nameOf = s => `okuma-temasi-${s}`;
// @part panel/messages.js
// @part panel/messages-shell.js
// @part panel/messages-preview.js
// @part panel/messages-themes.js
// @part panel/messages-typography.js
// @part panel/messages-colors.js
// @part panel/messages-color-editor.js
// @part panel/messages-layout.js
// @part panel/native-controls.js
// @part panel/icons.js
// @part panel/controls.js
// @part panel/native-shell.js
// @part panel/unified-compare.js
// @part panel/contrast-view.js
// @part panel/look-store.js
// @part panel/unified-transfer.js
// @part panel/sidebar-tab.js
// @part panel/unified-geometry.js
export default {
  id:'okuma-temasi', name:'Readmorph', get description(){return uiText('Preview reading palettes, check contrast and apply a look to your desktop.');},
  register(ctx) {
    const storage=createAppearanceStorage(ctx.storage);
    const appearanceProtected=()=>storage.appearanceBlocked()||storage.appearanceStale();
    // The offline VM exposes host bindings as globals; Desktop supplies the module namespace.
    const {host,useTheme,THEMES_AREA,requestTheme,PALETTE_AREA,KEYBINDS_AREA,TITLEBAR_AREAS}=typeof sdk!=='undefined' && sdk.host ? sdk : globalThis;
    // Fira Code ships inside the plugin (woff2, OFL 1.1: licenses/Fira-Code-OFL-1.1.txt), so it works when not installed and nothing is fetched.
    // Added here, not at module load, so cleanup can take it out and the next register adds it again.
    // shortcut: a saved JetBrains Mono relies on the face Hermes itself bundles (its styles.css @font-face); add its file here if Hermes drops it.
    const faces=[];
    // Hermes runs ctx.onDispose cleanups on disable/reload; a returned function alone left the width rule behind.
    // A step that throws (a host unsubscribe, an addon stop) must not skip the rest; the first error is thrown after all ran.
    // Bound before the first resource, so a register() that throws midway leaves nothing behind (Hermes then runs only ctx.onDispose cleanups).
    // What it reads is declared with var further down: undefined until created, never a TDZ error, so it touches only what exists.
    // Once only: the value returned is also an onDispose callback, and a late call must not touch the next register().
    let disposed=false;
    const cleanup=()=>{if(disposed)return;disposed=true;let failure;const run=f=>{try{f();}catch(e){failure??=e;}};
      run(()=>globalThis.window?.removeEventListener('storage',storageChanged));run(()=>themeObserver?.disconnect());run(()=>unifiedChat?.dispose());run(()=>shell?.dispose());run(()=>stopFirst?.());run(()=>stopScale?.());
      for(const sheet of Object.values(ownSheets??{}))sheet.remove();for(const stop of detach??[])run(stop);
      if(shortRequest){clearTimeout(shortRequest.timer);shortRequest=null;}
      for(const face of faces)run(()=>globalThis.document?.fonts?.delete?.(face));
      // The panel's own short timers would otherwise fire into a page that is gone.
      for(const t of [deleteTimer,undoTimer,savedTimer])globalThis.clearTimeout?.(t);
      if(failure)throw failure;};
    ctx.onDispose?.(cleanup);
    if(typeof FontFace==='function'&&globalThis.document?.fonts)for(const [family,file] of Object.entries(codeFontFiles)){
      // fromBase64 decodes natively (~0.1 ms vs ~3 ms for the per-character copy); same bytes, older engines take the fallback.
      try{const face=new FontFace(family,Uint8Array.fromBase64?.(file)??Uint8Array.from(atob(file),c=>c.charCodeAt(0)));document.fonts.add(face);faces.push(face);}catch{}
    }
    if(typeof FontFace==='function'&&globalThis.document?.fonts){
      try{const face=new FontFace('Readmorph Meter',Uint8Array.fromBase64?.(meterFontFile)??Uint8Array.from(atob(meterFontFile),c=>c.charCodeAt(0)),{unicodeRange:'U+2588, U+2591'});document.fonts.add(face);faces.push(face);}catch{}
    }
    const settings = host.settings;
    const lookStore=createLookStore(ctx,appearanceProtected);
    var unifiedChat=createUnifiedChat(host,ctx);
    // Unified sidebar and Compact Overview (addons/unified-shell.js). The slot name is Hermes' documented sidebar.profileGroup.header.
    var shell=unifiedShell.create({ctx,navigate:typeof host?.navigate==='function'?p=>host.navigate(p):null,h:(...a)=>h(...a),hooks:{useState:(...a)=>useState(...a),useEffect:(...a)=>useEffect(...a),useLayoutEffect:(...a)=>useLayoutEffect(...a),useRef:(...a)=>useRef(...a)},sheetId:nameOf('unified-shell'),tr:()=>panelLocale()==='tr',
      areas:{permanent:typeof TITLEBAR_AREAS==='object'&&TITLEBAR_AREAS?.left?TITLEBAR_AREAS.left:'titleBar.left',keybinds:typeof KEYBINDS_AREA==='string'?KEYBINDS_AREA:null,palette:typeof PALETTE_AREA==='string'?PALETTE_AREA:null}});
    const supported = !!(settings?.get && settings?.set && settings?.subscribe);
    const hostScale = () => supported ? settings.get('chatTextScale') : 100;
    // On/Off (stored apart from every look): Off keeps every stored choice and takes the plugin off the page. Anything but a stored false is On, so an upgrade starts On.
    let readingOn = !appearanceProtected()&&storage.get('etkin',true)!==false;
// @part panel/short-answers.js
// @part panel/apply.js
    function Page() {
// @part panel/drafts.js
// @part panel/views.js
// @part panel/views-themes.js
// @part panel/views-typography.js
// @part panel/views-colors.js
// @part panel/views-layout.js
// @part panel/color-picker.js
// @part panel/render.js
    }
// @part panel/contributions.js
    return cleanup;
  }
};
