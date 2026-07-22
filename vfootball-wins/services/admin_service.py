from sqlalchemy.ext.asyncio import AsyncSession
from database.queries import set_system_setting, get_system_setting, create_system_log, get_all_logs
from analysis.statistics import calculate_system_statistics

class AdminService:
    @staticmethod
    async def configure_force_join(
        session: AsyncSession, 
        enabled: bool, 
        channel_username: str, 
        channel_id: str
    ) -> None:
        """Saves new force join constraints."""
        await set_system_setting(session, "force_join_enabled", str(enabled).lower())
        await set_system_setting(session, "required_channel_username", channel_username)
        await set_system_setting(session, "required_channel_id", channel_id)
        
        await create_system_log(
            session, 
            f"Configured Force-Join: {enabled} (Channel: {channel_username}, ID: {channel_id})",
            "system_admin"
        )

    @staticmethod
    async def get_dashboard_metrics(session: AsyncSession) -> dict:
        """Retrieves general system dashboard KPIs."""
        return await calculate_system_statistics(session)

    @staticmethod
    async def fetch_audit_logs(session: AsyncSession, limit: int = 100) -> list:
        """Fetches the latest audit trails."""
        logs = await get_all_logs(session, limit)
        return [
            {
                "id": log.id,
                "action": log.action,
                "user": log.user,
                "timestamp": log.timestamp.isoformat()
            }
            for log in logs
        ]
