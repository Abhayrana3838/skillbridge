"use client";
import { useState } from "react";

export default function AIPreview() {
  const [prompt, setPrompt] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [editedCode, setEditedCode] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<"preview" | "code" | "split">("preview");
  const [deviceMode, setDeviceMode] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [history, setHistory] = useState<Array<{ prompt: string; code: string; timestamp: Date }>>([]);
  const [showHistory, setShowHistory] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please describe what you want to build");
      return;
    }

    setIsGenerating(true);
    setError("");
    setGeneratedCode("");
    setEditedCode("");

    try {
      const response = await fetch("/api/ai/generate-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to generate preview");
      }

      setGeneratedCode(data.html);
      setEditedCode(data.html);
      setHistory(prev => [{ prompt, code: data.html, timestamp: new Date() }, ...prev].slice(0, 10));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleHireDeveloper = async () => {
    try {
      const response = await fetch("/api/ai/match-developer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, aiCode: !!generatedCode }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to match developers");
      }

      // Store matches in localStorage for the listings page
      localStorage.setItem("developerMatches", JSON.stringify(data.matches));
      localStorage.setItem("projectPrompt", prompt);
      
      window.location.href = `/listings?aiMatched=true`;
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleExport = () => {
    const htmlContent = editedCode || generatedCode;
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'website-preview.html';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRestoreHistory = (item: { prompt: string; code: string; timestamp: Date }) => {
    setPrompt(item.prompt);
    setGeneratedCode(item.code);
    setEditedCode(item.code);
    setShowHistory(false);
  };

  const getDeviceWidth = () => {
    switch (deviceMode) {
      case "mobile": return "375px";
      case "tablet": return "768px";
      case "desktop": return "100%";
      default: return "100%";
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">AI Website Preview</h1>
          <p className="text-gray-600">
            Describe your website and see it built instantly. Then hire an expert developer to finish it properly.
          </p>
        </div>
        {generatedCode && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="px-4 py-2 border rounded-lg hover:bg-gray-100 transition-colors"
            >
              📜 History
            </button>
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              📥 Export
            </button>
          </div>
        )}
      </div>

      {/* History Panel */}
      {showHistory && (
        <div className="mb-6 bg-white border rounded-xl p-4">
          <h3 className="font-semibold mb-3">Generation History</h3>
          {history.length === 0 ? (
            <p className="text-gray-500 text-sm">No history yet</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {history.map((item, index) => (
                <div
                  key={index}
                  onClick={() => handleRestoreHistory(item)}
                  className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                >
                  <p className="text-sm font-medium truncate">{item.prompt}</p>
                  <p className="text-xs text-gray-500">{item.timestamp.toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Input Section */}
        <div className="space-y-4">
          <div className="bg-white border rounded-xl p-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Describe what you want to build
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., A landing page for my bakery with warm colors, a menu section, and a contact form"
              className="w-full h-32 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />
            <div className="mt-4 flex gap-3">
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-4 py-3 rounded-lg font-medium hover:from-indigo-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? "Generating..." : "⚡ Generate Preview"}
              </button>
            </div>
            {error && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
                {error}
              </div>
            )}
          </div>

          {generatedCode && (
            <>
              <div className="bg-white border rounded-xl p-6">
                <h3 className="font-semibold mb-3">Like what you see?</h3>
                <p className="text-sm text-gray-600 mb-4">
                  This is a AI-generated preview. Hire an expert developer to turn this into a production-ready website with backend, deployment, and custom features.
                </p>
                <button
                  onClick={handleHireDeveloper}
                  className="w-full bg-green-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-green-700 transition-colors"
                >
                  👨‍💻 Hire a Developer to Finish This
                </button>
              </div>

              <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-xl p-6">
                <h3 className="font-semibold text-indigo-900 mb-2">💡 How it works</h3>
                <ol className="text-sm text-indigo-800 space-y-2 list-decimal list-inside">
                  <li>Describe your website idea in plain English</li>
                  <li>AI generates a live HTML/CSS preview instantly</li>
                  <li>Edit the code directly or regenerate with changes</li>
                  <li>Export the code or hire a developer to finish it</li>
                  <li>Developer starts with AI code as a foundation</li>
                </ol>
              </div>
            </>
          )}
        </div>

        {/* Preview Section */}
        <div className="bg-white border rounded-xl overflow-hidden">
          <div className="bg-gray-800 px-4 py-2 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-white text-sm font-medium">Live Preview</span>
              <div className="flex gap-1">
                <button
                  onClick={() => setViewMode("preview")}
                  className={`px-2 py-1 rounded text-xs ${viewMode === "preview" ? "bg-white text-gray-800" : "text-gray-400 hover:text-white"}`}
                >
                  Preview
                </button>
                <button
                  onClick={() => setViewMode("code")}
                  className={`px-2 py-1 rounded text-xs ${viewMode === "code" ? "bg-white text-gray-800" : "text-gray-400 hover:text-white"}`}
                >
                  Code
                </button>
                <button
                  onClick={() => setViewMode("split")}
                  className={`px-2 py-1 rounded text-xs ${viewMode === "split" ? "bg-white text-gray-800" : "text-gray-400 hover:text-white"}`}
                >
                  Split
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex gap-1 mr-2">
                <button
                  onClick={() => setDeviceMode("desktop")}
                  className={`p-1 rounded ${deviceMode === "desktop" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"}`}
                  title="Desktop"
                >
                  🖥️
                </button>
                <button
                  onClick={() => setDeviceMode("tablet")}
                  className={`p-1 rounded ${deviceMode === "tablet" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"}`}
                  title="Tablet"
                >
                  📱
                </button>
                <button
                  onClick={() => setDeviceMode("mobile")}
                  className={`p-1 rounded ${deviceMode === "mobile" ? "bg-gray-700 text-white" : "text-gray-400 hover:text-white"}`}
                  title="Mobile"
                >
                  📲
                </button>
              </div>
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <div className="w-3 h-3 rounded-full bg-green-500"></div>
              </div>
            </div>
          </div>
          <div className="h-[600px] bg-white">
            {isGenerating ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">Generating your website...</p>
                </div>
              </div>
            ) : !generatedCode ? (
              <div className="h-full flex items-center justify-center bg-gray-50">
                <div className="text-center text-gray-400">
                  <div className="text-6xl mb-4">🎨</div>
                  <p>Your website preview will appear here</p>
                  <p className="text-sm mt-2">Enter a description and click generate</p>
                </div>
              </div>
            ) : viewMode === "code" ? (
              <div className="h-full">
                <textarea
                  value={editedCode}
                  onChange={(e) => setEditedCode(e.target.value)}
                  className="w-full h-full p-4 font-mono text-sm resize-none focus:outline-none"
                  spellCheck={false}
                />
              </div>
            ) : viewMode === "split" ? (
              <div className="h-full grid grid-cols-2">
                <textarea
                  value={editedCode}
                  onChange={(e) => setEditedCode(e.target.value)}
                  className="h-full p-4 font-mono text-sm resize-none focus:outline-none border-r"
                  spellCheck={false}
                />
                <div className="flex justify-center bg-gray-100 p-4">
                  <div style={{ width: getDeviceWidth() }} className="bg-white shadow-lg overflow-hidden">
                    <iframe
                      srcDoc={editedCode}
                      className="w-full h-full border-0"
                      title="Website Preview"
                      sandbox="allow-scripts"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex justify-center bg-gray-100 p-4">
                <div style={{ width: getDeviceWidth() }} className="bg-white shadow-lg overflow-hidden">
                  <iframe
                    srcDoc={editedCode}
                    className="w-full h-full border-0"
                    title="Website Preview"
                    sandbox="allow-scripts"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
