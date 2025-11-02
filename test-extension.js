// Test script to verify extension functionality
// Run this in the browser console on any webpage

console.log('🧪 Auto Copy Text Extension Test');

// Test 1: Check if extension is loaded
if (typeof chrome !== 'undefined' && chrome.runtime) {
    console.log('✅ Chrome extension APIs available');
} else {
    console.log('❌ Chrome extension APIs not available');
}

// Test 2: Check if content script is running
if (document.getElementById('auto-copy-indicator')) {
    console.log('✅ Content script elements found');
} else {
    console.log('ℹ️ Content script elements not found (normal if no text selected)');
}

// Test 3: Test text selection
function testTextSelection() {
    console.log('📋 Testing text selection...');

    // Create a test element
    const testDiv = document.createElement('div');
    testDiv.innerHTML = 'Test text for selection';
    testDiv.style.cssText = 'position: fixed; top: 10px; left: 10px; background: yellow; padding: 10px; z-index: 9999; cursor: pointer;';
    document.body.appendChild(testDiv);

    // Select the text
    const range = document.createRange();
    range.selectNodeContents(testDiv);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    console.log('Selected text:', selection.toString());

    // Clean up after 3 seconds
    setTimeout(() => {
        testDiv.remove();
        selection.removeAllRanges();
    }, 3000);
}

// Test 4: Check clipboard API
async function testClipboard() {
    console.log('📋 Testing clipboard API...');

    try {
        if (navigator.clipboard) {
            await navigator.clipboard.writeText('Test clipboard functionality');
            console.log('✅ Clipboard API working');

            const text = await navigator.clipboard.readText();
            console.log('✅ Clipboard read working, text:', text);
        } else {
            console.log('❌ Clipboard API not available');
        }
    } catch (error) {
        console.log('❌ Clipboard test failed:', error);
    }
}

// Test 5: Check extension storage
async function testStorage() {
    console.log('💾 Testing extension storage...');

    try {
        if (chrome.storage) {
            await chrome.storage.sync.set({ testKey: 'testValue' });
            const result = await chrome.storage.sync.get(['testKey']);
            console.log('✅ Storage working:', result);
        } else {
            console.log('❌ Storage API not available');
        }
    } catch (error) {
        console.log('❌ Storage test failed:', error);
    }
}

// Run all tests
console.log('🚀 Running extension tests...');
testTextSelection();
testClipboard();
testStorage();

console.log('✅ Tests completed. Check the results above.');
console.log('💡 To test the extension:');
console.log('1. Select any text on this page');
console.log('2. Look for "✓ Copied!" indicator');
console.log('3. Try pasting (Ctrl+V) to verify');
