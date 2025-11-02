// Auto Copy Text - Popup Script
// Handles the popup UI interactions and settings management

class PopupManager {
    constructor() {
        this.settings = {};
        this.stats = {};
        this.init();
    }

    async init() {
        // Load settings and stats
        await this.loadData();

        // Set up event listeners
        this.setupEventListeners();

        // Update UI with loaded data
        this.updateUI();

        console.log('Popup initialized');
    }

    async loadData() {
        try {
            // Load settings
            const settingsResponse = await this.sendMessage({ action: 'getSettings' });
            if (settingsResponse.success) {
                this.settings = settingsResponse.settings;
            }

            // Load stats
            const statsResponse = await this.sendMessage({ action: 'getStats' });
            if (statsResponse.success) {
                this.stats = statsResponse.stats;
            }
        } catch (error) {
            console.error('Error loading data:', error);
            this.showError('Failed to load settings and statistics');
        }
    }

    setupEventListeners() {
        // Settings checkboxes
        const checkboxes = document.querySelectorAll('.setting-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.handleSettingChange(e.target);
            });
        });

        // Action buttons
        document.getElementById('clearStats').addEventListener('click', () => {
            this.handleClearStats();
        });

        document.getElementById('testCopy').addEventListener('click', () => {
            this.handleTestCopy();
        });

        // Help links
        document.getElementById('helpLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showHelp();
        });

        document.getElementById('feedbackLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showFeedback();
        });

        // Listen for settings changes from other parts of the extension
        chrome.storage.onChanged.addListener((changes, namespace) => {
            if (namespace === 'sync') {
                this.handleSettingsChange(changes);
            }
        });
    }

    updateUI() {
        // Update settings checkboxes
        document.getElementById('autoCopyEnabled').checked = this.settings.autoCopyEnabled !== false;
        document.getElementById('showNotification').checked = this.settings.showNotification !== false;
        document.getElementById('copyOnKeyboardShortcut').checked = this.settings.copyOnKeyboardShortcut !== false;
        document.getElementById('copyOnDoubleClick').checked = this.settings.copyOnDoubleClick === true;

        // Update statistics
        document.getElementById('totalCopies').textContent = this.formatNumber(this.stats.totalCopies || 0);
        document.getElementById('totalCharacters').textContent = this.formatNumber(this.stats.totalCharacters || 0);

        // Update last copy time
        if (this.stats.lastCopyTime) {
            const lastCopyElement = document.getElementById('lastCopyInfo');
            const lastCopyTimeElement = document.getElementById('lastCopyTime');

            lastCopyElement.style.display = 'block';
            lastCopyTimeElement.textContent = this.formatTimeAgo(this.stats.lastCopyTime);
        }

        // Update status indicator
        this.updateStatusIndicator();
    }

    updateStatusIndicator() {
        const statusIndicator = document.getElementById('statusIndicator');
        const statusDot = statusIndicator.querySelector('.status-dot');
        const statusText = statusIndicator.querySelector('.status-text');

        if (this.settings.autoCopyEnabled !== false) {
            statusDot.className = 'status-dot active';
            statusText.textContent = 'Active';
        } else {
            statusDot.className = 'status-dot inactive';
            statusText.textContent = 'Inactive';
        }
    }

    async handleSettingChange(checkbox) {
        const settingName = checkbox.id;
        const value = checkbox.checked;

        try {
            // Update local settings
            this.settings[settingName] = value;

            // Send to background script
            const response = await this.sendMessage({
                action: 'updateSettings',
                settings: { [settingName]: value }
            });

            if (response.success) {
                console.log(`Setting ${settingName} updated to ${value}`);

                // Update status indicator if autoCopyEnabled changed
                if (settingName === 'autoCopyEnabled') {
                    this.updateStatusIndicator();
                }
            } else {
                throw new Error(response.error || 'Failed to update setting');
            }
        } catch (error) {
            console.error('Error updating setting:', error);

            // Revert checkbox state
            checkbox.checked = !value;
            this.showError(`Failed to update ${settingName}`);
        }
    }

    handleSettingsChange(changes) {
        // Update local settings when changed elsewhere
        for (const [key, change] of Object.entries(changes)) {
            this.settings[key] = change.newValue;
        }

        // Update UI
        this.updateUI();
    }

    async handleClearStats() {
        if (confirm('Are you sure you want to clear all statistics? This action cannot be undone.')) {
            try {
                const response = await this.sendMessage({ action: 'clearStats' });

                if (response.success) {
                    // Reset local stats
                    this.stats = { totalCopies: 0, totalCharacters: 0, lastCopyTime: null };

                    // Update UI
                    this.updateUI();

                    this.showSuccess('Statistics cleared successfully');
                } else {
                    throw new Error(response.error || 'Failed to clear statistics');
                }
            } catch (error) {
                console.error('Error clearing stats:', error);
                this.showError('Failed to clear statistics');
            }
        }
    }

    async handleTestCopy() {
        const testText = 'This is a test copy from Auto Copy Text extension!';

        try {
            // Copy test text to clipboard
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(testText);
            } else {
                // Fallback for older browsers
                const textArea = document.createElement('textarea');
                textArea.value = testText;
                document.body.appendChild(textArea);
                textArea.select();
                document.execCommand('copy');
                document.body.removeChild(textArea);
            }

            // Update stats
            await this.sendMessage({ action: 'copyText', text: testText });

            // Reload stats
            await this.loadData();
            this.updateUI();

            this.showSuccess('Test copy successful!');
        } catch (error) {
            console.error('Error testing copy:', error);
            this.showError('Test copy failed');
        }
    }

    showHelp() {
        // Create help modal or redirect to help page
        const helpText = `
Auto Copy Text Extension Help

How to use:
1. Select any text on a webpage
2. Click on the selected text to copy it automatically
3. Use Ctrl+C (or Cmd+C on Mac) to copy selected text
4. Right-click on selected text and choose "Copy Selected Text"

Settings:
- Enable Auto Copy: Turn the extension on/off
- Show Notifications: Display copy confirmations
- Copy on Keyboard Shortcut: Also copy when using Ctrl+C
- Copy on Double Click: Copy text when double-clicking

The extension works on all websites and respects your privacy.
    `;

        alert(helpText);
    }

    showFeedback() {
        // Open feedback form or email
        const feedbackUrl = 'mailto:feedback@autocopytext.com?subject=Auto Copy Text Feedback&body=Please share your feedback about the Auto Copy Text extension:';
        window.open(feedbackUrl);
    }

    async sendMessage(message) {
        return new Promise((resolve) => {
            chrome.runtime.sendMessage(message, (response) => {
                if (chrome.runtime.lastError) {
                    resolve({ success: false, error: chrome.runtime.lastError.message });
                } else {
                    resolve(response || { success: false, error: 'No response' });
                }
            });
        });
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    formatTimeAgo(timestamp) {
        const now = Date.now();
        const diff = now - timestamp;

        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) {
            return `${days} day${days > 1 ? 's' : ''} ago`;
        } else if (hours > 0) {
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        } else if (minutes > 0) {
            return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        } else {
            return 'Just now';
        }
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // Remove existing notification
        const existing = document.querySelector('.popup-notification');
        if (existing) {
            existing.remove();
        }

        // Create notification
        const notification = document.createElement('div');
        notification.className = `popup-notification ${type}`;
        notification.textContent = message;

        // Add to popup
        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});
