import json
import logging
from collections.abc import Iterable, Iterator
from http.client import HTTPException
from urllib.parse import quote
from urllib.request import Request, urlopen


logger = logging.getLogger(__name__)


class GeminiStreamError(RuntimeError):
    """The provider did not deliver a complete text stream."""


def _content_request(
    *, model: str, api_key: str, system_instruction: str, prompt: str, streaming: bool = False
) -> Request:
    payload = {
        "systemInstruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"maxOutputTokens": 2048},
    }
    operation = "streamGenerateContent?alt=sse" if streaming else "generateContent"
    headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
    if streaming:
        headers["Accept"] = "text/event-stream"
    return Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{quote(model, safe='')}:{operation}",
        data=json.dumps(payload, ensure_ascii=False).encode(),
        headers=headers,
        method="POST",
    )


def generate_content(*, model: str, api_key: str, system_instruction: str, prompt: str) -> str | None:
    request = _content_request(model=model, api_key=api_key, system_instruction=system_instruction, prompt=prompt)
    try:
        with urlopen(request, timeout=8) as response:
            result = json.load(response)
        parts = result["candidates"][0]["content"]["parts"]
        reply = "".join(part.get("text", "") for part in parts if not part.get("thought")).strip()
        return reply or None
    except (OSError, HTTPException, ValueError, KeyError, IndexError, TypeError, AttributeError) as error:
        logger.warning("Gemini tidak tersedia (%s); menggunakan jawaban lokal.", type(error).__name__)
        return None


def _sse_payloads(lines: Iterable[bytes]) -> Iterator[str]:
    data_lines: list[str] = []
    for raw_line in lines:
        line = raw_line.decode("utf-8").rstrip("\r\n")
        if line.startswith("data:"):
            data_lines.append(line.removeprefix("data:").removeprefix(" "))
        elif not line and data_lines:
            yield "\n".join(data_lines)
            data_lines.clear()
    if data_lines:
        yield "\n".join(data_lines)


def stream_content(*, model: str, api_key: str, system_instruction: str, prompt: str) -> Iterator[str]:
    request = _content_request(
        model=model, api_key=api_key, system_instruction=system_instruction, prompt=prompt, streaming=True
    )
    try:
        with urlopen(request, timeout=8) as response:
            for payload in _sse_payloads(response):
                if payload == "[DONE]":
                    return
                result = json.loads(payload)
                if "error" in result or result.get("promptFeedback", {}).get("blockReason"):
                    raise GeminiStreamError("Provider rejected the question.")
                candidates = result.get("candidates") or []
                if not candidates:
                    continue
                candidate = candidates[0]
                parts = candidate.get("content", {}).get("parts", [])
                text = "".join(part.get("text", "") for part in parts if not part.get("thought"))
                if text:
                    yield text
                reason = candidate.get("finishReason")
                if reason == "STOP":
                    return
                if reason:
                    raise GeminiStreamError("Provider ended generation early.")
    except (OSError, HTTPException, ValueError, KeyError, IndexError, TypeError, AttributeError) as error:
        raise GeminiStreamError(type(error).__name__) from None
    raise GeminiStreamError("Provider closed the stream before completion.")
