"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Code2, RotateCcw, Check, Loader2, AlertCircle, Save, Play } from "lucide-react";
import { normalizeCodeNewlines } from "@/lib/utils";
import { modalConfirm } from "./ui/modal-popup";
import { Button } from "./ui/button";

// Dynamically import Monaco Editor to avoid SSR window errors
const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-0 bg-navy-950 flex flex-col items-center justify-center text-slate-400 gap-3">
      <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
      <span className="text-xs font-mono">Loading Monaco Code Environment...</span>
    </div>
  ),
});

interface MonacoEditorProps {
  language: "cpp" | "java";
  onLanguageChange: (lang: "cpp" | "java") => void;
  sourceCode: string;
  onChange: (value: string) => void;
  autosaveStatus: "saved" | "saving" | "offline" | "error" | "unsaved";
  onSave?: () => void;
  readOnly?: boolean;
  onPasteCode?: (pastedText: string) => void;
  defaultTemplate?: string;
  cppDisabled?: boolean;
  javaDisabled?: boolean;
  onRun?: () => void;
  isRunning?: boolean;
  runDisabled?: boolean;
}

export function MonacoEditor({
  language,
  onLanguageChange,
  sourceCode,
  onChange,
  autosaveStatus,
  onSave,
  readOnly = false,
  onPasteCode,
  defaultTemplate = "",
  cppDisabled = false,
  javaDisabled = false,
  onRun,
  isRunning = false,
  runDisabled = false,
}: MonacoEditorProps) {
  const [fontSize, setFontSize] = useState<number>(20);
  const [hasMonacoFailed, setHasMonacoFailed] = useState<boolean>(false);

  const handleResetCode = async () => {
    const ok = await modalConfirm(
      "Reset current code to starter template? Current unsaved edits will be replaced.",
      "Reset Code Template",
      "warning"
    );
    if (ok) {
      onChange(normalizeCodeNewlines(defaultTemplate || ""));
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-navy-950 border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
      {/* Editor Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 gap-3 select-none">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Language:
            </span>
          </div>

          {/* Language Selector */}
          <div className="inline-flex rounded-lg bg-navy-950 p-1 border border-slate-800">
            <button
              type="button"
              disabled={cppDisabled}
              onClick={() => !cppDisabled && onLanguageChange("cpp")}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                cppDisabled
                  ? "opacity-40 cursor-not-allowed text-slate-500 line-through"
                  : language === "cpp"
                  ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              C++ (GCC 15) {cppDisabled ? "(Disabled)" : ""}
            </button>
            <button
              type="button"
              disabled={javaDisabled}
              onClick={() => !javaDisabled && onLanguageChange("java")}
              className={`px-3 py-1 rounded text-xs font-medium transition-all ${
                javaDisabled
                  ? "opacity-40 cursor-not-allowed text-slate-500 line-through"
                  : language === "java"
                  ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Java (OpenJDK 25) {javaDisabled ? "(Disabled)" : ""}
            </button>
          </div>
        </div>

        {/* Right tools: Single Save Button, Font size, Reset */}
        <div className="flex items-center gap-3">
          {/* Single Save Code Button */}
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={autosaveStatus === "saving" || readOnly}
              title="Save current code to server"
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold font-cinzel transition-all shadow-sm ${
                autosaveStatus === "saving"
                  ? "bg-amber-600/30 text-amber-300 border border-amber-500/40 cursor-wait"
                  : autosaveStatus === "saved"
                  ? "bg-emerald-950/70 text-emerald-300 border border-emerald-500/50 hover:bg-emerald-900/80"
                  : "bg-gradient-to-r from-[#c5a059] to-[#ffd700] text-black font-bold hover:brightness-110 active:scale-95"
              }`}
            >
              {autosaveStatus === "saving" ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
                  <span>SAVING...</span>
                </>
              ) : autosaveStatus === "saved" ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>SAVED</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>SAVE CODE</span>
                </>
              )}
            </button>
          )}

          {/* Run Code Button (replaces Font button) */}
          {onRun && (
            <Button
              type="button"
              variant="cyan"
              size="sm"
              onClick={onRun}
              disabled={isRunning || runDisabled}
              title={runDisabled ? "Run is disabled by administrator" : "Run Code"}
              className={`!py-1 !px-3.5 text-xs font-cinzel font-bold shadow-[#ffd700]/20 ${
                runDisabled ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
              <span>{isRunning ? "Running..." : "Run Code"}</span>
            </Button>
          )}

          <button
            type="button"
            onClick={handleResetCode}
            title="Reset code template"
            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="relative flex-1 w-full min-h-0 overflow-hidden">
        {!hasMonacoFailed ? (
          <Editor
            height="100%"
            language={language === "cpp" ? "cpp" : "java"}
            theme="vs-dark"
            value={normalizeCodeNewlines(sourceCode)}
            onChange={(val) => onChange(val || "")}
            options={{
              fontSize,
              fontFamily: "Fira Code, Menlo, Monaco, 'Courier New', monospace",
              fontLigatures: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 4,
              wordWrap: "off",
              bracketPairColorization: { enabled: true },
              formatOnPaste: true,
              formatOnType: true,
              readOnly,
              lineNumbers: "on",
              renderLineHighlight: "all",
            }}
            onMount={(editor, monaco) => {
              try {
                // Explicitly disable Ctrl+S inside Monaco: Manual save works only by clicking Save button
                if (monaco?.KeyMod && monaco?.KeyCode) {
                  editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
                    // Intentionally disabled. Manual save only works via the Save button.
                  });
                }

                editor.onDidPaste((e: any) => {
                  const model = editor.getModel();
                  if (model && e.range && onPasteCode) {
                    const text = model.getValueInRange(e.range);
                    if (text) onPasteCode(text);
                  }
                });
              } catch (err) {}
            }}
            loading={
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 font-mono">
                Initializing Editor...
              </div>
            }
          />
        ) : (
          /* Safe Fallback Textarea */
          <textarea
            value={sourceCode}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
            onPaste={(e) => {
              const text = e.clipboardData?.getData("text");
              if (text && onPasteCode) onPasteCode(text);
            }}
            readOnly={readOnly}
            style={{ fontSize: `${fontSize}px` }}
            className="w-full h-full p-4 font-mono bg-navy-950 text-slate-100 border-none outline-none resize-none leading-relaxed"
          />
        )}
      </div>
    </div>
  );
}
