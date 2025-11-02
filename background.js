// Auto Copy Text - Background Script (Service Worker)
// Handles extension lifecycle, storage, and communication

class AutoCopyBackground {
    constructor() {
        this.init();
    }

    init() {
        // Set up event listeners
        this.setupEventListeners();

        // Initialize default settings
        this.initializeSettings();

        console.log('Auto Copy Text background script loaded');
    }

    setupEventListeners() {
        // Handle extension installation
        chrome.runtime.onInstalled.addListener((details) => {
            this.handleInstallation(details);
        });

        // Handle messages from content scripts and popup
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            this.handleMessage(request, sender, sendResponse);
            return true; // Keep the message channel open for async responses
        });

        // Handle tab updates (when user navigates to new pages)
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            if (changeInfo.status === 'complete' && tab.url) {
                this.handleTabUpdate(tabId, tab);
            }
        });

        // Handle context menu (right-click menu) - moved to handleInstallation
    }

    async handleInstallation(details) {
        if (details.reason === 'install') {
            console.log('Auto Copy Text extension installed');

            // Set default settings
            await this.initializeSettings();

            // Create context menu
            this.createContextMenu();

            // Open welcome page or show notification
            this.showWelcomeNotification();
        } else if (details.reason === 'update') {
            console.log('Auto Copy Text extension updated');

            // Recreate context menu on update
            this.createContextMenu();
        }
    }

    async initializeSettings() {
        try {
            const defaultSettings = {
                autoCopyEnabled: true,
                showNotification: true,
                copyOnDoubleClick: false,
                copyOnKeyboardShortcut: true,
                maxTextLength: 10000
            };

            // Check if settings already exist
            const existingSettings = await chrome.storage.sync.get(Object.keys(defaultSettings));

            // Only set defaults for missing settings
            const settingsToSet = {};
            for (const [key, value] of Object.entries(defaultSettings)) {
                if (existingSettings[key] === undefined) {
                    settingsToSet[key] = value;
                }
            }

            if (Object.keys(settingsToSet).length > 0) {
                await chrome.storage.sync.set(settingsToSet);
                console.log('Default settings initialized:', settingsToSet);
            }
        } catch (error) {
            console.error('Error initializing settings:', error);
        }
    }

    async handleMessage(request, sender, sendResponse) {
        try {
            switch (request.action) {
                case 'copyText':
                    await this.handleCopyText(request.text, sender.tab);
                    sendResponse({ success: true });
                    break;

                case 'getSettings':
                    const settings = await chrome.storage.sync.get([
                        'autoCopyEnabled',
                        'showNotification',
                        'copyOnDoubleClick',
                        'copyOnKeyboardShortcut',
                        'maxTextLength'
                    ]);
                    sendResponse({ success: true, settings });
                    break;

                case 'updateSettings':
                    await chrome.storage.sync.set(request.settings);
                    sendResponse({ success: true });
                    break;

                case 'getStats':
                    const stats = await this.getStats();
                    sendResponse({ success: true, stats });
                    break;

                case 'clearStats':
                    await this.clearStats();
                    sendResponse({ success: true });
                    break;

                default:
                    sendResponse({ success: false, error: 'Unknown action' });
            }
        } catch (error) {
            console.error('Error handling message:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleCopyText(text, tab) {
        try {
            // Validate text length
            const settings = await chrome.storage.sync.get(['maxTextLength']);
            const maxLength = settings.maxTextLength || 10000;

            if (text.length > maxLength) {
                throw new Error(`Text too long. Maximum length is ${maxLength} characters.`);
            }

            // Update copy statistics
            await this.updateCopyStats(text.length);

            // Send notification to content script if needed
            if (tab && tab.id) {
                chrome.tabs.sendMessage(tab.id, {
                    action: 'textCopied',
                    text: text.substring(0, 100) + (text.length > 100 ? '...' : '')
                }).catch(() => {
                    // Ignore errors if content script is not available
                });
            }
        } catch (error) {
            console.error('Error handling copy text:', error);
            throw error;
        }
    }

    async updateCopyStats(textLength) {
        try {
            const stats = await chrome.storage.local.get(['totalCopies', 'totalCharacters', 'lastCopyTime']);

            const newStats = {
                totalCopies: (stats.totalCopies || 0) + 1,
                totalCharacters: (stats.totalCharacters || 0) + textLength,
                lastCopyTime: Date.now()
            };

            await chrome.storage.local.set(newStats);
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }

    async getStats() {
        try {
            const stats = await chrome.storage.local.get(['totalCopies', 'totalCharacters', 'lastCopyTime']);
            return {
                totalCopies: stats.totalCopies || 0,
                totalCharacters: stats.totalCharacters || 0,
                lastCopyTime: stats.lastCopyTime || null
            };
        } catch (error) {
            console.error('Error getting stats:', error);
            return { totalCopies: 0, totalCharacters: 0, lastCopyTime: null };
        }
    }

    async clearStats() {
        try {
            await chrome.storage.local.clear();
        } catch (error) {
            console.error('Error clearing stats:', error);
            throw error;
        }
    }

    createContextMenu() {
        // Check if contextMenus API is available
        if (chrome.contextMenus) {
            try {
                // Create right-click context menu item
                chrome.contextMenus.create({
                    id: 'auto-copy-selected-text',
                    title: 'Copy Selected Text',
                    contexts: ['selection'],
                    documentUrlPatterns: ['http://*/*', 'https://*/*']
                });

                // Handle context menu clicks
                chrome.contextMenus.onClicked.addListener((info, tab) => {
                    if (info.menuItemId === 'auto-copy-selected-text' && info.selectionText) {
                        this.handleCopyText(info.selectionText, tab);
                    }
                });
            } catch (error) {
                console.log('Context menus not available:', error);
            }
        } else {
            console.log('Context menus API not available in this context');
        }
    }

    handleTabUpdate(tabId, tab) {
        // Inject content script if needed (though it should be automatic via manifest)
        // This is a fallback for dynamic content
        if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
            // Content script should already be injected via manifest
            // But we can add additional logic here if needed
        }
    }

    showWelcomeNotification() {
        // Create a notification for first-time users
        if (chrome.notifications) {
            try {
                chrome.notifications.create({
                    type: 'basic',
                    iconUrl: 'icons/icon48.png',
                    title: 'Auto Copy Text',
                    message: 'Extension installed! Select any text to copy it automatically.'
                });
            } catch (error) {
                console.log('Could not show notification:', error);
            }
        } else {
            console.log('Notifications API not available');
        }
    }
}

// Initialize the background script
new AutoCopyBackground();
