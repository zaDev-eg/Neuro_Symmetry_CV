import logging
import time

import redis.asyncio as aioredis

from ..utils.config import redis_settings

logger = logging.getLogger(__name__)

token_blocklist = aioredis.from_url(
    redis_settings.REDIS_URL,
    decode_responses=True,
    socket_connect_timeout=2,
    socket_timeout=2,
)

# In-memory fallback used only if Redis is temporarily unreachable
_memory_blocklist: dict[str, float] = {}
_memory_attempts: dict[str, tuple[int, float]] = {}


def _prune_memory() -> None:
    now = time.time()
    for k in [k for k, exp in _memory_blocklist.items() if exp <= now]:
        _memory_blocklist.pop(k, None)
    for k in [k for k, (_, exp) in _memory_attempts.items() if exp <= now]:
        _memory_attempts.pop(k, None)


async def add_tokens_to_blocklist(token_data: dict) -> None:
    jti = token_data.get("jti")
    exp = token_data.get("exp")

    if not jti or not isinstance(exp, (int, float)):
        raise ValueError("Invalid token data")

    remaining = max(int(exp - time.time()), 1)

    try:
        await token_blocklist.set(name=jti, value="revoked", ex=remaining)
    except Exception:
        logger.warning("Redis unavailable; storing revoked token in memory fallback")
        _prune_memory()
        _memory_blocklist[jti] = time.time() + remaining


async def check_blocklist(token_data: dict) -> bool:
    jti = token_data.get("jti")
    if not jti:
        return False

    _prune_memory()
    if jti in _memory_blocklist:
        return True

    try:
        result = await token_blocklist.get(jti)
        return result is not None
    except Exception:
        logger.warning("Redis unavailable during blocklist check; using memory fallback")
        return jti in _memory_blocklist


async def is_login_rate_limited(client_ip: str, max_attempts: int = 5) -> bool:
    key = f"login-fail:{client_ip}"
    try:
        count = await token_blocklist.get(key)
        return count is not None and int(count) >= max_attempts
    except Exception:
        _prune_memory()
        count, _ = _memory_attempts.get(key, (0, 0.0))
        return count >= max_attempts


async def record_failed_login(client_ip: str, window_seconds: int = 300) -> None:
    key = f"login-fail:{client_ip}"
    try:
        count = await token_blocklist.incr(key)
        if count == 1:
            await token_blocklist.expire(key, window_seconds)
    except Exception:
        _prune_memory()
        count, exp = _memory_attempts.get(key, (0, time.time() + window_seconds))
        _memory_attempts[key] = (count + 1, exp)


async def clear_failed_logins(client_ip: str) -> None:
    key = f"login-fail:{client_ip}"
    _memory_attempts.pop(key, None)
    try:
        await token_blocklist.delete(key)
    except Exception:
        pass


async def close_redis() -> None:
    try:
        await token_blocklist.aclose()
    except Exception:
        pass
