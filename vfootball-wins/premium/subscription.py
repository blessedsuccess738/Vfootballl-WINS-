import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from database.queries import get_user_by_id, update_premium_status
from database.models import User

class SubscriptionManager:
    @staticmethod
    async def is_premium_active(session: AsyncSession, telegram_id: int) -> bool:
        """Verifies if a user has active premium rights, checking expiration dates."""
        user = await get_user_by_id(session, telegram_id)
        if not user:
            return False
            
        if not user.premium_status:
            return False

        # Expiry Check
        if user.premium_expiry:
            if datetime.datetime.utcnow() > user.premium_expiry:
                # Premium expired! Downgrade them automatically
                await update_premium_status(session, telegram_id, False, 0)
                return False
        
        return True

    @staticmethod
    async def get_remaining_seconds(session: AsyncSession, telegram_id: int) -> int:
        """Returns the number of seconds remaining before subscription lapses."""
        user = await get_user_by_id(session, telegram_id)
        if not user or not user.premium_status or not user.premium_expiry:
            return 0
            
        delta = user.premium_expiry - datetime.datetime.utcnow()
        return max(0, int(delta.total_seconds()))
