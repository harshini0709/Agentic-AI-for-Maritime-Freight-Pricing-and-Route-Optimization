
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.models import RouteRequest
from app.agents.route_agent import RouteAgent
from app.agents.pricing_agent import PricingAgent
from app.agents.margin_agent import MarginAgent
from typing import Any
import pandas as pd
import os
import json
import uuid
from datetime import datetime, timezone


app = FastAPI(
    title="Agentic Maritime Brokerage Platform",
    description="AI-powered maritime freight quotation platform",
    version="2.0.0"
)


# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5177",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5177"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Initialize all three agents
route_agent = RouteAgent()
pricing_agent = PricingAgent()
margin_agent = MarginAgent()


# Dataset paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DATASET_PATH = os.path.join(
    BASE_DIR, "app", "data", "routes.csv"
)

QUOTATIONS_PATH = os.path.join(
    BASE_DIR, "app", "data", "quotations.json"
)


# Load routes dataset
routes_df = pd.read_csv(DATASET_PATH)

ports = sorted(
    set(routes_df["origin"].dropna().str.strip()) |
    set(routes_df["destination"].dropna().str.strip())
)


# JSON STORAGE FUNCTIONS

def load_quotations():

    if not os.path.exists(QUOTATIONS_PATH):
        os.makedirs(os.path.dirname(QUOTATIONS_PATH), exist_ok=True)

        with open(QUOTATIONS_PATH, "w") as file:
            json.dump([], file)

    with open(QUOTATIONS_PATH, "r") as file:
        return json.load(file)


def save_quotations(quotations):

    with open(QUOTATIONS_PATH, "w") as file:
        json.dump(quotations, file, indent=4)


def find_quotation(quotations, quotation_id):

    for quotation in quotations:
        if quotation["quotation_id"] == quotation_id:
            return quotation

    raise HTTPException(
        status_code=404,
        detail="Quotation not found"
    )


def current_time():

    return datetime.now(timezone.utc).isoformat()


# QUOTATION REQUEST MODELS

class QuotationCreate(BaseModel):

    customer_name: str
    customer_email: str

    origin: str
    destination: str

    cargo_type: str
    containers: int = Field(gt=0)

    route_id: str

    transit_days: int
    distance_nm: int

    base_freight_usd: float = Field(ge=0)

    # Store Pricing Agent and Margin Agent results
    pricing_analysis: dict[str, Any] = Field(default_factory=dict)
    margin_analysis: dict[str, Any] = Field(default_factory=dict)

    request_note: str = ""



class QuotationSend(BaseModel):

    final_freight_usd: float = Field(ge=0)
    additional_charges: float = Field(default=0, ge=0)
    broker_note: str = ""


class CustomerResponse(BaseModel):

    action: str


class ShipmentUpdate(BaseModel):

    status: str


# TEST REQUEST MODELS

class PricingTestRequest(BaseModel):

    route_id: str
    base_freight: float = Field(ge=0)


class MarginTestRequest(BaseModel):

    cost_per_container: float = Field(ge=0)
    target_margin_percent: float = Field(ge=0, lt=100)


# BASIC ENDPOINTS

@app.get("/")
def home():

    return {
        "message": "Agentic Maritime Brokerage API is running",
        "project": "Maritime Freight Quotation Platform",
        "milestone": "Route Intelligence and Quotation Management"
    }


@app.get("/api/ports")
def get_ports():

    return {
        "ports": ports
    }


# INTEGRATED ROUTE, PRICING AND MARGIN AGENTS

@app.post("/api/routes/analyze")
def analyze_route(request: RouteRequest):

    # Step 1: Route Agent
    route_result = route_agent.analyze_route(
        origin=request.origin,
        destination=request.destination,
        cargo_type=request.cargo_type,
        containers=request.containers
    )

    if route_result.get("status") != "success":
        return route_result

    route_id = route_result.get("recommended_route")
    base_freight = route_result.get("base_freight_usd")

    if not route_id or base_freight is None:
        raise HTTPException(
            status_code=500,
            detail="Route Agent did not return route pricing information"
        )

    # Step 2: Pricing Agent
    pricing_result = pricing_agent.calculate_pricing(
        route_id=route_id,
        base_freight=float(base_freight)
    )

    if pricing_result.get("status") != "success":
        raise HTTPException(
            status_code=400,
            detail=pricing_result.get(
                "message",
                "Pricing Agent calculation failed"
            )
        )

    # Step 3: Margin Agent
    margin_result = margin_agent.calculate_margin(
        cost_per_container=pricing_result["demand_adjusted_cost_usd"],
        target_margin_percent=pricing_result["target_margin_percent"]
    )

    if margin_result.get("status") != "success":
        raise HTTPException(
            status_code=400,
            detail=margin_result.get(
                "message",
                "Margin Agent calculation failed"
            )
        )

    # Combine all three agent results
    route_result["pricing_analysis"] = pricing_result
    route_result["margin_analysis"] = margin_result

    return route_result


# CUSTOMER: CREATE QUOTATION

@app.post("/api/quotations")
def create_quotation(request: QuotationCreate):

    quotations = load_quotations()

    quotation = {

        "quotation_id": "QT-" + uuid.uuid4().hex[:8].upper(),

        "customer_name": request.customer_name,
        "customer_email": request.customer_email,

        "origin": request.origin,
        "destination": request.destination,

        "cargo_type": request.cargo_type,
        "containers": request.containers,

        "route_id": request.route_id,

        "transit_days": request.transit_days,
        "distance_nm": request.distance_nm,

        "base_freight_usd": request.base_freight_usd,

# Save Pricing Agent results
        "pricing_analysis": request.pricing_analysis,

        # Save Margin Agent results
        "margin_analysis": request.margin_analysis,

        "request_note": request.request_note,

        "final_freight_usd": None,
        "additional_charges": 0,
        "total_amount_usd": None,

        "broker_note": "",

        "status": "Pending",

        "created_at": current_time(),
        "updated_at": current_time()
    }

    quotations.append(quotation)

    save_quotations(quotations)

    return {
        "message": "Quotation request created successfully",
        "quotation": quotation
    }


# CUSTOMER AND BROKER: VIEW QUOTATIONS

@app.get("/api/quotations")
def get_quotations(customer_email: str = None):

    quotations = load_quotations()

    if customer_email:
        quotations = [
            q for q in quotations
            if q["customer_email"].lower() == customer_email.lower()
        ]

    return {
        "total": len(quotations),
        "quotations": quotations
    }


# BROKER: REVIEW REQUEST

@app.patch("/api/quotations/{quotation_id}/review")
def review_quotation(quotation_id: str):

    quotations = load_quotations()

    quotation = find_quotation(quotations, quotation_id)

    if quotation["status"] != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending quotations can be reviewed"
        )

    quotation["status"] = "Under Review"
    quotation["updated_at"] = current_time()

    save_quotations(quotations)

    return {
        "message": "Quotation is now under review",
        "quotation": quotation
    }


# BROKER: SEND FINAL QUOTATION

@app.patch("/api/quotations/{quotation_id}/send")
def send_quotation(
    quotation_id: str,
    request: QuotationSend
):

    quotations = load_quotations()

    quotation = find_quotation(quotations, quotation_id)

    if quotation["status"] not in ["Pending", "Under Review"]:
        raise HTTPException(
            status_code=400,
            detail="This quotation cannot be sent in its current status"
        )

    quotation["final_freight_usd"] = request.final_freight_usd
    quotation["additional_charges"] = request.additional_charges

    quotation["total_amount_usd"] = round(
        request.final_freight_usd + request.additional_charges,
        2
    )

    quotation["broker_note"] = request.broker_note
    quotation["status"] = "Quotation Sent"
    quotation["updated_at"] = current_time()

    save_quotations(quotations)

    return {
        "message": "Final quotation sent successfully",
        "quotation": quotation
    }


# CUSTOMER: ACCEPT OR REJECT

@app.patch("/api/quotations/{quotation_id}/response")
def customer_response(
    quotation_id: str,
    request: CustomerResponse
):

    quotations = load_quotations()

    quotation = find_quotation(quotations, quotation_id)

    if quotation["status"] != "Quotation Sent":
        raise HTTPException(
            status_code=400,
            detail="Only sent quotations can be accepted or rejected"
        )

    action = request.action.lower()

    if action == "accept":
        quotation["status"] = "Accepted"

    elif action == "reject":
        quotation["status"] = "Rejected"

    else:
        raise HTTPException(
            status_code=400,
            detail="Action must be accept or reject"
        )

    quotation["updated_at"] = current_time()

    save_quotations(quotations)

    return {
        "message": f"Quotation {action}ed successfully",
        "quotation": quotation
    }


# BROKER: UPDATE SHIPMENT STATUS

@app.patch("/api/quotations/{quotation_id}/shipment")
def update_shipment(
    quotation_id: str,
    request: ShipmentUpdate
):

    quotations = load_quotations()

    quotation = find_quotation(quotations, quotation_id)

    allowed_statuses = ["In Progress", "Completed"]

    if request.status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Status must be In Progress or Completed"
        )

    if quotation["status"] not in ["Accepted", "In Progress"]:
        raise HTTPException(
            status_code=400,
            detail="Shipment can only be updated after quotation acceptance"
        )

    if quotation["status"] == "In Progress" and request.status != "Completed":
        raise HTTPException(
            status_code=400,
            detail="Shipment is already in progress"
        )

    quotation["status"] = request.status
    quotation["updated_at"] = current_time()

    save_quotations(quotations)

    return {
        "message": "Shipment status updated successfully",
        "quotation": quotation
    }


# INDEPENDENT PRICING AGENT TEST

@app.post("/api/pricing/test")
def test_pricing(request: PricingTestRequest):

    return pricing_agent.calculate_pricing(
        route_id=request.route_id,
        base_freight=request.base_freight
    )


# INDEPENDENT MARGIN AGENT TEST

@app.post("/api/margin/test")
def test_margin(request: MarginTestRequest):

    return margin_agent.calculate_margin(
        cost_per_container=request.cost_per_container,
        target_margin_percent=request.target_margin_percent
    )
