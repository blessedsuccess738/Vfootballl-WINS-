import logging
from aiogram import Bot
from sqlalchemy.ext.asyncio import AsyncSession
from database.queries import get_all_users

logger = logging.getLogger("vfootball_wins.notifications")

class NotificationService:
    def __init__(self, bot_token: str):
        self.bot_token = bot_token

    async def send_direct_message(self, telegram_id: int, text: str, parse_mode: str = "HTML") -> bool:
        """Sends a simple direct message to a user."""
        try:
            async with Bot(token=self.bot_token) as bot:
                await bot.send_message(chat_id=telegram_id, text=text, parse_mode=parse_mode)
                return True
        except Exception as e:
            logger.error(f"Failed to send direct message to {telegram_id}: {e}")
            return False

    async def broadcast_to_all(self, session: AsyncSession, text: str, premium_only: bool = False) -> dict:
        """Broadcasts an announcement message to subscribers in the background."""
        users = await get_all_users(session, limit=5000)
        success_count = 0
        failure_count = 0

        async with Bot(token=self.bot_token) as bot:
            for user in users:
                if premium_only and not user.premium_status:
                    continue
                try:
                    await bot.send_message(chat_id=user.telegram_id, text=text, parse_mode="HTML")
                    success_count += 1
                except Exception as e:
                    logger.warning(f"Failed broadcast to user {user.telegram_id}: {e}")
                    failure_count += 1

        return {
            "success": success_count,
            "failure": failure_count,
            "total_targeted": success_count + failure_count
        }
