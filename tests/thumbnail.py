# Run from the repository root: python tests/thumbnail.py
import os
import sys
import tempfile
import time
import unittest
from urllib.parse import quote

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))

from PIL import Image

from scripts.physton_prompt import get_thumbnail as thumbnail


def preview_url(path):
    return f'./sd_extra_networks/thumb?filename={quote(path.replace(os.sep, "/"))}&mtime=1'


class ThumbnailTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.original_cache_dir = thumbnail.CACHE_DIR
        thumbnail.CACHE_DIR = os.path.join(self.directory.name, 'cache')
        thumbnail._cache_pruned = False
        thumbnail._sources.clear()
        self.addCleanup(setattr, thumbnail, 'CACHE_DIR', self.original_cache_dir)

    def make_image(self, name, size=(1000, 1500), **save_options):
        path = os.path.join(self.directory.name, name)
        Image.new('RGB', size, (200, 40, 40)).save(path, **save_options)
        return path

    def key_for(self, path):
        url = thumbnail.get_thumbnail_url(preview_url(path))
        self.assertIsNotNone(url)
        self.assertTrue(url.startswith('./physton_prompt/thumbnail?key='))
        return url.rsplit('=', 1)[1]

    def test_keeps_aspect_ratio_and_reduces_short_side(self):
        file = thumbnail.get_thumbnail_file(self.key_for(self.make_image('tall.png')))
        with Image.open(file) as image:
            self.assertEqual(image.format, 'WEBP')
            self.assertEqual(image.size, (256, 384))

    def test_does_not_upscale_small_images(self):
        file = thumbnail.get_thumbnail_file(self.key_for(self.make_image('small.png', size=(80, 120))))
        with Image.open(file) as image:
            self.assertEqual(image.size, (80, 120))

    def test_applies_exif_orientation(self):
        exif = Image.Exif()
        exif[0x0112] = 6
        file = thumbnail.get_thumbnail_file(self.key_for(self.make_image('rotated.jpg', exif=exif)))
        with Image.open(file) as image:
            self.assertEqual(image.size, (384, 256))

    def test_preserves_transparency(self):
        path = os.path.join(self.directory.name, 'alpha.png')
        Image.new('RGBA', (500, 500), (10, 20, 30, 0)).save(path)
        with Image.open(thumbnail.get_thumbnail_file(self.key_for(path))) as image:
            self.assertEqual(image.convert('RGBA').getpixel((10, 10))[3], 0)

    def test_unknown_key_is_rejected(self):
        self.assertIsNone(thumbnail.get_thumbnail_file('../../secret'))
        self.assertIsNone(thumbnail.get_thumbnail_file('0' * 32))

    def test_changed_source_gets_a_new_key(self):
        path = self.make_image('changed.png')
        first = self.key_for(path)
        os.utime(path, (time.time() + 60, time.time() + 60))
        self.assertNotEqual(first, self.key_for(path))

    def test_animated_webp_falls_back_to_source(self):
        path = os.path.join(self.directory.name, 'animated.webp')
        frames = [Image.new('RGB', (300, 300), color) for color in ('red', 'blue')]
        frames[0].save(path, save_all=True, append_images=frames[1:], duration=100)
        self.assertEqual(os.path.normpath(thumbnail.get_thumbnail_file(self.key_for(path))), os.path.normpath(path))

    def test_broken_image_falls_back_to_source(self):
        path = os.path.join(self.directory.name, 'broken.png')
        with open(path, 'wb') as file:
            file.write(b'not an image')
        self.assertEqual(os.path.normpath(thumbnail.get_thumbnail_file(self.key_for(path))), os.path.normpath(path))
        self.assertEqual([name for name in os.listdir(thumbnail.CACHE_DIR) if name.endswith('.tmp')], [])

    def test_unsupported_previews_have_no_thumbnail(self):
        self.assertIsNone(thumbnail.get_thumbnail_url(None))
        self.assertIsNone(thumbnail.get_thumbnail_url('./sd_extra_networks/cover-images?filename=model.safetensors'))
        self.assertIsNone(thumbnail.get_thumbnail_url('./file=html/card-no-preview.png'))
        path = os.path.join(self.directory.name, 'anim.gif')
        open(path, 'wb').close()
        self.assertIsNone(thumbnail.get_thumbnail_url(preview_url(path)))

    def make_video(self, name, codec, container_format):
        try:
            import av
            import numpy
        except ImportError:
            self.skipTest('PyAV is not installed')
        path = os.path.join(self.directory.name, name)
        with av.open(path, 'w', format=container_format) as container:
            stream = container.add_stream(codec, rate=24)
            stream.width, stream.height, stream.pix_fmt = 320, 400, 'yuv420p'
            for index in range(48):
                frame = numpy.zeros((400, 320, 3), numpy.uint8)
                frame[:] = (220, 30, 30) if index < 24 else (30, 60, 220)
                for packet in stream.encode(av.VideoFrame.from_ndarray(frame, format='rgb24')):
                    container.mux(packet)
            for packet in stream.encode():
                container.mux(packet)
        return path

    def assert_middle_frame_thumbnail(self, path):
        file = thumbnail.get_thumbnail_file(self.key_for(path))
        with Image.open(file) as image:
            self.assertEqual(image.format, 'WEBP')
            self.assertEqual(image.size, (256, 320))
            red, green, blue = image.convert('RGB').getpixel((128, 160))
            self.assertGreater(blue, 150)
            self.assertLess(red, 80)

    def test_video_preview_uses_middle_frame(self):
        self.assert_middle_frame_thumbnail(self.make_video('clip \u00e9.mp4', 'h264', 'mp4'))
        self.assert_middle_frame_thumbnail(self.make_video('clip.webm', 'libvpx-vp9', 'webm'))

    def test_video_preview_falls_back_to_opencv(self):
        path = self.make_video('opencv.mp4', 'h264', 'mp4')
        try:
            import cv2  # noqa: F401
        except ImportError:
            self.skipTest('OpenCV is not installed')
        sys.modules['av'] = None
        self.addCleanup(sys.modules.pop, 'av')
        self.assert_middle_frame_thumbnail(path)

    def test_broken_video_has_no_fallback(self):
        path = os.path.join(self.directory.name, 'broken.mp4')
        with open(path, 'wb') as file:
            file.write(b'not a video')
        self.assertIsNone(thumbnail.get_thumbnail_file(self.key_for(path)))

    def test_prunes_only_old_cache_files(self):
        os.makedirs(thumbnail.CACHE_DIR)
        old = os.path.join(thumbnail.CACHE_DIR, 'old.webp')
        recent = os.path.join(thumbnail.CACHE_DIR, 'recent.webp')
        for path in (old, recent):
            open(path, 'wb').close()
        expired = time.time() - thumbnail.CACHE_MAX_AGE - 60
        os.utime(old, (expired, expired))
        thumbnail._prune_cache()
        self.assertFalse(os.path.exists(old))
        self.assertTrue(os.path.exists(recent))


if __name__ == '__main__':
    unittest.main()
