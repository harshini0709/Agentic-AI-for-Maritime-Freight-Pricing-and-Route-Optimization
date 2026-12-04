
from app.agents.route_agent import RouteAgent


class QuotationService:

    def __init__(self):

        self.route_agent = RouteAgent()

    def generate_quotation(
        self,
        origin,
        destination,
        cargo_type,
        containers
    ):

        # Analyze the selected route
        route_result = self.route_agent.analyze_route(
            origin=origin,
            destination=destination,
            cargo_type=cargo_type,
            containers=containers
        )

        # Handle route analysis error
        if route_result["status"] != "success":
            return route_result

        # Get freight cost per container
        freight_per_container = route_result[
            "base_freight_usd"
        ]

        # Calculate total freight cost
        total_freight = (
            freight_per_container * containers
        )

        # Prepare quotation details
        quotation = {
            "status": "success",
            "origin": origin,
            "destination": destination,
            "cargo_type": cargo_type,
            "containers": containers,

            "recommended_route": route_result[
                "recommended_route"
            ],

            "route_score": route_result[
                "route_score"
            ],

            "transit_time_days": route_result[
                "transit_time_days"
            ],

            "base_freight_usd": freight_per_container,

            "total_freight_usd": round(
                total_freight, 2
            )
        }

        return quotation
