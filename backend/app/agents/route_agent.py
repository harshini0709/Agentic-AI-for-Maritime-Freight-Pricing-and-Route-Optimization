
import os
import pandas as pd


class RouteAgent:

    def __init__(self):

        # Find the project root directory
        current_file = os.path.abspath(__file__)

        project_root = os.path.dirname(
            os.path.dirname(
                os.path.dirname(current_file)
            )
        )

        # Location of our route dataset
        self.dataset_path = os.path.join(
            project_root,
            "app",
            "data",
            "routes.csv"
        )

        # Check whether the dataset exists
        if not os.path.exists(self.dataset_path):
            raise FileNotFoundError(
                f"Routes dataset not found: {self.dataset_path}"
            )

        # Load route dataset
        self.routes = pd.read_csv(self.dataset_path)

        # Remove unwanted spaces from column names
        self.routes.columns = self.routes.columns.str.strip()

        # Clean origin and destination values
        self.routes["origin"] = (
            self.routes["origin"].astype(str).str.strip()
        )

        self.routes["destination"] = (
            self.routes["destination"].astype(str).str.strip()
        )

        print("Route dataset loaded successfully")
        print("Dataset path:", self.dataset_path)
        print("Total routes loaded:", len(self.routes))

    def analyze_route(
        self,
        origin,
        destination,
        cargo_type,
        containers
    ):

        # Debugging information
        print("\n----- ROUTE ANALYSIS -----")
        print("Received origin:", repr(origin))
        print("Received destination:", repr(destination))
        print("Total routes:", len(self.routes))

        # 1. Find matching routes
        matching_routes = self.routes[
            (
                self.routes["origin"].str.lower()
                == str(origin).strip().lower()
            )
            &
            (
                self.routes["destination"].str.lower()
                == str(destination).strip().lower()
            )
        ].copy()

        print("Matching routes found:", len(matching_routes))

        # 2. Handle no route
        if matching_routes.empty:
            return {
                "status": "error",
                "Message": f"No route found from {origin} to {destination}"
            }

        # 3. Calculate Transit Score
        max_transit = matching_routes["transit_days"].max()

        if max_transit > 0:
            matching_routes["transit_score"] = (
                100 -
                (
                    matching_routes["transit_days"]
                    / max_transit * 100
                )
            )
        else:
            matching_routes["transit_score"] = 0

        # 4. Calculate Distance Score
        max_distance = matching_routes["distance_nm"].max()

        if max_distance > 0:
            matching_routes["distance_score"] = (
                100 -
                (
                    matching_routes["distance_nm"]
                    / max_distance * 100
                )
            )
        else:
            matching_routes["distance_score"] = 0

        # 5. Calculate Transshipment Score
        matching_routes["transshipment_score"] = (
            100 - matching_routes["transshipments"] * 20
        ).clip(lower=0, upper=100)

        # 6. Calculate Overall Route Score
        matching_routes["route_score"] = (
            matching_routes["transit_score"] * 0.40
            +
            matching_routes["distance_score"] * 0.25
            +
            matching_routes["transshipment_score"] * 0.35
        )

        # 7. Sort routes by overall score
        matching_routes = matching_routes.sort_values(
            by="route_score",
            ascending=False
        ).reset_index(drop=True)

        # 8. Prepare complete details for every route
        available_routes = []

        for _, route in matching_routes.iterrows():

            available_routes.append({
                "route_id": route["route_id"],
                "route_type": route["route_type"],

                "transit_days": int(route["transit_days"]),
                "distance_nm": int(route["distance_nm"]),
                "transshipments": int(route["transshipments"]),

                "transit_score": round(
                    float(route["transit_score"]), 2
                ),

                "distance_score": round(
                    float(route["distance_score"]), 2
                ),

                "transshipment_score": round(
                    float(route["transshipment_score"]), 2
                ),

                "route_score": round(
                    float(route["route_score"]), 2
                ),

                "base_freight_usd": round(
                    float(route["base_freight_usd"]), 2
                ),

                "score_breakdown": {
                    "transit_score": round(
                        float(route["transit_score"]), 2
                    ),

                    "distance_score": round(
                        float(route["distance_score"]), 2
                    ),

                    "transshipment_score": round(
                        float(route["transshipment_score"]), 2
                    )
                }
            })

        # 9. Get the highest-scoring route
        best_route = available_routes[0]

        # 10. Prepare alternative routes with ranking
        alternatives = []

        for rank, (_, route) in enumerate(
            matching_routes.iloc[1:].iterrows(),
            start=2
        ):

            alternatives.append({
                "rank": rank,

                "route_id": route["route_id"],
                "route_type": route["route_type"],

                "transit_days": int(route["transit_days"]),
                "distance_nm": int(route["distance_nm"]),
                "transshipments": int(route["transshipments"]),

                "route_score": round(
                    float(route["route_score"]), 2
                ),

                "base_freight_usd": round(
                    float(route["base_freight_usd"]), 2
                ),

                "score_breakdown": {
                    "transit_score": round(
                        float(route["transit_score"]), 2
                    ),

                    "distance_score": round(
                        float(route["distance_score"]), 2
                    ),

                    "transshipment_score": round(
                        float(route["transshipment_score"]), 2
                    )
                }
            })

        # 11. Return complete analysis
        return {
            "status": "success",

            "origin": origin,
            "destination": destination,
            "cargo_type": cargo_type,
            "containers": containers,

            "recommended_route": best_route["route_id"],

            "route_score": best_route["route_score"],

            "score_breakdown": {
                "transit_score": best_route["transit_score"],
                "distance_score": best_route["distance_score"],
                "transshipment_score": best_route["transshipment_score"]
            },

            "transit_score": best_route["transit_score"],
            "distance_score": best_route["distance_score"],
            "transshipment_score": best_route["transshipment_score"],

            "transit_time_days": best_route["transit_days"],
            "distance_nm": best_route["distance_nm"],
            "transshipments": best_route["transshipments"],

            "route_type": best_route["route_type"],
            "base_freight_usd": best_route["base_freight_usd"],

            "reason": (
                "Route recommended based on weighted "
                "transit, distance and transshipment scores."
            ),

            "available_routes": available_routes,

            "alternative_routes": alternatives
        }
