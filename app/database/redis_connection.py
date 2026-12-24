
import time

import redis.asyncio as aioredis

from ..utils.config import redis_settings


token_blocklist = aioredis.from_url(
    redis_settings.REDIS_URL,
    decode_responses=True,
)


async def add_tokens_to_blocklist(
    token_data: dict,
) -> None:

    jti = token_data.get("jti")
    exp = token_data.get("exp")

    if not jti or not isinstance(exp, (int, float)):
        raise ValueError("Invalid token data")

    remaining = max(
        int(exp - time.time()),
        1,
    )

    await token_blocklist.set(
        name=jti,
        value="revoked",
        ex=remaining,
    )


async def check_blocklist(
    token_data: dict,
) -> bool:

    jti = token_data.get("jti")

    if not jti:
        return False

    result = await token_blocklist.get(jti)

    return result is not None


async def consume_one_time_token(
    jti: str,
    expires_in: int = 1800,
) -> bool:

    if not jti:
        return False

    result = await token_blocklist.set(
        name=f"used:password-reset:{jti}",
        value="used",
        ex=expires_in,
        nx=True,
    )

    return bool(result)


async def close_redis() -> None:
    await token_blocklist.aclose()
