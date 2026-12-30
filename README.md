# Sound Syntax - Alpha

**Sound Syntax** is a Visual Studio Code extension designed to enhance your coding experience through auditory feedback. It plays customizable audio cue when your cursor hovers over the beginning of a token in your code, helping you easily identify different syntax elements. This feature is especially beneficial for **screen reader users**, as it provides audio cues for code elements.

![The image shows a C# code snippet that defines a class named "TreeNode" . The cursor is positioned at the beginning of the "class"; keyword, which is highlighted. At the bottom of the interface, an informational message labeled "keyword"; indicates the type of token currently being hovered over. This auditory feedback feature helps users easily identify syntax elements in their code.](https://i.imgur.com/YjnxG06.png)

## Features

- **Auditory Feedback**: Hear different sounds for various syntax elements (e.g., functions, variables, classes) in your code.
- **Customizable Sounds**: Configure the sounds for each syntax element.

## Extension Settings

- `soundsyntax.enable`: Disable/enable this extension.
- `soundSyntax.lineSounds`: When moving to another line, play the sound of the first name on the line if there is no sound at the cursor. On by default.
- `soundSyntax.syntaxTokens`: Also play sounds for keywords, strings, numbers, comments, operators and punctuation in languages that do not report them, such as TypeScript. Off by default.
- `soundsyntax.tokenTypes`: Configure the sounds for each syntax element.

## Extension Commands

- `soundsyntax.currentTokenType` : Get the type of the token currently being hovered over.
- `soundsyntax.setVolume` : Set the volume of the audio cues.
- `soundSyntax.toggleSyntaxTokens` : Disable/enable the extra keyword, string, number and punctuation sounds.
- `soundsyntax.toggle`: Disable/enable Sound Syntax.

## Contribution

Contributions are welcome! If you'd like to help improve Sound Syntax, please fork the repository and submit a pull request.
