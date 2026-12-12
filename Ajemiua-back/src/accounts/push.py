import json
import os
from typing import Any, Dict, Iterable, List, Optional, Tuple

import firebase_admin
from firebase_admin import credentials, messaging


_firebase_app = None


def _get_service_account_info() -> Optional[Dict[str, Any]]:
    raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON")
    if not raw:
        return None
    try:
        return json.loads(raw)
    except Exception:
        return None


def _get_credentials() -> Optional[credentials.Base]:
    info = _get_service_account_info()
    if info:
        return credentials.Certificate(info)

    path = os.environ.get("FIREBASE_SERVICE_ACCOUNT_FILE")
    if path:
        return credentials.Certificate(path)

    return None


def ensure_firebase_initialized():
    global _firebase_app

    if _firebase_app is not None:
        return _firebase_app

    if firebase_admin._apps:
        _firebase_app = firebase_admin.get_app()
        return _firebase_app

    cred = _get_credentials()
    if cred is None:
        raise RuntimeError(
            "Firebase credentials missing. Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_SERVICE_ACCOUNT_FILE"
        )

    _firebase_app = firebase_admin.initialize_app(cred)
    return _firebase_app


def send_to_tokens(
    tokens: Iterable[str],
    *,
    title: str,
    body: str,
    url: str = "/",
    data: Optional[Dict[str, str]] = None,
) -> Tuple[int, int, List[str]]:
    ensure_firebase_initialized()

    tokens_list = [t for t in tokens if t]
    if not tokens_list:
        return 0, 0, []

    link = (url or "/").strip() or "/"
    if link.startswith("/"):
        base = (
            os.environ.get("FRONTEND_BASE_URL")
            or os.environ.get("NEXT_PUBLIC_SITE_URL")
            or "https://ajemiua-front.vercel.app"
        ).strip()
        if base.endswith("/"):
            base = base[:-1]
        link = f"{base}{link}"

    msg = messaging.MulticastMessage(
        tokens=tokens_list,
        data={"url": url, "title": title, "body": body, **(data or {})},
        android=messaging.AndroidConfig(priority="high"),
        webpush=messaging.WebpushConfig(
            headers={
                "Urgency": "high",
                "TTL": "86400",
            },
            fcm_options=messaging.WebpushFCMOptions(link=link),
        ),
    )

    resp = messaging.send_each_for_multicast(msg)

    invalid_tokens: List[str] = []
    for idx, r in enumerate(resp.responses):
        if r.success:
            continue
        exc = getattr(r, "exception", None)
        code = getattr(exc, "code", "") if exc else ""
        if code in ("registration-token-not-registered", "invalid-argument"):
            invalid_tokens.append(tokens_list[idx])

    return resp.success_count, resp.failure_count, invalid_tokens
