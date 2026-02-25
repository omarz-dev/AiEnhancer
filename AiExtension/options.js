class OptionsController {
  constructor() {
    this.settings = {};
    this.originalSettings = {};
    this.currentSection = 'api';
    this.init();
  }

  async init() {
    await this.loadSettings();
    this.setupEventListeners();
    this.setupNavigation();
    this.populateForm();
    this.originalSettings = { ...this.settings };
    this.applyTheme();
  }

  async loadSettings() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
      console.log('=== LOADING SETTINGS ===');
      console.log('Load response:', response);
      
      if (response.success) {
        this.settings = response.settings;
        console.log('Settings loaded:', this.settings);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      this.showNotification('Failed to load settings', 'error');
    }
  }

  applyTheme() {
    const theme = this.settings.theme || 'light';
    const body = document.body;
    
    console.log('=== APPLYING THEME TO OPTIONS ===');
    console.log('Theme from settings:', theme);
    console.log('Current body classes before:', body.className);
    
    // Remove existing theme classes
    body.classList.remove('theme-light', 'theme-dark', 'theme-auto');
    
    if (theme === 'auto') {
      // Check system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        body.classList.add('theme-dark');
        console.log('Auto theme: applying dark mode to options');
      } else {
        body.classList.add('theme-light');
        console.log('Auto theme: applying light mode to options');
      }
    } else {
      body.classList.add(`theme-${theme}`);
      console.log(`Manual theme: applying ${theme} mode to options`);
    }
    
    console.log('Current body classes after:', body.className);
    console.log('Applied theme to options page');
  }

  setupEventListeners() {
    console.log('=== SETTING UP EVENT LISTENERS ===');
    
    // API key visibility toggle
    document.getElementById('toggleKey').addEventListener('click', () => {
      this.toggleApiKeyVisibility();
    });

    // Test API key
    document.getElementById('testKey').addEventListener('click', () => {
      this.testApiKey();
    });

    // Provider change - update model options
    document.getElementById('provider').addEventListener('change', () => {
      this.updateModelOptions();
    });

    // Change shortcut
    document.getElementById('changeShortcut').addEventListener('click', () => {
      this.changeShortcut();
    });

    // Save settings
    document.getElementById('saveSettings').addEventListener('click', () => {
      this.saveSettings();
    });

    // Reset form
    document.getElementById('resetForm').addEventListener('click', () => {
      this.resetForm();
    });

    // Export/Import settings
    document.getElementById('exportSettings').addEventListener('click', () => {
      this.exportSettings();
    });

    document.getElementById('importSettings').addEventListener('click', () => {
      document.getElementById('importFile').click();
    });

    document.getElementById('importFile').addEventListener('change', (e) => {
      this.importSettings(e.target.files[0]);
    });

    // Form change detection - add specific debugging for behavior settings
    const behaviorInputs = ['autoEnhance', 'showNotifications', 'showButton', 'shortcut', 'blacklist'];
    
    behaviorInputs.forEach(id => {
      const element = document.getElementById(id);
      if (element) {
        element.addEventListener('change', () => {
          console.log(`Behavior setting changed: ${id} = ${element.type === 'checkbox' ? element.checked : element.value}`);
          this.updateSaveStatus();
        });
      }
    });

    // Also monitor all form inputs
    const formInputs = document.querySelectorAll('input, select, textarea');
    formInputs.forEach(input => {
      input.addEventListener('change', () => {
        console.log(`Form input changed: ${input.id}`);
        this.updateSaveStatus();
      });
    });
  }

  setupNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const section = link.dataset.section;
        this.switchSection(section);
      });
    });
    
    // Listen for settings updates
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'settingsUpdated') {
        console.log('Options: Settings updated, reloading...');
        this.loadSettings().then(() => {
          console.log('Options: Settings reloaded:', this.settings);
          this.applyTheme();
        });
      }
    });
  }

  switchSection(section) {
    console.log('=== SWITCHING TO SECTION:', section);
    
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
    });
    document.querySelector(`[data-section="${section}"]`).classList.add('active');

    // Update sections
    document.querySelectorAll('.section').forEach(sec => {
      sec.classList.remove('active');
    });
    document.getElementById(`${section}-section`).classList.add('active');

    // Setup appearance event listeners when switching to appearance section
    if (section === 'appearance') {
      this.setupAppearanceListeners();
    }

    this.currentSection = section;
  }

  setupAppearanceListeners() {
    console.log('=== SETTING UP APPEARANCE LISTENERS ===');
    console.log('Checking if appearance elements exist:');
    console.log('Theme radios:', document.querySelectorAll('input[name="theme"]').length);
    console.log('Compact mode:', document.getElementById('compactMode'));
    console.log('Button opacity:', document.getElementById('buttonOpacity'));
    console.log('Opacity value:', document.getElementById('opacityValue'));

    // Theme selection
    const themeRadios = document.querySelectorAll('input[name="theme"]');
    console.log('Found theme radios:', themeRadios.length);
    
    // Remove existing listeners to avoid duplicates
    themeRadios.forEach(radio => {
      const newRadio = radio.cloneNode(true);
      radio.parentNode.replaceChild(newRadio, radio);
    });
    
    // Add fresh listeners
    document.querySelectorAll('input[name="theme"]').forEach(radio => {
      radio.addEventListener('change', () => {
        console.log('Theme radio changed to:', radio.value);
        this.updateThemePreview();
        this.updateSaveStatus();
      });
    });

    // Compact mode
    const compactModeElement = document.getElementById('compactMode');
    if (compactModeElement) {
      // Remove existing listener
      const newCompactMode = compactModeElement.cloneNode(true);
      compactModeElement.parentNode.replaceChild(newCompactMode, compactModeElement);
      
      // Add fresh listener
      document.getElementById('compactMode').addEventListener('change', (e) => {
        console.log('Compact mode changed to:', e.target.checked);
        this.updateSaveStatus();
      });
      console.log('Compact mode listener added');
    } else {
      console.error('Compact mode element not found!');
    }

    // Button opacity slider
    const buttonOpacityElement = document.getElementById('buttonOpacity');
    const opacityValueElement = document.getElementById('opacityValue');
    if (buttonOpacityElement && opacityValueElement) {
      // Remove existing listener
      const newButtonOpacity = buttonOpacityElement.cloneNode(true);
      buttonOpacityElement.parentNode.replaceChild(newButtonOpacity, buttonOpacityElement);
      
      // Add fresh listener
      document.getElementById('buttonOpacity').addEventListener('input', (e) => {
        const value = e.target.value;
        console.log('Button opacity changed to:', value);
        document.getElementById('opacityValue').textContent = value + '%';
        this.updateSaveStatus();
      });
      console.log('Button opacity listener added');
    } else {
      console.error('Button opacity elements not found!');
    }
  }

  changeShortcut() {
    const shortcutInput = document.getElementById('shortcut');
    const changeButton = document.getElementById('changeShortcut');
    
    // Start recording mode
    shortcutInput.value = 'Press any key combination...';
    shortcutInput.style.background = '#fef3c7';
    shortcutInput.style.color = '#92400e';
    changeButton.textContent = 'Cancel';
    changeButton.style.background = '#ef4444';
    changeButton.style.color = 'white';
    
    let isRecording = true;
    const keysPressed = new Set();
    
    const handleKeyDown = (e) => {
      if (!isRecording) return;
      
      e.preventDefault();
      keysPressed.add(e.key);
      
      // Build shortcut string
      const modifiers = [];
      if (e.ctrlKey) modifiers.push('Ctrl');
      if (e.metaKey) modifiers.push('Cmd');
      if (e.shiftKey) modifiers.push('Shift');
      if (e.altKey) modifiers.push('Alt');
      
      const mainKey = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const shortcut = modifiers.length > 0 ? `${modifiers.join('+')}+${mainKey}` : mainKey;
      
      shortcutInput.value = shortcut;
    };
    
    const handleKeyUp = (e) => {
      if (!isRecording) return;
      
      // Finish recording when all keys are released
      if (keysPressed.size > 0) {
        setTimeout(() => {
          if (keysPressed.size === 0) {
            finishRecording();
          }
        }, 100);
      }
      keysPressed.delete(e.key);
    };
    
    const finishRecording = () => {
      isRecording = false;
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      
      // Reset button styling
      changeButton.textContent = 'Change';
      changeButton.style.background = '';
      changeButton.style.color = '';
      
      // Reset input styling
      shortcutInput.style.background = '';
      shortcutInput.style.color = '';
      
      // Validate shortcut
      const shortcut = shortcutInput.value;
      if (shortcut && shortcut !== 'Press any key combination...' && shortcut.includes('+')) {
        // Valid shortcut
        shortcutInput.style.background = '#d1fae5';
        shortcutInput.style.color = '#065f46';
        this.updateSaveStatus();
        this.showNotification(`Shortcut changed to: ${shortcut}`, 'success');
      } else {
        // Invalid shortcut, restore original
        shortcutInput.value = this.settings.shortcut || 'Ctrl+Shift+E';
        shortcutInput.style.background = '#fee2e2';
        shortcutInput.style.color = '#991b1b';
        this.showNotification('Invalid shortcut. Please use a combination like Ctrl+Shift+E', 'error');
      }
    };
    
    const cancelRecording = () => {
      if (!isRecording) return;
      isRecording = false;
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      
      // Restore original values
      shortcutInput.value = this.settings.shortcut || 'Ctrl+Shift+E';
      changeButton.textContent = 'Change';
      changeButton.style.background = '';
      changeButton.style.color = '';
      shortcutInput.style.background = '';
      shortcutInput.style.color = '';
    };
    
    // Add event listeners
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Change button to cancel during recording
    changeButton.onclick = cancelRecording;
    
    // Auto-cancel after 10 seconds
    setTimeout(() => {
      if (isRecording) {
        cancelRecording();
        this.showNotification('Shortcut recording timed out', 'warning');
      }
    }, 10000);
  }

  updateThemePreview() {
    const selectedTheme = document.querySelector('input[name="theme"]:checked')?.value || 'light';
    console.log('Theme changed to:', selectedTheme);
    // Apply theme preview to options page
    this.applyTheme(selectedTheme);
  }

  applyTheme(theme) {
    const body = document.body;
    body.classList.remove('theme-light', 'theme-dark', 'theme-auto');
    
    if (theme === 'auto') {
      // Check system preference
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        body.classList.add('theme-dark');
      } else {
        body.classList.add('theme-light');
      }
    } else {
      body.classList.add(`theme-${theme}`);
    }
  }

  updateModelOptions() {
    const provider = document.getElementById('provider').value;
    const modelSelect = document.getElementById('model');
    const currentModel = this.settings.model || '';
    
    // Clear existing options
    modelSelect.innerHTML = '';
    
    // Add options based on provider
    const modelOptions = {
      'deepseek': [
        { value: 'deepseek-chat', text: 'DeepSeek Chat' },
        { value: 'deepseek-coder', text: 'DeepSeek Coder' }
      ],
      'openai': [
        { value: 'gpt-3.5-turbo', text: 'GPT-3.5 Turbo' },
        { value: 'gpt-4', text: 'GPT-4' },
        { value: 'gpt-4-turbo', text: 'GPT-4 Turbo' }
      ],
      'anthropic': [
        { value: 'claude-3-haiku-20240307', text: 'Claude 3 Haiku' },
        { value: 'claude-3-sonnet-20240229', text: 'Claude 3 Sonnet' },
        { value: 'claude-3-opus-20240229', text: 'Claude 3 Opus' }
      ],
      'google': [
        { value: 'gemini-pro', text: 'Gemini Pro' },
        { value: 'gemini-pro-vision', text: 'Gemini Pro Vision' }
      ],
      'openrouter': [
        { value: 'google/gemma-3-27b-it', text: 'Gemma 3 27B IT' },
        { value: 'meta-llama/llama-3.1-70b-instruct', text: 'Llama 3.1 70B Instruct' },
        { value: 'openai/gpt-4o', text: 'GPT-4o' }
      ]
    };
    
    const options = modelOptions[provider] || modelOptions['deepseek'];
    
    options.forEach(option => {
      const optionElement = document.createElement('option');
      optionElement.value = option.value;
      optionElement.textContent = option.text;
      modelSelect.appendChild(optionElement);
    });
    
    // Try to restore the previously selected model if it's available for this provider
    const availableModels = options.map(opt => opt.value);
    if (availableModels.includes(currentModel)) {
      modelSelect.value = currentModel;
    } else {
      // Set to first option if previous model is not available
      modelSelect.value = options[0].value;
    }
  }

  populateForm() {
    console.log('=== POPULATING FORM ===');
    console.log('Current settings:', this.settings);
    
    // API Configuration
    document.getElementById('provider').value = this.settings.provider || 'deepseek';
    this.updateModelOptions(); // Update model options based on provider
    document.getElementById('apiKey').value = this.settings.apiKey || '';
    document.getElementById('customPrompt').value = this.settings.customPrompt || '';

    // Behavior Settings
    document.getElementById('autoEnhance').checked = this.settings.autoEnhance || false;
    document.getElementById('showNotifications').checked = this.settings.showNotifications !== false;
    document.getElementById('showButton').checked = this.settings.showButton !== false;
    document.getElementById('shortcut').value = this.settings.shortcut || 'Ctrl+Shift+E';
    document.getElementById('blacklist').value = this.settings.blacklist || '';
    
    // Appearance Settings
    console.log('=== POPULATING APPEARANCE SETTINGS ===');
    const theme = this.settings.theme || 'light';
    console.log('Setting theme to:', theme);
    const themeRadio = document.querySelector(`input[name="theme"][value="${theme}"]`);
    console.log('Found theme radio:', themeRadio);
    if (themeRadio) {
      themeRadio.checked = true;
      console.log('Theme radio checked');
    }
    
    const compactModeElement = document.getElementById('compactMode');
    if (compactModeElement) {
      compactModeElement.checked = this.settings.compactMode || false;
      console.log('Compact mode set to:', compactModeElement.checked);
    }
    
    const buttonOpacityElement = document.getElementById('buttonOpacity');
    const opacityValueElement = document.getElementById('opacityValue');
    if (buttonOpacityElement && opacityValueElement) {
      const opacity = this.settings.buttonOpacity || 90;
      buttonOpacityElement.value = opacity;
      opacityValueElement.textContent = opacity + '%';
      console.log('Button opacity set to:', opacity);
    }
    
    // Apply theme to options page
    this.applyTheme(theme);
    
    console.log('Form populated with behavior settings:');
    console.log('autoEnhance:', this.settings.autoEnhance);
    console.log('showNotifications:', this.settings.showNotifications);
    console.log('showButton:', this.settings.showButton);
    console.log('shortcut:', this.settings.shortcut);
    console.log('blacklist:', this.settings.blacklist);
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

  async testApiKey() {
    const apiKey = document.getElementById('apiKey').value.trim();
    const testBtn = document.getElementById('testKey');
    
    if (!apiKey) {
      this.showNotification('Please enter an API key first', 'error');
      return;
    }

    const originalText = testBtn.textContent;
    testBtn.textContent = 'Testing...';
    testBtn.disabled = true;

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'validateApiKey',
        apiKey: apiKey
      });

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
        this.showNotification('Invalid API key', 'error');
      }
    } catch (error) {
      console.error('API key test error:', error);
      this.showNotification('Failed to test API key', 'error');
    } finally {
      testBtn.disabled = false;
      if (testBtn.textContent === 'Testing...') {
        testBtn.textContent = originalText;
      }
    }
  }

  async saveSettings() {
    // Get appearance settings first for debugging
    const selectedTheme = document.querySelector('input[name="theme"]:checked')?.value || 'light';
    const compactMode = document.getElementById('compactMode').checked;
    const buttonOpacity = parseInt(document.getElementById('buttonOpacity').value);
    
    console.log('=== APPEARANCE SETTINGS DEBUG ===');
    console.log('Selected theme:', selectedTheme);
    console.log('Compact mode:', compactMode);
    console.log('Button opacity:', buttonOpacity);
    console.log('Theme radio element:', document.querySelector('input[name="theme"]:checked'));
    console.log('Compact mode element:', document.getElementById('compactMode'));
    console.log('Button opacity element:', document.getElementById('buttonOpacity'));

    const newSettings = {
      // API Configuration
      provider: document.getElementById('provider').value,
      apiKey: document.getElementById('apiKey').value.trim(),
      customPrompt: document.getElementById('customPrompt').value.trim(),
      model: document.getElementById('model').value,
      
      // Behavior Settings
      autoEnhance: document.getElementById('autoEnhance').checked,
      showNotifications: document.getElementById('showNotifications').checked,
      showButton: document.getElementById('showButton').checked,
      shortcut: document.getElementById('shortcut').value,
      blacklist: document.getElementById('blacklist').value,
      
      // Appearance Settings
      theme: selectedTheme,
      compactMode: compactMode,
      buttonOpacity: buttonOpacity
    };

    console.log('=== SAVING SETTINGS ===');
    console.log('New settings to save:', newSettings);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'saveSettings',
        settings: newSettings
      });

      console.log('Save response:', response);

      if (response.success) {
        this.settings = newSettings;
        this.originalSettings = { ...newSettings };
        this.updateSaveStatus(true);
        this.showNotification('Settings saved successfully!', 'success');
        console.log('Settings saved successfully');
        
        // Notify all content scripts that settings have been updated
        chrome.tabs.query({}, (tabs) => {
          tabs.forEach(tab => {
            chrome.tabs.sendMessage(tab.id, { action: 'settingsUpdated' }).catch(() => {
              // Ignore errors for tabs that don't have content script
            });
          });
        });
      } else {
        console.log('Save failed:', response);
        this.showNotification('Failed to save settings', 'error');
      }
    } catch (error) {
      console.error('Save settings error:', error);
      this.showNotification('Failed to save settings', 'error');
    }
  }

  resetForm() {
    this.populateForm();
    this.updateSaveStatus(true);
    this.showNotification('Form reset to last saved state', 'info');
  }

  exportSettings() {
    const settingsData = {
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      settings: this.settings
    };

    const blob = new Blob([JSON.stringify(settingsData, null, 2)], {
      type: 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-enhancer-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.showNotification('Settings exported successfully', 'success');
  }

  async importSettings(file) {
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.settings) {
        throw new Error('Invalid settings file format');
      }

      this.settings = { ...data.settings };
      this.populateForm();
      this.updateSaveStatus();
      this.showNotification('Settings imported successfully. Click "Save Settings" to apply.', 'info');
    } catch (error) {
      console.error('Import settings error:', error);
      this.showNotification('Failed to import settings. Please check the file format.', 'error');
    }
  }

  updateSaveStatus(saved = false) {
    console.log('=== UPDATE SAVE STATUS ===');
    console.log('Saved parameter:', saved);
    console.log('Current settings:', this.settings);
    console.log('Original settings:', this.originalSettings);
    
    const statusElement = document.getElementById('saveStatus');
    const statusDot = statusElement.querySelector('.status-dot');
    const statusText = statusElement.querySelector('span:last-child');

    if (saved) {
      statusDot.style.background = '#10b981';
      statusText.textContent = 'All changes saved';
      console.log('Status: All changes saved');
    } else {
      const hasChanges = JSON.stringify(this.settings) !== JSON.stringify(this.originalSettings);
      console.log('Has changes:', hasChanges);
      console.log('Settings comparison:', JSON.stringify(this.settings) !== JSON.stringify(this.originalSettings));
      
      if (hasChanges) {
        statusDot.style.background = '#f59e0b';
        statusText.textContent = 'Changes not saved';
        console.log('Status: Changes not saved');
      } else {
        statusDot.style.background = '#10b981';
        statusText.textContent = 'All changes saved';
        console.log('Status: All changes saved (no changes)');
      }
    }
  }

  showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.style.display = 'block';

    setTimeout(() => {
      notification.style.display = 'none';
    }, 3000);
  }
}

// Initialize options controller when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new OptionsController();
});
