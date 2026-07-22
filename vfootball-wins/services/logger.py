import os
import logging
from logging.handlers import RotatingFileHandler

def setup_logger(name: str, log_file: str = "storage/logs/vfootball.log", level=logging.INFO) -> logging.Logger:
    """Configures rotating log parameters."""
    # Ensure logs directory exists
    os.makedirs(os.path.dirname(log_file), exist_ok=True)

    logger = logging.getLogger(name)
    logger.setLevel(level)

    # Avoid duplicate handlers if setup multiple times
    if not logger.handlers:
        formatter = logging.Formatter(
            '[%(asctime)s] %(levelname)s [%(name)s:%(lineNo)d] - %(message)s',
            datefmt='%Y-%m-%d %H:%M:%S'
        )

        # File Handler (max 10MB, keep 5 backups)
        file_handler = RotatingFileHandler(log_file, maxBytes=10*1024*1024, backupCount=5)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)

        # Stream Handler (Stdout)
        stream_handler = logging.StreamHandler()
        stream_handler.setFormatter(formatter)
        logger.addHandler(stream_handler)

    return logger
