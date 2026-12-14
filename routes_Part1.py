
from flask import Blueprint, jsonify
import sqlite3
from pathlib import Path


# =========================================
# Analytics Blueprint
# =========================================

part1_api = Blueprint("part1_api", __name__, url_prefix="/api/part1")


# =========================================
# Database Path
# =========================================

DB_PATH = Path(__file__).resolve().parent / "zewail_dashboard.db"


# =========================================
# Database Connection
# =========================================

def get_db_connection():

    connection = sqlite3.connect(DB_PATH)

    connection.row_factory = sqlite3.Row

    return connection


# =========================================
# Get Schools
# =========================================

@part1_api.route("/schools")
def get_analytics_schools():

    connection = get_db_connection()

    data = connection.execute("""
        SELECT
            school_id,
            school_name
        FROM Schools
        ORDER BY school_id
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in data])


# =========================================
# Get Academic Terms
# =========================================

@part1_api.route("/terms")
def get_analytics_terms():

    connection = get_db_connection()

    data = connection.execute("""
        SELECT
            term_id,
            academic_year,
            semester
        FROM Academic_Terms
        ORDER BY term_id
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in data])


# =========================================
# Get Enrollment Data
# This API will be used by:
# 1. School Bar Chart
# 2. Program Drill-Down
# 3. Enrollment Line Chart
# =========================================

@part1_api.route("/enrollment")
def get_analytics_enrollment():

    connection = get_db_connection()

    data = connection.execute("""
        SELECT
            s.school_id,
            s.school_name,

            p.program_id,
            p.program_name,

            t.term_id,
            t.academic_year,
            t.semester,

            e.student_count,
            e.new_students

        FROM Enrollment_Stats e

        JOIN Programs p
            ON e.program_id = p.program_id

        JOIN Schools s
            ON p.school_id = s.school_id

        JOIN Academic_Terms t
            ON e.term_id = t.term_id

        ORDER BY
            t.term_id,
            s.school_id,
            p.program_id

    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in data])
