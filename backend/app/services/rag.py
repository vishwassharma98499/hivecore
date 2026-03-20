"""
RAG pipeline: text extraction from documents and recursive text chunking.
"""

import logging
import re
from typing import Optional

logger = logging.getLogger(__name__)


def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text content from a PDF file using PyMuPDF.

    Args:
        file_bytes: Raw PDF file bytes.

    Returns:
        Extracted plain text from all pages.
    """
    import fitz  # PyMuPDF

    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages = []
    for page in doc:
        pages.append(page.get_text())
    doc.close()
    text = "\n\n".join(pages)
    logger.info("Extracted %d characters from PDF (%d pages)", len(text), len(pages))
    return text


def extract_text_from_plain(file_bytes: bytes) -> str:
    """Decode plain text file bytes to a string.

    Args:
        file_bytes: Raw file bytes (UTF-8 or Latin-1).

    Returns:
        Decoded text content.
    """
    try:
        return file_bytes.decode("utf-8")
    except UnicodeDecodeError:
        return file_bytes.decode("latin-1")


def extract_text(file_bytes: bytes, content_type: str, filename: str) -> str:
    """Route text extraction based on file type.

    Args:
        file_bytes: Raw uploaded file bytes.
        content_type: MIME type of the file.
        filename: Original filename.

    Returns:
        Extracted text content.

    Raises:
        ValueError: If the file type is not supported.
    """
    if content_type == "application/pdf" or filename.lower().endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif content_type.startswith("text/") or filename.lower().endswith((".txt", ".md", ".csv")):
        return extract_text_from_plain(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {content_type} ({filename})")


def chunk_text(
    text: str,
    chunk_size: int = 500,
    chunk_overlap: int = 50,
    separators: Optional[list[str]] = None,
) -> list[str]:
    """Split text into overlapping chunks using a recursive character splitting strategy.

    Attempts to split on natural boundaries (paragraphs, sentences, words)
    while keeping chunks near the target size.

    Args:
        text: The full text to chunk.
        chunk_size: Target number of characters per chunk.
        chunk_overlap: Number of overlapping characters between consecutive chunks.
        separators: Ordered list of separator strings to try for splitting.

    Returns:
        List of text chunks.
    """
    if separators is None:
        separators = ["\n\n", "\n", ". ", " ", ""]

    if not text or not text.strip():
        return []

    # Clean excessive whitespace
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = text.strip()

    if len(text) <= chunk_size:
        return [text]

    chunks: list[str] = []
    current_separator = separators[0]
    remaining_separators = separators[1:]

    # Find the best separator that actually splits the text
    for sep in separators:
        if sep == "":
            current_separator = sep
            remaining_separators = []
            break
        if sep in text:
            current_separator = sep
            idx = separators.index(sep)
            remaining_separators = separators[idx + 1 :]
            break

    if current_separator:
        splits = text.split(current_separator)
    else:
        splits = list(text)

    current_chunk_parts: list[str] = []
    current_length = 0

    for split in splits:
        piece = split.strip()
        if not piece:
            continue

        piece_len = len(piece)

        # If a single piece exceeds chunk_size, recursively split it
        if piece_len > chunk_size:
            # Flush current buffer
            if current_chunk_parts:
                chunk = current_separator.join(current_chunk_parts).strip()
                if chunk:
                    chunks.append(chunk)
                current_chunk_parts = []
                current_length = 0

            if remaining_separators:
                sub_chunks = chunk_text(piece, chunk_size, chunk_overlap, remaining_separators)
                chunks.extend(sub_chunks)
            else:
                # Hard split by character count
                for i in range(0, len(piece), chunk_size - chunk_overlap):
                    chunks.append(piece[i : i + chunk_size])
            continue

        # Check if adding this piece exceeds chunk_size
        separator_len = len(current_separator) if current_chunk_parts else 0
        if current_length + separator_len + piece_len > chunk_size and current_chunk_parts:
            chunk = current_separator.join(current_chunk_parts).strip()
            if chunk:
                chunks.append(chunk)

            # Overlap: carry some parts forward
            overlap_parts: list[str] = []
            overlap_len = 0
            for part in reversed(current_chunk_parts):
                if overlap_len + len(part) > chunk_overlap:
                    break
                overlap_parts.insert(0, part)
                overlap_len += len(part) + len(current_separator)

            current_chunk_parts = overlap_parts
            current_length = sum(len(p) for p in current_chunk_parts) + len(current_separator) * max(
                0, len(current_chunk_parts) - 1
            )

        current_chunk_parts.append(piece)
        current_length += piece_len + (separator_len if len(current_chunk_parts) > 1 else 0)

    # Flush remaining
    if current_chunk_parts:
        chunk = current_separator.join(current_chunk_parts).strip()
        if chunk:
            chunks.append(chunk)

    logger.info("Chunked %d chars into %d chunks (size=%d, overlap=%d)", len(text), len(chunks), chunk_size, chunk_overlap)
    return chunks
