class MarginAgent:
    def calculate_margin(
        self,
        cost_per_container,
        target_margin_percent
    ):
        target_margin = target_margin_percent / 100
        # Validate target margin
        if target_margin >= 1:
            return {
                "status": "error",
                "message": "Margin percentage must be below 100."
            }

        selling_price = (
            cost_per_container /
            (1 - target_margin)
        )

        profit = (
            selling_price - cost_per_container
        )

        return {
            "status": "success",
            "cost_per_container": round(
                cost_per_container, 2
            ),
            "target_margin_percent": target_margin_percent,
            "selling_price_per_container": round(
                selling_price, 2
            ),
            "profit_per_container": round(
                profit, 2
            )
        }