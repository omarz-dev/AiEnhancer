class UniversalTextEnhancer {
  constructor() {
    this.isActive = true;
    this.currentField = null;
    this.enhancementButton = null;
    this.processingIndicator = null;
    this.isEnhancing = false;
    this.settings = {
      showButton: true // Default to true
    };
    this.init();
  }

  async init() {
    await this.loadSettings();
    this.setupEventListeners();
    this.createEnhancementUI();
    this.detectEditableFields();
    
    // Listen for settings updates
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'settingsUpdated') {
        console.log('Settings updated, reloading...');
        this.loadSettings().then(() => {
          console.log('Settings reloaded:', this.settings);
          this.applyTheme();
        });
      }
    });
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      if (response.success) {
        this.settings = response.settings;
        console.log('Content script settings loaded:', this.settings);
        this.applyTheme();
      }
    } catch (error) {
      console.error('Failed to load settings in content script:', error);
    }
  }

  applyTheme() {
    const theme = this.settings.theme || 'light';
    const body = document.body;
    
    console.log('=== APPLYING THEME TO CONTENT SCRIPT ===');
    console.log('Theme from settings:', theme);
    console.log('Current body classes before:', body.className);
    
    // Remove existing theme classes
    body.classList.remove('theme-light', 'theme-dark', 'theme-auto');
    
    if (theme === 'auto') {
      // Check system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        body.classList.add('theme-dark');
        console.log('Auto theme: applying dark mode to content script');
      } else {
        body.classList.add('theme-light');
        console.log('Auto theme: applying light mode to content script');
      }
    } else {
      body.classList.add(`theme-${theme}`);
      console.log(`Manual theme: applying ${theme} mode to content script`);
    }
    
    console.log('Current body classes after:', body.className);
    
    // Apply button opacity
    const opacity = this.settings.buttonOpacity || 90;
    if (this.enhancementButton) {
      this.enhancementButton.style.opacity = opacity / 100;
      console.log('Applied button opacity:', opacity + '%');
    }
    
    // Apply compact mode
    if (this.settings.compactMode) {
      body.classList.add('compact-mode');
      console.log('Applied compact mode');
    } else {
      body.classList.remove('compact-mode');
    }
  }

  setupEventListeners() {
    document.addEventListener('focusin', this.handleFieldFocus.bind(this));
    document.addEventListener('focusout', this.handleFieldBlur.bind(this));
    document.addEventListener('keydown', this.handleKeyboardShortcut.bind(this));
    
    // Listen for dynamic content changes
    const observer = new MutationObserver(() => {
      this.detectEditableFields();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  detectEditableFields() {
    const selectors = [
      'textarea',
      'input[type="text"]',
      'input[type="search"]',
      'input[type="email"]',
      'input:not([type])',
      '[contenteditable="true"]',
      '[role="textbox"]',
      '.CodeMirror',
      '.monaco-editor',
      '.ace_editor'
    ];

    selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(element => {
        if (!element.hasAttribute('data-ai-enhancer')) {
          element.setAttribute('data-ai-enhancer', 'true');
          this.addFieldListeners(element);
        }
      });
    });
  }

  addFieldListeners(field) {
    field.addEventListener('focus', () => this.handleFieldFocus({ target: field }));
    field.addEventListener('blur', () => this.handleFieldBlur({ target: field }));
  }

  handleFieldFocus(event) {
    const field = event.target;
    if (this.isEditableField(field)) {
      this.currentField = field;
      this.showEnhancementButton(field);
    }
  }

  handleFieldBlur(event) {
    const field = event.target;
    if (this.currentField === field) {
      // Add a small delay to check if the button was clicked
      setTimeout(() => {
        if (this.currentField === field && !this.isEnhancing) {
          this.hideEnhancementButton();
          this.currentField = null;
        }
      }, 150);
    }
  }

  isEditableField(element) {
    if (!element) return false;
    
    const tagName = element.tagName.toLowerCase();
    const isInput = tagName === 'input' || tagName === 'textarea';
    const isContentEditable = element.contentEditable === 'true';
    const hasTextboxRole = element.getAttribute('role') === 'textbox';
    const isCodeEditor = element.classList.contains('CodeMirror') || 
                        element.classList.contains('monaco-editor') || 
                        element.classList.contains('ace_editor');

    return isInput || isContentEditable || hasTextboxRole || isCodeEditor;
  }

  createEnhancementUI() {
    // Create enhancement button
    this.enhancementButton = document.createElement('div');
    this.enhancementButton.id = 'ai-enhancer-button';
    this.enhancementButton.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2L2 7L12 12L22 7L12 2Z"></path>
        <path d="M2 17L12 22L22 17"></path>
        <path d="M2 12L12 17L22 12"></path>
      </svg>
      <span>Enhance</span>
    `;
    this.enhancementButton.style.cssText = `
      position: absolute;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 8px;
      padding: 8px 12px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
      z-index: 10000;
      transition: all 0.2s ease;
      opacity: 0;
      pointer-events: none;
    `;

    // Create processing indicator
    this.processingIndicator = document.createElement('div');
    this.processingIndicator.id = 'ai-enhancer-processing';
    this.processingIndicator.innerHTML = `
      <div class="spinner"></div>
      <span>Enhancing your text...</span>
    `;
    this.processingIndicator.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 16px 20px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
      z-index: 10001;
      display: none;
      align-items: center;
      gap: 12px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      color: #374151;
    `;

    // Add spinner styles
    const style = document.createElement('style');
    style.textContent = `
      #ai-enhancer-button:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
      }
      
      .spinner {
        width: 20px;
        height: 20px;
        border: 2px solid #e2e8f0;
        border-top: 2px solid #667eea;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }
      
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(this.enhancementButton);
    document.body.appendChild(this.processingIndicator);

    // Ensure the button is clickable and add the click handler
    this.enhancementButton.style.pointerEvents = 'auto';
    this.enhancementButton.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      console.log('Floating button clicked!');
      
      // Prevent the field from losing focus
      if (this.currentField) {
        this.currentField.focus();
      }
      
      this.enhanceText();
    });
    
    // Also handle mousedown to prevent blur
    this.enhancementButton.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
  }

  showEnhancementButton(field) {
    if (!this.enhancementButton || !field) return;
    
    // Check if the enhancement button should be shown
    if (!this.settings.showButton) {
      console.log('Enhancement button disabled in settings');
      return;
    }

    const rect = field.getBoundingClientRect();
    const buttonWidth = 100;
    const buttonHeight = 36;

    let top = rect.top - buttonHeight - 8;
    let left = rect.right - buttonWidth;

    // Adjust position if button would go off screen
    if (top < 10) top = rect.bottom + 8;
    if (left < 10) left = rect.left + 10;
    if (left + buttonWidth > window.innerWidth - 10) {
      left = window.innerWidth - buttonWidth - 10;
    }

    this.enhancementButton.style.top = `${top + window.scrollY}px`;
    this.enhancementButton.style.left = `${left + window.scrollX}px`;
    this.enhancementButton.style.opacity = '1';
    this.enhancementButton.style.pointerEvents = 'auto';
    this.enhancementButton.style.cursor = 'pointer';
    
    console.log('Enhancement button shown and made clickable');
  }

  hideEnhancementButton() {
    if (this.enhancementButton) {
      this.enhancementButton.style.opacity = '0';
      this.enhancementButton.style.pointerEvents = 'none';
    }
  }

  handleKeyboardShortcut(event) {
    // Parse the custom shortcut from settings
    const shortcut = this.settings.shortcut || 'Ctrl+Shift+E';
    const parts = shortcut.split('+').map(p => p.toLowerCase());
    
    // Check if the pressed keys match the shortcut
    const ctrlRequired = parts.includes('ctrl');
    const shiftRequired = parts.includes('shift');
    const altRequired = parts.includes('alt');
    const metaRequired = parts.includes('cmd');
    const mainKey = parts[parts.length - 1]; // Last part is the main key
    
    // Check if all required modifiers are pressed
    const modifiersMatch = 
        (ctrlRequired === event.ctrlKey) &&
        (shiftRequired === event.shiftKey) &&
        (altRequired === event.altKey) &&
        (metaRequired === event.metaKey);
    
    // Check if the main key matches (case insensitive for letters)
    const mainKeyMatch = event.key.toLowerCase() === mainKey.toLowerCase();
    
    if (modifiersMatch && mainKeyMatch) {
      event.preventDefault();
      console.log('Keyboard shortcut triggered:', shortcut);
      if (this.currentField) {
        console.log('Current field found, enhancing text...');
        this.enhanceText();
      } else {
        console.log('No current field focused');
      }
    }
  }

  async enhanceText() {
    console.log('=== ENHANCE TEXT START ===');
    console.log('Current field:', this.currentField);
    
    if (!this.currentField) {
      console.log('No current field, returning');
      this.showNotification('Please focus on a text field first', 'warning');
      return;
    }

    const text = this.getFieldText(this.currentField);
    console.log('Text to enhance:', text);
    
    if (!text || text.trim().length < 3) {
      console.log('Text too short or empty');
      this.showNotification('Please enter some text to enhance', 'warning');
      return;
    }

    this.isEnhancing = true;

    try {
      this.showProcessing(true);
      
      console.log('Sending enhancement request to background...');
      // Send enhancement request to background script
      const response = await chrome.runtime.sendMessage({
        action: 'enhanceText',
        text: text
      });

      console.log('Enhancement response:', response);

      if (response.success) {
        console.log('Enhancement successful, updating field');
        this.setFieldText(this.currentField, response.enhancedText);
        this.showNotification('Text enhanced successfully!', 'success');
      } else {
        console.log('Enhancement failed:', response.error);
        this.showNotification(response.error || 'Failed to enhance text', 'error');
      }
    } catch (error) {
      console.error('Enhancement error:', error);
      this.showNotification('Failed to enhance text. Please check your API key.', 'error');
    } finally {
      this.showProcessing(false);
      this.isEnhancing = false;
    }
  }

  getFieldText(field) {
    if (field.tagName.toLowerCase() === 'input' || field.tagName.toLowerCase() === 'textarea') {
      return field.value;
    } else if (field.contentEditable === 'true') {
      return field.innerText || field.textContent;
    } else if (field.classList.contains('CodeMirror')) {
      // Handle CodeMirror editor
      const cm = field.CodeMirror;
      return cm ? cm.getValue() : '';
    } else if (field.classList.contains('monaco-editor')) {
      // Handle Monaco editor
      const model = window.monaco?.editor?.getModels().find(m => 
        m._attachedEditor?.getDomNode()?.contains(field)
      );
      return model ? model.getValue() : '';
    }
    return '';
  }

  setFieldText(field, text) {
    console.log('=== SET FIELD TEXT ===');
    console.log('Field type:', field.tagName);
    console.log('Field classes:', field.className);
    console.log('Original field value:', field.value || field.innerText);
    console.log('New text to set:', text);
    
    if (field.tagName.toLowerCase() === 'input' || field.tagName.toLowerCase() === 'textarea') {
      console.log('Setting input/textarea value');
      field.value = text;
      console.log('Field value after setting:', field.value);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (field.contentEditable === 'true') {
      console.log('Setting contentEditable text');
      field.innerText = text;
      console.log('Field innerText after setting:', field.innerText);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (field.classList.contains('CodeMirror')) {
      console.log('Setting CodeMirror value');
      const cm = field.CodeMirror;
      if (cm) {
        cm.setValue(text);
      }
    } else if (field.classList.contains('monaco-editor')) {
      console.log('Setting Monaco editor value');
      const model = window.monaco?.editor?.getModels().find(m => 
        m._attachedEditor?.getDomNode()?.contains(field)
      );
      if (model) {
        model.setValue(text);
      }
    }
    
    console.log('=== SET FIELD TEXT END ===');
  }

  showProcessing(show) {
    if (this.processingIndicator) {
      this.processingIndicator.style.display = show ? 'flex' : 'none';
    }
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#f59e0b'};
      color: white;
      padding: 12px 16px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      z-index: 10002;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      max-width: 300px;
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;

    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideIn 0.3s ease reverse';
      setTimeout(() => {
        document.body.removeChild(notification);
      }, 300);
    }, 3000);
  }
}

// Initialize the enhancer when the page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new UniversalTextEnhancer();
  });
} else {
  new UniversalTextEnhancer();
}
