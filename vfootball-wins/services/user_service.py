from sqlalchemy.ext.asyncio import AsyncSession
from database.queries import get_or_create_user, get_user_by_id, ban_user, update_premium_status
from database.models import User

class UserService:
    @staticmethod
    async def get_profile(session: AsyncSession, telegram_id: int) -> dict:
        """Retrieves and packages profile telemetry for a user."""
        user = await get_or_create_user(session, telegram_id)
        return {
            "telegram_id": user.telegram_id,
            "username": user.username or "Anonymous",
            "premium_status": user.premium_status,
            "premium_expiry": user.premium_expiry.isoformat() if user.premium_expiry else None,
            "banned": user.banned,
            "prediction_count": user.prediction_count,
            "joined_channel": user.joined_channel,
            "created_at": user.created_at.isoformat()
        }

    @staticmethod
    async def toggle_ban(session: AsyncSession, telegram_id: int, ban_status: bool) -> bool:
        """Bans or unbans a user in the database."""
        return await ban_user(session, telegram_id, ban_status)

    @staticmethod
    async def activate_premium(session: AsyncSession, telegram_id: int, days: int) -> bool:
        """Grants premium access to a user for a given duration in days."""
        return await update_premium_status(session, telegram_id, True, days)

    @staticmethod
    async def revoke_premium(session: AsyncSession, telegram_id: int) -> bool:
        """Revokes premium access immediately."""
        return await update_premium_status(session, telegram_id, False, 0)
