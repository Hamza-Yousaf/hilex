<div align="center">
  <img src="images/hilex-128.png" alt="hilex logo" width="128">
  <h1>hilex</h1>
  <p>Highlight any word on a page and see its definition in an onscreen overlay.</p>
</div>

<!-- IMAGE: main screenshot or GIF
<p align="center"><img src="images/demo.gif" alt="hilex turning a highlighted word into a definition" width="700"></p>
-->

## Install

1. Download this repo with **Code > Download ZIP** and unzip it, or clone it:
   ```
   git clone https://github.com/Hamza-Yousaf/hilex.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** in the top right.
4. Click **Load unpacked** and select the folder that contains `manifest.json`.
5. Refresh any tabs you already had open.

Keep the folder where it is: Chrome loads hilex from it.

## Use

1. Highlight a single word.
2. Press **Ctrl + Space**, or click the bubble, to open the definition.
3. Press **Esc** or click elsewhere to close it.

<!-- IMAGE: the bubble and the definition card side by side
<p align="center">
  <img src="images/bubble.png" alt="Ctrl + Space bubble above a highlighted word" width="340">
  <img src="images/card.png" alt="Definition card" width="340">
</p>
-->

hilex does not work inside text boxes, embedded frames, or Chrome's own pages.

## Privacy

hilex has no accounts, tracking or analytics. A word is sent to the dictionary service only when you open its definition.

## Credits

Definitions come from [Free Dictionary API](https://dictionaryapi.dev), which uses [Wiktionary](https://en.wiktionary.org) content under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
