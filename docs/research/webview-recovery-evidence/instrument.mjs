// Diagnostic only. Reads an app tree and writes instrumented COPIES to outputDir.
// Upload those copies only to an owned guest; never replace the host app files.
// Branch correspondence: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/webviewElement.ts
// Preload: https://github.com/microsoft/vscode/blob/645f29cc3176500b4b5762ba887cf2a7f0ffdf2c/src/vs/workbench/contrib/webview/browser/pre/index.html
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const [appRoot, outputDir] = process.argv.slice(2);
if (!appRoot || !outputDir) throw new Error("Expected app resource root and output directory");
fs.mkdirSync(outputDir, { recursive: true });
function replaceOnce(source, before, after) {
  if (source.split(before).length !== 2) throw new Error(`Non-unique anchor: ${before}`);
  return source.replace(before, after);
}

let workbench = fs.readFileSync(path.join(appRoot, "out/vs/workbench/workbench.desktop.main.js"), "utf8");
const traceMethod = `_k28Trace(event){(globalThis.__k28Trace??=[]).push({time:performance.timeOrigin+performance.now(),event,id:this.id,state:this._state.type,flag:this._focused,isFocused:this.isFocused,active:this.window?.document.activeElement?.tagName,activeClass:this.window?.document.activeElement?.className,elementActive:this.window?.document.activeElement===this.element,src:this.element?.src})}`;
workbench = replaceOnce(workbench, "_doFocus(){if(this.element){try{this.element.contentWindow?.focus()}catch{}", traceMethod + '_doFocus(){this._k28Trace("focus-enter");if(this.element){try{this.element.contentWindow?.focus()}catch{}this._k28Trace("outer-focus-return");');
workbench = replaceOnce(workbench, "this._focusDelayer.trigger(async()=>{!this.isFocused", 'this._focusDelayer.trigger(async()=>{this._k28Trace("delayer");!this.isFocused');
workbench = replaceOnce(workbench, 'this._send("focus",void 0))', '(this._k28Trace("send-focus"),this._send("focus",void 0)))');
workbench = replaceOnce(workbench, 'perfMark(e){performance.mark(`webview/webviewElement/${e}`', 'perfMark(e){this._k28Trace("mark:"+e);performance.mark(`webview/webviewElement/${e}`');
fs.writeFileSync(path.join(outputDir, "workbench.desktop.main.js"), workbench);

let preload = fs.readFileSync(path.join(appRoot, "out/vs/workbench/contrib/webview/browser/pre/index.html"), "utf8");
preload = replaceOnce(preload, "const isSafari = (", `const k28Trace = (event, details = {}) => (globalThis.__k28Trace ??= []).push({
  time: performance.timeOrigin + performance.now(), event,
  focused: document.hasFocus(), active: document.activeElement?.tagName,
  activeId: document.activeElement?.id,
  pending: !!document.getElementById('pending-frame'),
  frame: !!document.getElementById('active-frame'), ...details,
});
k28Trace('preload-start');
window.addEventListener('focus', () => k28Trace('outer-focus'));
window.addEventListener('blur', () => k28Trace('outer-blur'));
const isSafari = (`);
preload = replaceOnce(preload, "hostMessaging.onMessage('focus', () => {", "hostMessaging.onMessage('focus', () => { k28Trace('receive-focus');");
preload = replaceOnce(preload, "const wasFocused = document.hasFocus();", "k28Trace('onLoad-promote'); const wasFocused = document.hasFocus();");
preload = replaceOnce(preload, "if (wasFocused) {", "k28Trace('onLoad-before-focus', { wasFocused }); if (wasFocused) {");
preload = replaceOnce(preload, "\n\t\t\t\t\t\t\tcontentWindow.focus();", "\n\t\t\t\t\t\t\tcontentWindow.focus(); k28Trace('promotion-focus-return', { wasFocused });");
preload = replaceOnce(preload, "activeFrame.contentWindow.focus();", "activeFrame.contentWindow.focus(); k28Trace('inner-focus-return');");
const script = preload.match(/<script async type="module">([\s\S]*)<\/script>/)?.[1];
if (!script) throw new Error("Preload script not found");
preload = preload.replace(/sha256-[^']+/, `sha256-${createHash("sha256").update(script).digest("base64")}`);
fs.writeFileSync(path.join(outputDir, "index.html"), preload);
