# Change Log

All notable changes to the "soundsyntax" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## Unreleased

- Features
  - "Learn Sounds" command: a list of code elements that plays the sound of each one as you move through it.
  - "Turn Sounds Off" and "Turn Sounds On" replace "Disable/Enable Extension", and only the one that applies is in the Command Palette. Keyboard shortcuts for `soundSyntax.toggle` still work.
  - "Say Current Token Type" replaces "Get Current Token Type" and now also answers in words, or says that there is no token.
  - "Set Volume" starts with the current volume, accepts only numbers from 1 to 100, and confirms the change with a message and a sound.
  - The token settings say whether they will turn a sound on or off.
- Bug Fixes
  - Sounds now work in folders that you have not trusted yet (Restricted Mode).
  - Without a sound device, the commands no longer fail. One message says that sounds cannot play.
  - The extension runs on your own computer when you work in WSL, over SSH or in a container, where its sounds could not be heard before.

## [0.3.2] - 30-12-2026

- Features
  - Moving to another line, such as with the up and down arrows, plays the sound of the first name on the line if there is no sound at the cursor. Turn it off with the `soundSyntax.lineSounds` setting.

## [0.3.1] - 30-12-2026

- Bug Fixes
  - Sounds no longer overlap when the cursor moves quickly. A new sound stops the previous one.
  - A sound that is ready only after the cursor has moved on is no longer played.
  - Sounds start sooner after opening a file, because its tokens are loaded before the cursor moves.
  - Names such as functions and variables now have sounds in files without semantic tokens, such as TypeScript files over 100,000 characters.
- Improvements
  - All sounds now play at about the same loudness. The variable sound was much louder than the others, and the keyword, operator and number sounds were quieter.
  - The extension is bundled, so it is about 25% smaller to download and installs 30 files instead of 372.

## [0.3.0] - 25-12-2026

- Bug Fixes

  - Fixed the wrong sound, or no sound, being played in recent VS Code versions.
  - Pressing Escape in the token settings no longer deletes the sound path.
  - Function and method, and number and punctuation, no longer share the same sound.
  - Function and string sounds are longer, so they are easier to hear over a screen reader.
  - "Edit token information text" in the token settings now works.
  - Class sound is enabled by default.

- Features

  - Added the `soundSyntax.syntaxTokens` setting and a command to toggle it. It plays sounds for keywords, strings, numbers, comments, operators and punctuation in languages without semantic tokens for them, such as TypeScript and JavaScript. Off by default.

- New Sounds
  - Added new sounds for type, parameter, property and comment tokens. Class, interface and enum use the type sound, field uses the property sound, and boolean and enum member use the number sound.

## [0.2.1] - 12-11-2024

- New Sounds
  - Added new sounds for function, keyword, method, number, operator, punctation, string and variable tokens.

## [0.2.0] - 08-11-2024

- Bug Fixes

  - Warning notifications are disabled by default.

- Features
  - Added get the type of the token currently being hovered over with the menu
  - Added token settings

## [0.1.1] - 28-10-2024

- Bug Fixes
  - Fixed dependency issues with the extension.

## [0.1.0] - 28-10-2024

- Features
  - Added volume control for sound playback.

## [0.0.1] - 27-10-2024

- Features
  - Added configuration settings for token types, including sound file paths and notification preferences.
  - Implemented sound playback for token types based on user configuration.
