"use client";
import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import Editor from "@monaco-editor/react";

interface File {
  name: string;
  content: string;
  language: string;
}

export default function AIBuilderPage() {
  const [promptInput, setPromptInput] = useState("");
  const [generating, setGenerating] = useState(false);
  const [files, setFiles] = useState<File[]>([
    { name: "index.html", content: "", language: "html" },
  ]);
  const [activeFile, setActiveFile] = useState(0);
  const [previewHtml, setPreviewHtml] = useState("");
  const [error, setError] = useState("");
  const [progressStep, setProgressStep] = useState(0);
  const [showAddFile, setShowAddFile] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [visualEditMode, setVisualEditMode] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const PROGRESS_STEPS = [
    "🎨 Analyzing requirements...",
    "🏗️ Generating HTML structure...",
    "🎨 Creating CSS styling...",
    "⚡ Adding JavaScript functionality...",
    "✨ Optimizing code...",
    "🚀 Finalizing website...",
  ];

  useEffect(() => {
    updatePreview();
  }, [files]);

  const updatePreview = () => {
    const htmlFile = files.find(f => f.name === "index.html");
    if (htmlFile && htmlFile.content && htmlFile.content.trim()) {
      setPreviewHtml(htmlFile.content);
    } else {
      setPreviewHtml(`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              margin: 0;
              background: #f5f5f5;
              color: #666;
            }
            .placeholder {
              text-align: center;
              padding: 20px;
            }
          </style>
        </head>
        <body>
          <div class="placeholder">
            <h2>👋 Welcome to AI Builder</h2>
            <p>Generate a website to see the live preview here</p>
          </div>
        </body>
        </html>
      `);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || generating) return;

    setGenerating(true);
    setError("");
    setProgressStep(0);

    const progressInterval = setInterval(() => {
      setProgressStep(prev => (prev + 1) % PROGRESS_STEPS.length);
    }, 1000);

    try {
      const res = await fetch("/api/ai/generate-website", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptInput }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to generate website");
      }

      const data = await res.json();
      
      if (data.files) {
        setFiles(data.files);
      }
    } catch (err: any) {
      setError(err.message || "Generation failed.");
    } finally {
      clearInterval(progressInterval);
      setGenerating(false);
    }
  };

  const handleFileChange = (content: string) => {
    const newFiles = [...files];
    newFiles[activeFile].content = content;
    setFiles(newFiles);
  };

  const handleAIEdit = async (instruction: string) => {
    if (!instruction.trim()) return;
    
    try {
      const res = await fetch("/api/ai/edit-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction,
          currentCode: files[activeFile].content,
          fileName: files[activeFile].name,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Failed to edit code");
      }

      const data = await res.json();
      handleFileChange(data.editedCode);
    } catch (err: any) {
      setError(err.message || "Edit failed.");
    }
  };

  const handleAddFile = () => {
    if (!newFileName.trim()) return;
    
    const extension = newFileName.split('.').pop();
    let language = "javascript";
    if (extension === "html") language = "html";
    else if (extension === "css") language = "css";
    else if (extension === "js") language = "javascript";
    else if (extension === "json") language = "json";
    else if (extension === "ts" || extension === "tsx") language = "typescript";
    
    const newFile: File = {
      name: newFileName,
      content: "",
      language,
    };
    
    setFiles([...files, newFile]);
    setActiveFile(files.length);
    setNewFileName("");
    setShowAddFile(false);
  };

  const handleDeleteFile = (index: number) => {
    if (files.length <= 1) {
      setError("Cannot delete the last file");
      return;
    }
    
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    if (activeFile >= newFiles.length) {
      setActiveFile(newFiles.length - 1);
    } else if (activeFile === index) {
      setActiveFile(0);
    }
  };

  const handleRenameFile = (index: number, newName: string) => {
    if (!newName.trim()) return;
    
    const newFiles = [...files];
    newFiles[index].name = newName;
    
    const extension = newName.split('.').pop();
    let language = "javascript";
    if (extension === "html") language = "html";
    else if (extension === "css") language = "css";
    else if (extension === "js") language = "javascript";
    else if (extension === "json") language = "json";
    else if (extension === "ts" || extension === "tsx") language = "typescript";
    
    newFiles[index].language = language;
    setFiles(newFiles);
  };

  const handleVisualEdit = () => {
    if (!iframeRef.current) return;
    
    const iframe = iframeRef.current;
    const doc = iframe.contentDocument;
    if (!doc) return;

    // Make all text elements editable in visual mode
    const editableElements = doc.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, div, a, button, li');
    
    editableElements.forEach(el => {
      if (visualEditMode) {
        (el as HTMLElement).setAttribute('contenteditable', 'false');
        (el as HTMLElement).style.outline = '';
      } else {
        (el as HTMLElement).setAttribute('contenteditable', 'true');
        (el as HTMLElement).style.outline = '2px dashed #6366f1';
      }
    });

    setVisualEditMode(!visualEditMode);
  };

  const syncVisualChanges = () => {
    if (!iframeRef.current) return;
    
    const iframe = iframeRef.current;
    const doc = iframe.contentDocument;
    if (!doc) return;

    // Get the updated HTML
    const updatedHtml = doc.documentElement.outerHTML;
    
    // Update the index.html file
    const htmlFileIndex = files.findIndex(f => f.name === "index.html");
    if (htmlFileIndex !== -1) {
      const newFiles = [...files];
      newFiles[htmlFileIndex].content = updatedHtml;
      setFiles(newFiles);
      setPreviewHtml(updatedHtml);
    }

    // Exit visual edit mode
    setVisualEditMode(false);
    
    // Remove contenteditable attributes
    const editableElements = doc.querySelectorAll('[contenteditable]');
    editableElements.forEach(el => {
      (el as HTMLElement).removeAttribute('contenteditable');
      (el as HTMLElement).style.outline = '';
    });
  };

  return (
    <div className="min-h-screen bg-[#0a0b0f] text-white p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-7xl mx-auto"
      >
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            🤖 AI Website Builder
          </h1>
          <p className="text-gray-400">Describe your website and let AI build it for you. Edit code directly or use AI to make changes.</p>
        </div>

        {/* Prompt Input */}
        <div className="mb-6 glass-card rounded-2xl p-4 border border-white/5">
          <form onSubmit={handleGenerate} className="flex gap-3">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Describe your website (e.g., 'A modern landing page for a coffee shop with hero section, menu, and contact form')"
              disabled={generating}
              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-indigo-500/50 transition-all disabled:opacity-50"
            />
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={generating || !promptInput.trim()}
              className="btn-primary px-6 py-3 rounded-xl disabled:opacity-40 flex items-center gap-2"
            >
              {generating ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating...
                </>
              ) : (
                <>⚡ Generate</>
              )}
            </motion.button>
          </form>

          {error && (
            <div className="mt-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm px-4 py-2 rounded-lg">
              {error}
            </div>
          )}

          {generating && (
            <div className="mt-3 text-sm text-indigo-300 animate-pulse">
              {PROGRESS_STEPS[progressStep % PROGRESS_STEPS.length]}
            </div>
          )}
        </div>

        {/* Main Editor Area */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Code Editor */}
          <div className="glass-card rounded-2xl border border-white/5 overflow-hidden">
            {/* File Tabs */}
            <div className="flex border-b border-white/5 bg-black/20 items-center">
              {files.map((file, index) => (
                <div
                  key={file.name}
                  className={`flex items-center group relative ${
                    activeFile === index ? "bg-indigo-500/10" : ""
                  }`}
                >
                  <button
                    onClick={() => setActiveFile(index)}
                    onDoubleClick={() => {
                      const newName = prompt("Rename file:", file.name);
                      if (newName) handleRenameFile(index, newName);
                    }}
                    className={`px-4 py-2 text-sm font-medium transition-all ${
                      activeFile === index
                        ? "text-indigo-400 border-b-2 border-indigo-500"
                        : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                    }`}
                  >
                    {file.name}
                  </button>
                  {files.length > 1 && (
                    <button
                      onClick={() => handleDeleteFile(index)}
                      className="px-2 py-2 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={() => setShowAddFile(!showAddFile)}
                className="px-3 py-2 text-gray-500 hover:text-indigo-400 hover:bg-white/5 transition-colors"
                title="Add new file"
              >
                +
              </button>
              {showAddFile && (
                <div className="flex items-center gap-2 px-3 py-2 bg-black/40">
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="filename.ext"
                    className="bg-transparent text-sm text-white placeholder-gray-500 outline-none w-32"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddFile();
                      else if (e.key === "Escape") setShowAddFile(false);
                    }}
                    autoFocus
                  />
                  <button
                    onClick={handleAddFile}
                    className="text-indigo-400 hover:text-indigo-300"
                  >
                    ✓
                  </button>
                  <button
                    onClick={() => setShowAddFile(false)}
                    className="text-gray-500 hover:text-red-400"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>

            {/* Editor */}
            <div className="relative h-[500px]">
              <Editor
                height="100%"
                language={files[activeFile].language}
                value={files[activeFile].content}
                onChange={(value) => handleFileChange(value || "")}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: "on",
                  roundedSelection: false,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: "on",
                }}
              />
            </div>

            {/* AI Edit Input */}
            <div className="p-4 border-t border-white/5 bg-black/20">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Ask AI to edit this file (e.g., 'Make the button blue and add hover effect')"
                  className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-indigo-500/50"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAIEdit(e.currentTarget.value);
                      e.currentTarget.value = '';
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const input = document.querySelector('input[placeholder*="Ask AI"]') as HTMLInputElement;
                    if (input) {
                      handleAIEdit(input.value);
                      input.value = '';
                    }
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium transition-colors"
                >
                  ✨ AI Edit
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className="glass-card rounded-2xl border border-white/5 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-white/5 bg-black/20">
              <span className="text-sm font-medium text-gray-400">Live Preview</span>
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                  <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                </div>
                <button
                  onClick={handleVisualEdit}
                  className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                    visualEditMode
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                  }`}
                >
                  {visualEditMode ? "✏️ Editing" : "✏️ Visual Edit"}
                </button>
                {visualEditMode && (
                  <button
                    onClick={syncVisualChanges}
                    className="px-3 py-1 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-colors"
                  >
                    💾 Save Changes
                  </button>
                )}
              </div>
            </div>
            <iframe
              ref={iframeRef}
              title="Website Preview"
              sandbox="allow-scripts allow-same-origin allow-modals allow-popups"
              className="w-full h-[500px] bg-white"
              srcDoc={previewHtml}
              key={previewHtml}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            onClick={() => {
              const htmlFile = files.find(f => f.name === "index.html");
              if (htmlFile) {
                const blob = new Blob([htmlFile.content], { type: "text/html" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "website.html";
                a.click();
                URL.revokeObjectURL(url);
              }
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium transition-colors"
          >
            📦 Download Website
          </button>
          
          <button
            onClick={() => {
              const activeFileData = files[activeFile];
              const blob = new Blob([activeFileData.content], { type: "text/plain" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = activeFileData.name;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium transition-colors"
          >
            📄 Download Current File
          </button>
          
          <button
            onClick={() => {
              setFiles([
                { name: "index.html", content: "", language: "html" },
              ]);
              setPromptInput("");
              setPreviewHtml("");
            }}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm font-medium transition-colors"
          >
            🗑️ Clear All
          </button>
        </div>
      </motion.div>
    </div>
  );
}
