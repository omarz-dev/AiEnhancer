# Universal AI Prompt Enhancer

A Chrome extension that enhances your text using AI power anywhere on the web. Think of it as "Grammarly, but for AI prompts."

## Features

- **Universal Compatibility**: Works on any website with text fields - ChatGPT, Claude, Gemini, email, social media, and more
- **AI-Powered Enhancement**: Uses DeepSeek API to intelligently improve your text for better clarity and effectiveness
- **Multiple Trigger Methods**: Use keyboard shortcuts (Ctrl+Shift+E) or floating enhancement buttons
- **Customizable Settings**: Adjust enhancement style, language, and behavior to your preferences
- **Privacy-Focused**: Your API key is stored securely and never shared
- **Real-time Processing**: Fast AI enhancement with clear feedback

## Installation

### From Source

1. Clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension directory
5. Configure your DeepSeek API key in the extension popup

### From Chrome Web Store

*(Coming soon)*

## Setup

1. **Get your DeepSeek API key**:
   - Visit [DeepSeek Platform](https://platform.deepseek.com)
   - Create an account and generate an API key
   - Copy the key (starts with `sk-`)

2. **Configure the extension**:
   - Click the extension icon in Chrome toolbar
   - Enter your API key
   - Click "Save Configuration"

## Usage

### Keyboard Shortcut
Press `Ctrl+Shift+E` (or `Cmd+Shift+E` on Mac) when focused on any text field to enhance it.

### Floating Button
When you focus on a text field, an "Enhance" button will appear nearby. Click it to enhance your text.

### Extension Popup
Click the extension icon to access settings and trigger enhancement on the current page.

## Configuration Options

### API Settings
- **API Key**: Your DeepSeek API key
- **Model**: Choose between DeepSeek Chat or DeepSeek Coder
- **Creativity Level**: Adjust AI creativity (0.0 - 1.0)
- **Max Response Length**: Set maximum tokens for AI responses

### Enhancement Settings
- **Enhancement Focus**: Choose enhancement style (balanced, professional, concise, creative, technical)
- **Language**: Select output language or auto-detect
- **Preserve Formatting**: Keep original text formatting

### Behavior Settings
- **Auto-enhance on paste**: Automatically offer enhancement when pasting text
- **Show notifications**: Display success/error notifications
- **Show enhancement button**: Display floating enhancement button
- **Website blacklist**: Exclude specific websites

### Advanced Settings
- **Request timeout**: Set API request timeout
- **Retry attempts**: Configure retry logic for failed requests
- **Debug mode**: Enable detailed logging

## Supported Websites

The extension works universally on any website with editable text fields, including:

- **AI Chat Platforms**: ChatGPT, Claude, Gemini, Perplexity
- **Email**: Gmail, Outlook, Yahoo Mail
- **Social Media**: Twitter, Facebook, LinkedIn, Reddit
- **Productivity**: Google Docs, Notion, Slack, Microsoft Teams
- **Development**: GitHub, GitLab, Stack Overflow
- **And many more...**

## Privacy & Security

- ✅ API keys are stored locally using Chrome's secure storage
- ✅ No data is sent to third-party servers except the DeepSeek API
- ✅ Text is only sent when you explicitly request enhancement
- ✅ No tracking or analytics by default
- ✅ Open source and auditable code

## Development

### Building from Source

```bash
# Clone the repository
git clone https://github.com/your-repo/universal-ai-enhancer.git
cd universal-ai-enhancer

# Load in Chrome
# 1. Open chrome://extensions/
# 2. Enable Developer mode
# 3. Click "Load unpacked"
# 4. Select the repository directory
```

### Project Structure

```
universal-ai-enhancer/
├── manifest.json          # Extension manifest
├── content.js             # Content script for webpage interaction
├── background.js          # Service worker for API communication
├── popup.html/js/css      # Extension popup interface
├── options.html/js/css    # Settings page
├── styles.css             # Content script styles
├── icons/                 # Extension icons
└── README.md              # This file
```

### Key Components

- **Content Script**: Detects text fields and handles user interactions
- **Background Script**: Manages API calls and secure storage
- **Popup Interface**: Quick settings and actions
- **Options Page**: Comprehensive configuration

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Troubleshooting

### Common Issues

**Extension not working on a website**
- Check if the website is in the blacklist
- Try refreshing the page
- Ensure the text field is supported

**API key errors**
- Verify your DeepSeek API key is correct
- Check if you have sufficient API credits
- Ensure your key has the required permissions

**Slow response times**
- Check your internet connection
- Try reducing the max tokens setting
- Consider using a lower temperature setting

### Debug Mode

Enable debug mode in the advanced settings to see detailed logging in the browser console.

## Changelog

### v1.0.0
- Initial release
- Universal text enhancement
- DeepSeek API integration
- Keyboard shortcuts and floating buttons
- Comprehensive settings page
- Multi-language support

## License

MIT License - see LICENSE file for details.

## Support

- **GitHub Issues**: [Report bugs and request features](https://github.com/your-repo/universal-ai-enhancer/issues)
- **Documentation**: [Full documentation](https://github.com/your-repo/universal-ai-enhancer/wiki)
- **Community**: [Discussions and Q&A](https://github.com/your-repo/universal-ai-enhancer/discussions)

---

**Made with ❤️ for better AI communication**
