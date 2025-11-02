// Auto Copy Text - Content Script
// Handles text selection and click events to automatically copy text

class AutoCopyText {
    constructor() {
        this.isEnabled = true;
        this.selectedText = '';

        this.init();
    }

    init() {
        // Load settings from storage
        this.loadSettings();

        // Add event listeners
        this.addEventListeners();

        // Add visual feedback elements
        this.createFeedbackElements();
    }

    async loadSettings() {
        try {
            const result = await chrome.storage.sync.get(['autoCopyEnabled', 'showNotification']);
            this.isEnabled = result.autoCopyEnabled !== false; // default to true
            this.showNotification = result.showNotification !== false; // default to true
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    addEventListeners() {
        // Listen for text selection - copy immediately when text is selected
        document.addEventListener('mouseup', (e) => {
            if (!this.isEnabled) return;

            // Small delay to ensure selection is complete
            setTimeout(() => {
                try {
                    const selectedText = window.getSelection().toString().trim();
                    if (selectedText && selectedText !== this.selectedText) {
                        this.selectedText = selectedText;
                        this.copyText(selectedText);
                        this.showSelectionIndicator(e);
                    }
                } catch (error) {
                    console.log('Error handling mouseup selection:', error);
                }
            }, 50);
        });

        // Also listen for selection changes (keyboard selection)
        document.addEventListener('selectionchange', () => {
            if (!this.isEnabled) return;

            setTimeout(() => {
                try {
                    const selectedText = window.getSelection().toString().trim();
                    if (selectedText && selectedText !== this.selectedText) {
                        this.selectedText = selectedText;
                        this.copyText(selectedText);
                    }
                } catch (error) {
                    console.log('Error handling selectionchange:', error);
                }
            }, 50);
        });

        // Click handler removed - auto-copy on selection is the main feature
        // No need for complex click detection that can cause range errors

        // Listen for keyboard shortcuts (Ctrl+C or Cmd+C)
        document.addEventListener('keydown', (e) => {
            if (!this.isEnabled) return;

            if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                const selectedText = window.getSelection().toString().trim();
                if (selectedText) {
                    // Small delay to ensure the text is actually copied
                    setTimeout(() => {
                        this.copyText(selectedText);
                    }, 50);
                }
            }
        });

        // Listen for settings changes
        chrome.storage.onChanged.addListener((changes, namespace) => {
            if (namespace === 'sync') {
                if (changes.autoCopyEnabled) {
                    this.isEnabled = changes.autoCopyEnabled.newValue;
                }
                if (changes.showNotification) {
                    this.showNotification = changes.showNotification.newValue;
                }
            }
        });
    }

    // isTextClick function removed - not needed for auto-copy on selection

    async copyText(text) {
        try {
            // Use the Clipboard API if available
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                // Fallback for older browsers or non-secure contexts
                await this.fallbackCopyText(text);
            }

            // this.showCopyNotification(text);
        } catch (error) {
            console.error('Error copying text:', error);
            this.showErrorNotification('Failed to copy text');
        }
    }

    async fallbackCopyText(text) {
        return new Promise((resolve, reject) => {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();

            try {
                const successful = document.execCommand('copy');
                document.body.removeChild(textArea);
                if (successful) {
                    resolve();
                } else {
                    reject(new Error('Copy command failed'));
                }
            } catch (err) {
                document.body.removeChild(textArea);
                reject(err);
            }
        });
    }

    showSelectionIndicator(event) {
        // Remove existing indicator
        const existingIndicator = document.getElementById('auto-copy-indicator');
        if (existingIndicator) {
            existingIndicator.remove();
        }

        // Create new indicator
        const indicator = document.createElement('div');
        indicator.id = 'auto-copy-indicator';
        indicator.textContent = '✓ Copied!';
        indicator.style.cssText = `
            position: absolute;
            background: #4CAF50;
            color: white;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 12px;
            font-family: Arial, sans-serif;
            z-index: 10000;
            pointer-events: none;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            left: ${event.pageX + 10}px;
            top: ${event.pageY - 30}px;
            animation: fadeInScale 0.2s ease-out;
        `;

        document.body.appendChild(indicator);

        // Remove indicator after 1.5 seconds
        setTimeout(() => {
            if (indicator.parentNode) {
                indicator.style.animation = 'fadeOut 0.2s ease-in';
                setTimeout(() => {
                    if (indicator.parentNode) {
                        indicator.parentNode.removeChild(indicator);
                    }
                }, 200);
            }
        }, 1500);
    }

    showCopyNotification(text) {
        if (!this.showNotification) return;

        // Remove existing notification
        const existingNotification = document.getElementById('auto-copy-notification');
        if (existingNotification) {
            existingNotification.remove();
        }

        // Create notification
        const notification = document.createElement('div');
        notification.id = 'auto-copy-notification';
        notification.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 16px;">✓</span>
        <span>Copied: "${text.length > 50 ? text.substring(0, 50) + '...' : text}"</span>
      </div>
    `;
        notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #4CAF50;
      color: white;
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 14px;
      font-family: Arial, sans-serif;
      z-index: 10001;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
      max-width: 300px;
      animation: slideIn 0.3s ease-out;
    `;

        // Add animation keyframes
        if (!document.getElementById('auto-copy-styles')) {
            const style = document.createElement('style');
            style.id = 'auto-copy-styles';
            style.textContent = `
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `;
            document.head.appendChild(style);
        }

        document.body.appendChild(notification);

        // Remove notification after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOut 0.3s ease-in';
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.parentNode.removeChild(notification);
                    }
                }, 300);
            }
        }, 3000);
    }

    showErrorNotification(message) {
        const notification = document.createElement('div');
        notification.textContent = message;
        notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #f44336;
      color: white;
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 14px;
      font-family: Arial, sans-serif;
      z-index: 10001;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;

        document.body.appendChild(notification);

        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }

    createFeedbackElements() {
        // This method can be used to create any persistent UI elements
        // Currently, we create elements on-demand in the other methods
    }
}

// Initialize the extension when the DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new AutoCopyText();
    });
} else {
    new AutoCopyText();
}
