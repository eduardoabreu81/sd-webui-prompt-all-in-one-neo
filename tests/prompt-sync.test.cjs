// Run from the repository root: node --test tests/prompt-sync.test.cjs
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {createRequire} = require('node:module')
const {resolve} = require('node:path')
const {test} = require('node:test')
const vm = require('node:vm')

const root = resolve(__dirname, '..')
const requireFrontend = createRequire(resolve(root, 'src/package.json'))
const {parse} = requireFrontend('@vue/compiler-sfc')

// Execute the real component methods and parser without mounting the Forge UI.
// Rendering dependencies are unused here; HTTP/history are the external boundary.
function loadOptions(path, dependencies = {}) {
    let source = readFileSync(resolve(root, path), 'utf8')
    if (path.endsWith('.vue')) source = parse(source).descriptor.script.content
    source = source.replace(/^import .*$/gm, '').replace('export default', 'module.exports =')
    const context = {
        module: {exports: {}},
        console: {log() {}},
        ...dependencies,
    }
    vm.runInNewContext(source, context, {filename: path})
    return context.module.exports
}

const splitTags = loadOptions('src/src/utils/splitTags.js')
const common = loadOptions('src/src/utils/common.js', {
    splitTags,
    globals: loadOptions('src/globals.js'),
    tinycolor: requireFrontend('tinycolor2'),
})
const tagMixin = loadOptions('src/src/mixins/phystonPrompt/tagMixin.js', {common})
const commonMixin = loadOptions('src/src/mixins/commonMixin.js', {common})

function makePrompt(options = {}) {
    const inputs = []
    const histories = []
    const component = loadOptions('src/src/components/phystonPrompt.vue', {
        common,
        ...Object.fromEntries([
            'Sortable', 'LanguageMixin', 'VueNumberInput', 'HeaderMixin', 'DropMixin',
            'TagMixin', 'GroupTagsMixin', 'IconSvg', 'HighlightPrompt', 'ColorPicker',
        ].map(name => [name, {}])),
        updateInput: textarea => inputs.push(textarea.value),
        document: {activeElement: null},
    })
    const prompt = {
        ...Object.fromEntries(Object.entries(component.props).map(([name, prop]) => [name, prop.default])),
        ...component.data(),
        ...commonMixin.methods,
        ...tagMixin.methods,
        ...component.methods,
        textarea: {value: '', parentElement: {getElementsByClassName: () => []}},
        steps: {querySelector: () => ({value: '20'})},
        loras: {}, lycos: {}, embeddings: {}, blacklist: {},
        $appMode: true,
        $nextTick() {}, // Layout is outside this method-level regression test.
        gradioAPI: {
            getLatestHistory: async () => null,
            pushHistory: async (key, tags, text) => histories.push(text),
        },
        ...options,
    }
    for (const key of Object.keys(component.methods)) prompt[key] = prompt[key].bind(prompt)
    return {prompt, inputs, histories}
}

// Forge's native toggle requires the literal activation suffix to survive.
// This boundary fixture mirrors tryToRemoveExtraNetworkFromPrompt/updatePromptArea:
// https://github.com/Haoming02/sd-webui-forge-classic/blob/neo/javascript/extraNetworks.js#L223-L277
function clickLora(textarea, text, separator = ' ') {
    const [, network, activation] = text.match(/<([^:^>]+:[^:]+):[\d.]+>(.*)/s)
    let position = -1
    let value = textarea.value.replace(/<([^:^>]+:[^:]+):[\d.]+>/g, (found, name, offset) => {
        if (name !== network) return found
        position = offset
        return ''
    })
    if (position < 0) {
        textarea.value += separator + text
        return
    }
    if (activation && value.substr(position, activation.length) === activation) {
        value = value.slice(0, position) + value.slice(position + activation.length)
    }
    if (value.substr(position - separator.length, separator.length) === separator) {
        value = value.slice(0, position - separator.length) + value.slice(position)
    }
    textarea.value = value
}

for (const activation of [
    'shiratori misaki,1girl,blue eyes,long hair,silver hair,white hair,grey hair,huge breasts,',
    'shiratori misaki,1girl,blue eyes, long hair, silver hair, white hair, grey hair, huge breasts,',
]) {
    for (const autoRemoveSpace of [true, false]) {
        test(`LoRA toggle removes its activation text (${autoRemoveSpace ? 'compact' : 'spaced'} format, ${activation.includes(', ') ? 'mixed' : 'compact'} activation)`, () => {
            const {prompt} = makePrompt({autoRemoveSpace})
            const card = '<lora:model_name:0.7> ' + activation
            for (let cycle = 0; cycle < 2; cycle++) {
                clickLora(prompt.textarea, card)
                prompt._onTextareaChange(true)
                assert.equal(prompt.tags.length, 9)
                clickLora(prompt.textarea, card)
                prompt._onTextareaChange(true)
                assert.equal(prompt.textarea.value, '')
                assert.equal(prompt.tags.length, 0)
            }
        })
    }
}

test('import preserves exact prompt bytes, metadata and history without an input echo', async () => {
    const {prompt, inputs, histories} = makePrompt()
    const raw = '  <lora:model_name:0.7> trigger, blue eyes,\nlong hair,  '
    prompt.tags = [{value: 'blue eyes', localValue: 'olhos azuis', disabled: false}]
    prompt.textarea.value = raw
    prompt._onTextareaChange(true)
    await new Promise(setImmediate)
    assert.equal(prompt.textarea.value, raw)
    assert.equal(prompt.prompt, raw)
    assert.equal(prompt.tags.find(tag => tag.value === 'blue eyes').localValue, 'olhos azuis')
    assert.deepEqual(inputs, [])
    assert.deepEqual(histories, [raw])
})

test('toggling one of two LoRAs preserves the other LoRA and existing tags', () => {
    const {prompt} = makePrompt()
    prompt.textarea.value = 'landscape, blue eyes'
    const first = '<lora:first:0.7> blue eyes,long hair,'
    const second = '<lora:second:1> second trigger, silver hair,'
    clickLora(prompt.textarea, first)
    prompt._onTextareaChange(true)
    clickLora(prompt.textarea, second)
    prompt._onTextareaChange(true)
    clickLora(prompt.textarea, first)
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'landscape, blue eyes <lora:second:1> second trigger, silver hair,')
    clickLora(prompt.textarea, second)
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'landscape, blue eyes')
})

test('an intentional tag edit still writes the configured prompt format', () => {
    const {prompt, inputs} = makePrompt({autoRemoveSpace: true, autoRemoveLastComma: true})
    prompt.textarea.value = 'blue eyes, long hair'
    prompt._onTextareaChange(true)
    prompt.tags[0].value = 'green eyes'
    prompt.updateTags()
    assert.equal(prompt.textarea.value, 'green eyes,long hair')
    assert.deepEqual(inputs, ['green eyes,long hair'])
})

test('local translation completion preserves the externally inserted activation text', async () => {
    const {prompt} = makePrompt({autoTranslateToLocal: true, languageCode: 'en_US'})
    const card = '<lora:model_name:0.7> trigger, blue eyes,'
    clickLora(prompt.textarea, card)
    prompt._onTextareaChange(true)
    await new Promise(setImmediate)
    clickLora(prompt.textarea, card)
    prompt._onTextareaChange(true)
    await new Promise(setImmediate)
    assert.equal(prompt.textarea.value, '')
    assert.equal(prompt.tags.length, 0)
})

test('external synchronization retains disabled tags without enabling them in the textarea', () => {
    const {prompt} = makePrompt()
    prompt.tags = [{value: 'disabled tag', localValue: '', disabled: true}]
    prompt.textarea.value = 'blue eyes'
    prompt._onTextareaChange(true)
    assert.equal(prompt.tags[0].value, 'disabled tag')
    assert.equal(prompt.tags[0].disabled, true)
    assert.equal(prompt.textarea.value, 'blue eyes')
    prompt.tags[1].value = 'green eyes'
    prompt.updateTags()
    assert.equal(prompt.textarea.value, 'green eyes, ')
})

test('typing in the textarea applies the configured prompt format on sync', () => {
    const {prompt, inputs} = makePrompt({autoRemoveSpace: true, autoRemoveLastComma: true})
    prompt.onTextareaInput({isTrusted: true})
    prompt.textarea.value = 'blue eyes, long hair,'
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'blue eyes,long hair')
    assert.equal(prompt.prompt, 'blue eyes,long hair')
    assert.deepEqual(inputs, ['blue eyes,long hair'])
})

test('synthetic input events keep external text untouched', () => {
    const {prompt, inputs} = makePrompt({autoRemoveSpace: true, autoRemoveLastComma: true})
    prompt.onTextareaInput({isTrusted: false})
    prompt.textarea.value = 'blue eyes, long hair,'
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'blue eyes, long hair,')
    assert.deepEqual(inputs, [])
})

const groupTagsMixin = loadOptions('src/src/mixins/phystonPrompt/groupTagsMixin.js', {common})
const failImage = (methods, item, src) =>
    methods.onGroupExtraNetworkImageError.call(methods, item, {currentTarget: {getAttribute: () => src}})

test('network card previews fall back from thumbnail to local, Civitai and Forge placeholder', () => {
    const methods = groupTagsMixin.methods
    const item = {thumbnail: 'thumb.webp', preview: 'local.png', civitai_info: {images: ['remote.jpg']}}
    assert.equal(methods.networkCardThumbnail.call(methods, item), 'thumb.webp')
    failImage(methods, item, 'thumb.webp')
    assert.equal(item.thumbnail, null)
    assert.equal(methods.networkCardThumbnail.call(methods, item), 'local.png')
    failImage(methods, item, 'local.png')
    assert.equal(methods.networkCardThumbnail.call(methods, item), 'remote.jpg')
    failImage(methods, item, 'remote.jpg')
    assert.equal(methods.networkCardThumbnail.call(methods, item), './file=html/card-no-preview.png')
    failImage(methods, item, './file=html/card-no-preview.png')
    assert.match(methods.networkCardThumbnail.call(methods, item), /^data:image\/svg\+xml/)
})

test('a failing inline placeholder is not recorded as another failed preview', () => {
    const methods = groupTagsMixin.methods
    const item = {preview: 'missing.png'}
    failImage(methods, item, 'missing.png')
    failImage(methods, item, './file=html/card-no-preview.png')
    const svg = methods.networkCardThumbnail.call(methods, item)
    failImage(methods, item, svg)
    failImage(methods, item, 'missing.png')
    assert.equal(methods.networkCardThumbnail.call(methods, item), svg)
    assert.deepEqual([...item._failedPreviews], ['missing.png', './file=html/card-no-preview.png'])
})

test('a LoRA toggle after a formatted manual edit still removes its activation text', () => {
    const {prompt} = makePrompt({autoRemoveSpace: true, autoRemoveLastComma: true})
    prompt.onTextareaInput({isTrusted: true})
    prompt.textarea.value = 'landscape, blue eyes'
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'landscape,blue eyes')
    const card = '<lora:model_name:0.7> trigger, silver hair,'
    clickLora(prompt.textarea, card)
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'landscape,blue eyes <lora:model_name:0.7> trigger, silver hair,')
    clickLora(prompt.textarea, card)
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'landscape,blue eyes')
})

test('a manual edit that restores the same prompt does not format the next import', () => {
    const {prompt} = makePrompt({autoRemoveSpace: true})
    prompt.textarea.value = 'blue eyes, long hair'
    prompt._onTextareaChange(true)
    prompt.onTextareaInput({isTrusted: true})
    prompt._onTextareaChange(true)
    prompt.textarea.value = 'blue eyes, long hair, silver hair'
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'blue eyes, long hair, silver hair')
})

test('a manual edit is kept pending while the autocomplete popup is open', () => {
    const popup = {style: {display: 'block'}}
    const textarea = {
        value: '',
        parentElement: {getElementsByClassName: name => name === 'autocompleteResults' ? [popup] : []},
    }
    const {prompt} = makePrompt({textarea, autoRemoveSpace: true})
    prompt.onTextareaInput({isTrusted: true})
    textarea.value = 'blue eyes, long hair'
    prompt._onTextareaChange(true)
    assert.equal(textarea.value, 'blue eyes, long hair')
    popup.style.display = 'none'
    prompt._onTextareaChange(true)
    assert.equal(textarea.value, 'blue eyes,long hair,')
})

test('externally imported blacklisted tags are still removed from the prompt', () => {
    const {prompt} = makePrompt({blacklist: {prompt: ['unwanted']}, autoRemoveLastComma: true})
    prompt.textarea.value = 'unwanted, blue eyes'
    prompt._onTextareaChange(true)
    assert.equal(prompt.textarea.value, 'blue eyes')
})

test('numbers typed in the prompt are never rewritten', () => {
    // The WebUI reads [a:b:5] as step 5 and [a:b:5.0] as 500% of the steps.
    for (const text of [
        '[cat:dog:5]', '[cat:dog:1.0]', '[cat:dog:0.5]', '[cat:dog:0.50]', '[cat:5]', '[cat::5]',
        '(cat:1)', '(cat:1.0)', '(cat:1.7)', '(cat:2.5)', '<lora:model_name:1>', '<lora:model_name:0.80>',
    ]) {
        const {prompt} = makePrompt({autoRemoveLastComma: true})
        prompt.onTextareaInput({isTrusted: true})
        prompt.textarea.value = text
        prompt._onTextareaChange(true)
        assert.equal(prompt.textarea.value, text)
        prompt.updateTags()
        assert.equal(prompt.textarea.value, text)
    }
})

test('changing the weight in the panel still writes the new number', () => {
    for (const [text, weight, expected] of [
        ['(cat:1.2)', 1.7, '(cat:1.7)'],
        ['(cat:1.2)', 2, '(cat:2)'],
        ['(cat:1.0)', 1.1, '(cat:1.1)'],
        ['cat', 1.3, '(cat:1.3)'],
        ['cat', 2, '(cat:2)'],
        ['<lora:model_name:1>', 0.8, '<lora:model_name:0.8>'],
        ['[cat:dog:5]', 6, '[cat:dog:6]'],
    ]) {
        const {prompt} = makePrompt({autoRemoveLastComma: true})
        prompt.textarea.value = text
        prompt._onTextareaChange(true)
        prompt.onTagWeightNumChange(prompt.tags[0].id, weight)
        assert.equal(prompt.textarea.value, expected)
    }
})

test('a LoRA weight is read and written when more parameters follow it', () => {
    for (const [text, read, expected] of [
        ['<lora:name:0.8>', 0.8, '<lora:name:0.5>'],
        ['<lora:name:0.8:lbw=FACE>', 0.8, '<lora:name:0.5:lbw=FACE>'],
        ['<lora:name:0.8:lbw=1,0,0,1>', 0.8, '<lora:name:0.5:lbw=1,0,0,1>'],
        ['<lora:name:0.8:1,0,0,1>', 0.8, '<lora:name:0.5:1,0,0,1>'],
        ['<lora:name:0.8:te=0.4:unet=0.6>', 0.8, '<lora:name:0.5:te=0.4:unet=0.6>'],
        ['<lora:name:0.8:0.6>', 0.6, '<lora:name:0.8:0.5>'],
        ['<lyco:name:-0.8:lbw=FACE>', -0.8, '<lyco:name:0.5:lbw=FACE>'],
        ['<lora:name>', 1, '<lora:name:0.5>'],
        ['<lora:123>', 1, '<lora:123:0.5>'],
        ['<lora:name:lbw=FACE>', 1, '<lora:name:0.5:lbw=FACE>'],
    ]) {
        const {prompt} = makePrompt({autoRemoveLastComma: true})
        prompt.onTextareaInput({isTrusted: true})
        prompt.textarea.value = text
        prompt._onTextareaChange(true)
        assert.equal(prompt.textarea.value, text)
        assert.equal(prompt.tags[0].weightNum, read, text)
        prompt.onTagWeightNumChange(prompt.tags[0].id, 0.5)
        assert.equal(prompt.textarea.value, expected)
    }
})

test('weights 1 and 0 keep the parameters that follow a LoRA weight', () => {
    for (const [text, weight, expected] of [
        ['<lora:name:0.8>', 1, '<lora:name>'],
        ['<lora:name:0.8:lbw=FACE>', 1, '<lora:name:1:lbw=FACE>'],
        ['<lora:name:0.8:lbw=FACE>', 0, '<lora:name:0:lbw=FACE>'],
        ['<lora:name:0.8:0.6>', 1, '<lora:name:0.8:1>'],
    ]) {
        const {prompt} = makePrompt({autoRemoveLastComma: true, autoKeepWeightOne: false, autoKeepWeightZero: false})
        prompt.textarea.value = text
        prompt._onTextareaChange(true)
        prompt.onTagWeightNumChange(prompt.tags[0].id, weight)
        assert.equal(prompt.textarea.value, expected)
    }
})

test('text after a colon is not a weight', () => {
    for (const [text, expected] of [
        ['subject: 1girl', '(subject: 1girl:0.5)'],
        ['at left: 2girls', '(at left: 2girls:0.5)'],
    ]) {
        const {prompt} = makePrompt({autoRemoveLastComma: true})
        prompt.onTextareaInput({isTrusted: true})
        prompt.textarea.value = text
        prompt._onTextareaChange(true)
        assert.equal(prompt.textarea.value, text)
        assert.equal(prompt.tags[0].weightNum, 1)
        prompt.onTagWeightNumChange(prompt.tags[0].id, 0.5)
        assert.equal(prompt.textarea.value, expected)
    }
})

test('weight 0 is always written on a LoRA, since no number means full strength', () => {
    for (const [text, expected] of [
        ['<lora:name:0.8>', '<lora:name:0>'],
        ['<lora:name>', '<lora:name:0>'],
        ['<lyco:name:0.8>', '<lyco:name:0>'],
        ['<lora:name:lbw=FACE>', '<lora:name:0:lbw=FACE>'],
        ['(cat:0.8)', '(cat)'],
    ]) {
        const {prompt} = makePrompt({autoRemoveLastComma: true, autoKeepWeightZero: false})
        prompt.textarea.value = text
        prompt._onTextareaChange(true)
        const id = prompt.tags[0].id
        prompt.onTagWeightNumChange(id, 0)
        assert.equal(prompt.textarea.value, expected)
        prompt._onTextareaChange(true)
        if (text.startsWith('<')) {
            assert.equal(prompt.tags[0].weightNum, 0)
            prompt.onTagWeightNumChange(prompt.tags[0].id, 0.3)
            assert.equal(prompt.textarea.value, expected.replace(':0', ':0.3'))
        }
    }
})

test('a prompt left while the autocomplete popup is open is synced once it closes', () => {
    const popup = {style: {display: 'flex'}}
    const textarea = {
        value: 'blue eyes',
        parentElement: {getElementsByClassName: name => name === 'autocompleteParent' ? [popup] : []},
    }
    const {prompt} = makePrompt({textarea, autoLoadWebuiPrompt: true})
    prompt.onTextareaChange = event => prompt._onTextareaChange(event)
    prompt.polledValue = ''
    prompt._pollTextarea()
    assert.equal(prompt.tags.length, 0)
    popup.style.display = 'none'
    prompt._pollTextarea()
    assert.deepEqual([...prompt.tags].map(tag => tag.value), ['blue eyes'])
})
