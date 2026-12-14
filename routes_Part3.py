from flask import Blueprint, jsonify
import sqlite3
from pathlib import Path


# =========================================
# Dashboard Blueprint
# =========================================

part3_api = Blueprint("part3_api", __name__, url_prefix="/api/part3")


# =========================================
# Database Path
# =========================================

DB_PATH = Path(__file__).resolve().parent / "zewail_dashboard.db"


# =========================================
# Program tuition values used in the comparison
# =========================================

INCLUDE_TUITION_VALUES = True

PROGRAM_TUITION_VALUES = {
    1:  72000,
    2:  74000,
    3:  76000,
    4:  75000,
    5:  73000,
    6:  77000,
    7:  74000,
    8:  71000,
    9:  78000,
    10: 80000,
    11: 72000,
    12: 82000,
    13: 79000,
    14: 76000,
    15: 73000,
    16: 71000,
    17: 74000,
    18: 77000,
    19: 68000,
    20: 66000,
    21: 70000
}


# =========================================
# Database Connection
# =========================================

def get_db_connection():

    connection = sqlite3.connect(DB_PATH)

    connection.row_factory = sqlite3.Row

    return connection


# =========================================
# Get Schools
# Used by the colors and legend of the Scatter Chart
# =========================================

@part3_api.route("/schools")
def get_dashboard_schools():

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
# Get Scatter Chart Data
# One row per program, latest semester only.
# GPA and student count come from the same semester.
# =========================================

@part3_api.route("/scatter")
def get_dashboard_scatter():

    connection = get_db_connection()

    data = connection.execute("""
        SELECT
            p.program_id,
            p.program_name,
            s.school_id,
            s.school_name,

            d.annual_tuition,

            a.average_gpa,
            e.student_count

        FROM Programs p

        JOIN Schools s
            ON p.school_id = s.school_id

        LEFT JOIN Program_Details d
            ON p.program_id = d.program_id

        JOIN Academic_Performance_Stats a
            ON p.program_id = a.program_id

        JOIN Enrollment_Stats e
            ON p.program_id = e.program_id
            AND a.term_id = e.term_id

        WHERE a.term_id = (
            SELECT MAX(term_id) FROM Academic_Terms
        )

        ORDER BY p.program_id
    """).fetchall()

    connection.close()

    result = [dict(row) for row in data]

    if INCLUDE_TUITION_VALUES:
        for item in result:
            if item["annual_tuition"] is None:
                item["annual_tuition"] = PROGRAM_TUITION_VALUES.get(
                    item["program_id"]
                )

    return jsonify(result)


# =========================================
# Get Faculty Data
# Full-time and part-time counts per school,
# latest semester only.
# =========================================

@part3_api.route("/faculty")
def get_dashboard_faculty():

    connection = get_db_connection()

    data = connection.execute("""
        SELECT
            s.school_id,
            s.school_name,
            f.full_time_count,
            f.part_time_count

        FROM Faculty_Stats f

        JOIN Schools s
            ON f.school_id = s.school_id

        WHERE f.term_id = (
            SELECT MAX(term_id) FROM Academic_Terms
        )

        ORDER BY s.school_id
    """).fetchall()

    connection.close()

    return jsonify([dict(row) for row in data])
