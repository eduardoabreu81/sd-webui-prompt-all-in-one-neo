<p align="center">
  <img src=".github/banner.png" alt="Banner"/>
</p>
# ✏️ Prompt All-in-One Neo

<div align="center">

[![Forge Neo](https://img.shields.io/badge/Forge-Neo-blue)](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo)
[![reForge](https://img.shields.io/badge/reForge-Gradio_6-blue)](https://github.com/Panchovix/stable-diffusion-webui-reForge)
[![Version](https://img.shields.io/badge/Version-0.5.2-brightgreen)](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/eduardoabreu81/sd-webui-prompt-all-in-one-neo?style=flat-square)](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/stargazers)

> **Extension for [Stable Diffusion WebUI Forge - Neo](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo) and [reForge](https://github.com/Panchovix/stable-diffusion-webui-reForge)**

</div>

> ⚠️ **This is a fork.** All core functionality was created by [Physton](https://github.com/Physton) in the original [sd-webui-prompt-all-in-one](https://github.com/Physton/sd-webui-prompt-all-in-one). This Neo fork exists to keep the extension working on Forge Neo and reForge and to apply community-reported UX fixes that were never merged upstream. If you run neither, **please use the original extension instead**.

---

## 📋 Table of Contents

- [What's New](#-whats-new)
- [Features](#-features)
  - [Quality Presets](#-quality-presets-)
- [Demo](#-demo)
- [Installation](#-installation)
- [Language Support](#-language-support)
- [Translation APIs](#-translation-apis)
- [Credits](#-credits)

---

## 🆕 What's New

### v0.5.2 - Numbers Stay as You Typed Them

- **Prompt scheduling keeps your numbers** - `[cat:dog:1.0]` no longer turns into `[cat:dog:1]`. The WebUI reads `1.0` as 100% of the steps but `1` as step 1, so the swap happened right at the start. A number in a tag now only changes when you change it in the panel
- **A LoRA set to 0 stays at 0** - lowering a LoRA to 0 in the panel used to remove the number, and a LoRA without a number loads at full strength
- **Text after a colon is no longer read as a weight** - `subject: 1girl` lost its space and was treated as the tag `subject` with weight 1, so changing its weight broke the text
- **The last words you type always become tags** - with [Tag Autocomplete Neo](https://github.com/eduardoabreu81/sd-webui-tagcomplete-neo) installed, clicking outside the prompt while its list was open could leave them out of the panel until your next edit

### v0.5.1 - LoRA Popup Stays Clear of the Tag

- **The LoRA info popup no longer covers the tag** - with a LoRA that has many trigger words, the popup could open right on top of its tag or of the toolbar above it (weight, brackets, delete), so the tag could not be edited or deleted. It now keeps clear of both: it opens below the tag, or above when it only fits there, and when it fits on neither side it takes the larger one and the trigger words scroll inside the popup

### v0.5.0 - Video Previews and LoRA Manager Metadata

- **Video previews on the cards** - LoRAs with an `.mp4` or `.webm` preview (Forge Neo accepts them) now show a still frame from the middle of the video on the Extra Networks cards, and the info popup plays the video. Before, these cards fell back to the Civitai image or the placeholder ([#13](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/issues/13)), thanks to [@jobobby04](https://github.com/jobobby04), whose frame extraction from [#9](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/pull/9) this is based on
- **ComfyUI LoRA Manager metadata** - the info popup reads the `.metadata.json` files that [ComfyUI LoRA Manager](https://github.com/willmiao/ComfyUI-Lora-Manager) saves next to your models: model name, base model, trigger words, description and Civitai link. A name or detail you edited there wins over `.civitai.info`, which fills what is missing ([#14](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/issues/14)), thanks to [@jobobby04](https://github.com/jobobby04) for the request
- **Model info with accents** - `.civitai.info` files with accented or non-Latin text are read correctly on Windows

Full version history: [Changelog](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/wiki/Changelog) on the wiki.

---

## 🎯 Features

> ⭐ = added or fixed in this Neo fork · everything else is original work by [Physton](https://github.com/Physton)

### ✏️ Prompt Editing

- **Intuitive tag interface** — displays prompt tokens as individual styled chips with bilingual (source ↔ translated) comparison
- **Drag to reorder** — rearrange tags by dragging without retyping
- **One-click weight adjustment** — increase or decrease tag weight with `(` `)` brackets; configurable step size
- **Numbers stay as you typed them** — prompt scheduling such as `[cat:dog:5]` is never rewritten ⭐
- **NovelAI symbol mode** — switch between `()` and `{}` weight notation
- **Disable/enable tags** without deleting them
- **One-click delete** per tag or via batch box-select
- **BREAK / AND keyword support** — special tokens render correctly in the tag list

### 🔤 Translation

- **Auto-translate** — translates prompt/negative prompt automatically as you type
- **Batch translation** — translate all tags at once with one click
- **Dozens of translation services** — Google, Baidu, DeepL, Microsoft, OpenAI, Alibaba, Tencent, Yandex, and many more
- **API key optional** — most free services work without registration
- **Offline translation** — mBART-50 model supported for air-gapped environments
- **Translation history** — per-tag translated value stored and shown inline

### 🗂️ History & Favorites

- **Automatic history** — every prompt change is recorded
- **Favorites** — bookmark individual tags or entire prompts; one-click restore
- **Batch favorite** — box-select multiple tags and favorite them all at once

### 🔍 Extra Networks

- **LoRA / LyCORIS / Textual Inversion detection** — recognized tokens are highlighted with distinct colors
- **Existence check** — missing LoRA/embedding names are flagged visually
- **Popup info panel** — hover a LoRA tag to see its metadata, preview image, and trained keywords
- **Video previews** - `.mp4` and `.webm` previews (Forge Neo) show a still frame on the cards and play in the popup ⭐
- **ComfyUI LoRA Manager metadata** - reads the `.metadata.json` files next to your models for the model name, base model, trigger words and description ⭐
- **No residual space after LoRA tokens** ⭐
- **Fixed extra-networks crash on concurrent load** ⭐

### 🤖 ChatGPT Integration

- **Generate prompts with ChatGPT** — describe your scene in plain language and get a prompt back
- **Configurable model and API key** — works with any OpenAI-compatible endpoint

### 🎯 Quality Presets ⭐

- **Templates** — built-in quality tag sets per model family (Pony, NoobAI, Illustrious, SDXL, SD 1.5, Flux.1); each family independently toggleable; editable positive + negative overrides per family
- **Checkpoint scanner** — identify any installed checkpoint's model family by querying CivitAI with its SHA-256 hash; results cached locally
- **Custom presets** — define your own quality tags matched by filename substring; mark as **auto-insert** to have them injected whenever you switch to a matching model
- **Auto-inject on model switch** — when a checkpoint change is detected mid-session and auto-insert is enabled, quality tags are prepended to the active tab automatically
- **CivitAI API key** stored in **Forge Settings → Prompt All-in-One Neo** (not in browser storage)

### ⚙️ Format & Settings

- **Prompt format options** — comma spacing, trailing comma removal, LoRA separator behavior, newline handling
- **Blacklist** — tags that are automatically filtered out
- **Hotkeys** — configurable keyboard shortcuts per action
- **Custom themes** — override CSS via built-in extension system
- **Token counter** — live token count and max-length indicator using Forge Neo's native `get_prompt_lengths_on_ui` API ⭐

---

## 🎬 Demo

*All demos below are from the original [physton/sd-webui-prompt-all-in-one](https://github.com/Physton/sd-webui-prompt-all-in-one) — full credit to [Physton](https://github.com/Physton).*

- **Switch language**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.switch_language.gif)

- **Translation API settings**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.translate_setting.gif)

- **Show/Hide panel**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.fold.gif)

- **Automatic translation**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.auto_translate.gif)

- **One-click translation**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.translate.gif)

- **Elegant input**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.elegant_input.gif)

- **Quick weight adjustment**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.quick_adjust.gif)

- **Favorite and History**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.history_favorite.gif)

- **Use ChatGPT to generate prompts**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.chatgpt.gif)

- **LoRA / LyCORIS / Textual Inversion highlighting**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.keyword_detection.gif)

- **Prompt format options**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.prompt_format.gif)

- **Batch operations**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.batch_operation.gif)

- **Custom theme / extension styles**

  ![](https://s1.imagehub.cc/images/2023/06/06/demo.custom_theme.gif)

- **One-click keyword addition**

  ![](https://s1.imagehub.cc/images/2023/08/15/demo.group_tags.gif)

---

## 📦 Installation

### For Forge Neo and reForge

1. Open Forge Neo or reForge
2. Navigate to **Extensions** → **Install from URL**
3. Paste: `https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo`
4. Click **Install** and reload WebUI

### Requirements

- ✅ [Stable Diffusion WebUI Forge - Neo](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo)
- ✅ [reForge](https://github.com/Panchovix/stable-diffusion-webui-reForge) (Gradio 6)
- ✅ Python 3.10+

> ⚠️ **Not using Forge Neo or reForge?** Use the [original physton extension](https://github.com/Physton/sd-webui-prompt-all-in-one) instead. This fork will not work correctly on Automatic1111 or Forge Classic.

---

## 🌐 Language Support

The UI itself is available in 12 languages:

<details>
<summary>UI Supported languages</summary>

`简体中文` `繁體中文` `English` `Русский` `日本語` `한국어` `Français` `Deutsch` `Español` `Português` `Italiano` `العربية`

</details>

Translation supports 100+ languages:

<details>
<summary>Translation Supported languages</summary>

`简体中文 (中国)` `繁體中文 (中國香港)` `繁体中文 (中國台灣)` `English (US)` `Afrikaans (South Africa)` `Shqip (Shqipëria)` `አማርኛ (ኢትዮጵያ)` `العربية (السعودية)` `Հայերեն (Հայաստան)` `অসমীয়া (ভাৰত)` `Azərbaycan dili (Latın, Azərbaycan)` `বাংলা (বাংলাদেশ)` `Башҡорт (Россия)` `Euskara (Espainia)` `Bosanski (Latinski, Bosna i Hercegovina)` `Български (България)` `Català (Espanya)` `Hrvatski (Hrvatska)` `Čeština (Česká republika)` `Dansk (Danmark)` `Nederlands (Nederland)` `Eesti (Eesti)` `Filipino (Pilipinas)` `Suomi (Suomi)` `Français (France)` `Français (Canada)` `Galego (España)` `ქართული (საქართველო)` `Deutsch (Deutschland)` `Ελληνικά (Ελλάδα)` `ગુજરાતી (ભારત)` `עברית (ישראל)` `हिन्दी (भारत)` `Magyar (Magyarország)` `Bahasa Indonesia (Indonesia)` `Gaeilge (Éire)` `Italiano (Italia)` `日本語 (日本)` `ಕನ್ನಡ (ಭಾರತ)` `Қазақ (Қазақстан)` `ភាសាខ្មែរ (កម្ពុជា)` `한국어 (대한민국)` `Кыргызча (Кыргызстан)` `ລາວ (ລາວ)` `Latviešu (Latvija)` `Lietuvių (Lietuva)` `Македонски (Северна Македонија)` `Bahasa Melayu (Latin, Malaysia)` `മലയാളം (ഇന്ത്യ)` `Malti (Malta)` `Māori (Aotearoa)` `मराठी (भारत)` `Монгол (Кирилл, Монгол улс)` `မြန်မာ (မြန်မာ)` `नेपाली (नेपाल)` `Norsk bokmål (Norge)` `فارسی (ایران)` `Polski (Polska)` `Português (Brasil)` `Português (Portugal)` `Română (România)` `Русский (Россия)` `Српски (ћирилица, Србија)` `Slovenčina (Slovensko)` `Slovenščina (Slovenija)` `Soomaali (Soomaaliya)` `Español (España)` `Kiswahili (Kenya)` `Svenska (Sverige)` `தமிழ் (இந்தியா)` `తెలుగు (భారత)` `ไทย (ไทย)` `Türkçe (Türkiye)` `Українська (Україна)` `اردو (پاکستان)` `O'zbekcha (Lotin, O'zbekiston)` `Tiếng Việt (Việt Nam)` `Cymraeg (Y Deyrnas Unedig)` `isiZulu (iNingizimu Afrika)` and more…

</details>

---

## 🌐 Translation APIs

### No API Key Required

Free to use, but may be rate-limited or unstable. If translation fails, switch to another service.

### API Key Required

Most have a free tier — register and obtain a key:

| Service | Free Tier |
|---|---|
| DeepL | ✅ |
| Microsoft Translator | ✅ |
| OpenAI | ❌ |
| Baidu | ✅ |
| Alibaba | ✅ |
| Tencent | ✅ |
| Yandex | ✅ |
| Caiyun | ✅ |
| Niutrans | ✅ |
| iFlytek | ✅ |
| Volcengine | ✅ |
| Amazon Translate | ✅ |

### Offline

- **mBART-50** — downloads a local model on first use (~1.5 GB); works without internet access after download

---

## 📄 Credits

### Original Project — all core functionality

> This fork would not exist without the extensive work of [Physton](https://github.com/Physton). Every feature in this extension was originally designed, built, and maintained by him. Please consider giving a ⭐ to the original repository.

**[sd-webui-prompt-all-in-one](https://github.com/Physton/sd-webui-prompt-all-in-one)** by **[Physton](https://github.com/Physton)**

- Intuitive tag-based prompt interface
- Auto-translate and batch translation with 100+ languages
- History, favorites, blacklist, hotkeys
- ChatGPT integration
- LoRA / LyCORIS / embedding detection and metadata popup
- Custom themes and extension system
- Full multilingual UI (12 languages)

### Neo Fork — Forge Neo compatibility + upstream fixes

**[sd-webui-prompt-all-in-one-neo](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo)** by **[Eduardo Abreu](https://github.com/eduardoabreu81)**

- Full compatibility with Forge Neo
- Quality Presets with CivitAI model detection
- BREAK / AND visual separators, Favorites export / import
- Various UX fixes from upstream community reports

### Special Thanks

- **[Forge Neo](https://github.com/Haoming02/sd-webui-forge-classic/tree/neo)** by [Haoming02](https://github.com/Haoming02)
- All contributors who reported and diagnosed upstream issues

---

## 📜 License

MIT License — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ❤️ for the Stable Diffusion community

**[Report Bug](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/issues)** • **[Request Feature](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/issues)** • **[Discussions](https://github.com/eduardoabreu81/sd-webui-prompt-all-in-one-neo/discussions)** • **[☕ Ko-fi](https://ko-fi.com/eduardoabreu81)**

Original extension by **[Physton](https://github.com/Physton/sd-webui-prompt-all-in-one)** — please ⭐ the original repo if you find this useful.

<sub>Also available merged with TagComplete in <a href="https://github.com/eduardoabreu81/sd-webui-prompt-studio-neo">Prompt Studio Neo</a> · More Forge Neo extensions at <a href="https://eduardoabreu81.github.io/">eduardoabreu81.github.io</a></sub>

</div>
