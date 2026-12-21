# -*- coding: UTF-8 -*-

from modules import script_callbacks, extra_networks, prompt_parser, shared, ui_extra_networks
import json
import os
import copy
from scripts.physton_prompt.get_thumbnail import get_thumbnail_url

filters = [
    # 'filename',
    # 'description',
    'search_term',
    'local_preview',
    'metadata',
]


def _read_json(path):
    if not os.path.isfile(path):
        return None
    with open(path, 'r', encoding='utf-8-sig') as f:
        data = json.load(f)
    return data if isinstance(data, dict) else None


def _civitai_version_info(info):
    # Both sidecars store a Civitai model version response.
    model = info.get('model')
    return {
        'modelId': info.get('modelId') or '',
        'name': info.get('name') or '',
        'description': info.get('description') or '',
        'baseModel': info.get('baseModel') or '',
        'model': dict(model) if isinstance(model, dict) else {},
        'trainedWords': [word for word in (info.get('trainedWords') or []) if isinstance(word, str)],
        'images': [image['url'] for image in (info.get('images') or [])
                   if isinstance(image, dict) and image.get('url')],
    }


def _lora_manager_info(filename):
    # https://github.com/willmiao/ComfyUI-Lora-Manager/blob/main/docs/metadata-json-schema.md
    # Only the default storage mode is read, with the sidecar next to the model file.
    base, ext = os.path.splitext(filename)
    data = _read_json(base + '.metadata.json')
    if not data:
        return None
    civitai = data.get('civitai')
    info = _civitai_version_info(civitai if isinstance(civitai, dict) else {})
    # The user can rename the model and edit its base model and description in Lora Manager.
    if isinstance(data.get('model_name'), str) and data['model_name'].strip():
        info['model']['name'] = data['model_name'].strip()
    base_model = data.get('base_model')
    if isinstance(base_model, str) and base_model and base_model != 'Unknown':
        info['baseModel'] = base_model
    if not info['description'] and isinstance(data.get('modelDescription'), str):
        info['description'] = data['modelDescription']
    return info


def _civitai_info_file(filename):
    base, ext = os.path.splitext(filename)
    for info_file in (base + '.civitai.info', filename + '.civitai.info'):
        data = _read_json(info_file)
        if data:
            return _civitai_version_info(data)
    return None


def get_model_info(filename):
    infos = []
    for reader in (_lora_manager_info, _civitai_info_file):
        try:
            info = reader(filename)
        except Exception as e:
            print(f'[sd-webui-prompt-all-in-one] cannot read model info for {filename}: {e}')
            info = None
        if info:
            infos.append(info)
    if not infos:
        return {}
    # Lora Manager comes first, since it holds the user's edits; .civitai.info fills the gaps.
    result = infos[0]
    for info in infos[1:]:
        for key, value in info.items():
            if not result.get(key):
                result[key] = value
            elif key == 'model' and isinstance(value, dict):
                result[key] = {**value, **result[key]}
    return result


def get_extra_networks():
    result = []
    try:
        for extra_page in list(ui_extra_networks.extra_pages):
            result_item = {
                'name': extra_page.name,
                'title': extra_page.title,
                'items': []
            }
            for oriItem in extra_page.list_items():
                item = copy.deepcopy(oriItem)
                # 解析metadata
                output_name = None
                try:
                    if 'metadata' in item and item['metadata']:
                        metadata = json.loads(item['metadata'])
                        if metadata and 'ss_output_name' in metadata:
                            output_name = metadata['ss_output_name']
                except Exception as e:
                    pass
                item['output_name'] = output_name

                # Model info from ComfyUI-Lora-Manager (<name>.metadata.json) and from <name>.civitai.info
                item['civitai_info'] = {}
                try:
                    if 'filename' in item and item['filename']:
                        item['basename'] = os.path.basename(item['filename'])
                        item['dirname'] = os.path.dirname(item['filename'])
                        item['civitai_info'] = get_model_info(item['filename'])
                except Exception as e:
                    pass

                item['thumbnail'] = get_thumbnail_url(item.get('preview'))

                # 过滤掉不需要的字段
                newItem = {}
                for key in item:
                    if key not in filters:
                        newItem[key] = item[key]

                result_item['items'].append(newItem)

            result.append(result_item)
    except Exception as e:
        print(f'[sd-webui-prompt-all-in-one] get_extra_networks error: {e}')
        pass
    return result
