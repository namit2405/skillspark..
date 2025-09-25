// SkillSpark Translation Service
// Handles multi-language support for the entire application

class TranslationService {
    constructor() {
        this.currentLanguage = 'en'; // Default to English
        this.translations = {};
        this.supportedLanguages = {
            'en': { name: 'English', native: 'English', flag: '🇺🇸' },
            'hi': { name: 'Hindi', native: 'हिंदी', flag: '🇮🇳' },
            'pa': { name: 'Punjabi', native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
            'mr': { name: 'Marathi', native: 'मराठी', flag: '🇮🇳' },
            'gu': { name: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳' }
        };
        
        this.init();
    }

    async init() {
        // Load saved language preference
        const savedLanguage = localStorage.getItem('skillspark_language') || 'en';
        await this.loadTranslations();
        await this.setLanguage(savedLanguage);
        
        console.log('Translation service initialized');
    }

    async loadTranslations() {
        console.log('Loading translation files...');
        try {
            // Load all language files
            for (const langCode of Object.keys(this.supportedLanguages)) {
                try {
                    const response = await fetch(`js/translations/${langCode}.json`);
                    if (response.ok) {
                        this.translations[langCode] = await response.json();
                        console.log(`✅ Loaded ${langCode} translations:`, Object.keys(this.translations[langCode]).length, 'keys');
                    } else {
                        console.warn(`❌ Failed to load translations for ${langCode}: ${response.status}`);
                    }
                } catch (fileError) {
                    console.warn(`❌ Error loading ${langCode} translation file:`, fileError);
                }
            }
            console.log('Translation files loaded:', Object.keys(this.translations));
        } catch (error) {
            console.error('Error loading translations:', error);
            // Fallback to English if loading fails
            this.currentLanguage = 'en';
        }
    }

    async setLanguage(languageCode) {
        console.log('Setting language to:', languageCode);
        
        if (!this.supportedLanguages[languageCode]) {
            console.warn(`Unsupported language: ${languageCode}`);
            return;
        }

        if (!this.translations[languageCode]) {
            console.warn(`No translations loaded for: ${languageCode}`);
            return;
        }

        this.currentLanguage = languageCode;
        localStorage.setItem('skillspark_language', languageCode);
        
        // Update HTML lang attribute
        document.documentElement.lang = languageCode;
        
        // Update all translated elements on the page
        this.updatePageTranslations();
        
        // Update language selector UI
        this.updateLanguageSelector();
        
        // Dispatch language change event
        window.dispatchEvent(new CustomEvent('languageChanged', {
            detail: { 
                language: languageCode,
                languageInfo: this.supportedLanguages[languageCode]
            }
        }));

        console.log(`✅ Language changed to: ${this.supportedLanguages[languageCode].native}`);
    }

    translate(key, params = {}) {
        const langTranslations = this.translations[this.currentLanguage] || this.translations['en'] || {};
        let translation = this.getNestedValue(langTranslations, key) || key;
        
        // Replace parameters in translation
        Object.keys(params).forEach(param => {
            translation = translation.replace(`{${param}}`, params[param]);
        });
        
        return translation;
    }

    // Helper method to get nested values using dot notation
    getNestedValue(obj, key) {
        // First try direct key access (for flat structure)
        if (obj[key] !== undefined) {
            return obj[key];
        }
        
        // Then try nested access (for nested structure)
        const keys = key.split('.');
        let current = obj;
        
        for (const k of keys) {
            if (current && typeof current === 'object' && current[k] !== undefined) {
                current = current[k];
            } else {
                return null;
            }
        }
        
        return typeof current === 'string' ? current : null;
    }

    updateLanguageSelector() {
        const toggleBtn = document.querySelector('#languageToggle');
        const dropdown = document.querySelector('#languageDropdown');
        
        if (toggleBtn) {
            const flagSpan = toggleBtn.querySelector('.language-flag');
            const codeSpan = toggleBtn.querySelector('.language-code');
            
            if (flagSpan) flagSpan.textContent = this.supportedLanguages[this.currentLanguage].flag;
            if (codeSpan) codeSpan.textContent = this.currentLanguage.toUpperCase();
        }
        
        if (dropdown) {
            const options = dropdown.querySelectorAll('.language-option');
            options.forEach(option => {
                const langCode = option.getAttribute('data-language');
                option.classList.toggle('active', langCode === this.currentLanguage);
                
                const checkIcon = option.querySelector('i.fa-check');
                if (checkIcon) {
                    checkIcon.style.display = langCode === this.currentLanguage ? 'inline' : 'none';
                }
            });
        }
    }

    updatePageTranslations() {
        console.log('Updating page translations for language:', this.currentLanguage);
        
        // Update all elements with data-translate attribute
        const translatableElements = document.querySelectorAll('[data-translate]');
        console.log(`Found ${translatableElements.length} translatable elements`);
        
        translatableElements.forEach(element => {
            const key = element.getAttribute('data-translate');
            const params = element.getAttribute('data-translate-params');
            const parsedParams = params ? JSON.parse(params) : {};
            
            const translation = this.translate(key, parsedParams);
            console.log(`Translating '${key}' to '${translation}'`);
            element.textContent = translation;
        });

        // Update placeholders
        const placeholderElements = document.querySelectorAll('[data-translate-placeholder]');
        placeholderElements.forEach(element => {
            const key = element.getAttribute('data-translate-placeholder');
            element.placeholder = this.translate(key);
        });

        // Update titles
        const titleElements = document.querySelectorAll('[data-translate-title]');
        titleElements.forEach(element => {
            const key = element.getAttribute('data-translate-title');
            element.title = this.translate(key);
        });

        // Update aria labels
        const ariaElements = document.querySelectorAll('[data-translate-aria]');
        ariaElements.forEach(element => {
            const key = element.getAttribute('data-translate-aria');
            element.setAttribute('aria-label', this.translate(key));
        });
    }

    getCurrentLanguage() {
        return this.currentLanguage;
    }

    getCurrentLanguageInfo() {
        return this.supportedLanguages[this.currentLanguage];
    }

    getSupportedLanguages() {
        return this.supportedLanguages;
    }

    // Method to translate dynamic content (from API)
    async translateContent(content, targetLanguage = null) {
        const target = targetLanguage || this.currentLanguage;
        
        if (target === 'en') {
            return content; // No translation needed for English
        }

        try {
            const response = await fetch('http://127.0.0.1:5000/api/translate/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: content,
                    target_language: target
                })
            });

            if (response.ok) {
                const result = await response.json();
                return result.translated_text;
            } else {
                console.warn('Translation API failed, returning original content');
                return content;
            }
        } catch (error) {
            console.error('Translation error:', error);
            return content;
        }
    }

    // Helper method to format numbers according to language
    formatNumber(number) {
        const locale = this.getLocale();
        return new Intl.NumberFormat(locale).format(number);
    }

    // Helper method to format dates according to language
    formatDate(date, options = {}) {
        const locale = this.getLocale();
        return new Intl.DateTimeFormat(locale, options).format(new Date(date));
    }

    // Get proper locale for the current language
    getLocale() {
        const localeMap = {
            'en': 'en-US',
            'hi': 'hi-IN',
            'pa': 'pa-IN',
            'mr': 'mr-IN',
            'gu': 'gu-IN'
        };
        return localeMap[this.currentLanguage] || 'en-US';
    }

    // Method to create language selector HTML
    createLanguageSelector() {
        const selector = document.createElement('div');
        selector.className = 'language-selector';
        selector.innerHTML = `
            <button class="language-btn" id="languageToggle" title="Change Language">
                <span class="language-flag">${this.supportedLanguages[this.currentLanguage].flag}</span>
                <span class="language-code">${this.currentLanguage.toUpperCase()}</span>
                <i class="fas fa-chevron-down"></i>
            </button>
            <div class="language-dropdown" id="languageDropdown">
                ${Object.entries(this.supportedLanguages).map(([code, info]) => `
                    <button class="language-option ${code === this.currentLanguage ? 'active' : ''}" 
                            data-language="${code}">
                        <span class="language-flag">${info.flag}</span>
                        <span class="language-name">${info.native}</span>
                        ${code === this.currentLanguage ? '<i class="fas fa-check"></i>' : ''}
                    </button>
                `).join('')}
            </div>
        `;

        // Add event listeners
        const toggleBtn = selector.querySelector('#languageToggle');
        const dropdown = selector.querySelector('#languageDropdown');
        const options = selector.querySelectorAll('.language-option');

        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('show');
        });

        options.forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();
                const langCode = option.getAttribute('data-language');
                this.setLanguage(langCode);
                dropdown.classList.remove('show');
            });
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            dropdown.classList.remove('show');
        });

        return selector;
    }

    // Method to add right-to-left support if needed
    updateTextDirection() {
        const rtlLanguages = ['ar', 'he', 'fa', 'ur']; // Add RTL languages if needed
        document.dir = rtlLanguages.includes(this.currentLanguage) ? 'rtl' : 'ltr';
    }
}

// Initialize translation service
const translationService = new TranslationService();

// Make it globally available
window.translationService = translationService;
window.t = (key, params = {}) => translationService.translate(key, params);

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TranslationService;
}

console.log('SkillSpark Translation Service loaded successfully!');