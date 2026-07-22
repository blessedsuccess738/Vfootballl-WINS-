import asyncio
import logging
import sys
from fastapi import FastAPI, Depends, HTTPException, status
from uvicorn import Server, Config
from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode

from config import settings
from services.logger import setup_logger
from database.connection import engine, async_session_maker
from database.models import Base
from bot.handlers import router as bot_router
from admin.panel import router as admin_router

# Setup rotating files and screen loggers
logger = setup_logger("vfootball_wins", "storage/logs/vfootball.log")

# 1. Setup FastAPI Backend Application
api_app = FastAPI(
    title="VFOOTBALL WINS REST API Backend",
    description="Backend API platform proxying admin metrics, subscriber states, and analytical records.",
    version="1.0.0"
)

# 2. Setup Aiogram Telegram Dispatcher
dp = Dispatcher()
dp.include_router(bot_router)
dp.include_router(admin_router)

@api_app.get("/health")
def api_health():
    """Health check endpoint for container metrics."""
    return {"status": "healthy", "service": "vfootball-wins-backend"}

@api_app.get("/metrics")
async def api_metrics():
    """Returns server statistics directly to hosting controls."""
    async with async_session_maker() as session:
        from analysis.statistics import calculate_system_statistics
        stats = await calculate_system_statistics(session)
        return {
            "status": "online",
            "kpis": stats
        }

async def init_database():
    """Creates database structures if they do not exist."""
    try:
        async with engine.begin() as conn:
            # Drop/Create schemas
            await conn.run_sync(Base.metadata.create_all)
        logger.info("PostgreSQL schemas successfully provisioned.")
    except Exception as e:
        logger.critical(f"Failed to bootstrap PostgreSQL database: {e}")
        # Non-blocking for demonstration but logs issue
        pass

async def run_fastapi_server():
    """Launches the Uvicorn-hosted API server."""
    config = Config(
        app=api_app,
        host=settings.API_HOST,
        port=settings.API_PORT,
        log_level="info"
    )
    server = Server(config)
    await server.serve()

async def run_telegram_bot():
    """Bootstraps and polls the Telegram bot."""
    if not settings.TELEGRAM_BOT_TOKEN or settings.TELEGRAM_BOT_TOKEN == "your_telegram_bot_token_here":
        logger.warning("Telegram Bot Token is missing. Bot Polling service is disabled until configured.")
        # Idle to keep background loop satisfied
        while True:
            await asyncio.sleep(3600)

    bot = Bot(
        token=settings.TELEGRAM_BOT_TOKEN,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML)
    )
    
    # Delete webhooks before polling to avoid conflict loops
    await bot.delete_webhook(drop_pending_updates=True)
    logger.info("Bot Polling loop started successfully.")
    await dp.start_polling(bot)

async def main():
    """Core Dual-Threaded Service Launcher."""
    logger.info("Initializing VFootball Wins platforms...")
    
    # Bootstrap structures
    await init_database()

    # Bind asynchronous parallel tasks
    await asyncio.gather(
        run_fastapi_server(),
        run_telegram_bot()
    )

if __name__ == "__main__":
    try:
        if sys.platform == "win32":
            asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logger.info("VFootball Wins platforms safely shutdown.")
