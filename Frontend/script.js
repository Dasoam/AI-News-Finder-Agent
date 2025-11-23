/* ==============================================
   AI News Finder - Main Script
   Optimized and DRY principles applied
   ============================================== */

// ==================== STORAGE UTILITIES ====================
const Storage = {
    save: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
    load: (key, fallback = null) => {
        const val = localStorage.getItem(key);
        if (!val) return fallback;
        try {
            return JSON.parse(val);
        } catch {
            return fallback;
        }
    },
    saveSession: (key, value) => sessionStorage.setItem(key, value),
    getSession: (key) => sessionStorage.getItem(key)
};

// ==================== UI UTILITIES ====================
const UI = {
    show: (id) => document.getElementById(id)?.classList.remove('hidden'),
    hide: (id) => document.getElementById(id)?.classList.add('hidden'),
    toggle: (id) => document.getElementById(id)?.classList.toggle('hidden'),

    showToast: (msg, duration = 3000) => {
        const toast = document.getElementById("toast");
        toast.textContent = msg;
        toast.classList.remove("hidden");
        setTimeout(() => toast.classList.add("hidden"), duration);
    },

    setStatus: (statusId, text, type = 'default') => {
        const el = document.getElementById(statusId);
        if (!el) return;

        const styles = {
            default: 'bg-gray-100 text-gray-600',
            checking: 'bg-yellow-100 text-yellow-700',
            valid: 'bg-green-100 text-green-700',
            invalid: 'bg-red-100 text-red-700',
            error: 'bg-red-100 text-red-700'
        };

        el.textContent = text;
        el.className = `ml-2 px-3 py-1 rounded-lg text-sm ${styles[type] || styles.default}`;
    }
};

// ==================== API UTILITIES ====================
const API = {
    call: async (endpoint, data) => {
        try {
            const response = await fetch(`${CONFIG.backendUrl}${endpoint}`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(data)
            });

            const result = await response.json();

            // Check for errors
            if (!response.ok) {
                const error = new Error(result.error || result.detail || 'Request failed');
                error.response = result;
                throw error;
            }

            return result;
        } catch (err) {
            console.error(`API Error (${endpoint}):`, err);
            if (err.response) {
                throw err;
            }
            const error = new Error(err.message || "Network error");
            throw error;
        }
    },


    healthCheck: async (callback) => {
        const poll = async () => {
            try {
                const response = await fetch(`${CONFIG.backendUrl}/health`);
                const data = await response.json();
                if (data.status === "ok") {
                    callback(true);
                } else {
                    setTimeout(poll, 2000);
                }
            } catch {
                setTimeout(poll, 2000);
            }
        };
        poll();
    }
};

// ==================== INTRO SCREEN MANAGER ====================
const IntroScreen = {
    show: () => {
        UI.show('introScreen');
        UI.hide('mainDashboard');
    },

    hide: () => {
        UI.hide('introScreen');
    },

    init: () => {
        if (!Storage.load("firstLaunchAccepted", false)) {
            IntroScreen.show();

            document.getElementById("agreeBtn").onclick = () => {
                Storage.save("firstLaunchAccepted", true);
                IntroScreen.hide();
                LoadingScreen.show();

                API.healthCheck((ready) => {
                    if (ready) {
                        LoadingScreen.hide();
                        UI.show('mainDashboard');
                    }
                });
            };
        } else {
            UI.hide('introScreen');
            UI.show('mainDashboard');
        }
    }
};

// ==================== LOADING SCREEN MANAGER ====================
const LoadingScreen = {
    interval: null,

    show: () => {
        const funnyLineEl = document.getElementById("funnyLine");
        UI.show('backendLoadingScreen');

        let idx = 0;
        funnyLineEl.textContent = CONFIG.funnyLines[idx];

        LoadingScreen.interval = setInterval(() => {
            idx = (idx + 1) % CONFIG.funnyLines.length;
            funnyLineEl.textContent = CONFIG.funnyLines[idx];
        }, 2000);

        document.getElementById("devSkipBtn").onclick = () => {
            LoadingScreen.hide();
            UI.show('mainDashboard');
            UI.showToast("[DEV] backend wait skipped");
        };
    },

    hide: () => {
        UI.hide('backendLoadingScreen');
        if (LoadingScreen.interval) {
            clearInterval(LoadingScreen.interval);
            LoadingScreen.interval = null;
        }
    }
};

// ==================== MODAL MANAGER ====================
const Modal = {
    init: () => {
        document.getElementById("howToBtn").onclick = () => Modal.show();
        document.getElementById("closeModalBtn").onclick = () => Modal.hide();
        document.getElementById("closeModalBtn2").onclick = () => Modal.hide();

        // Populate video tutorials
        const container = document.getElementById("videoTutorials");
        CONFIG.videoTutorials.forEach(video => {
            const div = document.createElement('div');
            div.innerHTML = `
                <h4 class="font-semibold text-gray-800 mb-2">${video.title}</h4>
                <div class="video-container">
                    <iframe src="${video.url}" allowfullscreen></iframe>
                </div>
            `;
            container.appendChild(div);
        });
    },

    show: () => UI.show('howToModal'),
    hide: () => UI.hide('howToModal')
};

// ==================== FILTERS MANAGER (REDESIGNED) ====================
const FiltersManager = {
    init: () => {
        const container = document.getElementById("filtersContainer");

        // Create Sort By filter with new design
        const sortDiv = document.createElement('div');
        sortDiv.className = "filter-card";
        sortDiv.innerHTML = `
            <div class="filter-icon">🔄</div>
            <label class="filter-label">Sort By</label>
            <select id="sortBy" class="filter-select">
                <option value="Relevance">Relevance</option>
                <option value="Popularity">Popularity</option>
                <option value="Freshness" selected>Freshness</option>
                <option value="Publisher credibility">Publisher Credibility</option>
                <option value="AI relevance ranking">AI Relevance Ranking</option>
                <option value="Social media engagement">Social Media Engagement</option>
            </select>
        `;

        // Create Time Range filter with new design
        const timeDiv = document.createElement('div');
        timeDiv.className = "filter-card";
        timeDiv.innerHTML = `
            <div class="filter-icon">⏰</div>
            <label class="filter-label">Time Range</label>
            <select id="timeRange" class="filter-select">
                <option value="Anytime">Anytime</option>
                <option value="Morning">Morning (5am-12pm)</option>
                <option value="Afternoon">Afternoon (12pm-5pm)</option>
                <option value="Evening">Evening (5pm-9pm)</option>
                <option value="Night">Night (9pm-5am)</option>
            </select>
        `;

        // Create Language filter with new design
        const langDiv = document.createElement('div');
        langDiv.className = "filter-card";
        langDiv.innerHTML = `
            <div class="filter-icon">🌐</div>
            <label class="filter-label">Language</label>
            <select id="language" class="filter-select">
                ${CONFIG.languages.map(lang =>
            `<option value="${lang.code}" ${lang.code === CONFIG.defaultSettings.language ? 'selected' : ''}>${lang.name}</option>`
        ).join('')}
            </select>
        `;

        container.appendChild(sortDiv);
        container.appendChild(timeDiv);
        container.appendChild(langDiv);

        // Load saved preferences
        document.getElementById("sortBy").value = Storage.load("sortBy", CONFIG.defaultSettings.sortBy);
        document.getElementById("timeRange").value = Storage.load("timeRange", CONFIG.defaultSettings.timeRange);
        document.getElementById("language").value = Storage.load("language", CONFIG.defaultSettings.language);

        // Save on change
        ["sortBy", "timeRange", "language"].forEach(id => {
            document.getElementById(id).onchange = (e) => Storage.save(id, e.target.value);
        });
    },

    getLanguage: () => document.getElementById("language")?.value || CONFIG.defaultSettings.language
};


// ==================== TOPIC MANAGER ====================
const TopicManager = {
    init: () => {
        const container = document.getElementById("topicChips");

        CONFIG.topics.forEach(topic => {
            const chip = document.createElement("button");
            chip.textContent = topic;
            chip.className = "topic-chip px-4 py-2 rounded-lg bg-white border border-gray-200 text-sm font-medium";
            chip.dataset.topic = topic;
            chip.onclick = () => TopicManager.handleChipClick(chip);
            container.appendChild(chip);
        });

        // Add topic limit indicator
        const indicator = document.createElement("div");
        indicator.id = "topicLimitIndicator";
        indicator.className = "topic-limit-indicator";
        indicator.textContent = `Select up to ${CONFIG.maxTopicsAllowed} topics`;

        // Insert indicator after chips container
        const topicsSection = container.parentElement;
        const existingText = topicsSection.querySelector('p');
        if (existingText) {
            existingText.insertAdjacentElement('beforebegin', indicator);
        } else {
            topicsSection.appendChild(indicator);
        }

        // Restore saved or default to Trending
        const saved = Storage.load("selectedTopics");
        if (!saved || saved.length === 0) {
            document.querySelector(".topic-chip[data-topic='Trending']")?.click();
        } else {
            document.querySelectorAll(".topic-chip").forEach(chip => {
                if (saved.includes(chip.dataset.topic)) {
                    chip.classList.add("active");
                }
            });
            TopicManager.updateLimitIndicator();
        }
    },

    handleChipClick: (chip) => {
        const isActive = chip.classList.contains("active");
        const selectedCount = document.querySelectorAll(".topic-chip.active").length;

        if (isActive) {
            // Always allow deselection
            chip.classList.remove("active");
            TopicManager.enableAllChips();
        } else {
            // Check if limit reached
            if (selectedCount >= CONFIG.maxTopicsAllowed) {
                UI.showToast(`Maximum ${CONFIG.maxTopicsAllowed} topics allowed!`);
                return;
            }
            chip.classList.add("active");

            // Disable remaining chips if limit reached
            if (selectedCount + 1 >= CONFIG.maxTopicsAllowed) {
                TopicManager.disableInactiveChips();
            }
        }

        TopicManager.save();
        TopicManager.updateLimitIndicator();
    },

    updateLimitIndicator: () => {
        const indicator = document.getElementById("topicLimitIndicator");
        if (!indicator) return;

        const selectedCount = document.querySelectorAll(".topic-chip.active").length;
        const remaining = CONFIG.maxTopicsAllowed - selectedCount;

        if (remaining === 0) {
            indicator.textContent = `✓ Maximum ${CONFIG.maxTopicsAllowed} topics selected`;
            indicator.classList.add('limit-reached');
        } else if (selectedCount === 0) {
            indicator.textContent = `Select up to ${CONFIG.maxTopicsAllowed} topics`;
            indicator.classList.remove('limit-reached');
        } else {
            indicator.textContent = `${selectedCount} selected • ${remaining} more allowed`;
            indicator.classList.remove('limit-reached');
        }
    },

    disableInactiveChips: () => {
        document.querySelectorAll(".topic-chip:not(.active)").forEach(chip => {
            chip.classList.add("disabled");
        });
    },

    enableAllChips: () => {
        document.querySelectorAll(".topic-chip").forEach(chip => {
            chip.classList.remove("disabled");
        });
    },

    save: () => {
        const selected = Array.from(document.querySelectorAll(".topic-chip.active"))
            .map(chip => chip.dataset.topic);
        Storage.save("selectedTopics", selected);
    },

    getSelected: () => Storage.load("selectedTopics", [])
};


// ==================== DATE MANAGER ====================
const DateManager = {
    init: () => {
        // Block future dates
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const maxDate = yesterday.toISOString().substr(0, 10);

        document.getElementById("startDate").max = maxDate;
        document.getElementById("endDate").max = maxDate;

        DateManager.setToday();
        document.querySelectorAll(".date-preset-btn").forEach(btn => {
            btn.onclick = () => DateManager.setPreset(btn.dataset.preset);
        });
    },


    setToday: () => {
        // Set to yesterday (Gemini doesn't have today's data yet)
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().substr(0, 10);

        const weekAgo = new Date(yesterday);
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekAgoStr = weekAgo.toISOString().substr(0, 10);

        document.getElementById("startDate").value = weekAgoStr;
        document.getElementById("endDate").value = yesterdayStr;
    },


    setPreset: (preset) => {
        const daysMap = {
            'today': 0,
            '24h': 1,
            '3d': 3,
            '7d': 7,
            '30d': 30
        };

        const days = daysMap[preset] || 0;
        const end = new Date().toISOString().substr(0, 10);
        const start = days === 0 ? end :
            new Date(Date.now() - days * 86400000).toISOString().substr(0, 10);

        document.getElementById("startDate").value = start;
        document.getElementById("endDate").value = end;

        // Highlight active preset
        document.querySelectorAll(".date-preset-btn").forEach(b => b.classList.remove('active'));
        event.target.classList.add('active');
    },

    getRange: () => ({
        start: document.getElementById("startDate").value,
        end: document.getElementById("endDate").value
    })
};

// ==================== FORMAT MANAGER ====================
const FormatManager = {
    init: () => {
        const selector = document.getElementById("outputFormat");
        const preview = document.getElementById("formatPreview");
        const previewContent = document.getElementById("formatPreviewContent");
        const customSection = document.getElementById("customFormatSection");

        selector.value = Storage.load("outputFormat", CONFIG.defaultSettings.outputFormat);

        selector.onchange = (e) => {
            const format = e.target.value;
            Storage.save("outputFormat", format);

            if (CONFIG.formatPreviews[format]) {
                previewContent.textContent = CONFIG.formatPreviews[format];
                preview.classList.remove("hidden");
                customSection.classList.add("hidden");
            } else if (format === "custom") {
                preview.classList.add("hidden");
                customSection.classList.remove("hidden");
            } else {
                preview.classList.add("hidden");
                customSection.classList.add("hidden");
            }
        };

        // Trigger initial preview
        selector.dispatchEvent(new Event('change'));

        // Custom format
        document.getElementById("customFormatArea").value = Storage.load("customFormat", "");
        document.getElementById("saveCustomFormat").onclick = () => {
            const txt = document.getElementById("customFormatArea").value;
            Storage.save("customFormat", txt);
            UI.showToast("Custom format saved!");
        };
    },

    getCurrent: () => document.getElementById("outputFormat").value,
    getCustom: () => document.getElementById("customFormatArea").value
};

// ==================== API KEY MANAGER ====================
const APIKeyManager = {
    init: () => {
        const input = document.getElementById("apiKeyInput");
        const btn = document.getElementById("validateKeyBtn");

        // Restore saved key
        const saved = Storage.getSession("geminiApiKey");
        if (saved) input.value = saved;

        btn.onclick = () => APIKeyManager.validate();
    },

    validate: async () => {
        const input = document.getElementById("apiKeyInput");
        const key = input.value.trim();

        if (!key) {
            UI.setStatus('keyStatus', 'Not checked', 'default');
            UI.showToast("Please enter your Gemini API key.");
            return;
        }

        Storage.saveSession("geminiApiKey", key);
        UI.setStatus('keyStatus', 'Checking…', 'checking');

        try {
            const data = await API.call("/validate-key", {api_key: key});

            if (data.valid) {
                UI.setStatus('keyStatus', '✓ Valid', 'valid');
                UI.showToast("API key validated successfully!");
            } else {
                UI.setStatus('keyStatus', '✗ Invalid', 'invalid');
                UI.showToast("Invalid API key. Please check and try again.");
            }
        } catch {
            UI.setStatus('keyStatus', 'Error', 'error');
            UI.showToast("Could not validate key. Check backend connection.");
        }
    },

    get: () => document.getElementById("apiKeyInput").value.trim()
};

// ==================== NEWS GENERATOR ====================
const NewsGenerator = {
    init: () => {
        document.getElementById("runBtn").onclick = () => NewsGenerator.generate();
    },

    generate: async () => {
        const key = APIKeyManager.get();
        if (!key) {
            UI.showToast("Please enter your Gemini API key first.");
            return;
        }

        // Check if key is validated
        const keyStatus = document.getElementById("keyStatus");
        if (!keyStatus || !keyStatus.textContent.includes("Valid")) {
            UI.showToast("Please validate your API key first!");
            return;
        }

        const topics = TopicManager.getSelected();
        if (!topics.length) {
            UI.showToast("Select at least one topic.");
            return;
        }

        const payload = {
            api_key: key,
            topics,
            limit: CONFIG.defaultSettings.limit,
            sort_by: document.getElementById("sortBy").value,
            date_range: DateManager.getRange(),
            time_range: document.getElementById("timeRange").value,
            output_format: FormatManager.getCurrent(),
            custom_format: FormatManager.getCurrent() === "custom" ? FormatManager.getCustom() : "",
            language: FiltersManager.getLanguage() // NEW: Language parameter
        };

        Storage.save("lastPayload", payload);

        UI.show('loaderArea');
        UI.hide('resultsPlaceholder');
        document.getElementById("newsResults").innerHTML = "";

        try {
            const data = await API.call("/generate-news", payload);

            // ✅ Parse raw_response into articles array
            if (data.raw_response && typeof data.raw_response === 'string') {
                try {
                    // console.log("Raw response received, parsing...");
                    const parsed = JSON.parse(data.raw_response);

                    if (Array.isArray(parsed)) {
                        data.articles = parsed;
                        data.metadata.total_returned = parsed.length;
                        // console.log(`✅ Successfully parsed ${parsed.length} articles`);
                    } else if (parsed.articles && Array.isArray(parsed.articles)) {
                        data.articles = parsed.articles;
                        data.metadata.total_returned = parsed.articles.length;
                        // console.log(`✅ Successfully parsed ${parsed.articles.length} articles`);
                    }
                } catch (e) {
                    console.error("❌ JSON parse error:", e);
                    // console.log("Raw response:", data.raw_response.substring(0, 500));
                }
            }

            // If still no articles, show message
            // if (!data.articles || data.articles.length === 0) {
            //     UI.showToast("No articles found. Try adjusting your search criteria.");
            // } else {
            //     UI.showToast(`Successfully generated ${data.articles.length} articles!`);
            // }
            if (data.raw_response.length === 0) {
                UI.showToast("No articles found. Try adjusting your search criteria.");
            } else {
                UI.showToast(`Successfully generated articles!`);
            }

            ResultsRenderer.render(data);


        } catch (error) {
            console.error("Generation error:", error);

            // Display error in results section
            const container = document.getElementById("newsResults");
            if (container) {
                let errorMessage = "Failed to generate news. Please try again.";
                let errorDetail = "";

                // Try to extract error message from response
                if (error.response) {
                    const errorData = error.response;
                    if (errorData.error) {
                        errorMessage = errorData.error;
                    }
                    if (errorData.detail) {
                        errorDetail = errorData.detail.replace(/^\d+:\s*/, ''); // Remove "400: " prefix
                    }
                } else if (error.message) {
                    errorMessage = error.message;
                }

                container.innerHTML = `
            <div class="glass-card p-6 rounded-xl border-l-4 border-red-500 bg-red-50">
                <div class="flex items-start">
                    <div class="flex-shrink-0">
                        <svg class="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                        </svg>
                    </div>
                    <div class="ml-3 flex-1">
                        <h3 class="text-lg font-semibold text-red-800 mb-2">Error</h3>
                        <p class="text-red-700 mb-2">${errorMessage}</p>
                        ${errorDetail ? `<p class="text-sm text-red-600">${errorDetail}</p>` : ''}
                        <div class="mt-4">
                            <button onclick="location.reload()" class="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium">
                                Try Again
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
            }

            UI.showToast(errorMessage, 5000);
        } finally {
            UI.hide('loaderArea');
        }
    }
};

// ==================== RESULTS RENDERER ====================
const ResultsRenderer = {
    render: (data) => {
        const container = document.getElementById("newsResults");
        container.innerHTML = "";

        // Try to parse raw_response if articles is empty
        if ((!data.articles || data.articles.length === 0) && data.raw_response) {
            try {
                // Attempt to parse as JSON
                const parsed = JSON.parse(data.raw_response);
                if (Array.isArray(parsed)) {
                    data.articles = parsed;
                    // console.log("✅ Parsed JSON array from raw_response:", data.articles.length, "articles");
                } else if (parsed.articles && Array.isArray(parsed.articles)) {
                    data.articles = parsed.articles;
                    // console.log("✅ Parsed JSON object from raw_response:", data.articles.length, "articles");
                }
            } catch (e) {
                // Not JSON - it's plain text (twitter, linkedin, blog, etc)
                // console.log("📝 Raw response is plain text, displaying as formatted content");
                ResultsRenderer.renderFormattedText(data.raw_response, container);
                return;
            }
        }

        // Check again if we have articles after parsing
        if (!data?.articles?.length) {
            container.innerHTML = '<div class="text-center py-8 text-gray-500 text-sm sm:text-base">No results found. Try adjusting your filters.</div>';
            return;
        }

        // Render articles
        data.articles.forEach((article, idx) => ResultsRenderer.renderArticle(article, idx, container));
    },

    renderFormattedText: (rawText, container) => {
        // Split by separator (━━━ or ---) to create individual cards
        const separator = rawText.includes('━━━━━━━━━━━━') ? /\n━━━━━━━━━━━━━━━━━━━━━━\n/ : /\n---\n/;
        const items = rawText.split(separator).filter(item => item.trim());

        items.forEach((item, idx) => {
            const card = document.createElement("div");
            card.className = "glass-card p-6 rounded-xl hover:shadow-lg transition mb-4";
            card.innerHTML = `
                <div class="prose prose-sm sm:prose-base max-w-none">
                    <div class="formatted-content">${ResultsRenderer.formatMarkdownText(item.trim())}</div>
                </div>
            `;
            container.appendChild(card);
        });
    },

    formatMarkdownText: (text) => {
        // Convert markdown-like formatting to HTML
        return text
            .replace(/^## (.+)$/gm, '<h2 class="text-2xl font-bold mb-3 text-gray-900">$1</h2>')
            .replace(/^\*\*(.+?)\*\*\s*\|\s*\*(.+?)\*\s*\|\s*By\s+(.+?)$/gm,
                '<div class="text-sm text-gray-600 mb-3"><span class="font-semibold">$1</span> | <span class="italic">$2</span> | By $3</div>')
            .replace(/^\*\*Key Takeaways:\*\*$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2 text-gray-800">Key Takeaways:</h3>')
            .replace(/^\*\*Related Topics:\*\*\s+(.+)$/gm, '<div class="mt-4"><span class="font-semibold text-gray-700">Related Topics:</span> <span class="text-indigo-600">$1</span></div>')
            .replace(/^- (.+)$/gm, '<li class="ml-4">$1</li>')
            .replace(/📖 Read full article: \[(.*?)\]\((.*?)\)/g, '<div class="mt-4"><a href="$2" target="_blank" rel="noopener noreferrer" class="inline-flex items-center text-indigo-600 hover:text-indigo-800 hover:underline font-medium">📖 Read full article →</a></div>')
            .replace(/🔗 (https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-indigo-600 hover:underline break-all">$1</a>')
            .replace(/\n\n/g, '</p><p class="mb-3">')
            .replace(/^(.)/gm, '<p class="mb-3">$1')
            .replace(/<p class="mb-3"><h/g, '<h')
            .replace(/<p class="mb-3"><div/g, '<div')
            .replace(/<p class="mb-3"><li/g, '<li');
    },


    renderArticle: (article, idx, container) => {
        const card = document.createElement("div");
        card.className = "glass-card p-4 sm:p-6 rounded-xl hover:shadow-lg transition";

        const format = FormatManager.getCurrent();
        let content = '';

        if (format === "custom") {
            content = ResultsRenderer.renderCustom(article);
        } else if (format === "default_json") {
            content = ResultsRenderer.renderJsonCard(article);  // ← THIS LINE!
        } else {
            content = ResultsRenderer.renderStandard(article);
        }

        card.innerHTML = content;
        card.appendChild(ResultsRenderer.createActions(article, idx));
        container.appendChild(card);
    },


    renderJsonCard: (article) => {
        // console.log("Rendering article:", article.title);

        // Parse summary - handle both \n and \\n
        const summaryText = article.summary || 'No summary available';
        const summaryLines = summaryText
            .replace(/\\n/g, '\n')  // Convert \\n to actual newlines
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
                const cleanLine = line.replace(/^[•\-\*]\s*/, '').trim();
                return cleanLine ? `<p>${cleanLine}</p>` : '';
            })
            .filter(line => line)
            .join('');

        return `
        <div class="article-card-json">
            <div class="article-header-json">
                <span class="category-badge">${article.category || 'News'}</span>
                <span class="credibility-badge">⭐ ${article.credibility_score || 'N/A'}/10</span>
            </div>

            <h3 class="article-title-json">${article.title || 'Untitled'}</h3>

            <div class="article-meta-json">
                <span>📰 ${article.source || 'Unknown'}</span>
                <span>✍️ ${article.author || 'Staff'}</span>
                <span>📅 ${new Date(article.datetime).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        })}</span>
            </div>

            <div class="article-summary-json">
                ${summaryLines}
            </div>

            ${article.hashtags && article.hashtags.length > 0 ? `
                <div class="article-tags-json">
                    ${article.hashtags.map(tag => `
                        <span class="tag-json">${tag.startsWith('#') ? tag : '#' + tag}</span>
                    `).join('')}
                </div>
            ` : ''}

            ${article.link ? `
                 <div class="article-link-section">
        <a href="${article.link}" target="_blank" rel="noopener noreferrer" class="read-more-link">
            Read Full Article →
        </a>
        <p class="text-xs text-gray-500 mt-2">⚠️ Link may not be accurate - search "${article.title}" for the actual article</p>
    </div>
            ` : ''}
    
    <a href="https://www.google.com/search?q=${encodeURIComponent(article.title + ' ' + article.source)}" 
   target="_blank" 
   rel="noopener noreferrer" 
   class="read-more-link">
    🔍 Search for this article on Google →
</a>

        </div>
    `;
    },

    renderStandard: (article) => `
        <h3 class="text-lg sm:text-xl font-bold text-gray-800 mb-2">${article.title || 'Untitled'}</h3>
        <div class="text-xs sm:text-sm text-gray-500 mb-3">
            ${article.datetime || ''} ${article.source ? '• ' + article.source : ''}
        </div>
        ${article.summary ? `<div class="text-sm sm:text-base text-gray-700 mb-3">${article.summary}</div>` : ''}
        ${article.link ? `<a href="${article.link}" target="_blank" class="text-indigo-600 hover:underline text-xs sm:text-sm">Read full article →</a>` : ''}
        ${article.hashtags?.length ? `
            <div class="mt-3 flex flex-wrap gap-2">
                ${article.hashtags.map(tag => `<span class="px-2 py-1 bg-indigo-50 text-indigo-600 rounded text-xs">#${tag}</span>`).join('')}
            </div>
        ` : ''}
    `,

    renderCustom: (article) => {
        const template = Storage.load("customFormat", "");
        const output = template
            .replace(/{{title}}/g, article.title || "")
            .replace(/{{datetime}}/g, article.datetime || "")
            .replace(/{{summary}}/g, article.summary || "")
            .replace(/{{link}}/g, article.link || "")
            .replace(/{{hashtags}}/g, (article.hashtags || []).join(", "));
        return `<div class="whitespace-pre-wrap text-sm sm:text-base">${output}</div>`;
    },

    createActions: (article, idx) => {
        const actions = document.createElement("div");
        actions.className = "mt-4 flex flex-wrap gap-2";

        const copyBtn = document.createElement("button");
        copyBtn.className = "px-3 sm:px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-600 hover:text-white transition text-xs sm:text-sm font-medium";
        copyBtn.textContent = "📋 Copy";
        copyBtn.onclick = () => {
            navigator.clipboard.writeText(JSON.stringify(article, null, 2));
            UI.showToast("Copied to clipboard!");
        };

        const dlBtn = document.createElement("button");
        dlBtn.className = "px-3 sm:px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-indigo-600 hover:text-white transition text-xs sm:text-sm font-medium";
        dlBtn.textContent = "💾 Download";
        dlBtn.onclick = () => {
            const blob = new Blob([JSON.stringify(article, null, 2)], {type: "application/json"});
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `news_${idx + 1}.json`;
            a.click();
            UI.showToast("Downloading...");
        };

        actions.appendChild(copyBtn);
        actions.appendChild(dlBtn);

        return actions;
    }
};

// ==================== APP INITIALIZATION ====================
document.addEventListener("DOMContentLoaded", () => {
    IntroScreen.init();
    Modal.init();
    FiltersManager.init(); // NEW: Initialize filters (includes language)
    TopicManager.init();
    DateManager.init();
    FormatManager.init();
    APIKeyManager.init();
    NewsGenerator.init();
});
