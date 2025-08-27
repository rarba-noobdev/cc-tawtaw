<script lang="ts">
  // state variables
  let file: File | null = null;
  let analysisPromise: Promise<any> | null = null;
  let ocrPromise: Promise<any> | null = null;
  let dragOver = false;
  let previewUrl = "";
  let extractedText = "";

  // computed class for the upload area (keeps markup cleaner)
  $: uploadClass = `relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer group ${dragOver ? 'border-purple-400 bg-purple-500/20 scale-102' : 'border-white/30 hover:border-white/50 hover:bg-white/5'}`;

  async function performCompleteAnalysis(): Promise<any> {
    if (!file) throw new Error("No file selected");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", "analyze");

    const res = await fetch("/api/vision", {
      method: "POST",
      body: formData
    });

    if (!res.ok) {
      throw new Error(`Analysis failed: ${res.statusText}`);
    }

    return res.json();
  }

  async function performOCR(): Promise<any> {
    if (!file) throw new Error("No file selected");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", "ocr");

    const res = await fetch("/api/vision", {
      method: "POST",
      body: formData
    });

    if (!res.ok) {
      throw new Error(`OCR failed: ${res.statusText}`);
    }

    return res.json();
  }

  function handleFileSelect(event: Event) {
    const target = event.target as HTMLInputElement;
    const selectedFile = target.files?.[0] || null;
    setFile(selectedFile);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    dragOver = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      setFile(files[0]);
    }
  }

  function setFile(selectedFile: File | null) {
    file = selectedFile;
    extractedText = "";
    
    if (file) {
  // revoke any previous preview to avoid memory leaks
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
      // Start both analyses immediately
      analysisPromise = performCompleteAnalysis();
      ocrPromise = performOCR();
    } else {
      previewUrl = "";
      analysisPromise = null;
      ocrPromise = null;
    }
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    dragOver = true;
  }

  function handleDragLeave() {
    dragOver = false;
  }

  function reanalyze() {
    if (file) {
      analysisPromise = performCompleteAnalysis();
      ocrPromise = performOCR();
    }
  }

  function formatConfidence(confidence: number): string {
    return `${(confidence * 100).toFixed(1)}%`;
  }

  function getConfidenceColor(confidence: number): string {
    if (confidence > 0.9) return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (confidence > 0.7) return "bg-blue-100 text-blue-800 border-blue-200";
    if (confidence > 0.5) return "bg-yellow-100 text-yellow-800 border-yellow-200";
    return "bg-red-100 text-red-800 border-red-200";
  }

  function getScoreWidth(confidence: number): string {
    return `${Math.round(confidence * 100)}%`;
  }

  function clearFile() {
    file = null;
    // revoke preview URL before clearing
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    previewUrl = "";
    analysisPromise = null;
    ocrPromise = null;
    extractedText = "";
  }

  function copyText() {
    if (extractedText) {
      navigator.clipboard.writeText(extractedText);
    }
  }

  function downloadText() {
    if (extractedText) {
      const blob = new Blob([extractedText], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `extracted-text-${Date.now()}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }
</script>

<div class="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
  <!-- Animated background elements -->
  <div class="absolute inset-0 overflow-hidden pointer-events-none">
    <div class="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
    <div class="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse" style="animation-delay: 2s"></div>
    <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-10 animate-pulse" style="animation-delay: 4s"></div>
  </div>

  <div class="relative z-10 p-4 md:p-6">
    <div class="max-w-7xl mx-auto">
      <!-- Header -->
      <div class="text-center mb-8">
        <h1 class="text-6xl md:text-7xl font-black bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent mb-4 tracking-tight">
          AI Vision Studio
        </h1>
        <p class="text-xl md:text-2xl text-purple-200 font-light">Instant AI-powered image analysis with OCR capabilities</p>
        <div class="flex justify-center mt-6">
          <div class="px-6 py-3 bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-full border border-white/20">
            <span class="text-white font-medium">🚀 Complete Analysis • 🔤 Text Extraction • 🎯 Object Detection</span>
          </div>
        </div>
      </div>

      <!-- Main Content -->
      <div class="grid lg:grid-cols-12 gap-8">
        
        <!-- Upload Section -->
        <div class="lg:col-span-4 space-y-6">
          
          <!-- Upload Area -->
          <div class="bg-white/10 backdrop-blur-lg rounded-3xl border border-white/20 p-6 shadow-2xl">
            <h2 class="text-2xl font-bold text-white mb-6 flex items-center">
              <div class="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mr-3">
                📸
              </div>
              Upload Image
            </h2>
            
            {#if !file}
              <div 
                class={uploadClass}
                role="button"
                tabindex="0"
                aria-label="Upload image"
                on:drop={handleDrop}
                on:dragover={handleDragOver}
                on:dragleave={handleDragLeave}
                on:click={() => document.getElementById('file-input')?.click()}
                on:keydown={(e: KeyboardEvent) => {
                  const k = (e as KeyboardEvent).key;
                  if (k === 'Enter' || k === ' ') {
                    e.preventDefault();
                    document.getElementById('file-input')?.click();
                  }
                }}
              >
                <div class="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div class="relative z-10">
                  <div class="w-20 h-20 mx-auto mb-6 relative">
                    <div class="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300">
                      <svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                      </svg>
                    </div>
                    <div class="absolute inset-0 w-20 h-20 bg-purple-500 rounded-2xl opacity-30 animate-ping"></div>
                  </div>
                  <h3 class="text-2xl font-bold text-white mb-3">Drop your image here</h3>
                  <p class="text-purple-200 mb-6 text-lg">or click to browse files</p>
                  <div class="text-sm text-purple-300">
                    <p>Supports: JPG, PNG, GIF, WebP</p>
                    <p>Max size: 10MB</p>
                  </div>
                </div>
                <input 
                  type="file" 
                  accept="image/*" 
                  on:change={handleFileSelect}
                  class="hidden"
                  id="file-input"
                />
              </div>
            {:else}
              <div class="space-y-6">
                <div class="relative group">
                  <img src={previewUrl} alt="Preview" class="w-full h-64 object-cover rounded-2xl shadow-xl" />
                  <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div class="absolute bottom-4 left-4 right-4 flex justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div class="text-white">
                      <p class="font-semibold">{file.name}</p>
                      <p class="text-sm text-gray-300">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                    </div>
                    <button 
                      on:click={clearFile}
                      class="px-4 py-2 bg-red-500/80 hover:bg-red-500 text-white rounded-xl font-medium transition-all duration-200 backdrop-blur-sm"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                
                <div class="flex gap-3">
                  <button 
                    on:click={reanalyze}
                    class="flex-1 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-semibold hover:from-blue-400 hover:to-cyan-400 transition-all duration-200 transform hover:scale-105 shadow-lg"
                  >
                    🔄 Re-analyze
                  </button>
                  <button 
                    on:click={() => document.getElementById('file-input')?.click()}
                    class="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-semibold transition-all duration-200 border border-white/20"
                  >
                    📁 Change
                  </button>
                </div>
              </div>
            {/if}
          </div>

          <!-- Quick Actions -->
          {#if file && extractedText}
            <div class="bg-white/10 backdrop-blur-lg rounded-3xl border border-white/20 p-6 shadow-2xl">
              <h3 class="text-xl font-bold text-white mb-4 flex items-center">
                <div class="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg flex items-center justify-center mr-3">
                  🔤
                </div>
                Text Actions
              </h3>
              <div class="space-y-3">
                <button 
                  on:click={copyText}
                  class="w-full px-4 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-semibold hover:from-emerald-400 hover:to-teal-400 transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center"
                >
                  📋 Copy All Text
                </button>
                <button 
                  on:click={downloadText}
                  class="w-full px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl font-semibold hover:from-blue-400 hover:to-indigo-400 transition-all duration-200 transform hover:scale-105 shadow-lg flex items-center justify-center"
                >
                  💾 Download Text
                </button>
              </div>
            </div>
          {/if}
        </div>

        <!-- Results Section -->
        <div class="lg:col-span-8">
          {#if analysisPromise || ocrPromise}
            <div class="space-y-6">
              
              <!-- Analysis Results -->
              {#if analysisPromise}
                {#await analysisPromise}
                  <!-- Loading State -->
                  <div class="bg-white/10 backdrop-blur-lg rounded-3xl border border-white/20 p-8 shadow-2xl">
                    <div class="flex items-center justify-center h-64">
                      <div class="text-center">
                        <div class="relative mb-6">
                          <div class="w-24 h-24 border-4 border-purple-300/30 rounded-full"></div>
                          <div class="w-24 h-24 border-4 border-purple-500 border-t-transparent rounded-full animate-spin absolute top-0"></div>
                          <div class="w-16 h-16 border-4 border-pink-500/50 rounded-full animate-spin absolute top-4 left-4" style="animation-direction: reverse; animation-duration: 1.5s;"></div>
                        </div>
                        <h3 class="text-3xl font-bold text-white mb-3">🧠 AI Analysis in Progress</h3>
                        <p class="text-purple-200 text-lg">Examining every pixel with advanced computer vision...</p>
                      </div>
                    </div>
                  </div>
                {:then result}
                  <!-- Analysis Results -->
                  {#if result.error}
                    <div class="bg-red-500/20 backdrop-blur-lg rounded-3xl border border-red-400/30 p-8 shadow-2xl">
                      <div class="flex items-center text-red-200">
                        <svg class="w-12 h-12 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                        <div>
                          <h3 class="text-2xl font-bold">Analysis Failed</h3>
                          <p class="text-lg">{result.error}</p>
                        </div>
                      </div>
                    </div>
                  {:else}
                    <div class="space-y-6">
                      
                      <!-- Quick Stats -->
                      {#if result.metadata}
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div class="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-2xl border border-white/20 p-6 text-center transform hover:scale-105 transition-all duration-300">
                            <div class="text-4xl font-black text-white mb-2">{result.metadata.width}</div>
                            <div class="text-purple-200">Width (px)</div>
                          </div>
                          <div class="bg-gradient-to-br from-blue-500/20 to-cyan-500/20 backdrop-blur-lg rounded-2xl border border-white/20 p-6 text-center transform hover:scale-105 transition-all duration-300">
                            <div class="text-4xl font-black text-white mb-2">{result.metadata.height}</div>
                            <div class="text-blue-200">Height (px)</div>
                          </div>
                          <div class="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-lg rounded-2xl border border-white/20 p-6 text-center transform hover:scale-105 transition-all duration-300">
                            <div class="text-4xl font-black text-white mb-2">{result.metadata.format}</div>
                            <div class="text-green-200">Format</div>
                          </div>
                          <div class="bg-gradient-to-br from-yellow-500/20 to-orange-500/20 backdrop-blur-lg rounded-2xl border border-white/20 p-6 text-center transform hover:scale-105 transition-all duration-300">
                            <div class="text-4xl font-black text-white mb-2">{result.tags?.length || 0}</div>
                            <div class="text-yellow-200">AI Tags</div>
                          </div>
                        </div>
                      {/if}

                      <!-- Main Content Grid -->
                      <div class="grid md:grid-cols-2 gap-6">
                        
                        <!-- Description -->
                        {#if result.description?.captions?.length}
                          <div class="md:col-span-2 bg-gradient-to-br from-blue-500/20 to-purple-500/20 backdrop-blur-lg rounded-3xl border border-white/20 p-8 shadow-2xl">
                            <h3 class="text-2xl font-bold text-white mb-6 flex items-center">
                              <div class="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mr-4">
                                🎨
                              </div>
                              AI Generated Description
                            </h3>
                            {#each result.description.captions as caption}
                              <div class="bg-white/10 rounded-2xl p-6 mb-4 transform hover:scale-102 transition-all duration-300">
                                <p class="text-white text-xl leading-relaxed mb-4 font-medium">"{caption.text}"</p>
                                <div class="flex items-center justify-between">
                                  <span class="text-blue-200">AI Confidence</span>
                                  <span class={"px-4 py-2 " + getConfidenceColor(caption.confidence) + " rounded-full font-semibold border shadow-lg"}>
                                    {formatConfidence(caption.confidence)}
                                  </span>
                                </div>
                              </div>
                            {/each}
                          </div>
                        {/if}

                        <!-- Categories -->
                        {#if result.categories?.length}
                          <div class="bg-gradient-to-br from-purple-500/20 to-pink-500/20 backdrop-blur-lg rounded-3xl border border-white/20 p-6 shadow-2xl">
                            <h3 class="text-xl font-bold text-white mb-6 flex items-center">
                              <div class="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mr-3">
                                🏷️
                              </div>
                              Categories
                            </h3>
                            <div class="space-y-4">
                              {#each result.categories as category}
                                <div class="bg-white/10 rounded-xl p-5 transform hover:scale-102 transition-all duration-300">
                                  <div class="flex justify-between items-center mb-3">
                                    <span class="text-white font-semibold text-lg capitalize">{category.name.replace('_', ' ')}</span>
                                    <span class={"px-3 py-1 " + getConfidenceColor(category.score) + " rounded-full text-sm font-bold border"}>
                                      {formatConfidence(category.score)}
                                    </span>
                                  </div>
                                  <div class="w-full bg-white/20 rounded-full h-3 overflow-hidden">
                                    <div class="bg-gradient-to-r from-purple-400 to-pink-400 h-3 rounded-full transition-all duration-1000 shadow-lg" style="width: {getScoreWidth(category.score)}"></div>
                                  </div>
                                </div>
                              {/each}
                            </div>
                          </div>
                        {/if}

                        <!-- Objects -->
                        {#if result.objects?.length}
                          <div class="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-lg rounded-3xl border border-white/20 p-6 shadow-2xl">
                            <h3 class="text-xl font-bold text-white mb-6 flex items-center">
                              <div class="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center mr-3">
                                🎯
                              </div>
                              Detected Objects
                            </h3>
                            <div class="space-y-4 max-h-80 overflow-y-auto">
                              {#each result.objects as object}
                                <div class="bg-white/10 rounded-xl p-4 hover:bg-white/20 transition-all duration-200 transform hover:scale-102">
                                  <div class="flex items-center justify-between mb-3">
                                    <h4 class="text-white font-semibold capitalize text-lg">{object.object}</h4>
                                    <span class={"px-3 py-1 " + getConfidenceColor(object.confidence) + " rounded-full text-sm font-bold border"}>
                                      {formatConfidence(object.confidence)}
                                    </span>
                                  </div>
                                  <div class="grid grid-cols-2 gap-2 text-sm">
                                    <div class="text-emerald-200">
                                      <span class="font-medium">Position:</span> ({object.rectangle.x}, {object.rectangle.y})
                                    </div>
                                    <div class="text-emerald-200">
                                      <span class="font-medium">Size:</span> {object.rectangle.w} × {object.rectangle.h}
                                    </div>
                                  </div>
                                </div>
                              {/each}
                            </div>
                          </div>
                        {/if}

                      </div>

                      <!-- Tags Cloud -->
                      {#if result.tags?.length}
                        <div class="bg-gradient-to-br from-yellow-500/20 to-orange-500/20 backdrop-blur-lg rounded-3xl border border-white/20 p-8 shadow-2xl">
                          <h3 class="text-2xl font-bold text-white mb-6 flex items-center">
                            <div class="w-12 h-12 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl flex items-center justify-center mr-4">
                              🏃
                            </div>
                            Smart Tags ({result.tags.length} detected)
                          </h3>
                          <div class="flex flex-wrap gap-3">
                            {#each result.tags.slice(0, 20) as tag}
                              <div class="group relative">
                                <span class="inline-flex items-center px-5 py-3 bg-white/10 hover:bg-white/20 border border-white/30 rounded-full text-white font-semibold transition-all duration-200 cursor-pointer transform hover:scale-105 shadow-lg">
                                  {tag.name}
                                  <span class={"ml-3 px-2 py-1 bg-white/20 rounded-full text-xs font-bold " + (tag.confidence > 0.8 ? 'text-green-300' : tag.confidence > 0.6 ? 'text-yellow-300' : 'text-red-300')}>
                                    {formatConfidence(tag.confidence)}
                                  </span>
                                </span>
                              </div>
                            {/each}
                          </div>
                        </div>
                      {/if}

                      <!-- Colors -->
                      {#if result.color}
                        <div class="bg-gradient-to-br from-pink-500/20 to-rose-500/20 backdrop-blur-lg rounded-3xl border border-white/20 p-8 shadow-2xl">
                          <h3 class="text-2xl font-bold text-white mb-6 flex items-center">
                            <div class="w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl flex items-center justify-center mr-4">
                              🎨
                            </div>
                            Color Palette Analysis
                          </h3>
                          <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div class="bg-white/10 rounded-2xl p-6 text-center transform hover:scale-105 transition-all duration-300">
                              <div class="w-20 h-20 mx-auto rounded-full border-4 border-white/30 mb-4 shadow-xl" style="background-color: #{result.color.accentColor}"></div>
                              <div class="text-white font-bold text-lg">Accent</div>
                              <div class="text-pink-200 font-mono">#{result.color.accentColor}</div>
                            </div>
                            <div class="bg-white/10 rounded-2xl p-6 text-center transform hover:scale-105 transition-all duration-300">
                              <div class="text-4xl mb-4">🎭</div>
                              <div class="text-white font-bold text-lg">Foreground</div>
                              <div class="text-pink-200 capitalize">{result.color.dominantColorForeground}</div>
                            </div>
                            <div class="bg-white/10 rounded-2xl p-6 text-center transform hover:scale-105 transition-all duration-300">
                              <div class="text-4xl mb-4">🖼️</div>
                              <div class="text-white font-bold text-lg">Background</div>
                              <div class="text-pink-200 capitalize">{result.color.dominantColorBackground}</div>
                            </div>
                            <div class="bg-white/10 rounded-2xl p-6 text-center transform hover:scale-105 transition-all duration-300">
                              <div class="text-4xl mb-4">{result.color.isBwImg ? '⚫' : '🌈'}</div>
                              <div class="text-white font-bold text-lg">Type</div>
                              <div class="text-pink-200">{result.color.isBwImg ? 'B&W' : 'Color'}</div>
                            </div>
                          </div>
                        </div>
                      {/if}
                    </div>
                  {/if}
                {:catch error}
                  <!-- Error State -->
                  <div class="bg-red-500/20 backdrop-blur-lg rounded-3xl border border-red-400/30 p-8 shadow-2xl">
                    <div class="flex items-center text-red-200">
                      <svg class="w-12 h-12 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                      <div>
                        <h3 class="text-2xl font-bold">Analysis Failed</h3>
                        <p class="text-lg">{error.message}</p>
                        <button 
                          on:click={reanalyze}
                          class="mt-4 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-colors transform hover:scale-105"
                        >
                          Try Again
                        </button>
                      </div>
                    </div>
                  </div>
                {/await}
              {/if}

              <!-- OCR Results -->
              {#if ocrPromise}
                {#await ocrPromise}
                  <!-- OCR Loading State -->
                  <div class="bg-white/10 backdrop-blur-lg rounded-3xl border border-white/20 p-8 shadow-2xl">
                    <div class="flex items-center justify-center h-32">
                      <div class="text-center">
                        <div class="flex justify-center mb-4">
                          <div class="w-8 h-8 bg-green-500 rounded-full animate-pulse mr-2"></div>
                          <div class="w-8 h-8 bg-blue-500 rounded-full animate-pulse mr-2" style="animation-delay: 0.5s;"></div>
                          <div class="w-8 h-8 bg-purple-500 rounded-full animate-pulse" style="animation-delay: 1s;"></div>
                        </div>
                        <h3 class="text-2xl font-bold text-white mb-2">🔤 OCR Text Extraction</h3>
                        <p class="text-purple-200">Scanning for text content...</p>
                      </div>
                    </div>
                  </div>
                {:then ocrResult}
                  <!-- OCR Results -->
                  {#if ocrResult.error}
                    <div class="bg-orange-500/20 backdrop-blur-lg rounded-3xl border border-orange-400/30 p-8 shadow-2xl">
                      <div class="flex items-center text-orange-200">
                        <svg class="w-8 h-8 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                        </svg>
                        <div>
                          <h3 class="text-xl font-bold">OCR Processing Issue</h3>
                          <p>{ocrResult.error}</p>
                        </div>
                      </div>
                    </div>
                  {:else if ocrResult?.regions?.length > 0}
                    <!-- Text Found -->
                    <div class="bg-gradient-to-br from-emerald-500/20 to-teal-500/20 backdrop-blur-lg rounded-3xl border border-white/20 p-8 shadow-2xl">
                      <h3 class="text-2xl font-bold text-white mb-6 flex items-center">
                        <div class="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center mr-4">
                          📄
                        </div>
                        Extracted Text ({ocrResult.regions.length} regions found)
                      </h3>
                      
                      {#if ocrResult.regions.length > 0}
                        {extractedText = ocrResult.regions
                          .flatMap((region: any) =>
                            region.lines.map((line: any) =>
                              line.words.map((w: any) => w.text).join(" ")
                            )
                          )
                          .join("\n")}
                      {/if}

                      <div class="space-y-6">
                        <!-- Extracted Text Display -->
                        <div class="bg-white/10 rounded-2xl p-6">
                          <h4 class="text-white font-semibold mb-4 flex items-center">
                            <span class="text-2xl mr-2">📝</span>
                            Full Text Content
                          </h4>
                          <textarea
                            bind:value={extractedText}
                            rows="12"
                            class="w-full p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                            placeholder="Extracted text will appear here..."
                          ></textarea>
                          <div class="flex justify-between items-center mt-4 text-sm text-emerald-200">
                            <span>{extractedText.length} characters • {extractedText.split('\n').length} lines</span>
                            <div class="flex gap-2">
                              <button 
                                on:click={copyText}
                                class="px-4 py-2 bg-emerald-500/80 hover:bg-emerald-500 text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105"
                              >
                                📋 Copy
                              </button>
                              <button 
                                on:click={downloadText}
                                class="px-4 py-2 bg-blue-500/80 hover:bg-blue-500 text-white rounded-lg font-medium transition-all duration-200 transform hover:scale-105"
                              >
                                💾 Download
                              </button>
                            </div>
                          </div>
                        </div>

                        <!-- Text Regions Breakdown -->
                        <div class="bg-white/5 rounded-2xl p-6">
                          <h4 class="text-white font-semibold mb-4 flex items-center">
                            <span class="text-2xl mr-2">🗺️</span>
                            Text Regions Detected
                          </h4>
                          <div class="grid gap-4 max-h-80 overflow-y-auto">
                            {#each ocrResult.regions as region, i}
                              <div class="bg-white/10 rounded-xl p-4 border border-white/20">
                                <div class="flex justify-between items-center mb-3">
                                  <h5 class="text-emerald-200 font-semibold">Region {i + 1}</h5>
                                  <span class="px-3 py-1 bg-emerald-500/20 text-emerald-200 rounded-full text-sm font-medium">
                                    {region.lines.length} lines
                                  </span>
                                </div>
                                <div class="space-y-2">
                                  {#each region.lines as line, lineIndex}
                                    <div class="bg-white/5 rounded-lg p-3">
                                      <div class="flex items-center justify-between mb-2">
                                        <span class="text-teal-200 text-sm font-medium">Line {lineIndex + 1}</span>
                                        <span class="text-xs text-gray-400">
                                          {line.words.length} words
                                        </span>
                                      </div>
                                      <p class="text-white">
                                        {line.words.map((w: any) => w.text).join(" ")}
                                      </p>
                                      <div class="mt-2 text-xs text-gray-400">
                                        Position: ({line.boundingBox.join(", ")})
                                      </div>
                                    </div>
                                  {/each}
                                </div>
                              </div>
                            {/each}
                          </div>
                        </div>
                      </div>
                    </div>
                  {:else}
                    <!-- No Text Found -->
                    <div class="bg-gray-500/20 backdrop-blur-lg rounded-3xl border border-gray-400/30 p-8 shadow-2xl text-center">
                      <div class="text-6xl mb-4">🔍</div>
                      <h3 class="text-2xl font-bold text-white mb-3">No Text Detected</h3>
                      <p class="text-gray-300 text-lg">The AI couldn't find any readable text in this image.</p>
                      <p class="text-gray-400 mt-2">Try uploading an image with clearer text content.</p>
                    </div>
                  {/if}
                {:catch error}
                  <!-- OCR Error State -->
                  <div class="bg-red-500/20 backdrop-blur-lg rounded-3xl border border-red-400/30 p-8 shadow-2xl">
                    <div class="flex items-center text-red-200">
                      <svg class="w-8 h-8 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                      <div>
                        <h3 class="text-xl font-bold">OCR Failed</h3>
                        <p>{error.message}</p>
                      </div>
                    </div>
                  </div>
                {/await}
              {/if}
            </div>
          {:else}
            <!-- Welcome State -->
            <div class="bg-white/5 backdrop-blur-lg rounded-3xl border border-white/20 p-16 text-center shadow-2xl">
              <div class="max-w-2xl mx-auto">
                <div class="text-8xl mb-8 animate-bounce">🚀</div>
                <h3 class="text-4xl font-black text-white mb-6 bg-gradient-to-r from-white to-purple-200 bg-clip-text ">
                  Ready to Unlock Your Image's Secrets?
                </h3>
                <p class="text-purple-200 text-xl leading-relaxed mb-8">
                  Upload any image and watch our advanced AI instantly analyze every detail - from objects and colors to extracting readable text with precision OCR technology.
                </p>
                <div class="grid md:grid-cols-3 gap-6 text-center">
                  <div class="bg-white/5 rounded-2xl p-6">
                    <div class="text-4xl mb-3">🧠</div>
                    <h4 class="text-white font-bold mb-2">Smart Analysis</h4>
                    <p class="text-purple-300 text-sm">AI identifies objects, scenes, and generates descriptions</p>
                  </div>
                  <div class="bg-white/5 rounded-2xl p-6">
                    <div class="text-4xl mb-3">🔤</div>
                    <h4 class="text-white font-bold mb-2">OCR Extraction</h4>
                    <p class="text-purple-300 text-sm">Extracts and digitizes any text found in images</p>
                  </div>
                  <div class="bg-white/5 rounded-2xl p-6">
                    <div class="text-4xl mb-3">⚡</div>
                    <h4 class="text-white font-bold mb-2">Instant Results</h4>
                    <p class="text-purple-300 text-sm">Get comprehensive analysis in seconds</p>
                  </div>
                </div>
              </div>
            </div>
          {/if}
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
  
  * {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
  }
  
  .scale-102 {
    transform: scale(1.02);
  }
  
  /* Custom scrollbar for text areas */
  textarea::-webkit-scrollbar,
  .overflow-y-auto::-webkit-scrollbar {
    width: 8px;
  }
  
  textarea::-webkit-scrollbar-track,
  .overflow-y-auto::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
  }
  
  textarea::-webkit-scrollbar-thumb,
  .overflow-y-auto::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 4px;
  }
  
  textarea::-webkit-scrollbar-thumb:hover,
  .overflow-y-auto::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
  }
</style>