# Sound Syntax

Sound Syntax plays a short sound for the code at your cursor: one sound for a function, another for a variable, another for a type, and so on. It is made for blind and low vision programmers who use a screen reader. The sounds play together with your screen reader and do not replace its speech.

This is an early version, and feedback from screen reader users is very welcome. See [Feedback](#feedback).

## Getting started with a screen reader

1. Install **Sound Syntax** by Emre Cebeci from the Extensions view (Ctrl+Shift+X). It starts working right away.
2. Open the Command Palette (Ctrl+Shift+P), type `learn sounds` and press Enter. Press the up and down arrows to move through the list. Your screen reader says the name of a code element, and about a second later you hear its sound. Enter plays the sound again, and Escape closes the list.
3. Open a code file and move around:
   - **Up and down arrows** play the sound of the first name on the line.
   - **Left and right arrows, and Ctrl with left or right,** play the sound of a name when the cursor reaches its start.
4. If you hear a sound and are not sure what it means, press Ctrl+K and then Ctrl+Y. Your screen reader says the answer in words. The command is `Say Current Token Type`.

To stop the sounds, run `Turn Sounds Off` from the Command Palette. `Turn Sounds On` brings them back.

On a Mac, use Cmd instead of Ctrl in these shortcuts.

## What each sound means

You can listen to the sounds before installing. Each link opens a short sound file.

- [Function](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/function.wav)
- [Method](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/method.wav)
- [Variable](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/variable.wav)
- [Parameter](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/parameter.wav)
- [Property or field](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/property.wav)
- [Type, class, interface or enum](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/type.wav)
- [Anything else, such as a namespace](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/default.wav)

These play in all languages only when extra sounds are on, because they are frequent. Some languages play them without that setting:

- [Keyword](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/keyword.wav)
- [String](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/string.wav)
- [Number, boolean or enum member](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/number.wav)
- [Operator](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/operator.wav)
- [Punctuation](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/punctuation.wav)
- [Comment](https://github.com/ecebeci/SoundSyntax/raw/master/sounds/comment.wav)

**Silence** means that there is no name there, for example on an empty line, a line with only a bracket, or a comment.

## If you hear nothing

- Try a line with a function or variable name on it. Many lines have none.
- Just after you open a file, the language support of VS Code may need a few seconds to start.
- The sounds depend on the language support that you have installed. TypeScript and JavaScript work without another extension. In Python without a language extension, you hear definitions of functions and classes, but not variables.
- Run `Turn Sounds On` from the Command Palette. It says if the sounds were already on.

## Commands

Open the Command Palette and type `sound syntax` to find all of them.

- **Learn Sounds**: a list of code elements that plays the sound of each one.
- **Turn Sounds Off** and **Turn Sounds On**: they also say if nothing had to change. For a keyboard shortcut, assign one to `soundSyntax.toggle` in `keybindings.json`.
- **Say Current Token Type** (Ctrl+K Ctrl+Y): says what is at the cursor and plays its sound.
- **Set Volume**: a number from 1 to 100.
- **Token Settings**: turn the sound of one code element on or off, or use your own sound file.
- **Enable/Disable Keyword, String, Number and Punctuation Sounds**: the extra sounds. Off by default.
- **Enable/Disable All Information Notifications**: also shows the name of each element as a notification, which your screen reader may speak. Off by default.

## Settings

Open Settings (Ctrl+Comma) and type `sound syntax`.

- `soundSyntax.enable`: turns the sounds on or off.
- `soundSyntax.volume`: the volume, from 1 to 100.
- `soundSyntax.lineSounds`: plays the sound of the first name on the line when you move to another line. On by default.
- `soundSyntax.syntaxTokens`: plays the extra sounds for keywords, strings, numbers, comments, operators and punctuation in languages that do not report them, such as TypeScript. Off by default.
- `soundSyntax.notificationMessage`: shows the name of each element as a notification. Off by default.
- `soundSyntax.tokens`: the sound and notification of each code element.

## Known limits

- It has been tested with NVDA on Windows, but not yet by people who use a screen reader every day. It has not been tested with JAWS, Narrator, VoiceOver or Orca.
- The sound starts at about the same moment as the speech of your screen reader.
- When you press keys very quickly, VS Code does not report every cursor move, so a sound can be missing.

## Feedback

Does it help you, or does it get in the way? Both answers are useful. Please [open an issue on GitHub](https://github.com/ecebeci/SoundSyntax/issues/new) and say which screen reader and programming language you use. If you turned the sounds off, the reason is the most useful thing you can tell.

## Contributing

Contributions are welcome. Please fork [the repository](https://github.com/ecebeci/SoundSyntax) and open a pull request.
