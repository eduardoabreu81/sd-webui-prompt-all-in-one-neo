<template>
    <div class="physton-prompt-extra-networks-popup" ref="extraNetworks"
         :data-from="from"
         @mouseenter.stop="onMouseEnter"
         @mousemove.stop="onMouseMove"
         @mouseleave.stop="onMouseLeave"
         v-show="isShow"
         :style="style">
        <div class="popup-main">
            <video class="info-preview" v-if="data.preview && isVideoUrl(data.preview)" :src="data.preview"
                   autoplay loop muted playsinline @loadeddata="reposition"></video>
            <img class="info-preview" v-else-if="data.preview" :src="data.preview" @load="reposition"/>
            <div class="info-raws">
                <div class="info-raw">
                    <div class="raw-name">{{ getLang('model_name') }}</div>
                    <div class="raw-value" @click="copy(data.name)">{{ data.name }}</div>
                </div>
                <div class="info-raw" v-if="data.output_name">
                    <div class="raw-name">{{ getLang('output_name') }}</div>
                    <div class="raw-value" @click="copy(data.output_name)">{{ data.output_name }}</div>
                </div>
                <div class="info-raw" v-if="data.basename">
                    <div class="raw-name">{{ getLang('filename') }}</div>
                    <div class="raw-value" @click="copy(data.basename)">{{ data.basename }}</div>
                </div>
                <div class="info-raw" v-if="data.dirname">
                    <div class="raw-name">{{ getLang('filepath') }}</div>
                    <div class="raw-value" @click="copy(data.dirname)">{{ data.dirname }}</div>
                </div>
                <div class="info-raw" v-if="data.trainedWords && data.trainedWords.length">
                    <div class="raw-name">{{ getLang('trained_words') }}</div>
                    <div class="raw-value">
                        <div class="raw-words" v-for="(value) in data.trainedWords" :key="value" @click="onUseKeywordsClick(value)">{{ value }}</div>
                    </div>
                </div>
                <div class="info-raw" v-if="data.description">
                    <div class="raw-name">{{ getLang('description') }}</div>
                    <div class="raw-value" v-tooltip="data.description" @click="copy(data.description)"><div class="raw-description">{{ data.description }}</div></div>
                </div>
                <div class="info-raw" v-if="data.civitaiUrl">
                    <div class="raw-name">Civitai</div>
                    <div class="raw-value"><a :href="data.civitaiUrl" target="_blank" class="raw-link">{{ data.civitaiUrl }}</a></div>
                </div>
                <!--<div class="info-btns">
                    <div class="info-btn hover-scale-120" v-if="data.modelId" @click="onOpenCivitaiClick">{{ getLang('open_civitai') }}</div>
                    <div class="info-btn hover-scale-120" v-if="data.trainedWords && data.trainedWords.length" @click="onUseKeywordsClick">{{ getLang('use_keywords') }}</div>
                </div>-->
            </div>
        </div>
    </div>
</template>
<script>
import LanguageMixin from "@/mixins/languageMixin";
import IconSvg from "@/components/iconSvg.vue";
import common from "@/utils/common";
import globals from "../../globals";

const TYPE_LORA = 'lora'
const TYPE_LYCO = 'lyco'
const TYPE_EMBEDDING = 'embedding'
export default {
    name: 'ExtraNetworksPopup',
    components: {IconSvg},
    mixins: [LanguageMixin],
    props: {
        extraNetworks: {
            type: Array,
            default: () => [],
        },
    },
    data() {
        return {
            isShow: false,
            e: null,
            name: '',
            useCallback: null,
            type: '',
            from: 'tags',
            data: {},
            style: {},
            mouseIn: false,
            eMouseIn: false,
        }
    },
    computed: {},
    mounted() {
        window.addEventListener('scroll', this.onViewportChange, true)
        window.addEventListener('resize', this.onViewportChange)
    },
    beforeUnmount() {
        window.removeEventListener('scroll', this.onViewportChange, true)
        window.removeEventListener('resize', this.onViewportChange)
    },
    methods: {
        isVideoUrl(url) {
            return common.isVideoUrl(url)
        },
        show(e, name, useCallback, showCheckpoints = false, from = 'tags') {
            this.mouseIn = false
            this.eMouseIn = true
            this.e = e
            this.name = name
            this.useCallback = useCallback
            this.type = ''
            this.from = from
            this.data = {}
            this.style = {}
            let data
            name = name.toLowerCase()
            for (let extraNetwork of this.extraNetworks) {
                if (extraNetwork.name === 'textual inversion') {
                    for (let item of extraNetwork.items) {
                        if (item.name.toLowerCase() === name) {
                            this.type = TYPE_EMBEDDING
                            data = item
                            break
                        }
                    }
                } else if (extraNetwork.name === 'lora' || extraNetwork.name === 'lycoris') {
                    for (let item of extraNetwork.items) {
                        const itemBasename = item.name.replace(/\\/g, '/').split('/').pop()
                        if (
                            item.name.toLowerCase() === name ||
                            (item.output_name && item.output_name.toLowerCase() === name) ||
                            (itemBasename && itemBasename.toLowerCase() === name)
                        ) {
                            this.type = extraNetwork.name === 'lora' ? TYPE_LORA : TYPE_LYCO
                            data = item
                            break
                        }
                    }
                } else if (showCheckpoints && extraNetwork.name === 'checkpoints') {
                    for (let item of extraNetwork.items) {
                        if (item.name.toLowerCase() === name) {
                            this.type = 'checkpoints'
                            data = item
                            break
                        }
                    }
                }
            }
            if (!this.type) return this.isShow = false
            this.isShow = true

            this.data.name = data.civitai_info && data.civitai_info.model && data.civitai_info.model.name ? data.civitai_info.model.name : data.name
            this.data.output_name = data.output_name && data.output_name !== this.data.name ? data.output_name : ''
            this.data.basename = data.basename || ''
            this.data.dirname = data.dirname || ''
            this.data.description = data.civitai_info && data.civitai_info.description ? data.civitai_info.description : (data.description || '')
            this.data.description = this.data.description.replace(/<[^>]+>/g, '')
            this.data.trainedWords = data.civitai_info && data.civitai_info.trainedWords ? data.civitai_info.trainedWords : []
            this.data.preview = data.preview || (data.civitai_info && data.civitai_info.images && data.civitai_info.images.length ? data.civitai_info.images[0] : '')
            this.data.modelId = data.civitai_info && data.civitai_info.modelId ? data.civitai_info.modelId : ''
            this.data.civitaiUrl = this.data.modelId ? this.getCivitaiUrl(this.data.modelId) : ''
            this.$nextTick(() => {
                this.reposition()
            })
        },
        // The area the popup must leave free: the tag, plus the toolbar (weight, brackets,
        // delete...) that a prompt tag shows above itself on hover.
        getAvoidRect() {
            const rects = [this.e.getBoundingClientRect()]
            const main = this.e.closest ? this.e.closest('.prompt-tag-main') : null
            if (main) {
                rects.push(main.getBoundingClientRect())
                const toolbar = main.querySelector('.btn-tag-extend')
                if (toolbar && toolbar.offsetParent !== null) rects.push(toolbar.getBoundingClientRect())
            }
            return {
                top: Math.min(...rects.map(rect => rect.top)),
                bottom: Math.max(...rects.map(rect => rect.bottom)),
            }
        },
        // The popup is position: fixed, so it is placed in viewport coordinates.
        // The preview has a fixed size (CSS), so the popup does not change size when the image loads.
        // It never covers the tag or its toolbar: it opens below, or above when it only fits there,
        // and when it fits on neither side it takes the larger one and scrolls inside.
        reposition() {
            const popup = this.$refs.extraNetworks
            if (!this.isShow || !popup || !this.e || !this.e.isConnected) return
            const margin = 8
            const gap = 4
            const minHeight = 120
            const eRect = this.e.getBoundingClientRect()
            const avoid = this.getAvoidRect()
            // scrollHeight is the full content height, even while a max-height clips it
            const width = popup.offsetWidth
            const height = popup.scrollHeight
            let left = eRect.left
            if (left + width > window.innerWidth - margin) left = window.innerWidth - width - margin
            left = Math.max(margin, left)
            const roomBelow = window.innerHeight - margin - (avoid.bottom + gap)
            const roomAbove = avoid.top - gap - margin
            const below = height <= roomBelow || (height > roomAbove && roomBelow >= roomAbove)
            const maxHeight = Math.max(minHeight, below ? roomBelow : roomAbove)
            const shown = Math.min(height, maxHeight)
            const top = below ? avoid.bottom + gap : avoid.top - gap - shown
            this.style = {top: top + 'px', left: left + 'px', maxHeight: maxHeight + 'px'}
        },
        onViewportChange(event) {
            if (!this.isShow) return
            // Scrolling inside the popup itself does not move it
            if (event && event.target instanceof Node && this.$refs.extraNetworks && this.$refs.extraNetworks.contains(event.target)) return
            this.reposition()
        },
        _hide() {
            if (!this.isShow) return
            if (this.hideTimer) clearTimeout(this.hideTimer)
            // A short delay lets the mouse cross the gap between the element and the popup
            this.hideTimer = setTimeout(() => {
                this.hideTimer = null
                if (!this.mouseIn && !this.eMouseIn) {
                    this.isShow = false
                }
            }, 150)
        },
        hide() {
            this.eMouseIn = false
            this._hide()
        },
        onMouseEnter() {
            this.mouseIn = true
        },
        onMouseMove() {
            this.mouseIn = true
        },
        onMouseLeave() {
            this.mouseIn = false
            this._hide()
        },
        copy(text) {
            this.$copyText(text).then(() => {
                this.$toastr.success(this.getLang('success'))
            }).catch(() => {
                this.$toastr.error(this.getLang('failed'))
            })
        },
        getCivitaiUrl(modelId) {
            return globals.civitaiUrl + '/models/' + modelId
        },
        onOpenCivitaiClick() {
            if (!this.data.modelId) return
            let url = this.getCivitaiUrl(this.data.modelId)
            window.open(url)
        },
        /*onUseKeywordsClick() {
            if (!this.data.trainedWords || !this.data.trainedWords.length) return
            if (!this.useCallback) return
            if (typeof this.useCallback !== 'function') return
            this.useCallback(this.data.trainedWords)
            this.$toastr.success(this.getLang('success'))
        },*/
        onUseKeywordsClick(value) {
            if (!value) return
            if (typeof this.useCallback !== 'function') return
            let tags = common.splitTags(value)
            console.log(tags)
            this.useCallback(tags)
            // this.$toastr.success(this.getLang('success'))
        },
    },
}
</script>