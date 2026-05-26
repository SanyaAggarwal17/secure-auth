import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME")

if not MONGODB_URL:
    raise RuntimeError("MONGODB_URL is not configured in backend/.env.")

if not DATABASE_NAME:
    raise RuntimeError("DATABASE_NAME is not configured in backend/.env.")

client = AsyncIOMotorClient(MONGODB_URL)
database = client[DATABASE_NAME]

users_collection = database["users"]
audit_logs_collection = database["audit_logs"]
