from io import BytesIO
import os

import pytest
from PIL import Image

from app.core.config import Settings
from app.core.exceptions import ImageTooLargeError, InvalidImageError
from app.services.image_validation import validate_product_image


def image_bytes(image_format="PNG", size=(32, 24)):
    stream = BytesIO()
    Image.new("RGB", size, (220, 180, 120)).save(stream, format=image_format)
    return stream.getvalue()


@pytest.mark.parametrize(
    ("image_format", "content_type"),
    [("JPEG", "image/jpeg"), ("PNG", "image/png"), ("WEBP", "image/webp")],
)
def test_valid_supported_image_formats_are_identified_from_content(
    image_format, content_type
):
    data = image_bytes(image_format)

    result = validate_product_image(
        data,
        settings=Settings(),
        declared_content_type=content_type,
    )

    assert result.format == image_format
    assert result.content_type == content_type
    assert (result.width, result.height) == (32, 24)
    assert result.size_bytes == len(data)


def test_spoofed_mime_type_is_rejected():
    with pytest.raises(InvalidImageError, match="does not match"):
        validate_product_image(
            image_bytes("PNG"),
            settings=Settings(),
            declared_content_type="image/jpeg",
        )


def test_unsupported_and_malformed_image_data_are_rejected():
    with pytest.raises(InvalidImageError):
        validate_product_image(b"%PDF-1.7 fake document", settings=Settings())
    with pytest.raises(InvalidImageError):
        validate_product_image(b"not an image", settings=Settings())


def test_file_byte_limit_is_enforced_before_decode():
    with pytest.raises(ImageTooLargeError):
        validate_product_image(
            b"x" * 1025,
            settings=Settings(product_image_max_upload_bytes=1024),
        )


def test_dimension_and_pixel_limits_are_enforced():
    with pytest.raises(InvalidImageError, match="width and height"):
        validate_product_image(
            image_bytes(size=(600, 20)),
            settings=Settings(product_image_max_dimension=512),
        )

    noise = Image.frombytes("RGB", (1024, 1024), os.urandom(1024 * 1024 * 3))
    stream = BytesIO()
    noise.save(stream, format="PNG")
    with pytest.raises(InvalidImageError, match="total pixels"):
        validate_product_image(
            stream.getvalue(),
            settings=Settings(product_image_max_pixels=1_000_000),
        )


def test_animated_webp_is_rejected():
    stream = BytesIO()
    first = Image.new("RGB", (16, 16), "red")
    second = Image.new("RGB", (16, 16), "blue")
    first.save(stream, format="WEBP", save_all=True, append_images=[second], duration=100)

    with pytest.raises(InvalidImageError, match="Animated"):
        validate_product_image(stream.getvalue(), settings=Settings())
