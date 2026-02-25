class BackgroundService {
  constructor() {
    console.log('=== BACKGROUND SERVICE v2.0 STARTED ===');
    this.init();
  }

  init() {
    this.setupMessageHandlers();
    this.setupInstallHandler();
  }

  setupMessageHandlers() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep the message channel open for async response
    });
  }

  setupInstallHandler() {
    chrome.runtime.onInstalled.addListener((details) => {
      if (details.reason === 'install') {
        // Set default settings
        chrome.storage.sync.set({
          apiKey: '',
          model: 'deepseek-chat',
          temperature: 0.7,
          maxTokens: 2000,
          autoEnhance: false,
          showNotifications: true
        });
        
        // Open options page on first install
        chrome.runtime.openOptionsPage();
      }
    });
  }

  async handleMessage(request, sender, sendResponse) {
    console.log('=== Background Message Received ===');
    console.log('Action:', request.action);
    console.log('Request data:', request);
    
    try {
      switch (request.action) {
        case 'enhanceText':
          console.log('=== ENHANCE TEXT REQUEST ===');
          console.log('Text to enhance:', request.text);
          
          try {
            const settings = await this.getSettings();
            console.log('Current settings:', settings);
            console.log('API Key exists:', !!settings.apiKey);
            console.log('Provider exists:', !!settings.provider);
            console.log('API Key length:', settings.apiKey?.length || 0);
            
            if (!settings || !settings.apiKey || !settings.provider) {
              console.log('Missing API key or provider in settings');
              sendResponse({ success: false, error: 'API key or provider not configured' });
              break;
            }
            
            console.log('Settings look good, proceeding with enhancement...');
            const enhancedText = await this.enhanceTextWithAI(request.text, settings);
            console.log('Enhanced text:', enhancedText);
            
            sendResponse({ success: true, enhancedText });
          } catch (error) {
            console.error('Enhancement error:', error);
            console.error('Error stack:', error.stack);
            sendResponse({ success: false, error: error.message });
          }
          break;
          
        case 'getSettings':
          const settings = await this.getSettings();
          sendResponse({ success: true, settings });
          break;
          
        case 'saveSettings':
          await this.saveSettings(request.settings);
          sendResponse({ success: true });
          break;
          
        case 'validateApiKey':
          console.log('=== VALIDATE API KEY REQUEST ===');
          console.log('API Key:', request.apiKey.substring(0, 20) + '...');
          console.log('Provider:', request.provider);
          
          const isValid = await this.validateApiKey(request.apiKey, request.provider);
          console.log('Validation result:', isValid);
          sendResponse({ success: true, isValid });
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background script error:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async enhanceTextWithAI(text, settings) {
    console.log('=== ENHANCE TEXT WITH AI ===');
    console.log('Settings received:', settings);
    console.log('Custom prompt:', settings?.customPrompt);
    
    // Check if there's a custom prompt
    let userPrompt;
    if (settings && settings.customPrompt && settings.customPrompt.trim().length > 0) {
      console.log('Using custom prompt:', settings.customPrompt);
      userPrompt = `Please enhance this text: "${text}". Additional instructions: ${settings.customPrompt}`;
    } else {
      console.log('Using default prompt');
      userPrompt = `Please enhance this text to make it more professional and effective: "${text}"`;
    }

    switch (settings?.provider) {
      case 'openai':
        return this.enhanceWithOpenAI(text, settings, userPrompt);
      case 'anthropic':
        return this.enhanceWithAnthropic(text, settings, userPrompt);
      case 'google':
        return this.enhanceWithGoogle(text, settings, userPrompt);
      case 'openrouter':
        return this.enhanceWithOpenRouter(text, settings, userPrompt);
      case 'deepseek':
      default:
        return this.enhanceWithDeepSeek(text, settings, userPrompt);
    }
  }

  async enhanceWithDeepSeek(text, settings, userPrompt) {
    const prompt = userPrompt || this.buildEnhancementPrompt(text);
    
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at improving and enhancing text for better clarity, effectiveness, and impact. Your task is to rewrite the given text to be more professional, clear, and compelling while maintaining the original intent. Focus on improving structure, word choice, and overall effectiveness. Do not add information that wasn\'t in the original text. Return only the enhanced text without any explanations or formatting.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: settings.temperature || 0.7,
        max_tokens: settings.maxTokens || 2000,
        stream: false
      })
    });

    return this.handleAPIResponse(response, 'DeepSeek');
  }

  async enhanceWithOpenAI(text, settings, userPrompt) {
    const prompt = userPrompt || this.buildEnhancementPrompt(text);
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are an expert at improving and enhancing text for better clarity, effectiveness, and impact. Your task is to rewrite the given text to be more professional, clear, and compelling while maintaining the original intent. Focus on improving structure, word choice, and overall effectiveness. Do not add information that wasn\'t in the original text. Return only the enhanced text without any explanations or formatting.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: settings.temperature || 0.7,
        max_tokens: settings.maxTokens || 2000
      })
    });

    return this.handleAPIResponse(response, 'OpenAI');
  }

  async enhanceWithAnthropic(text, settings, userPrompt) {
    const prompt = userPrompt || this.buildEnhancementPrompt(text);
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': settings.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: settings.model || 'claude-3-haiku-20240307',
        max_tokens: settings.maxTokens || 2000,
        temperature: settings.temperature || 0.7,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    return this.handleAPIResponse(response, 'Anthropic', 'content');
  }

  async enhanceWithGoogle(text, settings, userPrompt) {
    const prompt = userPrompt || this.buildEnhancementPrompt(text);
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${settings.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: settings.temperature || 0.7,
          maxOutputTokens: settings.maxTokens || 2000
        }
      })
    });

    return this.handleAPIResponse(response, 'Google', 'text');
  }

  async enhanceWithOpenRouter(text, settings, userPrompt) {
    const prompt = userPrompt || this.buildEnhancementPrompt(text);
    
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`,
        'HTTP-Referer': 'https://localhost:3000',
        'X-Title': 'Universal AI Prompt Enhancer'
      },
      body: JSON.stringify({
        model: settings.model || 'google/gemma-3-27b-it',
        messages: [
          {
            role: 'system',
            content: `You are a professional writing expert. Please enhance the following text to make it more professional, clear, and effective. Improve the vocabulary, sentence structure, and overall impact while maintaining the original meaning. Return only the enhanced text without any explanations.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: settings.temperature || 0.8,
        max_tokens: settings.maxTokens || 2000
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`OpenRouter API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response from OpenRouter API');
    }
    
    return data.choices[0].message.content.trim();
  }

  async handleAPIResponse(response, provider, contentField = 'content') {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`${provider} API error: ${response.status} - ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    
    let enhancedText;
    
    switch (provider) {
      case 'Anthropic':
        if (!data.content || !data.content[0]) {
          throw new Error('Invalid response from Anthropic API');
        }
        enhancedText = data.content[0][contentField];
        break;
        
      case 'Google':
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
          throw new Error('Invalid response from Google API');
        }
        enhancedText = data.candidates[0].content.parts[0][contentField];
        break;
        
      case 'OpenRouter':
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
          throw new Error('Invalid response from OpenRouter API');
        }
        enhancedText = data.choices[0].message[contentField];
        break;
    }
    
    return enhancedText.trim();
  }

  buildEnhancementPrompt(text) {
    return `Please enhance the following text to make it more professional, clear, and effective:

Original text:
"${text}"

Enhanced version:`;
  }

  async getSettings() {
    console.log('=== GET SETTINGS ===');
    return new Promise((resolve) => {
      chrome.storage.sync.get([
        'provider',
        'apiKey',
        'model',
        'customPrompt',
        'temperature',
        'maxTokens',
        'autoEnhance',
        'showNotifications',
        'showButton',
        'shortcut',
        'blacklist',
        'theme',
        'compactMode',
        'buttonOpacity'
      ], (result) => {
        const settings = {
          provider: result.provider || 'deepseek',
          apiKey: result.apiKey || '',
          model: result.model || 'deepseek-chat',
          customPrompt: result.customPrompt || '',
          temperature: result.temperature || 0.7,
          maxTokens: result.maxTokens || 2000,
          autoEnhance: result.autoEnhance || false,
          showNotifications: result.showNotifications !== false,
          showButton: result.showButton !== false,
          shortcut: result.shortcut || 'Ctrl+Shift+E',
          blacklist: result.blacklist || '',
          theme: result.theme || 'light',
          compactMode: result.compactMode || false,
          buttonOpacity: result.buttonOpacity || 90
        };
        console.log('Settings retrieved:', settings);
        resolve(settings);
      });
    });
  }

  async saveSettings(settings) {
    return new Promise((resolve) => {
      chrome.storage.sync.set(settings, () => {
        resolve();
      });
    });
  }

  async validateApiKey(apiKey, provider = 'deepseek') {
    console.log(`=== VALIDATE API KEY START ===`);
    console.log(`Provider: ${provider}`);
    console.log(`API Key: ${apiKey.trim().substring(0, 20)}...`);
    
    if (!apiKey || apiKey.trim().length === 0) {
      console.log('API key is empty or invalid');
      return false;
    }

    try {
      let response;
      
      switch (provider) {
        case 'openai':
          console.log('Using OpenAI validation');
          response = await fetch('https://api.openai.com/v1/models', {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${apiKey.trim()}`
            }
          });
          break;
          
        case 'anthropic':
          console.log('Using Anthropic validation');
          response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': apiKey.trim(),
              'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
              model: 'claude-3-haiku-20240307',
              max_tokens: 1,
              messages: [{ role: 'user', content: 'test' }]
            })
          });
          break;
          
        case 'google':
          console.log('Using Google validation');
          response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey.trim()}`);
          break;
          
        case 'openrouter':
          console.log('=== USING OPENROUTER VALIDATION ===');
          return await this.validateOpenRouterKey(apiKey.trim());
          
        case 'deepseek':
        default:
          console.log('Using DeepSeek validation (default)');
          response = await fetch('https://api.deepseek.com/v1/models', {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${apiKey.trim()}`
            }
          });
          break;
      }

      console.log(`API validation result: ${response.ok}`);
      return response.ok;
    } catch (error) {
      console.error('API key validation error:', error);
      console.error('Error details:', error.message);
      return false;
    }
  }

  async validateOpenRouterKey(apiKey) {
    console.log('=== OPENROUTER VALIDATION START ===');
    console.log(`Testing key: ${apiKey.substring(0, 15)}...`);
    
    // Test for invalid formats
    if (apiKey.length < 10) {
      console.log('❌ API key too short');
      return false;
    }
    
    if (!apiKey.startsWith('sk-or-v1-') && !apiKey.startsWith('sk-')) {
      console.log('❌ Invalid API key format. Must start with "sk-or-v1-" or "sk-"');
      return false;
    }
    
    try {
      // Test 1: Try to get models
      console.log('Making request to https://openrouter.ai/api/v1/models');
      
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log(`Response status: ${response.status}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.log(`Error response: ${errorText}`);
        return false;
      }
      
      const modelsData = await response.json();
      console.log(`Models response: ${JSON.stringify(modelsData, null, 2)}`);
      
      if (!modelsData || !modelsData.data || !Array.isArray(modelsData.data) || modelsData.data.length === 0) {
        console.log('❌ Invalid API response - no models found');
        return false;
      }
      
      // Test 2: Try a chat completion (more restrictive)
      console.log('Testing chat completion...');
      
      const chatResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://localhost:3000',
          'X-Title': 'Test'
        },
        body: JSON.stringify({
          model: 'google/gemma-3-27b-it',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1
        })
      });
      
      console.log(`Chat request headers: Authorization: Bearer ${apiKey.substring(0, 15)}...`);
      console.log(`Chat response status: ${chatResponse.status}`);
      
      if (chatResponse.ok) {
        console.log(`✅ API key is valid and working! Found ${modelsData.data.length} models.`);
        return true;
      } else {
        const chatError = await chatResponse.text();
        console.log(`Chat error: ${chatError}`);
        console.log(`⚠️ API key valid but may have no credits. Found ${modelsData.data.length} models.`);
        return false; // Changed to false for strict validation
      }
      
    } catch (error) {
      console.log(`Network error: ${error.message}`);
      return false;
    }
  }
}

// Initialize the background service
new BackgroundService();
