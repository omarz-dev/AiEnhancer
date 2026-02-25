class PopupController {
  constructor() {
    this.settings = {};
    this.init();
  }

  async init() {
    await this.loadSettings();
    this.setupEventListeners();
    this.updateUI();
    this.applyTheme();
  }

  async loadSettings() {
    console.log('=== LOAD SETTINGS ===');
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      console.log('Get settings response:', response);
      
      if (response.success) {
        this.settings = response.settings;
        console.log('Settings loaded:', this.settings);
      } else {
        console.log('Failed to get settings response');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  applyTheme() {
    const theme = this.settings.theme || 'light';
    const body = document.body;
    
    console.log('=== APPLYING THEME TO POPUP ===');
    console.log('Theme from settings:', theme);
    console.log('Current body classes before:', body.className);
    
    // Remove existing theme classes
    body.classList.remove('theme-light', 'theme-dark', 'theme-auto');
    
    if (theme === 'auto') {
      // Check system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        body.classList.add('theme-dark');
        console.log('Auto theme: applying dark mode to popup');
      } else {
        body.classList.add('theme-light');
        console.log('Auto theme: applying light mode to popup');
      }
    } else {
      body.classList.add(`theme-${theme}`);
      console.log(`Manual theme: applying ${theme} mode to popup`);
    }
    
    console.log('Current body classes after:', body.className);
    
    // Apply inline styles for better persistence
    if (theme === 'dark' || (theme === 'auto' && body.classList.contains('theme-dark'))) {
      this.applyPopupDarkStyles();
    } else {
      this.removePopupDarkStyles();
    }
    
    // Set up MutationObserver for popup theme persistence
    if (!this.popupThemeObserver) {
      this.popupThemeObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
            const currentTheme = this.settings.theme || 'light';
            const expectedClass = currentTheme === 'auto' ? 
              (body.classList.contains('theme-dark') ? 'theme-dark' : 'theme-light') : 
              `theme-${currentTheme}`;
            
            if (!body.classList.contains(expectedClass)) {
              console.log('Popup theme class removed, reapplying...');
              body.classList.add(expectedClass);
              
              if (currentTheme === 'dark' || (currentTheme === 'auto' && expectedClass === 'theme-dark')) {
                this.applyPopupDarkStyles();
              } else {
                this.removePopupDarkStyles();
              }
            }
          }
        });
      });
      
      this.popupThemeObserver.observe(body, {
        attributes: true,
        attributeFilter: ['class']
      });
    }
    
    console.log('Popup theme applied successfully');
  }

  applyPopupDarkStyles() {
    const body = document.body;
    const container = document.querySelector('.container');
    
    console.log('Applying popup dark styles...');
    
    // Apply inline styles that can't be overridden
    if (body) {
      body.style.setProperty('background', '#0f172a', 'important');
      body.style.setProperty('color', '#f1f5f9', 'important');
    }
    
    if (container) {
      container.style.setProperty('background', '#1e293b', 'important');
      container.style.setProperty('box-shadow', '0 20px 40px rgba(0, 0, 0, 0.3)', 'important');
    }
  }

  removePopupDarkStyles() {
    const body = document.body;
    const container = document.querySelector('.container');
    
    console.log('Removing popup dark styles...');
    
    // Remove inline styles
    if (body) {
      body.style.removeProperty('background');
      body.style.removeProperty('color');
    }
    
    if (container) {
      container.style.removeProperty('background');
      container.style.removeProperty('box-shadow');
    }
  }

  setupEventListeners() {
    // Provider change
    document.getElementById('provider').addEventListener('change', () => {
      this.updateProviderUI();
    });

    // API key toggle visibility
    document.getElementById('toggleKey').addEventListener('click', () => {
      this.toggleApiKeyVisibility();
    });

    // Test API key
    document.getElementById('testKey').addEventListener('click', () => {
      this.testApiKey();
    });

    // Save API configuration
    document.getElementById('saveApi').addEventListener('click', () => {
      this.saveApiSettings();
    });

    // Listen for settings updates
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'settingsUpdated') {
        console.log('Popup: Settings updated, reloading...');
        this.loadSettings().then(() => {
          console.log('Popup: Settings reloaded:', this.settings);
          this.applyTheme();
        });
      }
    });

    // Quick actions
    document.getElementById('enhanceCurrent').addEventListener('click', () => {
      this.enhanceCurrentText();
    });

    document.getElementById('openOptions').addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
      window.close();
    });

    // Footer links
    document.getElementById('helpLink').addEventListener('click', (e) => {
      e.preventDefault();
      this.openHelp();
    });

    document.getElementById('feedbackLink').addEventListener('click', (e) => {
      e.preventDefault();
      this.openFeedback();
    });

    // API key input validation
    document.getElementById('apiKey').addEventListener('input', () => {
      this.validateApiKeyInput();
    });

    // Model selection
    document.getElementById('model').addEventListener('change', () => {
      this.updateModelDescription();
    });
  }

  async testApiKey() {
    const apiKey = document.getElementById('apiKey').value.trim();
    const provider = document.getElementById('provider').value;
    const testBtn = document.getElementById('testKey');
    
    console.log('=== Test API Key Called ===');
    console.log('Provider:', provider);
    console.log('API Key:', apiKey.substring(0, 20) + '...');
    console.log('Test Button Element:', testBtn);
    
    if (!apiKey) {
      this.showNotification('Please enter an API key first', 'error');
      return;
    }

    const originalText = testBtn.textContent;
    testBtn.textContent = 'Testing...';
    testBtn.disabled = true;

    try {
      console.log('Sending validation request...');
      const response = await chrome.runtime.sendMessage({
        action: 'validateApiKey',
        apiKey: apiKey,
        provider: provider
      });

      console.log('Validation response:', response);

      if (response.success && response.isValid) {
        this.showNotification('API key is valid!', 'success');
        testBtn.textContent = 'Valid';
        testBtn.style.background = '#10b981';
        testBtn.style.color = 'white';
        
        setTimeout(() => {
          testBtn.textContent = originalText;
          testBtn.style.background = '';
          testBtn.style.color = '';
        }, 2000);
      } else {
        console.log('Validation failed:', response);
        this.showNotification(`Invalid API key for ${provider}. Please check your key and try again.`, 'error');
      }
    } catch (error) {
      console.error('API key test error:', error);
      console.error('Error details:', error.message);
      this.showNotification('Failed to test API key. Please check your internet connection.', 'error');
    } finally {
      testBtn.disabled = false;
      if (testBtn.textContent === 'Testing...') {
        testBtn.textContent = originalText;
      }
    }
  }

  updateProviderUI() {
    const provider = document.getElementById('provider').value;
    const modelSelect = document.getElementById('model');
    const apiHelpText = document.getElementById('apiHelpText');
    
    // Update model options based on provider
    modelSelect.innerHTML = '';
    
    switch (provider) {
      case 'openai':
        modelSelect.innerHTML = `
          <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
          <option value="gpt-4">GPT-4</option>
          <option value="gpt-4-turbo">GPT-4 Turbo</option>
        `;
        apiHelpText.innerHTML = `Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank">OpenAI Platform</a>. Your key is stored securely and never shared.`;
        break;
        
      case 'anthropic':
        modelSelect.innerHTML = `
          <option value="claude-3-haiku-20240307">Claude 3 Haiku</option>
          <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
          <option value="claude-3-opus-20240229">Claude 3 Opus</option>
        `;
        apiHelpText.innerHTML = `Get your API key from <a href="https://console.anthropic.com/" target="_blank">Anthropic Console</a>. Your key is stored securely and never shared.`;
        break;
        
      case 'google':
        modelSelect.innerHTML = `
          <option value="gemini-pro">Gemini Pro</option>
          <option value="gemini-pro-vision">Gemini Pro Vision</option>
        `;
        apiHelpText.innerHTML = `Get your API key from <a href="https://makersuite.google.com/app/apikey" target="_blank">Google AI Studio</a>. Your key is stored securely and never shared.`;
        break;
        
      case 'openrouter':
        modelSelect.innerHTML = `
          <option value="google/gemma-3-27b-it">Gemma 3 27B (Recommended)</option>
          <option value="openai/gpt-3.5-turbo">GPT-3.5 Turbo</option>
          <option value="openai/gpt-4">GPT-4</option>
          <option value="openai/gpt-4-turbo">GPT-4 Turbo</option>
          <option value="anthropic/claude-3-haiku">Claude 3 Haiku</option>
          <option value="anthropic/claude-3-sonnet">Claude 3 Sonnet</option>
          <option value="anthropic/claude-3-opus">Claude 3 Opus</option>
          <option value="google/gemini-pro">Gemini Pro</option>
          <option value="google/gemma-7b-it">Gemma 7B</option>
          <option value="google/gemma2-9b-it">Gemma 2 9B</option>
          <option value="meta-llama/llama-3-70b-instruct">Llama 3 70B</option>
          <option value="mistralai/mixtral-8x7b">Mixtral 8x7B</option>
        `;
        apiHelpText.innerHTML = `Get your API key from <a href="https://openrouter.ai/keys" target="_blank">OpenRouter</a>. Access multiple AI models through one API. Your key is stored securely and never shared.<br><strong>Important:</strong> OpenRouter keys start with "sk-or-v1-"`;
        break;
        
      case 'deepseek':
      default:
        modelSelect.innerHTML = `
          <option value="deepseek-chat">DeepSeek Chat</option>
          <option value="deepseek-coder">DeepSeek Coder</option>
        `;
        apiHelpText.innerHTML = `Get your API key from <a href="https://platform.deepseek.com" target="_blank">DeepSeek Platform</a>. Your key is stored securely and never shared.`;
        break;
    }
  }

  toggleApiKeyVisibility() {
    const apiKeyInput = document.getElementById('apiKey');
    const toggleBtn = document.getElementById('toggleKey');
    
    if (apiKeyInput.type === 'password') {
      apiKeyInput.type = 'text';
      toggleBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
          <line x1="1" y1="1" x2="23" y2="23"></line>
        </svg>
      `;
    } else {
      apiKeyInput.type = 'password';
      toggleBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        </svg>
      `;
    }
  }

  async saveApiSettings() {
    const provider = document.getElementById('provider').value;
    const apiKey = document.getElementById('apiKey').value.trim();
    const model = document.getElementById('model').value;
    const customPrompt = document.getElementById('customPrompt').value.trim();

    console.log('=== SAVE SETTINGS ===');
    console.log('Provider:', provider);
    console.log('Model:', model);
    console.log('API Key:', apiKey.substring(0, 10) + '...');
    console.log('Custom Prompt:', customPrompt);
    console.log('Custom Prompt Length:', customPrompt.length);

    if (!apiKey) {
      this.showNotification('Please enter your API key', 'error');
      return;
    }

    // Show loading state
    const saveBtn = document.getElementById('saveApi');
    const originalText = saveBtn.textContent;
    saveBtn.textContent = 'Validating...';
    saveBtn.disabled = true;

    try {
      // Validate API key
      const validationResponse = await chrome.runtime.sendMessage({
        action: 'validateApiKey',
        apiKey: apiKey,
        provider: provider
      });

      if (!validationResponse.success || !validationResponse.isValid) {
        this.showNotification('Invalid API key. Please check your key and try again.', 'error');
        return;
      }

      // Save settings
      const newSettings = {
        ...this.settings,
        provider: provider,
        apiKey: apiKey,
        model: model,
        customPrompt: customPrompt
      };

      console.log('Saving settings:', newSettings);

      const saveResponse = await chrome.runtime.sendMessage({
        action: 'saveSettings',
        settings: newSettings
      });

      console.log('Save response:', saveResponse);

      if (saveResponse.success) {
        this.settings = newSettings;
        console.log('Settings saved, updating UI...');
        this.updateUI();
        
        // Show appropriate success message
        if (customPrompt && customPrompt.trim().length > 0) {
          this.showNotification('Custom prompt and API configuration saved successfully!', 'success');
        } else {
          this.showNotification('API configuration saved successfully!', 'success');
        }
      } else {
        this.showNotification('Failed to save settings', 'error');
      }
    } catch (error) {
      console.error('Save settings error:', error);
      this.showNotification('Failed to save settings. Please try again.', 'error');
    } finally {
      saveBtn.textContent = originalText;
      saveBtn.disabled = false;
    }
  }

  async enhanceCurrentText() {
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        this.showNotification('No active tab found', 'error');
        return;
      }

      // Inject and execute enhancement script
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Trigger enhancement on the current focused field
          const event = new KeyboardEvent('keydown', {
            ctrlKey: navigator.platform.includes('Mac') ? false : true,
            metaKey: navigator.platform.includes('Mac') ? true : false,
            shiftKey: true,
            key: 'E'
          });
          document.dispatchEvent(event);
        }
      });

      this.showNotification('Enhancement triggered!', 'success');
      window.close();
    } catch (error) {
      console.error('Enhance current text error:', error);
      this.showNotification('Failed to enhance text. Make sure you\'re on a webpage with text fields.', 'error');
    }
  }

  validateApiKeyInput() {
    const apiKeyInput = document.getElementById('apiKey');
    const apiKey = apiKeyInput.value.trim();
    
    // Basic validation for API key format (DeepSeek keys start with 'sk-')
    if (apiKey && !apiKey.startsWith('sk-')) {
      apiKeyInput.setCustomValidity('DeepSeek API keys typically start with "sk-"');
    } else {
      apiKeyInput.setCustomValidity('');
    }
  }

  updateModelDescription() {
    const model = document.getElementById('model').value;
    // You could add model descriptions here if needed
  }

  updateUI() {
    console.log('=== UPDATE UI ===');
    console.log('Current settings:', this.settings);
    
    // Update provider and model dropdowns
    if (this.settings.provider) {
      console.log('Setting provider:', this.settings.provider);
      document.getElementById('provider').value = this.settings.provider;
      this.updateProviderUI();
    }
    
    if (this.settings.model) {
      console.log('Setting model:', this.settings.model);
      document.getElementById('model').value = this.settings.model;
    }
    
    if (this.settings.apiKey) {
      console.log('Setting API key:', this.settings.apiKey.substring(0, 10) + '...');
      document.getElementById('apiKey').value = this.settings.apiKey;
    }
    
    if (this.settings.customPrompt) {
      console.log('Setting custom prompt:', this.settings.customPrompt);
      console.log('Custom prompt length:', this.settings.customPrompt.length);
      document.getElementById('customPrompt').value = this.settings.customPrompt;
    } else {
      console.log('No custom prompt in settings');
    }
    
    const hasApiKey = this.settings.apiKey && this.settings.apiKey.trim().length > 0;
    
    // Update status
    const statusDot = document.getElementById('statusDot');
    const statusText = document.getElementById('statusText');
    
    if (hasApiKey) {
      statusDot.className = 'status-dot active';
      statusText.textContent = 'Connected';
    } else {
      statusDot.className = 'status-dot';
      statusText.textContent = 'Not configured';
    }

    // Show/hide sections
    const apiSection = document.getElementById('apiSection');
    const quickActions = document.getElementById('quickActions');
    
    if (hasApiKey) {
      quickActions.style.display = 'block';
    } else {
      quickActions.style.display = 'none';
    }
  }

  showNotification(message, type = 'info') {
    console.log('Showing notification:', message, type);
    const notification = document.getElementById('notification');
    if (!notification) {
      console.error('Notification element not found!');
      return;
    }
    
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.style.display = 'block';

    setTimeout(() => {
      notification.style.display = 'none';
    }, 3000);
  }

  openHelp() {
    chrome.tabs.create({
      url: 'https://github.com/your-repo/universal-ai-enhancer#usage'
    });
  }

  openFeedback() {
    chrome.tabs.create({
      url: 'https://github.com/your-repo/universal-ai-enhancer/issues'
    });
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});
