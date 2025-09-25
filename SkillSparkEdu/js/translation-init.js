// Global Translation Initialization Script
// Include this script in all pages to enable translation support

console.log('🌍 Initializing SkillSpark Translation System...');

// Global function to initialize translations on any page
async function initializeGlobalTranslations() {
    try {
        console.log('Waiting for translation service to load...');
        
        // Wait for translation service to be available
        let attempts = 0;
        while (!window.translationService && attempts < 100) {
            await new Promise(resolve => setTimeout(resolve, 50));
            attempts++;
        }
        
        if (!window.translationService) {
            console.error('❌ Translation service failed to load after 5 seconds');
            return;
        }
        
        console.log('✅ Translation service loaded successfully');
        
        // Add language selector to header if not already present
        addLanguageSelectorToHeader();
        
        // Listen for language change events
        window.addEventListener('languageChanged', function(event) {
            const { language, languageInfo } = event.detail;
            console.log(`🌍 Language changed to: ${languageInfo.native}`);
            
            // Show success message
            showLanguageChangeMessage(languageInfo.native);
            
            // Update any page-specific content
            if (typeof updatePageContent === 'function') {
                updatePageContent();
            }
        });
        
        console.log('🎉 Translation system initialized successfully');
        
    } catch (error) {
        console.error('❌ Failed to initialize translation system:', error);
    }
}

// Add language selector to header
function addLanguageSelectorToHeader() {
    // Try multiple possible container locations
    let container = document.getElementById('languageSelectorContainer');
    
    if (!container) {
        // Try to find header-right class
        const headerRight = document.querySelector('.header-right');
        if (headerRight) {
            container = document.createElement('div');
            container.id = 'languageSelectorContainer';
            // Insert before user menu if exists
            const userMenu = headerRight.querySelector('.user-menu');
            if (userMenu) {
                headerRight.insertBefore(container, userMenu);
            } else {
                headerRight.appendChild(container);
            }
        }
    }
    
    if (!container) {
        // Create container in body as fallback
        container = document.createElement('div');
        container.id = 'languageSelectorContainer';
        container.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 1000;';
        document.body.appendChild(container);
        console.warn('⚠️ Language selector added as fixed element - no header found');
    }
    
    if (container && !container.hasChildNodes()) {
        const selector = translationService.createLanguageSelector();
        container.appendChild(selector);
        console.log('✅ Language selector added to page');
    }
}

// Show language change success message
function showLanguageChangeMessage(languageName) {
    // Create a temporary notification
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: #28a745;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 2000;
        animation: slideInRight 0.3s ease;
    `;
    
    notification.innerHTML = `
        <i class="fas fa-check-circle" style="margin-right: 8px;"></i>
        Language changed to ${languageName}
    `;
    
    // Add animation styles if not present
    if (!document.querySelector('#translation-animations')) {
        const style = document.createElement('style');
        style.id = 'translation-animations';
        style.textContent = `
            @keyframes slideInRight {
                from {
                    opacity: 0;
                    transform: translateX(100%);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }
            @keyframes slideOutRight {
                from {
                    opacity: 1;
                    transform: translateX(0);
                }
                to {
                    opacity: 0;
                    transform: translateX(100%);
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Initialize when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeGlobalTranslations);
} else {
    initializeGlobalTranslations();
}

// Make function globally available
window.initializeGlobalTranslations = initializeGlobalTranslations;

console.log('📝 Global translation initialization script loaded');