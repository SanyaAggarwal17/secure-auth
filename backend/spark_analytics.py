import os
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, count, desc

# Load Environment Variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "secure_identity_db")

def run_analytics():
    print("Starting PySpark Analytics Job...")
    
    # 1. Initialize PySpark Session
    # In a real cloud environment, this would run on an EMR or Dataproc cluster.
    # Ensure Spark uses the *current* Python interpreter on Windows.
    # Spark on Windows tries to spawn python3 by default; set both env vars + Spark configs.
    python_exe = os.environ.get("PYSPARK_PYTHON") or os.environ.get("PYSPARK_DRIVER_PYTHON")
    if not python_exe:
        python_exe = os.sys.executable

    os.environ["PYSPARK_PYTHON"] = python_exe
    os.environ["PYSPARK_DRIVER_PYTHON"] = python_exe

    spark = (
        SparkSession.builder
        .appName("SecureIdentity_AuditAnalytics")
        .master("local[*]")
        .config("spark.pyspark.python", python_exe)
        .config("spark.pyspark.driver.python", python_exe)
        .getOrCreate()
    )
        
    print(f"PySpark Session created. Spark version: {spark.version}")

    # 2. Extract: Read data from MongoDB using PyMongo 
    # (Using PyMongo for I/O avoids complex Windows JAR/Classpath issues during the exam demo)
    client = MongoClient(MONGODB_URL)
    db = client[DATABASE_NAME]
    
    # Fetch Audit Logs
    audit_logs_cursor = db["audit_logs"].find({}, {"_id": 0})
    audit_logs_data = list(audit_logs_cursor)
    
    # Fetch Users
    users_cursor = db["users"].find({}, {"_id": 0})
    users_data = list(users_cursor)

    if not audit_logs_data:
        print("No audit logs found. Exiting.")
        spark.stop()
        return

    # 3. Transform: Load data into PySpark DataFrames for Distributed Processing
    audit_df = spark.createDataFrame(audit_logs_data)
    
    # Calculate Metrics using PySpark DataFrame API
    
    # Metric 1: Total Events Processed
    total_events = audit_df.count()
    
    # Metric 2: Failed Logins Count
    failed_logins = audit_df.filter((col("event_type") == "login_failed") & (col("outcome") == "error")).count()
    
    # Metric 3: Successful Logins Count
    successful_logins = audit_df.filter((col("event_type") == "login_success") & (col("outcome") == "success")).count()
    
    # Metric 4: Top IP Addresses by failed attempts
    failed_logins_df = audit_df.filter((col("event_type") == "login_failed"))
    if failed_logins_df.count() > 0:
        top_ips_df = failed_logins_df.groupBy("ip_address").agg(count("*").alias("failures")).orderBy(desc("failures")).limit(5)
        top_ips = [row.asDict() for row in top_ips_df.collect()]
    else:
        top_ips = []
        
    # Total registered users
    total_users = len(users_data)
    
    # 4. Load: Write the aggregated results back to MongoDB
    summary_doc = {
        "timestamp": datetime.now(timezone.utc),
        "total_events_processed": total_events,
        "failed_logins": failed_logins,
        "successful_logins": successful_logins,
        "total_users": total_users,
        "top_failed_ips": top_ips
    }
    
    # Upsert the metrics document (keep only the latest)
    db["security_metrics"].replace_one(
        {"_id": "latest_metrics"},
        summary_doc,
        upsert=True
    )
    
    print("Analytics summary successfully written to MongoDB.")
    print("Summary:", summary_doc)
    
    # Clean up Spark Session
    spark.stop()
    print("PySpark Job Completed Successfully!")

if __name__ == "__main__":
    run_analytics()
