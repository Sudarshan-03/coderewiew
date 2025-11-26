import { useState } from 'react';
import { FileCode, Upload, Loader2, AlertCircle, CheckCircle, Copy, Download } from 'lucide-react';

function App() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const languages = ['javascript', 'python', 'java', 'typescript', 'c++', 'go', 'rust', 'php', 'ruby', 'swift'];

  const analyzeCode = async () => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

    // Check API key
    if (!apiKey || apiKey.includes('example') || apiKey.includes('REPLACE')) {
      setError('⚠️ Please add your Gemini API key to the .env file');
      return;
    }

    if (!code.trim()) {
      setError('Please enter some code to review');
      return;
    }

    setLoading(true);
    setError(null);
    setReview(null);

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `You are an expert code reviewer. Analyze this ${language} code and respond with ONLY valid JSON (no markdown, no backticks):

{
  "overallScore": <number 1-10>,
  "summary": "<brief assessment in 1-2 sentences>",
  "sections": [
    {
      "title": "Readability",
      "score": <1-10>,
      "status": "<good or warning or critical>",
      "findings": ["<specific finding 1>", "<specific finding 2>"]
    },
    {
      "title": "Modularity", 
      "score": <1-10>,
      "status": "<good or warning or critical>",
      "findings": ["<specific finding 1>", "<specific finding 2>"]
    },
    {
      "title": "Potential Bugs",
      "score": <1-10>,
      "status": "<good or warning or critical>",
      "findings": ["<specific finding 1>", "<specific finding 2>"]
    },
    {
      "title": "Best Practices",
      "score": <1-10>,
      "status": "<good or warning or critical>",
      "findings": ["<specific finding 1>", "<specific finding 2>"]
    }
  ],
  "suggestions": ["<actionable suggestion 1>", "<actionable suggestion 2>", "<actionable suggestion 3>"]
}

Code to review:
${code}`
              }]
            }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 2048
            }
          })
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid API key. Get a new one from https://aistudio.google.com/app/apikey');
        }
        if (response.status === 400) {
          throw new Error('Bad request. Check your API key or try again.');
        }
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        throw new Error('No response from API');
      }

      // Clean and parse JSON
      let jsonText = text.trim();
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      // Find JSON object
      const jsonStart = jsonText.indexOf('{');
      const jsonEnd = jsonText.lastIndexOf('}') + 1;
      
      if (jsonStart === -1 || jsonEnd === 0) {
        throw new Error('Could not find valid JSON in response');
      }
      
      jsonText = jsonText.substring(jsonStart, jsonEnd);
      const parsed = JSON.parse(jsonText);
      
      setReview(parsed);
    } catch (err) {
      console.error('Error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCode(event.target.result);
      
      // Auto-detect language
      const ext = file.name.split('.').pop()?.toLowerCase();
      const langMap = {
        js: 'javascript', jsx: 'javascript',
        ts: 'typescript', tsx: 'typescript',
        py: 'python', java: 'java',
        cpp: 'c++', c: 'c++', go: 'go',
        rs: 'rust', php: 'php', rb: 'ruby',
        swift: 'swift'
      };
      if (ext && langMap[ext]) {
        setLanguage(langMap[ext]);
      }
    };
    reader.readAsText(file);
  };

  const exportMarkdown = () => {
    if (!review) return;

    const md = `# Code Review Report

**Language:** ${language}
**Overall Score:** ${review.overallScore}/10
**Date:** ${new Date().toLocaleDateString()}

## Summary
${review.summary}

## Detailed Analysis

${review.sections?.map(s => `### ${s.title} (${s.score}/10) - ${s.status.toUpperCase()}
${s.findings?.map(f => `- ${f}`).join('\n')}
`).join('\n')}

## Improvement Suggestions
${review.suggestions?.map((s, i) => `${i + 1}. ${s}`).join('\n')}
`;

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `review-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = () => {
    if (!review) return;
    navigator.clipboard.writeText(JSON.stringify(review, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getScoreColor = (score) => {
    if (score >= 8) return 'text-emerald-400';
    if (score >= 5) return 'text-amber-400';
    return 'text-red-400';
  };

  const getStatusColor = (status) => {
    const colors = {
      good: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
      warning: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
      critical: 'bg-red-400/10 text-red-400 border-red-400/20'
    };
    return colors[status] || colors.good;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-violet-500 to-indigo-600 rounded-2xl mb-4 shadow-lg shadow-violet-500/20">
            <FileCode className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-violet-400 via-indigo-400 to-violet-400 bg-clip-text text-transparent mb-2">
            Code Review Assistant
          </h1>
          <p className="text-slate-400">AI-powered code analysis • Powered by Google Gemini</p>
        </div>

       

        {/* Main Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Left Panel - Code Input */}
          <div className="space-y-4">
            {/* Controls */}
            <div className="flex flex-wrap gap-3">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-violet-500 transition-all cursor-pointer"
              >
                {languages.map(lang => (
                  <option key={lang} value={lang}>
                    {lang.toUpperCase()}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 bg-slate-800 border border-slate-700 hover:border-violet-500 rounded-lg px-4 py-2.5 text-sm font-medium cursor-pointer transition-all">
                <Upload className="w-4 h-4" />
                Upload
                <input
                  type="file"
                  onChange={handleFileUpload}
                  accept=".js,.jsx,.ts,.tsx,.py,.java,.cpp,.c,.go,.rs,.rb,.php,.swift"
                  className="hidden"
                />
              </label>

              <button
                onClick={analyzeCode}
                disabled={loading}
                className="flex-1 min-w-[160px] flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg px-6 py-2.5 font-semibold text-sm shadow-lg shadow-violet-500/25 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <FileCode className="w-4 h-4" />
                    Review Code
                  </>
                )}
              </button>
            </div>

            {/* Code Editor */}
            <div className="relative">
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder={`// Paste your ${language} code here...
// Example:
function calculateSum(numbers) {
  let sum = 0;
  for (let i = 0; i < numbers.length; i++) {
    sum += numbers[i];
  }
  return sum;
}`}
                className="w-full h-[500px] bg-slate-900 border border-slate-700 rounded-xl p-4 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none transition-all"
                spellCheck={false}
              />
              <div className="absolute bottom-4 right-4 text-xs text-slate-500">
                {code.length} characters
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-4">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-300">{error}</div>
              </div>
            )}
          </div>

          {/* Right Panel - Results */}
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 min-h-[500px]">
            {!review && !loading && (
              <div className="h-full flex flex-col items-center justify-center text-slate-500">
                <div className="w-20 h-20 bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
                  <FileCode className="w-10 h-10 opacity-30" />
                </div>
                <p className="text-lg font-medium">No Review Yet</p>
                <p className="text-sm mt-2 text-center max-w-xs">
                  Paste or upload code, then click "Review Code" to get AI-powered analysis
                </p>
              </div>
            )}

            {loading && (
              <div className="h-full flex flex-col items-center justify-center">
                <Loader2 className="w-16 h-16 text-violet-500 animate-spin mb-4" />
                <p className="text-lg font-medium">Analyzing Your Code...</p>
                <p className="text-sm text-slate-500 mt-2">This usually takes 3-5 seconds</p>
              </div>
            )}

            {review && (
              <div className="space-y-6 overflow-y-auto max-h-[550px] pr-2">
                {/* Score Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-700">
                  <div>
                    <div className="text-sm text-slate-400 mb-1">Overall Score</div>
                    <div className={`text-5xl font-bold ${getScoreColor(review.overallScore)}`}>
                      {review.overallScore}
                      <span className="text-2xl text-slate-500">/10</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={exportMarkdown}
                      className="p-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg transition-all"
                      title="Export as Markdown"
                    >
                      <Download className="w-5 h-5" />
                    </button>
                    <button
                      onClick={copyToClipboard}
                      className="p-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg transition-all"
                      title="Copy JSON"
                    >
                      {copied ? (
                        <CheckCircle className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <Copy className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Summary */}
                <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                  <p className="text-slate-200 leading-relaxed">{review.summary}</p>
                </div>

                {/* Sections */}
                <div className="space-y-3">
                  {review.sections?.map((section, idx) => (
                    <div key={idx} className="bg-slate-800/30 border border-slate-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-semibold text-lg">{section.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(section.status)}`}>
                          {section.score}/10
                        </span>
                      </div>
                      <ul className="space-y-2">
                        {section.findings?.map((finding, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                            <span className="text-violet-400 mt-0.5">•</span>
                            <span>{finding}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                {/* Suggestions */}
                {review.suggestions?.length > 0 && (
                  <div className="bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border border-violet-500/20 rounded-lg p-4">
                    <h3 className="font-semibold text-lg mb-3 text-violet-300">
                      💡 Improvement Suggestions
                    </h3>
                    <ul className="space-y-2">
                      {review.suggestions.map((suggestion, i) => (
                        <li key={i} className="flex items-start gap-3 text-sm text-slate-200">
                          <span className="flex-shrink-0 w-6 h-6 bg-violet-500/20 rounded-full flex items-center justify-center text-violet-300 font-semibold text-xs">
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-slate-500 text-sm">
          <p>Free Tier: 15 requests/min • 1M tokens/month</p>
        </div>
      </div>
    </div>
  );
}

export default App;